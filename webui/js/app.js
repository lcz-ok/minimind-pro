'use strict';

/* ============================================================ 工具函数 */
const $ = (sel, root = document) => root.querySelector(sel);
const $$ = (sel, root = document) => Array.from(root.querySelectorAll(sel));
const esc = (str) => String(str == null ? '' : str)
  .replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;')
  .replace(/"/g, '&quot;').replace(/'/g, '&#39;');

const ICONS = {
  dashboard: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3" width="7" height="8" rx="2"/><rect x="14" y="3" width="7" height="5" rx="2"/><rect x="14" y="11" width="7" height="10" rx="2"/><rect x="3" y="14" width="7" height="7" rx="2"/></svg>',
  data: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><ellipse cx="12" cy="5.5" rx="8" ry="3"/><path d="M4 5.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/><path d="M4 11.5v6c0 1.7 3.6 3 8 3s8-1.3 8-3v-6"/></svg>',
  train: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6" y="6" width="12" height="12" rx="3"/><path d="M9 2v3M15 2v3M9 19v3M15 19v3M2 9h3M2 15h3M19 9h3M19 15h3"/><rect x="9.5" y="9.5" width="5" height="5" rx="1.4"/></svg>',
  models: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 2.8 20 7l-8 4.2L4 7l8-4.2Z"/><path d="m4 12 8 4.2 8-4.2"/><path d="m4 17 8 4.2 8-4.2"/></svg>',
  chat: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M21 12a8 8 0 0 1-8 8H7l-4 3v-6.5A8 8 0 0 1 11 4h2a8 8 0 0 1 8 8Z"/><path d="M8.5 11.5h.01M12 11.5h.01M15.5 11.5h.01"/></svg>',
  settings: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 6h10M18 6h2M4 12h4M12 12h8M4 18h10M18 18h2"/><circle cx="16" cy="6" r="2"/><circle cx="10" cy="12" r="2"/><circle cx="16" cy="18" r="2"/></svg>',
  play: '<svg viewBox="0 0 24 24" fill="currentColor"><path d="M8 5.5v13a1 1 0 0 0 1.5.87l10-6.5a1 1 0 0 0 0-1.74l-10-6.5A1 1 0 0 0 8 5.5Z"/></svg>',
  stop: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="6" width="12" height="12" rx="2.5"/></svg>',
  folder: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M3.5 7.5A2.5 2.5 0 0 1 6 5h3.2c.7 0 1.3.3 1.8.8l1 1c.4.5 1 .8 1.7.8H18a2.5 2.5 0 0 1 2.5 2.5v6.4A2.5 2.5 0 0 1 18 19H6a2.5 2.5 0 0 1-2.5-2.5Z"/></svg>',
  trash: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 7h16M9 7V4.8c0-.4.4-.8.8-.8h4.4c.4 0 .8.4.8.8V7M6.5 7l.8 12s0 2 2 2h5.4c2 0 2-2 2-2l.8-12"/><path d="M10 11v6M14 11v6"/></svg>',
  download: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3v12M7.5 10.5 12 15l4.5-4.5"/><path d="M4 17.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.5"/></svg>',
  upload: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 16V4M7.5 8.5 12 4l4.5 4.5"/><path d="M4 17.5V19a2 2 0 0 0 2 2h12a2 2 0 0 0 2-2v-1.5"/></svg>',
  refresh: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 11a8 8 0 1 0-.6 4"/><path d="M20 5v6h-6"/></svg>',
  check: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.4" stroke-linecap="round" stroke-linejoin="round"><path d="m5 12 5 5 9-10"/></svg>',
  x: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M6 6l12 12M18 6 6 18"/></svg>',
  alert: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3 2.5 20h19L12 3Z"/><path d="M12 9v5M12 17.5h.01"/></svg>',
  info: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><circle cx="12" cy="12" r="9"/><path d="M12 11v5M12 8h.01"/></svg>',
  plus: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2" stroke-linecap="round"><path d="M12 5v14M5 12h14"/></svg>',
  file: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 3H7a2 2 0 0 0-2 2v14a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2V8l-5-5Z"/><path d="M14 3v5h5"/></svg>',
  copy: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="9" y="9" width="11" height="11" rx="2"/><path d="M15 5.5A1.5 1.5 0 0 0 13.5 4H5.5A1.5 1.5 0 0 0 4 5.5v8A1.5 1.5 0 0 0 5.5 15"/></svg>',
  sun: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round"><circle cx="12" cy="12" r="4.2"/><path d="M12 2.5v2M12 19.5v2M2.5 12h2M19.5 12h2M5.2 5.2l1.4 1.4M17.4 17.4l1.4 1.4M18.8 5.2l-1.4 1.4M6.6 17.4l-1.4 1.4"/></svg>',
  moon: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M20 14.2A8.2 8.2 0 0 1 9.8 4a8.4 8.4 0 1 0 10.2 10.2Z"/></svg>',
  link: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M10 13.5a4 4 0 0 0 5.7 0l2.8-2.8a4 4 0 0 0-5.7-5.7L11.5 6.3"/><path d="M14 10.5a4 4 0 0 0-5.7 0l-2.8 2.8a4 4 0 0 0 5.7 5.7l1.3-1.3"/></svg>',
  spark: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.6" stroke-linecap="round" stroke-linejoin="round"><path d="M12 3l1.8 5.2L19 10l-5.2 1.8L12 17l-1.8-5.2L5 10l5.2-1.8L12 3Z"/><path d="M18.5 15.5l.8 2.2 2.2.8-2.2.8-.8 2.2-.8-2.2-2.2-.8 2.2-.8.8-2.2Z"/></svg>',
  chart: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M4 4v16h16"/><path d="m7 15 3.5-4 3 2.5L20 6"/></svg>',
  server: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="3" y="3.5" width="18" height="7" rx="2"/><rect x="3" y="13.5" width="18" height="7" rx="2"/><path d="M7 7h.01M7 17h.01"/></svg>',
  phone: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><rect x="6.5" y="2.5" width="11" height="19" rx="3"/><path d="M11 18.5h2"/></svg>',
  external: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M14 4h6v6"/><path d="M20 4 11 13"/><path d="M19 14v4a2 2 0 0 1-2 2H6a2 2 0 0 1-2-2V7a2 2 0 0 1 2-2h4"/></svg>',
  pause: '<svg viewBox="0 0 24 24" fill="currentColor"><rect x="6" y="5" width="4" height="14" rx="1.5"/><rect x="14" y="5" width="4" height="14" rx="1.5"/></svg>',
  bolt: '<svg viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="1.8" stroke-linecap="round" stroke-linejoin="round"><path d="M13 2 4.5 13.5H11l-1 8.5 8.5-11.5H12l1-8.5Z"/></svg>',
};

const fmt = {
  size(bytes) {
    if (bytes == null) return '—';
    const units = ['B', 'KB', 'MB', 'GB', 'TB'];
    let value = Number(bytes);
    let i = 0;
    while (value >= 1024 && i < units.length - 1) { value /= 1024; i += 1; }
    return `${i === 0 ? Math.round(value) : value.toFixed(value >= 100 ? 0 : 1)} ${units[i]}`;
  },
  num(value) {
    if (value == null) return '—';
    if (lang.current === 'en') {
      if (value >= 1000000000) return (value / 1000000000).toFixed(1) + 'B';
      if (value >= 1000000) return (value / 1000000).toFixed(1) + 'M';
      if (value >= 10000) return (value / 1000).toFixed(1) + 'K';
      return String(value);
    }
    if (value >= 100000000) return (value / 100000000).toFixed(1) + ' 亿';
    if (value >= 10000) return (value / 10000).toFixed(1) + ' 万';
    return String(value);
  },
  date(ts) {
    if (!ts) return '—';
    const d = new Date(ts * 1000);
    const pad = (n) => String(n).padStart(2, '0');
    return `${d.getMonth() + 1}/${pad(d.getDate())} ${pad(d.getHours())}:${pad(d.getMinutes())}`;
  },
  duration(sec) {
    sec = Math.max(0, Math.floor(sec || 0));
    const h = Math.floor(sec / 3600);
    const m = Math.floor((sec % 3600) / 60);
    const s = sec % 60;
    if (h) return `${h}h ${m}m`;
    if (m) return `${m}m ${s}s`;
    return `${s}s`;
  },
  lr(value) {
    if (value == null) return '—';
    return Number(value).toExponential(2);
  },
};

/* ============================================================ 多语言 & 界面风格 */
const LANG_KEY = 'minimind-pro-lang';
const STYLE_KEY = 'minimind-pro-style';
const ONBOARD_KEY = 'minimind-pro-onboarded';
const LEGAL_KEY = 'minimind-pro-consent';
const LEGAL_VERSION = 1;
const KEEPALIVE_KEY = 'minimind-pro-keepalive-seen';
const lang = { current: 'zh' };

/* 中文 → 英文词典：界面文案全部在这里集中维护，模型输出不翻译 */
const UI_LANGS = window.I18N_LANGS || [
  { code: 'zh', label: '简体中文', note: 'Simplified Chinese' },
  { code: 'en', label: 'English', note: 'English' },
];
const LANG_CODES = UI_LANGS.map((item) => item.code);
const LANG_ATTR = { zh: 'zh-CN', 'zh-Hant': 'zh-Hant', en: 'en', ja: 'ja', ko: 'ko', es: 'es', fr: 'fr', de: 'de', ru: 'ru', pt: 'pt' };
const EN = {
  /* 导航 / 框架 */
  '总览': 'Overview',
  '数据': 'Data',
  '训练': 'Train',
  '模型': 'Models',
  '对话': 'Chat',
  '设置': 'Settings',
  '从这里开始你的第一次训练': 'Start your first training run here',
  '导入 JSON / TXT，一键转成 MiniMind 训练集': 'Import JSON / TXT, convert to MiniMind datasets',
  '所有参数点选完成，实时查看 loss 曲线': 'Click through every parameter and watch the loss curve live',
  '训练产物与中途保存的权重都在这里': 'Training outputs and mid-run weights live here',
  '训练完直接和模型聊两句': 'Chat with your model right after training',
  '内核、依赖、存储与手机连接': 'Kernel, dependencies, storage and phone link',
  '正在连接训练引擎…': 'Connecting to the training engine…',
  '图形化训练工作台': 'Visual training workbench',
  '切换深浅色': 'Toggle color scheme',
  '深色': 'Dark',
  '浅色': 'Light',
  '内核检测中': 'Checking kernel',
  'MiniMind 内核状态': 'MiniMind kernel status',
  '训练设备': 'Training device',
  '设备检测中': 'Detecting device',
  '训练中': 'Training',
  '打开工作目录': 'Open workspace folder',

  /* 总览 */
  '把命令变成按钮，': 'Commands become buttons, ',
  '点几下就开训': 'train in a few clicks',
  'MiniMind Pro 把数据准备、参数配置、训练监控、产物管理全部做成了图形界面。电脑和手机共用同一套界面，训练中途保存的权重会自动收进「模型」页。':
    'MiniMind Pro turns data prep, parameter tuning, training monitoring and output management into a graphical interface. Desktop and phone share the same UI, and weights saved mid-run land in the Models page automatically.',
  '开始训练': 'Start training',
  '导入数据': 'Import data',
  '一键获取 MiniMind 内核': 'Fetch MiniMind kernel',
  '一键获取内核': 'Fetch kernel',
  '准备数据': 'Prepare data',
  '拖入 TXT 或 JSONL，自动转成训练格式': 'Drop TXT or JSONL — converted automatically',
  '选择任务与参数': 'Pick task & parameters',
  '预训练 / SFT / LoRA / DPO 点选即可': 'Pre-train / SFT / LoRA / DPO in one click',
  '拿走去用': 'Use the weights',
  '权重自动归档，可下载、可对话测试': 'Weights are archived: download or chat',
  '个': '',
  '数据集': 'Datasets',
  '模型产物': 'Model outputs',
  '训练状态': 'Training status',
  '运行设备': 'Running on',
  '随时可以开始': 'Ready when you are',
  '检测中…': 'Detecting…',
  '环境检查': 'Environment check',
  '这四项都变成绿色，就可以顺利开训': 'Make all four green and you are ready to train',
  '重新检测': 'Re-check',
  'Python 运行环境': 'Python runtime',
  '未找到 Python，请到设置里指定': 'Python not found — set it in Settings',
  '去设置': 'Open settings',
  'PyTorch 训练框架': 'PyTorch framework',
  '未安装，可在设置里一键安装': 'Not installed — one-click install in Settings',
  '去安装': 'Install',
  'MiniMind 训练内核': 'MiniMind kernel',
  '未找到内核目录，可一键获取': 'Kernel folder not found — fetch it in one click',
  '获取内核': 'Get kernel',
  '最近训练曲线': 'Recent loss curve',
  '开始训练后这里会实时绘制 loss': 'The loss curve appears here once training starts',
  '训练面板': 'Training panel',
  '还没有训练记录，先去「训练」页启动一次任务': 'No runs yet — start one on the Train page',
  '最近产物': 'Recent outputs',
  '训练完成或中途保存的权重文件': 'Weights from finished or paused runs',
  '查看全部': 'View all',
  '下载': 'Download',
  '还没有模型产物': 'No model outputs yet',
  '完成一次训练后，权重会自动出现在这里': 'They appear here after your first training run',

  /* 数据 */
  '我的数据集': 'My datasets',
  '支持 MiniMind 的 JSONL，以及任意 TXT / Markdown 文本': 'MiniMind JSONL plus any TXT / Markdown text',
  '数据集目录': 'Dataset folder',
  '导入文件': 'Import file',
  '也可以直接粘贴本机文件路径，例如 D:\\data\\sft.jsonl': 'Or paste a local path, e.g. D:\\data\\sft.jsonl',
  '按路径导入': 'Import by path',
  '还没有数据集': 'No datasets yet',
  '导入 JSONL，或在下面把 TXT 转成训练集': 'Import JSONL, or convert TXT below',
  '预览': 'Preview',
  '去训练': 'Train',
  'TXT 转训练集': 'Convert TXT to dataset',
  '纯文本也能训练：选择文本 → 选切分方式 → 一键转换': 'Plain text works too: pick a file → choose a mode → convert',
  '本地转换，不上传云端': 'Converted locally, never uploaded',
  '点击选择或拖入 TXT 文件': 'Click or drop a TXT file',
  '支持 .txt / .md / .csv，自动识别 UTF-8 / GBK 编码': 'Supports .txt / .md / .csv, auto-detects UTF-8 / GBK',
  '输出文件名': 'Output filename',
  '留空自动命名': 'Leave blank to auto-name',
  '去重': 'Deduplicate',
  '丢弃完全重复的样本': 'Drop exactly duplicated samples',
  '打乱顺序': 'Shuffle',
  '随机打乱样本，训练更均匀': 'Randomize the order for even training',
  '转换方式': 'Conversion mode',
  '每段字符数': 'Chars per chunk',
  '段落重叠字符': 'Chunk overlap',
  '最短保留长度': 'Minimum length',
  '样本分隔符': 'Sample separator',
  '问题/答案分隔符': 'Question / answer separator',
  '会自动识别 “问：/答：”、“Q:/A:”、“用户:/助手:” 等常见标记，并按顺序配对。':
    'Common markers such as “问：/答：”, “Q:/A:” and “用户:/助手:” are recognized and paired in order.',
  '每行一对，格式为 “问题 + Tab + 回答”，也支持 “问题 ||| 回答”。':
    'One pair per line: “question + Tab + answer”, or “question ||| answer”.',
  '开始转换为训练集': 'Convert to dataset',
  '预训练语料（长文本切块）': 'Pre-training text (chunked)',
  '把 TXT 按段落拼接到固定长度，生成 {"text": ...} 格式，适合基座预训练。':
    'Packs paragraphs into fixed-length chunks as {"text": ...} — ideal for base pre-training.',
  '问答对话（问：/答：标记）': 'Q&A dialogue (问：/答： markers)',
  '识别 “问：/答：”、“Q:/A:”、“用户:/助手:” 等标记，生成多轮对话样本。':
    'Detects markers such as 问：/答：, Q:/A: and 用户:/助手: and builds multi-turn samples.',
  '问答对话（自定义分隔符）': 'Q&A dialogue (custom separators)',
  '自定义每对问答之间的分隔符与问题答案之间的分隔符，适合结构化文本。':
    'Set your own pair separator and question/answer separator — good for structured text.',
  '每行一问一答（TSV）': 'One Q&A per line (TSV)',
  '每行格式为 “问题<TAB>回答”，适合从表格/Excel 导出的文本。':
    'Each line is “question<TAB>answer”, ideal for spreadsheet exports.',
  '转换结果会保存为 JSONL，并自动出现在上方数据集列表中，可直接用于训练。':
    'The result is saved as JSONL, listed above, and ready for training.',
  '没有可预览的内容': 'Nothing to preview',

  /* 训练 */
  '基础参数': 'Basic',
  '模型结构': 'Model',
  '进阶设置': 'Advanced',
  '只需关注带说明的几项，其余保持默认即可': 'Only the documented fields matter — keep the rest as-is',
  '推荐配置': 'Recommended preset',
  '训练产物会保存到': 'Outputs are saved to',
  '，中途按保存间隔自动落盘。': ', with mid-run saves at the configured interval.',
  '手机端默认使用下载目录。': 'Phones save to the download folder by default.',
  '训练进行中…': 'Training in progress…',
  '停止训练': 'Stop training',
  '命令预览': 'Command preview',
  '选择参数后启动训练即可看到完整命令': 'Start a run to see the full command here',
  '实时监控': 'Live monitor',
  '启动训练后这里会实时刷新': 'Refreshes live once training starts',
  '学习率': 'Learning rate',
  '已用时': 'Elapsed',
  '累计步数': 'Steps',
  '等待第一条 loss 日志…': 'Waiting for the first loss log…',
  '训练日志': 'Training log',
  '日志目录': 'Log folder',
  '选择数据集…': 'Choose a dataset…',
  '或直接填写 JSONL 绝对路径': 'Or enter an absolute JSONL path',
  '自动滚动：开': 'Auto-scroll: on',
  '自动滚动：关': 'Auto-scroll: off',

  /* 训练任务模板 */
  '预训练': 'Pre-training',
  '从零开始学习语言规律，是后面所有训练的基础': 'Learn language patterns from scratch — the base for everything else',
  '全参 SFT': 'Full SFT',
  '用问答数据教会模型按指令回答': 'Teach the model to follow instructions with Q&A data',
  'LoRA 微调': 'LoRA tuning',
  '冻结主体只训练少量参数，低成本定制风格/领域能力': 'Freeze the base model, train a few parameters, customize cheaply',
  'DPO 偏好对齐': 'DPO alignment',
  '用“好回答/坏回答”偏好数据让模型更符合人类喜好': 'Preference pairs steer the model toward answers people like',

  /* 训练参数 */
  '训练数据': 'Training data',
  '从“数据”页导入的数据集，或直接填写文件路径': 'A dataset imported on the Data page, or a direct file path',
  '训练轮数': 'Epochs',
  '批大小': 'Batch size',
  '梯度累积': 'Gradient accumulation',
  '显存不足时增大，等效放大批大小': 'Raise it when VRAM is tight; it scales the effective batch size',
  '最大序列长度': 'Max sequence length',
  '中文 1 token ≈ 1.5~1.7 字符': 'Roughly 1 token ≈ 1.5–1.7 Chinese characters',
  '保存间隔（步）': 'Save interval (steps)',
  '训练中途也会按此间隔自动保存，随时可以停下来带走模型': 'Weights are saved at this interval too, so you can stop anytime',
  '权重名': 'Weight name',
  '默认与同类训练共用同一个权重文件；改成其他名称可单独保存一份': 'Shares one weight file with the same task by default; use another name for a separate copy',
  '基于权重': 'Base weights',
  'none 表示从头训练；也可填写已有权重前缀，如 pretrain / full_sft': 'none means from scratch; or a weight prefix such as pretrain / full_sft',
  '隐藏层维度': 'Hidden size',
  '隐藏层数': 'Hidden layers',
  'MoE 架构': 'MoE architecture',
  '混合精度': 'Mixed precision',
  '训练设备': 'Device',
  '留空则自动选择（有 GPU 用 GPU）': 'Leave empty to auto-select (GPU when available)',
  '自动': 'Auto',
  '学习率预热比例': 'Warmup ratio',
  '线性 warmup 占总步数比例，0 表示关闭': 'Share of steps used for linear warmup; 0 disables it',
  '梯度裁剪': 'Gradient clip',
  '数据加载线程': 'Dataloader workers',
  '日志打印间隔': 'Log interval',
  '随机种子': 'Random seed',
  '断点续训': 'Resume training',
  '检测到上次的 checkpoint 时自动接着训练': 'Continue from the last checkpoint when one exists',
  '启用 W&B 记录': 'Enable W&B logging',
  'torch.compile 加速': 'torch.compile',
  'LoRA rank': 'LoRA rank',
  'LoRA alpha': 'LoRA alpha',
  '留空表示等于 rank': 'Leave empty to use the rank',
  'LoRA 权重名': 'LoRA weight name',
  '保存为 <名称>_<维度>.pth': 'Saved as <name>_<size>.pth',
  'DPO beta': 'DPO beta',

  /* 模型 / 产物 */
  '刷新': 'Refresh',
  '输出目录': 'Output folder',
  '模型输出': 'Model output',
  '训练断点': 'Checkpoints',
  '训练日志': 'Training logs',
  '还没有训练产物': 'No training outputs yet',
  '存放位置': 'Storage locations',
  '可在设置中查看完整路径': 'Full paths are shown in Settings',
  '预训练权重': 'Pre-train weights',
  'SFT 权重': 'SFT weights',
  'LoRA 权重': 'LoRA weights',
  'DPO 权重': 'DPO weights',
  'RLHF 权重': 'RLHF weights',
  '权重文件': 'Weight file',
  '预训练语料': 'Pre-train corpus',
  '对话微调': 'Instruction tuning',
  '偏好对齐': 'Preference alignment',
  '问答对': 'Q&A pairs',
  '未识别': 'Unrecognized',

  /* 对话 */
  '对话设置': 'Chat settings',
  '加载后即可流式测试': 'Load a model to test streaming',
  '选择权重': 'Choose weights',
  '选择模型产物…': 'Choose a model output…',
  '温度': 'Temperature',
  '最大生成长度': 'Max new tokens',
  '重新加载模型': 'Reload model',
  '加载模型': 'Load model',
  '卸载模型': 'Unload model',
  '未加载': 'Not loaded',
  '正在加载模型…': 'Loading model…',
  '已加载 ·': 'Loaded ·',
  '检测不到 PyTorch，请先到「设置 → 训练环境」安装依赖，否则无法加载模型。':
    'PyTorch not detected. Install the dependencies in Settings → Training dependencies first.',
  '还没有可用的权重，先完成一次训练吧。': 'No weights yet — finish a training run first.',
  '和你的模型聊聊': 'Chat with your model',
  '先在左侧加载模型，然后输入一句话试试': 'Load a model on the left, then say hi',
  '输入内容，Enter 发送，Shift + Enter 换行': 'Type a message — Enter to send, Shift + Enter for a new line',
  '发送': 'Send',
  '界面语言只影响按钮、菜单等界面文字，不会改变模型回答的语言；模型回答的语言由训练数据的语言决定。':
    'The interface language only changes menus and buttons. Model replies follow the language of your training data.',

  /* 设置 */
  '应用会调用这里的训练脚本来跑任务': 'Training scripts in this folder run your jobs',
  '已就绪': 'Ready',
  '未找到': 'Not found',
  '内核目录': 'Kernel folder',
  '包含 trainer/ 与 model/ 的目录': 'Folder containing trainer/ and model/',
  '选择目录': 'Choose folder',
  '还没有内核？点下面的按钮，应用会自动从 GitHub 获取官方 MiniMind 项目。':
    'No kernel yet? The button below clones the official MiniMind project from GitHub.',
  '保存并检测': 'Save & check',
  '打开目录': 'Open folder',
  '内核检测结果：': 'Kernel check: ',
  '训练脚本齐全': 'all training scripts found',
  '缺少训练脚本，请重新指定目录': 'training scripts missing — choose another folder',
  '· 分词器已就绪': ' · tokenizer ready',
  '训练实际使用的解释器（建议 Python 3.10 ~ 3.12）': 'Interpreter used for training (Python 3.10–3.12 recommended)',
  '检测': 'Check',
  'Python 路径': 'Python path',
  '留空自动查找，例如 C:\\Python312\\python.exe': 'Leave blank to auto-detect, e.g. /usr/bin/python3',
  '查看环境总览': 'Environment overview',
  '解释器': 'Interpreter',
  'Python 版本': 'Python version',
  'CPU / 内存': 'CPU / memory',
  '训练依赖': 'Training dependencies',
  '没装过的库可以在这里一键安装，无需敲命令': 'Install missing libraries here — no commands needed',
  'PyTorch 已安装': 'PyTorch installed',
  'PyTorch 未安装': 'PyTorch missing',
  '未安装': 'Not installed',
  'PyTorch 版本': 'PyTorch build',
  '默认源（自动选择）': 'Default (auto)',
  'CPU 版（体积小）': 'CPU build (smaller)',
  '不安装 torch': 'Skip torch',
  'pip 镜像源': 'pip index',
  '默认官方源': 'Official PyPI',
  '清华镜像（国内推荐）': 'Tsinghua mirror (China)',
  '阿里云镜像': 'Aliyun mirror',
  '附加组件': 'Extras',
  '最小训练依赖（推荐）': 'Minimal (recommended)',
  '最小依赖 + 常用扩展': 'Minimal + common extras',
  '最小依赖 + W&B 记录': 'Minimal + W&B',
  '一键安装 / 更新依赖': 'Install / update dependencies',
  '安装过程会实时显示日志，可能需要几分钟': 'Logs stream live; this can take a few minutes',
  '手机连接': 'Phone link',
  '手机和电脑连同一个 WiFi，即可用手机训练/监控': 'Same Wi-Fi as your PC, then train or monitor from your phone',
  '在手机 App 或浏览器里输入下面的地址（已包含访问令牌，请勿公开分享）：':
    'Open one of these addresses on your phone (tokens included — keep them private):',
  '没有检测到局域网地址，请确认设备已联网。': 'No LAN address detected — check the network connection.',
  '手机也可以本地训练：安装 Termux 后运行仓库里的': 'Phones can train locally too: install Termux and run',
  '，手机内存足够时即可在本机开训，产物默认保存在手机下载目录。':
    ' — with enough RAM you can train on-device; outputs go to the phone download folder.',
  '开启后，同一局域网内的手机可以通过应用内地址连接这台电脑，直接启动/监控训练。所有请求都需要令牌校验。':
    'When enabled, phones on the same Wi-Fi can connect with the address shown here to start or monitor training. Every request is token-checked.',
  '存储位置': 'Storage locations',
  '手机端默认保存到下载目录': 'Phones save to the download folder',
  '电脑端默认与应用同目录': 'Desktops save next to the app',
  '打开': 'Open',
  '工作目录': 'Workspace',
  '打开输出目录': 'Open output folder',
  '打开日志目录': 'Open log folder',
  '关于': 'About',
  'MiniMind Pro 让训练 MiniMind 不必再记命令': 'MiniMind Pro means no more memorizing commands',
  '版本': 'Version',
  '运行平台': 'Platform',
  '界面主题': 'Theme',
  '开源地址': 'Repository',
  '复制': 'Copy',
  '界面': 'Interface',
  '界面风格': 'Interface style',
  '界面语言': 'Interface language',
  '选择你喜欢的界面外观，设置里随时可以改': 'Pick the look you like — change it anytime in Settings',
  '炫酷': 'Fancy',
  '简洁': 'Simple',
  '渐变光效、动态背景': 'Gradients, glow and motion',
  '纯色、安静、无动画': 'Flat colors, calm, no motion',
  '中文': '中文',
  '重新运行新手引导': 'Replay the welcome guide',
  '选择你喜欢的界面外观，之后随时可以改': 'Pick the look you like — change it anytime',
  '炫酷：渐变光效、动态背景；简洁：纯色、安静、无动画': 'Fancy: gradients, glow and motion. Simple: flat, calm, no motion.',
  '只影响按钮、菜单等界面文字': 'Only changes buttons and menus',
  '训练文件格式': 'Training file formats',
  '训练前先看格式：不同任务读取不同的 JSONL 文件，示例可直接生成':
    'Check the formats first: each task reads its own JSONL file, and samples can be generated here',
  '打开数据集目录': 'Open dataset folder',
  '生成示例文件': 'Generate sample',
  '对应任务：': 'Task: ',
  '默认文件': 'default file',
  '提示：预训练读取 {"text": ...}，全参 SFT / LoRA 读取 {"conversations": ...}，DPO 读取 {"chosen": ..., "rejected": ...}。所有格式都可以从 TXT 自动转换得到。':
    'Tip: Pre-training reads {"text": ...}, Full SFT / LoRA read {"conversations": ...}, DPO reads {"chosen": ..., "rejected": ...}. Every format can also be produced from TXT.',

  /* 弹窗 / 提示 */
  '取消': 'Cancel',
  '删除': 'Delete',
  '删除数据集': 'Delete dataset',
  '确定要删除': 'Delete',
  '吗？此操作不可恢复。': 'permanently? This cannot be undone.',
  '删除模型文件': 'Delete model file',
  '确定删除': 'Delete',
  '？训练成果将无法恢复。': '? Training results cannot be recovered.',
  '知道了': 'Got it',
  '转换完成': 'Conversion finished',
  '已生成': 'Created',
  '已复制到剪贴板': 'Copied to clipboard',
  '复制失败，请手动选择文本': 'Copy failed — select the text manually',
  '任务失败，请查看日志': 'Task failed — check the log',
  '任务完成': 'Task finished',
  '后台任务': 'Background task',
  '关闭': 'Close',
  '已删除': 'Deleted',
  '已刷新': 'Refreshed',
  '已恢复推荐配置': 'Recommended preset restored',
  '已保存，正在检测…': 'Saved, checking…',
  '内核检测通过': 'Kernel check passed',
  '目录里没有找到训练脚本': 'No training scripts found in that folder',
  '当前环境不支持文件夹选择，请手动填写路径': 'Folder picker unavailable — type the path manually',
  '无法自动打开，请手动前往该目录': 'Could not open it automatically — go there manually',
  '请先填写文件路径': 'Enter a file path first',
  '请先选择训练数据': 'Choose training data first',
  '请先选择 TXT 文件': 'Choose a TXT file first',
  '请先选择权重文件': 'Choose a weight file first',
  '正在导入…': 'Importing…',
  '正在读取文件…': 'Reading file…',
  '正在转换…': 'Converting…',
  '正在启动训练…': 'Starting training…',
  '训练已启动': 'Training started',
  '已发送停止指令，正在保存…': 'Stop requested — saving now…',
  '训练完成，权重已保存': 'Training finished, weights saved',
  '训练异常结束，请查看日志': 'Training ended with an error — check the log',
  '训练已停止，已保存当前权重': 'Training stopped, current weights saved',
  '训练结束': 'Training ended',
  '正在加载模型，请稍候…': 'Loading the model, one moment…',
  '模型已加载，可以开始对话了': 'Model loaded — start chatting',
  '已卸载模型': 'Model unloaded',
  '模型正在生成，请稍候': 'The model is generating — please wait',
  '推理出错': 'Inference error',
  '生成失败': 'Generation failed',
  '文件已就绪，选择转换方式后开始': 'File ready — pick a conversion mode',
  '正在保存到下载目录…': 'Saving to the Download folder…',
  '下载失败': 'Download failed',
  '系统限制了文件写入': 'The system blocked the file write',
  '地址格式不正确': 'That address is not valid',
  '已开启手机连接': 'Phone link enabled',
  '已关闭手机连接': 'Phone link disabled',
  '界面偏好已保存': 'Interface preferences saved',
  '欢迎使用 MiniMind': 'Welcome to MiniMind',
  '先选一下界面长什么样、说什么语言，之后在「设置 → 界面」里随时可以改。':
    'Choose how the interface looks and what language it speaks. You can change both in Settings → Interface.',
  '开始使用': 'Get started',
  '连接训练引擎': 'Connect to engine',
  '手机版需要先连接运行训练引擎的电脑': 'The phone app connects to the PC running the engine',
  '连接 MiniMind Pro 引擎': 'Connect to the MiniMind Pro engine',
  '在电脑上打开应用 → 设置 → 手机连接，复制带令牌的地址填到下面。':
    'Open the app on your PC → Settings → Phone link, then paste the address with the token below.',
  '引擎地址（含令牌）': 'Engine address (with token)',
  '连接': 'Connect',
  '手机想脱离电脑独立训练？在手机安装 Termux 并运行仓库中的 scripts/termux_bootstrap.sh，然后在地址里填 http://127.0.0.1:8686 即可。':
    'Want to train on the phone alone? Install Termux, run scripts/termux_bootstrap.sh, then use http://127.0.0.1:8686 here.',
  '内核就绪': 'Kernel ready',
  '内核缺失': 'Kernel missing',
  '引擎就绪': 'Engine ready',
  '等待配置内核': 'Waiting for kernel',
  'CPU 训练': 'CPU training',
  '检测设备中': 'Detecting device',
  '待命中': 'Idle',
  '已完成': 'Finished',
  '已失败': 'Failed',
  '已停止': 'Stopped',
  '正在停止': 'Stopping',

  /* 服务端常见报错 */
  '未授权访问，请使用应用内显示的手机连接地址': 'Unauthorized — use the phone address shown inside the app',
  '请求数据格式错误': 'Malformed request data',
  '文件不存在': 'File not found',
  '接口不存在': 'Endpoint not found',
  '请先在设置里指定 MiniMind 内核目录，或一键获取内核': 'Set the MiniMind kernel folder in Settings, or fetch it in one click',
  '请先在设置里指定 MiniMind 内核目录': 'Set the MiniMind kernel folder in Settings first',
  '没有找到可用的 Python，请到设置里指定': 'No usable Python found — set it in Settings',
  '没有找到可用的 Python，请先在设置里指定 Python 路径': 'No usable Python found — set the Python path in Settings',
  '已有训练任务在运行，请先停止': 'A training job is already running — stop it first',
  '上传内容为空': 'The uploaded file is empty',
  '作业不存在': 'Job not found',
  '没有解析出任何样本，请检查文本格式或分隔符设置': 'No samples parsed — check the text format or separators',
  '没有找到可用的 Python': 'No usable Python found',
};

/* 动态文案规则：模板里带变量的句子在这里转换 */
const EN_RULES = [
  [/^共 (.+) 条样本$/, (m) => `${m[1]} samples`],
  [/^占用 (.+)$/, (m) => `Uses ${m[1]}`],
  [/^进度 (.+)$/, (m) => `Progress ${m[1]}`],
  [/^已找到 Python (.+)$/, (m) => `Found Python ${m[1]}`],
  [/^torch (.+) · CUDA 可用$/, (m) => `torch ${m[1]} · CUDA available`],
  [/^开始于 (.+)$/, (m) => `Started ${m[1]}`],
  [/^已训练 (.+)$/, (m) => `Elapsed ${m[1]}`],
  [/^已加载 · (.+)$/, (m) => `Loaded · ${m[1]}`],
  [/^加载失败：(.+)$/, (m) => `Load failed: ${m[1]}`],
  [/^(.+) 条$/, (m) => `${m[1]} rows`],
  [/^(.+) 字符$/, (m) => `${m[1]} chars`],
  [/^(.+) · 已读取$/, (m) => `${m[1]} · loaded`],
  [/^预览 · (.+)$/, (m) => `Preview · ${m[1]}`],
  [/^已导入 (.+)（(.+) 条）$/, (m) => `Imported ${m[1]} (${m[2]} rows)`],
  [/^已生成 (.+)（(.+) 条）$/, (m) => `Created ${m[1]} (${m[2]} rows)`],
  [/^转换完成：(.+)（(.+) 条）$/, (m) => `Converted: ${m[1]} (${m[2]} rows)`],
  [/^，共 (.+) 条样本、(.+) 字符。$/, (m) => `, ${m[1]} rows, ${m[2]} chars.`],
  [/^(\d+) 个文件，共 (.+?) · 训练中途保存的权重也会出现在这里$/, (m) => `${m[1]} files, ${m[2]} total · mid-run saves included`],
  [/^(\d+) 维$/, (m) => `${m[1]} dim`],
  [/^(\d+) 核 · (.+)$/, (m) => `${m[1]} cores · ${m[2]}`],
  [/^已保存：(.+)$/, (m) => `Saved: ${m[1]}`],
  [/^保存失败：(.+)$/, (m) => `Save failed: ${m[1]}`],
  [/^请求失败（(.+)）$/, (m) => `Request failed (${m[1]})`],
  [/^上传失败（(.+)）$/, (m) => `Upload failed (${m[1]})`],
  [/^训练数据不存在：(.+)$/, (m) => `Training data not found: ${m[1]}`],
  [/^找不到文件：(.+)$/, (m) => `File not found: ${m[1]}`],
  [/^MiniMind 内核里找不到 (.+)，请检查内核路径$/, (m) => `Cannot find ${m[1]} in the kernel — check the kernel path`],
  [/^不支持的转换模式：(.+)$/, (m) => `Unsupported conversion mode: ${m[1]}`],
  [/^未知任务：(.+)$/, (m) => `Unknown task: ${m[1]}`],
  [/^未知的示例类型：(.+)$/, (m) => `Unknown sample type: ${m[1]}`],
  [/^服务异常：(.+)$/, (m) => `Server error: ${m[1]}`],
  [/^操作失败：(.+)$/, (m) => `Operation failed: ${m[1]}`],
  [/^(.+) 参数$/, (m) => `${m[1]} parameters`],
];

function lookupEn(core) {
  let out = EN[core];
  if (out == null) {
    for (const [re, repl] of EN_RULES) {
      const hit = core.match(re);
      if (hit) { out = typeof repl === 'function' ? repl(hit) : core.replace(re, repl); break; }
    }
  }
  return out == null ? null : out;
}

function toHant(text) {
  const map = window.I18N_HANT || {};
  let out = '';
  for (const ch of String(text)) out += map[ch] || ch;
  const terms = window.I18N_HANT_TERMS || {};
  Object.keys(terms).forEach((zh) => { out = out.split(zh).join(terms[zh]); });
  return out;
}

function translateText(raw) {
  if (raw == null) return raw;
  const code = lang.current;
  if (code === 'zh') return raw;
  const text = String(raw);
  if (!/[\u4e00-\u9fa5]/.test(text)) return raw;
  const parts = text.match(/^(\s*)([\s\S]*?)(\s*)$/);
  const lead = parts ? parts[1] : '';
  const core = parts ? parts[2] : text;
  const tail = parts ? parts[3] : '';
  if (!core) return raw;
  let out = null;
  if (code === 'zh-Hant') {
    out = toHant(core);
  } else if (code === 'en') {
    out = lookupEn(core);
  } else {
    const dict = (window.I18N || {})[code] || {};
    out = dict[core];
    if (out == null) out = lookupEn(core);
    if (out == null) {
      // 未整句收录时，逐词替换常见界面词
      let merged = core;
      Object.keys(dict).sort((a, b) => b.length - a.length).forEach((key) => { merged = merged.split(key).join(dict[key]); });
      out = merged === core ? null : merged;
    }
  }
  if (out == null) return raw;
  return lead + out + tail;
}

const tx = translateText;
const L = (obj, base) => {
  if (!obj) return '';
  const zh = obj[`${base}_zh`] || obj[base] || '';
  const en = obj[`${base}_en`] || '';
  if (lang.current === 'zh') return zh;
  if (lang.current === 'en') return en || zh;
  if (lang.current === 'zh-Hant') return toHant(zh);
  const dict = (window.I18N || {})[lang.current] || {};
  return dict[zh] || en || zh;
};

const SKIP_TAGS = new Set(['SCRIPT', 'STYLE', 'TEXTAREA', 'CODE', 'PRE']);
const SKIP_SELECTOR = '.console, .chat-stream, .preview-block, .cmd-box, [data-no-i18n]';

function canTranslate(node) {
  const parent = node.parentElement;
  if (!parent || SKIP_TAGS.has(parent.tagName)) return false;
  return !parent.closest(SKIP_SELECTOR);
}

function localize(root = document.body) {
  if (lang.current === 'zh' || !root) return;
  const walker = document.createTreeWalker(root, NodeFilter.SHOW_TEXT, {
    acceptNode(node) {
      if (!node.nodeValue || !/[\u4e00-\u9fa5]/.test(node.nodeValue)) return NodeFilter.FILTER_REJECT;
      return canTranslate(node) ? NodeFilter.FILTER_ACCEPT : NodeFilter.FILTER_REJECT;
    },
  });
  const nodes = [];
  while (walker.nextNode()) nodes.push(walker.currentNode);
  nodes.forEach((node) => { node.nodeValue = translateText(node.nodeValue); });
  if (root.querySelectorAll) {
    root.querySelectorAll('[placeholder], [title], [aria-label]').forEach((el) => {
      ['placeholder', 'title', 'aria-label'].forEach((attr) => {
        const value = el.getAttribute(attr);
        if (value && /[\u4e00-\u9fa5]/.test(value)) el.setAttribute(attr, translateText(value));
      });
    });
  }
}

function applyStyle(style, persist) {
  const value = style === 'simple' ? 'simple' : 'fancy';
  document.documentElement.dataset.style = value;
  if (persist) localStorage.setItem(STYLE_KEY, value);
  return value;
}

function currentStyle() {
  return document.documentElement.dataset.style === 'simple' ? 'simple' : 'fancy';
}

function detectUiLang() {
  const nav = String(navigator.language || 'en').toLowerCase();
  if (nav.startsWith('zh')) return nav.includes('tw') || nav.includes('hk') || nav.includes('hant') ? 'zh-Hant' : 'zh';
  const hit = LANG_CODES.find((code) => code !== 'zh' && code !== 'zh-Hant' && nav.startsWith(code));
  return hit || 'en';
}

function setLang(next, opts = {}) {
  lang.current = LANG_CODES.includes(next) ? next : 'zh';
  localStorage.setItem(LANG_KEY, lang.current);
  document.documentElement.lang = LANG_ATTR[lang.current] || lang.current;
  if (opts.preview) {
    if ($('#onboard')) renderOnboarding();
    return;
  }
  const meta = NAV.find((item) => item.id === S.view) || NAV[0];
  const title = $('#page-title');
  const sub = $('#page-sub');
  if (title) title.textContent = meta.label;
  if (sub) sub.textContent = meta.sub;
  renderNav();
  renderThemeLabel();
  if (S.boot) renderView();
  updateGlobalChips();
  localize();
}

function drawChart(canvas, points, options = {}) {
  if (!canvas || !canvas.getContext) return;
  const rect = canvas.getBoundingClientRect();
  if (rect.width < 10 || rect.height < 10) return;
  const dpr = window.devicePixelRatio || 1;
  canvas.width = Math.round(rect.width * dpr);
  canvas.height = Math.round(rect.height * dpr);
  const ctx = canvas.getContext('2d');
  ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
  ctx.clearRect(0, 0, rect.width, rect.height);

  const series = (points || []).filter((p) => Number.isFinite(p.y));
  const pad = { l: 42, r: 12, t: 12, b: 22 };
  const W = rect.width;
  const H = rect.height;
  const plotW = W - pad.l - pad.r;
  const plotH = H - pad.t - pad.b;
  const theme = document.documentElement.dataset.theme || 'dark';
  const gridColor = theme === 'dark' ? 'rgba(148,178,215,0.10)' : 'rgba(23,48,84,0.10)';
  const textColor = theme === 'dark' ? 'rgba(139,156,179,0.85)' : 'rgba(93,112,140,0.9)';

  ctx.font = '10px "SFMono-Regular", Menlo, monospace';
  ctx.fillStyle = textColor;
  ctx.strokeStyle = gridColor;
  ctx.lineWidth = 1;

  if (!series.length) {
    for (let i = 0; i <= 4; i += 1) {
      const y = pad.t + (plotH / 4) * i;
      ctx.beginPath();
      ctx.moveTo(pad.l, y);
      ctx.lineTo(W - pad.r, y);
      ctx.stroke();
    }
    return;
  }

  const sample = series.length > 600
    ? series.filter((_, index) => index % Math.ceil(series.length / 600) === 0 || index === series.length - 1)
    : series;

  let min = Infinity;
  let max = -Infinity;
  sample.forEach((p) => { min = Math.min(min, p.y); max = Math.max(max, p.y); });
  if (min === max) { min -= 0.5; max += 0.5; }
  const span = max - min;
  min -= span * 0.12;
  max += span * 0.12;

  for (let i = 0; i <= 4; i += 1) {
    const value = max - ((max - min) / 4) * i;
    const y = pad.t + (plotH / 4) * i;
    ctx.beginPath();
    ctx.moveTo(pad.l, y);
    ctx.lineTo(W - pad.r, y);
    ctx.stroke();
    ctx.fillStyle = textColor;
    ctx.textAlign = 'right';
    ctx.fillText(value.toFixed(value > 10 ? 1 : 3), pad.l - 8, y + 3);
  }

  const xs = sample.map((p) => p.x);
  const xMin = xs[0];
  const xMax = xs[xs.length - 1] || xMin + 1;
  const toX = (x) => pad.l + ((x - xMin) / Math.max(xMax - xMin, 1)) * plotW;
  const toY = (y) => pad.t + ((max - y) / (max - min)) * plotH;

  const coords = sample.map((p) => [toX(p.x), toY(p.y)]);
  const grad = ctx.createLinearGradient(0, pad.t, 0, pad.t + plotH);
  grad.addColorStop(0, 'rgba(91,140,255,0.34)');
  grad.addColorStop(1, 'rgba(62,230,196,0.02)');

  ctx.beginPath();
  ctx.moveTo(coords[0][0], pad.t + plotH);
  coords.forEach(([x, y]) => ctx.lineTo(x, y));
  ctx.lineTo(coords[coords.length - 1][0], pad.t + plotH);
  ctx.closePath();
  ctx.fillStyle = grad;
  ctx.fill();

  const line = ctx.createLinearGradient(pad.l, 0, W - pad.r, 0);
  line.addColorStop(0, '#3ee6c4');
  line.addColorStop(1, '#5b8cff');
  ctx.beginPath();
  coords.forEach(([x, y], index) => {
    if (index === 0) ctx.moveTo(x, y);
    else ctx.lineTo(x, y);
  });
  ctx.strokeStyle = line;
  ctx.lineWidth = 2;
  ctx.lineJoin = 'round';
  ctx.lineCap = 'round';
  ctx.stroke();

  const [lastX, lastY] = coords[coords.length - 1];
  ctx.beginPath();
  ctx.arc(lastX, lastY, 3.2, 0, Math.PI * 2);
  ctx.fillStyle = '#3ee6c4';
  ctx.shadowColor = 'rgba(62,230,196,0.85)';
  ctx.shadowBlur = 10;
  ctx.fill();
  ctx.shadowBlur = 0;

  ctx.textAlign = 'left';
  ctx.fillStyle = textColor;
  ctx.fillText(`step ${xs[0]}`, pad.l, H - 6);
  ctx.textAlign = 'right';
  ctx.fillText(`step ${xMax}`, W - pad.r, H - 6);
}

function toast(message, type = 'ok', ms = 3200) {
  const text = translateText(message);
  const root = $('#toast-root');
  const node = document.createElement('div');
  node.className = `toast ${type}`;
  node.innerHTML = `${type === 'err' ? ICONS.alert : ICONS.check}<span>${esc(text)}</span>`;
  root.appendChild(node);
  setTimeout(() => {
    node.style.transition = 'opacity .3s, transform .3s';
    node.style.opacity = '0';
    node.style.transform = 'translateX(12px)';
    setTimeout(() => node.remove(), 320);
  }, ms);
}

function modal({ title, body, foot = '', width }) {
  const root = $('#modal-root');
  const mask = document.createElement('div');
  mask.className = 'modal-mask';
  mask.innerHTML = `
    <div class="modal" style="${width ? `width:min(${width},100%)` : ''}">
      <div class="modal-head"><h3>${esc(title)}</h3>
        <button class="icon-btn" data-close>${ICONS.x}</button>
      </div>
      <div class="modal-body">${body}</div>
      ${foot ? `<div class="modal-foot">${foot}</div>` : ''}
    </div>`;
  root.appendChild(mask);
  localize(mask);
  const close = () => mask.remove();
  mask.addEventListener('click', (event) => {
    if (event.target === mask || event.target.closest('[data-close]')) close();
  });
  return { el: mask, body: $('.modal-body', mask), close };
}

async function copyText(text) {
  try {
    await navigator.clipboard.writeText(text);
    toast('已复制到剪贴板');
  } catch {
    toast('复制失败，请手动选择文本', 'err');
  }
}

/* ============================================================ 连接 & API */
const CONN_KEY = 'minimind-pro-connection';
const ENGINE_MODE_KEY = 'minimind-pro-engine-mode';
const conn = { base: '', token: '' };
let apiDown = false;
let localMode = false;

function setEngineMode(mode) {
  localStorage.setItem(ENGINE_MODE_KEY, mode);
}

function loadConnection() {
  try {
    const saved = JSON.parse(localStorage.getItem(CONN_KEY) || '{}');
    if (saved.base) conn.base = saved.base;
    if (saved.token) conn.token = saved.token;
  } catch { /* ignore */ }
}

function saveConnection(base, token) {
  conn.base = base.replace(/\/$/, '');
  conn.token = token || '';
  localStorage.setItem(CONN_KEY, JSON.stringify({ base: conn.base, token: conn.token }));
}

function isNativeApp() {
  return !!(window.Capacitor && window.Capacitor.isNativePlatform && window.Capacitor.isNativePlatform());
}

function baseUrl() {
  if (conn.base) return conn.base;
  return location.origin;
}

function apiUrl(path) {
  const url = new URL(baseUrl() + path, location.href);
  if (conn.token) url.searchParams.set('token', conn.token);
  return url.toString();
}

async function apiGet(path) {
  if (localMode) return LocalEngine.get(path);
  const res = await fetch(apiUrl(path), { headers: conn.token ? { 'X-MP-Token': conn.token } : {} });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `请求失败（${res.status}）`);
  apiDown = false;
  return data;
}

