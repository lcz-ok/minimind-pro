"""独立推理进程：由训练所用的 Python 环境启动，通过标准输入输出与主程序通信。"""
import argparse
import json
import os
import random
import sys
import threading
import time
import warnings

warnings.filterwarnings("ignore")


def emit(**payload):
    sys.stdout.write(json.dumps(payload, ensure_ascii=False) + "\n")
    sys.stdout.flush()


def main():
    parser = argparse.ArgumentParser()
    parser.add_argument("--root", required=True)
    parser.add_argument("--weight", required=True)
    parser.add_argument("--hidden_size", type=int, default=768)
    parser.add_argument("--num_hidden_layers", type=int, default=8)
    parser.add_argument("--use_moe", type=int, default=0)
    parser.add_argument("--lora", default="")
    parser.add_argument("--lora_rank", type=int, default=16)
    parser.add_argument("--device", default="")
    parser.add_argument("--temperature", type=float, default=0.85)
    parser.add_argument("--top_p", type=float, default=0.95)
    parser.add_argument("--max_new_tokens", type=int, default=1024)
    args = parser.parse_args()

    root = os.path.abspath(args.root)
    sys.path.insert(0, root)
    try:
        import torch
        from transformers import AutoTokenizer, TextIteratorStreamer

        tokenizer_dir = os.path.join(root, "model", "tokenizer")
        if not os.path.exists(os.path.join(tokenizer_dir, "tokenizer_config.json")):
            tokenizer_dir = os.path.join(root, "model")
        tokenizer = AutoTokenizer.from_pretrained(tokenizer_dir)

        from model.model_minimind import MiniMindConfig, MiniMindForCausalLM

        device = args.device or ("cuda" if torch.cuda.is_available() else "cpu")
        moe = bool(args.use_moe)
        config = MiniMindConfig(hidden_size=args.hidden_size, num_hidden_layers=args.num_hidden_layers, use_moe=moe)
        model = MiniMindForCausalLM(config)
        state = torch.load(args.weight, map_location="cpu", weights_only=False)
        if isinstance(state, dict) and "model_state_dict" in state:
            state = state["model_state_dict"]
        state = {k: v.float() if hasattr(v, "float") else v for k, v in state.items()}
        model.load_state_dict(state, strict=False)
        if args.lora:
            try:
                from model.model_lora import apply_lora, load_lora
                apply_lora(model, rank=args.lora_rank)
                load_lora(model, args.lora)
            except Exception as exc:
                emit(type="warn", message=f"LoRA 权重加载失败：{exc}")
        model = model.eval().to(device)
        if device.startswith("cuda"):
            model = model.half()
        emit(type="ready", device=device, torch=torch.__version__,
             params={"hidden_size": args.hidden_size, "layers": args.num_hidden_layers, "moe": moe})
    except Exception as exc:
        emit(type="error", message=f"模型加载失败：{exc}")
        return

    is_pretrain = "pretrain" in os.path.basename(args.weight).lower()
    eos_ids = [tokenizer.eos_token_id] if tokenizer.eos_token_id is not None else []

    for line in sys.stdin:
        line = line.strip()
        if not line:
            continue
        try:
            payload = json.loads(line)
        except Exception:
            continue
        prompt = (payload.get("prompt") or "").strip()
        history = payload.get("history") or []
        if not prompt:
            continue
        try:
            with torch.no_grad():
                messages = history + [{"role": "user", "content": prompt}]
                if is_pretrain:
                    text = (tokenizer.bos_token or "") + prompt
                else:
                    try:
                        text = tokenizer.apply_chat_template(
                            messages, tokenize=False, add_generation_prompt=True, open_thinking=False)
                    except TypeError:
                        text = tokenizer.apply_chat_template(
                            messages, tokenize=False, add_generation_prompt=True)
                inputs = tokenizer(text, return_tensors="pt", truncation=True, max_length=2048).to(device)
                streamer = TextIteratorStreamer(tokenizer, skip_prompt=True, skip_special_tokens=True)
                gen_kwargs = dict(
                    **inputs,
                    max_new_tokens=int(payload.get("max_new_tokens") or args.max_new_tokens),
                    do_sample=(payload.get("temperature", args.temperature) or 0) > 0,
                    temperature=float(payload.get("temperature", args.temperature)),
                    top_p=float(payload.get("top_p", args.top_p)),
                    pad_token_id=0,
                    streamer=streamer,
                )
                if eos_ids:
                    gen_kwargs["eos_token_id"] = eos_ids
                thread = threading.Thread(target=model.generate, kwargs=gen_kwargs, daemon=True)
                start = time.time()
                thread.start()
                output = []
                for chunk in streamer:
                    if chunk:
                        output.append(chunk)
                        emit(type="token", text=chunk)
                thread.join(timeout=1)
                elapsed = max(time.time() - start, 1e-3)
                new_tokens = len(tokenizer("".join(output))["input_ids"])
                emit(type="done", tokens=new_tokens, seconds=round(elapsed, 2),
                     tps=round(new_tokens / elapsed, 2))
        except Exception as exc:
            emit(type="error", message=str(exc))


if __name__ == "__main__":
    main()
