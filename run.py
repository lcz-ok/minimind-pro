#!/usr/bin/env python3
"""MiniMind Pro 启动入口：内置服务 + 桌面窗口（无窗口时可用浏览器打开）。"""
import argparse
import os
import socket
import sys
import threading
import time
import webbrowser

from engine import paths, server


def _local_ip():
    try:
        sock = socket.socket(socket.AF_INET, socket.SOCK_DGRAM)
        sock.connect(("8.8.8.8", 80))
        ip = sock.getsockname()[0]
        sock.close()
        return ip
    except Exception:
        return "127.0.0.1"


class Bridge:
    """暴露给页面脚本的桌面能力（文件夹选择等）。"""

    def __init__(self):
        self.window = None

    def pick_folder(self):
        try:
            import webview

            dialog = getattr(webview, "FOLDER_DIALOG", None) or webview.FileDialog.FOLDER
            result = self.window.create_file_dialog(dialog)
            return result[0] if result else ""
        except Exception:
            return ""

    def pick_file(self, file_types=("数据文件 (*.jsonl;*.json;*.txt;*.md)", "所有文件 (*.*)")):
        try:
            import webview

            dialog = getattr(webview, "OPEN_DIALOG", None) or webview.FileDialog.OPEN
            result = self.window.create_file_dialog(dialog, allow_multiple=False,
                                                    file_types=file_types)
            return result[0] if result else ""
        except Exception:
            return ""

    def open_external(self, url):
        try:
            webbrowser.open(url)
            return True
        except Exception:
            return False


def main():
    parser = argparse.ArgumentParser(description="MiniMind Pro")
    parser.add_argument("--port", type=int, default=0)
    parser.add_argument("--host", default="0.0.0.0")
    parser.add_argument("--no-window", action="store_true", help="只启动服务，用浏览器访问")
    parser.add_argument("--browser", action="store_true", help="强制在浏览器打开界面")
    args = parser.parse_args()

    httpd = server.serve(host=args.host, port=args.port)
    port = httpd.server_address[1]
    url = f"http://127.0.0.1:{port}/"
    thread = threading.Thread(target=httpd.serve_forever, daemon=True)
    thread.start()

    print(f"[MiniMind Pro] 服务已启动：{url}")
    print(f"[MiniMind Pro] 手机访问：http://{_local_ip()}:{port}/  （在应用内「设置 → 手机连接」可查看带令牌的地址）")
    print(f"[MiniMind Pro] 工作目录：{paths.workspace_root()}")

    if args.no_window:
        try:
            while True:
                time.sleep(3600)
        except KeyboardInterrupt:
            pass
        return

    use_browser = args.browser
    if not use_browser:
        try:
            import webview

            bridge = Bridge()
            try:
                window = webview.create_window(
                    f"{paths.APP_NAME} {paths.VERSION}", url,
                    width=1320, height=880, min_size=(980, 640),
                    background_color="#0b1017", js_api=bridge,
                )
            except TypeError:
                window = webview.create_window(
                    f"{paths.APP_NAME} {paths.VERSION}", url,
                    width=1320, height=880, min_size=(980, 640), js_api=bridge,
                )
            bridge.window = window
            webview.start()
            return
        except Exception as exc:  # 缺少运行库时回退到浏览器
            print(f"[MiniMind Pro] 桌面窗口不可用（{exc}），改用浏览器打开")
            use_browser = True
    if use_browser:
        webbrowser.open(url)
        try:
            while True:
                time.sleep(3600)
        except KeyboardInterrupt:
            pass


if __name__ == "__main__":
    sys.exit(main())
