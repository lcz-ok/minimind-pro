#!/data/data/com.termux/files/usr/bin/bash
# =============================================================
# MiniMind Pro · 手机本机训练引擎（Termux 版）
# 适用：Android 8+，建议 8GB 内存、预留 12GB 存储
# 做法：用 proot 安装一个 Ubuntu，在里面装 CPU 版 PyTorch，
#      再启动 MiniMind Pro 内置服务，手机 App 连接 127.0.0.1:8686。
# =============================================================
set -e

BLUE='\033[38;5;45m'; GREEN='\033[38;5;48m'; YELLOW='\033[38;5;221m'; NC='\033[0m'
say() { printf "${BLUE}[MiniMind Pro]${NC} %s\n" "$1"; }
ok()  { printf "${GREEN}✓${NC} %s\n" "$1"; }
warn(){ printf "${YELLOW}!${NC} %s\n" "$1"; }

REPO_APP="https://github.com/lcz-ok/minimind-pro.git"
REPO_KERNEL="https://github.com/jingyaogong/minimind.git"
WORKDIR="/sdcard/Download/MiniMindPro"
PORT="8686"

say "1/5 准备 Termux 基础工具"
pkg update -y >/dev/null 2>&1 || true
pkg install -y proot-distro git termux-tools >/dev/null 2>&1 || pkg install -y proot-distro git

say "2/5 申请存储权限（用于把权重保存到下载目录）"
if [ ! -d "$HOME/storage" ]; then
  termux-setup-storage || true
  sleep 2
fi
mkdir -p "$WORKDIR" 2>/dev/null || warn "暂时无法创建 $WORKDIR，稍后可重试"

say "3/5 安装 Ubuntu 环境（首次约 1-2 分钟）"
if ! proot-distro list --installed 2>/dev/null | grep -q ubuntu; then
  proot-distro install ubuntu
fi
ok "Ubuntu 就绪"

say "4/5 安装 Python / PyTorch / MiniMind（首次较慢，建议 WiFi）"
proot-distro login ubuntu --bind /sdcard:/sdcard -- bash -lc '
  set -e
  export DEBIAN_FRONTEND=noninteractive
  apt-get update -y >/dev/null
  apt-get install -y python3 python3-pip git curl >/dev/null
  python3 -m pip install --upgrade pip >/dev/null
  if [ ! -d /root/minimind-pro ]; then
    git clone --depth 1 '"$REPO_APP"' /root/minimind-pro
  else
    git -C /root/minimind-pro pull --ff-only || true
  fi
  if [ ! -d /root/minimind ]; then
    git clone --depth 1 '"$REPO_KERNEL"' /root/minimind
  else
    git -C /root/minimind pull --ff-only || true
  fi
  python3 - <<PYEOF
import importlib.util, sys, subprocess
need = [m for m in ("torch", "transformers", "datasets") if importlib.util.find_spec(m) is None]
if need:
    subprocess.check_call([sys.executable, "-m", "pip", "install", "torch",
        "--index-url", "https://download.pytorch.org/whl/cpu"])
    subprocess.check_call([sys.executable, "-m", "pip", "install",
        "transformers", "datasets", "numpy", "pyarrow"])
print("deps ok")
PYEOF
  cat > /root/start_engine.sh <<"EOS"
#!/bin/bash
cd /root/minimind-pro
MINIMIND_PRO_WORKSPACE=/sdcard/Download/MiniMindPro exec python3 run.py --no-window --port '"$PORT"'
EOS
  chmod +x /root/start_engine.sh
'

say "5/5 启动训练引擎"
warn "引擎运行期间请勿关闭 Termux 窗口（可下拉通知栏保持前台服务）"
say "手机 App / 浏览器打开：http://127.0.0.1:$PORT"
say "训练产物保存在：$WORKDIR"
proot-distro login ubuntu --bind /sdcard:/sdcard -- bash /root/start_engine.sh
