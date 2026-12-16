"""数据集管理：导入、统计、预览、TXT/JSON 转 MiniMind 训练集。"""
import json
import os
import random
import re
import time

from . import paths

_CACHE = {}
_TXT_EXTS = (".txt", ".md", ".text", ".csv")
_DATA_EXTS = (".jsonl", ".json", ".jsonlines")


def _safe_name(name: str) -> str:
    name = os.path.basename((name or "").replace("\\", "/")).strip()
    name = re.sub(r'[<>:"/\\|?*\x00-\x1f]', "_", name)
    return name or f"dataset_{int(time.time())}"


def _unique_path(filename: str) -> str:
    folder = paths.datasets_dir()
    base, ext = os.path.splitext(filename)
    if not ext:
        ext = ".jsonl"
    path = os.path.join(folder, base + ext)
    idx = 1
    while os.path.exists(path):
        path = os.path.join(folder, f"{base}_{idx}{ext}")
        idx += 1
    return path


def read_text_any(path: str) -> str:
    for enc in ("utf-8-sig", "utf-8", "gb18030", "utf-16"):
        try:
            with open(path, "r", encoding=enc) as fh:
                return fh.read()
        except (UnicodeDecodeError, UnicodeError):
            continue
    with open(path, "rb") as fh:
        return fh.read().decode("utf-8", errors="replace")


def detect_format(records) -> str:
    for rec in records:
        if not isinstance(rec, dict):
            continue
        if "text" in rec:
            return "pretrain"
        if "conversations" in rec:
            return "sft"
        if "chosen" in rec and "rejected" in rec:
            return "dpo"
        if "question" in rec and "answer" in rec:
            return "qa"
    return "unknown"


FORMAT_LABEL = {
    "pretrain": "预训练语料",
    "sft": "对话微调",
    "dpo": "偏好对齐",
    "qa": "问答对",
    "unknown": "未识别",
}


def inspect_file(path: str) -> dict:
    stat = os.stat(path)
    key = (path, stat.st_mtime, stat.st_size)
    if key in _CACHE:
        return dict(_CACHE[key])
    records = 0
    chars = 0
    first = []
    fmt = "unknown"
    bad = 0
    try:
        with open(path, "r", encoding="utf-8", errors="replace") as fh:
            for line in fh:
                line = line.strip()
                if not line:
                    continue
                if line[0] == "[":
                    # 兼容整体为 JSON 数组的文件
                    continue
                try:
                    rec = json.loads(line.rstrip(","))
                except Exception:
                    bad += 1
                    continue
                if not isinstance(rec, dict):
                    bad += 1
                    continue
                records += 1
                if len(first) < 20:
                    first.append(rec)
                if "text" in rec:
                    chars += len(str(rec.get("text") or ""))
                elif "conversations" in rec:
                    for msg in rec.get("conversations") or []:
                        chars += len(str((msg or {}).get("content") or ""))
    except Exception:
        pass
    if first:
        fmt = detect_format(first)
    info = {
        "path": path,
        "records": records,
        "chars": chars,
        "format": fmt,
        "format_label": FORMAT_LABEL.get(fmt, "未识别"),
        "bad_lines": bad,
        "size": stat.st_size,
        "mtime": stat.st_mtime,
    }
    _CACHE[key] = info
    return dict(info)


def listing():
    folder = paths.datasets_dir()
    items = []
    for name in sorted(os.listdir(folder)):
        if name.startswith(".") or not name.lower().endswith(_DATA_EXTS):
            continue
        path = os.path.join(folder, name)
        if not os.path.isfile(path):
            continue
        try:
            info = inspect_file(path)
        except Exception:
            continue
        info["name"] = name
        items.append(info)
    items.sort(key=lambda it: it["mtime"], reverse=True)
    return items


def _iter_records(path: str, limit: int = 0):
    count = 0
    with open(path, "r", encoding="utf-8", errors="replace") as fh:
        for line in fh:
            line = line.strip()
            if not line or line[0] in "[,":
                continue
            try:
                rec = json.loads(line.rstrip(","))
            except Exception:
                continue
            yield rec
            count += 1
            if limit and count >= limit:
                return