async function apiPost(path, body) {
  if (localMode) return LocalEngine.post(path, body);
  const res = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', ...(conn.token ? { 'X-MP-Token': conn.token } : {}) },
    body: JSON.stringify(body || {}),
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `请求失败（${res.status}）`);
  return data;
}

async function apiUpload(path, file) {
  if (localMode) return LocalEngine.upload(path, file);
  const res = await fetch(apiUrl(path), {
    method: 'POST',
    headers: { 'Content-Type': 'application/octet-stream' },
    body: file,
  });
  const data = await res.json().catch(() => ({}));
  if (!res.ok) throw new Error(data.error || `上传失败（${res.status}）`);
  return data;
}

async function saveBlobFile(blob, filename) {
  if (isNativeApp() && window.Capacitor.Plugins.Filesystem) {
    const base64 = await new Promise((resolve, reject) => {
      const reader = new FileReader();
      reader.onload = () => resolve(String(reader.result).split(',')[1]);
      reader.onerror = reject;
      reader.readAsDataURL(blob);
    });
    const fs = window.Capacitor.Plugins.Filesystem;
    const targets = [
      { path: `Download/MiniMindPro/${filename}`, directory: 'EXTERNAL_STORAGE' },
      { path: `MiniMindPro/${filename}`, directory: 'DOCUMENTS' },
      { path: filename, directory: 'CACHE' },
    ];
    for (const target of targets) {
      try {
        const result = await fs.writeFile({ ...target, data: base64, recursive: true });
        toast(`已保存：${result.uri || target.path}`);
        return;
      } catch { /* 换下一个可写目录 */ }
    }
    throw new Error('系统限制了文件写入');
  }
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 4000);
}

