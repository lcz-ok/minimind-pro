"""在线数据：GitHub 托管训练集、魔塔社区原版数据、按主题联网抓取语料。

安装包不再内置上百 MB 的训练文件，改为需要时下载到应用内部目录：
  - GitHub 的 `datasets-v1` 分支托管 8.0 之前内置的四个数据集（gzip 压缩）；
  - 魔塔社区 `gongjy/minimind_dataset` 提供原版作者发布的训练数据；
  - 网络训练按主题去 GitHub / GitCode(AtomGit) / Gitee 搜索公开仓库并抓取文本。
"""
import base64
import gzip
import hashlib
import json
import re
import time
import urllib.parse
import urllib.request

from . import datasets, paths

GITHUB_REPO = "lcz-ok/minimind-pro"
LATEST_RELEASE_URL = f"https://github.com/{GITHUB_REPO}/releases/latest"
GITHUB_BASE = f"https://raw.githubusercontent.com/{GITHUB_REPO}/datasets-v1"
GITHUB_MIRROR = f"https://cdn.jsdelivr.net/gh/{GITHUB_REPO}@datasets-v1"

GITHUB_DATASETS = [
    {
        "id": "pretrain", "key": "gh_pretrain", "label_zh": "预训练语料", "label_en": "Pre-training corpus",
        "task": "pretrain", "records": 120000,
        "description_zh": "12 万条中文语料，从零学习语言规律", "description_en": "120k Chinese records for training from scratch",
        "url": f"{GITHUB_BASE}/pretrain.jsonl.gz",
        "mirror": f"{GITHUB_MIRROR}/pretrain.jsonl.gz",
    },
    {
        "id": "sft", "key": "gh_sft", "label_zh": "对话微调数据", "label_en": "Instruction-tuning data",
        "task": "sft", "records": 12000,
        "description_zh": "1.2 万条多轮问答，教会模型按指令回答", "description_en": "12k multi-turn dialogues for instruction tuning",
        "url": f"{GITHUB_BASE}/sft.jsonl.gz",
        "mirror": f"{GITHUB_MIRROR}/sft.jsonl.gz",
    },
    {
        "id": "lora", "key": "gh_lora", "label_zh": "LoRA 风格数据", "label_en": "LoRA style data",
        "task": "lora", "records": 12000,
        "description_zh": "1.2 万条风格样本，低成本定制说话方式", "description_en": "12k style samples for low-cost LoRA tuning",
        "url": f"{GITHUB_BASE}/lora.jsonl.gz",
        "mirror": f"{GITHUB_MIRROR}/lora.jsonl.gz",
    },
    {
        "id": "dpo", "key": "gh_dpo", "label_zh": "DPO 偏好数据", "label_en": "DPO preference data",
        "task": "dpo", "records": 12000,
        "description_zh": "1.2 万条“好回答 / 坏回答”偏好对", "description_en": "12k chosen / rejected preference pairs",
        "url": f"{GITHUB_BASE}/dpo.jsonl.gz",
        "mirror": f"{GITHUB_MIRROR}/dpo.jsonl.gz",
    },
]

MODELSCOPE_REPO = "gongjy/minimind_dataset"
MODELSCOPE_BASE = f"https://www.modelscope.cn/datasets/{MODELSCOPE_REPO}/resolve/master"

MODELSCOPE_DATASETS = [
    {
        "id": "pretrain_t2t_mini", "key": "ms_pretrain", "file": "pretrain_t2t_mini.jsonl",
        "label_zh": "预训练语料 Mini（原版）", "label_en": "Pre-train Mini (official)",
        "task": "pretrain", "size": 1241043656,
        "description_zh": "原版作者的精简预训练数据，只读取前 N 条", "description_en": "Official compact pre-training data; only the first N rows are read",
    },
    {
        "id": "sft_t2t_mini", "key": "ms_sft", "file": "sft_t2t_mini.jsonl",
        "label_zh": "对话微调 Mini（原版）", "label_en": "SFT Mini (official)",
        "task": "sft", "size": 1739201170,
        "description_zh": "原版作者的精简对话数据，只读取前 N 条", "description_en": "Official compact SFT data; only the first N rows are read",
    },
    {
        "id": "dpo", "key": "ms_dpo", "file": "dpo.jsonl",
        "label_zh": "DPO 偏好数据（原版）", "label_en": "DPO preference data (official)",
        "task": "dpo", "size": 53653322,
        "description_zh": "原版偏好对齐数据，约 53 MB", "description_en": "Official preference pairs, about 53 MB",
    },
    {
        "id": "lora_identity", "key": "ms_lora_identity", "file": "lora_identity.jsonl",
        "label_zh": "LoRA 身份数据（原版）", "label_en": "LoRA identity data (official)",
        "task": "sft", "size": 22698,
        "description_zh": "教模型认识自己的身份，体积很小", "description_en": "Teaches the model its identity; tiny file",
    },
    {
        "id": "lora_exam", "key": "ms_lora_exam", "file": "lora_exam.jsonl",
        "label_zh": "LoRA 考试数据（原版）", "label_en": "LoRA exam data (official)",
        "task": "sft", "size": 24650716,
        "description_zh": "原版考试题库对话，约 24 MB", "description_en": "Official exam dialogues, about 24 MB",
    },
]

