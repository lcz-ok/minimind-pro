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


# ---------------------------------------------------------------- 训练文件格式
# 设置页展示用：每类任务需要的文件格式、默认文件与示例内容
DATA_FORMATS = [
    {
        "id": "pretrain",
        "task_zh": "预训练",
        "task_en": "Pre-train",
        "name_zh": "预训练语料",
        "name_en": "Pre-training corpus",
        "file": "sample_pretrain.jsonl",
        "desc_zh": "每行一条连续文本，模型从零学习语言规律，是 SFT / LoRA 的基础。",
        "desc_en": "One continuous text per line. The model learns language from scratch; SFT / LoRA build on it.",
        "fields": [
            {"name": "text", "type": "string", "required": True,
             "desc_zh": "一段连续文本，建议 200 ~ 2000 字", "desc_en": "One text chunk, about 200–2000 characters"},
        ],
        "example": '{"text": "人工智能正在改变我们的工作方式……"}',
    },
    {
        "id": "sft",
        "task_zh": "全参 SFT / LoRA 微调",
        "task_en": "Full SFT / LoRA",
        "name_zh": "对话微调数据",
        "name_en": "Instruction-tuning data",
        "file": "sample_sft.jsonl",
        "desc_zh": "每行一段多轮对话，user / assistant 交替出现，教会模型按指令回答。",
        "desc_en": "One multi-turn dialogue per line, alternating user / assistant — teaches the model to follow instructions.",
        "fields": [
            {"name": "conversations", "type": "array", "required": True,
             "desc_zh": "消息列表，每条包含 role 与 content",
             "desc_en": "List of messages, each with role and content"},
            {"name": "conversations[].role", "type": "string", "required": True,
             "desc_zh": "固定为 user 或 assistant", "desc_en": "Either user or assistant"},
            {"name": "conversations[].content", "type": "string", "required": True,
             "desc_zh": "该角色的说话内容", "desc_en": "Message text of that role"},
        ],
        "example": '{"conversations": [{"role": "user", "content": "你好"}, {"role": "assistant", "content": "你好呀！"}]}',
    },
    {
        "id": "dpo",
        "task_zh": "DPO 偏好对齐",
        "task_en": "DPO alignment",
        "name_zh": "偏好对齐数据",
        "name_en": "Preference data",
        "file": "sample_dpo.jsonl",
        "desc_zh": "每行给出同一个问题的“好回答”和“坏回答”，让模型学会人类更喜欢的风格。",
        "desc_en": "Each line pairs a preferred and a rejected answer to the same prompt.",
        "fields": [
            {"name": "chosen", "type": "array", "required": True,
             "desc_zh": "更优回答的对话列表，结构同 SFT", "desc_en": "Conversation list of the better answer (same shape as SFT)"},
            {"name": "rejected", "type": "array", "required": True,
             "desc_zh": "较差回答的对话列表，结构同 SFT", "desc_en": "Conversation list of the worse answer (same shape as SFT)"},
        ],
        "example": '{"chosen": [{"role": "user", "content": "怎么学习编程？"}, {"role": "assistant", "content": "从一个小项目开始……"}], "rejected": [...]}',
    },
    {
        "id": "txt",
        "task_zh": "TXT 纯文本（自动转换）",
        "task_en": "Plain TXT (auto-converted)",
        "name_zh": "TXT 源文本",
        "name_en": "Plain-text source",
        "file": "sample_text.txt",
        "desc_zh": "任意 txt / md / csv 文本，在「数据」页选择转换方式后自动生成上面三种格式。",
        "desc_en": "Any txt / md / csv file — convert it on the Data page into one of the formats above.",
        "fields": [
            {"name": "—", "type": "text", "required": False,
             "desc_zh": "无需字段，转换时按段落或问答标记切分", "desc_en": "No fields required; split by paragraph or Q/A markers"},
        ],
        "example": '问：什么是 MiniMind？\n答：一个从零训练小语言模型的开源项目。',
    },
]