async function downloadFile(path, filename) {
  if (localMode) {
    try {
      toast('正在导出…');
      await saveBlobFile(await LocalEngine.blob(path), filename);
    } catch (err) {
      toast(err.message, 'err');
    }
    return;
  }
  const url = apiUrl(path);
  if (isNativeApp() && window.Capacitor.Plugins.Filesystem) {
    try {
      toast('正在保存到下载目录…');
      const res = await fetch(url);
      if (!res.ok) throw new Error('下载失败');
      await saveBlobFile(await res.blob(), filename);
      return;
    } catch (err) {
      toast(`保存失败：${err.message}`, 'err');
    }
  }
  const a = document.createElement('a');
  a.href = url;
  a.download = filename;
  document.body.appendChild(a);
  a.click();
  a.remove();
}

/* ============================================================ 全局状态 */
const S = {
  boot: null,
  env: null,
  view: 'dashboard',
  task: 'pretrain',
  params: {},
  convFile: null,
  convMode: 'pretrain',
  convOptions: { chunk_chars: 1000, overlap: 0, min_chars: 50, pair_sep: '\n---\n', qa_sep: '|||', dedupe: true, shuffle: false, name: '' },
  logSeq: 0,
  metrics: [],
  trainStatus: 'idle',
  chat: { messages: [], generating: false, eventSeq: 0, loaded: false, model: '' },
  envLoaded: false,
  net: null,
  netTopic: 'code',
  netKeyword: '',
  netCount: 3,
  netTask: 'pretrain',
  trainMode: 'file',
  update: { checking: false, result: null, error: '' },
};

const NAV = [
  { id: 'dashboard', label: '总览', sub: '从这里开始你的第一次训练', icon: 'dashboard' },
  { id: 'data', label: '数据', sub: '导入 JSON / TXT，一键转成 MiniMind 训练集', icon: 'data' },
  { id: 'train', label: '训练', sub: '所有参数点选完成，实时查看 loss 曲线', icon: 'train' },
  { id: 'models', label: '模型', sub: '训练产物与中途保存的权重都在这里', icon: 'models' },
  { id: 'chat', label: '对话', sub: '训练完直接和模型聊两句', icon: 'chat' },
  { id: 'settings', label: '设置', sub: '内核、依赖、存储与手机连接', icon: 'settings' },
];

/* ============================================================ 主题 & 导航 */
function applyTheme(theme) {
  document.documentElement.dataset.theme = theme;
  const ico = $('#theme-ico');
  if (ico) ico.innerHTML = theme === 'dark' ? ICONS.moon : ICONS.sun;
  renderThemeLabel();
  localStorage.setItem('minimind-pro-theme', theme);
}

function renderThemeLabel() {
  const el = $('#theme-label');
  if (!el) return;
  el.textContent = translateText(document.documentElement.dataset.theme === 'dark' ? '深色' : '浅色');
}

function renderNav() {
  const make = (item) => `
    <button class="nav-item ${S.view === item.id ? 'active' : ''}" data-act="nav" data-view="${item.id}">
      ${ICONS[item.icon]}<span>${item.label}</span>
    </button>`;
  $('#nav').innerHTML = NAV.map(make).join('');
  $('#mobile-nav').innerHTML = NAV.map((item) => `
    <button class="${S.view === item.id ? 'active' : ''}" data-act="nav" data-view="${item.id}">
      ${ICONS[item.icon]}<span>${item.label}</span>
    </button>`).join('');
}

function navigate(view) {
  if (!NAV.some((item) => item.id === view)) view = 'dashboard';
  S.view = view;
  const meta = NAV.find((item) => item.id === view);
  $('#page-title').textContent = meta.label;
  $('#page-sub').textContent = meta.sub;
  renderNav();
  renderView();
  localize();
  if (location.hash !== `#/${view}`) history.replaceState(null, '', `#/${view}`);
  $('.view').scrollTop = 0;
}

/* ============================================================ 视图分发 */
function renderView() {
  stopTimers();
  const host = $('#view');
  host.innerHTML = `<div class="view-inner">${views[S.view] ? views[S.view]() : ''}</div>`;
  if (binders[S.view]) binders[S.view]();
  updateGlobalChips();
  localize(host);
}

const views = {};
const binders = {};

/* ============================================================ 总览 */
views.dashboard = () => {
  const boot = S.boot;
  const env = S.env;
  const datasets = boot.datasets || [];
  const artifacts = boot.artifacts || [];
  const totalRecords = datasets.reduce((sum, item) => sum + (item.records || 0), 0);
  const artifactSize = artifacts.reduce((sum, item) => sum + (item.size || 0), 0);
  const train = boot.train || {};
  const device = localMode
    ? `手机本机 CPU${env && env.cpu_count ? ` · ${env.cpu_count} 核` : ''}`
    : (env && env.cuda ? `GPU · ${env.cuda_name}` : (env && env.mps ? 'Apple MPS' : 'CPU'));
  const kernelOk = boot.minimind && boot.minimind.valid;
  const torchOk = env && env.torch;
  const tfOk = env && env.transformers;
  const pyOk = env && env.ok && env.executable;

  const checkItem = (ok, title, desc, action) => `
    <div class="check-item">
      <span class="check-ico ${ok ? 'ok' : 'bad'}">${ok ? ICONS.check : ICONS.x}</span>
      <div class="check-text"><strong>${title}</strong><small>${desc}</small></div>
      ${ok ? '' : action}
    </div>`;

  const checklist = localMode
    ? localChecklist(env, datasets)
    : checkItem(pyOk, 'Python 运行环境', pyOk ? `已找到 Python ${env.python}` : '未找到 Python，请到设置里指定', `<button class="btn btn-ghost btn-sm" data-act="nav" data-view="settings">去设置</button>`)
      + checkItem(torchOk, 'PyTorch 训练框架', torchOk ? `torch ${env.torch}${env.cuda ? ' · CUDA 可用' : ''}` : '未安装，可在设置里一键安装', `<button class="btn btn-ghost btn-sm" data-act="nav" data-view="settings">去安装</button>`)
      + checkItem(!!tfOk, 'transformers / datasets', tfOk ? `transformers ${env.transformers}` : '未安装，可在设置里一键安装', `<button class="btn btn-ghost btn-sm" data-act="nav" data-view="settings">去安装</button>`)
      + checkItem(!!kernelOk, 'MiniMind 训练内核', kernelOk ? esc(boot.minimind.root) : '未找到内核目录，可一键获取', `<button class="btn btn-ghost btn-sm" data-act="clone-kernel">获取内核</button>`);

  return `
    <section class="hero">
      <h2>把命令变成按钮，<em>点几下就开训</em></h2>
      <p>MiniMind Pro 把数据准备、参数配置、训练监控、产物管理全部做成了图形界面。电脑和手机共用同一套界面，训练中途保存的权重会自动收进「模型」页。</p>
      <div class="hero-actions">
        <button class="btn" data-act="nav" data-view="train">${ICONS.play}<span>开始训练</span></button>
        <button class="btn btn-ghost" data-act="nav" data-view="data">${ICONS.upload}<span>导入数据</span></button>
        ${kernelOk ? '' : `<button class="btn btn-soft" data-act="clone-kernel">${ICONS.download}<span>一键获取 MiniMind 内核</span></button>`}
      </div>
      <div class="steps">
        <div class="step" data-act="nav" data-view="data"><div class="step-no">STEP 01</div><strong>准备数据</strong><small>拖入 TXT 或 JSONL，自动转成训练格式</small></div>
        <div class="step" data-act="nav" data-view="train"><div class="step-no">STEP 02</div><strong>选择任务与参数</strong><small>预训练 / SFT / LoRA / DPO 点选即可</small></div>
        <div class="step" data-act="nav" data-view="models"><div class="step-no">STEP 03</div><strong>拿走去用</strong><small>权重自动归档，可下载、可对话测试</small></div>
      </div>
    </section>

    <div class="grid grid-4 mt-16">
      <div class="stat glow">
        <div class="stat-label">${ICONS.data} 数据集</div>
        <div class="stat-value">${datasets.length}<small>个</small></div>
        <div class="stat-foot">共 ${fmt.num(totalRecords)} 条样本</div>
      </div>
      <div class="stat">
        <div class="stat-label">${ICONS.models} 模型产物</div>
        <div class="stat-value">${artifacts.length}<small>个</small></div>
        <div class="stat-foot">占用 ${fmt.size(artifactSize)}</div>
      </div>
      <div class="stat">
        <div class="stat-label">${ICONS.train} 训练状态</div>
        <div class="stat-value" style="font-size:20px">${trainLabel(train.status)}</div>
        <div class="stat-foot">${train.status === 'running' ? `进度 ${(train.progress || {}).percent || 0}%` : '随时可以开始'}</div>
      </div>
      <div class="stat">
        <div class="stat-label">${ICONS.bolt} 运行设备</div>
        <div class="stat-value" style="font-size:18px">${esc(device)}</div>
        <div class="stat-foot">${localMode ? (env ? '本机训练后端就绪' : '正在初始化…') : (env && env.python ? `Python ${env.python}` : '检测中…')}</div>
      </div>
    </div>

    <div class="grid grid-2 mt-16">
      <div class="card">
        <div class="sec-head">
          <div><h2>环境检查</h2><p>这四项都变成绿色，就可以顺利开训</p></div>
          <button class="btn btn-ghost btn-sm" data-act="refresh-env">${ICONS.refresh}<span>重新检测</span></button>
        </div>
        <div class="checklist">
          ${checklist}
        </div>
      </div>
      <div class="card">
        <div class="sec-head">
          <div><h2>最近训练曲线</h2><p>${train.started ? `开始于 ${fmt.date(train.started)}` : '开始训练后这里会实时绘制 loss'}</p></div>
          <button class="btn btn-ghost btn-sm" data-act="nav" data-view="train">${ICONS.chart}<span>训练面板</span></button>
        </div>
        <div class="chart-shell" style="height:206px">
          <canvas id="dash-chart"></canvas>
          ${(train.metrics || []).length ? '' : '<div class="chart-empty">还没有训练记录，先去「训练」页启动一次任务</div>'}
        </div>
      </div>
    </div>

    <div class="card mt-16">
      <div class="sec-head">
        <div><h2>最近产物</h2><p>训练完成或中途保存的权重文件</p></div>
        <button class="btn btn-ghost btn-sm" data-act="nav" data-view="models">查看全部</button>
      </div>
      ${artifacts.length ? `<div class="stack" style="gap:8px">${artifacts.slice(0, 3).map((item) => `
        <div class="model-item">
          <span class="model-ico">${ICONS.models}</span>
          <div class="model-main">
            <div class="model-name">${esc(item.name)}</div>
            <div class="model-meta">${esc(tx(item.tag_label))} · ${fmt.size(item.size)} · ${fmt.date(item.mtime)}</div>
          </div>
          <button class="btn btn-ghost btn-sm" data-act="download-artifact" data-rel="${esc(item.rel)}" data-name="${esc(item.name)}">${ICONS.download}<span>下载</span></button>
        </div>`).join('')}</div>` : `<div class="empty"><div class="empty-ico">${ICONS.models}</div><strong>还没有模型产物</strong><span>完成一次训练后，权重会自动出现在这里</span></div>`}
    </div>`;
};

binders.dashboard = () => {
  const canvas = $('#dash-chart');
  if (canvas) drawChart(canvas, (S.boot.train.metrics || []).map((m) => ({ x: m.step, y: m.loss })));
  if (!S.envLoaded) refreshEnv();
};

function localChecklist(env, datasets) {
  const item = (ok, title, desc, action = '') => `
    <div class="check-item">
      <span class="check-ico ${ok ? 'ok' : 'bad'}">${ok ? ICONS.check : ICONS.x}</span>
      <div class="check-text"><strong>${title}</strong><small>${desc}</small></div>
      ${ok ? '' : action}
    </div>`;
  const storage = (env && env.storage) || {};
  const used = (storage.models || 0) + (storage.datasets || 0);
  const quota = storage.quota || 0;
  return item(true, bilingual('手机本机引擎', 'Built-in phone engine'),
    bilingual('已内置在应用里，无需 Termux 或电脑', 'Built into the app — no Termux or PC'),
    '')
    + item(true, bilingual('本机训练后端', 'On-device training backend'),
      env ? bilingual(`JS 训练内核 · ${env.cpu_count} 核`, `JS training core · ${env.cpu_count} cores`) : '…')
    + item(true, bilingual('本机存储', 'Phone storage'),
      quota
        ? bilingual(`模型与数据占用 ${fmt.size(used)} / 可用 ${fmt.size(quota)}`, `${fmt.size(used)} used of ${fmt.size(quota)}`)
        : bilingual(`模型与数据占用 ${fmt.size(used)}`, `${fmt.size(used)} used`))
    + item(datasets.length > 0, bilingual('训练数据', 'Training data'),
      datasets.length ? bilingual(`已导入 ${datasets.length} 个数据集`, `${datasets.length} datasets ready`) : bilingual('还没有数据集，先导入或生成示例', 'No datasets yet — import or generate a sample'),
      `<button class="btn btn-ghost btn-sm" data-act="nav" data-view="data">导入数据</button>`);
}

function trainLabel(status) {
  return translateText(({ running: '训练中', success: '已完成', failed: '已失败', stopped: '已停止', stopping: '正在停止', idle: '待命中' })[status] || '待命中');
}

/* ============================================================ 数据 */
views.data = () => {
  const datasets = S.boot.datasets || [];
  const online = S.boot.online || { github: [], modelscope: [] };
  const modes = S.boot.convert_modes || [];
  const conv = S.convFile;
  return `
    <div class="card">
      <div class="sec-head">
        <div><h2>${bilingual('在线数据集', 'Online datasets')}</h2><p>${bilingual('安装包已恢复常规体积，训练文件放在 GitHub；需要时下载到应用内部目录，下载完即可离线训练', 'The installer is back to a normal size — training files live on GitHub and are downloaded into the app on demand, then work offline')}</p></div>
        <span class="badge accent">${bilingual('按需下载', 'On demand')}</span>
      </div>
      <h4>${bilingual('GitHub 托管训练集', 'Datasets hosted on GitHub')}</h4>
      ${online.github.length ? `<div class="stack" style="gap:10px">${online.github.map((item) => onlineItem(item, 'github')).join('')}</div>`
        : `<div class="empty"><div class="empty-ico">${ICONS.data}</div><strong>${bilingual('在线数据未就绪', 'Online catalog unavailable')}</strong><span>${bilingual('请检查网络后刷新', 'Check the network and refresh')}</span></div>`}
      <h4 class="mt-16">${bilingual('魔塔社区 · 原版作者数据', 'ModelScope · official author data')}</h4>
      <p class="text-xs muted">${bilingual('来源：gongjy/minimind_dataset。只读取前 N 条，不会下载整个大文件。', 'Source: gongjy/minimind_dataset. Only the first N rows are read — the whole huge file is never downloaded.')}</p>
      ${online.modelscope.length ? `<div class="stack" style="gap:10px">${online.modelscope.map((item) => onlineItem(item, 'modelscope')).join('')}</div>`
        : `<div class="empty"><div class="empty-ico">${ICONS.data}</div><strong>${bilingual('魔塔数据未就绪', 'ModelScope catalog unavailable')}</strong></div>`}
      <p class="text-xs muted mt-12">${bilingual('导入条数超过原始条数时会重复采样；重复样本会真实写入 JSONL 训练文件，在预览里可以看到。', 'Importing more than the original count repeats records; the duplicates are really written into the JSONL file and visible in the preview.')}</p>
    </div>

    <div class="card mt-16">
      <div class="sec-head">
        <div><h2>我的数据集</h2><p>支持 MiniMind 的 JSONL，以及任意 TXT / Markdown 文本</p></div>
        <div class="sec-actions">
          <button class="btn btn-ghost btn-sm" data-act="open-target" data-target="datasets">${ICONS.folder}<span>数据集目录</span></button>
          <button class="btn btn-sm" data-act="pick-dataset-file">${ICONS.upload}<span>导入文件</span></button>
        </div>
      </div>
      <div class="row" style="margin-bottom:14px">
        <input class="input" id="import-path" placeholder="也可以直接粘贴本机文件路径，例如 D:\\data\\sft.jsonl" style="flex:1;min-width:220px" />
        <button class="btn btn-ghost" data-act="import-path">${ICONS.plus}<span>按路径导入</span></button>
      </div>
      ${datasets.length ? `<div class="stack" style="gap:10px">${datasets.map(datasetItem).join('')}</div>`
        : `<div class="empty"><div class="empty-ico">${ICONS.data}</div><strong>还没有数据集</strong><span>导入 JSONL，或在下面把 TXT 转成训练集</span></div>`}
    </div>

    <div class="card mt-16">
      <div class="sec-head">
        <div><h2>TXT 转训练集</h2><p>纯文本也能训练：选择文本 → 选切分方式 → 一键转换</p></div>
        <span class="badge accent">本地转换，不上传云端</span>
      </div>
      <div class="grid grid-2" style="gap:18px">
        <div class="stack" style="gap:12px">
          <div class="dropzone" id="txt-drop">
            ${ICONS.upload}
            <strong>${conv ? esc(conv.name) : '点击选择或拖入 TXT 文件'}</strong>
            <small>${conv ? `${fmt.size(conv.size)} · 已读取` : '支持 .txt / .md / .csv，自动识别 UTF-8 / GBK 编码'}</small>
          </div>
          ${conv ? `<div class="preview-block" style="max-height:150px">${esc((conv.sample || '').slice(0, 700))}</div>` : ''}
          <div class="field">
            <label>输出文件名</label>
            <input class="input" id="conv-name" placeholder="留空自动命名" value="${esc(S.convOptions.name || '')}" />
          </div>
          <div class="switch-row">
            <div class="switch-text"><strong>去重</strong><small>丢弃完全重复的样本</small></div>
            <label class="switch"><input type="checkbox" id="conv-dedupe" ${S.convOptions.dedupe ? 'checked' : ''}/><span></span></label>
          </div>
          <div class="switch-row">
            <div class="switch-text"><strong>打乱顺序</strong><small>随机打乱样本，训练更均匀</small></div>
            <label class="switch"><input type="checkbox" id="conv-shuffle" ${S.convOptions.shuffle ? 'checked' : ''}/><span></span></label>
          </div>
        </div>
        <div class="stack" style="gap:12px">
          <div class="field">
            <label>转换方式</label>
            <div class="mode-grid">
              ${modes.map((mode) => `
                <div class="mode-card ${S.convMode === mode.id ? 'active' : ''}" data-act="conv-mode" data-mode="${mode.id}">
                  <span class="tick">${S.convMode === mode.id ? ICONS.check : ''}</span>
                  <strong>${esc(tx(mode.label))}</strong>
                  <small>${esc(tx(mode.desc))}</small>
                </div>`).join('')}
            </div>
          </div>
          <div class="param-grid">
            ${S.convMode === 'pretrain' ? `
              <div class="field"><label>每段字符数</label><input class="input" type="number" id="conv-chunk" value="${S.convOptions.chunk_chars}" /></div>
              <div class="field"><label>段落重叠字符</label><input class="input" type="number" id="conv-overlap" value="${S.convOptions.overlap}" /></div>
              <div class="field"><label>最短保留长度</label><input class="input" type="number" id="conv-min" value="${S.convOptions.min_chars}" /></div>` : ''}
            ${S.convMode === 'sft_delim' ? `
              <div class="field"><label>样本分隔符</label><input class="input" id="conv-pair" value="${esc(S.convOptions.pair_sep)}" placeholder="\\n---\\n" /></div>
              <div class="field"><label>问题/答案分隔符</label><input class="input" id="conv-qa" value="${esc(S.convOptions.qa_sep)}" placeholder="|||" /></div>` : ''}
            ${S.convMode === 'sft_qa' ? `<div class="field full" style="grid-column:1/-1"><div class="hint-box info">${ICONS.info}<span>会自动识别 “问：/答：”、“Q:/A:”、“用户:/助手:” 等常见标记，并按顺序配对。</span></div></div>` : ''}
            ${S.convMode === 'sft_tsv' ? `<div class="field full" style="grid-column:1/-1"><div class="hint-box info">${ICONS.info}<span>每行一对，格式为 “问题 + Tab + 回答”，也支持 “问题 ||| 回答”。</span></div></div>` : ''}
          </div>
          <button class="btn btn-block" data-act="do-convert" ${conv ? '' : 'disabled'}>${ICONS.spark}<span>开始转换为训练集</span></button>
          <p class="text-xs muted mb-0">转换结果会保存为 JSONL，并自动出现在上方数据集列表中，可直接用于训练。</p>
        </div>
      </div>
    </div>`;
};

