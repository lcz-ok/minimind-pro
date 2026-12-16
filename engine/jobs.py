"""后台作业（克隆内核、安装依赖）管理。"""
import os
import subprocess
import threading
import time
import uuid

_LOCK = threading.RLock()
_JOBS = {}
MAX_LINES = 3000


class Job:
    def __init__(self, title: str, cwd: str = ""):
        self.id = uuid.uuid4().hex[:12]
        self.title = title
        self.cwd = cwd
        self.status = "running"  # running / success / failed / stopped
        self.code = None
        self.lines = []
        self.created = time.time()
        self.updated = time.time()
        self.process = None
        self.lock = threading.Lock()

    def append(self, line: str):
        with self.lock:
            self.lines.append({"seq": len(self.lines) + 1, "t": time.time(), "text": line})
            if len(self.lines) > MAX_LINES:
                self.lines = self.lines[-MAX_LINES:]
            self.updated = time.time()

    def finish(self, code):
        with self.lock:
            self.code = code
            self.status = "success" if code == 0 else "failed"
            self.updated = time.time()

    def snapshot(self, since: int = 0):
        with self.lock:
            return {
                "id": self.id,
                "title": self.title,
                "status": self.status,
                "code": self.code,
                "cwd": self.cwd,
                "created": self.created,
                "updated": self.updated,
                "lines": [line for line in self.lines if line["seq"] > since],
            }


def start_sequence(title: str, commands, cwd: str = "", env: dict = None) -> Job:
    """按顺序执行多条命令，共用一份日志。"""
    job = Job(title, cwd)
    with _LOCK:
        _JOBS[job.id] = job
    run_env = os.environ.copy()
    run_env.update({"PYTHONUNBUFFERED": "1", "PYTHONIOENCODING": "utf-8"})
    if env:
        run_env.update(env)

    def worker():
        code = 0
        for cmd in commands:
            job.append(f"$ {' '.join(cmd)}")
            try:
                proc = subprocess.Popen(
                    cmd, cwd=cwd or None, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                    stdin=subprocess.DEVNULL, env=run_env, bufsize=1, universal_newlines=True,
                    encoding="utf-8", errors="replace", start_new_session=(os.name != "nt"),
                )
                job.process = proc
                assert proc.stdout is not None
                for line in proc.stdout:
                    job.append(line.rstrip("\n"))
                code = proc.wait()
            except FileNotFoundError as exc:
                job.append(f"启动失败：{exc}")
                code = 127
            except Exception as exc:  # pragma: no cover
                job.append(f"异常：{exc}")
                code = 1
            if code != 0:
                break
        job.finish(code)

    threading.Thread(target=worker, name=f"job-{job.id}", daemon=True).start()
    return job


def start(title: str, cmd, cwd: str = "", env: dict = None) -> Job:
    job = Job(title, cwd)
    with _LOCK:
        _JOBS[job.id] = job
        for stale in [j for j in _JOBS.values() if j.status != "running" and time.time() - j.updated > 3600]:
            _JOBS.pop(stale.id, None)
    run_env = os.environ.copy()
    run_env.update({"PYTHONUNBUFFERED": "1", "PYTHONIOENCODING": "utf-8"})
    if env:
        run_env.update(env)
    job.append(f"$ {' '.join(cmd)}")

    def worker():
        try:
            proc = subprocess.Popen(
                cmd,
                cwd=cwd or None,
                stdout=subprocess.PIPE,
                stderr=subprocess.STDOUT,
                stdin=subprocess.DEVNULL,
                env=run_env,
                bufsize=1,
                universal_newlines=True,
                encoding="utf-8",
                errors="replace",
                start_new_session=(os.name != "nt"),
            )
            job.process = proc
            assert proc.stdout is not None
            for line in proc.stdout:
                job.append(line.rstrip("\n"))
            code = proc.wait()
            job.finish(code)
        except FileNotFoundError as exc:
            job.append(f"启动失败：{exc}")
            job.finish(127)
        except Exception as exc:  # pragma: no cover - 兜底
            job.append(f"异常：{exc}")
            job.finish(1)

    threading.Thread(target=worker, name=f"job-{job.id}", daemon=True).start()
    return job


def get(job_id: str, since: int = 0):
    with _LOCK:
        job = _JOBS.get(job_id)
    return job.snapshot(since) if job else None


def listing():
    with _LOCK:
        jobs = sorted(_JOBS.values(), key=lambda j: j.created, reverse=True)
    return [
        {"id": j.id, "title": j.title, "status": j.status, "code": j.code, "created": j.created}
        for j in jobs[:10]
    ]


def stop(job_id: str) -> bool:
    with _LOCK:
        job = _JOBS.get(job_id)
    if not job or not job.process:
        return False
    try:
        if os.name != "nt":
            os.killpg(os.getpgid(job.process.pid), 15)
        else:
            job.process.terminate()
        job.status = "stopped"
        return True
    except Exception:
        return False
