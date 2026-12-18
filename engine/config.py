"""应用配置的读写。"""
import json
import os
import secrets
import threading

from . import paths

_LOCK = threading.RLock()

DEFAULTS = {
    "minimind_root": "",
    "python_path": "",
    "port": paths.ENGINE_PORT,
    "lan_enabled": False,
    "lan_token": "",
    "theme": "dark",
    "ui_style": "fancy",
    "ui_lang": "",
    "pip_index": "",
    "device": "",
    "auto_scroll_log": True,
    "last_task": "pretrain",
    "task_params": {},
    "chat_params": {"temperature": 0.85, "top_p": 0.95, "max_new_tokens": 1024},
}


def _ensure_token(cfg):
    if not cfg.get("lan_token"):
        cfg["lan_token"] = secrets.token_urlsafe(9)
    return cfg


def load() -> dict:
    with _LOCK:
        cfg = dict(DEFAULTS)
        path = paths.config_file()
        if os.path.exists(path):
            try:
                with open(path, "r", encoding="utf-8") as fh:
                    data = json.load(fh)
                if isinstance(data, dict):
                    cfg.update({k: v for k, v in data.items() if k in DEFAULTS})
            except Exception:
                pass
        _ensure_token(cfg)
        return cfg


def save(cfg: dict) -> dict:
    with _LOCK:
        merged = dict(DEFAULTS)
        merged.update({k: v for k, v in (cfg or {}).items() if k in DEFAULTS})
        _ensure_token(merged)
        path = paths.config_file()
        tmp = path + ".tmp"
        with open(tmp, "w", encoding="utf-8") as fh:
            json.dump(merged, fh, ensure_ascii=False, indent=2)
        os.replace(tmp, path)
        return merged


def update(patch: dict) -> dict:
    with _LOCK:
        cfg = load()
        cfg.update({k: v for k, v in (patch or {}).items() if k in DEFAULTS})
        return save(cfg)


def detect_minimind_root(hint: str = "") -> str:
    """在常见位置查找 MiniMind 项目目录。"""
    candidates = []
    if hint:
        candidates.append(os.path.expanduser(hint))
    base = paths.app_dir()
    ws = paths.workspace_root()
    candidates += [
        os.path.join(ws, "minimind"),
        os.path.join(base, "minimind"),
        os.path.expanduser("~/minimind"),
        os.path.expanduser("~/MiniMind"),
        os.path.expanduser("~/projects/minimind"),
        base,
    ]
    for cand in candidates:
        if not cand:
            continue
        scripts = os.path.join(cand, "trainer", "train_pretrain.py")
        legacy = os.path.join(cand, "train_pretrain.py")
        if os.path.exists(scripts) or os.path.exists(legacy):
            return os.path.abspath(cand)
    return ""
