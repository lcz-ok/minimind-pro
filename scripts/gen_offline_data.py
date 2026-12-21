#!/usr/bin/env python3
"""生成四个训练数据集，用于上传到 GitHub Release（datasets-v1）。

  - 预训练语料 pretrain：120000 条
  - 对话微调 sft：12000 条
  - LoRA 风格 lora：12000 条
  - 偏好对齐 dpo：12000 条

数据按每片 2000 条切分；生成结果不提交仓库，也不打进安装包。
CI 会把分片合并压缩成 <id>.jsonl.gz，上传到固定 Release 供应用按需下载。
"""
from __future__ import annotations

import json
import shutil
import sys
from pathlib import Path

try:  # Windows 控制台默认不是 UTF-8，避免打印中文时编码报错
    sys.stdout.reconfigure(encoding="utf-8", errors="replace")
except Exception:
    pass

ROOT = Path(__file__).resolve().parent.parent
OUT = ROOT / "webui" / "data" / "builtin"
SHARD_RECORDS = 2000
PRETRAIN_RECORDS = 120000
SFT_RECORDS = 12000
LORA_RECORDS = 12000
DPO_RECORDS = 12000

SUBJECTS = [
    "刚接触人工智能的同学", "负责数据标注的同事", "正在准备答辩的研究生", "带项目的新人",
    "做课程设计的本科生", "想把模型用起来的创业者", "负责线上服务的工程师", "第一次训练模型的开发者",
    "关注效率的产品经理", "需要整理资料的编辑", "准备实验方案的研究员", "维护开源项目的志愿者",
    "负责客服系统的主管", "在实验室值夜班的同学", "给团队做分享的讲师", "想复现论文的工程师",
    "正在迁移数据的管理员", "负责模型评测的同事", "带实习生的小组长", "尝试本地部署的用户",
    "需要写周报的职场新人", "维护文档的开发者", "准备面试的算法同学", "给模型做微调的团队",
    "负责硬件采购的同事", "做数据分析的实习生", "刚接手项目的负责人", "关注隐私的普通用户",
    "维护知识库的员工", "正在上课的学生", "负责算法平台的工程师", "刚安装好环境的用户",
    "做内容审核的同事", "准备上线新功能的团队", "负责训练脚本的维护者", "第一次读源码的开发者",
    "做机器人方向的研究者", "负责模型压缩的工程师", "刚开始写博客的作者", "带社团做项目的学长",
]

VERBS = [
    "整理", "检查", "记录", "对比", "拆分", "合并", "复现", "验证",
    "观察", "统计", "标注", "清洗", "压缩", "导出", "备份", "复盘",
    "评估", "对齐", "讨论", "拆解", "规划", "部署", "调试", "量化",
]

OBJECTS = [
    "训练数据", "参数配置", "损失曲线", "显存占用", "样本分布", "日志文件",
    "输出结果", "模型权重", "评估指标", "数据集版本", "推理速度", "错误信息",
    "检查点", "提示词模板", "接口文档", "实验记录", "运行环境", "目录结构",
    "批次大小", "学习率", "序列长度", "缓存文件", "样本数量", "训练轮数",
]

DETAILS = [
    "这一步看起来琐碎，却决定了后面能不能顺利复现",
    "把结果写进实验记录，下次就不用重新猜",
    "数据质量往往比参数更影响最终效果",
    "先跑通最小流程，再考虑扩大规模",
    "遇到报错时先读完整信息，不要只看最后一行",
    "小步调整、及时保存，是最省时间的做法",
    "同一份配置换一台机器也要重新验证",
    "把训练和推理分开看，问题会更容易定位",
    "能复现的结果才值得继续投入",
    "先用小模型验证思路，再换更大的模型",
    "不要忽略日志里的警告，它们常常是问题的前兆",
    "把关键步骤写成文档，团队协作会轻松很多",
]

CONTEXTS = [
    "在准备第一次训练的时候", "当显存告警突然出现的时候", "在对比两个数据集的时候",
    "当 loss 长时间没有变化的时候", "在把实验交给同事之前", "当模型回答不符合预期的时候",
    "在整理一周的实验结果时", "当训练脚本报出奇怪错误的时候", "在把项目迁移到新设备的时候",
    "当需要向非技术同事解释的时候", "在给模型补充领域数据的时候", "当线上服务需要更新模型的时候",
    "在复现论文结果的时候", "当标注规范需要调整的时候", "在评估不同批大小的时候",
    "当保存间隔设置得过长的时候", "在准备开源发布的时候", "当训练突然中断的时候",
]

