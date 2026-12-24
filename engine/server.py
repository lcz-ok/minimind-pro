"""MiniMind Pro 内置服务：静态页面 + 本地 HTTP API。"""
import json
import os
import posixpath
import shutil
import time
import urllib.parse
from http.server import BaseHTTPRequestHandler, ThreadingHTTPServer

from . import artifacts, chat, config, datasets, envcheck, jobs, online, paths, trainer

STATIC_TYPES = {
    ".html": "text/html; charset=utf-8",
    ".js": "application/javascript; charset=utf-8",
    ".css": "text/css; charset=utf-8",
    ".json": "application/json; charset=utf-8",
    ".webmanifest": "application/manifest+json; charset=utf-8",
    ".svg": "image/svg+xml",
    ".png": "image/png",
    ".ico": "image/x-icon",
    ".txt": "text/plain; charset=utf-8",
    ".woff2": "font/woff2",
}


class ApiError(Exception):
    def __init__(self, message: str, status: int = 400):
        super().__init__(message)
        self.message = message
        self.status = status


def _minimind_info(cfg):
    root = config.detect_minimind_root(cfg.get("minimind_root", ""))
    if not root and cfg.get("minimind_root"):
        root = os.path.abspath(os.path.expanduser(cfg["minimind_root"]))
    scripts = {}
    for task in trainer.TEMPLATES:
        scripts[task] = os.path.exists(trainer.TrainingManager.script_path(root, trainer.TEMPLATES[task]["script"])) if root else False
    valid = bool(root) and any(scripts.values())
    return {
        "root": root,
        "configured": cfg.get("minimind_root", ""),
        "valid": valid,
        "scripts": scripts,
        "has_tokenizer": bool(root) and os.path.exists(os.path.join(root, "model", "tokenizer")),
        "has_model_code": bool(root) and os.path.exists(os.path.join(root, "model", "model_minimind.py")),
        "is_git": bool(root) and os.path.isdir(os.path.join(root, ".git")),
    }


def _lan_urls(cfg):
    info = envcheck.system_info()
    port = int(cfg.get("port") or paths.ENGINE_PORT)
    urls = [f"http://{ip}:{port}/?token={cfg.get('lan_token', '')}" for ip in info["ips"]]
    return {"urls": urls, "token": cfg.get("lan_token", ""), "enabled": bool(cfg.get("lan_enabled"))}


