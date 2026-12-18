#!/usr/bin/env bash
# MiniMind Pro Linux：注册开始菜单项（不复制文件，随解压目录使用）
set -euo pipefail

HERE="$(cd "$(dirname "${BASH_SOURCE[0]}")" && pwd)"
EXE="$HERE/MiniMindPro"

if [ ! -f "$EXE" ]; then
  echo "找不到可执行文件：$EXE" >&2
  echo "请确认脚本与 MiniMindPro 在同一个目录。" >&2
  exit 1
fi
chmod +x "$EXE" 2>/dev/null || true

APPS="${XDG_DATA_HOME:-$HOME/.local/share}/applications"
ICONS="${XDG_DATA_HOME:-$HOME/.local/share}/icons/hicolor/512x512/apps"
mkdir -p "$APPS" "$ICONS"

if [ -f "$HERE/minimind-pro.png" ]; then
  cp -f "$HERE/minimind-pro.png" "$ICONS/minimind-pro.png"
fi

cat > "$APPS/minimind-pro.desktop" <<EOF
[Desktop Entry]
Type=Application
Name=MiniMind Pro
Comment=Graphical training workbench for MiniMind
Exec="$EXE"
Icon=minimind-pro
Terminal=false
Categories=Development;Education;
EOF
chmod +x "$APPS/minimind-pro.desktop"

if command -v update-desktop-database >/dev/null 2>&1; then
  update-desktop-database "$APPS" >/dev/null 2>&1 || true
fi

echo "已注册桌面图标：$APPS/minimind-pro.desktop"
echo "直接运行：$EXE"
echo "无桌面环境时：$EXE --no-window  （然后用浏览器打开 http://127.0.0.1:8686）"