SUGGESTIONS = [
    "先把批次大小减半，再观察显存和 loss 的变化",
    "保留一份干净的基线配置，方便随时回退",
    "把数据按训练、验证切分，避免只看训练损失",
    "先检查文件编码和空行，很多问题都出在这里",
    "把随机种子固定下来，再比较不同参数",
    "用更小的序列长度跑一轮，确认流程没有问题",
    "先导出少量样本人工检查，再让训练继续",
    "把日志重定向到文件，方便之后搜索关键字",
    "同时记录耗时和显存，效果和成本要一起看",
    "先在手机上用小数据跑通，再换到电脑扩大规模",
]

TOPICS = [
    "学习率", "批大小", "梯度累积", "最大序列长度", "过拟合", "数据清洗", "数据标注",
    "模型评估", "LoRA 微调", "全参微调", "偏好对齐", "预训练语料", "显存优化", "混合精度",
    "断点续训", "权重导出", "分词器", "提示词", "推理速度", "模型量化", "日志分析",
    "随机种子", "验证集", "损失函数", "学习率预热", "梯度裁剪", "多轮对话", "数据去重",
    "样本配比", "训练轮数", "保存间隔", "目录结构", "环境依赖", "版本管理", "复现实验",
]

PROMPTS = [
    "怎么设置{topic}比较稳妥？", "{topic}一直不理想，应该先检查什么？",
    "第一次接触{topic}，有没有简单可行的做法？", "如何判断{topic}是否设置合理？",
    "在手机上训练时，{topic}要注意什么？", "{topic}和数据质量哪个更重要？",
    "能不能用一个小例子说明{topic}？", "{topic}出问题时常见的表现是什么？",
    "预算有限的情况下，{topic}怎么取舍？", "如何把{topic}记录下来方便复现？",
    "训练中断后，{topic}需要重新设置吗？", "{topic}对最终效果影响大吗？",
    "怎样向同事解释{topic}？", "有没有检查{topic}的固定流程？",
    "换模型规模以后，{topic}要跟着调整吗？", "{topic}和显存占用有什么关系？",
]

ANSWERS = [
    "可以先把{topic}当成一个可以逐步验证的小实验：固定其他参数，只改一个值，跑一轮并记录 loss 与耗时。稳定后再小幅度调整，不要一次改太多。",
    "建议先检查数据是否被正确读取，再看{topic}是否超出设备承受范围。如果日志里有警告，优先处理警告，往往能直接找到原因。",
    "对新手来说，最稳妥的办法是使用默认值跑通全流程，确认数据、训练和导出都能工作，再针对{topic}做对比实验。",
    "判断{topic}是否合理，可以同时看训练损失、验证损失和实际对话效果。只看其中一个指标，很容易得出错误结论。",
    "手机端内存和散热都有限，{topic}建议从小值开始，观察温度与速度，再逐步增加；如果出现卡顿，先减小批大小。",
    "数据质量通常比{topic}更关键。先用少量高质量样本验证流程，再考虑通过调整{topic}提升效果。",
    "可以把{topic}理解成一个旋钮：每次只转动一点，记录前后差异。这样即使结果不理想，也能快速回到上一个可用配置。",
    "{topic}出问题时，常见表现是损失不下降、训练速度骤降或直接报错。按“数据 -> 环境 -> 参数”的顺序排查，效率最高。",
    "如果资源有限，优先保证数据干净、流程可复现，再在{topic}上做小范围尝试，不必追求一次到位。",
    "把{topic}、数据集版本和最终指标写在一起保存，下一次实验就能直接对比，避免重复踩坑。",
    "训练中断一般不会破坏已经保存的权重；恢复后先确认{topic}与上次一致，再把保存间隔调短一些。",
    "{topic}会影响效果，但通常不是唯一因素。建议同时保持数据、模型规模和训练轮数不变，做单变量对比。",
    "可以用一句大白话解释{topic}：它决定模型学得多快、多稳。先用默认值，遇到问题再针对性地调。",
    "建议固定一套检查清单：数据条数、编码、{topic}、显存占用、保存路径。每次训练前过一遍，能省下很多时间。",
    "模型变大后，{topic}通常需要相应调整。建议先用小模型找到可用配置，再按比例迁移。",
    "{topic}直接影响显存和速度。显存不足时先减小批大小，再考虑梯度累积或缩短序列长度。",
]