function datasetItem(item) {
  const tone = { pretrain: 'accent', sft: 'blue', dpo: 'violet' }[item.format] || '';
  return `
    <div class="dataset-item">
      <span class="dataset-ico">${ICONS.file}</span>
      <div class="dataset-main">
        <div class="dataset-name">${esc(item.name)}<span class="badge ${tone}">${esc(tx(item.format_label))}</span></div>
        <div class="dataset-meta">
          <span>${fmt.num(item.records)} 条</span>
          <span>${fmt.num(item.chars)} 字符</span>
          <span>${fmt.size(item.size)}</span>
          <span>${fmt.date(item.mtime)}</span>
        </div>
      </div>
      <div class="dataset-actions">
        <button class="btn btn-ghost btn-sm" data-act="preview-dataset" data-name="${esc(item.name)}">预览</button>
        <button class="btn btn-ghost btn-sm" data-act="use-dataset" data-name="${esc(item.name)}">${ICONS.play}<span>去训练</span></button>
        <button class="btn btn-ghost btn-sm" data-act="download-dataset" data-name="${esc(item.name)}">${ICONS.download}</button>
        <button class="btn btn-danger btn-sm" data-act="delete-dataset" data-name="${esc(item.name)}">${ICONS.trash}</button>
      </div>
    </div>`;
}

function onlineItem(item, source) {
  const tone = { pretrain: 'accent', sft: 'blue', lora: 'violet', dpo: 'warn' }[item.task] || '';
  const sizeText = item.records
    ? `${fmt.num(item.records)} ${bilingual('条', 'rows')}`
    : (item.size ? `≈ ${fmt.size(item.size)}` : '');
  return `
    <div class="dataset-item">
      <span class="dataset-ico">${ICONS.download}</span>
      <div class="dataset-main">
        <div class="dataset-name">${esc(L(item, 'label'))}<span class="badge ${tone}">${esc(String(item.task || '').toUpperCase())}</span><span class="badge">${sizeText}</span></div>
        <div class="dataset-meta">
          <span>${esc(L(item, 'description'))}</span>
        </div>
      </div>
      <div class="dataset-actions">
        <input class="input" id="online-count-${esc(item.key)}" type="number" min="100" step="100" value="10000" style="width:104px" aria-label="${bilingual('导入条数', 'Import count')}" />
        <button class="btn btn-ghost btn-sm" data-act="import-online" data-source="${esc(source)}" data-id="${esc(item.id)}" data-key="${esc(item.key)}">${ICONS.download}<span>${bilingual('下载并导入', 'Download')}</span></button>
      </div>
    </div>`;
}

binders.data = () => {
  const drop = $('#txt-drop');
  if (drop) {
    drop.addEventListener('click', pickTxtFile);
    drop.addEventListener('dragover', (event) => { event.preventDefault(); drop.classList.add('drag'); });
    drop.addEventListener('dragleave', () => drop.classList.remove('drag'));
    drop.addEventListener('drop', async (event) => {
      event.preventDefault();
      drop.classList.remove('drag');
      const file = event.dataTransfer.files && event.dataTransfer.files[0];
      if (file) await uploadTxt(file);
    });
  }
  const bindConv = (id, key, isNumber) => {
    const el = $(id);
    if (!el) return;
    el.addEventListener('change', () => {
      S.convOptions[key] = isNumber ? Number(el.value || 0) : el.value;
    });
  };
  bindConv('#conv-name', 'name', false);
  bindConv('#conv-chunk', 'chunk_chars', true);
  bindConv('#conv-overlap', 'overlap', true);
  bindConv('#conv-min', 'min_chars', true);
  bindConv('#conv-pair', 'pair_sep', false);
  bindConv('#conv-qa', 'qa_sep', false);
  ['#conv-dedupe', '#conv-shuffle'].forEach((id) => {
    const el = $(id);
    if (el) el.addEventListener('change', () => {
      S.convOptions.dedupe = $('#conv-dedupe').checked;
      S.convOptions.shuffle = $('#conv-shuffle').checked;
    });
  });
};

function pickDatasetFile() {
  const picker = $('#file-picker');
  picker.accept = '.jsonl,.json,.txt,.md';
  picker.onchange = async () => {
    const file = picker.files[0];
    picker.value = '';
    if (!file) return;
    try {
      toast('正在导入…');
      const result = await apiUpload(`/api/datasets/upload?name=${encodeURIComponent(file.name)}`, file);
      toast(`已导入 ${result.name}（${fmt.num(result.records)} 条）`);
      await refreshBoot(['datasets']);
      renderView();
    } catch (err) {
      toast(err.message, 'err');
    }
  };
  picker.click();
}

function pickTxtFile() {
  const picker = $('#file-picker');
  picker.accept = '.txt,.md,.csv,.text';
  picker.onchange = async () => {
    const file = picker.files[0];
    picker.value = '';
    if (file) await uploadTxt(file);
  };
  picker.click();
}