NET_TOPICS = [
    {"id": "code", "label_zh": "代码", "label_en": "Code",
     "query_gh": "language:Python stars:>1000", "query_other": "Python",
     "exts": [".py", ".js", ".ts", ".java", ".c", ".cpp", ".go", ".rs", ".md"]},
    {"id": "web", "label_zh": "前端", "label_en": "Frontend",
     "query_gh": "language:JavaScript stars:>2000", "query_other": "JavaScript",
     "exts": [".js", ".ts", ".jsx", ".tsx", ".css", ".html", ".md"]},
    {"id": "ai", "label_zh": "人工智能", "label_en": "AI",
     "query_gh": "machine learning stars:>1000", "query_other": "机器学习",
     "exts": [".py", ".md", ".ipynb"]},
    {"id": "docs", "label_zh": "文档", "label_en": "Documentation",
     "query_gh": "documentation stars:>2000", "query_other": "文档",
     "exts": [".md", ".rst", ".txt"]},
    {"id": "math", "label_zh": "数学", "label_en": "Math",
     "query_gh": "math language:Python stars:>300", "query_other": "数学",
     "exts": [".py", ".md"]},
    {"id": "custom", "label_zh": "自定义关键词", "label_en": "Custom keywords",
     "query_gh": "", "query_other": "", "exts": [".py", ".md", ".txt"]},
]

UA = f"MiniMindPro/{paths.VERSION}"
MAX_COUNT = 200000
NETWORK_GRACE_SECONDS = 60


class _NetworkBudget:
    """网络训练计时：普通截止后收尾当前仓库，硬截止多给 60 秒。"""

    def __init__(self, minutes: int):
        self.minutes = max(1, min(120, int(minutes or 5)))
        self.started = time.monotonic()
        self.deadline = self.started + self.minutes * 60
        self.hard_deadline = self.deadline + NETWORK_GRACE_SECONDS

    def expired(self) -> bool:
        return time.monotonic() >= self.deadline

    def hard_expired(self) -> bool:
        return time.monotonic() >= self.hard_deadline

    def timeout(self, default: int = 45) -> float:
        remaining = self.hard_deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError("已达到训练时长及 1 分钟收尾上限")
        return min(float(default), remaining)


def catalog() -> dict:
    """返回数据页与训练页需要的在线资源清单（不含真实下载）。"""
    return {
        "github": GITHUB_DATASETS,
        "modelscope": MODELSCOPE_DATASETS,
        "network_topics": NET_TOPICS,
    }


def _open(url: str, headers: dict = None, timeout: int = 45):
    req = urllib.request.Request(url, headers={"User-Agent": UA, **(headers or {})})
    return urllib.request.urlopen(req, timeout=timeout)


def _read_limited(url: str, max_bytes: int, headers: dict = None, timeout: int = 45) -> bytes:
    resp = _open(url, headers, timeout)
    chunks = []
    total = 0
    try:
        while total < max_bytes:
            chunk = resp.read(min(65536, max_bytes - total))
            if not chunk:
                break
            chunks.append(chunk)
            total += len(chunk)
    finally:
        try:
            resp.close()
        except Exception:
            pass
    return b"".join(chunks)


def _read_json(url: str, max_bytes: int = 800000, headers: dict = None, timeout: int = 25):
    raw = _read_limited(url, max_bytes, headers, timeout)
    return json.loads(raw.decode("utf-8", errors="replace"))


def _version_tuple(value: str):
    parts = re.split(r"[.+-]", value.lstrip("vV"))
    numbers = []
    for part in parts[:3]:
        match = re.match(r"\d+", part)
        numbers.append(int(match.group(0)) if match else 0)
    return tuple((numbers + [0, 0, 0])[:3])