_SAMPLE_PRETRAIN = [
    "人工智能正在改变我们的工作方式。过去需要人工反复核对的表格、报告和邮件，现在只要描述清楚需求，模型就能给出初稿，人只需要做最后的判断。",
    "语言模型的核心任务，是根据已有的文字预测下一个词。为了让预测更准确，它需要在大量语料上反复学习，逐渐掌握词语之间的搭配规律和上下文之间的关系。",
    "训练一个模型并不神秘：准备数据、选择参数、启动训练、观察 loss 曲线，然后不断调整。真正决定效果上限的，往往是数据质量，而不是参数调得多漂亮。",
    "坚持记录每一次实验，是提升效率最朴素的办法。把数据集版本、学习率、批大小和最终的 loss 写在一起，下次遇到问题时就能少走很多弯路。",
    "好的文档不是把功能罗列一遍，而是替读者回答问题：我现在在哪一步，接下来该点哪里，如果失败了会看到什么提示。",
    "阅读源码时，先弄清楚数据从哪里来、到哪里去。沿着一条样本的路径走一遍，比通读所有函数更容易建立完整的认识。",
    "显卡显存是训练中最常见的瓶颈。当出现显存不足时，先减小批大小，再考虑增大梯度累积，最后才是缩小模型或序列长度。",
    "开源社区的耐心来自可复现。只要别人能按你的说明跑出同样的结果，讨论就能聚焦在问题本身，而不是环境差异。",
]

_SAMPLE_SFT = [
    ("你好，请介绍一下你自己。", "你好！我是用 MiniMind Pro 训练出来的小模型，可以陪你聊天、回答问题，也会努力把话说清楚。"),
    ("什么是预训练？", "预训练是让模型在海量文本上学习语言规律的过程。它先学会“话该怎么说”，之后再用对话数据学习“话该怎么答”。"),
    ("我想训练自己的模型，第一步做什么？", "先准备数据：把想教给模型的内容整理成 JSONL 或 TXT，导入应用后转换成训练集，再选择合适的任务开始训练。"),
    ("学习率应该怎么设置？", "预训练可以从 5e-4 起步，全参 SFT 常用 1e-5，LoRA 可以用 1e-4。拿不准时先用推荐配置跑通流程，再小幅调整。"),
    ("训练过程中 loss 不下降怎么办？", "先确认数据能被正确读取，再检查学习率是否过大或过小，最后看看是不是模型规模和数据量不匹配。"),
    ("显存不足怎么解决？", "优先减小批大小，然后增大梯度累积来保持等效批大小；还不行就把最大序列长度调小，或换更小的模型规模。"),
    ("LoRA 和全参微调有什么区别？", "全参微调会更新模型的所有参数，效果更充分但更耗资源；LoRA 只训练少量附加参数，成本低，适合定制风格或领域能力。"),
    ("模型回答的语言由什么决定？", "主要由训练数据决定。界面语言只影响按钮和菜单的显示，不会改变模型使用哪种语言回答。"),
    ("训练到一半可以停止吗？", "可以。应用会按保存间隔自动保存权重，停止后已经落盘的模型会保留在「模型」页里。"),
    ("怎样判断训练效果好不好？", "除了看 loss 是否稳定下降，更直接的办法是加载权重去「对话」页提问，观察回答是否通顺、是否符合预期。"),
]

_SAMPLE_DPO = [
    ("怎么快速入门机器学习？",
     "可以先从一个小项目开始：选一个感兴趣的数据集，跑通“读数据 → 训练 → 评估”的完整流程，再回头补理论。理论会在你遇到具体问题时变得清晰。",
     "机器学习很难，建议你把所有教材先看一遍再说，不然肯定学不会。"),
    ("我该选哪个模型规模？",
     "如果只是跑通流程，建议先用 26M 或 10M 的小模型，速度快、显存占用低；确认数据没问题后，再换 64M 追求更好的效果。",
     "越大越好，直接上最大的那个，不用考虑显存。"),
    ("训练报错 ModuleNotFoundError 怎么办？",
     "这说明当前 Python 环境缺少依赖。到「设置 → 训练依赖」点一下一键安装，装完再重新启动训练即可。",
     "重装系统吧，这种问题很难修。"),
    ("数据量很少能训练吗？",
     "可以，但要注意过拟合。建议先用几百到几千条高质量样本跑通流程，观察验证集表现，再逐步扩充数据。",
     "数据少就别训练了，没有意义。"),
]