async function uploadTxt(file) {
  try {
    toast('正在读取文件…');
    const result = await apiUpload(`/api/upload/temp?name=${encodeURIComponent(file.name)}`, file);
    S.convFile = result;
    S.convOptions.name = file.name.replace(/\.[^.]+$/, '');
    renderView();
    toast('文件已就绪，选择转换方式后开始');
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function previewDataset(name) {
  try {
    const data = await apiGet(`/api/datasets/preview?name=${encodeURIComponent(name)}&limit=8`);
    const body = data.records.map((rec, index) => {
      if (rec.conversations) {
        return `<div class="preview-block" style="margin-bottom:10px">
          <div class="faint text-xs">#${index + 1}</div>
          ${rec.conversations.map((msg) => `<div><span class="msg-role">${esc(msg.role)}</span>${esc(msg.content)}</div>`).join('')}
        </div>`;
      }
      return `<div class="preview-block" style="margin-bottom:10px"><div class="faint text-xs">#${index + 1}</div>${esc(rec.text || JSON.stringify(rec))}</div>`;
    }).join('');
    modal({ title: `预览 · ${name}`, body: body || '<p class="muted">没有可预览的内容</p>', width: '760px' });
  } catch (err) {
    toast(err.message, 'err');
  }
}

/* ============================================================ 训练 */
function taskTemplate() {
  return (S.boot.templates || []).find((item) => item.id === S.task) || (S.boot.templates || [])[0];
}

function defaultParams(template) {
  const saved = (S.boot.settings.task_params || {})[S.task] || {};
  const params = {};
  (template.params || []).forEach((p) => { params[p.key] = p.default; });
  Object.assign(params, saved);
  return params;
}

function ensureParams() {
  const template = taskTemplate();
  if (!template) return {};
  if (!S.params[S.task]) S.params[S.task] = defaultParams(template);
  return S.params[S.task];
}

function networkTrainingCard(netTopics) {
  const task = S.netTask === 'sft' ? 'sft' : 'pretrain';
  const counts = [1, 3, 5, 10, 20];
  const online = S.boot.online || {};
  const sources = online.network_sources || [
    { id: 'github', label: 'GitHub' }, { id: 'gitcode', label: 'GitCode' },
    { id: 'gitee', label: 'Gitee' }, { id: 'wikipedia', label: '维基百科' },
    { id: 'juejin', label: '掘金' }, { id: 'cnblogs', label: '博客园' },
  ];
  return `
    <div class="row mt-12">
      <div class="seg" role="group" aria-label="${bilingual('训练类型', 'Training type')}">
        <button class="seg-item ${task === 'pretrain' ? 'active' : ''}" data-act="net-task" data-task="pretrain">${bilingual('预训练', 'Pre-train')}</button>
        <button class="seg-item ${task === 'sft' ? 'active' : ''}" data-act="net-task" data-task="sft">${bilingual('微调', 'Fine-tune')}</button>
      </div>
      <select class="select" id="net-topic" style="width:160px" aria-label="${bilingual('训练主题', 'Topic')}">
        ${netTopics.map((item) => `<option value="${esc(item.id)}" ${S.netTopic === item.id ? 'selected' : ''}>${esc(L(item, 'label'))}</option>`).join('')}
      </select>
      <input class="input" id="net-keyword" placeholder="${bilingual('自定义关键词（可选，例如 Rust 异步）', 'Custom keywords (optional)')}" style="flex:1;min-width:170px" value="${esc(S.netKeyword)}" />
    </div>
    <div class="row mt-12">
      <label class="row text-sm" style="gap:6px">${bilingual('浏览数量', 'Sources')}
        <select class="select" id="net-count" style="width:118px" aria-label="${bilingual('浏览数量', 'Sources')}">
          ${counts.map((count) => `<option value="${count}" ${S.netCount === count ? 'selected' : ''}>${count} ${bilingual('个来源', 'pages')}</option>`).join('')}
        </select>
      </label>
      ${sources.map((src) => `<label class="row text-sm" style="gap:6px"><input type="checkbox" id="net-src-${esc(src.id)}" checked /> ${esc(src.label)}</label>`).join('')}
      <button class="btn" data-act="net-fetch">${ICONS.spark}<span>${bilingual('抓取并生成训练集', 'Fetch and build dataset')}</span></button>
    </div>
    <p class="text-xs muted mt-8 mb-0">${bilingual(
      `每个仓库会读取全部匹配的文本文件，浏览完为止（超过 200KB 的单个文件会跳过）。所选「${task === 'sft' ? '微调' : '预训练'}」数据生成后会自动选中，可直接开始训练。`,
      `Every matching text file in each repository is read until finished (files larger than 200 KB are skipped). The generated ${task === 'sft' ? 'fine-tuning' : 'pre-training'} dataset is selected automatically and ready to train.`,
    )}</p>
    ${S.net ? `<div class="hint-box ${S.net.error ? 'error' : 'info'} mt-12">${ICONS.info}<span>${S.net.lines.map((line) => esc(line)).join('<br>')}</span></div>` : ''}`;
}

views.train = () => {
  const templates = S.boot.templates || [];
  const online = S.boot.online || {};
  const netTopics = online.network_topics || [];
  const template = taskTemplate();
  const params = ensureParams();
  const groupNames = { basic: '基础参数', model: '模型结构', advanced: '进阶设置' };
  const groups = { basic: [], model: [], advanced: [] };
  (template.params || []).forEach((p) => (groups[p.group] || groups.basic).push(p));
  const train = S.boot.train || {};
  const running = train.status === 'running' || train.status === 'stopping';
  const networkMode = S.trainMode === 'network';

  return `
    <div class="card">
      <div class="sec-head">
        <div><h2>${bilingual('训练方式', 'Training mode')}</h2><p>${bilingual('用本地数据集训练，或按数量浏览公开仓库自动生成训练数据', 'Train on local datasets, or browse a chosen number of public repositories')}</p></div>
        <div class="seg" role="group" aria-label="${bilingual('训练方式', 'Training mode')}">
          <button class="seg-item ${networkMode ? '' : 'active'}" data-act="train-mode" data-mode="file">${bilingual('文件训练', 'File')}</button>
          <button class="seg-item ${networkMode ? 'active' : ''}" data-act="train-mode" data-mode="network">${bilingual('网络训练', 'Network')}</button>
        </div>
      </div>
      ${networkMode
        ? networkTrainingCard(netTopics)
        : `<p class="text-xs muted mb-0">${bilingual('使用「数据」页导入或下载的数据集，在下方选择预训练 / 微调 / LoRA / DPO 并开始训练。', 'Use a dataset imported or downloaded on the Data page, then pick Pre-train / SFT / LoRA / DPO below to start.')}</p>`}
    </div>

    ${networkMode ? '' : `<div class="task-grid mt-16">
      ${templates.map((item) => `
        <div class="task-card ${S.task === item.id ? 'active' : ''}" data-act="select-task" data-task="${item.id}">
          <div class="task-ico">${ICONS[item.id === 'pretrain' ? 'data' : item.id === 'sft' ? 'train' : item.id === 'lora' ? 'bolt' : 'spark']}</div>
          <strong>${esc(tx(item.label))}</strong>
          <small>${esc(tx(item.tagline))}</small>
        </div>`).join('')}
    </div>`}

    <div class="train-layout mt-16">
      <div>
        <div class="card">
          <div class="sec-head">
            <div><h2>${esc(tx(template.label))}${lang.current === 'en' ? ' parameters' : '参数'}</h2><p>只需关注带说明的几项，其余保持默认即可</p></div>
            ${template.id !== 'lora' ? `<button class="btn btn-ghost btn-sm" data-act="apply-preset">${ICONS.bolt}<span>推荐配置</span></button>` : ''}
          </div>
          ${Object.entries(groups).filter(([, list]) => list.length).map(([group, list]) => `
            <div class="param-group">
              <h4>${groupNames[group]}</h4>
              <div class="param-grid">${list.map((p) => paramField(p, params)).join('')}</div>
            </div>`).join('')}
          <div class="hint-box info mt-12">${ICONS.info}
            <span>训练产物会保存到 <b class="mono">${esc(S.boot.paths.out)}</b>，中途按保存间隔自动落盘。${localMode ? '可随时在「模型」页导出。' : S.boot.app.android ? '手机端默认使用下载目录。' : ''}</span>
          </div>
          <div class="row mt-12">
            <button class="btn" data-act="start-train" ${running ? 'disabled' : ''}>${ICONS.play}<span>${running ? '训练进行中…' : '开始训练'}</span></button>
            <button class="btn btn-danger" data-act="stop-train" ${running ? '' : 'disabled'}>${ICONS.stop}<span>停止训练</span></button>
            <button class="btn btn-ghost" data-act="toggle-cmd">${ICONS.file}<span>命令预览</span></button>
          </div>
          <div class="cmd-box mt-12 hidden" id="cmd-box">选择参数后启动训练即可看到完整命令</div>
        </div>
      </div>
      <div class="card" id="live-panel">
        ${livePanel(train)}
      </div>
    </div>`;
};

function livePanel(train) {
  const progress = train.progress || {};
  const metrics = train.metrics || S.metrics || [];
  const last = metrics[metrics.length - 1] || {};
  const running = train.status === 'running' || train.status === 'stopping';
  return `
    <div class="sec-head">
      <div><h2>实时监控</h2><p>${running ? `已训练 ${fmt.duration(train.elapsed)}` : '启动训练后这里会实时刷新'}</p></div>
      <span class="badge ${running ? 'accent' : train.status === 'failed' ? 'danger' : 'blue'}" id="train-badge">${trainLabel(train.status)}</span>
    </div>
    <div>
      <div class="progress-shell"><div class="progress-bar" id="train-progress" style="width:${progress.percent || 0}%"></div></div>
      <div class="progress-meta">
        <span id="train-progress-text">Epoch ${progress.epoch || 0}/${progress.epochs || 0} · Step ${progress.step || 0}/${progress.iters || 0}</span>
        <span id="train-percent">${(progress.percent || 0).toFixed(0)}%</span>
      </div>
    </div>
    <div class="metric-row mt-12">
      <div class="metric"><span>LOSS</span><strong id="m-loss">${last.loss != null ? last.loss.toFixed(4) : '—'}</strong></div>
      <div class="metric"><span>学习率</span><strong id="m-lr">${last.lr != null ? fmt.lr(last.lr) : '—'}</strong></div>
      <div class="metric"><span>已用时</span><strong id="m-time">${fmt.duration(train.elapsed || 0)}</strong></div>
      <div class="metric"><span>累计步数</span><strong id="m-step">${last.step || 0}</strong></div>
    </div>
    <div class="chart-shell mt-12">
      <canvas id="train-chart"></canvas>
      ${metrics.length ? '' : '<div class="chart-empty">等待第一条 loss 日志…</div>'}
    </div>
    ${train.hint ? `<div class="hint-box error mt-12" id="train-hint">${ICONS.alert}<span>${esc(tx(train.hint))}</span></div>` : '<div id="train-hint"></div>'}
    <div class="row mt-12" style="justify-content:space-between">
      <strong class="text-sm">训练日志</strong>
      <div class="row" style="gap:6px">
        <button class="btn btn-ghost btn-sm" data-act="toggle-autoscroll"><span id="autoscroll-label">自动滚动：开</span></button>
        <button class="btn btn-ghost btn-sm" data-act="open-target" data-target="logs">${ICONS.folder}<span>日志目录</span></button>
      </div>
    </div>
    <div class="console mt-8" id="train-console"></div>`;
}

function paramField(p, params) {
  const value = params[p.key] != null ? params[p.key] : p.default;
  const labelText = tx(p.label);
  const helpText = tx(p.help || '');
  const label = `<label title="${esc(helpText)}"><span>${esc(labelText)}</span>${p.help ? `<span class="faint text-xs">?</span>` : ''}</label>`;
  const hint = p.help ? `<span class="hint">${esc(helpText)}</span>` : '';
  const full = p.type === 'dataset' || p.key === 'from_weight' ? ' full' : '';
  if (p.type === 'bool') {
    return `<div class="field${full}"><div class="switch-row" style="padding:6px 0;border:0">
      <div class="switch-text"><strong>${esc(labelText)}</strong>${p.help ? `<small>${esc(helpText)}</small>` : ''}</div>
      <label class="switch"><input type="checkbox" data-param="${p.key}" data-type="bool" ${value ? 'checked' : ''}/><span></span></label>
    </div></div>`;
  }
  if (p.type === 'choice') {
    return `<div class="field${full}">${label}
      <select class="select" data-param="${p.key}" data-type="choice">
        ${(p.options || []).map((opt) => `<option value="${esc(opt.value)}" ${String(opt.value) === String(value) ? 'selected' : ''}>${esc(tx(opt.label))}</option>`).join('')}
      </select>${hint}</div>`;
  }
  if (p.type === 'dataset') {
    const sets = (S.boot.datasets || []).filter((item) => matchFormat(item, S.task));
    const current = String(value || '');
    const inList = sets.some((item) => item.name === current);
    return `<div class="field${full}">${label}
      <div class="input-row">
        <select class="select" id="param-dataset-select">
          <option value="">选择数据集…</option>
          ${sets.map((item) => `<option value="${esc(item.name)}" ${item.name === current ? 'selected' : ''}>${esc(item.name)} · ${fmt.num(item.records)} 条</option>`).join('')}
          ${!inList && current ? `<option value="${esc(current)}" selected>${esc(current.split(/[\\/]/).pop())}</option>` : ''}
        </select>
      </div>
      <input class="input mt-8" id="param-dataset-path" data-param="data_path" data-type="text" placeholder="或直接填写 JSONL 绝对路径" value="${esc(current)}" />
      ${hint}</div>`;
  }
  if (p.type === 'text') {
    const prefixes = (S.boot.artifacts || []).map((item) => item.name.replace(/_?\d{2,4}(_moe)?\.\w+$/, '')).filter((v, i, arr) => arr.indexOf(v) === i);
    return `<div class="field${full}">${label}
      <input class="input" list="weight-list" data-param="${p.key}" data-type="text" value="${esc(value)}" />
      <datalist id="weight-list">${prefixes.map((name) => `<option value="${esc(name)}"></option>`).join('')}</datalist>${hint}</div>`;
  }
  const step = p.step || (p.type === 'float' ? 'any' : 1);
  const min = p.min != null ? `min="${p.min}"` : '';
  const max = p.max != null ? `max="${p.max}"` : '';
  return `<div class="field${full}">${label}
    <input class="input" type="number" step="${step}" ${min} ${max} data-param="${p.key}" data-type="${p.type}" value="${esc(value)}" />${hint}</div>`;
}

function matchFormat(dataset, task) {
  if (task === 'pretrain') return dataset.format === 'pretrain';
  if (task === 'dpo') return dataset.format === 'dpo';
  return dataset.format === 'sft' || dataset.format === 'qa';
}

binders.train = () => {
  const template = taskTemplate();
  const params = ensureParams();
  $$('[data-param]').forEach((el) => {
    el.addEventListener('change', () => {
      const key = el.dataset.param;
      const type = el.dataset.type;
      if (type === 'bool') params[key] = el.checked;
      else if (type === 'number' || type === 'int' || type === 'float') params[key] = el.value === '' ? null : Number(el.value);
      else params[key] = el.value;
      if (key === 'hidden_size' || key === 'num_hidden_layers') { /* 模型规模变化无需重绘 */ }
    });
    if (el.tagName === 'INPUT' && el.type === 'number') {
      el.addEventListener('input', () => {
        const key = el.dataset.param;
        params[key] = el.value === '' ? null : Number(el.value);
      });
    }
  });
  const select = $('#param-dataset-select');
  if (select) {
    select.addEventListener('change', () => {
      params.data_path = select.value;
      const pathInput = $('#param-dataset-path');
      if (pathInput) pathInput.value = select.value;
    });
  }
  const consoleEl = $('#train-console');
  if (consoleEl) {
    const train = S.boot.train || {};
    S.logSeq = train.last_seq || 0;
    (train.logs || []).forEach((line) => appendLog(consoleEl, line.text));
    consoleEl.scrollTop = consoleEl.scrollHeight;
  }
  const canvas = $('#train-chart');
  if (canvas) drawChart(canvas, (S.boot.train.metrics || []).map((m) => ({ x: m.step, y: m.loss })));
  startTrainPolling();
};

async function startTrain() {
  const params = { ...ensureParams() };
  const datasetEl = $('#param-dataset-path');
  if (datasetEl && datasetEl.value) params.data_path = datasetEl.value;
  if (!params.data_path) {
    toast('请先选择训练数据', 'err');
    navigate('data');
    return;
  }
  try {
    toast('正在启动训练…');
    const result = await apiPost('/api/train/start', { task: S.task, params });
    if (result.cmd) {
      const cmdBox = $('#cmd-box');
      if (cmdBox) { cmdBox.classList.remove('hidden'); cmdBox.textContent = result.cmd.join(' '); }
    }
    toast('训练已启动');
    S.logSeq = 0;
    S.trainStatus = 'running';
    S.boot.train = { ...(S.boot.train || {}), status: 'running', metrics: [], logs: [] };
    renderView();
  } catch (err) {
    toast(err.message, 'err');
  }
}

async function stopTrain() {
  try {
    await apiPost('/api/train/stop', {});
    toast('已发送停止指令，正在保存…');
  } catch (err) {
    toast(err.message, 'err');
  }
}

let trainTimer = null;
function startTrainPolling() {
  stopTimers();
  trainTimer = setInterval(async () => {
    if (S.view !== 'train') return;
    try {
      const data = await apiGet(`/api/train/status?since=${S.logSeq}`);
      applyTrainSnapshot(data.train, data.artifacts);
    } catch { /* 训练接口暂时异常时忽略 */ }
  }, 1000);
}

function applyTrainSnapshot(train, artifacts) {
  const prevStatus = S.trainStatus;
  S.trainStatus = train.status;
  S.boot.train = train;
  if (artifacts) S.boot.artifacts = artifacts;

  const progress = train.progress || {};
  const bar = $('#train-progress');
  if (bar) bar.style.width = `${progress.percent || 0}%`;
  const ptext = $('#train-progress-text');
  if (ptext) ptext.textContent = `Epoch ${progress.epoch || 0}/${progress.epochs || 0} · Step ${progress.step || 0}/${progress.iters || 0}`;
  const percent = $('#train-percent');
  if (percent) percent.textContent = `${(progress.percent || 0).toFixed(0)}%`;
  const metrics = train.metrics || [];
  S.metrics = metrics;
  const last = metrics[metrics.length - 1] || {};
  const lossEl = $('#m-loss');
  if (lossEl) lossEl.textContent = last.loss != null ? last.loss.toFixed(4) : '—';
  const lrEl = $('#m-lr');
  if (lrEl) lrEl.textContent = last.lr != null ? fmt.lr(last.lr) : '—';
  const timeEl = $('#m-time');
  if (timeEl) timeEl.textContent = fmt.duration(train.elapsed || 0);
  const stepEl = $('#m-step');
  if (stepEl) stepEl.textContent = last.step || 0;

  const canvas = $('#train-chart');
  if (canvas) drawChart(canvas, metrics.map((m) => ({ x: m.step, y: m.loss })));
  const chartEmpty = canvas && canvas.parentElement.querySelector('.chart-empty');
  if (chartEmpty && metrics.length) chartEmpty.remove();

  const consoleEl = $('#train-console');
  if (consoleEl && train.logs && train.logs.length) {
    train.logs.forEach((line) => { if (line.seq > S.logSeq) appendLog(consoleEl, line.text); });
    S.logSeq = train.last_seq || S.logSeq;
    if (autoScroll) consoleEl.scrollTop = consoleEl.scrollHeight;
  }

  const badge = $('#train-badge');
  if (badge) {
    badge.textContent = trainLabel(train.status);
    badge.className = `badge ${['running', 'stopping'].includes(train.status) ? 'accent' : train.status === 'failed' ? 'danger' : 'blue'}`;
  }

  const hintBox = $('#train-hint');
  if (hintBox) {
    hintBox.innerHTML = train.hint ? `<div class="hint-box error">${ICONS.alert}<span>${esc(tx(train.hint))}</span></div>` : '';
  }
  updateGlobalChips();

  const finished = ['success', 'failed', 'stopped'].includes(train.status);
  if (finished && prevStatus !== train.status) {
    const messages = { success: '训练完成，权重已保存', failed: '训练异常结束，请查看日志', stopped: '训练已停止，已保存当前权重' };
    toast(messages[train.status] || '训练结束', train.status === 'failed' ? 'err' : 'ok', 5000);
    refreshBoot(['artifacts']);
    setTimeout(() => { if (S.view === 'train') renderView(); }, 600);
  }
}

let autoScroll = true;
function appendLog(consoleEl, text) {
  const div = document.createElement('div');
  let cls = 'log-line';
  if (/^\\$ /.test(text)) cls += ' dim';
  else if (/(error|traceback|exception|failed:)/i.test(text)) cls += ' err';
  else if (/warn/i.test(text)) cls += ' warn';
  else if (/loss:/i.test(text)) cls += ' ok';
  div.className = cls;
  div.textContent = text;
  consoleEl.appendChild(div);
  while (consoleEl.childElementCount > 500) consoleEl.firstElementChild.remove();
}

/* ============================================================ 模型 */
views.models = () => {
  const artifacts = S.boot.artifacts || [];
  const total = artifacts.reduce((sum, item) => sum + (item.size || 0), 0);
  return `
    <div class="card">
      <div class="sec-head">
        <div><h2>模型产物</h2><p>${artifacts.length} 个文件，共 ${fmt.size(total)} · 训练中途保存的权重也会出现在这里</p></div>
        <div class="sec-actions">
          <button class="btn btn-ghost btn-sm" data-act="refresh-artifacts">${ICONS.refresh}<span>刷新</span></button>
          <button class="btn btn-ghost btn-sm" data-act="open-target" data-target="out">${ICONS.folder}<span>输出目录</span></button>
        </div>
      </div>
      ${artifacts.length ? `<div class="stack" style="gap:10px">${artifacts.map((item) => `
        <div class="model-item">
          <span class="model-ico">${ICONS.models}</span>
          <div class="model-main">
            <div class="model-name">${esc(item.name)} ${item.hidden_size ? `<span class="badge blue">${item.hidden_size} 维</span>` : ''}</div>
            <div class="model-meta">${esc(tx(item.group))} · ${esc(tx(item.tag_label))} · ${fmt.size(item.size)} · ${fmt.date(item.mtime)}</div>
          </div>
          <div class="row" style="gap:6px">
            <button class="btn btn-ghost btn-sm" data-act="chat-with" data-rel="${esc(item.rel)}">${ICONS.chat}<span>对话</span></button>
            <button class="btn btn-ghost btn-sm" data-act="download-artifact" data-rel="${esc(item.rel)}" data-name="${esc(item.name)}">${ICONS.download}<span>下载</span></button>
            <button class="btn btn-danger btn-sm" data-act="delete-artifact" data-rel="${esc(item.rel)}" data-name="${esc(item.name)}">${ICONS.trash}</button>
          </div>
        </div>`).join('')}</div>`
        : `<div class="empty"><div class="empty-ico">${ICONS.models}</div><strong>还没有训练产物</strong><span>完成一次训练后，权重会自动出现在这里</span><button class="btn mt-12" data-act="nav" data-view="train">${ICONS.play}<span>去训练</span></button></div>`}
    </div>
    <div class="card mt-16">
      <div class="sec-head"><div><h2>存放位置</h2><p>可在设置中查看完整路径</p></div></div>
      <div class="about-list">
        <div class="row"><span>模型输出</span><span class="mono text-xs">${esc(S.boot.paths.out)}</span></div>
        <div class="row"><span>训练断点</span><span class="mono text-xs">${esc(S.boot.paths.checkpoints)}</span></div>
        <div class="row"><span>日志目录</span><span class="mono text-xs">${esc(S.boot.paths.logs)}</span></div>
      </div>
    </div>`;
};

binders.models = () => {};

/* ============================================================ 对话 */
views.chat = () => {
  const artifacts = S.boot.artifacts || [];
  const preferred = artifacts.find((item) => /full_sft|lora/.test(item.name)) || artifacts[0];
  if (!S.chat.model && preferred) S.chat.model = preferred.rel;
  const env = S.env || {};
  const torchOk = !!env.torch || !S.envLoaded;
  const status = S.boot.chat || {};
  return `
    <div class="chat-shell">
      <div class="card">
        <div class="sec-head"><div><h2>对话设置</h2><p>加载后即可流式测试</p></div></div>
        <div class="stack" style="gap:12px">
          <div class="field">
            <label>选择权重</label>
            <select class="select" id="chat-model">
              <option value="">选择模型产物…</option>
              ${artifacts.map((item) => `<option value="${esc(item.rel)}" ${S.chat.model === item.rel ? 'selected' : ''}>${esc(item.name)}</option>`).join('')}
            </select>
          </div>
          <div class="param-grid">
            <div class="field"><label>温度</label><input class="input" id="chat-temp" type="number" step="0.05" min="0" max="2" value="${esc((S.boot.settings.chat_params || {}).temperature || 0.85)}" /></div>
            <div class="field"><label>top_p</label><input class="input" id="chat-top-p" type="number" step="0.05" min="0" max="1" value="${esc((S.boot.settings.chat_params || {}).top_p || 0.95)}" /></div>
            <div class="field full" style="grid-column:1/-1"><label>最大生成长度</label><input class="input" id="chat-max" type="number" step="64" min="16" max="8192" value="${esc((S.boot.settings.chat_params || {}).max_new_tokens || 1024)}" /></div>
          </div>
          <button class="btn btn-block" data-act="load-chat">${ICONS.spark}<span>${status.running ? '重新加载模型' : '加载模型'}</span></button>
          <button class="btn btn-ghost btn-block" data-act="unload-chat" ${status.running ? '' : 'disabled'}>卸载模型</button>
          <div class="text-xs muted" id="chat-status">${status.ready ? `已加载 · ${esc(status.device || '')}` : status.loading ? '正在加载模型…' : '未加载'}</div>
          ${torchOk ? '' : `<div class="hint-box error">${ICONS.alert}<span>检测不到 PyTorch，请先到「设置 → 训练环境」安装依赖，否则无法加载模型。</span></div>`}
          ${artifacts.length ? '' : `<div class="hint-box info">${ICONS.info}<span>还没有可用的权重，先完成一次训练吧。</span></div>`}
          <div class="hint-box info">${ICONS.info}<span>界面语言只影响按钮、菜单等界面文字，不会改变模型回答的语言；模型回答的语言由训练数据的语言决定。</span></div>
        </div>
      </div>
      <div class="card chat-main">
        <div class="chat-stream" id="chat-stream">
          ${S.chat.messages.length ? S.chat.messages.map(chatBubble).join('') : `<div class="empty" style="border:0">${'<div class="empty-ico">' + ICONS.chat + '</div>'}<strong>和你的模型聊聊</strong><span>先在左侧加载模型，然后输入一句话试试</span></div>`}
        </div>
        <div class="chat-composer">
          <textarea id="chat-input" placeholder="输入内容，Enter 发送，Shift + Enter 换行"></textarea>
          <button class="btn" data-act="send-chat" id="chat-send">${ICONS.play}<span>发送</span></button>
        </div>
      </div>
    </div>`;
};

function chatBubble(message) {
  const isUser = message.role === 'user';
  return `<div class="bubble ${isUser ? 'user' : 'bot'} ${message.typing ? 'typing' : ''}">
    ${esc(message.content || '')}${message.meta ? `<div class="bubble-meta">${esc(message.meta)}</div>` : ''}
  </div>`;
}

binders.chat = () => {
  const input = $('#chat-input');
  if (input) {
    input.addEventListener('keydown', (event) => {
      if (event.key === 'Enter' && !event.shiftKey) {
        event.preventDefault();
        sendChat();
      }
    });
  }
  const stream = $('#chat-stream');
  if (stream) stream.scrollTop = stream.scrollHeight;
  const modelSelect = $('#chat-model');
  if (modelSelect) modelSelect.addEventListener('change', () => { S.chat.model = modelSelect.value; });
  if (S.boot.chat && S.boot.chat.running) startChatPolling();
};

async function loadChatModel() {
  if (!S.chat.model) { toast('请先选择权重文件', 'err'); return; }
  try {
    S.chat.messages = [];
    S.chat.eventSeq = 0;
    toast('正在加载模型，请稍候…');
    await apiPost('/api/chat/start', {
      weight: S.chat.model,
      temperature: Number($('#chat-temp').value || 0.85),
      top_p: Number($('#chat-top-p').value || 0.95),
      max_new_tokens: Number($('#chat-max').value || 1024),
    });
    startChatPolling();
  } catch (err) {
    toast(err.message, 'err');
  }
}

let chatTimer = null;
function startChatPolling() {
  stopTimers();
  chatTimer = setInterval(async () => {
    if (S.view !== 'chat') return;
    try {
      const data = await apiGet(`/api/chat/events?since=${S.chat.eventSeq}`);
      handleChatEvents(data);
    } catch { /* 忽略 */ }
  }, 350);
}

function handleChatEvents(data) {
  const statusEl = $('#chat-status');
  if (statusEl) {
    statusEl.textContent = tx(data.ready ? `已加载 · ${data.device || ''}` : data.loading ? '正在加载模型…' : (data.error ? `加载失败：${data.error}` : '未加载'));
  }
  (data.events || []).forEach((event) => {
    S.chat.eventSeq = Math.max(S.chat.eventSeq, event.seq);
    if (event.type === 'token') {
      const last = S.chat.messages[S.chat.messages.length - 1];
      if (last && last.role === 'assistant' && last.typing) {
        last.content += event.text;
        const bubble = $$('#chat-stream .bubble.bot').slice(-1)[0];
        if (bubble) bubble.textContent = last.content;
        const streamEl = $('#chat-stream');
        if (streamEl) streamEl.scrollTop = streamEl.scrollHeight;
      }
    } else if (event.type === 'done') {
      const last = S.chat.messages[S.chat.messages.length - 1];
      if (last && last.role === 'assistant') {
        last.typing = false;
        if (event.tps) last.meta = `${event.tokens || ''} tokens · ${event.tps} tok/s`;
      }
      S.chat.generating = false;
      refreshChatStream();
    } else if (event.type === 'ready') {
      toast('模型已加载，可以开始对话了');
      const sendBtn = $('#chat-send');
      if (sendBtn) sendBtn.disabled = false;
    } else if (event.type === 'error') {
      S.chat.generating = false;
      toast(event.text || '推理出错', 'err');
      const last = S.chat.messages[S.chat.messages.length - 1];
      if (last && last.typing) { last.typing = false; last.meta = '生成失败'; }
      refreshChatStream();
    } else if (event.type === 'closed') {
      S.chat.generating = false;
    }
  });
}

function refreshChatStream() {
  const streamEl = $('#chat-stream');
  if (!streamEl) return;
  streamEl.innerHTML = S.chat.messages.length
    ? S.chat.messages.map(chatBubble).join('')
    : `<div class="empty" style="border:0"><div class="empty-ico">${ICONS.chat}</div><strong>和你的模型聊聊</strong><span>先在左侧加载模型，然后输入一句话试试</span></div>`;
  streamEl.scrollTop = streamEl.scrollHeight;
}

async function sendChat() {
  const input = $('#chat-input');
  if (!input) return;
  const text = input.value.trim();
  if (!text) return;
  if (S.chat.generating) { toast('模型正在生成，请稍候', 'err'); return; }
  const history = S.chat.messages.filter((m) => !m.typing && m.content).slice(-10)
    .map((m) => ({ role: m.role, content: m.content }));
  S.chat.messages.push({ role: 'user', content: text });
  S.chat.messages.push({ role: 'assistant', content: '', typing: true });
  S.chat.generating = true;
  input.value = '';
  refreshChatStream();
  try {
    await apiPost('/api/chat/send', {
      prompt: text,
      history,
      temperature: Number(($('#chat-temp') || {}).value || 0.85),
      top_p: Number(($('#chat-top-p') || {}).value || 0.95),
      max_new_tokens: Number(($('#chat-max') || {}).value || 1024),
    });
    startChatPolling();
  } catch (err) {
    S.chat.generating = false;
    S.chat.messages.pop();
    refreshChatStream();
    toast(err.message, 'err');
  }
}

/* ============================================================ 设置 */
function remoteSettingsView() {
  const boot = S.boot;
  const env = S.env || {};
  const cfg = boot.settings || {};
  const pkgs = ['torch', 'transformers', 'datasets', 'numpy', 'pyarrow', 'wandb'];
  const lan = boot.lan || {};
  return `
    <div class="grid grid-2">
      <div class="card">
        <div class="sec-head"><div><h2>MiniMind 训练内核</h2><p>应用会调用这里的训练脚本来跑任务</p></div>
          <span class="badge ${boot.minimind.valid ? 'accent' : 'danger'}">${boot.minimind.valid ? '已就绪' : '未找到'}</span></div>
        <div class="field">
          <label>内核目录</label>
          <div class="input-row">
            <input class="input" id="kernel-path" placeholder="包含 trainer/ 与 model/ 的目录" value="${esc(boot.minimind.root || cfg.minimind_root || '')}" />
            <button class="btn btn-ghost btn-icon" data-act="pick-kernel" title="选择目录">${ICONS.folder}</button>
          </div>
          <span class="hint">还没有内核？点下面的按钮，应用会自动从 GitHub 获取官方 MiniMind 项目。</span>
        </div>
        <div class="row mt-12">
          <button class="btn" data-act="save-kernel">保存并检测</button>
          <button class="btn btn-ghost" data-act="clone-kernel">${ICONS.download}<span>一键获取内核</span></button>
          <button class="btn btn-ghost" data-act="open-target" data-target="${esc(boot.minimind.root || 'workspace')}">${ICONS.external}<span>打开目录</span></button>
        </div>
        <div class="hint-box info mt-12">${ICONS.info}<span>${lang.current === 'en' ? 'Kernel check: ' : '内核检测结果：'}${tx(boot.minimind.valid ? '训练脚本齐全' : '缺少训练脚本，请重新指定目录')}${boot.minimind.has_tokenizer ? tx('· 分词器已就绪') : ''}</span></div>
      </div>

      <div class="card">
        <div class="sec-head"><div><h2>Python 运行环境</h2><p>训练实际使用的解释器（建议 Python 3.10 ~ 3.12）</p></div>
          <button class="btn btn-ghost btn-sm" data-act="refresh-env">${ICONS.refresh}<span>检测</span></button></div>
        <div class="field">
          <label>Python 路径</label>
          <input class="input" id="python-path" placeholder="留空自动查找，例如 C:\\Python312\\python.exe" value="${esc(cfg.python_path || '')}" />
        </div>
        <div class="row mt-12">
          <button class="btn" data-act="save-python">保存并检测</button>
          <button class="btn btn-ghost" data-act="nav" data-view="dashboard">查看环境总览</button>
        </div>
        <div class="about-list mt-12">
          <div class="row"><span>解释器</span><span class="mono text-xs">${esc(env.executable || '未找到')}</span></div>
          <div class="row"><span>Python 版本</span><span class="mono text-xs">${esc(env.python || '—')}</span></div>
          <div class="row"><span>CPU / 内存</span><span class="mono text-xs">${env.cpu_count || '—'} 核 · ${env.ram_gb ? env.ram_gb + ' GB' : '—'}</span></div>
          <div class="row"><span>训练设备</span><span class="mono text-xs">${env.cuda ? 'CUDA · ' + esc(env.cuda_name) : env.mps ? 'Apple MPS' : 'CPU'}</span></div>
        </div>
      </div>
    </div>

    <div class="card mt-16">
      <div class="sec-head"><div><h2>训练依赖</h2><p>没装过的库可以在这里一键安装，无需敲命令</p></div>
        <span class="badge ${env.torch ? 'accent' : 'warn'}">${env.torch ? 'PyTorch 已安装' : 'PyTorch 未安装'}</span></div>
      <div class="pkg-grid">
        ${pkgs.map((name) => `<div class="pkg ${env[name] ? '' : 'missing'}">
          <span class="pkg-name"><span class="pkg-dot"></span>${name}</span>
          <span class="pkg-ver">${env[name] ? esc(String(env[name])) : '未安装'}</span>
        </div>`).join('')}
      </div>
      <div class="grid grid-3 mt-16" style="gap:12px">
        <div class="field"><label>PyTorch 版本</label>
          <select class="select" id="torch-flavor">
            <option value="default">默认源（自动选择）</option>
            <option value="cpu">CPU 版（体积小）</option>
            <option value="cu121">CUDA 12.1</option>
            <option value="cu124">CUDA 12.4</option>
            <option value="cu126">CUDA 12.6</option>
            <option value="skip">不安装 torch</option>
          </select>
        </div>
        <div class="field"><label>pip 镜像源</label>
          <select class="select" id="pip-index">
            <option value="">默认官方源</option>
            <option value="https://pypi.tuna.tsinghua.edu.cn/simple">清华镜像（国内推荐）</option>
            <option value="https://mirrors.aliyun.com/pypi/simple">阿里云镜像</option>
          </select>
        </div>
        <div class="field"><label>附加组件</label>
          <select class="select" id="pkg-set">
            <option value="minimal">最小训练依赖（推荐）</option>
            <option value="extra">最小依赖 + 常用扩展</option>
            <option value="minimal,wandb">最小依赖 + W&B 记录</option>
          </select>
        </div>
      </div>
      <div class="row mt-12">
        <button class="btn" data-act="install-env">${ICONS.download}<span>一键安装 / 更新依赖</span></button>
        <span class="text-xs muted">安装过程会实时显示日志，可能需要几分钟</span>
      </div>
    </div>

    <div class="grid grid-2 mt-16">
      <div class="card">
        <div class="sec-head"><div><h2>手机连接</h2><p>手机和电脑连同一个 WiFi，即可用手机训练/监控</p></div>
          <label class="switch"><input type="checkbox" id="lan-toggle" ${lan.enabled ? 'checked' : ''}/><span></span></label></div>
        ${lan.enabled ? `
          <p class="text-xs muted">在手机 App 或浏览器里输入下面的地址（已包含访问令牌，请勿公开分享）：</p>
          ${(lan.urls || []).length ? lan.urls.map((url) => `
            <div class="lan-url mt-8"><span>${esc(url)}</span>
              <button class="btn btn-ghost btn-sm" data-act="copy" data-text="${esc(url)}">${ICONS.copy}<span>复制</span></button>
            </div>`).join('') : '<div class="hint-box error mt-8">' + ICONS.alert + '<span>没有检测到局域网地址，请确认设备已联网。</span></div>'}
          <div class="hint-box info mt-12">${ICONS.phone}<span>手机 App 已内置本机引擎，打开即可训练；需要完整 PyTorch 内核时可用 Termux，或直接连接这台电脑。</span></div>`
        : `<p class="text-xs muted">开启后，同一局域网内的手机可以通过应用内地址连接这台电脑，直接启动/监控训练。所有请求都需要令牌校验。</p>`}
      </div>

      <div class="card">
        <div class="sec-head"><div><h2>存储位置</h2><p>${boot.app.android ? '手机端默认保存到下载目录' : '电脑端默认与应用同目录'}</p></div>
          <button class="btn btn-ghost btn-sm" data-act="open-target" data-target="workspace">${ICONS.folder}<span>打开</span></button></div>
        <div class="about-list">
          <div class="row"><span>工作目录</span><span class="mono text-xs">${esc(boot.paths.workspace)}</span></div>
          <div class="row"><span>数据集</span><span class="mono text-xs">${esc(boot.paths.datasets)}</span></div>
          <div class="row"><span>模型输出</span><span class="mono text-xs">${esc(boot.paths.out)}</span></div>
          <div class="row"><span>训练日志</span><span class="mono text-xs">${esc(boot.paths.logs)}</span></div>
        </div>
        <div class="row mt-16">
          <button class="btn btn-ghost" data-act="open-target" data-target="out">${ICONS.folder}<span>打开输出目录</span></button>
          <button class="btn btn-ghost" data-act="open-target" data-target="logs">${ICONS.folder}<span>打开日志目录</span></button>
        </div>
      </div>
    </div>

    ${settingsUiCard()}

    ${settingsKeepAliveCard()}

    ${settingsFormatCard(boot)}

    ${settingsAboutCard(boot)}`;
}

views.settings = () => (localMode ? localSettingsView() : remoteSettingsView());

function settingsUiCard() {
  return `
    <div class="card mt-16">
      <div class="sec-head">
        <div><h2>界面</h2><p>选择你喜欢的界面外观，之后随时可以改</p></div>
        <button class="btn btn-ghost btn-sm" data-act="replay-onboard">${ICONS.spark}<span>重新运行新手引导</span></button>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>界面风格</strong><small>炫酷：赛博朋克霓虹背景；简洁：纯白普通界面</small></div>
        <div class="setting-body">
          <div class="seg">
            <button class="seg-item ${currentStyle() === 'fancy' ? 'active' : ''}" data-act="pick-style" data-style="fancy">炫酷</button>
            <button class="seg-item ${currentStyle() === 'simple' ? 'active' : ''}" data-act="pick-style" data-style="simple">简洁</button>
          </div>
        </div>
      </div>
      <div class="setting-row">
        <div class="setting-text"><strong>界面语言</strong><small>只影响按钮、菜单等界面文字</small></div>
        <div class="setting-body">
          <div class="lang-grid">
            ${UI_LANGS.map((item) => `<button class="seg-item ${lang.current === item.code ? 'active' : ''}" data-act="pick-lang" data-lang="${item.code}">${item.label}</button>`).join('')}
          </div>
        </div>
      </div>
      <div class="hint-box info mt-12">${ICONS.info}<span>界面语言只影响按钮、菜单等界面文字，不会改变模型回答的语言；模型回答的语言由训练数据的语言决定。</span></div>
    </div>`;
}

function settingsKeepAliveCard() {
  return `
    <div class="card mt-16">
      <div class="sec-head">
        <div><h2>${bilingual('后台运行与保活', 'Background & keep-alive')}</h2><p>${bilingual('避免睡眠、省电策略或系统清理中断训练', 'Prevent sleep, power saving, or system cleanup from interrupting training')}</p></div>
        <button class="btn btn-ghost btn-sm" data-act="keepalive-guide">${ICONS.bolt}<span>${bilingual('查看保活设置', 'Open keep-alive guide')}</span></button>
      </div>
      <p class="text-sm muted mb-0">${esc(keepAliveSummary())}</p>
    </div>`;
}

function settingsFormatCard(boot) {
  return `
    <div class="card mt-16">
      <div class="sec-head">
        <div><h2>训练文件格式</h2><p>训练前先看格式：不同任务读取不同的 JSONL 文件，示例可直接生成</p></div>
        <button class="btn btn-ghost btn-sm" data-act="make-sample" data-kind="pretrain">${ICONS.plus}<span>生成预训练示例</span></button>
      </div>
      <div class="format-list">${(boot.data_formats || []).map(formatItem).join('')}</div>
      <p class="text-xs muted mt-12">提示：预训练读取 {"text": ...}，全参 SFT / LoRA 读取 {"conversations": ...}，DPO 读取 {"chosen": ..., "rejected": ...}。所有格式都可以从 TXT 自动转换得到。</p>
    </div>`;
}

function settingsAboutCard(boot) {
  return `
    <div class="card mt-16">
      <div class="sec-head"><div><h2>关于</h2><p>MiniMind Pro 让训练 MiniMind 不必再记命令</p></div>
        <button class="btn btn-ghost btn-sm" id="check-update" data-act="check-update">${ICONS.refresh}<span>检测更新</span></button></div>
      <div class="about-list">
        <div class="row"><span>版本</span><span class="mono text-xs">${esc(boot.app.version)}</span></div>
        <div class="row"><span>运行平台</span><span class="mono text-xs">${esc(boot.app.os_name)}${boot.app.android ? ' · Android' : ''}</span></div>
        <div class="row"><span>运行方式</span><span class="text-xs">${localMode ? '手机本机引擎' : '电脑引擎'}</span></div>
        <div class="row"><span>界面主题</span><span class="text-xs">${document.documentElement.dataset.theme === 'dark' ? '深色' : '浅色'}</span></div>
        <div class="row"><span>界面语言</span><span class="text-xs">${lang.current === 'en' ? 'English' : '中文'}</span></div>
        <div class="row"><span>开源地址</span><button class="repo-address text-xs" data-act="repo-secret" aria-label="github.com/lcz-ok/minimind-pro">github.com/lcz-ok/minimind-pro</button></div>
        <div class="row"><span>协议与隐私</span><span class="row" style="gap:10px">
          <button class="link-btn text-xs" data-act="open-terms">${bilingual('用户协议', 'Terms')}</button>
          <button class="link-btn text-xs" data-act="open-privacy">${bilingual('隐私政策', 'Privacy')}</button>
        </span></div>
      </div>
      <div class="update-panel mt-12">
        <span id="update-status">${esc(updateStatusText())}</span>
        <button class="btn btn-ghost btn-sm hidden" id="open-update" data-act="open-update">${ICONS.external}<span>查看新版本</span></button>
      </div>
    </div>`;
}

function compareVersions(left, right) {
  const a = String(left || '').replace(/^v/i, '').split(/[.+-]/).map((part) => Number(part) || 0);
  const b = String(right || '').replace(/^v/i, '').split(/[.+-]/).map((part) => Number(part) || 0);
  for (let i = 0; i < 3; i += 1) {
    if ((a[i] || 0) !== (b[i] || 0)) return (a[i] || 0) > (b[i] || 0) ? 1 : -1;
  }
  return 0;
}

function updateStatusText() {
  const state = S.update || {};
  if (state.checking) return bilingual('正在检测更新…', 'Checking for updates…');
  if (state.error) return bilingual(`检测失败：${state.error}`, `Update check failed: ${state.error}`);
  if (!state.result) return bilingual('每次打开应用会自动检测，也可以在这里手动检测', 'Updates are checked on launch, or manually here');
  if (state.result.update_available) {
    return bilingual(
      `发现新版本 ${state.result.latest_version}（当前 ${state.result.current_version}）`,
      `Version ${state.result.latest_version} is available (current: ${state.result.current_version})`,
    );
  }
  return bilingual(`当前已是最新版本（${state.result.current_version}）`, `You're up to date (${state.result.current_version})`);
}

function renderUpdateStatus() {
  const status = $('#update-status');
  if (status) status.textContent = updateStatusText();
  const button = $('#check-update');
  if (button) button.disabled = !!(S.update && S.update.checking);
  const download = $('#open-update');
  if (download) download.classList.toggle('hidden', !(S.update && S.update.result && S.update.result.update_available));
}

async function fetchLatestRelease() {
  if (!localMode) return apiGet('/api/app/update');
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), 12000);
  try {
    const res = await fetch('https://api.github.com/repos/lcz-ok/minimind-pro/releases/latest', {
      signal: controller.signal,
      headers: { Accept: 'application/vnd.github+json' },
      cache: 'no-store',
    });
    if (!res.ok) throw new Error(`GitHub HTTP ${res.status}`);
    const release = await res.json();
    const latest = String(release.tag_name || '').replace(/^v/i, '');
    if (!latest) throw new Error(bilingual('没有读取到版本号', 'No version number returned'));
    const current = String(S.boot.app.version || '0');
    return {
      current_version: current,
      latest_version: latest,
      update_available: compareVersions(latest, current) > 0,
      release_url: /^https:\/\/github\.com\/lcz-ok\/minimind-pro\/releases\//.test(release.html_url || '')
        ? release.html_url : 'https://github.com/lcz-ok/minimind-pro/releases/latest',
    };
  } finally {
    clearTimeout(timer);
  }
}

