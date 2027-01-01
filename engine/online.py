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
MAX_BROWSE_REPOS = 30


class _RepoBudget:
    """网络训练按仓库数量浏览：每处理完一个仓库计数减一，并保留超时兜底。"""

    def __init__(self, count: int):
        self.count = max(1, min(MAX_BROWSE_REPOS, int(count or 3)))
        self.left = self.count
        self.browsed = 0
        self.started = time.monotonic()
        self.deadline = self.started + 60 + self.count * 30

    def take(self) -> bool:
        return self.left > 0 and not self.timed_out()

    def done(self):
        if self.left > 0:
            self.left -= 1
        self.browsed += 1

    def timed_out(self) -> bool:
        return time.monotonic() >= self.deadline

    def timeout(self, default: int = 25) -> float:
        remaining = self.deadline - time.monotonic()
        if remaining <= 0:
            raise TimeoutError("浏览超时，已保存当前结果")
        return min(float(default), remaining)


def catalog() -> dict:
    """返回数据页与训练页需要的在线资源清单（不含真实下载）。"""
    return {
        "github": GITHUB_DATASETS,
        "modelscope": MODELSCOPE_DATASETS,
        "network_topics": NET_TOPICS,
        "network_sources": [
            {"id": sid, "label": label} for sid, (label, _h) in NETWORK_SOURCES.items()
        ],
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


def _pick_files(listing, exts, limit: int = 0):
    """limit<=0 表示不限制：仓库里匹配的文本文件全部读取。"""
    picked = []
    for item in (listing if isinstance(listing, list) else []):
        if item.get("type") != "file" or not _match_ext(item.get("name"), exts):
            continue
        size = item.get("size")
        if size is not None and int(size) > 200000:
            continue
        picked.append(item)
        if limit and len(picked) >= limit:
            break
    return picked


def _github_texts(topic: dict, query: str, budget: _RepoBudget, per_repo: int = 0):
    per_page = max(3, min(30, budget.left))
    url = ("https://api.github.com/search/repositories?q=" + urllib.parse.quote(query)
           + f"&sort=stars&order=desc&per_page={per_page}")
    data = _read_json(url, 600000, {"Accept": "application/vnd.github+json"}, timeout=budget.timeout(25))
    repos = [
        {"path": item["full_name"], "branch": item.get("default_branch") or "main"}
        for item in data.get("items") or []
    ][:budget.left]
    files = []
    last_error = ""
    for repo in repos:
        if not budget.take():
            break
        try:
            listing = _read_json(
                f"https://api.github.com/repos/{repo['path']}/contents?ref={urllib.parse.quote(repo['branch'])}",
                900000, {"Accept": "application/vnd.github+json"}, timeout=budget.timeout(25),
            )
        except Exception as exc:
            last_error = str(exc)
            continue
        budget.done()
        for item in _pick_files(listing, topic["exts"], per_repo):
            try:
                raw = _read_limited(item["download_url"], 120000, timeout=budget.timeout(20))
                text = raw.decode("utf-8", errors="replace")
                if text.strip():
                    files.append({"path": item.get("path") or item.get("name") or repo["path"], "text": text})
            except Exception as exc:
                last_error = str(exc)
        if not budget.left:
            break
    return repos, files, last_error


def _gitcode_texts(topic: dict, query: str, budget: _RepoBudget, per_repo: int = 0):
    url = ("https://api.atomgit.com/api/v5/search?type=repo&q=" + urllib.parse.quote(query)
           + "&p=1&per_page=20")
    data = _read_json(url, 900000, timeout=budget.timeout(25))
    repos = [
        {"path": item.get("path_with_namespace") or "", "branch": item.get("default_branches") or "master"}
        for item in data.get("content") or []
        if item.get("path_with_namespace") and item.get("project_type") != "gh_mirrors"
    ][:budget.left]
    files = []
    last_error = ""
    for repo in repos:
        if not budget.take():
            break
        branch = urllib.parse.quote(repo["branch"])
        try:
            listing = _read_json(
                f"https://api.gitcode.com/api/v5/repos/{repo['path']}/contents/?ref={branch}",
                900000, timeout=budget.timeout(25))
        except Exception as exc:
            last_error = str(exc)
            continue
        budget.done()
        for item in _pick_files(listing, topic["exts"], per_repo):
            try:
                data = _read_json(
                    f"https://api.gitcode.com/api/v5/repos/{repo['path']}/contents/"
                    f"{urllib.parse.quote(item['path'])}?ref={branch}", 500000, timeout=budget.timeout(25))
                text = base64.b64decode(data.get("content") or "").decode("utf-8", errors="replace")
                if text.strip():
                    files.append({"path": item.get("path") or item.get("name") or repo["path"], "text": text})
            except Exception as exc:
                last_error = str(exc)
        if not budget.left:
            break
    return repos, files, last_error


def _gitee_texts(topic: dict, query: str, budget: _RepoBudget, per_repo: int = 0):
    per_page = max(3, min(30, budget.left))
    data = _read_json(
        "https://gitee.com/api/v5/search/repositories?q=" + urllib.parse.quote(query)
        + f"&sort=stars_count&order=desc&per_page={per_page}", 600000, timeout=budget.timeout(25))
    repos = [
        {"path": item.get("full_name") or "", "branch": item.get("default_branch") or "master"}
        for item in (data if isinstance(data, list) else []) if item.get("full_name")
    ][:budget.left]
    files = []
    last_error = ""
    for repo in repos:
        if not budget.take():
            break
        branch = urllib.parse.quote(repo["branch"])
        try:
            listing = _read_json(
                f"https://gitee.com/api/v5/repos/{repo['path']}/contents/?ref={branch}",
                900000, timeout=budget.timeout(25))
        except Exception as exc:
            last_error = str(exc)
            continue
        budget.done()
        for item in _pick_files(listing, topic["exts"], per_repo):
            try:
                data = _read_json(
                    f"https://gitee.com/api/v5/repos/{repo['path']}/contents/"
                    f"{urllib.parse.quote(item['path'])}?ref={branch}", 500000, timeout=budget.timeout(25))
                text = base64.b64decode(data.get("content") or "").decode("utf-8", errors="replace")
                if text.strip():
                    files.append({"path": item.get("path") or item.get("name") or repo["path"], "text": text})
            except Exception as exc:
                last_error = str(exc)
        if not budget.left:
            break
    return repos, files, last_error


def _sft_record(path: str, chunk: str) -> dict:
    subject = (path or "这段内容").strip()
    return {
        "conversations": [
            {"role": "user", "content": f"请阅读 {subject} 并说明它的内容与用途。"},
            {"role": "assistant", "content": chunk},
        ]
    }


# ---------------------------------------------------------------- 博客 / 大站语料抓取
# 除代码托管平台外，从维基百科、掘金、博客园等公开站点按关键词抓取文章正文。

def _wiki_texts(topic: dict, query: str, budget: _RepoBudget, per_repo: int = 0):
    """维基百科：按关键词搜条目，取摘要正文。"""
    search_url = ("https://zh.wikipedia.org/w/api.php?action=query&list=search&format=json"
                  f"&srlimit=10&srsearch=" + urllib.parse.quote(query))
    data = _read_json(search_url, 400000, {"Accept": "application/json"}, timeout=budget.timeout(20))
    titles = [item.get("title") for item in (data.get("query") or {}).get("search") or [] if item.get("title")]
    files = []
    last_error = ""
    for title in titles[:max(1, budget.left)]:
        if not budget.take():
            break
        try:
            extract_url = ("https://zh.wikipedia.org/w/api.php?action=query&prop=extracts&explaintext=1"
                           "&format=json&exintro=1&titles=" + urllib.parse.quote(title))
            page_data = _read_json(extract_url, 600000, timeout=budget.timeout(20))
            pages = (page_data.get("query") or {}).get("pages") or {}
            for page in pages.values():
                text = str(page.get("extract") or "")
                if len(text.strip()) >= 200:
                    files.append({"path": f"维基百科/{title}", "text": text})
        except Exception as exc:
            last_error = str(exc)
        budget.done()
    return titles, files, last_error


def _juejin_texts(topic: dict, query: str, budget: _RepoBudget, per_repo: int = 0):
    """掘金：按关键词搜文章，取正文。"""
    search_url = ("https://api.juejin.cn/search_api/v1/search?aid=2608&spider=0"
                  "&query=" + urllib.parse.quote(query) + "&limit=10&offset=0&search_type=0")
    data = _read_json(search_url, 600000, timeout=budget.timeout(25))
    items = []
    for entry in (data.get("data") or [])[:max(1, budget.left)]:
        payload = entry.get("result_model") or {}
        article_id = payload.get("article_id") or payload.get("id")
        if article_id:
            items.append({"id": str(article_id), "title": payload.get("title") or ""})
    files = []
    last_error = ""
    for item in items:
        if not budget.take():
            break
        try:
            detail_url = f"https://api.juejin.cn/content_api/v1/article/detail?aid=2608&spider=0&article_id={item['id']}"
            detail = _read_json(detail_url, 900000, timeout=budget.timeout(20))
            info = (detail.get("data") or {}).get("article_info") or {}
            markup = str(info.get("mark_content") or info.get("content") or "")
            text = re.sub(r"<[^>]+>", " ", markup)
            text = re.sub(r"\s+", " ", text).strip()
            if len(text) >= 300:
                files.append({"path": f"掘金/{item['title'] or item['id']}", "text": text})
        except Exception as exc:
            last_error = str(exc)
        budget.done()
    return items, files, last_error


def _cnblogs_texts(topic: dict, query: str, budget: _RepoBudget, per_repo: int = 0):
    """博客园：按关键词搜随笔，抓正文。"""
    search_url = ("https://zzk.cnblogs.com/s/blogpost?w=" + urllib.parse.quote(query))
    files = []
    last_error = ""
    try:
        raw = _read_limited(search_url, 600000, {"Accept": "text/html"}, timeout=budget.timeout(25))
        html = raw.decode("utf-8", errors="replace")
        links = re.findall(r'href="(https?://www\.cnblogs\.com/[^"]+?/p/\d+\.html)"', html)
        if not links:
            links = re.findall(r'href="(/[^"]+?/p/\d+\.html)"', html)
            links = ["https://www.cnblogs.com" + link for link in links]
    except Exception as exc:
        return [], [], str(exc)
    for link in links[:max(1, budget.left)]:
        if not budget.take():
            break
        try:
            raw = _read_limited(link, 700000, timeout=budget.timeout(20))
            page = raw.decode("utf-8", errors="replace")
            m = re.search(r'<div id="cnblogs_post_body"[^>]*>(.*?)</div>', page, re.S)
            body = m.group(1) if m else page
            text = re.sub(r"<(script|style)[^>]*>.*?</\1>", " ", body, flags=re.S)
            text = re.sub(r"<[^>]+>", "\n", text)
            text = re.sub(r"\n{2,}", "\n\n", text).strip()
            if len(text) >= 300:
                files.append({"path": f"博客园/{link.rsplit('/', 1)[-1]}", "text": text})
        except Exception as exc:
            last_error = str(exc)
        budget.done()
    return links, files, last_error


NETWORK_SOURCES = {
    "github": ("GitHub", lambda t, q, b: _github_texts(t, q, b)),
    "gitcode": ("GitCode", lambda t, q, b: _gitcode_texts(t, q, b)),
    "gitee": ("Gitee", lambda t, q, b: _gitee_texts(t, q, b)),
    "wikipedia": ("维基百科", lambda t, q, b: _wiki_texts(t, q, b)),
    "juejin": ("掘金", lambda t, q, b: _juejin_texts(t, q, b)),
    "cnblogs": ("博客园", lambda t, q, b: _cnblogs_texts(t, q, b)),
}


def network_fetch(payload: dict) -> dict:
    topic_id = str(payload.get("topic") or "code")
    topic = next((item for item in NET_TOPICS if item["id"] == topic_id), NET_TOPICS[0])
    task = "sft" if str(payload.get("task") or "").lower() in ("sft", "finetune", "fine-tune") else "pretrain"
    keyword = re.sub(r"\s+", " ", str(payload.get("keyword") or "")).strip()[:80]
    limit = max(50, min(MAX_COUNT, int(payload.get("limit") or MAX_COUNT)))
    budget = _RepoBudget(payload.get("count") or 3)
    requested = payload.get("sources") or list(NETWORK_SOURCES.keys())
    sources = [str(item) for item in requested if str(item) in NETWORK_SOURCES]
    if not sources:
        sources = list(NETWORK_SOURCES.keys())
    query = keyword or topic["query_gh"] or "stars:>1000"
    other_query = keyword or topic["query_other"] or query

    statuses = []
    lines = []
    seen = set()
    chars_total = 0
    for name in sources:
        if not budget.take():
            break
        label, handler = NETWORK_SOURCES[name]
        use_query = other_query if name in ("gitcode", "gitee", "wikipedia", "juejin", "cnblogs") else query
        before = budget.browsed
        try:
            repos, files, last_error = handler(topic, use_query, budget)
        except Exception as exc:
            message = str(exc)
            if "403" in message and name == "github":
                message = "GitHub 接口限流，请稍后再试"
            elif "429" in message:
                message = "请求过于频繁，被来源限流"
            statuses.append(_status(name, label, "error", message[:160]))
            continue
        used = budget.browsed - before
        if not files:
            if last_error and ("429" in last_error or "403" in last_error):
                detail = "接口限流，请稍后再试"
            elif repos:
                detail = "来源里没有可读取的文本"
            else:
                detail = "没有搜到匹配的内容"
            statuses.append(_status(name, label, "empty", detail, 0, 0))
            continue
        added = 0
        chars = sum(len(entry["text"]) for entry in files)
        for entry in files:
            for chunk in _chunk_text(entry["text"]):
                digest = hashlib.sha1(chunk.encode("utf-8", errors="replace")).hexdigest()
                if digest in seen:
                    continue
                seen.add(digest)
                record = _sft_record(entry["path"], chunk) if task == "sft" else {"text": chunk}
                lines.append(json.dumps(record, ensure_ascii=False))
                chars_total += len(chunk)
                added += 1
                if len(lines) >= limit:
                    break
            if len(lines) >= limit:
                break
        statuses.append(_status(
            name, label, "ok",
            f"{used} 个页面 · {len(files)} 篇内容 · 新增 {added} 条", len(files), chars))
        if len(lines) >= limit or not budget.left:
            break

    if not lines:
        detail = "；".join(f"{item['label']}：{item['message']}" for item in statuses)
        if budget.timed_out():
            detail = "浏览超时，已保留当前结果。 " + detail
        elif not budget.left:
            detail = "已完成设定的浏览数量。 " + detail
        raise ValueError("没有抓取到可用文本。 " + detail)

    saved = datasets.save_lines(lines, f"network_{task}_{topic_id}_{len(lines)}.jsonl")
    saved.update({
        "network": True, "task": task, "topic": topic_id, "keyword": keyword,
        "sources": statuses, "records": len(lines), "chars": chars_total,
        "repo_count": budget.count,
        "repos_browsed": budget.browsed,
        "max_rows": limit,
        "timed_out": budget.timed_out(),
        "elapsed_seconds": round(time.monotonic() - budget.started, 1),
    })
    return saved