def preview(name: str, limit: int = 10):
    path = os.path.join(paths.datasets_dir(), _safe_name(name))
    if not os.path.exists(path):
        raise FileNotFoundError(name)
    out = []
    for rec in _iter_records(path, limit):
        item = dict(rec) if isinstance(rec, dict) else {"value": rec}
        if "text" in item:
            text = str(item["text"])
            item["text"] = text[:600] + ("…" if len(text) > 600 else "")
        if "conversations" in item:
            conv = []
            for msg in (item["conversations"] or [])[:12]:
                content = str((msg or {}).get("content") or "")
                conv.append({
                    "role": (msg or {}).get("role", "user"),
                    "content": content[:600] + ("…" if len(content) > 600 else ""),
                })
            item["conversations"] = conv
        out.append(item)
    return {"name": name, "records": out}


def import_file(src: str, copy: bool = True) -> dict:
    src = os.path.abspath(os.path.expanduser((src or "").strip().strip('"')))
    if not os.path.isfile(src):
        raise FileNotFoundError(f"找不到文件：{src}")
    if src.lower().endswith(_TXT_EXTS):
        return convert_text_file(src, {"mode": "pretrain"}, copy=copy)
    dest = _unique_path(_safe_name(os.path.basename(src)))
    if copy:
        with open(src, "rb") as fh_in, open(dest, "wb") as fh_out:
            while True:
                chunk = fh_in.read(1024 * 1024)
                if not chunk:
                    break
                fh_out.write(chunk)
    else:
        dest = src
    info = inspect_file(dest)
    return {"name": os.path.basename(dest), **info}


def save_upload(filename: str, data: bytes) -> dict:
    name = _safe_name(filename)
    if not os.path.splitext(name)[1]:
        name += ".jsonl"
    dest = _unique_path(name)
    with open(dest, "wb") as fh:
        fh.write(data)
    if name.lower().endswith(_TXT_EXTS):
        return convert_text_file(dest, {"mode": "pretrain"}, copy=False)
    info = inspect_file(dest)
    return {"name": os.path.basename(dest), **info}


def delete(name: str) -> bool:
    path = os.path.join(paths.datasets_dir(), _safe_name(name))
    if os.path.isfile(path):
        os.remove(path)
        return True
    return False


# ---------------------------------------------------------------- TXT 转换

def _split_paragraphs(text: str):
    blocks = re.split(r"\n\s*\n", text.replace("\r\n", "\n").replace("\r", "\n"))
    return [b.strip() for b in blocks if b.strip()]


def _chunk_paragraphs(paragraphs, chunk_chars: int, overlap: int, min_chars: int):
    chunks = []
    buf = ""
    for para in paragraphs:
        while len(para) > chunk_chars:
            room = chunk_chars - len(buf)
            if room > 0:
                buf += para[:room]
                para = para[room:]
            if len(buf.strip()) >= min_chars:
                chunks.append(buf.strip())
            tail = buf[-overlap:] if overlap > 0 else ""
            buf = tail
            if not para:
                break
        if not para:
            continue
        if len(buf) + len(para) + 1 <= chunk_chars:
            buf = f"{buf}\n{para}".strip()
        else:
            if len(buf.strip()) >= min_chars:
                chunks.append(buf.strip())
            buf = para
    if len(buf.strip()) >= min_chars:
        chunks.append(buf.strip())
    return chunks


_QA_Q = re.compile(r"^\s*(?:问|Q|q|问题|用户|Human|human|USER)\s*[:：]\s*", re.M)
_QA_A = re.compile(r"^\s*(?:答|A|a|回答|助手|Assistant|assistant|AI|ai|BOT|bot)\s*[:：]\s*", re.M)


def _convert_marker_qa(text: str):
    """解析 “问：/答：” 形式的问答文本。"""
    pairs = []
    lines = text.replace("\r\n", "\n").replace("\r", "\n").split("\n")
    cur_q, cur_a = None, []
    for line in lines:
        if _QA_Q.match(line):
            if cur_q is not None:
                pairs.append((cur_q, "\n".join(cur_a).strip()))
            cur_q, cur_a = _QA_Q.sub("", line).strip(), []
        elif _QA_A.match(line):
            if cur_q is None:
                continue
            cur_a = [_QA_A.sub("", line).strip()]
        elif cur_q is not None:
            cur_a.append(line)
        elif line.strip():
            cur_q = line.strip()
    if cur_q is not None:
        pairs.append((cur_q, "\n".join(cur_a).strip()))
    return [(q, a) for q, a in pairs if q.strip() and a.strip()]