let updatePromise = null;
async function checkForUpdates(manual = false) {
  if (updatePromise) return updatePromise;
  S.update.checking = true;
  S.update.error = '';
  renderUpdateStatus();
  updatePromise = (async () => {
    try {
      const result = await fetchLatestRelease();
      S.update.result = result;
      if (result.update_available) {
        toast(bilingual(`发现新版本 ${result.latest_version}，可在「设置 → 关于」中查看`, `Version ${result.latest_version} is available — open Settings → About`), 'ok', 7000);
      } else if (manual) {
        toast(bilingual('当前已是最新版本', "You're already on the latest version"));
      }
    } catch (err) {
      const message = err.name === 'AbortError' ? bilingual('连接超时，请检查网络', 'Connection timed out') : err.message;
      S.update.error = message || String(err);
      if (manual) toast(bilingual(`检测更新失败：${S.update.error}`, `Update check failed: ${S.update.error}`), 'err', 6000);
    } finally {
      S.update.checking = false;
      renderUpdateStatus();
      updatePromise = null;
    }
  })();
  return updatePromise;
}

let repoClickCount = 0;
let repoLastClick = 0;
let codeRain = null;

function triggerRepoSecret() {
  const now = Date.now();
  repoClickCount = now - repoLastClick <= 1500 ? repoClickCount + 1 : 1;
  repoLastClick = now;
  if (repoClickCount < 7) return;
  repoClickCount = 0;
  repoLastClick = 0;
  openCodeRain();
}

function openCodeRain() {
  if (codeRain) return;
  const overlay = document.createElement('div');
  overlay.className = 'code-rain';
  overlay.setAttribute('role', 'dialog');
  overlay.setAttribute('aria-modal', 'true');
  overlay.setAttribute('aria-label', bilingual('黑客代码雨', 'Matrix code rain'));
  overlay.innerHTML = `
    <canvas aria-hidden="true"></canvas>
    <button class="code-rain-back" data-act="close-code-rain">${bilingual('返回', 'Back')}</button>`;
  document.body.appendChild(overlay);

  const canvas = $('canvas', overlay);
  const ctx = canvas.getContext('2d');
  const state = {
    el: overlay, canvas, ctx, frame: 0, lastFrame: 0, drops: [], width: 0, height: 0,
    fontSize: 16, history: false, appListener: null, previousFocus: document.activeElement,
    previousOverflow: document.body.style.overflow, resize: null, keydown: null,
  };
  codeRain = state;
  document.body.style.overflow = 'hidden';

  state.resize = () => {
    const dpr = window.devicePixelRatio || 1;
    state.width = window.innerWidth;
    state.height = window.innerHeight;
    canvas.width = Math.round(state.width * dpr);
    canvas.height = Math.round(state.height * dpr);
    canvas.style.width = `${state.width}px`;
    canvas.style.height = `${state.height}px`;
    ctx.setTransform(dpr, 0, 0, dpr, 0, 0);
    state.drops = Array.from({ length: Math.ceil(state.width / state.fontSize) }, () => Math.random() * -60);
    ctx.fillStyle = '#000503';
    ctx.fillRect(0, 0, state.width, state.height);
  };
  state.keydown = (event) => {
    if (event.key === 'Escape') requestCloseCodeRain();
  };
  window.addEventListener('resize', state.resize);
  document.addEventListener('keydown', state.keydown);
  state.resize();

  const glyphs = '01アイウエオカキクケコサシスセソタチツテトナニヌネノABCDEFXYZ{}[]<>/\\+=*#$';
  const draw = (now) => {
    if (codeRain !== state) return;
    state.frame = requestAnimationFrame(draw);
    if (now - state.lastFrame < 34) return;
    state.lastFrame = now;
    ctx.fillStyle = 'rgba(0, 5, 3, 0.13)';
    ctx.fillRect(0, 0, state.width, state.height);
    ctx.font = `${state.fontSize}px ${getComputedStyle(document.documentElement).getPropertyValue('--mono')}`;
    state.drops.forEach((drop, index) => {
      const x = index * state.fontSize;
      const y = drop * state.fontSize;
      ctx.fillStyle = Math.random() > 0.96 ? '#c8ffe8' : '#00e675';
      ctx.shadowColor = '#00ff88';
      ctx.shadowBlur = Math.random() > 0.96 ? 8 : 0;
      ctx.fillText(glyphs[Math.floor(Math.random() * glyphs.length)], x, y);
      if (y > state.height && Math.random() > 0.975) state.drops[index] = 0;
      else state.drops[index] += 1;
    });
    ctx.shadowBlur = 0;
  };
  state.frame = requestAnimationFrame(draw);

  try {
    history.pushState({ ...(history.state || {}), codeRain: true }, '', '#/matrix');
    state.history = true;
  } catch { /* 部分内嵌窗口不支持修改历史记录 */ }
  const appPlugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
  if (isNativeApp() && appPlugin && appPlugin.addListener) {
    appPlugin.addListener('backButton', requestCloseCodeRain).then((listener) => {
      if (codeRain === state) state.appListener = listener;
      else listener.remove();
    }).catch(() => {});
  }
  const back = $('[data-act="close-code-rain"]', overlay);
  if (back) back.focus();
}

function requestCloseCodeRain() {
  if (!codeRain) return;
  if (codeRain.history && history.state && history.state.codeRain) history.back();
  else closeCodeRain();
}

function closeCodeRain() {
  const state = codeRain;
  if (!state) return;
  codeRain = null;
  cancelAnimationFrame(state.frame);
  window.removeEventListener('resize', state.resize);
  document.removeEventListener('keydown', state.keydown);
  if (state.appListener) state.appListener.remove();
  document.body.style.overflow = state.previousOverflow;
  state.el.remove();
  if (state.previousFocus && state.previousFocus.isConnected) state.previousFocus.focus();
}

function localRuntimeCards(env) {
  const storage = env.storage || {};
  const used = (storage.models || 0) + (storage.datasets || 0);
  return `
    <div class="grid grid-2">
      <div class="card">
        <div class="sec-head"><div><h2>运行方式</h2><p>本机引擎已内置，功能与电脑端完全一致</p></div>
          <span class="badge accent">手机本机</span></div>
        <div class="about-list">
          <div class="row"><span>当前引擎</span><span class="text-xs">MiniMind Pro 本机引擎</span></div>
          <div class="row"><span>训练后端</span><span class="text-xs">JS 训练内核（CPU）</span></div>
          <div class="row"><span>数据存放</span><span class="text-xs">手机应用内存储</span></div>
        </div>
        <div class="row mt-12">
          <button class="btn btn-ghost" data-act="connect-pc">${ICONS.link}<span>连接电脑（独显）</span></button>
          <button class="btn btn-ghost" data-act="open-termux">${ICONS.phone}<span>Termux 完整内核</span></button>
        </div>
        <div class="hint-box info mt-12">${ICONS.info}<span>本机模式无需安装任何依赖；训练、模型与数据都保存在手机本地，不会上传云端。</span></div>
      </div>
      <div class="card">
        <div class="sec-head"><div><h2>本机算力与存储</h2><p>训练直接使用手机内存，数据不离开设备</p></div>
          <button class="btn btn-ghost btn-sm" data-act="refresh-env">${ICONS.refresh}<span>刷新</span></button></div>
        <div class="about-list">
          <div class="row"><span>CPU 核心</span><span class="mono text-xs">${env.cpu_count || '—'} 核</span></div>
          <div class="row"><span>设备内存</span><span class="mono text-xs">${env.ram_gb ? `${env.ram_gb} GB` : '由系统管理'}</span></div>
          <div class="row"><span>模型与数据</span><span class="mono text-xs">${fmt.size(used)}</span></div>
          <div class="row"><span>可用空间</span><span class="mono text-xs">${storage.quota ? fmt.size(storage.quota) : '—'}</span></div>
        </div>
        <div class="hint-box info mt-12">${ICONS.bolt}<span>本机训练使用字符级神经网络：真实反向传播、真实 loss 曲线，训练步数越多效果越好。</span></div>
      </div>
    </div>`;
}

function localSettingsView() {
  const boot = S.boot;
  const env = S.env || {};
  return `
    ${localRuntimeCards(env)}

    <div class="card mt-16">
      <div class="sec-head"><div><h2>模型与数据位置</h2><p>保存在手机应用内，可随时导出</p></div></div>
      <div class="about-list">
        <div class="row"><span>工作目录</span><span class="mono text-xs">${esc(boot.paths.workspace)}</span></div>
        <div class="row"><span>数据集</span><span class="mono text-xs">${esc(boot.paths.datasets)}</span></div>
        <div class="row"><span>模型输出</span><span class="mono text-xs">${esc(boot.paths.out)}</span></div>
        <div class="row"><span>训练断点</span><span class="mono text-xs">${esc(boot.paths.checkpoints)}</span></div>
      </div>
      <div class="hint-box info mt-12">${ICONS.download}<span>在「模型」页点下载即可把权重导出为 JSON 文件，也可以导入到电脑端继续使用。</span></div>
    </div>

    ${settingsUiCard()}

    ${settingsKeepAliveCard()}

    ${settingsFormatCard(boot)}

    ${settingsAboutCard(boot)}`;
}

function formatItem(f) {
  const fields = (f.fields || []).map((fld) => `
    <span class="format-field ${fld.required ? 'req' : ''}">
      <b class="mono">${esc(fld.name)}</b>
      <em>${esc(lang.current === 'en' ? (fld.desc_en || '') : (fld.desc_zh || ''))}</em>
    </span>`).join('');
  const taskLabel = lang.current === 'en' ? 'Task: ' : '对应任务：';
  const fileLabel = lang.current === 'en' ? 'default file' : '默认文件';
  return `
    <div class="format-item">
      <div class="format-head">
        <div class="format-title">
          <span class="format-ico">${ICONS.file}</span>
          <div>
            <strong>${esc(L(f, 'name'))}</strong>
            <div class="format-task">${taskLabel}${esc(L(f, 'task'))} · ${fileLabel} <b class="mono">${esc(f.file)}</b></div>
          </div>
        </div>
        <button class="btn btn-ghost btn-sm" data-act="make-sample" data-kind="${esc(f.id)}">${ICONS.plus}<span>生成示例文件</span></button>
      </div>
      <p class="format-desc">${esc(L(f, 'desc'))}</p>
      <div class="format-fields">${fields}</div>
      <div class="preview-block format-example">${esc(f.example)}</div>
    </div>`;
}

binders.settings = () => {
  const lanToggle = $('#lan-toggle');
  if (lanToggle) {
    lanToggle.addEventListener('change', async () => {
      try {
        const res = await apiPost('/api/settings', { settings: { lan_enabled: lanToggle.checked } });
        S.boot.settings = res.settings;
        S.boot.lan = res.lan;
        toast(lanToggle.checked ? '已开启手机连接' : '已关闭手机连接');
        renderView();
      } catch (err) {
        toast(err.message, 'err');
      }
    });
  }
  renderUpdateStatus();
  if (!S.envLoaded) refreshEnv();
};

/* ============================================================ 全局操作 */
async function refreshBoot(keys) {
  try {
    const data = await apiGet('/api/bootstrap');
    if (!keys) S.boot = data;
    else keys.forEach((key) => { S.boot[key] = data[key]; });
    if (S.boot.settings && S.boot.settings.theme) applyTheme(S.boot.settings.theme);
    updateGlobalChips();
  } catch (err) {
    apiDown = true;
    updateGlobalChips();
  }
}

async function refreshEnv() {
  try {
    const data = await apiGet('/api/env');
    S.env = data.env;
    S.envLoaded = true;
    if (data.minimind) S.boot.minimind = data.minimind;
    updateGlobalChips();
    if (S.view === 'dashboard' || S.view === 'settings') {
      const scroll = $('.view').scrollTop;
      renderView();
      $('.view').scrollTop = scroll;
    }
  } catch (err) {
    S.envLoaded = true;
    updateGlobalChips();
  }
}

function updateGlobalChips() {
  const boot = S.boot;
  if (!boot) return;
  const kernelChip = $('#chip-kernel');
  const deviceChip = $('#chip-device');
  const runChip = $('#chip-run');
  const pill = $('#engine-pill');
  const pillText = $('#engine-pill-text');
  if (kernelChip) {
    kernelChip.className = `chip ${boot.minimind && boot.minimind.valid ? 'ok' : 'bad'}`;
    kernelChip.textContent = translateText(boot.minimind && boot.minimind.valid ? '内核就绪' : '内核缺失');
  }
  if (deviceChip) {
    const env = S.env || {};
    deviceChip.className = 'chip';
    deviceChip.textContent = localMode
      ? `手机 CPU${env.cpu_count ? ` · ${env.cpu_count} 核` : ''}`
      : (env.cuda ? `GPU · ${env.cuda_name || 'CUDA'}` : env.mps ? 'Apple MPS' : translateText(env.ok ? 'CPU 训练' : '检测设备中'));
  }
  const status = (S.boot.train || {}).status;
  if (runChip) {
    runChip.classList.toggle('hidden', status !== 'running' && status !== 'stopping');
  }
  if (pill && pillText) {
    const ready = boot.minimind && boot.minimind.valid;
    pill.classList.toggle('warn', !ready);
    pillText.textContent = translateText(ready ? (localMode ? '本机引擎就绪' : '引擎就绪') : '等待配置内核');
  }
}