STYLES = [
    ("客服", "先安抚情绪，再给出可执行的步骤，语气耐心、简短。"),
    ("老师", "用类比解释概念，先讲结论，再补充原因和练习建议。"),
    ("程序员", "先给排查顺序，再给命令或代码思路，强调可复现。"),
    ("文案", "结构清晰、有画面感，避免空话，最后给一个行动建议。"),
    ("健身教练", "先确认目标与现状，再给分阶段计划，提醒休息与安全。"),
]

STYLE_ASKS = [
    "我完全不懂{topic}，你能用简单的话说明吗？",
    "帮我写一段关于{topic}的说明，别太官方。",
    "{topic}做得不好，客户有点着急，怎么回复？",
    "给我一个学习{topic}的三步计划。",
    "我想把{topic}讲给同事听，怎么说更清楚？",
    "遇到{topic}相关的问题，应该先做什么？",
    "用{topic}举一个生活中的例子。",
    "帮我把{topic}整理成一份检查清单。",
]

DPO_QUESTIONS = [
    "训练损失一直不下降，怎么办？", "手机能训练多大的模型？", "数据太少可以训练吗？",
    "学习率设成多少比较合适？", "显存不足怎么处理？", "训练到一半可以停止吗？",
    "怎么判断模型有没有过拟合？", "LoRA 和全参微调怎么选？", "数据集需要去重吗？",
    "训练日志应该看哪些内容？", "模型回答不一致怎么办？", "如何导出训练好的权重？",
    "手机上训练会不会很慢？", "如何评估对话质量？", "训练数据从哪里来？",
    "怎样让回答更符合业务语气？", "批大小和梯度累积怎么配合？", "保存间隔设多长比较好？",
    "模型规模越大越好吗？", "训练中断后如何恢复？", "如何避免重复样本影响效果？",
    "验证集应该怎么切分？", "训练时手机发热怎么办？", "怎么记录实验方便复现？",
]

GOOD_ANSWERS = [
    "先确认数据能被正确读取，再把学习率减半跑一小轮，观察 loss 是否下降；如果仍然不动，检查标签和输入是否错位。",
    "手机适合跑小规模实验：先控制数据量和序列长度，确认流程可用；需要更大模型时再连接电脑。",
    "可以，但要用高质量样本，并把验证集留出来。数据少时更容易过拟合，建议先跑通流程再逐步补充。",
    "先用推荐值跑通，再做单变量对比。预训练可以从 5e-4 起步，全参微调常用 1e-5，LoRA 可以用 1e-4。",
    "优先减小批大小，其次增大梯度累积，再考虑缩短序列长度；这三步通常能解决大部分显存问题。",
    "可以。按保存间隔落盘的权重会保留，停止后到模型页就能看到，之后可以继续使用或重新训练。",
    "同时看训练损失和验证损失：训练损失下降但验证损失上升，通常就是过拟合，需要减少轮数或补充数据。",
    "如果只是想定制风格或领域能力，LoRA 成本更低；需要明显改变模型能力时再考虑全参微调。",
    "建议去重，尤其是重复问句。完全相同的样本会放大某类回答，让模型变得偏激。",
    "重点看损失趋势、学习率、步数、耗时和报错；警告也不要忽略，它们往往提前暴露问题。",
    "先检查训练数据中的回答是否一致，再固定随机种子复测；必要时补充同义问法。",
    "在模型页点击下载即可导出权重文件，建议同时记录数据集版本和训练参数。",
    "速度取决于手机性能和模型规模。小模型可以很快跑完；大模型建议连接电脑或使用 Termux。",
    "准备一小批固定问题，逐条对比回答是否准确、通顺、符合语气，并记录修改前后的差异。",
    "可以导入自己的 JSONL 或 TXT，也可以用应用内置的离线数据集先跑通流程。",
    "在 SFT 数据里加入符合业务语气的示范回答，保持风格一致，比反复改提示词更有效。",
    "显存不足时先减小批大小，再用梯度累积维持等效批大小；两者要一起观察。",
    "中等长度即可，例如 100 到 500 步。太短容易丢进度，太长会在中断时损失较多计算。",
    "不是。规模越大成本越高，先用小模型验证数据和流程，确认有效后再扩大。",
    "重新打开训练页，选择上次的数据和参数继续；已经保存的权重可以在模型页找到。",
    "导入时选择需要的条数，超过原始条数会重复采样；重复比例过高时建议补充新数据。",
    "按时间或来源切分更稳妥，避免同一段内容的相邻样本同时出现在训练集和验证集。",
    "先降低批大小和训练强度，取下保护壳并保持通风；持续高温时暂停训练，避免损伤电池。",
    "把数据集版本、参数、指标和结论写在一起，最好固定随机种子，方便下次直接对比。",
]

