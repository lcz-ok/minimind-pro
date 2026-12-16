"""运行环境检测、内核获取、依赖安装。"""
import json
import os
import shutil
import socket
import subprocess
import sys
import time

from . import jobs, paths

_PROBE_CACHE = {"key": None, "t": 0, "data": None}
_PY_CACHE = {"path": None}

PROBE_SRC = r"""
import json, os, sys, shutil
info = {"python": sys.version.split()[0], "executable": sys.executable, "ok": True}
for mod in ("torch", "transformers", "datasets", "numpy", "pyarrow", "wandb", "accelerate"):
    try:
        m = __import__(mod)
        info[mod] = getattr(m, "__version__", "已安装")
    except Exception:
        info[mod] = None
if info.get("torch"):
    try:
        import torch
        info["cuda"] = bool(torch.cuda.is_available())
        info["cuda_name"] = torch.cuda.get_device_name(0) if info["cuda"] else ""
        info["cuda_version"] = torch.version.cuda or ""
        info["mps"] = bool(getattr(torch.backends, "mps", None) and torch.backends.mps.is_available())
    except Exception as exc:
        info["cuda"] = False
        info["cuda_name"] = ""
        info["cuda_version"] = ""
        info["mps"] = False
        info["torch_error"] = str(exc)
info["cpu_count"] = os.cpu_count()
try:
    info["ram_gb"] = round(os.sysconf("SC_PAGE_SIZE") * os.sysconf("SC_PHYS_PAGES") / 1024**3, 1)
except Exception:
    info["ram_gb"] = None
try:
    info["disk_free_gb"] = round(shutil.disk_usage(sys.argv[1]).free / 1024**3, 1)
except Exception:
    info["disk_free_gb"] = None
print("MP_JSON:" + json.dumps(info))
"""


def _run(cmd, timeout=60, cwd=None):
    try:
        proc = subprocess.run(cmd, capture_output=True, timeout=timeout, cwd=cwd,
                              text=True, encoding="utf-8", errors="replace")
        return proc.returncode, (proc.stdout or "") + (proc.stderr or "")
    except FileNotFoundError:
        return 127, "not found"
    except subprocess.TimeoutExpired:
        return 124, "timeout"


def resolve_python(configured: str = "") -> str:
    if configured and os.path.exists(configured) and _PY_CACHE["path"] == configured:
        return configured
    candidates = []
    if configured:
        candidates.append(configured)
    env_py = os.environ.get("MINIMIND_PRO_PYTHON")
    if env_py:
        candidates.append(env_py)
    if os.name == "nt":
        candidates += ["python", "py -3"]
    else:
        candidates += ["python3", "python"]
    if not paths.is_frozen() and sys.executable:
        candidates.append(sys.executable)
    for cand in candidates:
        if os.path.sep in cand and not os.path.exists(cand):
            continue
        parts = cand.split() if " " in cand else [cand]
        code, _ = _run(parts + ["-c", "import sys;print(sys.version_info[:2])"], timeout=12)
        if code == 0:
            _PY_CACHE["path"] = cand
            return cand
    return ""


def probe(configured_python: str = "", force=False) -> dict:
    python = resolve_python(configured_python)
    key = (python, paths.workspace_root())
    if not force and _PROBE_CACHE["data"] and _PROBE_CACHE["key"] == key and time.time() - _PROBE_CACHE["t"] < 20:
        return _PROBE_CACHE["data"]
    data = {
        "ok": False, "python": None, "executable": python, "torch": None, "transformers": None,
        "datasets": None, "numpy": None, "pyarrow": None, "wandb": None, "accelerate": None,
        "cuda": False, "cuda_name": "", "cuda_version": "", "mps": False,
        "cpu_count": os.cpu_count(), "ram_gb": None, "disk_free_gb": None,
    }
    if python:
        script = os.path.join(paths.workspace_path("logs"), f".probe_{os.getpid()}_{int(time.time()*1000)%100000}.py")
        try:
            with open(script, "w", encoding="utf-8") as fh:
                fh.write(PROBE_SRC)
            parts = python.split() if " " in python else [python]
            code, out = _run(parts + [script, paths.workspace_root()], timeout=90)
            for line in out.splitlines():
                if line.startswith("MP_JSON:"):
                    data.update(json.loads(line[len("MP_JSON:"):]))
                    data["ok"] = True
                    break
        finally:
            try:
                os.remove(script)
            except Exception:
                pass
    _PROBE_CACHE.update({"key": key, "t": time.time(), "data": data})
    return data


