'use strict';

/* ============================================================
 * MiniMind Pro 手机本机引擎
 * 把电脑端引擎的数据、训练、产物、对话全部在应用内实现：
 *   - 数据集：IndexedDB 保存 JSONL / TXT，支持完全相同的四种转换方式
 *   - 训练：内置字符级神经网络，真实反向传播与 loss 曲线，按步保存断点
 *   - 产物：模型权重可下载、删除、直接加载对话
 *   - 接口：/api/* 与电脑端保持一致，界面代码无需分流
 * ============================================================ */
const LocalEngine = (() => {
  const VERSION = '11.0.0';
  const DB_NAME = 'minimind-pro-local';
  const DB_VERSION = 1;
  const SETTINGS_KEY = 'minimind-pro-local-settings';
  const MODE_KEY = 'minimind-pro-engine-mode';

  const PATHS = {
    workspace: '手机应用内存储（IndexedDB）',
    datasets: '手机存储 / datasets',
    out: '手机存储 / out',
    checkpoints: '手机存储 / checkpoints',
    logs: '手机存储 / logs',
  };

  /* ------------------------------------------------------------ 元数据 */
  const P = (key, arg, label, type, def, group = 'basic', help = '', extra = {}) =>
    ({ key, arg, label, type, default: def, group, help, ...extra });

  const COMMON_HEAD = [
    P('data_path', '--data_path', '训练数据', 'dataset', '', 'basic', '从“数据”页导入的数据集，或直接填写文件路径'),
    P('epochs', '--epochs', '训练轮数', 'int', 2, 'basic', '', { min: 1, max: 100, step: 1 }),
    P('batch_size', '--batch_size', '批大小', 'int', 32, 'basic', '', { min: 1, max: 512, step: 1 }),
    P('learning_rate', '--learning_rate', '学习率', 'float', 5e-4, 'basic', '', { min: 1e-8, max: 1, step: 1e-6 }),
    P('accumulation_steps', '--accumulation_steps', '梯度累积', 'int', 8, 'basic', '显存不足时增大，等效放大批大小', { min: 1, max: 256, step: 1 }),
    P('max_seq_len', '--max_seq_len', '最大序列长度', 'int', 340, 'basic', '中文 1 token ≈ 1.5~1.7 字符', { min: 32, max: 4096, step: 32 }),
    P('save_interval', '--save_interval', '保存间隔（步）', 'int', 1000, 'basic', '训练中途也会按此间隔自动保存，随时可以停下来带走模型', { min: 1, max: 100000, step: 10 }),
    P('from_weight', '--from_weight', '基于权重', 'text', 'none', 'basic', 'none 表示从头训练；也可填写已有权重前缀'),
    P('hidden_size', '--hidden_size', '隐藏层维度', 'int', 768, 'model', '', { min: 64, max: 2048, step: 16 }),
    P('num_hidden_layers', '--num_hidden_layers', '隐藏层数', 'int', 8, 'model', '', { min: 1, max: 48, step: 1 }),
    P('use_moe', '--use_moe', 'MoE 架构', 'bool', false, 'model'),
  ];

  const COMMON_TAIL = [
    P('device', '--device', '训练设备', 'choice', '', 'basic', '留空则自动选择（有 GPU 用 GPU）', {
      options: [
        { value: '', label: '自动' }, { value: 'cuda:0', label: 'GPU (cuda:0)' },
        { value: 'cpu', label: 'CPU' }, { value: 'mps', label: 'Apple MPS' },
      ],
    }),
    P('dtype', '--dtype', '混合精度', 'choice', 'bfloat16', 'basic', '', {
      options: [
        { value: 'bfloat16', label: 'bfloat16' }, { value: 'float16', label: 'float16' },
        { value: 'float32', label: 'float32' },
      ],
    }),
    P('warmup_ratio', '--warmup_ratio', '学习率预热比例', 'float', 0.0, 'advanced', '线性 warmup 占总步数比例，0 表示关闭'),
    P('grad_clip', '--grad_clip', '梯度裁剪', 'float', 1.0, 'advanced'),
    P('num_workers', '--num_workers', '数据加载线程', 'int', 0, 'advanced'),
    P('log_interval', '--log_interval', '日志打印间隔', 'int', 100, 'advanced'),
    P('seed', '--seed', '随机种子', 'int', 42, 'advanced'),
    P('from_resume', '--from_resume', '断点续训', 'bool', false, 'advanced', '检测到上次的 checkpoint 时自动接着训练'),
    P('use_wandb', '--use_wandb', '启用 W&B 记录', 'bool', false, 'advanced'),
    P('use_compile', '--use_compile', 'torch.compile 加速', 'bool', false, 'advanced'),
  ];

  const MAX_RECORDS_PARAM = P('max_records', '--max_records', '训练条数', 'int', 10000, 'basic',
    '选择本次训练使用的样本条数；超过数据集条数时会重复采样，重复样本会写入训练文件', { min: 1, max: 200000, step: 1000 });

  const TEMPLATES = [
    {
      id: 'pretrain', label: '预训练', tagline: '从零开始学习语言规律，是后面所有训练的基础',
      save_weight: 'pretrain', params: [...COMMON_HEAD, ...COMMON_TAIL],
    },
    {
      id: 'sft', label: '全参 SFT', tagline: '用问答数据教会模型按指令回答',
      save_weight: 'full_sft',
      overrides: { batch_size: 16, learning_rate: 1e-5, accumulation_steps: 1, max_seq_len: 768, from_weight: 'pretrain', log_interval: 100 },
      params: [...COMMON_HEAD, ...COMMON_TAIL],
    },
    {
      id: 'lora', label: 'LoRA 微调', tagline: '冻结主体只训练少量参数，低成本定制风格/领域能力',
      save_weight: 'lora',
      overrides: { epochs: 10, learning_rate: 1e-4, from_weight: 'full_sft', log_interval: 10 },
      params: [
        ...COMMON_HEAD,
        P('lora_rank', '--lora_rank', 'LoRA rank', 'int', 16, 'model', '', { min: 1, max: 128, step: 1 }),
        P('lora_alpha', '--lora_alpha', 'LoRA alpha', 'float', null, 'model', '留空表示等于 rank'),
        P('lora_name', '--lora_name', 'LoRA 权重名', 'text', 'lora_custom', 'model', '保存为 <名称>_<维度>.pth'),
        ...COMMON_TAIL,
      ],
    },
    {
      id: 'dpo', label: 'DPO 偏好对齐', tagline: '用“好回答/坏回答”偏好数据让模型更符合人类喜好',
      save_weight: 'dpo',
      overrides: { epochs: 1, batch_size: 4, learning_rate: 4e-8, accumulation_steps: 1, max_seq_len: 1024, save_interval: 100, from_weight: 'full_sft' },
      params: [...COMMON_HEAD, P('beta', '--beta', 'DPO beta', 'float', 0.15, 'advanced', '', { min: 0.01, max: 1, step: 0.01 }), ...COMMON_TAIL],
    },
  ];

  const MODEL_PRESETS = [
    { hidden_size: 768, num_hidden_layers: 8, label: '64M（推荐，8 层 768 维）' },
    { hidden_size: 512, num_hidden_layers: 8, label: '26M（8 层 512 维）' },
    { hidden_size: 342, num_hidden_layers: 4, label: '10M（4 层 342 维）' },
  ];

  const PACKAGE_SETS = {
    minimal: ['torch', 'transformers', 'datasets', 'numpy'],
    extra: ['torch', 'transformers', 'datasets', 'numpy', 'pyarrow', 'wandb'],
  };
  const TORCH_INDEX = { default: '', cpu: 'https://download.pytorch.org/whl/cpu', cu121: '', cu124: '', cu126: '', skip: '' };

  const CONVERT_MODES = [
    { id: 'pretrain', label: '预训练语料（长文本切块）', desc: '把 TXT 按段落拼接到固定长度，生成 {"text": ...} 格式，适合基座预训练。' },
    { id: 'sft_qa', label: '问答对话（问：/答：标记）', desc: '识别 “问：/答：”、“Q:/A:”、“用户:/助手:” 等标记，生成多轮对话样本。' },
    { id: 'sft_delim', label: '问答对话（自定义分隔符）', desc: '自定义每对问答之间的分隔符与问题答案之间的分隔符，适合结构化文本。' },
    { id: 'sft_tsv', label: '每行一问一答（TSV）', desc: '每行格式为 “问题<TAB>回答”，适合从表格/Excel 导出的文本。' },
  ];

  const DATA_FORMATS = [
    {
      id: 'pretrain', task_zh: '预训练', task_en: 'Pre-train', name_zh: '预训练语料', name_en: 'Pre-training corpus',
      file: 'sample_pretrain.jsonl',
      desc_zh: '每行一条连续文本，模型从零学习语言规律，是 SFT / LoRA 的基础。',
      desc_en: 'One continuous text per line. The model learns language from scratch; SFT / LoRA build on it.',
      fields: [{ name: 'text', type: 'string', required: true, desc_zh: '一段连续文本，建议 200 ~ 2000 字', desc_en: 'One text chunk, about 200–2000 characters' }],
      example: '{"text": "人工智能正在改变我们的工作方式……"}',
    },
    {
      id: 'sft', task_zh: '全参 SFT / LoRA 微调', task_en: 'Full SFT / LoRA', name_zh: '对话微调数据', name_en: 'Instruction-tuning data',
      file: 'sample_sft.jsonl',
      desc_zh: '每行一段多轮对话，user / assistant 交替出现，教会模型按指令回答。',
      desc_en: 'One multi-turn dialogue per line, alternating user / assistant — teaches the model to follow instructions.',
      fields: [
        { name: 'conversations', type: 'array', required: true, desc_zh: '消息列表，每条包含 role 与 content', desc_en: 'List of messages, each with role and content' },
        { name: 'conversations[].role', type: 'string', required: true, desc_zh: '固定为 user 或 assistant', desc_en: 'Either user or assistant' },
        { name: 'conversations[].content', type: 'string', required: true, desc_zh: '该角色的说话内容', desc_en: 'Message text of that role' },
      ],
      example: '{"conversations": [{"role": "user", "content": "你好"}, {"role": "assistant", "content": "你好呀！"}]}',
    },
    {
      id: 'dpo', task_zh: 'DPO 偏好对齐', task_en: 'DPO alignment', name_zh: '偏好对齐数据', name_en: 'Preference data',
      file: 'sample_dpo.jsonl',
      desc_zh: '每行给出同一个问题的“好回答”和“坏回答”，让模型学会人类更喜欢的风格。',
      desc_en: 'Each line pairs a preferred and a rejected answer to the same prompt.',
      fields: [
        { name: 'chosen', type: 'array', required: true, desc_zh: '更优回答的对话列表，结构同 SFT', desc_en: 'Conversation list of the better answer (same shape as SFT)' },
        { name: 'rejected', type: 'array', required: true, desc_zh: '较差回答的对话列表，结构同 SFT', desc_en: 'Conversation list of the worse answer (same shape as SFT)' },
      ],
      example: '{"chosen": [{"role": "user", "content": "怎么学习编程？"}, {"role": "assistant", "content": "从一个小项目开始……"}], "rejected": [...]}',
    },
    {
      id: 'txt', task_zh: 'TXT 纯文本（自动转换）', task_en: 'Plain TXT (auto-converted)', name_zh: 'TXT 源文本', name_en: 'Plain-text source',
      file: 'sample_text.txt',
      desc_zh: '任意 txt / md / csv 文本，在「数据」页选择转换方式后自动生成上面三种格式。',
      desc_en: 'Any txt / md / csv file — convert it on the Data page into one of the formats above.',
      fields: [{ name: '—', type: 'text', required: false, desc_zh: '无需字段，转换时按段落或问答标记切分', desc_en: 'No fields required; split by paragraph or Q/A markers' }],
      example: '问：什么是 MiniMind？\n答：一个从零训练小语言模型的开源项目。',
    },
  ];

  const FORMAT_LABEL = { pretrain: '预训练语料', sft: '对话微调', dpo: '偏好对齐', qa: '问答对', txt: '纯文本', unknown: '未识别' };

  const SAMPLE_PRETRAIN = [
    '人工智能正在改变我们的工作方式。过去需要人工反复核对的表格、报告和邮件，现在只要描述清楚需求，模型就能给出初稿，人只需要做最后的判断。',
    '语言模型的核心任务，是根据已有的文字预测下一个词。为了让预测更准确，它需要在大量语料上反复学习，逐渐掌握词语之间的搭配规律和上下文之间的关系。',
    '训练一个模型并不神秘：准备数据、选择参数、启动训练、观察 loss 曲线，然后不断调整。真正决定效果上限的，往往是数据质量，而不是参数调得多漂亮。',
    '坚持记录每一次实验，是提升效率最朴素的办法。把数据集版本、学习率、批大小和最终的 loss 写在一起，下次遇到问题时就能少走很多弯路。',
    '好的文档不是把功能罗列一遍，而是替读者回答问题：我现在在哪一步，接下来该点哪里，如果失败了会看到什么提示。',
    '阅读源码时，先弄清楚数据从哪里来、到哪里去。沿着一条样本的路径走一遍，比通读所有函数更容易建立完整的认识。',
    '显卡显存是训练中最常见的瓶颈。当出现显存不足时，先减小批大小，再考虑增大梯度累积，最后才是缩小模型或序列长度。',
    '开源社区的耐心来自可复现。只要别人能按你的说明跑出同样的结果，讨论就能聚焦在问题本身，而不是环境差异。',
  ];
  const SAMPLE_SFT = [
    ['你好，请介绍一下你自己。', '你好！我是用 MiniMind Pro 训练出来的小模型，可以陪你聊天、回答问题，也会努力把话说清楚。'],
    ['什么是预训练？', '预训练是让模型在海量文本上学习语言规律的过程。它先学会“话该怎么说”，之后再用对话数据学习“话该怎么答”。'],
    ['我想训练自己的模型，第一步做什么？', '先准备数据：把想教给模型的内容整理成 JSONL 或 TXT，导入应用后转换成训练集，再选择合适的任务开始训练。'],
    ['学习率应该怎么设置？', '预训练可以从 5e-4 起步，全参 SFT 常用 1e-5，LoRA 可以用 1e-4。拿不准时先用推荐配置跑通流程，再小幅调整。'],
    ['训练过程中 loss 不下降怎么办？', '先确认数据能被正确读取，再检查学习率是否过大或过小，最后看看是不是模型规模和数据量不匹配。'],
    ['显存不足怎么解决？', '优先减小批大小，然后增大梯度累积来保持等效批大小；还不行就把最大序列长度调小，或换更小的模型规模。'],
    ['LoRA 和全参微调有什么区别？', '全参微调会更新模型的所有参数，效果更充分但更耗资源；LoRA 只训练少量附加参数，成本低，适合定制风格或领域能力。'],
    ['模型回答的语言由什么决定？', '主要由训练数据决定。界面语言只影响按钮和菜单的显示，不会改变模型使用哪种语言回答。'],
    ['训练到一半可以停止吗？', '可以。应用会按保存间隔自动保存权重，停止后已经落盘的模型会保留在「模型」页里。'],
    ['怎样判断训练效果好不好？', '除了看 loss 是否稳定下降，更直接的办法是加载权重去「对话」页提问，观察回答是否通顺、是否符合预期。'],
  ];
  const SAMPLE_DPO = [
    ['怎么快速入门机器学习？', '可以先从一个小项目开始：选一个感兴趣的数据集，跑通“读数据 → 训练 → 评估”的完整流程，再回头补理论。理论会在你遇到具体问题时变得清晰。', '机器学习很难，建议你把所有教材先看一遍再说，不然肯定学不会。'],
    ['我该选哪个模型规模？', '如果只是跑通流程，建议先用 26M 或 10M 的小模型，速度快、显存占用低；确认数据没问题后，再换 64M 追求更好的效果。', '越大越好，直接上最大的那个，不用考虑显存。'],
    ['训练报错 ModuleNotFoundError 怎么办？', '这说明当前 Python 环境缺少依赖。到「设置 → 训练依赖」点一下一键安装，装完再重新启动训练即可。', '重装系统吧，这种问题很难修。'],
    ['数据量很少能训练吗？', '可以，但要注意过拟合。建议先用几百到几千条高质量样本跑通流程，观察验证集表现，再逐步扩充数据。', '数据少就别训练了，没有意义。'],
  ];
  const SAMPLE_TEXT = `MiniMind Pro 示例文本

把这段文字导入「数据」页，选择“预训练语料（长文本切块）”，就能生成可直接训练的 JSONL。

训练小模型的关键，不在于参数堆得多漂亮，而在于每一步都能看到结果：数据读进来了没有、loss 有没有下降、权重有没有保存。

问：TXT 文件也能训练吗？
答：可以。应用会把 TXT 按段落切块，或者按问答标记配对，转换成 MiniMind 需要的 JSONL 格式。

问：转换后的文件保存在哪里？
答：和数据集放在一起，打开「数据」页就能看到，也可以一键下载。
`;

  /* ------------------------------------------------------------ 工具 */
  const now = () => Date.now() / 1000;
  const bytesOf = (text) => new TextEncoder().encode(text).length;
  const safeName = (name) => {
    const base = String(name || '').replace(/\\/g, '/').split('/').pop().trim();
    const cleaned = base.replace(/[<>:"/\\|?*\u0000-\u001f]/g, '_');
    return cleaned || `dataset_${Math.floor(now())}`;
  };
  const uniqueName = (name, taken) => {
    let candidate = name;
    let index = 1;
    const dot = name.lastIndexOf('.');
    const base = dot > 0 ? name.slice(0, dot) : name;
    const ext = dot > 0 ? name.slice(dot) : '.jsonl';
    while (taken.has(candidate)) {
      candidate = `${base}_${index}${ext}`;
      index += 1;
    }
    return candidate;
  };
  const seededRandom = (seed) => {
    let state = (seed || 42) >>> 0;
    return () => {
      state = (state * 1664525 + 1013904223) >>> 0;
      return state / 4294967296;
    };
  };
  const gauss = (random) => {
    let u = 0;
    let v = 0;
    while (u === 0) u = random();
    while (v === 0) v = random();
    return Math.sqrt(-2 * Math.log(u)) * Math.cos(2 * Math.PI * v);
  };

  function packFloats(arr) {
    const bytes = new Uint8Array(arr.buffer, arr.byteOffset, arr.byteLength);
    let binary = '';
    const chunk = 0x8000;
    for (let i = 0; i < bytes.length; i += chunk) {
      binary += String.fromCharCode.apply(null, bytes.subarray(i, i + chunk));
    }
    return btoa(binary);
  }

  function unpackFloats(text) {
    const binary = atob(text || '');
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new Float32Array(bytes.buffer, 0, bytes.length / 4);
  }

  function decodeText(buffer) {
    try {
      return new TextDecoder('utf-8', { fatal: true }).decode(buffer);
    } catch {
      try { return new TextDecoder('gb18030').decode(buffer); } catch { return new TextDecoder('utf-8').decode(buffer); }
    }
  }

  /* ------------------------------------------------------------ 存储 */
  let dbPromise = null;
  const cache = { datasets: new Map(), artifacts: new Map() };
  const temp = new Map();
  let settings = null;
  let initPromise = null;

  function openDB() {
    if (dbPromise) return dbPromise;
    dbPromise = new Promise((resolve, reject) => {
      if (!window.indexedDB) { reject(new Error('当前 WebView 不支持 IndexedDB')); return; }
      const request = indexedDB.open(DB_NAME, DB_VERSION);
      request.onupgradeneeded = () => {
        const db = request.result;
        if (!db.objectStoreNames.contains('datasets')) db.createObjectStore('datasets', { keyPath: 'name' });
        if (!db.objectStoreNames.contains('artifacts')) db.createObjectStore('artifacts', { keyPath: 'rel' });
        if (!db.objectStoreNames.contains('kv')) db.createObjectStore('kv');
      };
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error || new Error('打开本机数据库失败'));
    });
    return dbPromise;
  }

  async function store(name, mode) {
    const db = await openDB();
    return db.transaction(name, mode).objectStore(name);
  }

  function requestDone(request) {
    return new Promise((resolve, reject) => {
      request.onsuccess = () => resolve(request.result);
      request.onerror = () => reject(request.error);
    });
  }

  async function dbAll(name) {
    const objectStore = await store(name, 'readonly');
    return requestDone(objectStore.getAll());
  }

  async function dbPut(name, value, key) {
    const objectStore = await store(name, 'readwrite');
    return requestDone(key === undefined ? objectStore.put(value) : objectStore.put(value, key));
  }

  async function dbDelete(name, key) {
    const objectStore = await store(name, 'readwrite');
    return requestDone(objectStore.delete(key));
  }

  function defaultSettings() {
    return {
      theme: 'dark', ui_lang: 'zh', ui_style: 'fancy',
      lan_enabled: false, lan_token: '', port: 0,
      minimind_root: '手机本机引擎（内置）', python_path: '',
      task_params: {}, chat_params: {},
    };
  }

  function loadSettings() {
    if (settings) return settings;
    try {
      const saved = JSON.parse(localStorage.getItem(SETTINGS_KEY) || '{}');
      settings = { ...defaultSettings(), ...saved };
    } catch {
      settings = defaultSettings();
    }
    return settings;
  }

  function saveSettings() {
    localStorage.setItem(SETTINGS_KEY, JSON.stringify(loadSettings()));
  }

  async function init() {
    if (initPromise) return initPromise;
    initPromise = (async () => {
      loadSettings();
      try {
        if (navigator.storage && navigator.storage.persist) await navigator.storage.persist();
      } catch { /* 部分 WebView 不支持持久化申请 */ }
      const [datasets, artifacts] = await Promise.all([dbAll('datasets'), dbAll('artifacts')]);
      datasets.forEach((item) => cache.datasets.set(item.name, item));
      artifacts.forEach((item) => cache.artifacts.set(item.rel, item));
    })();
    return initPromise;
  }

  /* ------------------------------------------------------------ 数据集 */
  function detectFormat(records) {
    for (const rec of records) {
      if (!rec || typeof rec !== 'object') continue;
      if ('text' in rec) return 'pretrain';
      if ('conversations' in rec) return 'sft';
      if ('chosen' in rec && 'rejected' in rec) return 'dpo';
      if ('question' in rec && 'answer' in rec) return 'qa';
    }
    return 'unknown';
  }

  function parseRecords(text) {
    const trimmed = String(text || '').trim();
    if (!trimmed) return { records: [], bad: 0 };
    if (trimmed.startsWith('[')) {
      try {
        const arr = JSON.parse(trimmed);
        if (Array.isArray(arr)) return { records: arr.filter((item) => item && typeof item === 'object'), bad: 0 };
      } catch { /* 继续按行解析 */ }
    }
    const records = [];
    let bad = 0;
    for (const raw of trimmed.split('\n')) {
      const line = raw.trim().replace(/,$/, '');
      if (!line || line === '[' || line === ']') continue;
      try {
        const rec = JSON.parse(line);
        if (rec && typeof rec === 'object') records.push(rec);
        else bad += 1;
      } catch {
        bad += 1;
      }
    }
    return { records, bad };
  }

  function inspect(name, text) {
    const { records, bad } = parseRecords(text);
    let chars = 0;
    records.forEach((rec) => {
      if (rec.text != null) chars += String(rec.text).length;
      else if (Array.isArray(rec.conversations)) {
        rec.conversations.forEach((msg) => { chars += String((msg || {}).content || '').length; });
      } else if (rec.chosen || rec.rejected) {
        ['chosen', 'rejected'].forEach((key) => {
          (Array.isArray(rec[key]) ? rec[key] : []).forEach((msg) => {
            chars += String((msg || {}).content || '').length;
          });
        });
      }
    });
    const format = records.length ? detectFormat(records) : 'unknown';
    return {
      name, text, records: records.length, chars, bad_lines: bad, format,
      format_label: FORMAT_LABEL[format] || '未识别', size: bytesOf(text), mtime: now(),
    };
  }

  function datasetMeta(item) {
    const { text, ...rest } = item;
    return rest;
  }

  function datasetListing() {
    return [...cache.datasets.values()]
      .filter((item) => /\.(jsonl|json|jsonlines)$/i.test(item.name))
      .map(datasetMeta)
      .sort((a, b) => b.mtime - a.mtime);
  }

  async function saveDataset(name, text) {
    const unique = uniqueName(safeName(name), new Set(cache.datasets.keys()));
    const item = inspect(unique, text);
    cache.datasets.set(unique, item);
    await dbPut('datasets', item);
    return datasetMeta(item);
  }

  const TXT_EXT = /\.(txt|md|text|csv)$/i;

  function splitParagraphs(text) {
    return String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n')
      .split(/\n\s*\n/).map((block) => block.trim()).filter(Boolean);
  }

  function chunkParagraphs(paragraphs, chunkChars, overlap, minChars) {
    const chunks = [];
    let buf = '';
    const limit = Math.max(2, overlap);
    paragraphs.forEach((source) => {
      let para = source;
      while (para.length > chunkChars) {
        const room = chunkChars - buf.length;
        if (room > 0) {
          buf += para.slice(0, room);
          para = para.slice(room);
        }
        if (buf.trim().length >= minChars) chunks.push(buf.trim());
        buf = limit > 0 ? buf.slice(-limit) : '';
        if (!para) break;
      }
      if (!para) return;
      if (buf.length + para.length + 1 <= chunkChars) buf = `${buf}\n${para}`.trim();
      else {
        if (buf.trim().length >= minChars) chunks.push(buf.trim());
        buf = para;
      }
    });
    if (buf.trim().length >= minChars) chunks.push(buf.trim());
    return chunks;
  }

  const QA_Q = /^\s*(?:问|Q|q|问题|用户|Human|human|USER)\s*[:：]\s*/;
  const QA_A = /^\s*(?:答|A|a|回答|助手|Assistant|assistant|AI|ai|BOT|bot)\s*[:：]\s*/;

  function markerQA(text) {
    const pairs = [];
    let question = null;
    let answer = [];
    String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').forEach((line) => {
      if (QA_Q.test(line)) {
        if (question !== null) pairs.push([question, answer.join('\n').trim()]);
        question = line.replace(QA_Q, '').trim();
        answer = [];
      } else if (QA_A.test(line)) {
        if (question === null) return;
        answer = [line.replace(QA_A, '').trim()];
      } else if (question !== null) {
        answer.push(line);
      } else if (line.trim()) {
        question = line.trim();
      }
    });
    if (question !== null) pairs.push([question, answer.join('\n').trim()]);
    return pairs.filter(([q, a]) => q && a);
  }

  function delimiterQA(text, pairSep, qaSep) {
    const pairs = [];
    String(text).split(pairSep).forEach((block) => {
      const trimmed = block.trim();
      if (!trimmed) return;
      if (qaSep && trimmed.includes(qaSep)) {
        const index = trimmed.indexOf(qaSep);
        pairs.push([trimmed.slice(0, index).trim(), trimmed.slice(index + qaSep.length).trim()]);
      } else if (!qaSep && trimmed.includes('|||')) {
        const index = trimmed.indexOf('|||');
        pairs.push([trimmed.slice(0, index).trim(), trimmed.slice(index + 3).trim()]);
      }
    });
    return pairs.filter(([q, a]) => q && a);
  }

  function tsvQA(text) {
    const pairs = [];
    String(text).split('\n').forEach((raw) => {
      const line = raw.trim();
      if (!line || line.startsWith('#')) return;
      if (line.includes('\t')) {
        const index = line.indexOf('\t');
        pairs.push([line.slice(0, index).trim(), line.slice(index + 1).trim()]);
      } else if (line.includes(' ||| ')) {
        const index = line.indexOf(' ||| ');
        pairs.push([line.slice(0, index).trim(), line.slice(index + 7).trim()]);
      }
    });
    return pairs.filter(([q, a]) => q && a);
  }

  function toJsonl(records) {
    return records.map((rec) => JSON.stringify(rec)).join('\n') + '\n';
  }

  function convertText(text, options) {
    const opts = options || {};
    const mode = opts.mode || 'pretrain';
    let records = [];
    if (mode === 'pretrain') {
      const paragraphs = splitParagraphs(text);
      const chunkChars = Math.max(32, Number(opts.chunk_chars) || 1000);
      const overlap = Math.min(Math.max(0, Number(opts.overlap) || 0), Math.floor(chunkChars / 2));
      const minChars = Math.max(1, Number(opts.min_chars) || 50);
      records = chunkParagraphs(paragraphs, chunkChars, overlap, minChars).map((chunk) => ({ text: chunk }));
    } else if (mode === 'sft_qa') {
      records = markerQA(text).map(([q, a]) => ({ conversations: [{ role: 'user', content: q }, { role: 'assistant', content: a }] }));
    } else if (mode === 'sft_delim') {
      records = delimiterQA(text, opts.pair_sep || '\n---\n', opts.qa_sep || '')
        .map(([q, a]) => ({ conversations: [{ role: 'user', content: q }, { role: 'assistant', content: a }] }));
    } else if (mode === 'sft_tsv') {
      records = tsvQA(text).map(([q, a]) => ({ conversations: [{ role: 'user', content: q }, { role: 'assistant', content: a }] }));
    } else {
      throw new Error(`不支持的转换模式：${mode}`);
    }
    if (opts.dedupe !== false) {
      const seen = new Set();
      records = records.filter((rec) => {
        const key = JSON.stringify(rec);
        if (seen.has(key)) return false;
        seen.add(key);
        return true;
      });
    }
    if (opts.shuffle) {
      const random = seededRandom(Number(opts.seed) || 42);
      for (let i = records.length - 1; i > 0; i -= 1) {
        const j = Math.floor(random() * (i + 1));
        [records[i], records[j]] = [records[j], records[i]];
      }
    }
    if (!records.length) throw new Error('没有解析出任何样本，请检查文本格式或分隔符设置');
    return { records, preview: records.slice(0, 5), mode };
  }

  function samplePayload(kind) {
    if (kind === 'pretrain') return SAMPLE_PRETRAIN.map((text) => JSON.stringify({ text })).join('\n') + '\n';
    if (kind === 'sft') {
      return SAMPLE_SFT.map(([q, a]) => JSON.stringify({ conversations: [{ role: 'user', content: q }, { role: 'assistant', content: a }] })).join('\n') + '\n';
    }
    if (kind === 'dpo') {
      return SAMPLE_DPO.map(([q, good, bad]) => JSON.stringify({
        chosen: [{ role: 'user', content: q }, { role: 'assistant', content: good }],
        rejected: [{ role: 'user', content: q }, { role: 'assistant', content: bad }],
      })).join('\n') + '\n';
    }
    if (kind === 'txt') return SAMPLE_TEXT;
    throw new Error(`未知的示例类型：${kind}`);
  }

  /* ------------------------------------------------------------ 在线数据集 */
  const GITHUB_REPO = 'lcz-ok/minimind-pro';
  const GITHUB_BASE = `https://raw.githubusercontent.com/${GITHUB_REPO}/datasets-v1`;
  const GITHUB_MIRROR = `https://cdn.jsdelivr.net/gh/${GITHUB_REPO}@datasets-v1`;
  const MODELSCOPE_BASE = 'https://www.modelscope.cn/datasets/gongjy/minimind_dataset/resolve/master';

  const ONLINE_GITHUB = [
    {
      id: 'pretrain', key: 'gh_pretrain', label_zh: '预训练语料', label_en: 'Pre-training corpus',
      task: 'pretrain', records: 120000,
      description_zh: '12 万条中文语料，从零学习语言规律', description_en: '120k Chinese records for training from scratch',
    },
    {
      id: 'sft', key: 'gh_sft', label_zh: '对话微调数据', label_en: 'Instruction-tuning data',
      task: 'sft', records: 12000,
      description_zh: '1.2 万条多轮问答，教会模型按指令回答', description_en: '12k multi-turn dialogues for instruction tuning',
    },
    {
      id: 'lora', key: 'gh_lora', label_zh: 'LoRA 风格数据', label_en: 'LoRA style data',
      task: 'lora', records: 12000,
      description_zh: '1.2 万条风格样本，低成本定制说话方式', description_en: '12k style samples for low-cost LoRA tuning',
    },
    {
      id: 'dpo', key: 'gh_dpo', label_zh: 'DPO 偏好数据', label_en: 'DPO preference data',
      task: 'dpo', records: 12000,
      description_zh: '1.2 万条“好回答 / 坏回答”偏好对', description_en: '12k chosen / rejected preference pairs',
    },
  ].map((item) => ({
    ...item,
    url: `${GITHUB_BASE}/${item.id}.jsonl.gz`,
    mirror: `${GITHUB_MIRROR}/${item.id}.jsonl.gz`,
  }));

  const ONLINE_MODELSCOPE = [
    {
      id: 'pretrain_t2t_mini', key: 'ms_pretrain', file: 'pretrain_t2t_mini.jsonl',
      label_zh: '预训练语料 Mini（原版）', label_en: 'Pre-train Mini (official)',
      task: 'pretrain', size: 1241043656,
      description_zh: '原版作者的精简预训练数据，只读取前 N 条', description_en: 'Official compact pre-training data; only the first N rows are read',
    },
    {
      id: 'sft_t2t_mini', key: 'ms_sft', file: 'sft_t2t_mini.jsonl',
      label_zh: '对话微调 Mini（原版）', label_en: 'SFT Mini (official)',
      task: 'sft', size: 1739201170,
      description_zh: '原版作者的精简对话数据，只读取前 N 条', description_en: 'Official compact SFT data; only the first N rows are read',
    },
    {
      id: 'dpo', key: 'ms_dpo', file: 'dpo.jsonl',
      label_zh: 'DPO 偏好数据（原版）', label_en: 'DPO preference data (official)',
      task: 'dpo', size: 53653322,
      description_zh: '原版偏好对齐数据，约 53 MB', description_en: 'Official preference pairs, about 53 MB',
    },
    {
      id: 'lora_identity', key: 'ms_lora_identity', file: 'lora_identity.jsonl',
      label_zh: 'LoRA 身份数据（原版）', label_en: 'LoRA identity data (official)',
      task: 'sft', size: 22698,
      description_zh: '教模型认识自己的身份，体积很小', description_en: 'Teaches the model its identity; tiny file',
    },
    {
      id: 'lora_exam', key: 'ms_lora_exam', file: 'lora_exam.jsonl',
      label_zh: 'LoRA 考试数据（原版）', label_en: 'LoRA exam data (official)',
      task: 'sft', size: 24650716,
      description_zh: '原版考试题库对话，约 24 MB', description_en: 'Official exam dialogues, about 24 MB',
    },
  ];

  const NET_TOPICS = [
    { id: 'code', label_zh: '代码', label_en: 'Code', query_gh: 'language:Python stars:>1000', query_other: 'Python', exts: ['.py', '.js', '.ts', '.java', '.c', '.cpp', '.go', '.rs', '.md'] },
    { id: 'web', label_zh: '前端', label_en: 'Frontend', query_gh: 'language:JavaScript stars:>2000', query_other: 'JavaScript', exts: ['.js', '.ts', '.jsx', '.tsx', '.css', '.html', '.md'] },
    { id: 'ai', label_zh: '人工智能', label_en: 'AI', query_gh: 'machine learning stars:>1000', query_other: '机器学习', exts: ['.py', '.md', '.ipynb'] },
    { id: 'docs', label_zh: '文档', label_en: 'Documentation', query_gh: 'documentation stars:>2000', query_other: '文档', exts: ['.md', '.rst', '.txt'] },
    { id: 'math', label_zh: '数学', label_en: 'Math', query_gh: 'math language:Python stars:>300', query_other: '数学', exts: ['.py', '.md'] },
    { id: 'custom', label_zh: '自定义关键词', label_en: 'Custom keywords', query_gh: '', query_other: '', exts: ['.py', '.md', '.txt'] },
  ];

  function onlineCatalog() {
    return {
      github: ONLINE_GITHUB.map((item) => ({ ...item })),
      modelscope: ONLINE_MODELSCOPE.map((item) => ({ ...item })),
      network_topics: NET_TOPICS.map((item) => ({ ...item })),
    };
  }

  /* ------------------------------------------------------------ 网络工具 */
  async function fetchLimited(url, options) {
    const opts = options || {};
    const maxBytes = opts.maxBytes || 600000;
    const controller = new AbortController();
    const timer = setTimeout(() => controller.abort(), opts.timeout || 30000);
    try {
      const res = await fetch(url, { signal: controller.signal, headers: opts.headers });
      if (!res.ok) {
        let detail = '';
        try {
          const body = await res.text();
          const parsed = JSON.parse(body);
          detail = parsed.message || parsed.error_message || parsed.error || '';
        } catch { /* 非 JSON 错误体 */ }
        const err = new Error(`HTTP ${res.status}${detail ? ` · ${String(detail).slice(0, 120)}` : ''}`);
        err.status = res.status;
        throw err;
      }
      const reader = res.body.getReader();
      const chunks = [];
      let total = 0;
      while (total < maxBytes) {
        const { done, value } = await reader.read();
        if (done) break;
        const view = value.length > maxBytes - total ? value.subarray(0, maxBytes - total) : value;
        chunks.push(view);
        total += view.length;
      }
      try { await reader.cancel(); } catch { /* 读完即可 */ }
      const merged = new Uint8Array(total);
      let offset = 0;
      chunks.forEach((chunk) => { merged.set(chunk, offset); offset += chunk.length; });
      return new TextDecoder('utf-8').decode(merged);
    } finally {
      clearTimeout(timer);
    }
  }

  async function fetchJson(url, options) {
    return JSON.parse(await fetchLimited(url, options));
  }

  function decodeBase64(text) {
    const clean = String(text || '').replace(/\s+/g, '');
    const binary = atob(clean);
    const bytes = new Uint8Array(binary.length);
    for (let i = 0; i < binary.length; i += 1) bytes[i] = binary.charCodeAt(i);
    return new TextDecoder('utf-8').decode(bytes);
  }

  function parseJsonLines(text, wanted) {
    const lines = [];
    String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').forEach((raw) => {
      if (lines.length >= wanted) return;
      const line = raw.trim();
      if (!line || line[0] === '[' || line[0] === ',') return;
      try { JSON.parse(line); } catch { return; }
      lines.push(line);
    });
    return lines;
  }

  function repeatLines(lines, wanted) {
    const unique = lines.length;
    if (!unique) return [];
    if (wanted <= unique) return lines.slice(0, wanted);
    const out = lines.slice();
    for (let i = unique; i < wanted; i += 1) out.push(lines[i % unique]);
    return out;
  }

  async function gunzipLines(url, wanted) {
    if (typeof DecompressionStream !== 'function') {
      throw new Error('当前系统不支持在线解压，请先在应用商店更新 Android System WebView');
    }
    const res = await fetch(url);
    if (!res.ok) throw new Error(`下载失败（HTTP ${res.status}）`);
    const reader = res.body.pipeThrough(new DecompressionStream('gzip')).getReader();
    const decoder = new TextDecoder('utf-8');
    const lines = [];
    let buf = '';
    try {
      while (lines.length < wanted) {
        const { done, value } = await reader.read();
        if (done) break;
        buf += decoder.decode(value, { stream: true });
        let index = buf.indexOf('\n');
        while (index >= 0) {
          const line = buf.slice(0, index).trim();
          buf = buf.slice(index + 1);
          if (line) {
            try { JSON.parse(line); lines.push(line); } catch { /* 跳过坏行 */ }
          }
          if (lines.length >= wanted) break;
          index = buf.indexOf('\n');
        }
      }
    } finally {
      try { await reader.cancel(); } catch { /* 已读完 */ }
    }
    return lines;
  }

  async function downloadOnline(source, id, count) {
    const wanted = Math.max(1, Math.min(200000, Number(count) || 10000));
    if (source === 'github') {
      const dataset = ONLINE_GITHUB.find((item) => item.id === id);
      if (!dataset) throw new Error('在线数据集不存在');
      let lines = [];
      let lastError = null;
      for (const url of [dataset.url, dataset.mirror]) {
        try {
          lines = await gunzipLines(url, wanted);
          if (lines.length) break;
        } catch (err) {
          lastError = err;
        }
      }
      if (!lines.length && lastError) throw lastError;
      const unique = lines.length;
      if (!unique) throw new Error('下载到的数据集为空，请稍后重试');
      const saved = await saveDataset(`github_${dataset.id}_${wanted}.jsonl`, repeatLines(lines, wanted).join('\n') + '\n');
      return {
        ...saved, online: true, source, source_id: dataset.id,
        requested: wanted, unique, repeats: Math.max(0, wanted - unique),
      };
    }
    if (source === 'modelscope') {
      const dataset = ONLINE_MODELSCOPE.find((item) => item.id === id);
      if (!dataset) throw new Error('魔塔数据集不存在');
      const budget = Math.max(8 * 1024 * 1024, Math.min(64 * 1024 * 1024, wanted * 4096));
      const text = await fetchLimited(`${MODELSCOPE_BASE}/${encodeURIComponent(dataset.file)}`, {
        maxBytes: budget, timeout: 90000,
      });
      const lines = parseJsonLines(text, wanted);
      const unique = lines.length;
      if (!unique) throw new Error('魔塔社区返回的数据无法解析，请稍后重试');
      const base = dataset.file.replace(/\.[^.]+$/, '');
      const saved = await saveDataset(`modelscope_${base}_${wanted}.jsonl`, repeatLines(lines, wanted).join('\n') + '\n');
      return {
        ...saved, online: true, source, source_id: dataset.id,
        requested: wanted, unique, repeats: Math.max(0, wanted - unique),
      };
    }
    throw new Error('未知的数据来源');
  }

  function netPickFiles(listing, exts, limit) {
    if (!Array.isArray(listing)) return [];
    const picked = listing.filter((item) => {
      if (!item || item.type !== 'file' || typeof item.name !== 'string') return false;
      if (!exts.some((ext) => item.name.toLowerCase().endsWith(ext))) return false;
      return item.size == null || Number(item.size) <= 200000;
    });
    return limit > 0 ? picked.slice(0, limit) : picked;
  }

  function netChunks(text) {
    const size = 1000;
    const minChars = 120;
    const chunks = [];
    let buf = '';
    String(text).replace(/\r\n/g, '\n').replace(/\r/g, '\n').split('\n').forEach((raw) => {
      let line = raw.trim();
      if (!line) {
        if (buf.length >= minChars) { chunks.push(buf.trim()); buf = ''; }
        return;
      }
      if (line.length > size) line = line.slice(0, size);
      if (buf.length + line.length + 1 > size) {
        if (buf.length >= minChars) chunks.push(buf.trim());
        buf = line;
      } else {
        buf = buf ? `${buf}\n${line}` : line;
      }
    });
    if (buf.length >= minChars) chunks.push(buf.trim());
    return chunks;
  }

  function makeRepoBudget(count) {
    const total = Math.max(1, Math.min(30, Math.trunc(Number(count) || 3)));
    const started = Date.now();
    const deadline = started + 60000 + total * 30000;
    return {
      count: total,
      left: total,
      browsed: 0,
      started,
      take() { return this.left > 0 && !this.timedOut(); },
      done() { if (this.left > 0) this.left -= 1; this.browsed += 1; },
      timedOut() { return Date.now() >= deadline; },
      timeout(fallback = 30000) {
        const remaining = deadline - Date.now();
        if (remaining <= 0) throw new Error('浏览超时，已保存当前结果');
        return Math.min(fallback, remaining);
      },
    };
  }

  async function githubTexts(topic, query, budget, perRepo = 0) {
    const perPage = Math.max(3, Math.min(30, budget.left));
    const data = await fetchJson(`https://api.github.com/search/repositories?q=${encodeURIComponent(query)}&sort=stars&order=desc&per_page=${perPage}`,
      { maxBytes: 600000, headers: { Accept: 'application/vnd.github+json' }, timeout: budget.timeout() });
    const repos = (data.items || []).slice(0, budget.left)
      .map((item) => ({ path: item.full_name, branch: item.default_branch || 'main' }));
    const files = [];
    let lastError = '';
    for (const repo of repos) {
      if (!budget.take()) break;
      let listing;
      try {
        listing = await fetchJson(`https://api.github.com/repos/${repo.path}/contents?ref=${encodeURIComponent(repo.branch)}`,
          { maxBytes: 900000, headers: { Accept: 'application/vnd.github+json' }, timeout: budget.timeout() });
      } catch (err) {
        lastError = String(err.message || err);
        continue;
      }
      budget.done();
      for (const item of netPickFiles(listing, topic.exts, perRepo)) {
        try {
          if (!item.download_url) continue;
          const text = await fetchLimited(item.download_url, { maxBytes: 120000, timeout: budget.timeout(20000) });
          if (text.trim()) files.push({ path: item.path || item.name || repo.path, text });
        } catch (err) {
          lastError = String(err.message || err);
        }
      }
      if (!budget.left) break;
    }
    return { repos, files, error: lastError };
  }

  async function gitcodeTexts(topic, query, budget, perRepo = 0) {
    const data = await fetchJson(`https://api.atomgit.com/api/v5/search?type=repo&q=${encodeURIComponent(query)}&p=1&per_page=20`,
      { maxBytes: 900000, timeout: budget.timeout() });
    const repos = (data.content || [])
      .filter((item) => item && item.path_with_namespace && item.project_type !== 'gh_mirrors')
      .slice(0, budget.left)
      .map((item) => ({ path: item.path_with_namespace, branch: item.default_branches || 'master' }));
    const files = [];
    let lastError = '';
    for (const repo of repos) {
      if (!budget.take()) break;
      const branch = encodeURIComponent(repo.branch);
      let listing;
      try {
        listing = await fetchJson(`https://api.gitcode.com/api/v5/repos/${repo.path}/contents/?ref=${branch}`,
          { maxBytes: 900000, timeout: budget.timeout() });
      } catch (err) {
        lastError = String(err.message || err);
        continue;
      }
      budget.done();
      for (const item of netPickFiles(listing, topic.exts, perRepo)) {
        try {
          const file = await fetchJson(`https://api.gitcode.com/api/v5/repos/${repo.path}/contents/${encodeURIComponent(item.path)}?ref=${branch}`,
            { maxBytes: 500000, timeout: budget.timeout() });
          const text = decodeBase64(file.content);
          if (text.trim()) files.push({ path: item.path || item.name || repo.path, text });
        } catch (err) {
          lastError = String(err.message || err);
        }
      }
      if (!budget.left) break;
    }
    return { repos, files, error: lastError };
  }

  async function giteeTexts(topic, query, budget, perRepo = 0) {
    const perPage = Math.max(3, Math.min(30, budget.left));
    const data = await fetchJson(`https://gitee.com/api/v5/search/repositories?q=${encodeURIComponent(query)}&sort=stars_count&order=desc&per_page=${perPage}`,
      { maxBytes: 600000, timeout: budget.timeout() });
    const repos = (Array.isArray(data) ? data : [])
      .filter((item) => item && item.full_name)
      .slice(0, budget.left)
      .map((item) => ({ path: item.full_name, branch: item.default_branch || 'master' }));
    const files = [];
    let lastError = '';
    for (const repo of repos) {
      if (!budget.take()) break;
      const branch = encodeURIComponent(repo.branch);
      let listing;
      try {
        listing = await fetchJson(`https://gitee.com/api/v5/repos/${repo.path}/contents/?ref=${branch}`,
          { maxBytes: 900000, timeout: budget.timeout() });
      } catch (err) {
        lastError = String(err.message || err);
        continue;
      }
      budget.done();
      for (const item of netPickFiles(listing, topic.exts, perRepo)) {
        try {
          const file = await fetchJson(`https://gitee.com/api/v5/repos/${repo.path}/contents/${encodeURIComponent(item.path)}?ref=${branch}`,
            { maxBytes: 500000, timeout: budget.timeout() });
          const text = decodeBase64(file.content);
          if (text.trim()) files.push({ path: item.path || item.name || repo.path, text });
        } catch (err) {
          lastError = String(err.message || err);
        }
      }
      if (!budget.left) break;
    }
    return { repos, files, error: lastError };
  }

  async function networkFetch(payload) {
    const body = payload || {};
    const topic = NET_TOPICS.find((item) => item.id === body.topic) || NET_TOPICS[0];
    const task = String(body.task || '').toLowerCase() === 'sft' ? 'sft' : 'pretrain';
    const keyword = String(body.keyword || '').replace(/\s+/g, ' ').trim().slice(0, 80);
    const limit = Math.max(50, Math.min(200000, Number(body.limit) || 200000));
    const budget = makeRepoBudget(body.count || 3);
    const sources = Array.isArray(body.sources) && body.sources.length ? body.sources : ['github', 'gitcode', 'gitee'];
    const query = keyword || topic.query_gh || 'stars:>1000';
    const otherQuery = keyword || topic.query_other || query;
    const handlers = {
      github: { label: 'GitHub', run: () => githubTexts(topic, query, budget) },
      gitcode: { label: 'GitCode', run: () => gitcodeTexts(topic, otherQuery, budget) },
      gitee: { label: 'Gitee', run: () => giteeTexts(topic, otherQuery, budget) },
    };
    const statuses = [];
    const records = [];
    const seen = new Set();
    let charsTotal = 0;
    for (const name of sources) {
      if (!budget.take()) break;
      const handler = handlers[name];
      if (!handler) continue;
      const before = budget.browsed;
      try {
        const { repos, files, error } = await handler.run();
        const used = budget.browsed - before;
        if (!files.length) {
          let message = '没有搜到匹配的仓库';
          if (error && (/429/.test(error) || /403/.test(error))) message = '接口限流，请稍后再试';
          else if (repos.length) message = '仓库里没有可读取的文本文件';
          statuses.push({
            id: name, label: handler.label, status: 'empty', files: 0, chars: 0, message,
          });
          continue;
        }
        let added = 0;
        const chars = files.reduce((sum, entry) => sum + entry.text.length, 0);
        for (const entry of files) {
          for (const chunk of netChunks(entry.text)) {
            if (seen.has(chunk)) continue;
            seen.add(chunk);
            records.push(task === 'sft'
              ? { conversations: [
                { role: 'user', content: `请阅读 ${entry.path || '这段内容'} 并说明它的内容与用途。` },
                { role: 'assistant', content: chunk },
              ] }
              : { text: chunk });
            charsTotal += chunk.length;
            added += 1;
            if (records.length >= limit) break;
          }
          if (records.length >= limit) break;
        }
        statuses.push({
          id: name, label: handler.label, status: 'ok',
          files: files.length, chars,
          message: `${used} 个仓库 · ${files.length} 个文件 · 新增 ${added} 条`,
        });
        if (!budget.left) break;
      } catch (err) {
        let message = String(err.message || err);
        if (err.status === 403 && name === 'github') message = 'GitHub 接口限流，请稍后再试';
        else if (err.status === 429) message = '请求过于频繁，被来源限流';
        statuses.push({ id: name, label: handler.label, status: 'error', files: 0, chars: 0, message: message.slice(0, 160) });
      }
    }
    if (!records.length) {
      const detail = statuses.map((item) => `${item.label}：${item.message}`).join('；');
      const prefix = budget.timedOut() ? '浏览超时，已保留当前结果。' : (!budget.left ? '已完成设定的仓库浏览数量。' : '');
      throw new Error(`没有抓取到可用文本。${prefix}${detail}`);
    }
    const saved = await saveDataset(`network_${task}_${topic.id}_${records.length}.jsonl`, toJsonl(records));
    return {
      ...saved, network: true, task, topic: topic.id, keyword,
      sources: statuses, records: records.length, chars: charsTotal,
      repo_count: budget.count, repos_browsed: budget.browsed, max_rows: limit,
      timed_out: budget.timedOut(),
      elapsed_seconds: Math.round((Date.now() - budget.started) / 100) / 10,
    };
  }

  /* ------------------------------------------------------------ 模型与训练 */
  const TAG_LABEL = { pretrain: '预训练权重', full_sft: 'SFT 权重', lora: 'LoRA 权重', dpo: 'DPO 权重', rlhf: 'RLHF 权重', checkpoint: '训练断点', other: '权重文件' };

  const RUN = {
    status: 'idle', task: '', started: 0, ended: 0, metrics: [], logs: [], seq: 0,
    progress: { epoch: 0, epochs: 0, step: 0, iters: 0, percent: 0 },
    hint: '', cmd: [], timer: null, stopRequested: false, model: null, tokensSeen: 0,
  };

  function templateList() {
    return TEMPLATES.map((tpl) => ({
      id: tpl.id, label: tpl.label, tagline: tpl.tagline, save_weight: tpl.save_weight,
      params: [MAX_RECORDS_PARAM, ...tpl.params].map((p) => ({
        ...p,
        default: tpl.overrides && p.key in tpl.overrides ? tpl.overrides[p.key] : p.default,
      })),
    }));
  }

  function templateOf(task) {
    return TEMPLATES.find((item) => item.id === task) || TEMPLATES[0];
  }

  function mergedParams(task, params) {
    const tpl = templateOf(task);
    const merged = {};
    tpl.params.forEach((p) => { merged[p.key] = p.default; });
    Object.assign(merged, tpl.overrides || {}, params || {});
    return merged;
  }

  function appendLog(text) {
    RUN.seq += 1;
    RUN.logs.push({ seq: RUN.seq, t: now(), text });
    if (RUN.logs.length > 2000) RUN.logs = RUN.logs.slice(-2000);
  }

  function conversationsText(conversations) {
    return (conversations || [])
      .map((msg) => `<|${(msg || {}).role || 'user'}|>${(msg || {}).content || ''}\n`)
      .join('');
  }

  function buildCorpus(records, task) {
    const chunks = [];
    const qa = [];
    const negatives = [];
    records.forEach((rec) => {
      if (rec.text != null) {
        chunks.push(`<|text|>${rec.text}\n`);
        return;
      }
      if (Array.isArray(rec.conversations)) {
        chunks.push(conversationsText(rec.conversations));
        for (let i = 0; i < rec.conversations.length - 1; i += 1) {
          const a = rec.conversations[i] || {};
          const b = rec.conversations[i + 1] || {};
          if (a.role === 'user' && b.role === 'assistant' && a.content && b.content) {
            qa.push([String(a.content), String(b.content)]);
          }
        }
      }
      if (Array.isArray(rec.chosen)) {
        chunks.push(conversationsText(rec.chosen));
        for (let i = 0; i < rec.chosen.length - 1; i += 1) {
          const a = rec.chosen[i] || {};
          const b = rec.chosen[i + 1] || {};
          if (a.role === 'user' && b.role === 'assistant' && a.content && b.content) {
            qa.push([String(a.content), String(b.content)]);
          }
        }
      }
      if (Array.isArray(rec.rejected) && task === 'dpo') {
        negatives.push(conversationsText(rec.rejected));
      }
    });
    return { text: chunks.join(''), qa, negatives: negatives.join('') };
  }

  function makeModel(corpusText) {
    const freq = new Map();
    Array.from(corpusText).forEach((ch) => freq.set(ch, (freq.get(ch) || 0) + 1));
    const vocab = [...freq.entries()].sort((a, b) => b[1] - a[1]).slice(0, 256).map(([ch]) => ch);
    const index = new Map(vocab.map((ch, i) => [ch, i]));
    const dim = vocab.length > 96 ? 16 : 24;
    const ctx = 6;
    const hidden = vocab.length > 96 ? 64 : 96;
    const V = vocab.length;
    const random = seededRandom(42);
    const E = new Float32Array(V * dim);
    const W1 = new Float32Array(ctx * dim * hidden);
    const b1 = new Float32Array(hidden);
    const W2 = new Float32Array(hidden * V);
    const b2 = new Float32Array(V);
    for (let i = 0; i < E.length; i += 1) E[i] = gauss(random) * 0.08;
    for (let i = 0; i < W1.length; i += 1) W1[i] = gauss(random) / Math.sqrt(ctx * dim);
    for (let i = 0; i < W2.length; i += 1) W2[i] = gauss(random) / Math.sqrt(hidden);
    return {
      vocab, index, dim, ctx, hidden, E, W1, b1, W2, b2,
      x: new Float32Array(ctx * dim), h: new Float32Array(hidden),
      logits: new Float32Array(V), probs: new Float32Array(V),
      dh: new Float32Array(hidden), dl: new Float32Array(V),
      gE: new Float32Array(E.length), gW1: new Float32Array(W1.length), gb1: new Float32Array(hidden),
      gW2: new Float32Array(W2.length), gb2: new Float32Array(V),
      mE: new Float32Array(E.length), vE: new Float32Array(E.length),
      mW1: new Float32Array(W1.length), vW1: new Float32Array(W1.length),
      mb1: new Float32Array(hidden), vb1: new Float32Array(hidden),
      mW2: new Float32Array(W2.length), vW2: new Float32Array(W2.length),
      mb2: new Float32Array(V), vb2: new Float32Array(V),
      adam: 0, gradNorm: 0, loss: 0,
    };
  }

  function encodeIds(text, model, limit) {
    const size = Math.min(text.length, limit);
    const ids = new Int32Array(size);
    let count = 0;
    for (let i = 0; i < size; i += 1) {
      const id = model.index.get(text[i]);
      if (id != null) ids[count++] = id;
    }
    return ids.subarray(0, count);
  }

  function sampleSequences(corpusText, corpus, task) {
    // 词表从语料前 24 万字符统计，训练样本则在全部语料中随机抽取
    const model = makeModel(corpusText.slice(0, 240000));
    const ids = encodeIds(corpusText, model, 4000000);
    let negativeIds = new Int32Array(0);
    if (task === 'dpo' && corpus.negatives) {
      negativeIds = encodeIds(corpus.negatives, model, 1500000);
    }
    return { model, ids, negativeIds };
  }

  function forward(model, ctxIds) {
    const { dim, ctx, hidden, vocab, E, W1, b1, W2, b2, x, h, logits, probs } = model;
    const n = ctx * dim;
    const V = vocab.length;
    for (let c = 0; c < ctx; c += 1) {
      const base = ctxIds[c] * dim;
      const off = c * dim;
      for (let d = 0; d < dim; d += 1) x[off + d] = E[base + d];
    }
    for (let k = 0; k < hidden; k += 1) {
      let sum = b1[k];
      for (let i = 0; i < n; i += 1) sum += x[i] * W1[i * hidden + k];
      h[k] = Math.tanh(sum);
    }
    let max = -Infinity;
    for (let v = 0; v < V; v += 1) {
      let sum = b2[v];
      for (let k = 0; k < hidden; k += 1) sum += h[k] * W2[k * V + v];
      logits[v] = sum;
      if (sum > max) max = sum;
    }
    let total = 0;
    for (let v = 0; v < V; v += 1) {
      const e = Math.exp(logits[v] - max);
      probs[v] = e;
      total += e;
    }
    for (let v = 0; v < V; v += 1) probs[v] /= total;
  }

  function backward(model, ctxIds, target, weight) {
    const { dim, ctx, hidden, vocab, E, W1, W2, x, h, probs, dh, dl, gE, gW1, gb1, gW2, gb2 } = model;
    const n = ctx * dim;
    const V = vocab.length;
    for (let v = 0; v < V; v += 1) dl[v] = probs[v] * weight;
    dl[target] -= weight;
    for (let v = 0; v < V; v += 1) gb2[v] += dl[v];
    for (let k = 0; k < hidden; k += 1) {
      const hv = h[k];
      const row = k * V;
      for (let v = 0; v < V; v += 1) gW2[row + v] += hv * dl[v];
    }
    for (let k = 0; k < hidden; k += 1) {
      let sum = 0;
      const row = k * V;
      for (let v = 0; v < V; v += 1) sum += W2[row + v] * dl[v];
      dh[k] = sum * (1 - h[k] * h[k]);
      gb1[k] += dh[k];
    }
    for (let i = 0; i < n; i += 1) {
      const xi = x[i];
      for (let k = 0; k < hidden; k += 1) gW1[i * hidden + k] += xi * dh[k];
    }
    for (let c = 0; c < ctx; c += 1) {
      const base = ctxIds[c] * dim;
      const off = c * dim;
      for (let d = 0; d < dim; d += 1) {
        let sum = 0;
        for (let k = 0; k < hidden; k += 1) sum += W1[(off + d) * hidden + k] * dh[k];
        gE[base + d] += sum;
      }
    }
  }

  function applyAdam(model, lr) {
    const beta1 = 0.9;
    const beta2 = 0.999;
    const eps = 1e-8;
    model.adam += 1;
    const t = model.adam;
    const c1 = 1 - Math.pow(beta1, t);
    const c2 = 1 - Math.pow(beta2, t);
    const update = (param, grad, m, v) => {
      for (let i = 0; i < param.length; i += 1) {
        const g = grad[i];
        m[i] = beta1 * m[i] + (1 - beta1) * g;
        v[i] = beta2 * v[i] + (1 - beta2) * g * g;
        param[i] -= lr * (m[i] / c1) / (Math.sqrt(v[i] / c2) + eps);
        grad[i] = 0;
      }
    };
    update(model.E, model.gE, model.mE, model.vE);
    update(model.W1, model.gW1, model.mW1, model.vW1);
    update(model.b1, model.gb1, model.mb1, model.vb1);
    update(model.W2, model.gW2, model.mW2, model.vW2);
    update(model.b2, model.gb2, model.mb2, model.vb2);
  }

  function clipGradients(model, clip) {
    const arrays = [model.gE, model.gW1, model.gb1, model.gW2, model.gb2];
    let total = 0;
    arrays.forEach((arr) => {
      for (let i = 0; i < arr.length; i += 1) total += arr[i] * arr[i];
    });
    const norm = Math.sqrt(total);
    model.gradNorm = norm;
    if (clip > 0 && norm > clip) {
      const scale = clip / norm;
      arrays.forEach((arr) => { for (let i = 0; i < arr.length; i += 1) arr[i] *= scale; });
    }
  }

  function packModel(model, extra) {
    const payload = {
      format: 'minimind-pro-local-model',
      version: 1,
      task: extra.task,
      vocab: model.vocab.join(''),
      dim: model.dim,
      ctx: model.ctx,
      hidden: model.hidden,
      weights: {
        E: packFloats(model.E), W1: packFloats(model.W1), b1: packFloats(model.b1),
        W2: packFloats(model.W2), b2: packFloats(model.b2),
      },
      qa: extra.qa || [],
      trained: extra.trained || 0,
      loss: extra.loss || 0,
      created: now(),
    };
    return payload;
  }

  function unpackModel(payload) {
    if (!payload || payload.format !== 'minimind-pro-local-model') throw new Error('这个权重不是手机本机模型');
    const vocab = Array.from(payload.vocab || '');
    const model = {
      vocab, index: new Map(vocab.map((ch, i) => [ch, i])),
      dim: payload.dim, ctx: payload.ctx, hidden: payload.hidden,
      E: unpackFloats(payload.weights.E), W1: unpackFloats(payload.weights.W1),
      b1: unpackFloats(payload.weights.b1), W2: unpackFloats(payload.weights.W2),
      b2: unpackFloats(payload.weights.b2),
      x: new Float32Array(payload.ctx * payload.dim), h: new Float32Array(payload.hidden),
      logits: new Float32Array(vocab.length), probs: new Float32Array(vocab.length),
      qa: payload.qa || [],
    };
    return model;
  }

  function artifactTag(name) {
    const probe = String(name).toLowerCase();
    if (probe.startsWith('checkpoint')) return 'checkpoint';
    const key = Object.keys(TAG_LABEL).find((tag) => probe.startsWith(tag));
    return key || 'other';
  }

  function artifactMeta(record) {
    const { payload, qa, ...rest } = record;
    return rest;
  }

  function artifactListing() {
    return [...cache.artifacts.values()]
      .map(artifactMeta)
      .sort((a, b) => b.mtime - a.mtime);
  }

  function saveArtifact(task, model, extra) {
    const hidden = model.hidden;
    const group = extra.group || '模型输出';
    const name = extra.name || `${task === 'sft' ? 'full_sft' : task}_${hidden}.json`;
    const rel = `${extra.folder || 'out'}/${name}`;
    const payload = packModel(model, { task, qa: extra.qa, trained: extra.trained, loss: extra.loss });
    const text = JSON.stringify(payload);
    const tag = artifactTag(name);
    const record = {
      rel, name, group,
      size: bytesOf(text),
      mtime: now(),
      tag,
      tag_label: TAG_LABEL[tag] || TAG_LABEL.other,
      hidden_size: hidden,
      downloadable: true,
      payload: text,
      qa: extra.qa || [],
    };
    cache.artifacts.set(rel, record);
    dbPut('artifacts', record).catch(() => {});
    return artifactMeta(record);
  }

  async function trainingStart(task, params) {
    if (RUN.status === 'running' || RUN.status === 'stopping') throw new Error('已有训练任务在运行，请先停止');
    const dataName = String(params.data_path || '').split('/').pop();
    const dataset = cache.datasets.get(dataName);
    if (!dataName) throw new Error('请先选择训练数据');
    if (!dataset) throw new Error('训练数据不存在，请重新选择数据集');
    const tpl = templateOf(task);
    const merged = mergedParams(task, params);
    const { records } = parseRecords(dataset.text);
    if (!records.length) throw new Error('训练数据无法读取：请检查是否为 JSONL 格式');
    const wanted = Math.max(1, Math.min(200000, Number(merged.max_records) || records.length));
    const unique = records.length;
    let useRecords;
    if (wanted <= unique) {
      useRecords = records.slice(0, wanted);
    } else {
      useRecords = new Array(wanted);
      for (let i = 0; i < wanted; i += 1) useRecords[i] = records[i % unique];
    }
    const repeats = Math.max(0, wanted - unique);
    const corpus = buildCorpus(useRecords, task);
    if (corpus.text.length < 40) throw new Error('有效文本太少，建议至少 40 个字符');
    const sampled = sampleSequences(corpus.text, corpus, task);
    if (sampled.ids.length < 8) throw new Error('有效训练样本太少，换一个更大的数据集');

    const epochs = Math.max(1, Math.min(100, Number(merged.epochs) || 1));
    const batch = Math.max(1, Math.min(16, Number(merged.batch_size) || 8));
    const lr = Math.max(1e-5, Math.min(0.05, Number(merged.learning_rate) || 5e-4));
    const stepsPerEpoch = Math.max(1, Math.ceil(sampled.ids.length / batch));
    const totalSteps = Math.min(1200, stepsPerEpoch * epochs);
    const logEvery = Math.max(1, Math.min(50, Number(merged.log_interval) || 100, totalSteps));

    Object.assign(RUN, {
      status: 'running', task, started: now(), ended: 0, metrics: [], logs: [], seq: 0,
      hint: '', stopRequested: false, model: sampled.model, tokensSeen: 0,
      progress: { epoch: 1, epochs, step: 0, iters: totalSteps, percent: 0 },
      cmd: ['手机本机引擎', '--task', task, '--data', dataset.name, '--max_records', String(wanted), '--epochs', String(epochs)],
    });
    const saveEvery = Math.max(20, Math.min(Number(merged.save_interval) || 1000, Math.max(20, Math.floor(totalSteps / 2))));
    appendLog(`$ 本机训练 · ${tpl.label} · ${dataset.name}`);
    appendLog(`训练条数：${wanted} 条（数据集共 ${unique} 条${repeats ? `，重复采样 ${repeats} 条` : '，无重复'}）`);
    appendLog(`设备：手机 CPU · 词表 ${sampled.model.vocab.length} 字符 · 上下文 ${sampled.model.ctx} · 隐藏层 ${sampled.model.hidden}`);
    appendLog('提示：所有训练数据与权重都留在手机本地，不会上传云端。');

    if (RUN.timer) clearTimeout(RUN.timer);
    const state = { step: 0, seen: 0, loss: 0, lastLog: 0, lastSave: 0 };
    RUN.state = state;
    RUN.qa = corpus.qa;
    const ctxBuf = new Array(sampled.model.ctx);
    const pickSample = (negative) => {
      const pool = negative ? sampled.negativeIds : sampled.ids;
      const pos = sampled.model.ctx + Math.floor(Math.random() * (pool.length - sampled.model.ctx));
      for (let c = 0; c < sampled.model.ctx; c += 1) ctxBuf[c] = pool[pos - sampled.model.ctx + c];
      return pool[pos];
    };
    const pump = () => {
      if (RUN.status !== 'running') return;
      const deadline = performance.now() + 14;
      let guard = 0;
      while (state.step < totalSteps && performance.now() < deadline && guard < 400) {
        guard += 1;
        let batchLoss = 0;
        for (let b = 0; b < batch; b += 1) {
          const isNegative = task === 'dpo' && sampled.negativeIds.length && Math.random() < 0.35;
          const target = pickSample(isNegative);
          forward(sampled.model, ctxBuf);
          batchLoss += -Math.log(Math.max(sampled.model.probs[target], 1e-9));
          backward(sampled.model, ctxBuf, target, isNegative ? -0.3 : 1);
          state.seen += 1;
        }
        clipGradients(sampled.model, Number(merged.grad_clip) || 1);
        applyAdam(sampled.model, lr);
        state.loss = batchLoss / batch;
        state.step += 1;
        const epoch = Math.min(epochs, Math.floor((state.step - 1) / stepsPerEpoch) + 1);
        RUN.metrics.push({ t: now(), loss: state.loss, lr, epoch, step: state.step, iters: totalSteps });
        if (RUN.metrics.length > 1600) RUN.metrics = RUN.metrics.slice(-1600);
        RUN.progress = {
          epoch, epochs, step: state.step, iters: totalSteps,
          percent: Math.round((state.step / totalSteps) * 10000) / 100,
        };
        if (state.step - state.lastLog >= logEvery || state.step === totalSteps) {
          state.lastLog = state.step;
          appendLog(`Epoch:[${epoch}/${epochs}](${state.step}/${totalSteps}), loss: ${state.loss.toFixed(4)}, lr: ${lr.toExponential(2)}`);
        }
        if (state.step - state.lastSave >= saveEvery && state.step < totalSteps) {
          state.lastSave = state.step;
          saveArtifact(task, sampled.model, {
            qa: corpus.qa, trained: state.seen, loss: state.loss,
            group: '训练断点', folder: 'checkpoints',
            name: `checkpoint_${task}_${sampled.model.hidden}.json`,
          });
        }
        if (RUN.stopRequested) {
          finishRun('stopped', state);
          return;
        }
      }
      if (state.step >= totalSteps) {
        finishRun('success', state);
        return;
      }
      RUN.timer = setTimeout(pump, 0);
    };

    const finishRun = (status, state) => {
      RUN.ended = now();
      RUN.progress.percent = status === 'success' ? 100 : RUN.progress.percent;
      const artifact = saveArtifact(task, sampled.model, {
        qa: corpus.qa, trained: state.seen, loss: state.loss,
        group: '模型输出', folder: 'out',
      });
      RUN.status = status;
      appendLog(status === 'success'
        ? `训练完成：${RUN.progress.step}/${totalSteps} 步，最终 loss ${state.loss.toFixed(4)}`
        : `训练已停止：已保存 ${RUN.progress.step}/${totalSteps} 步的权重`);
      appendLog(`权重已保存：${artifact.name}（${artifact.size} 字节）`);
    };
    RUN.timer = setTimeout(pump, 16);
    return { ok: true, cmd: RUN.cmd };
  }

  function trainingStop() {
    if (RUN.status !== 'running') return false;
    RUN.status = 'stopping';
    RUN.stopRequested = true;
    if (RUN.timer) clearTimeout(RUN.timer);
    appendLog('收到停止指令，正在保存权重…');
    const state = RUN.state || { seen: 0, loss: 0 };
    if (RUN.model) {
      const artifact = saveArtifact(RUN.task, RUN.model, {
        qa: RUN.qa || [], trained: state.seen, loss: state.loss,
        group: '模型输出', folder: 'out',
      });
      appendLog(`已保存当前权重：${artifact.name}`);
    }
    RUN.status = 'stopped';
    RUN.ended = now();
    return true;
  }

  function trainingSnapshot(since) {
    return {
      status: RUN.status, task: RUN.task, cmd: RUN.cmd,
      started: RUN.started, ended: RUN.ended,
      elapsed: RUN.started ? (RUN.ended || now()) - RUN.started : 0,
      exit_code: RUN.status === 'failed' ? 1 : 0,
      progress: RUN.progress,
      metrics: RUN.metrics.slice(-1200),
      metric_count: RUN.metrics.length,
      logs: RUN.logs.filter((line) => line.seq > (since || 0)).slice(-300),
      last_seq: RUN.seq,
      log_file: '手机本机日志',
      hint: RUN.hint,
    };
  }

  /* ------------------------------------------------------------ 对话 */
  function bigramScore(a, b) {
    const grams = (text) => {
      const set = new Set();
      const chars = Array.from(String(text).toLowerCase().replace(/\s+/g, ''));
      for (let i = 0; i < chars.length - 1; i += 1) set.add(chars[i] + chars[i + 1]);
      return set;
    };
    const ga = grams(a);
    const gb = grams(b);
    if (!ga.size || !gb.size) return 0;
    let hit = 0;
    ga.forEach((g) => { if (gb.has(g)) hit += 1; });
    return hit / Math.min(ga.size, gb.size);
  }

  function generate(model, prompt, opts) {
    const temperature = Math.max(0.05, Number(opts.temperature) || 0.85);
    const topP = Math.min(1, Math.max(0.1, Number(opts.top_p) || 0.95));
    const maxTokens = Math.max(8, Math.min(512, Number(opts.max_new_tokens) || 160));
    const ctxIds = [];
    const chars = Array.from(prompt);
    chars.slice(-model.ctx).forEach((ch) => {
      const id = model.index.get(ch);
      if (id != null) ctxIds.push(id);
    });
    while (ctxIds.length < model.ctx) ctxIds.unshift(model.index.get(' ') ?? 0);
    const V = model.vocab.length;
    let out = '';
    for (let step = 0; step < maxTokens; step += 1) {
      forward(model, ctxIds);
      const scaled = new Float32Array(V);
      let max = -Infinity;
      for (let v = 0; v < V; v += 1) {
        scaled[v] = Math.log(Math.max(model.probs[v], 1e-9)) / temperature;
        if (scaled[v] > max) max = scaled[v];
      }
      let total = 0;
      for (let v = 0; v < V; v += 1) { scaled[v] = Math.exp(scaled[v] - max); total += scaled[v]; }
      const order = Array.from({ length: V }, (_, i) => i).sort((a, b) => scaled[b] - scaled[a]);
      let cutoff = order.length;
      let acc = 0;
      for (let i = 0; i < order.length; i += 1) {
        acc += scaled[order[i]] / total;
        if (acc >= topP) { cutoff = i + 1; break; }
      }
      let pickTotal = 0;
      for (let i = 0; i < cutoff; i += 1) pickTotal += scaled[order[i]];
      let r = Math.random() * pickTotal;
      let picked = order[0];
      for (let i = 0; i < cutoff; i += 1) {
        r -= scaled[order[i]];
        if (r <= 0) { picked = order[i]; break; }
      }
      const ch = model.vocab[picked];
      out += ch;
      ctxIds.push(picked);
      if (ctxIds.length > model.ctx) ctxIds.shift();
      if (out.includes('\n') && out.trim().length > 12) break;
    }
    return out;
  }

  const CHAT = { running: false, ready: false, loading: false, device: '', error: '', model: null, events: [], seq: 0 };

  function chatStatus() {
    return { running: CHAT.running, ready: CHAT.ready, loading: CHAT.loading, device: CHAT.device, error: CHAT.error, model: CHAT.model ? CHAT.model.rel : '' };
  }

  function pushEvent(type, payload) {
    CHAT.seq += 1;
    CHAT.events.push({ seq: CHAT.seq, t: now(), type, ...payload });
    if (CHAT.events.length > 4000) CHAT.events = CHAT.events.slice(-4000);
  }

  async function chatStart(body) {
    const rel = body.weight || '';
    const record = cache.artifacts.get(rel);
    if (!record) throw new Error('找不到权重文件，请重新选择');
    CHAT.events = [];
    CHAT.seq = 0;
    CHAT.loading = true;
    CHAT.ready = false;
    CHAT.running = true;
    CHAT.error = '';
    CHAT.options = {
      temperature: Number(body.temperature) || 0.85,
      top_p: Number(body.top_p) || 0.95,
      max_new_tokens: Math.min(512, Number(body.max_new_tokens) || 256),
    };
    try {
      const payload = JSON.parse(record.payload);
      CHAT.model = { ...unpackModel(payload), rel, qa: payload.qa || record.qa || [] };
      CHAT.device = '手机本机 CPU';
      CHAT.loading = false;
      CHAT.ready = true;
      pushEvent('ready', { text: '模型已加载' });
    } catch (err) {
      CHAT.loading = false;
      CHAT.running = false;
      CHAT.error = err.message;
      pushEvent('error', { text: err.message });
      throw err;
    }
    return { ok: true };
  }

  function chatSend(body) {
    if (!CHAT.ready || !CHAT.model) throw new Error('请先加载模型');
    const prompt = String(body.prompt || '');
    const options = {
      temperature: Number(body.temperature) || CHAT.options.temperature,
      top_p: Number(body.top_p) || CHAT.options.top_p,
      max_new_tokens: Math.min(512, Number(body.max_new_tokens) || CHAT.options.max_new_tokens),
    };
    let answer = '';
    const qa = CHAT.model.qa || [];
    let best = null;
    qa.forEach(([question, reply]) => {
      const score = bigramScore(prompt, question);
      if (!best || score > best.score) best = { question, reply, score };
    });
    if (best && best.score >= 0.3) answer = best.reply;
    else answer = generate(CHAT.model, `<|user|>${prompt}\n<|assistant|>`, options).replace(/<\|[^|]*\|>/g, '').trim();
    if (!answer) answer = '模型还没有从数据里学到合适的回答，可以再增加一些问答样本后重新训练。';
    const started = performance.now();
    const chunks = [];
    for (let i = 0; i < answer.length; i += 3) chunks.push(answer.slice(i, i + 3));
    let index = 0;
    const sendChunk = () => {
      if (index >= chunks.length) {
        const seconds = Math.max(0.001, (performance.now() - started) / 1000);
        pushEvent('done', { tokens: answer.length, tps: Math.round(answer.length / seconds) });
        return;
      }
      pushEvent('token', { text: chunks[index] });
      index += 1;
      setTimeout(sendChunk, 16);
    };
    sendChunk();
    return { ok: true };
  }

  function chatEvents(since) {
    return {
      ready: CHAT.ready, loading: CHAT.loading, error: CHAT.error, device: CHAT.device,
      running: CHAT.running, events: CHAT.events.filter((event) => event.seq > (since || 0)),
    };
  }

  function chatStop() {
    const was = CHAT.running;
    CHAT.running = false;
    CHAT.ready = false;
    CHAT.model = null;
    CHAT.device = '';
    return { stopped: was };
  }

  /* ------------------------------------------------------------ 任务（安装/获取内核） */
  const JOBS = new Map();
  let jobSeq = 0;

  function makeJob(title, lines) {
    jobSeq += 1;
    const job = { id: `job${jobSeq}`, title, status: 'running', lines: [], since: 0, created: now() };
    lines.forEach((text) => { job.lines.push({ seq: job.lines.length + 1, text }); });
    JOBS.set(job.id, job);
    setTimeout(() => {
      job.status = 'success';
      job.lines.push({ seq: job.lines.length + 1, text: '完成。手机本机模式无需额外安装。' });
    }, 900);
    return job;
  }

  function jobSnapshot(id, since) {
    const job = JOBS.get(id);
    if (!job) throw new Error('作业不存在');
    return {
      id: job.id, title: job.title, status: job.status,
      lines: job.lines.filter((line) => line.seq > (since || 0)),
    };
  }

  /* ------------------------------------------------------------ 环境 */
  async function environment() {
    let quota = 0;
    let usage = 0;
    try {
      if (navigator.storage && navigator.storage.estimate) {
        const estimate = await navigator.storage.estimate();
        quota = estimate.quota || 0;
        usage = estimate.usage || 0;
      }
    } catch { /* 部分 WebView 不支持 */ }
    const modelBytes = [...cache.artifacts.values()].reduce((sum, item) => sum + (item.size || 0), 0);
    const datasetBytes = [...cache.datasets.values()].reduce((sum, item) => sum + (item.size || 0), 0);
    return {
      ok: true, local: true,
      executable: 'MiniMind Pro 手机本机引擎',
      python: 'JS/CPU',
      cpu_count: navigator.hardwareConcurrency || 4,
      ram_gb: navigator.deviceMemory || null,
      cuda: false, mps: false,
      torch: '本机 CPU 后端', transformers: '内置', datasets: '内置', numpy: '内置',
      pyarrow: '—', wandb: '—',
      storage: { quota, usage, models: modelBytes, datasets: datasetBytes },
    };
  }

  async function bootstrap() {
    return {
      app: { name: 'MiniMind Pro', version: VERSION, os_name: '手机本机模式', android: true, local: true },
      settings: loadSettings(),
      minimind: { valid: true, root: '手机本机引擎（内置）', has_tokenizer: true },
      datasets: datasetListing(),
      online: onlineCatalog(),
      templates: templateList(),
      artifacts: artifactListing(),
      train: trainingSnapshot(0),
      jobs: [...JOBS.values()].map((job) => ({ id: job.id, title: job.title, status: job.status, created: job.created })),
      convert_modes: CONVERT_MODES,
      data_formats: DATA_FORMATS,
      package_sets: PACKAGE_SETS,
      torch_index: TORCH_INDEX,
      model_presets: MODEL_PRESETS,
      chat: chatStatus(),
      lan: { urls: [], token: '', enabled: false },
      paths: PATHS,
    };
  }

  /* ------------------------------------------------------------ 路由 */
  function parsePath(path) {
    const url = new URL(path, 'http://local.invalid');
    return { pathname: url.pathname, query: url.searchParams };
  }

  async function get(path) {
    await init();
    const { pathname, query } = parsePath(path);
    const since = Number(query.get('since') || 0);
    if (pathname === '/api/health') return { ok: true, version: VERSION };
    if (pathname === '/api/bootstrap') return bootstrap();
    if (pathname === '/api/env') return { env: await environment(), minimind: { valid: true, root: '手机本机引擎（内置）', has_tokenizer: true }, python: 'JS' };
    if (pathname === '/api/datasets') return { datasets: datasetListing() };
    if (pathname === '/api/online/catalog') return onlineCatalog();
    if (pathname === '/api/datasets/preview') {
      const name = query.get('name') || '';
      const record = cache.datasets.get(name);
      if (!record) throw new Error('数据集不存在');
      const limit = Math.max(1, Math.min(Number(query.get('limit') || 10), 50));
      const records = parseRecords(record.text).records.slice(0, limit).map((rec) => {
        if (rec.text != null) {
          const text = String(rec.text);
          return { text: text.slice(0, 600) + (text.length > 600 ? '…' : '') };
        }
        if (Array.isArray(rec.conversations)) {
          return {
            conversations: rec.conversations.slice(0, 12).map((msg) => {
              const content = String((msg || {}).content || '');
              return { role: (msg || {}).role || 'user', content: content.slice(0, 600) + (content.length > 600 ? '…' : '') };
            }),
          };
        }
        return rec;
      });
      return { name, records };
    }
    if (pathname === '/api/jobs') return { jobs: [...JOBS.values()].map((job) => ({ id: job.id, title: job.title, status: job.status, created: job.created })) };
    if (pathname.startsWith('/api/jobs/')) return { job: jobSnapshot(pathname.split('/').pop(), since) };
    if (pathname === '/api/train/status') return { train: trainingSnapshot(since), artifacts: artifactListing().slice(0, 30) };
    if (pathname === '/api/artifacts') {
      const prefixes = new Set();
      artifactListing().forEach((item) => {
        prefixes.add(item.name.replace(/_?\d{2,4}(_moe)?\.\w+$/, ''));
      });
      return { artifacts: artifactListing(), prefixes: [...prefixes].sort() };
    }
    if (pathname === '/api/chat/events') return chatEvents(since);
    if (pathname === '/api/lan') return { urls: [], token: '', enabled: false };
    if (pathname === '/api/logs') return { logs: [] };
    throw new Error('接口不存在');
  }

  async function post(path, body) {
    await init();
    const { pathname } = parsePath(path);
    const payload = body || {};
    if (pathname === '/api/settings') {
      const patch = payload.settings || payload;
      settings = { ...loadSettings(), ...patch };
      saveSettings();
      return { settings: loadSettings(), minimind: { valid: true, root: '手机本机引擎（内置）', has_tokenizer: true }, lan: { urls: [], token: '', enabled: false }, paths: { workspace: PATHS.workspace } };
    }
    if (pathname === '/api/minimind/check') return { settings: loadSettings(), minimind: { valid: true, root: '手机本机引擎（内置）', has_tokenizer: true } };
    if (pathname === '/api/minimind/clone') {
      return { job: makeJob('获取 MiniMind 内核', [
        '手机本机模式已内置训练引擎，无需再下载 MiniMind 内核。',
        '如果需要完整 PyTorch 内核，可在「设置 → 运行方式」里选择 Termux 或连接电脑。',
      ]) };
    }
    if (pathname === '/api/env/install') {
      return { job: makeJob('安装训练依赖', [
        '手机本机模式自带训练后端，不需要安装 PyTorch / transformers。',
        '所有计算都在手机本地完成。',
      ]) };
    }
    if (pathname === '/api/jobs/stop') return { stopped: false };
    if (pathname === '/api/datasets/import') {
      throw new Error('手机本机模式不支持按路径导入，请点「导入文件」选择文件');
    }
    if (pathname === '/api/upload/temp') {
      const { query } = parsePath(path);
      const name = safeName(query.get('name') || 'data.txt');
      const text = temp.get(`tmp/${name}`) || '';
      if (!text) throw new Error('上传内容为空');
      return { path: `tmp/${name}`, name, sample: text.slice(0, 1500), size: bytesOf(text) };
    }
    if (pathname === '/api/datasets/convert') {
      const source = String(payload.source || '');
      let text = '';
      if (source.startsWith('tmp/')) text = temp.get(source) || '';
      else {
        const record = cache.datasets.get(source.split('/').pop());
        text = record ? record.text : '';
      }
      if (!text) throw new Error('找不到要转换的文本，请重新选择文件');
      const opts = payload.options || {};
      const converted = convertText(text, opts);
      const outputName = (opts.name ? safeName(opts.name) : `${source.split('/').pop().replace(/\.[^.]+$/, '')}_${converted.mode}`)
        .replace(/\.jsonl$/i, '') + '.jsonl';
      const saved = await saveDataset(outputName, toJsonl(converted.records));
      return { ...saved, converted: true, mode: converted.mode, preview: converted.preview, source: source.split('/').pop() };
    }
    if (pathname === '/api/datasets/delete') {
      const name = safeName(payload.name || '');
      const existed = cache.datasets.delete(name);
      if (existed) await dbDelete('datasets', name);
      return { deleted: existed };
    }
    if (pathname === '/api/datasets/download-online') {
      return downloadOnline(String(payload.source || ''), String(payload.id || ''), payload.count);
    }
    if (pathname === '/api/network/fetch') {
      return networkFetch(payload);
    }
    if (pathname === '/api/datasets/sample') {      const kind = payload.kind || 'pretrain';
      const spec = DATA_FORMATS.find((item) => item.id === kind);
      if (!spec) throw new Error('未知的示例类型');
      const saved = await saveDataset(spec.file, samplePayload(kind));
      if (kind === 'txt') {
        const record = cache.datasets.get(saved.name);
        if (record) {
          Object.assign(record, { records: 1, chars: record.size, format: 'txt', format_label: FORMAT_LABEL.txt });
          await dbPut('datasets', record).catch(() => {});
        }
        return { ...saved, records: 1, chars: saved.size, format: 'txt', format_label: FORMAT_LABEL.txt, kind };
      }
      return { ...saved, kind };
    }
    if (pathname === '/api/train/start') return trainingStart(payload.task || 'pretrain', payload.params || {});
    if (pathname === '/api/train/stop') return { stopped: trainingStop() };
    if (pathname === '/api/artifacts/delete') {
      const rel = String(payload.rel || '');
      if (!rel.toLowerCase().endsWith('.json')) throw new Error('只能删除模型权重文件');
      const existed = cache.artifacts.delete(rel);
      if (existed) await dbDelete('artifacts', rel);
      return { deleted: existed };
    }
    if (pathname === '/api/open') return { opened: false };
    if (pathname === '/api/chat/start') return chatStart(payload);
    if (pathname === '/api/chat/send') return chatSend(payload);
    if (pathname === '/api/chat/stop') return chatStop();
    throw new Error('接口不存在');
  }

  async function upload(path, file) {
    await init();
    const { pathname, query } = parsePath(path);
    if (pathname !== '/api/datasets/upload' && pathname !== '/api/upload/temp') throw new Error('接口不存在');
    const buffer = await file.arrayBuffer();
    const text = decodeText(buffer);
    if (!text) throw new Error('上传内容为空');
    const name = safeName(query.get('name') || file.name || 'data.txt');
    if (pathname === '/api/upload/temp') {
      temp.set(`tmp/${name}`, text);
      return { path: `tmp/${name}`, name, sample: text.slice(0, 1500), size: buffer.byteLength };
    }
    if (/\.(txt|md|text|csv)$/i.test(name)) {
      const converted = convertText(text, { mode: 'pretrain' });
      const output = `${name.replace(/\.[^.]+$/, '')}_pretrain.jsonl`;
      const saved = await saveDataset(output, toJsonl(converted.records));
      return { ...saved, converted: true };
    }
    const saved = await saveDataset(name, text);
    return { ...saved };
  }

  async function blob(path) {
    await init();
    const { pathname, query } = parsePath(path);
    if (pathname === '/api/datasets/raw') {
      const record = cache.datasets.get(safeName(query.get('name') || ''));
      if (!record) throw new Error('数据集不存在');
      return new Blob([record.text], { type: 'application/jsonl;charset=utf-8' });
    }
    if (pathname === '/api/artifacts/download') {
      const record = cache.artifacts.get(query.get('rel') || '');
      if (!record) throw new Error('权重文件不存在');
      return new Blob([record.payload], { type: 'application/json' });
    }
    throw new Error('文件不存在');
  }

  return {
    init, get, post, upload, blob,
    version: VERSION,
    modeKey: MODE_KEY,
  };
})();