BAD_ANSWERS = [
    "不知道，你自己再看看。", "肯定是电脑坏了，重装系统吧。", "参数随便填，问题不大。",
    "不用管数据，直接加大模型就行。", "显存不足就换一台新电脑。", "训练中断了就全部重来。",
    "过拟合不用管，效果看起来还行。", "越贵的模型效果一定越好。", "重复数据越多越好。",
    "日志不用看，能跑就行。", "回答不一致就多问几遍。", "权重文件没什么用，删掉也行。",
    "手机不可能训练模型。", "对话效果没法评估。", "数据随便找一点就行。",
]


def variety(index: int) -> tuple:
    """给每条样本加入自然变化的数字，避免生成内容周期重复。"""
    samples = 800 + (index * 37) % 9200
    batch = 4 + (index * 13) % 29
    rounds = 1 + (index * 7) % 12
    return samples, batch, rounds


def pretrain_record(index: int) -> dict:
    s = SUBJECTS[index % len(SUBJECTS)]
    v = VERBS[(index * 7) % len(VERBS)]
    o = OBJECTS[(index * 11) % len(OBJECTS)]
    d = DETAILS[(index * 13) % len(DETAILS)]
    c = CONTEXTS[(index * 17) % len(CONTEXTS)]
    g = SUGGESTIONS[(index * 19) % len(SUGGESTIONS)]
    v2 = VERBS[(index * 23) % len(VERBS)]
    o2 = OBJECTS[(index * 29) % len(OBJECTS)]
    t = TOPICS[(index * 31) % len(TOPICS)]
    samples, batch, rounds = variety(index)
    text = (
        f"{c}，{s}需要先{v}{o}，并且把每一次结果都写进记录。"
        f"这次一共准备了{samples}条样本，批大小设为{batch}，计划跑{rounds}轮。"
        f"{d}；同时把{t}相关的变化标注清楚，方便之后对比。"
        f"如果时间有限，可以先{v2}{o2}，再做一次小规模验证。"
        f"常见做法是{g}。"
        f"完成之后，{s}通常会再检查一遍数据条数、编码和保存路径，确认没有遗漏。"
        f"把结论整理成一段简短说明，下一次遇到类似情况就能直接复用。"
        f"这些步骤并不复杂，但坚持记录会让整个训练过程稳定很多。"
        f"当结果符合预期时，把配置和权重一起归档，团队里的其他人也能按同样的方式复现。"
    )
    return {"text": text}


