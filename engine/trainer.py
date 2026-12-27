"""训练任务：参数模板、命令构建、进程管理与日志/曲线解析。"""
import json
import os
import re
import signal
import subprocess
import threading
import time

from . import paths

_LOSS_RE = re.compile(
    r"Epoch:\[(\d+)/(\d+)\]\((\d+)/(\d+)\),\s*loss:\s*([\d.]+)"
    r"(?:,\s*logits_loss:\s*([\d.]+))?"
    r"(?:,\s*aux_loss:\s*([\d.]+))?"
    r"(?:,\s*(\w+):\s*([\d.]+))?"
)

MODEL_PRESETS = [
    {"hidden_size": 768, "num_hidden_layers": 8, "label": "64M（推荐，8 层 768 维）"},
    {"hidden_size": 512, "num_hidden_layers": 8, "label": "26M（8 层 512 维）"},
    {"hidden_size": 342, "num_hidden_layers": 4, "label": "10M（4 层 342 维）"},
]


def _p(key, arg, label, ptype, default, group="basic", help_text="", **extra):
    item = {"key": key, "arg": arg, "label": label, "type": ptype, "default": default,
            "group": group, "help": help_text}
    item.update(extra)
    return item


COMMON_TAIL = [
    _p("device", "--device", "训练设备", "choice", "",
       help_text="留空则自动选择（有 GPU 用 GPU）",
       options=[{"value": "", "label": "自动"}, {"value": "cuda:0", "label": "GPU (cuda:0)"},
                {"value": "cpu", "label": "CPU"}, {"value": "mps", "label": "Apple MPS"}]),
    _p("dtype", "--dtype", "混合精度", "choice", "bfloat16",
       options=[{"value": "bfloat16", "label": "bfloat16"}, {"value": "float16", "label": "float16"},
                {"value": "float32", "label": "float32"}]),
    _p("warmup_ratio", "--warmup_ratio", "学习率预热比例", "float", 0.0, "advanced",
       help_text="线性 warmup 占总步数比例，0 表示关闭"),
    _p("grad_clip", "--grad_clip", "梯度裁剪", "float", 1.0, "advanced"),
    _p("num_workers", "--num_workers", "数据加载线程", "int", 0, "advanced"),
    _p("log_interval", "--log_interval", "日志打印间隔", "int", 100, "advanced"),
    _p("seed", "--seed", "随机种子", "int", 42, "advanced"),
    _p("from_resume", "--from_resume", "断点续训", "bool", False, "advanced",
       help_text="检测到上次的 checkpoint 时自动接着训练", cli="int"),
    _p("use_wandb", "--use_wandb", "启用 W&B 记录", "bool", False, "advanced", cli="flag"),
    _p("use_compile", "--use_compile", "torch.compile 加速", "bool", False, "advanced", cli="int"),
]

SAVE_WEIGHT_PARAM = _p(
    "save_weight", "--save_weight", "权重名", "text", "pretrain", "advanced",
    help_text="默认与同类训练共用同一个权重文件；改成其他名称可单独保存一份",
)

COMMON_HEAD = [
    _p("data_path", "--data_path", "训练数据", "dataset", "",
       help_text="从“数据”页导入的数据集，或直接填写文件路径"),
    _p("epochs", "--epochs", "训练轮数", "int", 2, min=1, max=100, step=1),
    _p("batch_size", "--batch_size", "批大小", "int", 32, min=1, max=512, step=1),
    _p("learning_rate", "--learning_rate", "学习率", "float", 5e-4, min=0.00000001, max=1, step=1e-6),
    _p("accumulation_steps", "--accumulation_steps", "梯度累积", "int", 8, min=1, max=256, step=1,
       help_text="显存不足时增大，等效放大批大小"),
    _p("max_seq_len", "--max_seq_len", "最大序列长度", "int", 340, min=32, max=4096, step=32,
       help_text="中文 1 token ≈ 1.5~1.7 字符"),
    _p("save_interval", "--save_interval", "保存间隔（步）", "int", 1000, min=1, max=100000, step=10,
       help_text="训练中途也会按此间隔自动保存，随时可以停下来带走模型"),
    _p("from_weight", "--from_weight", "基于权重", "text", "none",
       help_text="none 表示从头训练；也可填写已有权重前缀，如 pretrain / full_sft"),
    _p("hidden_size", "--hidden_size", "隐藏层维度", "int", 768, "model", min=64, max=2048, step=16),
    _p("num_hidden_layers", "--num_hidden_layers", "隐藏层数", "int", 8, "model", min=1, max=48, step=1),
    _p("use_moe", "--use_moe", "MoE 架构", "bool", False, "model", cli="int"),
]