class Handler(BaseHTTPRequestHandler):
    server_version = f"MiniMindPro/{paths.VERSION}"
    protocol_version = "HTTP/1.1"

    # ------------------------------------------------------------ 基础工具
    def log_message(self, fmt, *args):  # 安静模式
        pass

    def _send_json(self, obj, status=200):
        body = json.dumps(obj, ensure_ascii=False).encode("utf-8")
        self.send_response(status)
        self.send_header("Content-Type", "application/json; charset=utf-8")
        self.send_header("Content-Length", str(len(body)))
        self.send_header("Cache-Control", "no-store")
        self._cors()
        self.end_headers()
        self.wfile.write(body)

    def _cors(self):
        self.send_header("Access-Control-Allow-Origin", "*")
        self.send_header("Access-Control-Allow-Headers", "Content-Type, X-MP-Token, Authorization")
        self.send_header("Access-Control-Allow-Methods", "GET, POST, DELETE, OPTIONS")

    def do_OPTIONS(self):
        self.send_response(204)
        self._cors()
        self.send_header("Content-Length", "0")
        self.end_headers()

    def _read_body(self):
        length = int(self.headers.get("Content-Length") or 0)
        if not length:
            return b""
        return self.rfile.read(length)

    def _json_body(self):
        raw = self._read_body()
        if not raw:
            return {}
        try:
            return json.loads(raw.decode("utf-8"))
        except Exception:
            raise ApiError("请求数据格式错误")

    def _query(self):
        parsed = urllib.parse.urlparse(self.path)
        return parsed.path, urllib.parse.parse_qs(parsed.query)

    # ------------------------------------------------------------ 鉴权
    def _authorized(self, qs):
        host = (self.client_address[0] or "").strip()
        if host in ("127.0.0.1", "::1", "localhost"):
            return True
        cfg = config.load()
        if not cfg.get("lan_enabled"):
            return False
        token = ""
        if "token" in qs and qs["token"]:
            token = qs["token"][0]
        elif self.headers.get("X-MP-Token"):
            token = self.headers.get("X-MP-Token")
        else:
            cookie = self.headers.get("Cookie") or ""
            for part in cookie.split(";"):
                if part.strip().startswith("mp_token="):
                    token = part.strip().split("=", 1)[1]
        return bool(token) and token == cfg.get("lan_token")

    # ------------------------------------------------------------ 路由
    def do_GET(self):
        path, qs = self._query()
        try:
            if not path.startswith("/api/"):
                return self._serve_static(path)
            if not self._authorized(qs):
                return self._send_json({"error": "未授权访问，请使用应用内显示的手机连接地址"}, 403)
            result = self._api_get(path, qs)
            if result is None:
                raise ApiError("接口不存在", 404)
            if isinstance(result, tuple) and result[0] == "__file__":
                return self._send_file(result[1], result[2]) if len(result) > 2 else self._send_file(result[1])
            return self._send_json(result)
        except ApiError as exc:
            return self._send_json({"error": exc.message}, exc.status)
        except FileNotFoundError as exc:
            return self._send_json({"error": str(exc) or "文件不存在"}, 404)
        except Exception as exc:
            return self._send_json({"error": f"服务异常：{exc}"}, 500)

    def do_POST(self):
        path, qs = self._query()
        try:
            if not self._authorized(qs):
                return self._send_json({"error": "未授权访问，请使用应用内显示的手机连接地址"}, 403)
            result = self._api_post(path, qs)
            if result is None:
                raise ApiError("接口不存在", 404)
            return self._send_json(result)
        except ApiError as exc:
            return self._send_json({"error": exc.message}, exc.status)
        except FileNotFoundError as exc:
            return self._send_json({"error": str(exc) or "文件不存在"}, 404)
        except (ValueError, RuntimeError) as exc:
            return self._send_json({"error": str(exc)}, 400)
        except Exception as exc:
            return self._send_json({"error": f"操作失败：{exc}"}, 500)

    def do_DELETE(self):
        return self.do_POST()

    # ------------------------------------------------------------ GET 接口
    def _api_get(self, path, qs):
        cfg = config.load()
        since = int((qs.get("since") or ["0"])[0])
        if path == "/api/health":
            return {"ok": True, "version": paths.VERSION}
        if path == "/api/app/update":
            try:
                return online.check_update()
            except Exception as exc:
                raise ApiError(f"检测更新失败：{exc}", 503)
        if path == "/api/bootstrap":
            return {
                "app": {"name": paths.APP_NAME, "version": paths.VERSION, **envcheck.system_info()},
                "settings": cfg,
                "minimind": _minimind_info(cfg),
                "datasets": datasets.listing(),
                "online": online.catalog(),
                "templates": trainer.MANAGER.template_list(),
                "artifacts": artifacts.listing(),
                "train": trainer.MANAGER.snapshot(0),
                "jobs": jobs.listing(),
                "convert_modes": datasets.CONVERT_MODES,
                "data_formats": datasets.DATA_FORMATS,
                "package_sets": envcheck.PACKAGE_SETS,
                "torch_index": envcheck.TORCH_INDEX,
                "model_presets": trainer.MODEL_PRESETS,
                "chat": chat.SESSION.status(),
                "lan": _lan_urls(cfg),
                "paths": {
                    "workspace": paths.workspace_root(),
                    "datasets": paths.datasets_dir(),
                    "out": paths.out_dir(),
                    "checkpoints": paths.checkpoints_dir(),
                    "logs": paths.logs_dir(),
                },
            }
        if path == "/api/env":
            force = (qs.get("force") or ["0"])[0] in ("1", "true")
            return {"env": envcheck.probe(cfg.get("python_path", ""), force=force),
                    "minimind": _minimind_info(cfg),
                    "python": envcheck.resolve_python(cfg.get("python_path", ""))}
        if path == "/api/datasets":
            return {"datasets": datasets.listing()}
        if path == "/api/online/catalog":
            return online.catalog()
        if path == "/api/datasets/preview":
            name = (qs.get("name") or [""])[0]
            limit = int((qs.get("limit") or ["10"])[0])
            return datasets.preview(name, max(1, min(limit, 50)))
        if path == "/api/datasets/raw":
            name = (qs.get("name") or [""])[0]
            target = os.path.join(paths.datasets_dir(), os.path.basename(name))
            return ("__file__", target, os.path.basename(name))
        if path == "/api/jobs":
            return {"jobs": jobs.listing()}
        if path.startswith("/api/jobs/"):
            job = jobs.get(path.split("/")[-1], since)
            if not job:
                raise ApiError("作业不存在", 404)
            return {"job": job}
        if path == "/api/train/status":
            return {"train": trainer.MANAGER.snapshot(since), "artifacts": artifacts.listing()[:30]}
        if path == "/api/artifacts":
            return {"artifacts": artifacts.listing(), "prefixes": artifacts.weight_prefixes()}
        if path == "/api/artifacts/download":
            rel = (qs.get("rel") or [""])[0]
            target = artifacts.resolve(rel)
            return ("__file__", target, os.path.basename(target))
        if path == "/api/chat/events":
            return chat.SESSION.events_since(since)
        if path == "/api/lan":
            return _lan_urls(cfg)
        if path == "/api/logs":
            return {"logs": _list_logs()}
        if path == "/api/logs/raw":
            name = os.path.basename((qs.get("name") or [""])[0])
            return ("__file__", os.path.join(paths.logs_dir(), name), name)
        raise ApiError("接口不存在", 404)

    # ------------------------------------------------------------ POST 接口
    def _api_post(self, path, qs):
        if path == "/api/settings":
            body = self._json_body()
            saved = config.update(body.get("settings") or body)
            return {"settings": saved, "minimind": _minimind_info(saved),
                    "lan": _lan_urls(saved), "paths": {"workspace": paths.workspace_root()}}
        if path == "/api/minimind/check":
            body = self._json_body()
            root = os.path.abspath(os.path.expanduser((body.get("path") or "").strip().strip('"')))
            cfg = config.save({**config.load(), "minimind_root": root})
            return {"settings": cfg, "minimind": _minimind_info(cfg)}
        if path == "/api/minimind/clone":
            body = self._json_body()
            job = envcheck.clone_minimind(body.get("url") or "", body.get("dest") or "")
            return {"job": job.snapshot(0)}
        if path == "/api/env/install":
            body = self._json_body()
            cfg = config.load()
            python = envcheck.resolve_python(cfg.get("python_path", ""))
            if not python:
                raise ApiError("没有找到可用的 Python，请先在设置里指定 Python 路径")
            job = envcheck.install(python, body.get("sets") or ["minimal"],
                                   body.get("torch") or "default",
                                   body.get("pip_index", cfg.get("pip_index", "")))
            return {"job": job.snapshot(0)}
        if path == "/api/jobs/stop":
            body = self._json_body()
            return {"stopped": jobs.stop(body.get("id") or "")}
        if path == "/api/datasets/import":
            body = self._json_body()
            return datasets.import_file(body.get("path") or "")
        if path == "/api/datasets/download-online":
            body = self._json_body()
            try:
                return online.download(body.get("source") or "", body.get("id") or "", body.get("count") or 10000)
            except ValueError:
                raise
            except Exception as exc:
                raise ApiError(f"下载失败：{exc}", 400)
        if path == "/api/network/fetch":
            body = self._json_body()
            try:
                return online.network_fetch(body)
            except ValueError:
                raise
            except Exception as exc:
                raise ApiError(f"抓取失败：{exc}", 400)
        if path == "/api/datasets/upload":
            name = (qs.get("name") or ["dataset.jsonl"])[0]
            data = self._read_body()
            if not data:
                raise ApiError("上传内容为空")
            return datasets.save_upload(name, data)
        if path == "/api/upload/temp":
            name = urllib.parse.unquote((qs.get("name") or ["data.txt"])[0])
            data = self._read_body()
            if not data:
                raise ApiError("上传内容为空")
            temp_dir = paths.workspace_path("tmp")
            target = os.path.join(temp_dir, os.path.basename(name))
            with open(target, "wb") as fh:
                fh.write(data)
            sample = ""
            try:
                sample = datasets.read_text_any(target)[:1500]
            except Exception:
                pass
            return {"path": target, "name": os.path.basename(target), "sample": sample,
                    "size": len(data)}
        if path == "/api/datasets/convert":
            body = self._json_body()
            source = body.get("source") or ""
            if not os.path.isfile(source) and source:
                candidate = os.path.join(paths.datasets_dir(), os.path.basename(source))
                source = candidate if os.path.isfile(candidate) else source
            return datasets.convert_text_file(source, body.get("options") or {})
        if path == "/api/datasets/delete":
            body = self._json_body()
            return {"deleted": datasets.delete(body.get("name") or "")}
        if path == "/api/datasets/sample":
            body = self._json_body()
            return datasets.write_sample(body.get("kind") or "pretrain")
        if path == "/api/train/start":
            body = self._json_body()
            cfg = config.load()
            python = envcheck.resolve_python(cfg.get("python_path", ""))
            if not python:
                raise ApiError("没有找到可用的 Python，请到设置里指定")
            info = _minimind_info(cfg)
            if not info["valid"]:
                raise ApiError("请先在设置里指定 MiniMind 内核目录，或一键获取内核")
            result = trainer.MANAGER.start(body.get("task") or "pretrain", body.get("params") or {},
                                           info["root"], python)
            cfg["last_task"] = body.get("task") or "pretrain"
            params_all = dict(cfg.get("task_params") or {})
            params_all[cfg["last_task"]] = body.get("params") or {}
            cfg["task_params"] = params_all
            config.save(cfg)
            return {"ok": True, **result}
        if path == "/api/train/stop":
            return {"stopped": trainer.MANAGER.stop()}
        if path == "/api/artifacts/delete":
            body = self._json_body()
            return {"deleted": artifacts.delete(body.get("rel") or "")}
        if path == "/api/open":
            body = self._json_body()
            target = (body.get("target") or "").strip()
            mapping = {
                "workspace": paths.workspace_root(),
                "out": paths.out_dir(),
                "datasets": paths.datasets_dir(),
                "logs": paths.logs_dir(),
                "checkpoints": paths.checkpoints_dir(),
            }
            target = mapping.get(target, target)
            return {"opened": envcheck.open_path(target or paths.workspace_root())}
        if path == "/api/chat/start":
            body = self._json_body()
            cfg = config.load()
            python = envcheck.resolve_python(cfg.get("python_path", ""))
            if not python:
                raise ApiError("没有找到可用的 Python，请到设置里指定")
            info = _minimind_info(cfg)
            if not info["valid"]:
                raise ApiError("请先在设置里指定 MiniMind 内核目录")
            weight = body.get("weight") or ""
            if weight and not os.path.isabs(weight):
                weight = artifacts.resolve(weight)
            result = chat.SESSION.start({**body, "weight": weight}, python, info["root"])
            chat_cfg = dict(cfg.get("chat_params") or {})
            for key in ("temperature", "top_p", "max_new_tokens"):
                if key in body:
                    chat_cfg[key] = body[key]
            cfg["chat_params"] = chat_cfg
            cfg["device"] = body.get("device") or cfg.get("device", "")
            config.save(cfg)
            return result
        if path == "/api/chat/send":
            body = self._json_body()
            return chat.SESSION.send(body.get("prompt") or "", body.get("history") or [],
                                     temperature=body.get("temperature"),
                                     top_p=body.get("top_p"),
                                     max_new_tokens=body.get("max_new_tokens"))
        if path == "/api/chat/stop":
            return {"stopped": chat.SESSION.stop()}
        raise ApiError("接口不存在", 404)

    # ------------------------------------------------------------ 文件
    def _serve_static(self, path):
        root = os.path.abspath(paths.webui_dir())
        rel = urllib.parse.unquote(path)
        if rel in ("", "/"):
            rel = "/index.html"
        rel = posixpath.normpath(rel).lstrip("/")
        target = os.path.abspath(os.path.join(root, rel))
        if not target.startswith(root):
            self.send_error(403)
            return
        if not os.path.isfile(target):
            if "." in os.path.basename(rel):
                self.send_error(404)
                return
            target = os.path.join(root, "index.html")
        self._send_file(target, cache=False)

    def _send_file(self, path, download_name=None, cache=True):
        if not os.path.isfile(path):
            self.send_error(404)
            return
        size = os.path.getsize(path)
        ext = os.path.splitext(path)[1].lower()
        self.send_response(200)
        self.send_header("Content-Type", STATIC_TYPES.get(ext, "application/octet-stream"))
        self.send_header("Content-Length", str(size))
        if download_name:
            quoted = urllib.parse.quote(download_name)
            ascii_name = quoted.replace("/", "_")
            self.send_header("Content-Disposition", f"attachment; filename=\"{ascii_name}\"; filename*=UTF-8''{quoted}")
        self.send_header("Cache-Control", "no-store" if download_name else ("public, max-age=60" if cache else "no-cache"))
        self._cors()
        self.end_headers()
        with open(path, "rb") as fh:
            shutil.copyfileobj(fh, self.wfile, 1024 * 256)


def _list_logs():
    folder = paths.logs_dir()
    items = []
    if os.path.isdir(folder):
        for name in sorted(os.listdir(folder), reverse=True):
            if not name.endswith(".log"):
                continue
            path = os.path.join(folder, name)
            stat = os.stat(path)
            items.append({"name": name, "size": stat.st_size, "mtime": stat.st_mtime})
    return items[:40]


def serve(host="0.0.0.0", port=None):
    cfg = config.load()
    port = int(port or cfg.get("port") or paths.ENGINE_PORT)
    for candidate in range(port, port + 30):
        try:
            httpd = ThreadingHTTPServer((host, candidate), Handler)
            break
        except OSError:
            continue
    else:
        raise RuntimeError("没有可用端口")
    httpd.daemon_threads = True
    if candidate != port:
        config.update({"port": candidate})
    return httpd
