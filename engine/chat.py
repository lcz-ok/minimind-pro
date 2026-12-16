"""对话测试：管理推理子进程。"""
import json
import os
import subprocess
import threading
import time

from . import paths


class ChatSession:
    def __init__(self):
        self.lock = threading.RLock()
        self.process = None
        self.events = []
        self.seq = 0
        self.ready = False
        self.loading = False
        self.model = ""
        self.error = ""
        self.device = ""
        self._reader = None

    def _emit(self, **payload):
        with self.lock:
            self.seq += 1
            payload["seq"] = self.seq
            payload["t"] = time.time()
            self.events.append(payload)
            if len(self.events) > 4000:
                self.events = self.events[-4000:]

    def status(self):
        with self.lock:
            alive = bool(self.process and self.process.poll() is None)
            return {
                "running": alive,
                "ready": self.ready and alive,
                "loading": self.loading,
                "model": self.model,
                "device": self.device,
                "error": self.error,
            }

    def events_since(self, since: int = 0):
        with self.lock:
            items = [ev for ev in self.events if ev["seq"] > since]
        return {"events": items, "last_seq": self.seq, **self.status()}

    def start(self, config: dict, python: str, root: str):
        weight = config.get("weight") or ""
        if not weight or not os.path.isfile(weight):
            raise FileNotFoundError(f"权重文件不存在：{weight}")
        if not root or not os.path.isdir(root):
            raise FileNotFoundError("MiniMind 内核路径未设置")
        self.stop()
        with self.lock:
            self.events = []
            self.seq = 0
            self.ready = False
            self.loading = True
            self.error = ""
            self.model = weight
            self.device = ""
        worker = os.path.join(os.path.dirname(os.path.abspath(__file__)), "chat_worker.py")
        cmd = [
            *(python.split() if " " in python else [python]), worker,
            "--root", root,
            "--weight", weight,
            "--hidden_size", str(int(config.get("hidden_size") or 768)),
            "--num_hidden_layers", str(int(config.get("num_hidden_layers") or 8)),
            "--use_moe", "1" if config.get("use_moe") else "0",
            "--device", config.get("device") or "",
            "--temperature", str(config.get("temperature") or 0.85),
            "--top_p", str(config.get("top_p") or 0.95),
            "--max_new_tokens", str(int(config.get("max_new_tokens") or 1024)),
            "--lora_rank", str(int(config.get("lora_rank") or 16)),
        ]
        if config.get("lora"):
            cmd += ["--lora", config["lora"]]
        env = os.environ.copy()
        env.update({"PYTHONUNBUFFERED": "1", "PYTHONIOENCODING": "utf-8",
                    "PYTHONPATH": root + os.pathsep + env.get("PYTHONPATH", "")})
        self._emit(type="loading", text=f"正在加载模型 {os.path.basename(weight)} …")
        try:
            proc = subprocess.Popen(
                cmd, cwd=root, stdout=subprocess.PIPE, stderr=subprocess.PIPE,
                stdin=subprocess.PIPE, env=env, bufsize=1, universal_newlines=True,
                encoding="utf-8", errors="replace", start_new_session=(os.name != "nt"),
            )
        except Exception:
            self.loading = False
            raise
        with self.lock:
            self.process = proc
        self._reader = threading.Thread(target=self._pump, args=(proc,), daemon=True)
        self._reader.start()
        return {"status": self.status()}

    def _pump(self, proc):
        assert proc.stdout is not None
        stderr_tail = []
        for raw in proc.stdout:
            line = raw.strip()
            if not line:
                continue
            try:
                payload = json.loads(line)
            except Exception:
                continue
            kind = payload.get("type")
            if kind == "ready":
                with self.lock:
                    self.ready = True
                    self.loading = False
                    self.device = payload.get("device", "")
                self._emit(type="ready", device=payload.get("device", ""))
            elif kind == "token":
                self._emit(type="token", text=payload.get("text", ""))
            elif kind == "done":
                self._emit(type="done", tokens=payload.get("tokens", 0),
                           tps=payload.get("tps", 0), seconds=payload.get("seconds", 0))
            elif kind == "warn":
                self._emit(type="warn", text=payload.get("message", ""))
            elif kind == "error":
                with self.lock:
                    self.loading = False
                    self.error = payload.get("message", "")
                self._emit(type="error", text=payload.get("message", ""))
        assert proc.stderr is not None
        for raw in proc.stderr:
            stderr_tail.append(raw.strip())
            stderr_tail = stderr_tail[-40:]
        code = proc.wait()
        with self.lock:
            self.loading = False
            self.ready = False
            self.process = None
            if code != 0 and not self.error:
                self.error = "\n".join([line for line in stderr_tail if line][-6:]) or f"推理进程退出（{code}）"
        self._emit(type="closed", text=self.error or "推理进程已结束")

    def send(self, prompt: str, history=None, **overrides):
        with self.lock:
            proc = self.process
            if not proc or proc.poll() is not None or not self.ready:
                raise RuntimeError("模型尚未加载完成")
            payload = {"prompt": prompt, "history": history or []}
            payload.update({k: v for k, v in (overrides or {}).items() if v is not None})
            assert proc.stdin is not None
            proc.stdin.write(json.dumps(payload, ensure_ascii=False) + "\n")
            proc.stdin.flush()
        return {"ok": True}

    def stop(self):
        with self.lock:
            proc = self.process
            self.ready = False
            self.loading = False
            self.process = None
        if not proc:
            return False
        try:
            proc.stdin.close() if proc.stdin else None
        except Exception:
            pass
        try:
            proc.terminate()
            proc.wait(timeout=5)
        except Exception:
            try:
                proc.kill()
            except Exception:
                pass
        self._emit(type="closed", text="已停止对话进程")
        return True


SESSION = ChatSession()