TEMPLATES = {
    "pretrain": {
        "id": "pretrain",
        "label": "预训练",
        "script": "train_pretrain.py",
        "tagline": "从零开始学习语言规律，是后面所有训练的基础",
        "save_weight": "pretrain",
        "params": [
            *COMMON_HEAD,
            SAVE_WEIGHT_PARAM,
            *COMMON_TAIL,
        ],
    },
    "sft": {
        "id": "sft",
        "label": "全参 SFT",
        "script": "train_full_sft.py",
        "tagline": "用问答数据教会模型按指令回答",
        "save_weight": "full_sft",
        "overrides": {"batch_size": 16, "learning_rate": 1e-5, "accumulation_steps": 1,
                      "max_seq_len": 768, "from_weight": "pretrain", "log_interval": 100,
                      "save_weight": "full_sft"},
        "params": [*COMMON_HEAD, SAVE_WEIGHT_PARAM, *COMMON_TAIL],
    },
    "lora": {
        "id": "lora",
        "label": "LoRA 微调",
        "script": "train_lora.py",
        "tagline": "冻结主体只训练少量参数，低成本定制风格/领域能力",
        "save_weight": "lora",
        "overrides": {"epochs": 10, "learning_rate": 1e-4, "from_weight": "full_sft", "log_interval": 10},
        "params": [
            *COMMON_HEAD,
            _p("lora_rank", "--lora_rank", "LoRA rank", "int", 16, "model", min=1, max=128, step=1),
            _p("lora_alpha", "--lora_alpha", "LoRA alpha", "float", None, "model",
               help_text="留空表示等于 rank"),
            _p("lora_name", "--lora_name", "LoRA 权重名", "text", "lora_custom", "model",
               help_text="保存为 <名称>_<维度>.pth"),
            *COMMON_TAIL,
        ],
    },
    "dpo": {
        "id": "dpo",
        "label": "DPO 偏好对齐",
        "script": "train_dpo.py",
        "tagline": "用“好回答/坏回答”偏好数据让模型更符合人类喜好",
        "save_weight": "dpo",
        "overrides": {"epochs": 1, "batch_size": 4, "learning_rate": 4e-8, "accumulation_steps": 1,
                      "max_seq_len": 1024, "save_interval": 100, "from_weight": "full_sft",
                      "save_weight": "dpo"},
        "params": [
            *COMMON_HEAD,
            SAVE_WEIGHT_PARAM,
            _p("beta", "--beta", "DPO beta", "float", 0.15, "advanced", min=0.01, max=1, step=0.01),
            *COMMON_TAIL,
        ],
    },
}

FRIENDLY_HINTS = [
    (re.compile(r"ModuleNotFoundError: No module named '([^']+)'"),
     "缺少 Python 依赖：{0}。请到「设置 → 训练环境」一键安装依赖。"),
    (re.compile(r"CUDA out of memory|OutOfMemoryError"),
     "显存不足：请降低批大小（batch_size）或增大梯度累积，也可以把最大序列长度调小。"),
    (re.compile(r"No such file or directory"),
     "找不到文件：请确认 MiniMind 内核路径与训练数据路径是否正确。"),
    (re.compile(r"data_path|Dataset.*empty", re.I),
     "训练数据无法读取：请检查数据集文件是否为 JSONL 格式。"),
]