def check_update() -> dict:
    """通过 releases/latest 重定向检测版本，避免 GitHub REST API 匿名限额。"""
    response = _open(LATEST_RELEASE_URL, timeout=12)
    try:
        release_url = response.geturl()
    finally:
        response.close()
    match = re.search(r"/releases/tag/v?([^/]+)$", release_url)
    if not match:
        raise ValueError("没有从发布页读取到版本号")
    latest = urllib.parse.unquote(match.group(1)).lstrip("vV")
    return {
        "current_version": paths.VERSION,
        "latest_version": latest,
        "update_available": _version_tuple(latest) > _version_tuple(paths.VERSION),
        "release_url": release_url,
    }


def _parse_lines(text: str, wanted: int):
    lines = []
    for raw in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = raw.strip()
        if not line or line[0] in "[,":
            continue
        try:
            json.loads(line)
        except Exception:
            continue
        lines.append(line)
        if len(lines) >= wanted:
            break
    return lines


def _repeat(lines, wanted):
    unique = len(lines)
    if not unique:
        return []
    if wanted <= unique:
        return lines[:wanted]
    out = list(lines)
    out.extend(lines[index % unique] for index in range(unique, wanted))
    return out


def _github_dataset(dataset: dict, count: int) -> dict:
    wanted = max(1, min(MAX_COUNT, int(count or 10000)))
    errors = []
    text = ""
    for url in (dataset.get("url"), dataset.get("mirror")):
        if not url:
            continue
        try:
            raw = _read_limited(url, 64 * 1024 * 1024, timeout=120)
            if not raw:
                raise ValueError("没有返回数据")
            try:
                text = gzip.decompress(raw).decode("utf-8", errors="replace")
            except OSError:
                text = raw.decode("utf-8", errors="replace")
            break
        except Exception as exc:
            errors.append(str(exc))
    if not text:
        raise ValueError("下载 GitHub 训练集失败：" + "；".join(errors[:2]))
    lines = _parse_lines(text, wanted)
    unique = len(lines)
    if not unique:
        raise ValueError("下载到的数据集为空，请稍后重试")
    lines = _repeat(lines, wanted)
    saved = datasets.save_lines(lines, f"github_{dataset['id']}_{wanted}.jsonl")
    saved.update({
        "online": True, "source": "github", "source_id": dataset["id"],
        "requested": wanted, "unique": unique, "repeats": max(0, wanted - unique),
    })
    saved["records"] = wanted
    return saved


def _modelscope_dataset(dataset: dict, count: int) -> dict:
    wanted = max(1, min(MAX_COUNT, int(count or 10000)))
    budget = max(8 * 1024 * 1024, min(64 * 1024 * 1024, wanted * 4096))
    url = f"{MODELSCOPE_BASE}/{urllib.parse.quote(dataset['file'])}"
    raw = _read_limited(url, budget, {"Range": f"bytes=0-{budget - 1}"}, timeout=90)
    if not raw:
        raise ValueError("魔塔社区没有返回数据，请检查网络后重试")
    lines = _parse_lines(raw.decode("utf-8", errors="replace"), wanted)
    unique = len(lines)
    if not unique:
        raise ValueError("魔塔社区返回的数据无法解析，请稍后重试")
    lines = _repeat(lines, wanted)
    base = dataset["file"].rsplit(".", 1)[0]
    saved = datasets.save_lines(lines, f"modelscope_{base}_{wanted}.jsonl")
    saved.update({
        "online": True, "source": "modelscope", "source_id": dataset["id"],
        "requested": wanted, "unique": unique, "repeats": max(0, wanted - unique),
    })
    saved["records"] = wanted
    return saved


def download(source: str, source_id: str, count: int = 10000) -> dict:
    if source == "github":
        dataset = next((item for item in GITHUB_DATASETS if item["id"] == source_id), None)
        if not dataset:
            raise ValueError("在线数据集不存在")
        return _github_dataset(dataset, count)
    if source == "modelscope":
        dataset = next((item for item in MODELSCOPE_DATASETS if item["id"] == source_id), None)
        if not dataset:
            raise ValueError("魔塔数据集不存在")
        return _modelscope_dataset(dataset, count)
    raise ValueError("未知的数据来源")


# ---------------------------------------------------------------- 网络训练

