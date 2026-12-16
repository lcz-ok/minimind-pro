"""训练产物（模型权重 / 断点）管理。"""
import os
import re
import time

from . import paths

WEIGHT_EXTS = (".pth", ".pt", ".bin", ".safetensors", ".gguf")
_TAG_LABEL = {
    "pretrain": "预训练权重",
    "full_sft": "SFT 权重",
    "lora": "LoRA 权重",
    "dpo": "DPO 权重",
    "rlhf": "RLHF 权重",
}


def _roots():
    return [(paths.out_dir(), "模型输出"), (paths.checkpoints_dir(), "训练断点")]


def _tag(name: str):
    stem = os.path.splitext(name)[0]
    probe = stem.lower()
    for key, label in _TAG_LABEL.items():
        if probe.startswith(key):
            return key, label
    return "other", "权重文件"


def listing():
    items = []
    for root, label in _roots():
        if not os.path.isdir(root):
            continue
        for dirpath, dirnames, filenames in os.walk(root):
            depth = os.path.relpath(dirpath, root).count(os.sep)
            if depth > 1:
                dirnames[:] = []
                continue
            for name in filenames:
                if not name.lower().endswith(WEIGHT_EXTS):
                    continue
                path = os.path.join(dirpath, name)
                try:
                    stat = os.stat(path)
                except OSError:
                    continue
                tag, tag_label = _tag(name)
                hidden = re.search(r"_(\d{2,4})(?:_moe)?\.(?:pth|pt|bin|safetensors)$", name)
                items.append({
                    "name": name,
                    "rel": os.path.relpath(path, paths.workspace_root()),
                    "group": label,
                    "size": stat.st_size,
                    "mtime": stat.st_mtime,
                    "tag": tag,
                    "tag_label": tag_label,
                    "hidden_size": int(hidden.group(1)) if hidden else None,
                    "downloadable": True,
                })
    items.sort(key=lambda it: it["mtime"], reverse=True)
    return items


def resolve(rel: str) -> str:
    base = paths.workspace_root()
    path = os.path.abspath(os.path.join(base, rel))
    if not path.startswith(os.path.abspath(base) + os.sep):
        raise PermissionError("非法的文件路径")
    if not os.path.isfile(path):
        raise FileNotFoundError(rel)
    return path


def delete(rel: str) -> bool:
    path = resolve(rel)
    if not path.lower().endswith(WEIGHT_EXTS):
        raise PermissionError("只能删除模型权重文件")
    os.remove(path)
    return True


def weight_prefixes():
    prefixes = set()
    for item in listing():
        stem = os.path.splitext(item["name"])[0]
        stem = re.sub(r"_\d{2,4}(?:_moe)?$", "", stem)
        prefixes.add(stem)
    return sorted(prefixes)


def stats():
    items = listing()
    return {
        "count": len(items),
        "size": sum(it["size"] for it in items),
        "latest": items[0] if items else None,
        "generated_at": time.time(),
    }