def system_info():
    ips = []
    try:
        host = socket.gethostname()
        for info in socket.getaddrinfo(host, None):
            addr = info[4][0]
            if "." in addr and not addr.startswith("127.") and addr not in ips:
                ips.append(addr)
    except Exception:
        pass
    if not ips:
        try:
            sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
            sock.connect(("8.8.8.8", 80))
            ips.append(sock.getsockname()[0])
            sock.close()
        except Exception:
            pass
    return {
        "platform": sys.platform,
        "os_name": {"darwin": "macOS", "win32": "Windows", "linux": "Linux"}.get(sys.platform, sys.platform),
        "android": paths.is_android(),
        "hostname": socket.gethostname(),
        "ips": ips,
        "workspace": paths.workspace_root(),
        "app_dir": paths.app_dir(),
        "version": paths.VERSION,
        "frozen": paths.is_frozen(),
    }


def clone_minimind(url: str = "", dest: str = ""):
    target = os.path.abspath(os.path.expanduser(dest or os.path.join(paths.workspace_root(), "minimind")))
    repo = url or "https://github.com/jingyaogong/minimind.git"
    if os.path.isdir(os.path.join(target, ".git")):
        return jobs.start("更新 MiniMind 内核", ["git", "-C", target, "pull", "--ff-only", "--depth", "1"], target)
    os.makedirs(os.path.dirname(target) or ".", exist_ok=True)
    if os.path.isdir(target) and os.listdir(target):
        raise FileExistsError(f"目录已存在且不为空：{target}")
    return jobs.start("获取 MiniMind 内核", ["git", "clone", "--depth", "1", repo, target],
                      os.path.dirname(target) or ".")


PACKAGE_SETS = {
    "minimal": {
        "label": "训练最小依赖",
        "desc": "torch + transformers + datasets + numpy + pyarrow，足够跑通全部训练脚本",
        "packages": ["transformers>=4.40", "datasets", "numpy", "pyarrow"],
    },
    "wandb": {"label": "实验记录（可选）", "desc": "wandb 训练曲线云端记录", "packages": ["wandb"]},
    "extra": {"label": "常用扩展", "desc": "accelerate / jsonlines / tqdm", "packages": ["accelerate", "jsonlines", "tqdm"]},
    "webdemo": {"label": "官方对话演示", "desc": "官方 web_demo 所需的 flask 等", "packages": ["flask", "flask-cors"]},
}

TORCH_INDEX = {
    "default": "",
    "cpu": "https://download.pytorch.org/whl/cpu",
    "cu121": "https://download.pytorch.org/whl/cu121",
    "cu124": "https://download.pytorch.org/whl/cu124",
    "cu126": "https://download.pytorch.org/whl/cu126",
}


def install(python: str, sets, torch_flavor: str = "default", pip_index: str = ""):
    parts = python.split() if " " in python else [python]
    packages = []
    for name in sets or []:
        info = PACKAGE_SETS.get(name)
        if info:
            packages += info["packages"]
    if not packages:
        raise ValueError("没有选择要安装的依赖")
    base = parts + ["-m", "pip", "install", "--upgrade"]
    index_args = ["-i", pip_index] if pip_index else []
    commands = []
    flavor = torch_flavor or "default"
    if flavor == "skip":
        commands.append(base + index_args + packages)
    elif flavor == "default":
        commands.append(base + index_args + ["torch", "torchvision"] + packages)
    else:
        torch_index = TORCH_INDEX.get(flavor, "")
        commands.append(base + ["torch", "torchvision", "--index-url", torch_index])
        commands.append(base + index_args + packages)
    label = "安装训练依赖"
    return jobs.start_sequence(label, commands, paths.workspace_root())


def open_path(path: str) -> bool:
    path = os.path.abspath(os.path.expanduser(path or paths.workspace_root()))
    if paths.is_android():
        code, _ = _run(["termux-open", path], timeout=10)
        return code == 0
    try:
        if sys.platform == "win32":
            os.startfile(path)  # type: ignore[attr-defined]
        elif sys.platform == "darwin":
            subprocess.Popen(["open", path])
        else:
            subprocess.Popen(["xdg-open", path])
        return True
    except Exception:
        return False