def _chunk_text(text: str, size: int = 1000, min_chars: int = 120):
    chunks = []
    buf = ""
    for raw in text.replace("\r\n", "\n").replace("\r", "\n").split("\n"):
        line = raw.strip()
        if not line:
            if len(buf) >= min_chars:
                chunks.append(buf.strip())
                buf = ""
            continue
        if len(line) > size:
            line = line[:size]
        if len(buf) + len(line) + 1 > size:
            if len(buf) >= min_chars:
                chunks.append(buf.strip())
            buf = line
        else:
            buf = f"{buf}\n{line}" if buf else line
    if len(buf) >= min_chars:
        chunks.append(buf.strip())
    return chunks


def _match_ext(name: str, exts) -> bool:
    lower = (name or "").lower()
    return any(lower.endswith(ext) for ext in exts)


def _status(source: str, label: str, status: str, message: str, files: int = 0, chars: int = 0):
    return {"id": source, "label": label, "status": status, "message": message, "files": files, "chars": chars}


def _pick_files(listing, exts, limit: int):
    picked = []
    for item in (listing if isinstance(listing, list) else []):
        if item.get("type") != "file" or not _match_ext(item.get("name"), exts):
            continue
        size = item.get("size")
        if size is not None and int(size) > 200000:
            continue
        picked.append(item)
        if len(picked) >= limit:
            break
    return picked


def _github_texts(topic: dict, query: str, budget: _NetworkBudget):
    url = ("https://api.github.com/search/repositories?q=" + urllib.parse.quote(query)
           + "&sort=stars&order=desc&per_page=3")
    data = _read_json(url, 600000, {"Accept": "application/vnd.github+json"}, timeout=budget.timeout(25))
    repos = [
        {"path": item["full_name"], "branch": item.get("default_branch") or "main"}
        for item in data.get("items") or []
    ]
    texts = []
    last_error = ""
    for repo in repos:
        if budget.expired():
            break
        try:
            listing = _read_json(
                f"https://api.github.com/repos/{repo['path']}/contents?ref={urllib.parse.quote(repo['branch'])}",
                900000, {"Accept": "application/vnd.github+json"}, timeout=budget.timeout(25),
            )
        except Exception as exc:
            last_error = str(exc)
            if budget.expired():
                break
            continue
        for item in _pick_files(listing, topic["exts"], 3):
            if budget.hard_expired():
                break
            try:
                raw = _read_limited(item["download_url"], 120000, timeout=budget.timeout(20))
                text = raw.decode("utf-8", errors="replace")
                if text.strip():
                    texts.append(text)
            except Exception as exc:
                last_error = str(exc)
                if budget.hard_expired():
                    break
                continue
        if len(texts) >= 6 or budget.expired():
            break
    return repos, texts, last_error


def _gitcode_texts(topic: dict, query: str, budget: _NetworkBudget):
    url = ("https://api.atomgit.com/api/v5/search?type=repo&q=" + urllib.parse.quote(query)
           + "&p=1&per_page=20")
    data = _read_json(url, 900000, timeout=budget.timeout(25))
    repos = [
        {"path": item.get("path_with_namespace") or "", "branch": item.get("default_branches") or "master"}
        for item in data.get("content") or []
        if item.get("path_with_namespace") and item.get("project_type") != "gh_mirrors"
    ][:3]
    texts = []
    last_error = ""
    for repo in repos:
        if budget.expired():
            break
        branch = urllib.parse.quote(repo["branch"])
        try:
            listing = _read_json(
                f"https://api.gitcode.com/api/v5/repos/{repo['path']}/contents/?ref={branch}",
                900000, timeout=budget.timeout(25))
        except Exception as exc:
            last_error = str(exc)
            if budget.expired():
                break
            continue
        for item in _pick_files(listing, topic["exts"], 2):
            if budget.hard_expired():
                break
            try:
                data = _read_json(
                    f"https://api.gitcode.com/api/v5/repos/{repo['path']}/contents/"
                    f"{urllib.parse.quote(item['path'])}?ref={branch}", 500000, timeout=budget.timeout(25))
                text = base64.b64decode(data.get("content") or "").decode("utf-8", errors="replace")
                if text.strip():
                    texts.append(text)
            except Exception as exc:
                last_error = str(exc)
                if budget.hard_expired():
                    break
                continue
        if len(texts) >= 4 or budget.expired():
            break
    return repos, texts, last_error