def sft_record(index: int) -> dict:
    topic = TOPICS[index % len(TOPICS)]
    template = PROMPTS[(index // len(TOPICS)) % len(PROMPTS)]
    answer_template = ANSWERS[(index * 7 // len(TOPICS)) % len(ANSWERS)]
    samples, batch, rounds = variety(index)
    question = template.format(topic=topic)
    answer = answer_template.format(topic=topic)
    question = f"我们组的项目现在有{samples}条样本，{question}"
    if index % 5 == 0:
        question = f"关于{topic}，{question}"
    if index % 7 == 0:
        answer += f" 如果还拿不准，可以先把{topic}固定为默认值，按批大小{batch}跑{rounds}轮，跑通之后再微调。"
    return {
        "conversations": [
            {"role": "user", "content": question},
            {"role": "assistant", "content": answer},
        ]
    }


def lora_record(index: int) -> dict:
    style, guide = STYLES[index % len(STYLES)]
    topic = TOPICS[(index * 3) % len(TOPICS)]
    ask = STYLE_ASKS[(index * 5) % len(STYLE_ASKS)].format(topic=topic)
    samples, batch, rounds = variety(index)
    answer = (
        f"（{style}口吻）{guide}"
        f"关于{topic}，可以按三步来做：先确认现状和限制，再给出一个最小可执行的动作，最后约定什么时候回来看结果。"
        f"你现在的{samples}条样本可以先按批大小{batch}跑{rounds}轮，看看效果再决定要不要扩充。"
        f"如果你愿意，我可以按这个思路继续把{topic}拆成更细的清单。"
    )
    if index % 4 == 0:
        answer += " 另外，记得把过程记录下来，方便下次复用。"
    return {
        "conversations": [
            {"role": "user", "content": f"我已经积累了{samples}条相关记录，{ask}"},
            {"role": "assistant", "content": answer},
        ]
    }


def dpo_record(index: int) -> dict:
    question = DPO_QUESTIONS[index % len(DPO_QUESTIONS)]
    chosen = GOOD_ANSWERS[(index * 7) % len(GOOD_ANSWERS)]
    rejected = BAD_ANSWERS[(index * 3) % len(BAD_ANSWERS)]
    samples, batch, rounds = variety(index)
    question = f"我手上有{samples}条数据，{question}"
    if index % 6 == 0:
        chosen += f" 先把最小流程跑通，再按批大小{batch}跑{rounds}轮扩大规模。"
    return {
        "chosen": [
            {"role": "user", "content": question},
            {"role": "assistant", "content": chosen},
        ],
        "rejected": [
            {"role": "user", "content": question},
            {"role": "assistant", "content": rejected},
        ],
    }


def write_dataset(dataset_id, label_zh, label_en, task, total, builder, description, description_en):
    target = OUT / dataset_id
    target.mkdir(parents=True, exist_ok=True)
    shards = []
    chars = 0
    for shard_index, start in enumerate(range(0, total, SHARD_RECORDS), start=1):
        end = min(start + SHARD_RECORDS, total)
        lines = []
        for index in range(start, end):
            record = builder(index)
            line = json.dumps(record, ensure_ascii=False)
            chars += len(line)
            lines.append(line)
        name = f"part-{shard_index:03d}.jsonl"
        (target / name).write_text("\n".join(lines) + "\n", encoding="utf-8")
        shards.append({"file": f"{dataset_id}/{name}", "records": end - start})
    return {
        "id": dataset_id,
        "label_zh": label_zh,
        "label_en": label_en,
        "task": task,
        "description_zh": description,
        "description_en": description_en,
        "records": total,
        "chars": chars,
        "shards": shards,
    }


def main():
    if OUT.exists():
        shutil.rmtree(OUT)
    OUT.mkdir(parents=True, exist_ok=True)
    datasets = [
        write_dataset("pretrain", "预训练语料", "Pre-training corpus", "pretrain", PRETRAIN_RECORDS,
                      pretrain_record, "长文本语料，适合从零学习语言规律",
                      "Long-form text for learning language patterns from scratch"),
        write_dataset("sft", "对话微调", "Instruction tuning", "sft", SFT_RECORDS,
                      sft_record, "问答对话，教会模型按指令回答",
                      "Question-answer dialogues that teach instruction following"),
        write_dataset("lora", "风格微调", "Style tuning", "lora", LORA_RECORDS,
                      lora_record, "带角色口吻的问答，适合 LoRA 定制风格",
                      "Role-style dialogues for LoRA style tuning"),
        write_dataset("dpo", "偏好对齐", "Preference tuning", "dpo", DPO_RECORDS,
                      dpo_record, "好回答与坏回答成对，适合 DPO 对齐",
                      "Chosen and rejected answer pairs for DPO alignment"),
    ]
    manifest = {"version": 1, "shard_records": SHARD_RECORDS, "datasets": datasets}
    (OUT / "manifest.json").write_text(json.dumps(manifest, ensure_ascii=False, indent=2) + "\n", encoding="utf-8")
    total_bytes = sum(path.stat().st_size for path in OUT.rglob("*.jsonl"))
    print(f"已生成 {len(datasets)} 个内置数据集，{sum(item['records'] for item in datasets)} 条记录，"
          f"{total_bytes / 1024 / 1024:.1f} MB")


if __name__ == "__main__":
    main()