def _convert_delimiter(text: str, pair_sep: str, qa_sep: str):
    pairs = []
    for block in text.split(pair_sep):
        block = block.strip()
        if not block:
            continue
        if qa_sep and qa_sep in block:
            q, a = block.split(qa_sep, 1)
            pairs.append((q.strip(), a.strip()))
        elif qa_sep == "" and "|||" in block:
            q, a = block.split("|||", 1)
            pairs.append((q.strip(), a.strip()))
    return [(q, a) for q, a in pairs if q and a]


def _convert_tsv(text: str):
    pairs = []
    for line in text.split("\n"):
        line = line.strip()
        if not line or line.startswith("#"):
            continue
        if "\t" in line:
            q, a = line.split("\t", 1)
        elif " ||| " in line:
            q, a = line.split(" ||| ", 1)
        else:
            continue
        if q.strip() and a.strip():
            pairs.append((q.strip(), a.strip()))
    return pairs


def convert_text_file(src_path: str, options: dict, copy: bool = True) -> dict:
    opts = dict(options or {})
    mode = opts.get("mode") or "pretrain"
    name = _safe_name(opts.get("name") or (os.path.splitext(os.path.basename(src_path))[0] + f"_{mode}"))
    if not name.lower().endswith(".jsonl"):
        name += ".jsonl"
    dest = _unique_path(name)
    text = read_text_any(src_path)

    records = []
    if mode == "pretrain":
        paragraphs = _split_paragraphs(text)
        chunk_chars = int(opts.get("chunk_chars") or 1000)
        overlap = int(opts.get("overlap") or 0)
        min_chars = int(opts.get("min_chars") or 50)
        for chunk in _chunk_paragraphs(paragraphs, chunk_chars, max(0, min(overlap, chunk_chars // 2)), min_chars):
            records.append({"text": chunk})
    elif mode == "sft_qa":
        pairs = _convert_marker_qa(text)
        records = [
            {"conversations": [{"role": "user", "content": q}, {"role": "assistant", "content": a}]}
            for q, a in pairs
        ]
    elif mode == "sft_delim":
        pairs = _convert_delimiter(text, opts.get("pair_sep") or "\n---\n", opts.get("qa_sep", ""))
        records = [
            {"conversations": [{"role": "user", "content": q}, {"role": "assistant", "content": a}]}
            for q, a in pairs
        ]
    elif mode == "sft_tsv":
        pairs = _convert_tsv(text)
        records = [
            {"conversations": [{"role": "user", "content": q}, {"role": "assistant", "content": a}]}
            for q, a in pairs
        ]
    else:
        raise ValueError(f"不支持的转换模式：{mode}")

    if opts.get("dedupe", True):
        seen = set()
        unique = []
        for rec in records:
            key = json.dumps(rec, ensure_ascii=False)
            if key in seen:
                continue
            seen.add(key)
            unique.append(rec)
        records = unique
    if opts.get("shuffle"):
        random.Random(int(opts.get("seed") or 42)).shuffle(records)

    preview = records[:5]
    if not records:
        raise ValueError("没有解析出任何样本，请检查文本格式或分隔符设置")

    with open(dest, "w", encoding="utf-8") as fh:
        for rec in records:
            fh.write(json.dumps(rec, ensure_ascii=False) + "\n")

    info = inspect_file(dest)
    return {
        "name": os.path.basename(dest),
        **info,
        "converted": True,
        "mode": mode,
        "preview": preview,
        "source": os.path.basename(src_path),
    }


CONVERT_MODES = [
    {"id": "pretrain", "label": "预训练语料（长文本切块）",
     "desc": "把 TXT 按段落拼接到固定长度，生成 {\"text\": ...} 格式，适合基座预训练。"},
    {"id": "sft_qa", "label": "问答对话（问：/答：标记）",
     "desc": "识别 “问：/答：”、“Q:/A:”、“用户:/助手:” 等标记，生成多轮对话样本。"},
    {"id": "sft_delim", "label": "问答对话（自定义分隔符）",
     "desc": "自定义每对问答之间的分隔符与问题答案之间的分隔符，适合结构化文本。"},
    {"id": "sft_tsv", "label": "每行一问一答（TSV）",
     "desc": "每行格式为 “问题<TAB>回答”，适合从表格/Excel 导出的文本。"},
]


def text_file_sample(path: str, limit: int = 2000) -> str:
    return read_text_any(path)[:limit]