def _gitee_texts(topic: dict, query: str, budget: _NetworkBudget):
    data = _read_json(
        "https://gitee.com/api/v5/search/repositories?q=" + urllib.parse.quote(query)
        + "&sort=stars_count&order=desc&per_page=3", 600000, timeout=budget.timeout(25))
    repos = [
        {"path": item.get("full_name") or "", "branch": item.get("default_branch") or "master"}
        for item in (data if isinstance(data, list) else []) if item.get("full_name")
    ]
    texts = []
    last_error = ""
    for repo in repos:
        if budget.expired():
            break
        branch = urllib.parse.quote(repo["branch"])
        try:
            listing = _read_json(
                f"https://gitee.com/api/v5/repos/{repo['path']}/contents/?ref={branch}",
                900000, timeout=budget.timeout(25))
        except Exception as exc:
            last_error = str(exc)
            if budget.expired():
                break
            continue
        for item in _pick_files(listing, topic["exts"], 2):
            if budget.hard_expired():
                break
            try:
                data = _read_json(
                    f"https://gitee.com/api/v5/repos/{repo['path']}/contents/"
                    f"{urllib.parse.quote(item['path'])}?ref={branch}", 500000, timeout=budget.timeout(25))
                text = base64.b64decode(data.get("content") or "").decode("utf-8", errors="replace")
                if text.strip():
                    texts.append(text)
            except Exception as exc:
                last_error = str(exc)
                if budget.hard_expired():
                    break
                continue
        if len(texts) >= 4 or budget.expired():
            break
    return repos, texts, last_error


def network_fetch(payload: dict) -> dict:
    topic_id = str(payload.get("topic") or "code")
    topic = next((item for item in NET_TOPICS if item["id"] == topic_id), NET_TOPICS[0])
    keyword = re.sub(r"\s+", " ", str(payload.get("keyword") or "")).strip()[:80]
    limit = max(50, min(20000, int(payload.get("limit") or 2000)))
    budget = _NetworkBudget(payload.get("duration_minutes") or 5)
    sources = [str(item) for item in (payload.get("sources") or ["github", "gitcode", "gitee"])]
    query = keyword or topic["query_gh"] or "stars:>1000"
    other_query = keyword or topic["query_other"] or query

    handlers = {
        "github": ("GitHub", lambda: _github_texts(topic, query, budget)),
        "gitcode": ("GitCode", lambda: _gitcode_texts(topic, other_query, budget)),
        "gitee": ("Gitee", lambda: _gitee_texts(topic, other_query, budget)),
    }
    statuses = []
    records = []
    seen = set()
    for name in sources:
        if budget.expired():
            break
        if name not in handlers:
            continue
        label, handler = handlers[name]
        try:
            repos, texts, last_error = handler()
        except Exception as exc:
            message = str(exc)
            if "403" in message and name == "github":
                message = "GitHub 接口限流，请稍后再试"
            elif "429" in message:
                message = "请求过于频繁，被来源限流"
            statuses.append(_status(name, label, "error", message[:160]))
            continue
        chars = sum(len(text) for text in texts)
        if not texts:
            if last_error and ("429" in last_error or "403" in last_error):
                detail = "接口限流，请稍后再试"
            elif repos:
                detail = "仓库里没有可读取的文本文件"
            else:
                detail = "没有搜到匹配的仓库"
            statuses.append(_status(name, label, "empty", detail))
            continue
        added = 0
        for text in texts:
            for chunk in _chunk_text(text):
                digest = hashlib.sha1(chunk.encode("utf-8", errors="replace")).hexdigest()
                if digest in seen:
                    continue
                seen.add(digest)
                records.append(chunk)
                added += 1
                if len(records) >= limit:
                    break
            if len(records) >= limit:
                break
        statuses.append(_status(
            name, label, "ok",
            f"{len(repos)} 个仓库 · {len(texts)} 个文件 · 新增 {added} 条", len(texts), chars))
        if len(records) >= limit or budget.expired():
            break

    if not records:
        detail = "；".join(f"{item['label']}：{item['message']}" for item in statuses)
        if budget.expired():
            detail = "已到设定训练时间。 " + detail
        raise ValueError("没有抓取到可用文本。 " + detail)

    lines = [json.dumps({"text": chunk}, ensure_ascii=False) for chunk in records]
    saved = datasets.save_lines(lines, f"network_{topic_id}_{len(records)}.jsonl")
    saved.update({
        "network": True, "topic": topic_id, "keyword": keyword,
        "sources": statuses, "records": len(records),
        "chars": sum(len(chunk) for chunk in records),
        "duration_minutes": budget.minutes,
        "elapsed_seconds": round(time.monotonic() - budget.started, 1),
        "time_limit_reached": budget.expired(),
        "grace_limit_reached": budget.hard_expired(),
        "grace_seconds": NETWORK_GRACE_SECONDS,
    })
    return saved