_SAMPLE_TEXT = """MiniMind Pro 示例文本

把这段文字导入「数据」页，选择“预训练语料（长文本切块）”，就能生成可直接训练的 JSONL。

训练小模型的关键，不在于参数堆得多漂亮，而在于每一步都能看到结果：数据读进来了没有、loss 有没有下降、权重有没有保存。

问：TXT 文件也能训练吗？
答：可以。应用会把 TXT 按段落切块，或者按问答标记配对，转换成 MiniMind 需要的 JSONL 格式。

问：转换后的文件保存在哪里？
答：和数据集放在一起，打开「数据」页就能看到，也可以一键下载。
"""


def builtin_manifest() -> dict:
    """读取随安装包内置的离线数据集清单。"""
    path = os.path.join(paths.webui_dir(), "data", "builtin", "manifest.json")
    if not os.path.isfile(path):
        return {"datasets": []}
    with open(path, "r", encoding="utf-8") as fh:
        return json.load(fh)


def builtin_listing() -> list:
    manifest = builtin_manifest()
    return [
        {
            "id": item.get("id", ""),
            "label_zh": item.get("label_zh", ""),
            "label_en": item.get("label_en", ""),
            "task": item.get("task", ""),
            "description_zh": item.get("description_zh", ""),
            "description_en": item.get("description_en", ""),
            "records": item.get("records", 0),
            "chars": item.get("chars", 0),
            "shards": len(item.get("shards") or []),
        }
        for item in manifest.get("datasets") or []
    ]


def import_builtin(dataset_id: str, count: int = 10000) -> dict:
    """按用户选择的条数导入内置数据；条数超过原始数量时重复采样。"""
    manifest = builtin_manifest()
    dataset = next((item for item in manifest.get("datasets") or [] if item.get("id") == dataset_id), None)
    if not dataset:
        raise ValueError("内置数据集不存在")
    want = max(1, min(200000, int(count or 10000)))
    root = os.path.join(paths.webui_dir(), "data", "builtin")
    lines = []
    for shard in dataset.get("shards") or []:
        if len(lines) >= want:
            break
        target = os.path.join(root, shard.get("file", ""))
        if not os.path.isfile(target):
            continue
        with open(target, "r", encoding="utf-8") as fh:
            for line in fh:
                if len(lines) >= want:
                    break
                line = line.strip()
                if line:
                    lines.append(line)
    unique = len(lines)
    if not unique:
        raise ValueError("内置数据集为空，请重新安装完整版本")
    if want > unique:
        lines.extend(lines[index % unique] for index in range(unique, want))
    path = _unique_path(f"builtin_{dataset_id}_{want}.jsonl")
    with open(path, "w", encoding="utf-8") as fh:
        fh.write("\n".join(lines) + "\n")
    info = inspect_file(path)
    info.update({
        "name": os.path.basename(path),
        "builtin": dataset_id,
        "requested": want,
        "unique": unique,
        "repeats": max(0, want - unique),
    })
    return info


def _sample_payload(kind: str):
    if kind == "pretrain":
        return [{"text": text} for text in _SAMPLE_PRETRAIN]
    if kind == "sft":
        return [{"conversations": [{"role": "user", "content": q},
                                   {"role": "assistant", "content": a}]}
                for q, a in _SAMPLE_SFT]
    if kind == "dpo":
        return [{"chosen": [{"role": "user", "content": q}, {"role": "assistant", "content": good}],
                 "rejected": [{"role": "user", "content": q}, {"role": "assistant", "content": bad}]}
                for q, good, bad in _SAMPLE_DPO]
    if kind == "txt":
        return _SAMPLE_TEXT
    raise ValueError(f"未知的示例类型：{kind}")


def write_sample(kind: str) -> dict:
    """在数据集目录生成示例文件，返回文件信息。"""
    spec = next((item for item in DATA_FORMATS if item["id"] == kind), None)
    if not spec:
        raise ValueError(f"未知的示例类型：{kind}")
    payload = _sample_payload(kind)
    dest = _unique_path(spec["file"])
    if isinstance(payload, str):
        with open(dest, "w", encoding="utf-8") as fh:
            fh.write(payload)
        info = {"records": 1, "chars": len(payload), "format": "txt", "format_label": "纯文本"}
    else:
        with open(dest, "w", encoding="utf-8") as fh:
            for rec in payload:
                fh.write(json.dumps(rec, ensure_ascii=False) + "\n")
        info = inspect_file(dest)
    stat = os.stat(dest)
    return {"name": os.path.basename(dest), "kind": kind, "size": stat.st_size,
            "mtime": stat.st_mtime, **info}