/* ============================================================ 事件绑定 */
const ACTIONS = {
  nav: (el) => navigate(el.dataset.view),
  'refresh-env': () => refreshEnv(),
  'open-target': async (el) => {
    const target = el.dataset.target;
    try {
      const res = await apiPost('/api/open', { target });
      if (!res.opened) {
        toast(localMode ? '本机模式没有系统窗口可打开，请在「模型」页导出文件' : '无法自动打开，请手动前往该目录', 'err');
      }
    } catch (err) { toast(err.message, 'err'); }
  },
  'pick-dataset-file': () => pickDatasetFile(),
  'import-path': async () => {
    const path = $('#import-path').value.trim();
    if (!path) { toast('请先填写文件路径', 'err'); return; }
    try {
      toast('正在导入…');
      const result = await apiPost('/api/datasets/import', { path });
      toast(`已导入 ${result.name}（${fmt.num(result.records)} 条）`);
      await refreshBoot();
      renderView();
    } catch (err) { toast(err.message, 'err'); }
  },
  'conv-mode': (el) => { S.convMode = el.dataset.mode; renderView(); },
  'do-convert': async () => {
    if (!S.convFile) { toast('请先选择 TXT 文件', 'err'); return; }
    const options = { mode: S.convMode, ...S.convOptions };
    try {
      toast('正在转换…');
      const result = await apiPost('/api/datasets/convert', { source: S.convFile.path, options });
      toast(`转换完成：${result.name}（${fmt.num(result.records)} 条）`);
      S.convFile = null;
      await refreshBoot();
      renderView();
      modal({
        title: '转换完成',
        body: `<p class="text-sm">已生成 <b>${esc(result.name)}</b>，共 ${fmt.num(result.records)} 条样本、${fmt.num(result.chars)} 字符。</p>
          <div class="preview-block mt-12">${esc(JSON.stringify(result.preview || [], null, 2)).slice(0, 3000)}</div>`,
        foot: `<button class="btn" data-close>知道了</button>`,
      });
    } catch (err) { toast(err.message, 'err'); }
  },
  'preview-dataset': (el) => previewDataset(el.dataset.name),
  'download-dataset': (el) => downloadFile(`/api/datasets/raw?name=${encodeURIComponent(el.dataset.name)}`, el.dataset.name),
  'use-dataset': (el) => {
    S.task = (S.boot.datasets.find((d) => d.name === el.dataset.name) || {}).format === 'pretrain' ? 'pretrain' : 'sft';
    S.params = {};
    ensureParams().data_path = el.dataset.name;
    navigate('train');
  },
  'delete-dataset': async (el) => {
    const name = el.dataset.name;
    const m = modal({
      title: '删除数据集',
      body: `<p class="text-sm">确定要删除 <b>${esc(name)}</b> 吗？此操作不可恢复。</p>`,
      foot: `<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-danger" id="confirm-del">删除</button>`,
    });
    $('#confirm-del', m.el).addEventListener('click', async () => {
      try {
        await apiPost('/api/datasets/delete', { name });
        m.close();
        toast('已删除');
        await refreshBoot();
        renderView();
      } catch (err) { toast(err.message, 'err'); }
    });
  },
  'train-mode': (el) => {
    S.trainMode = el.dataset.mode === 'network' ? 'network' : 'file';
    if (S.trainMode === 'network' && S.task !== S.netTask) {
      S.task = S.netTask;
      S.params = {};
      ensureParams();
    }
    renderView();
  },
  'net-task': (el) => {
    S.netTask = el.dataset.task === 'sft' ? 'sft' : 'pretrain';
    S.task = S.netTask;
    S.params = {};
    ensureParams();
    renderView();
  },
  'net-fetch': async (el) => {
    const topicEl = $('#net-topic');
    const keywordEl = $('#net-keyword');
    const countEl = $('#net-count');
    const keyword = keywordEl ? keywordEl.value.trim() : '';
    const count = [1, 3, 5, 10, 20].includes(Number(countEl && countEl.value)) ? Number(countEl.value) : 3;
    const sources = Array.from(document.querySelectorAll('input[id^="net-src-"]'))
      .filter((box) => box.checked)
      .map((box) => box.id.replace('net-src-', ''));
    if (!sources.length) { toast(bilingual('至少选择一个来源', 'Pick at least one source'), 'err'); return; }
    S.netKeyword = keyword;
    S.netCount = count;
    S.netTopic = topicEl ? topicEl.value : 'code';
    const task = S.netTask === 'sft' ? 'sft' : 'pretrain';
    el.disabled = true;
    toast(bilingual(`正在浏览 ${count} 个公开仓库并抓取文本，可能需要几十秒…`, `Browsing ${count} repositories — this may take a moment…`), 'ok', 8000);
    try {
      const res = await apiPost('/api/network/fetch', {
        topic: S.netTopic, keyword, sources, count, task,
      });
      const lines = res.sources.map((item) => {
        const mark = item.status === 'ok' ? '✓' : item.status === 'empty' ? '·' : '✕';
        return `${mark} ${item.label}：${item.message}`;
      });
      lines.push(bilingual(
        `已浏览 ${fmt.num(res.repos_browsed || 0)} / ${fmt.num(res.repo_count || count)} 个仓库`,
        `Browsed ${fmt.num(res.repos_browsed || 0)} / ${fmt.num(res.repo_count || count)} repositories`,
      ));
      const taskLabel = res.task === 'sft' ? bilingual('微调', 'Fine-tune') : bilingual('预训练', 'Pre-train');
      lines.push(bilingual(`已生成 ${res.name}：${fmt.num(res.records)} 条`, `Built ${res.name}: ${fmt.num(res.records)} rows`));
      lines.push(bilingual(`已切换到「${taskLabel}」任务并选中该数据集`, `Switched to ${taskLabel} with the new dataset selected`));
      S.net = { lines, error: false };
      S.task = res.task === 'sft' ? 'sft' : 'pretrain';
      S.params = {};
      ensureParams().data_path = res.name;
      await refreshBoot(['datasets']);
      renderView();
      toast(bilingual(`网络训练数据已就绪：${fmt.num(res.records)} 条`, `Dataset ready: ${fmt.num(res.records)} rows`), 'ok', 6000);
    } catch (err) {
      S.net = { lines: [err.message], error: true };
      renderView();
      toast(err.message, 'err', 7000);
    }
  },
  'select-task': (el) => {
    S.task = el.dataset.task;
    S.params = {};
    ensureParams();
    renderView();
  },
  'apply-preset': () => {
    const params = ensureParams();
    const template = taskTemplate();
    const defaults = defaultParams(template);
    Object.keys(defaults).forEach((key) => { params[key] = defaults[key]; });
    if (S.task === 'pretrain') { params.hidden_size = 768; params.num_hidden_layers = 8; }
    renderView();
    toast('已恢复推荐配置');
  },
  'toggle-cmd': async () => {
    const box = $('#cmd-box');
    if (!box) return;
    box.classList.toggle('hidden');
    if (!box.classList.contains('hidden') && box.textContent.includes('选择参数后')) {
      const params = { ...ensureParams() };
      const datasetEl = $('#param-dataset-path');
      if (datasetEl && datasetEl.value) params.data_path = datasetEl.value;
      const prefix = localMode ? '手机本机引擎' : `python trainer/train_${S.task === 'sft' ? 'full_sft' : S.task}.py`;
      box.textContent = `${prefix} ` +
        Object.entries(params).filter(([, v]) => v !== '' && v != null)
          .map(([k, v]) => `--${k} ${v}`).join(' ');
    }
  },
  'start-train': () => startTrain(),
  'stop-train': () => stopTrain(),
  'toggle-autoscroll': () => {
    autoScroll = !autoScroll;
    const label = $('#autoscroll-label');
    if (label) label.textContent = translateText(`自动滚动：${autoScroll ? '开' : '关'}`);
  },
  'refresh-artifacts': async () => {
    try {
      const data = await apiGet('/api/artifacts');
      S.boot.artifacts = data.artifacts;
      renderView();
      toast('已刷新');
    } catch (err) { toast(err.message, 'err'); }
  },
  'download-artifact': (el) => downloadFile(`/api/artifacts/download?rel=${encodeURIComponent(el.dataset.rel)}`, el.dataset.name),
  'delete-artifact': (el) => {
    const { rel, name } = el.dataset;
    const m = modal({
      title: '删除模型文件',
      body: `<p class="text-sm">确定删除 <b>${esc(name)}</b>？训练成果将无法恢复。</p>`,
      foot: `<button class="btn btn-ghost" data-close>取消</button><button class="btn btn-danger" id="confirm-del-model">删除</button>`,
    });
    $('#confirm-del-model', m.el).addEventListener('click', async () => {
      try {
        await apiPost('/api/artifacts/delete', { rel });
        m.close();
        await refreshBoot(['artifacts']);
        renderView();
        toast('已删除');
      } catch (err) { toast(err.message, 'err'); }
    });
  },
  'chat-with': (el) => {
    S.chat.model = el.dataset.rel;
    S.chat.messages = [];
    navigate('chat');
  },
  'load-chat': () => loadChatModel(),
  'unload-chat': async () => {
    try {
      await apiPost('/api/chat/stop', {});
      S.chat.messages = [];
      toast('已卸载模型');
      renderView();
    } catch (err) { toast(err.message, 'err'); }
  },
  'send-chat': () => sendChat(),
  'check-update': () => checkForUpdates(true),
  'open-update': () => openExternalUrl((S.update.result && S.update.result.release_url) || 'https://github.com/lcz-ok/minimind-pro/releases/latest'),
  'repo-secret': () => triggerRepoSecret(),
  'close-code-rain': () => requestCloseCodeRain(),
  'save-kernel': async () => {
    try {
      const path = $('#kernel-path').value.trim();
      const res = await apiPost('/api/minimind/check', { path });
      S.boot.settings = res.settings;
      S.boot.minimind = res.minimind;
      toast(res.minimind.valid ? '内核检测通过' : '目录里没有找到训练脚本', res.minimind.valid ? 'ok' : 'err');
      renderView();
    } catch (err) { toast(err.message, 'err'); }
  },
  'save-python': async () => {
    try {
      const path = $('#python-path').value.trim();
      const res = await apiPost('/api/settings', { settings: { python_path: path } });
      S.boot.settings = res.settings;
      toast('已保存，正在检测…');
      await refreshEnv();
    } catch (err) { toast(err.message, 'err'); }
  },
  'pick-kernel': async () => {
    const picked = await pickFolderNative();
    if (picked) { $('#kernel-path').value = picked; }
    else toast('当前环境不支持文件夹选择，请手动填写路径', 'err');
  },
  'clone-kernel': () => runJob('/api/minimind/clone', {}),
  'install-env': () => {
    const sets = $('#pkg-set').value.split(',');
    runJob('/api/env/install', {
      sets,
      torch: $('#torch-flavor').value,
      pip_index: $('#pip-index').value,
    });
  },
  copy: (el) => copyText(el.dataset.text),
  'pick-style': (el) => {
    applyStyle(el.dataset.style, true);
    persistUiSettings({ ui_style: currentStyle() });
    if ($('#onboard')) renderOnboarding();
    else renderView();
  },
  'pick-lang': (el) => {
    const next = el.dataset.lang;
    if ($('#onboard')) { setLang(next, { preview: true }); return; }
    setLang(next);
    persistUiSettings({ ui_lang: lang.current });
  },
  'make-sample': async (el) => {
    try {
      const res = await apiPost('/api/datasets/sample', { kind: el.dataset.kind });
      toast(`已生成 ${res.name}（${fmt.num(res.records)} 条）`, 'ok', 4200);
      await refreshBoot(['datasets']);
      renderView();
    } catch (err) { toast(err.message, 'err'); }
  },
  'import-online': async (el) => {
    const source = el.dataset.source;
    const id = el.dataset.id;
    const input = $(`#online-count-${el.dataset.key}`);
    const count = Math.max(100, Math.min(200000, Number(input && input.value) || 10000));
    el.disabled = true;
    try {
      toast(source === 'github'
        ? bilingual('正在从 GitHub 下载并解压…', 'Downloading and unpacking from GitHub…')
        : bilingual('正在从魔塔社区读取前 N 条…', 'Reading the first N rows from ModelScope…'), 'ok', 8000);
      const res = await apiPost('/api/datasets/download-online', { source, id, count });
      toast(bilingual(
        `已导入 ${res.name}：${fmt.num(res.records)} 条${res.repeats ? `，其中重复 ${fmt.num(res.repeats)} 条` : ''}`,
        `Imported ${res.name}: ${fmt.num(res.records)} rows${res.repeats ? `, ${fmt.num(res.repeats)} duplicated` : ''}`,
      ), 'ok', 6000);
      await refreshBoot(['datasets']);
      renderView();
    } catch (err) {
      toast(err.message, 'err', 7000);
      el.disabled = false;
    }
  },
  'replay-onboard': () => {
    localStorage.removeItem(ONBOARD_KEY);
    showOnboarding();
  },
  'open-terms': () => showLegal('terms'),
  'open-privacy': () => showLegal('privacy'),
  'decline-onboard': () => {
    onboardDeclined = true;
    renderOnboarding();
  },
  'retry-consent': () => {
    onboardDeclined = false;
    renderOnboarding();
  },
  'exit-app': () => {
    const plugin = window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.App;
    if (plugin && plugin.exitApp) {
      plugin.exitApp();
      return;
    }
    toast(bilingual('请关闭当前页面或应用', 'Please close this page or app'));
  },
  'finish-onboard': async () => {
    const box = $('#consent-box');
    if (!box || !box.checked) {
      toast(bilingual('请先阅读并同意用户协议与隐私政策', 'Please accept the Terms and Privacy Policy first'), 'err');
      return;
    }
    localStorage.setItem(LEGAL_KEY, JSON.stringify({ version: LEGAL_VERSION, at: Date.now() }));
    localStorage.setItem(ONBOARD_KEY, '1');
    localStorage.setItem(STYLE_KEY, currentStyle());
    localStorage.setItem(LANG_KEY, lang.current);
    hideOnboarding();
    const meta = NAV.find((item) => item.id === S.view) || NAV[0];
    $('#page-title').textContent = meta.label;
    $('#page-sub').textContent = meta.sub;
    renderNav();
    renderThemeLabel();
    if (S.boot) renderView();
    updateGlobalChips();
    localize();
    await persistUiSettings({ ui_style: currentStyle(), ui_lang: lang.current });
    toast('界面偏好已保存');
    maybeShowKeepAliveGuide(250);
  },
  'keepalive-guide': () => showKeepAliveGuide(),
  'keepalive-battery': () => runKeepAliveAction('requestBatteryOptimization'),
  'keepalive-autostart': () => runKeepAliveAction('openAutoStart'),
  'keepalive-app-settings': () => runKeepAliveAction('openAppSettings'),
  'probe-local': () => refreshEnv(),
  'use-local': () => useLocalEngineMode(),
  'connect-pc': () => showConnectScreen(),
  'open-termux': () => openTermuxGuide(),
  'copy-termux': () => copyText(($('#termux-cmd') || {}).textContent || ''),
  'termux-fdroid': () => openExternalUrl('https://f-droid.org/packages/com.termux/'),
  'termux-github': () => openExternalUrl('https://github.com/termux/termux-app/releases'),
};

async function openExternalUrl(url) {
  const plugin = keepAlivePlugin();
  try {
    if (plugin && plugin.openExternal) {
      await plugin.openExternal({ url });
      return;
    }
  } catch { /* 回退到浏览器 */ }
  window.open(url, '_blank', 'noopener');
}

async function persistUiSettings(patch) {
  try {
    const res = await apiPost('/api/settings', { settings: patch });
    if (S.boot && res.settings) S.boot.settings = res.settings;
  } catch { /* 离线时只记在本地 */ }
}

document.addEventListener('click', (event) => {
  const target = event.target.closest('[data-act]');
  if (!target) return;
  const action = target.dataset.act;
  if (ACTIONS[action]) {
    event.preventDefault();
    try {
      ACTIONS[action](target, event);
    } catch (err) {
      toast(err.message || String(err), 'err');
    }
  }
});

document.addEventListener('change', (event) => {
  if (event.target && event.target.id === 'consent-box') {
    const go = $('#onboard-go');
    if (go) go.disabled = !event.target.checked;
  }
});

async function pickFolderNative() {
  if (window.pywebview && window.pywebview.api && window.pywebview.api.pick_folder) {
    return await window.pywebview.api.pick_folder();
  }
  return '';
}

async function runJob(path, body) {
  try {
    const res = await apiPost(path, body);
    const job = res.job;
    const m = modal({
      title: job.title || '后台任务',
      body: `<div class="console" id="job-log" style="height:320px"></div>`,
      foot: `<button class="btn btn-ghost" data-close>关闭</button>`,
      width: '780px',
    });
    let seq = 0;
    const logEl = $('#job-log', m.el);
    let timer = null;
    const poll = async () => {
      try {
        const data = await apiGet(`/api/jobs/${job.id}?since=${seq}`);
        (data.job.lines || []).forEach((line) => {
          seq = Math.max(seq, line.seq);
          appendLog(logEl, line.text);
          if (/success|error|failed/i.test(line.text)) logEl.scrollTop = logEl.scrollHeight;
        });
        logEl.scrollTop = logEl.scrollHeight;
        if (data.job.status !== 'running') {
          clearInterval(timer);
          if (data.job.status === 'success') {
            toast('任务完成');
            await refreshBoot();
            if (path.includes('minimind')) {
              const det = await apiGet('/api/env?force=1');
              S.boot.minimind = det.minimind;
              S.env = det.env;
            }
            if (S.view === 'settings' || S.view === 'dashboard') renderView();
          } else {
            toast('任务失败，请查看日志', 'err');
          }
        }
      } catch (err) {
        clearInterval(timer);
      }
    };
    timer = setInterval(poll, 700);
    setTimeout(poll, 300);
    timers.push(timer);
  } catch (err) {
    toast(err.message, 'err');
  }
}

/* ============================================================ 关闭 & 引导 */
const timers = [];
function stopTimers() {
  [trainTimer, chatTimer, ...timers].forEach((timer) => timer && clearInterval(timer));
  trainTimer = null;
  chatTimer = null;
  timers.length = 0;
  autoScroll = true;
}

$('#btn-open-dir').addEventListener('click', () => ACTIONS['open-target']({ dataset: { target: 'workspace' } }));
$('#btn-open-dir').innerHTML = ICONS.folder;
$('#theme-toggle').addEventListener('click', async () => {
  const next = document.documentElement.dataset.theme === 'dark' ? 'light' : 'dark';
  applyTheme(next);
  try { await apiPost('/api/settings', { settings: { theme: next } }); } catch { /* 离线也不影响 */ }
});
window.addEventListener('hashchange', () => {
  const view = location.hash.replace('#/', '');
  if (NAV.some((item) => item.id === view)) navigate(view);
});
window.addEventListener('popstate', () => {
  if (codeRain) closeCodeRain();
});
window.addEventListener('resize', () => {
  if (S.view === 'train') {
    const canvas = $('#train-chart');
    if (canvas) drawChart(canvas, (S.metrics || []).map((m) => ({ x: m.step, y: m.loss })));
  }
});

/* ============================================================ 后台运行与保活 */
const bilingual = (zh, en) => {
  if (lang.current === 'zh') return zh;
  if (lang.current === 'en') return en;
  if (lang.current === 'zh-Hant') return toHant(zh);
  const dict = (window.I18N || {})[lang.current] || {};
  return dict[zh] || en;
};

function keepAlivePlugin() {
  return (window.Capacitor && window.Capacitor.Plugins && window.Capacitor.Plugins.KeepAlive) || null;
}

function keepAlivePlatform() {
  if (isNativeApp()) {
    const platform = window.Capacitor.getPlatform ? window.Capacitor.getPlatform() : 'android';
    if (platform === 'android') return 'android';
    if (platform === 'ios') return 'macos';
  }
  const osName = ((S.boot && S.boot.app && S.boot.app.os_name) || '').toLowerCase();
  if (osName.includes('darwin') || osName.includes('mac')) return 'macos';
  if (osName.includes('windows')) return 'windows';
  if (S.boot && S.boot.app && S.boot.app.android) return 'android';
  return 'linux';
}

function keepAliveSummary() {
  return ({
    android: bilingual('关闭电池优化、允许自启动，并在最近任务中锁定应用，避免锁屏后被系统停止。',
      'Disable battery optimization, allow auto-start, and lock the app in Recents to survive screen lock.'),
    windows: bilingual('训练前关闭自动睡眠，保持应用与训练引擎运行，笔记本建议接通电源。',
      'Disable automatic sleep before training, keep the app and engine running, and plug in laptops.'),
    macos: bilingual('训练前防止 Mac 自动睡眠，允许后台运行；合盖可能暂停训练。',
      'Prevent automatic sleep and allow background activity before training; closing the lid may pause it.'),
    linux: bilingual('训练前关闭自动挂起，保持引擎进程运行，注意合盖与休眠设置。',
      'Disable automatic suspend, keep the engine process running, and check lid and sleep settings.'),
  })[keepAlivePlatform()];
}

function keepAliveContent() {
  const platform = keepAlivePlatform();
  const native = !!keepAlivePlugin();
  const content = {
    android: {
      intro: bilingual('安卓会为了省电结束后台应用。长时间训练或远程监控前，建议完成下面三项。',
        'Android may stop background apps to save power. Check these items before long training or remote monitoring.'),
      items: [
        { title: bilingual('关闭电池优化', 'Disable battery optimization'),
          desc: bilingual('允许 MiniMind Pro 忽略电池优化，减少锁屏后被系统冻结的概率。',
            'Let MiniMind Pro ignore battery optimization to reduce the chance of being frozen after screen lock.'),
          action: native ? 'keepalive-battery' : '', label: bilingual('打开电池设置', 'Open battery settings') },
        { title: bilingual('允许自启动与后台运行', 'Allow auto-start and background activity'),
          desc: bilingual('在自启动管理中允许 MiniMind Pro；使用 Termux 本机训练时，也请对 Termux 做同样设置。',
            'Allow MiniMind Pro in auto-start management. If training locally with Termux, apply the same settings to Termux.'),
          action: native ? 'keepalive-autostart' : '', label: bilingual('打开自启动管理', 'Open auto-start') },
        { title: bilingual('锁定后台并关闭省电模式', 'Lock in Recents and disable power saving'),
          desc: bilingual('在最近任务中锁定应用；训练时建议连接电源并保持屏幕常亮。',
            'Lock the app in Recents. Keep the phone charging and the screen awake during training when possible.'),
          action: native ? 'keepalive-app-settings' : '', label: bilingual('打开应用信息', 'Open app info') },
      ],
      note: bilingual('各品牌入口名称不同；按钮没有跳到对应页面时，请在系统设置中搜索“自启动”或“电池优化”。远程控制电脑训练时，持续运行的是电脑端引擎。',
        'Names vary by manufacturer. If a button does not open the right page, search Settings for “auto-start” or “battery optimization”. For remote training, the PC engine is what must stay running.'),
    },
    windows: {
      intro: bilingual('Windows 睡眠或应用退出都会中断训练，请在长时间任务前检查。',
        'Windows sleep or quitting the app interrupts training. Check these items before a long run.'),
      items: [
        { title: bilingual('关闭自动睡眠', 'Disable automatic sleep'),
          desc: bilingual('设置 → 系统 → 电源和电池 → 屏幕和睡眠；接通电源时，将“使设备进入睡眠状态”设为“从不”。',
            'Settings → System → Power & battery → Screen and sleep. Set sleep on AC power to Never.') },
        { title: bilingual('保持应用与引擎运行', 'Keep the app and engine running'),
          desc: bilingual('训练期间不要关闭窗口或结束 MiniMindPro 进程；笔记本建议接通电源并使用最佳性能模式。',
            'Do not close the window or end MiniMindPro during training. Plug in laptops and use Best performance.') },
        { title: bilingual('允许局域网连接', 'Allow LAN connections'),
          desc: bilingual('需要手机监控时，在 Windows 防火墙中允许专用网络访问，避免训练仍在跑但手机看不到进度。',
            'For phone monitoring, allow private-network access in Windows Firewall so progress stays visible.') },
      ],
      note: bilingual('只关闭显示器不会影响训练；真正需要避免的是系统睡眠、休眠和进程退出。',
        'Turning off the display is fine; sleep, hibernation, and process exit are what interrupt training.'),
    },
    macos: {
      intro: bilingual('Mac 自动睡眠、合盖或退出应用都可能中断训练，请先完成电源检查。',
        'Automatic sleep, closing the lid, or quitting the app can interrupt training. Check power settings first.'),
      items: [
        { title: bilingual('防止自动睡眠', 'Prevent automatic sleep'),
          desc: bilingual('系统设置 → 显示器（或电池 / 电源适配器）→ 接通电源时防止自动进入睡眠；把显示器关闭与系统睡眠区分开。',
            'System Settings → Displays (or Battery / Power Adapter) → Prevent automatic sleeping on power adapter. Display sleep and system sleep are separate.') },
        { title: bilingual('允许后台运行与登录项', 'Allow background activity and login items'),
          desc: bilingual('系统设置 → 通用 → 登录项，检查 MiniMind Pro 的后台权限；需要开机启动时再添加为登录项。',
            'System Settings → General → Login Items. Check MiniMind Pro background permission; add it as a login item only if wanted.') },
        { title: bilingual('训练期间不要退出应用', 'Do not quit during training'),
          desc: bilingual('保持 MiniMind Pro 与训练引擎运行；笔记本合盖通常会睡眠，建议接通电源并避免合盖。',
            'Keep MiniMind Pro and the engine running. Closing a laptop lid usually sleeps it, so stay plugged in and avoid closing it.') },
      ],
      note: bilingual('macOS 安装包未签名、未公证；首次打开被拦截时，在“隐私与安全性”中允许，不影响训练功能。',
        'The macOS build is unsigned and not notarized. Allow it in Privacy & Security if first launch is blocked; training is unaffected.'),
    },
    linux: {
      intro: bilingual('系统挂起或引擎进程退出会中断训练，请在长时间任务前检查。',
        'System suspend or an engine process exit interrupts training. Check these items before a long run.'),
      items: [
        { title: bilingual('关闭自动挂起', 'Disable automatic suspend'),
          desc: bilingual('在桌面环境的“设置 → 电源”中关闭自动挂起；笔记本同时检查合盖行为。',
            'In your desktop Settings → Power, disable automatic suspend. On laptops, also check lid-close behavior.') },
        { title: bilingual('保持引擎进程运行', 'Keep the engine process running'),
          desc: bilingual('训练期间不要退出 MiniMind Pro；无桌面环境时使用 run.py --no-window，并放在 tmux 或 systemd 服务中运行。',
            'Do not quit MiniMind Pro during training. On headless systems, use run.py --no-window under tmux or a systemd service.') },
        { title: bilingual('保持网络与供电稳定', 'Keep network and power stable'),
          desc: bilingual('手机远程监控时保持局域网可达；笔记本建议接通电源，避免低电量自动休眠。',
            'Keep the LAN reachable for phone monitoring. Plug in laptops to avoid low-battery sleep.') },
      ],
      note: bilingual('不同桌面环境入口略有差异；服务器训练时，进程守护比桌面电源设置更重要。',
        'Menu names vary by desktop. On servers, process supervision matters more than desktop power settings.'),
    },
  }[platform];
  return { platform, ...content };
}