class TrainingManager:
    def __init__(self):
        self.lock = threading.RLock()
        self.status = "idle"
        self.task = ""
        self.cmd = []
        self.logs = []
        self.metrics = []
        self.process = None
        self.started = 0.0
        self.ended = 0.0
        self.exit_code = None
        self.progress = {"epoch": 0, "epochs": 0, "step": 0, "iters": 0, "percent": 0.0}
        self.log_file = None
        self.hint = ""
        self._seq = 0

    # ---------------------------------------------------------------- 命令
    def template_list(self):
        out = []
        for tid, tpl in TEMPLATES.items():
            params = []
            for p in tpl["params"]:
                item = dict(p)
                if "overrides" in tpl and p["key"] in tpl["overrides"]:
                    item["default"] = tpl["overrides"][p["key"]]
                params.append(item)
            out.append({
                "id": tid, "label": tpl["label"], "tagline": tpl["tagline"],
                "params": params, "save_weight": tpl["save_weight"],
            })
        return out

    @staticmethod
    def script_path(root: str, script: str) -> str:
        for rel in (os.path.join("trainer", script), script):
            path = os.path.join(root, rel)
            if os.path.exists(path):
                return path
        return os.path.join(root, "trainer", script)

    def build_command(self, task: str, params: dict, root: str, python: str):
        tpl = TEMPLATES.get(task)
        if not tpl:
            raise ValueError(f"未知任务：{task}")
        script = self.script_path(root, tpl["script"])
        if not os.path.exists(script):
            raise FileNotFoundError(f"MiniMind 内核里找不到 {tpl['script']}，请检查内核路径")
        defaults = {}
        for p in tpl["params"]:
            defaults[p["key"]] = p["default"]
        if "overrides" in tpl:
            defaults.update(tpl["overrides"])
        merged = {**defaults, **(params or {})}

        cmd = [python, script]
        for p in tpl["params"]:
            key = p["key"]
            value = merged.get(key, p["default"])
            arg = p["arg"]
            if p["type"] == "bool":
                truthy = bool(value)
                if p.get("cli") == "flag":
                    if truthy:
                        cmd.append(arg)
                else:
                    cmd += [arg, "1" if truthy else "0"]
                continue
            if value is None or value == "":
                continue
            if p["type"] == "float":
                try:
                    value = float(value)
                except (TypeError, ValueError):
                    continue
                cmd += [arg, str(value)]
            elif p["type"] == "int":
                try:
                    value = int(float(value))
                except (TypeError, ValueError):
                    continue
                cmd += [arg, str(value)]
            else:
                cmd += [arg, str(value)]
        # 保存目录固定为应用工作目录，保证产物集中管理
        if "--save_dir" not in cmd:
            cmd += ["--save_dir", paths.out_dir()]
        else:
            idx = cmd.index("--save_dir")
            cmd[idx + 1] = paths.out_dir()
        if "--save_weight" not in cmd and task != "lora":
            cmd += ["--save_weight", tpl["save_weight"]]
        return cmd, merged

    # ---------------------------------------------------------------- 进程
    def start(self, task: str, params: dict, root: str, python: str):
        with self.lock:
            if self.process and self.process.poll() is None:
                raise RuntimeError("已有训练任务在运行，请先停止")
            data_path = (params or {}).get("data_path") or ""
            if not data_path:
                raise ValueError("请先选择训练数据")
            if not os.path.isabs(data_path):
                data_path = os.path.join(paths.datasets_dir(), data_path)
            if not os.path.isfile(data_path):
                raise FileNotFoundError(f"训练数据不存在：{data_path}")
            params = dict(params or {})
            params["data_path"] = data_path

            cmd, merged = self.build_command(task, params, root, python)
            self.logs = []
            self.metrics = []
            self._seq = 0
            self.status = "running"
            self.task = task
            self.cmd = cmd
            self.started = time.time()
            self.ended = 0.0
            self.exit_code = None
            self.hint = ""
            self.progress = {"epoch": 1, "epochs": int(merged.get("epochs") or 1),
                             "step": 0, "iters": 0, "percent": 0.0}
            stamp = time.strftime("%Y%m%d_%H%M%S")
            self.log_file = paths.workspace_path("logs", f"train_{task}_{stamp}.log")

            env = os.environ.copy()
            env.update({"PYTHONUNBUFFERED": "1", "PYTHONIOENCODING": "utf-8",
                        "PYTHONPATH": root + os.pathsep + env.get("PYTHONPATH", "")})
            try:
                proc = subprocess.Popen(
                    cmd, cwd=root, stdout=subprocess.PIPE, stderr=subprocess.STDOUT,
                    stdin=subprocess.DEVNULL, env=env, bufsize=1, universal_newlines=True,
                    encoding="utf-8", errors="replace",
                    start_new_session=(os.name != "nt"),
                )
            except Exception:
                self.status = "failed"
                raise
            self.process = proc
            self._append(f"$ {' '.join(cmd)}")
            threading.Thread(target=self._pump, args=(proc,), daemon=True).start()
            return {"cmd": cmd, "log_file": self.log_file}

    def _append(self, line: str, write_file=True):
        with self.lock:
            self._seq += 1
            self.logs.append({"seq": self._seq, "t": time.time(), "text": line})
            if len(self.logs) > 6000:
                self.logs = self.logs[-6000:]
            if write_file and self.log_file:
                try:
                    with open(self.log_file, "a", encoding="utf-8") as fh:
                        fh.write(line + "\n")
                except Exception:
                    pass

    def _pump(self, proc):
        assert proc.stdout is not None
        for raw in proc.stdout:
            line = raw.rstrip("\n")
            self._append(line)
            self._parse_metric(line)
            if not self.hint:
                self._match_hint(line)
        code = proc.wait()
        with self.lock:
            self.exit_code = code
            if self.status == "stopping":
                self.status = "stopped"
            elif code == 0:
                self.status = "success"
                self.progress["percent"] = 100.0
            else:
                self.status = "failed"
            self.ended = time.time()
            self.process = None

    def _parse_metric(self, line: str):
        match = _LOSS_RE.search(line)
        if not match:
            return
        epoch, epochs, step, iters, loss = match.group(1), match.group(2), match.group(3), match.group(4), match.group(5)
        logits = match.group(6)
        aux = match.group(7)
        lr_name = match.group(8)
        lr_val = match.group(9)
        iters = int(iters)
        percent = 0.0
        if iters:
            percent = min(100.0, ((int(epoch) - 1) * iters + int(step)) / (int(epochs) * iters) * 100)
        point = {
            "t": time.time(),
            "loss": float(loss),
            "logits_loss": float(logits) if logits else None,
            "aux_loss": float(aux) if aux else 0.0,
            "lr": float(lr_val) if (lr_name and lr_name == "lr") else None,
            "epoch": int(epoch),
            "step": int(step),
            "iters": iters,
        }
        with self.lock:
            self.metrics.append(point)
            if len(self.metrics) > 8000:
                self.metrics = self.metrics[-8000:]
            self.progress = {
                "epoch": int(epoch), "epochs": int(epochs), "step": int(step),
                "iters": iters, "percent": round(percent, 2),
            }

    def _match_hint(self, line: str):
        if not line or line.startswith("$"):
            return
        for pattern, hint in FRIENDLY_HINTS:
            match = pattern.search(line)
            if match:
                try:
                    self.hint = hint.format(*match.groups()) if match.groups() else hint
                except Exception:
                    self.hint = hint
                return

    def stop(self):
        with self.lock:
            proc = self.process
            if not proc or proc.poll() is not None:
                return False
            self.status = "stopping"
        try:
            if os.name != "nt":
                os.killpg(os.getpgid(proc.pid), signal.SIGINT)
            else:
                proc.send_signal(signal.CTRL_BREAK_EVENT if hasattr(signal, "CTRL_BREAK_EVENT") else signal.SIGTERM)
        except Exception:
            try:
                proc.terminate()
            except Exception:
                return False
        def _force():
            time.sleep(8)
            if proc.poll() is None:
                try:
                    if os.name != "nt":
                        os.killpg(os.getpgid(proc.pid), signal.SIGKILL)
                    else:
                        proc.kill()
                except Exception:
                    pass
        threading.Thread(target=_force, daemon=True).start()
        return True

    def snapshot(self, since: int = 0):
        with self.lock:
            logs = [line for line in self.logs if line["seq"] > since][-300:]
            return {
                "status": self.status,
                "task": self.task,
                "cmd": self.cmd,
                "started": self.started,
                "ended": self.ended,
                "elapsed": (self.ended or time.time()) - self.started if self.started else 0,
                "exit_code": self.exit_code,
                "progress": self.progress,
                "metrics": self.metrics[-1200:],
                "metric_count": len(self.metrics),
                "logs": logs,
                "last_seq": self._seq,
                "log_file": self.log_file,
                "hint": self.hint,
            }


MANAGER = TrainingManager()
