"""路径与应用运行环境识别。"""
import os
import sys

APP_NAME = "MiniMind Pro"
VERSION = "10.0.0"
ENGINE_PORT = 8686


def is_frozen() -> bool:
    return bool(getattr(sys, "frozen", False))


def app_dir() -> str:
    """应用所在目录：打包后为可执行文件目录，源码运行时为仓库根目录。"""
    if is_frozen():
        return os.path.dirname(os.path.abspath(sys.executable))
    return os.path.dirname(os.path.dirname(os.path.abspath(__file__)))


def resource_dir() -> str:
    """只读资源目录（PyInstaller 解包目录 / 项目根目录）。"""
    return getattr(sys, "_MEIPASS", app_dir())


def webui_dir() -> str:
    return os.path.join(resource_dir(), "webui")


def is_android() -> bool:
    if "ANDROID_ROOT" in os.environ or "ANDROID_DATA" in os.environ:
        return True
    return "com.termux" in os.environ.get("PREFIX", "")


def _writable(path: str) -> bool:
    try:
        os.makedirs(path, exist_ok=True)
        probe = os.path.join(path, ".mp_write_test")
        with open(probe, "w", encoding="utf-8") as fh:
            fh.write("ok")
        os.remove(probe)
        return True
    except Exception:
        return False


def _android_workspace() -> str:
    candidates = [
        "/sdcard/Download/MiniMindPro",
        os.path.expanduser("~/storage/downloads/MiniMindPro"),
        os.path.expanduser("~/storage/shared/Download/MiniMindPro"),
        os.path.expanduser("~/MiniMindPro"),
    ]
    for path in candidates:
        if _writable(path):
            return path
    return os.path.expanduser("~/MiniMindPro")


_WORKSPACE = None


def workspace_root() -> str:
    """工作目录：电脑端默认与应用同目录，手机端默认下载目录。"""
    global _WORKSPACE
    if _WORKSPACE:
        return _WORKSPACE
    env = os.environ.get("MINIMIND_PRO_WORKSPACE")
    if env:
        _WORKSPACE = os.path.abspath(os.path.expanduser(env))
    elif is_android():
        _WORKSPACE = _android_workspace()
    else:
        base = app_dir()
        # macOS .app 是应用包，训练文件放在 .app 所在目录，不写进包内部
        if sys.platform == "darwin" and is_frozen() and base.endswith(".app/Contents/MacOS"):
            base = os.path.abspath(os.path.join(base, "..", "..", ".."))
        if _writable(base):
            _WORKSPACE = base
        else:
            _WORKSPACE = os.path.expanduser("~/MiniMindPro")
    os.makedirs(_WORKSPACE, exist_ok=True)
    return _WORKSPACE


def workspace_path(*parts: str) -> str:
    path = os.path.join(workspace_root(), *parts)
    parent = path if not os.path.splitext(path)[1] else os.path.dirname(path)
    os.makedirs(parent, exist_ok=True)
    return path


def datasets_dir() -> str:
    return workspace_path("datasets")


def out_dir() -> str:
    return workspace_path("out")


def checkpoints_dir() -> str:
    return workspace_path("checkpoints")


def logs_dir() -> str:
    return workspace_path("logs")


def config_file() -> str:
    return workspace_path("config.json")


def human_size(num: float) -> str:
    for unit in ("B", "KB", "MB", "GB", "TB"):
        if num < 1024 or unit == "TB":
            return f"{num:.1f} {unit}" if unit != "B" else f"{int(num)} B"
        num /= 1024
    return f"{num:.1f} TB"