function keepAliveBody() {
  const guide = keepAliveContent();
  return `
    <p class="text-sm muted">${esc(guide.intro)}</p>
    ${guide.platform === 'android' ? `<div class="keepalive-status" id="keepalive-status">${bilingual('正在检查电池优化状态…', 'Checking battery optimization…')}</div>` : ''}
    <div class="keepalive-list">
      ${guide.items.map((item, index) => `
        <div class="keepalive-item">
          <span class="keepalive-no">${String(index + 1).padStart(2, '0')}</span>
          <div class="keepalive-main"><strong>${esc(item.title)}</strong><p>${esc(item.desc)}</p></div>
          ${item.action ? `<button class="btn btn-ghost btn-sm" data-act="${item.action}">${esc(item.label)}</button>` : ''}
        </div>`).join('')}
    </div>
    <div class="hint-box info mt-12">${ICONS.info}<span>${esc(guide.note)}</span></div>`;
}

async function refreshKeepAliveStatus() {
  const el = $('#keepalive-status');
  const plugin = keepAlivePlugin();
  if (!el || !plugin) return;
  try {
    const status = await plugin.getStatus();
    const ignored = !!status.batteryOptimizationIgnored;
    el.className = `keepalive-status ${ignored ? 'ok' : 'warn'}`;
    el.textContent = ignored
      ? bilingual('已加入忽略电池优化名单', 'Battery optimization exemption enabled')
      : bilingual('仍受电池优化限制，建议完成第 1 步', 'Battery optimization is still enabled — complete step 1');
  } catch {
    el.textContent = bilingual('请按下面步骤检查系统设置', 'Check the system settings below');
  }
}

function showKeepAliveGuide() {
  localStorage.setItem(KEEPALIVE_KEY, '1');
  const m = modal({
    title: bilingual('后台运行与保活设置', 'Background & keep-alive settings'),
    body: keepAliveBody(),
    foot: `<button class="btn" data-close>${bilingual('知道了', 'Done')}</button>`,
    width: '760px',
  });
  refreshKeepAliveStatus();
  return m;
}

function maybeShowKeepAliveGuide(delay = 500) {
  if (localStorage.getItem(KEEPALIVE_KEY)) return;
  setTimeout(() => {
    if ($('#onboard') || $('.modal-mask')) return;
    showKeepAliveGuide();
  }, delay);
}

async function runKeepAliveAction(method) {
  const plugin = keepAlivePlugin();
  if (!plugin || !plugin[method]) {
    toast(bilingual('当前版本没有系统设置入口，请按文字步骤手动设置。',
      'This build has no system-settings shortcut; follow the written steps instead.'), 'err');
    return;
  }
  try {
    const result = await plugin[method]();
    const message = method === 'requestBatteryOptimization'
      ? bilingual('请在系统弹窗中选择“允许”。', 'Choose Allow in the system dialog.')
      : method === 'openAutoStart'
        ? bilingual('已尝试打开自启动管理，请允许 MiniMind Pro。',
          'Auto-start settings requested. Allow MiniMind Pro.')
        : bilingual('请在应用信息中允许后台运行。',
          'Allow background activity in App info.');
    toast(result.opened === false && method !== 'requestBatteryOptimization'
      ? bilingual('未找到对应页面，请手动搜索系统设置。', 'No matching page found; search system settings manually.')
      : message);
    setTimeout(refreshKeepAliveStatus, 1200);
  } catch (err) {
    toast(err.message || String(err), 'err');
  }
}

document.addEventListener('visibilitychange', () => {
  if (!document.hidden) refreshKeepAliveStatus();
});

/* ============================================================ 协议与隐私 */
const LEGAL_ZH = {
  terms: {
    title: '用户协议',
    html: `
      <p class="legal-updated">更新日期：2026 年 12 月</p>
      <h4>1. 服务说明</h4>
      <p>MiniMind Pro 是一款在本地运行的模型训练工具，提供数据准备、训练参数配置、训练监控和模型对话等功能。应用不提供账号系统，也不会上传你的训练数据。</p>
      <h4>2. 使用规范</h4>
      <p>请确保用于训练的数据来源合法，不得使用侵犯他人知识产权、隐私或其他合法权益的数据。因数据内容或训练结果产生的责任由使用者自行承担。</p>
      <h4>3. 网络与第三方服务</h4>
      <p>网络训练、在线数据集和更新检测会访问 GitHub、GitCode、Gitee、魔塔社区等第三方服务，请同时遵守对应平台的使用条款。</p>
      <h4>4. 风险提示</h4>
      <p>训练会占用 CPU、内存和存储空间，并可能带来较高功耗与设备发热。请自行备份重要数据，并在设备条件允许时开始训练。</p>
      <h4>5. 开源许可</h4>
      <p>应用基于开源项目构建，相关组件遵循各自的开源许可。版本与构建信息可在「设置 → 关于」中查看。</p>
      <h4>6. 协议变更</h4>
      <p>功能调整时本协议可能更新，更新后会在应用内提示你重新阅读并同意。</p>`,
  },
  privacy: {
    title: '隐私政策',
    html: `
      <p class="legal-updated">更新日期：2026 年 12 月</p>
      <h4>1. 我们不收集的信息</h4>
      <p>应用不要求注册账号，不收集通讯录、短信、精确位置、相册或设备唯一标识，也不会把你的训练数据上传到我们的服务器。</p>
      <h4>2. 保存在本机的信息</h4>
      <p>训练数据、模型权重、训练日志和界面偏好（主题、语言、风格）保存在本机应用目录或浏览器存储中，可随时在应用内删除。</p>
      <h4>3. 网络请求</h4>
      <p>只有在你主动使用在线数据集、网络训练或检测更新时才会联网，请求会发送到 GitHub、GitCode、Gitee、魔塔社区等第三方平台；请求内容仅包含你选择的主题、关键词等必要信息。</p>
      <h4>4. 权限说明</h4>
      <p>存储权限用于保存数据集与训练产物；网络权限用于下载数据与检测更新；局域网共享仅在你主动开启「手机连接」时生效，可随时关闭。</p>
      <h4>5. 第三方服务</h4>
      <p>第三方平台会按照其自身隐私政策处理请求信息，建议你在使用前阅读对应平台的条款。</p>
      <h4>6. 信息删除</h4>
      <p>你可以在「数据」和「模型」页面删除数据集与权重，或直接删除应用目录；卸载应用会清除应用内部数据。</p>
      <h4>7. 未成年人</h4>
      <p>未成年人应在监护人指导下使用本应用，并由监护人同意本政策。</p>
      <h4>8. 政策更新</h4>
      <p>隐私政策更新后会在应用内提示重新阅读并同意，继续使用即表示接受更新后的内容。</p>`,
  },
};

const LEGAL_EN = {
  terms: {
    title: 'Terms of Service',
    html: `
      <p class="legal-updated">Last updated: December 2026</p>
      <h4>1. Service</h4>
      <p>MiniMind Pro is a locally running model training tool that provides data preparation, training configuration, monitoring and chat. There is no account system and your training data is not uploaded to us.</p>
      <h4>2. Acceptable use</h4>
      <p>Only use data you have the right to use. You are responsible for the data you train on and for the resulting model output.</p>
      <h4>3. Network and third parties</h4>
      <p>Network training, online datasets and update checks access third-party services such as GitHub, GitCode, Gitee and ModelScope. Their terms also apply.</p>
      <h4>4. Risks</h4>
      <p>Training consumes CPU, memory and storage and may cause high power usage and heat. Back up important data and train only when your device can handle it.</p>
      <h4>5. Open source</h4>
      <p>The app is built on open-source components under their respective licenses. Version details are available in Settings → About.</p>
      <h4>6. Changes</h4>
      <p>These terms may be updated with feature changes, and the app will ask you to review and accept the new version.</p>`,
  },
  privacy: {
    title: 'Privacy Policy',
    html: `
      <p class="legal-updated">Last updated: December 2026</p>
      <h4>1. What we do not collect</h4>
      <p>No account is required. We do not collect contacts, messages, precise location, photos or device identifiers, and we do not upload your training data to our servers.</p>
      <h4>2. Data stored on your device</h4>
      <p>Datasets, model weights, logs and UI preferences are stored in the app directory or browser storage and can be deleted in the app at any time.</p>
      <h4>3. Network requests</h4>
      <p>The app goes online only when you use online datasets, network training or update checks. Requests go to GitHub, GitCode, Gitee and ModelScope and contain only the topic and keywords you choose.</p>
      <h4>4. Permissions</h4>
      <p>Storage is used to save datasets and training artifacts; network access is used for downloads and update checks; LAN sharing is active only when you enable Phone connection and can be turned off anytime.</p>
      <h4>5. Third-party services</h4>
      <p>Third-party platforms process requests under their own privacy policies. Please review them before use.</p>
      <h4>6. Deletion</h4>
      <p>You can delete datasets and weights on the Data and Models pages, or remove the app directory. Uninstalling the app clears internal data.</p>
      <h4>7. Minors</h4>
      <p>Minors should use the app under guardian supervision, and a guardian must accept this policy.</p>
      <h4>8. Updates</h4>
      <p>When this policy changes, the app will ask you to review and accept it again.</p>`,
  },
};

function hasConsent() {
  try {
    const raw = localStorage.getItem(LEGAL_KEY);
    if (!raw) return false;
    return Number((JSON.parse(raw) || {}).version || 0) >= LEGAL_VERSION;
  } catch {
    return false;
  }
}

function showLegal(kind) {
  const docs = lang.current === 'en' ? LEGAL_EN : LEGAL_ZH;
  const doc = docs[kind] || docs.privacy;
  modal({ title: doc.title, body: `<div class="legal-body">${doc.html}</div>`, width: '720px' });
}

/* ============================================================ 新手引导 */
let onboardDeclined = false;

function showOnboarding() {
  if ($('#onboard')) return;
  const host = document.createElement('div');
  host.id = 'onboard';
  host.className = 'onboard';
  document.body.appendChild(host);
  renderOnboarding();
}

function hideOnboarding() {
  const host = $('#onboard');
  if (host) host.remove();
}

function renderOnboarding() {
  const host = $('#onboard');
  if (!host) return;
  if (onboardDeclined) {
    host.innerHTML = `
      <div class="onboard-card onboard-declined">
        <div class="onboard-head">
          <div class="brand-mark"><span></span></div>
          <div>
            <div class="onboard-title">需要同意后才能使用</div>
            <p class="onboard-sub">MiniMind Pro 需要访问网络与本地存储才能完成训练。</p>
          </div>
        </div>
        <p class="text-sm muted">你可以重新查看并同意《用户协议》与《隐私政策》，或退出应用。</p>
        <div class="onboard-actions mt-16">
          <button class="btn btn-block" data-act="retry-consent">重新查看</button>
          <button class="btn btn-ghost btn-block" data-act="exit-app">退出应用</button>
        </div>
      </div>`;
    localize(host);
    return;
  }
  const style = currentStyle();
  const agreed = hasConsent();
  host.innerHTML = `
    <div class="onboard-card">
      <div class="onboard-head">
        <div class="brand-mark"><span></span></div>
        <div>
          <div class="onboard-title">欢迎使用 MiniMind <em>Pro</em></div>
          <p class="onboard-sub">先选一下界面长什么样、说什么语言，之后在「设置 → 界面」里随时可以改。</p>
        </div>
      </div>

      <div class="onboard-section">
        <h3>界面风格</h3>
        <div class="onboard-options">
          <button class="onboard-opt ${style === 'fancy' ? 'active' : ''}" data-act="pick-style" data-style="fancy">
            <span class="opt-preview fancy"><i></i><i></i><i></i></span>
            <strong>炫酷</strong>
            <small>赛博朋克霓虹背景</small>
          </button>
          <button class="onboard-opt ${style === 'simple' ? 'active' : ''}" data-act="pick-style" data-style="simple">
            <span class="opt-preview simple"><i></i><i></i><i></i></span>
            <strong>简洁</strong>
            <small>纯白普通界面</small>
          </button>
        </div>
      </div>

      <div class="onboard-section">
        <h3>界面语言</h3>
        <div class="lang-grid onboard-langs">
          ${UI_LANGS.map((item) => `
            <button class="onboard-opt lang-opt ${lang.current === item.code ? 'active' : ''}" data-act="pick-lang" data-lang="${item.code}">
              <strong>${item.label}</strong><small>${item.note}</small>
            </button>`).join('')}
        </div>
      </div>

      <div class="hint-box info mt-12">${ICONS.info}<span>界面语言只影响按钮、菜单等界面文字，不会改变模型回答的语言；模型回答的语言由训练数据的语言决定。</span></div>

      <div class="onboard-section mt-16">
        <h3>隐私与权限</h3>
        <ul class="privacy-list">
          <li><strong>本机存储</strong><span>数据集、权重和日志保存在本机应用目录，不会上传到我们的服务器。</span></li>
          <li><strong>联网请求</strong><span>仅在你使用在线数据集、网络训练或检测更新时访问 GitHub / GitCode / Gitee / 魔塔社区 / 维基百科 / 掘金 / 博客园。</span></li>
          <li><strong>局域网</strong><span>仅在你主动开启「手机连接」时共享，随时可以关闭。</span></li>
          <li><strong>存储权限</strong><span>Android 端用于保存数据集与训练产物。</span></li>
        </ul>
        <label class="consent-row">
          <input type="checkbox" id="consent-box" ${agreed ? 'checked' : ''} />
          <span>我已阅读并同意<button type="button" class="link-btn" data-act="open-terms">《用户协议》</button>与<button type="button" class="link-btn" data-act="open-privacy">《隐私政策》</button></span>
        </label>
      </div>

      <div class="onboard-actions">
        <button class="btn btn-block onboard-go" id="onboard-go" data-act="finish-onboard" ${agreed ? '' : 'disabled'}>同意并开始使用</button>
        <button class="btn btn-ghost btn-block" data-act="decline-onboard">暂不同意</button>
      </div>
    </div>`;
  localize(host);
}

async function boot() {
  loadConnection();
  const savedLang = localStorage.getItem(LANG_KEY);
  lang.current = LANG_CODES.includes(savedLang) ? savedLang : detectUiLang();
  document.documentElement.lang = LANG_ATTR[lang.current] || lang.current;
  applyStyle(localStorage.getItem(STYLE_KEY) || 'fancy');
  applyTheme(localStorage.getItem('minimind-pro-theme') || 'dark');
  localize();
  const native = isNativeApp() || location.protocol === 'file:';
  const savedMode = localStorage.getItem(ENGINE_MODE_KEY);
  const forceLocal = new URLSearchParams(location.search).get('engine') === 'local';
  if (!conn.base && (forceLocal || savedMode === 'local' || (native && savedMode !== 'remote'))) {
    // 手机端默认启用内置本机引擎：电脑端的全部功能都在手机内存中运行
    localMode = true;
    try {
      await LocalEngine.init();
    } catch (err) {
      showConnectScreen(err.message);
      return;
    }
  }
  try {
    await refreshBoot();
    if (!savedLang && S.boot.settings && LANG_CODES.includes(S.boot.settings.ui_lang)) {
      lang.current = S.boot.settings.ui_lang;
      document.documentElement.lang = LANG_ATTR[lang.current] || lang.current;
    }
    if (!localStorage.getItem(STYLE_KEY) && S.boot.settings && S.boot.settings.ui_style) {
      applyStyle(S.boot.settings.ui_style);
    }
    $('#boot').classList.add('done');
    $('#app').classList.remove('hidden');
    setTimeout(() => {
      const bootEl = $('#boot');
      if (bootEl) bootEl.remove();
    }, 500);
    renderNav();
    const initial = location.hash.replace('#/', '') || 'dashboard';
    navigate(NAV.some((item) => item.id === initial) ? initial : 'dashboard');
    refreshEnv();
    checkForUpdates(false);
    if (!localStorage.getItem(ONBOARD_KEY) || !hasConsent()) showOnboarding();
    else maybeShowKeepAliveGuide();
  } catch (err) {
    showConnectScreen(err.message);
  }
}

function showConnectScreen(message) {
  const bootEl = $('#boot');
  if (bootEl) bootEl.classList.add('done');
  const app = $('#app');
  app.classList.remove('hidden');
  localMode = false;
  $('#page-title').textContent = bilingual('选择运行方式', 'Choose where to run');
  $('#page-sub').textContent = bilingual('手机本机引擎拥有电脑端的全部功能', 'The built-in phone engine has every desktop feature');
  ['#chip-kernel', '#chip-device', '#chip-run'].forEach((id) => {
    const el = $(id);
    if (el) el.classList.add('hidden');
  });
  const pill = $('#engine-pill');
  const pillText = $('#engine-pill-text');
  if (pill) pill.classList.add('warn');
  if (pillText) pillText.textContent = bilingual('等待连接引擎', 'Waiting for engine');
  $('#nav').innerHTML = '';
  $('#mobile-nav').innerHTML = '';
  $('#view').innerHTML = `
    <div class="view-inner mode-wrap">
      <div class="mode-hero">
        <div class="brand-mark" style="width:46px;height:46px"><span></span></div>
        <div>
          <h2>${bilingual('选择运行方式', 'Choose where to run')}</h2>
          <p>${bilingual('本机引擎已经内置在应用里：不需要 Termux，也不需要电脑。',
            'The engine is built into the app — no Termux and no PC required.')}</p>
        </div>
      </div>

      <div class="card mode-card">
        <div class="sec-head">
          <div><h2>${bilingual('手机本机引擎（推荐）', 'Built-in phone engine')}</h2>
            <p>${bilingual('数据转换、训练、实时曲线、模型管理、对话全部在手机本地完成，数据不会离开设备。',
              'Conversion, training, live curves, model management and chat all stay on the phone.')}</p></div>
          <span class="badge accent">${bilingual('无需安装', 'Built in')}</span>
        </div>
        <div class="mode-status ok">${bilingual('本机引擎可用：直接使用手机内存与存储训练',
          'Local engine ready — training uses phone memory and storage')}</div>
        <button class="btn btn-block mt-12" data-act="use-local">${ICONS.play}<span>${bilingual('进入本机模式', 'Use the phone engine')}</span></button>
      </div>

      <div class="card mode-card">
        <div class="sec-head">
          <div><h2>${bilingual('连接电脑', 'Connect to a PC')}</h2>
            <p>${bilingual('需要独显、或者要训练完整 MiniMind 模型时使用', 'Use a GPU, or train the full MiniMind model')}</p></div>
        </div>
        <p class="text-xs muted">${message ? esc(message) : bilingual('在电脑上打开应用 → 设置 → 手机连接，复制带令牌的地址填到下面。', 'On the PC: Settings → Phone link, then copy the address with token.')}</p>
        <div class="field">
          <label>${bilingual('引擎地址（含令牌）', 'Engine address (with token)')}</label>
          <input class="input" id="connect-url" placeholder="http://192.168.1.10:8686/?token=xxxx" />
        </div>
        <button class="btn btn-block mt-12" id="connect-btn">${ICONS.link}<span>${bilingual('连接电脑', 'Connect')}</span></button>
      </div>

      <div class="card mode-card">
        <div class="sec-head">
          <div><h2>${bilingual('Termux 完整内核（可选）', 'Termux full kernel (optional)')}</h2>
            <p>${bilingual('只有想用 PyTorch 跑官方 MiniMind 训练脚本时才需要', 'Only needed for the official PyTorch training scripts')}</p></div>
        </div>
        <button class="btn btn-ghost" data-act="open-termux">${ICONS.phone}<span>${bilingual('查看安装命令与下载地址', 'Show commands and downloads')}</span></button>
      </div>
    </div>`;
  bindConnectScreen();
  localize();
}

function bindConnectScreen() {
  const connectBtn = $('#connect-btn');
  if (connectBtn) {
    connectBtn.addEventListener('click', async () => {
      const raw = $('#connect-url').value.trim();
      if (!raw) return;
      try {
        const url = new URL(raw.includes('://') ? raw : `http://${raw}`);
        const token = url.searchParams.get('token') || '';
        saveConnection(url.origin, token);
        setEngineMode('remote');
        location.reload();
      } catch {
        toast('地址格式不正确', 'err');
      }
    });
  }
}

/* ============================================================ 运行方式切换 */
function useLocalEngineMode() {
  localStorage.removeItem(CONN_KEY);
  conn.base = '';
  conn.token = '';
  setEngineMode('local');
  location.reload();
}

async function detectTermux() {
  const plugin = keepAlivePlugin();
  if (!plugin || !plugin.hasTermux) return null;
  try {
    const res = await plugin.hasTermux();
    return !!res.installed;
  } catch {
    return null;
  }
}

async function openTermuxGuide() {
  const installed = await detectTermux();
  const status = installed === true
    ? bilingual('已检测到 Termux', 'Termux detected')
    : installed === false
      ? bilingual('未检测到 Termux，可先下载安装', 'Termux not found — download it first')
      : bilingual('当前环境无法检测 Termux', 'Cannot check Termux in this environment');
  modal({
    title: bilingual('Termux 完整内核（可选）', 'Termux full kernel (optional)'),
    body: `
      <p class="text-sm muted">${bilingual('手机本机引擎已经包含全部功能；只有想用 PyTorch 训练完整 MiniMind 模型时才需要 Termux。',
        'The built-in engine already covers every feature. Termux is only for the full PyTorch MiniMind model.')}</p>
      <div class="mode-status ${installed === true ? 'ok' : 'warn'}">${status}</div>
      <div class="preview-block mono mt-12" id="termux-cmd">pkg install -y git
cd ~
git clone --depth 1 https://github.com/lcz-ok/minimind-pro.git
bash minimind-pro/scripts/termux_bootstrap.sh</div>
      <div class="row mt-8">
        <button class="btn btn-ghost btn-sm" data-act="copy-termux">${ICONS.copy}<span>${bilingual('复制命令', 'Copy commands')}</span></button>
        <button class="btn btn-ghost btn-sm" data-act="termux-fdroid">${ICONS.download}<span>Termux · F-Droid</span></button>
        <button class="btn btn-ghost btn-sm" data-act="termux-github">${ICONS.download}<span>Termux · GitHub</span></button>
      </div>`,
    foot: `<button class="btn" data-close>${bilingual('知道了', 'Done')}</button>`,
    width: '680px',
  });
}

boot();

if ('serviceWorker' in navigator && !isNativeApp() && location.protocol.startsWith('http')) {
  window.addEventListener('load', () => {
    navigator.serviceWorker.register('/sw.js').catch(() => { /* 离线缓存不可用时忽略 */ });
  });
}
