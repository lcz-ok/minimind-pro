# MiniMind Pro

**把训练 MiniMind 的命令，全部变成按钮。**

MiniMind Pro 是一个图形化的大模型训练工作台：导入数据、选择参数、启动训练、实时看 loss 曲线、管理模型产物、训练完直接对话测试 —— 全程点选完成，不用再记任何命令行参数。同一套界面同时提供 **Windows / macOS / Linux 电脑应用** 与 **Android 手机应用**，训练中途保存的权重会自动归档。

> **13.0 版本**：界面风格重做 —— 「简洁」改为纯白普通界面，「炫酷」改为赛博朋克霓虹背景；网络训练新增维基百科、掘金、博客园等博客类大站来源，不再只从 GitHub / GitCode / Gitee 抓取；在线数据集下载链路已逐项验证可用。
>
> **12.0 版本**：代码雨速度略微加快；训练新增「权重名」设置，默认同类训练共用一个权重文件，改名即可单独保存；在线数据集下载已逐项验证可用。
>
> **11.0 版本**：网络训练不再限制每个仓库读取的文件数和总条数，浏览完为止；首次启动新增隐私与权限说明，需阅读并同意《用户协议》《隐私政策》后才能使用，设置页可随时查看。
>
> **10.0 版本**：训练页新增「文件训练 / 网络训练」切换；网络训练支持预训练和微调两种数据，并按**仓库数量**浏览公开仓库；设置页隐藏彩蛋改为全屏代码雨，只在左下角保留返回按钮。
>
> **9.0 版本**：新增启动时自动检测更新与「设置 → 关于」手动检测；电脑端在便携版之外新增 Windows 安装程序、macOS 安装镜像和 Linux 安装包。
>
> **8.0 版本**：安装包恢复**常规体积**，训练数据不再内置。4 个训练数据集放到 GitHub 的 `datasets-v1` 分支，需要时在「数据 → 在线数据集」里下载并导入应用内部目录；也可以直接读取**魔塔社区原版作者**发布的 MiniMind 训练数据。训练页新增**网络训练**：选择代码 / 前端 / 人工智能 / 文档 / 数学等主题，自动去 GitHub、GitCode、Gitee 搜索公开文本并生成训练集。7.0 的 10 种界面语言、训练条数与重复采样、手机本机完整引擎继续保留。
>
> **2.0 功能**：Linux 版本；「炫酷 / 简洁」界面风格与「中文 / English」界面语言；设置页训练文件格式说明与示例数据集生成。

![MiniMind Pro](docs/banner.png)

## 功能一览

| 模块 | 能做什么 |
| --- | --- |
| 数据管理 | 导入 MiniMind 的 JSON / JSONL 数据集；TXT / Markdown 一键转训练集（预训练切块、问答标记、自定义分隔符、TSV 四种方式） |
| 可视化训练 | 预训练 / 全参 SFT / LoRA / DPO 四类任务，参数按“基础 / 模型结构 / 进阶”分组，显存不足、缺依赖等报错会翻译成人话 |
| 实时监控 | loss、学习率、进度、耗时实时刷新，训练日志可回看，支持中途停止并保留已保存权重 |
| 模型管理 | 统一查看 `out/` 与 `checkpoints/` 里的权重，支持下载、删除、跳转目录 |
| 对话测试 | 加载训练好的权重直接流式聊天，可调温度 / top_p / 生成长度 |
| 环境管家 | 自动检测 Python / PyTorch / CUDA / 内核；缺什么就在设置里点一下自动安装，可选清华镜像、CPU 或 CUDA 版本 |
| 界面定制 | 首次启动选择界面风格（炫酷 / 简洁）与界面语言（中文 / English），设置页随时切换 |
| 后台保活 | 首次启动按平台提示防睡眠、后台运行等设置；安卓提供电池优化、自启动、应用信息直达入口 |
| 格式说明 | 设置页列出每类训练任务的文件格式、必需字段、默认文件名与示例，可一键生成示例数据集 |
| 手机连接 | 开启后手机和电脑连同一 WiFi 即可远程启动、监控训练 |
| 手机本机训练 | 应用内完整引擎：数据转换、训练、曲线、模型、对话全部在手机本地完成，不需要 Termux 或电脑 |
| 在线数据集 | GitHub 的 `datasets-v1` 分支托管 4 个训练集（预训练 12 万条、SFT / LoRA / DPO 各 1.2 万条），需要时下载导入；也可读取魔塔社区原版数据 |
| 网络训练 | 按主题（代码 / 前端 / AI / 文档 / 数学 / 自定义）浏览指定数量的 GitHub、GitCode、Gitee 公开仓库，生成预训练或微调数据 |
| 多语言界面 | 简体中文、繁體中文、English、日本語、한국어、Español、Français、Deutsch、Русский、Português |

## 快速开始

### 方式一：直接下载安装包（推荐）

到 [Releases](https://github.com/lcz-ok/minimind-pro/releases) 下载：

- Windows 安装版：`MiniMindPro-*-windows-x64-setup.exe`，可选择安装目录（默认 Program Files），并创建开始菜单和桌面快捷方式
- Windows 便携版：`MiniMindPro-*-windows-x64.zip`，解压后双击 `MiniMindPro.exe`
- macOS（Apple Silicon / Intel）：下载对应架构的 `.dmg`，打开后将 `MiniMindPro.app` 拖到「应用程序」；对应的 `.zip` 仍为便携版
- Linux 安装版：`MiniMindPro-*-linux-x64.deb`，安装到 `/opt/minimind-pro` 并注册开始菜单；也可运行 `minimind-pro` 命令
- Linux 便携版：`MiniMindPro-*-linux-x64.tar.gz`，解压后运行 `./MiniMindPro/MiniMindPro`（或执行 `bash MiniMindPro/install.sh` 注册开始菜单图标）
- 手机：`MiniMindPro-*-android.apk`，安装后打开

> Windows 便携版是免安装绿色版，第一次运行如提示“Windows 已保护你的电脑”，点“更多信息 → 仍要运行”即可。
> macOS 版未签名、未公证；首次打开如提示无法验证开发者，右键 App →「打开」，或到「系统设置 → 隐私与安全性」选择「仍要打开」。
> Linux 版不依赖系统 Python，自带运行环境；没有图形界面时会自动用默认浏览器打开。

### 方式二：源码运行

```bash
git clone https://github.com/lcz-ok/minimind-pro.git
cd minimind-pro
python3 run.py            # 桌面窗口（需要 pywebview，可选）
python3 run.py --no-window # 只启动服务，用浏览器打开 http://127.0.0.1:8686
```

Windows / macOS / Linux 都适用，要求 Python 3.9+；界面零第三方依赖，只有想用桌面原生窗口时才需要：

```bash
pip install pywebview
```

Linux 上没有安装 pywebview 时，会自动改用系统默认浏览器打开界面。

## 第一次训练：4 步

1. **准备内核**：设置 → 「一键获取内核」，应用会自动 `git clone` 官方 [MiniMind](https://github.com/jingyaogong/minimind) 到工作目录；也可以直接选择电脑上已有的内核目录。
2. **安装依赖**：设置 → 「一键安装 / 更新依赖」，勾选 PyTorch 版本（CPU / CUDA 12.1 / 12.4 / 12.6）和镜像源，点一下即可，日志实时显示。
3. **导入数据**：数据页拖入 TXT 或 JSONL。TXT 可选「预训练语料（长文本切块）」或三种问答转换方式，转换完成自动出现在数据集列表。
4. **开始训练**：训练页选任务与数据 → 开始训练。loss 曲线、进度、日志实时刷新，随时可以停止，已保存的权重不会丢。

训练完成后到「模型」页下载权重，或直接在「对话」页加载试聊。

## 数据格式

MiniMind Pro 直接兼容官方 MiniMind 的训练数据：

```jsonl
{"text": "预训练语料……"}
{"conversations": [{"role": "user", "content": "你好"}, {"role": "assistant", "content": "你好呀"}]}
{"chosen": [...], "rejected": [...]}
```

TXT 转换支持：

| 方式 | 适合的文本 | 生成格式 |
| --- | --- | --- |
| 预训练语料（长文本切块） | 小说、百科、文章合集 | `{"text": ...}`，按设定字符数拼接段落，可加重叠 |
| 问答对话（问：/答：标记） | 客服记录、教材问答 | 自动识别 `问：/答：`、`Q:/A:`、`用户:/助手:` |
| 问答对话（自定义分隔符） | 结构化文档 | 自定义样本分隔符与问答分隔符 |
| 每行一问一答（TSV） | Excel / 表格导出 | `问题<TAB>回答` 或 `问题 ||| 回答` |

## 训练文件格式

打开应用 **设置 → 训练文件格式**，可以看到每类任务的完整说明（字段、默认文件名、示例），每个格式都能一键「生成示例文件」到 `datasets/` 目录，先跑通流程再换自己的数据。

| 任务 | 默认文件 | 每行结构 |
| --- | --- | --- |
| 预训练 | `sample_pretrain.jsonl` | `{"text": "一段连续文本"}` |
| 全参 SFT / LoRA 微调 | `sample_sft.jsonl` | `{"conversations": [{"role": "user", "content": "..."}, {"role": "assistant", "content": "..."}]}` |
| DPO 偏好对齐 | `sample_dpo.jsonl` | `{"chosen": [...], "rejected": [...]}` |
| TXT 纯文本 | `sample_text.txt` | 任意文本，在「数据」页转换后使用 |

> 界面语言只影响按钮、菜单等界面文字；模型用哪种语言回答，取决于训练数据本身的语言。

## 后台运行与保活

首次启动会根据平台提示一次，之后可在 **设置 → 后台运行与保活** 随时重新查看：

- **Android**：点按钮打开系统电池优化、自启动管理和应用信息；建议关闭电池优化、允许自启动与后台运行、在最近任务中锁定应用。使用 Termux 本机训练时，Termux 也要做同样设置。
- **Windows**：关闭自动睡眠，训练时不要退出应用；手机远程监控时允许专用网络访问。
- **macOS**：防止接通电源时自动睡眠，检查后台权限；合盖通常会暂停训练。
- **Linux**：关闭自动挂起，注意合盖行为；无桌面环境时用 `run.py --no-window` 配合 tmux 或 systemd 保持进程运行。

> 远程控制电脑训练时，真正需要持续运行的是电脑端引擎。只关闭显示器不影响训练，系统睡眠或进程退出才会中断。

## 文件保存位置

| 平台 | 默认保存位置 |
| --- | --- |
| 电脑 | 便携版默认与应用程序**同一目录**：`out/`（权重）、`datasets/`（数据集）、`logs/`（日志）、`checkpoints/`（断点）；安装版在程序目录不可写时使用用户目录 `~/MiniMindPro/` |
| 手机 | 下载目录：`Download/MiniMindPro/` 下同名结构 |

手机上从远程电脑下载权重时，会保存到系统下载目录（`Download/MiniMindPro/`）。

## 手机端

打开 App 后先选择界面风格与语言，然后**直接进入完整界面**——手机本机引擎已经内置，功能和电脑端一样：

| 手机端拥有 | 说明 |
| --- | --- |
| 数据管理 | 导入 JSONL / TXT，四种转换方式全部可用，预览、下载、删除 |
| 可视化训练 | 预训练 / SFT / LoRA / DPO 四类任务，参数与电脑端一致，真实反向传播训练 |
| 实时监控 | 真实 loss 曲线、学习率、进度、耗时与训练日志，可随时停止并保留权重 |
| 模型管理 | 训练产物与断点保存在手机本地，可下载导出、删除、直接加载对话 |
| 对话测试 | 加载手机训练出的权重流式聊天，可调温度 / top_p / 生成长度 |
| 界面定制 | 炫酷 / 简洁风格、中英文界面、深浅色切换 |

所有数据保存在手机应用内（IndexedDB），不会上传云端；手机内存越大，能处理的数据越多。

### 在线数据集

安装包不再内置大文件，训练数据放在 GitHub 的 `datasets-v1` 分支（gzip 后合计约 5 MB），在「数据 → 在线数据集」里按需下载：

| 数据集 | 条数 | 用途 |
| --- | --- | --- |
| 预训练语料 | 120000 | 从零学习语言规律 |
| 对话微调 SFT | 12000 | 教会模型按指令回答 |
| 风格微调 LoRA | 12000 | 定制客服 / 老师 / 程序员等口吻 |
| 偏好对齐 DPO | 12000 | 用“好回答 / 坏回答”对齐风格 |

填写要导入的条数（默认 10000）再点「下载并导入」，文件会保存到应用内部目录（手机为 IndexedDB，电脑为 `datasets/`）。导入条数超过原始条数时会**重复采样**，重复样本会真实写入 JSONL 文件，可在预览中看到。

同一个卡片里还能直接读取**魔塔社区原版作者**（`gongjy/minimind_dataset`）发布的训练数据：预训练 Mini、SFT Mini、DPO、LoRA 身份、LoRA 考试。应用只读取前 N 条，不会下载几个 GB 的完整文件。

训练页的「训练条数」默认 10000，可自行调整；训练轮数、批大小、保存间隔同样可选。训练日志会显示本次使用的条数与重复数量。

训练参数里的「权重名」控制保存文件名：默认预训练为 `pretrain`、SFT 为 `full_sft`、DPO 为 `dpo`，同类训练会共用同一个权重文件；填写其他名称即可单独保存一份，LoRA 则使用自己的「LoRA 权重名」。

### 网络训练

训练页顶部可以在「文件训练」和「网络训练」之间切换。网络训练：

1. 选择训练类型：预训练或微调；
2. 选择主题：代码、前端、人工智能、文档、数学，或填写自定义关键词；
3. 选择来源：GitHub、GitCode、Gitee（可多选）；
4. 选择**浏览数量**（1 / 3 / 5 / 10 / 20 个仓库）；
5. 点「抓取并生成训练集」。

应用会按数量浏览公开仓库，每个仓库读取全部匹配的文本文件（超过 200 KB 的单个文件会跳过），按约 1000 字切块并去重，浏览完为止。预训练保存为 `{"text": ...}`，微调保存为 `{"conversations": [...]}` 指令对；文件名为 `network_<类型>_<主题>_<条数>.jsonl`，生成后自动切换到对应任务并选中数据集，可直接开始训练。单个来源被限流或没有结果时会在卡片里给出提示，不影响其他来源。

### 界面语言

首次向导与「设置 → 界面」都可以切换 10 种界面语言：简体中文、繁體中文、English、日本語、한국어、Español、Français、Deutsch、Русский、Português。语言只影响按钮和菜单，模型回答的语言由训练数据决定。

### 切换到电脑或 Termux（可选）

- **连接电脑**：设置 → 运行方式 → 连接电脑，填入电脑端带令牌的地址，即可用独显训练完整 MiniMind 模型。
- **Termux 完整内核**：设置 → 运行方式 → Termux 完整内核，按提示安装并运行 `scripts/termux_bootstrap.sh`，然后把 `http://127.0.0.1:8686` 作为电脑地址连接。

训练产物可以导出为 JSON 权重文件，电脑端与本机模式都能读取。

### 远程控制电脑训练

1. 电脑上打开应用 → 设置 → 「手机连接」打开开关；
2. 复制形如 `http://192.168.1.10:8686/?token=xxxx` 的地址；
3. 手机 App（或手机浏览器打开该地址）粘贴连接，即可看到完整界面：导入数据、启动训练、看曲线、下载权重。

手机浏览器打开地址后，可用浏览器菜单「添加到主屏幕」，获得接近原生 App 的体验。

## 目录结构

```
minimind-pro/
├── run.py                 # 启动入口（内置服务 + 桌面窗口）
├── engine/                # 训练引擎（纯 Python 标准库）
│   ├── server.py          # 本地 HTTP API
│   ├── datasets.py        # 数据集导入 / TXT 转换
│   ├── trainer.py         # 任务模板、命令构建、进程与曲线解析
│   ├── envcheck.py        # 环境检测、内核获取、依赖安装
│   ├── artifacts.py       # 模型产物管理
│   ├── chat.py            # 对话会话管理
│   └── chat_worker.py     # 独立推理进程
├── webui/                 # 桌面 + 手机共用界面（原生 HTML/CSS/JS，内置多语言）
│   ├── js/i18n.js         # 10 种界面语言包
│   └── js/local-engine.js # 手机本机引擎：数据、训练、产物、对话全在本地
├── engine/online.py       # 在线数据集、魔塔原版数据、按主题网络抓取
├── scripts/gen_offline_data.py # 生成 4 个训练数据集，由 CI 推送到 datasets-v1 分支
├── mobile/                # Capacitor Android 工程
├── linux/                 # Linux 安装脚本（注册开始菜单图标）
├── scripts/               # Termux 本机训练脚本
└── .github/workflows/     # 自动构建 Windows / macOS / Linux / Android 安装包
```

## 常见问题

**没有 GPU 能训练吗？**
可以。设置里安装 CPU 版 PyTorch，训练页把批大小调小、梯度累积调大即可；建议先用小数据集（如 1 万条以内）跑通流程。

**提示显存不足（CUDA out of memory）？**
降低 `批大小`、增大 `梯度累积`、减小 `最大序列长度`，或选择更小的模型规模（768 → 512 → 342）。

**为什么找不到 Python / 训练报 `ModuleNotFoundError`？**
设置页指定解释器路径（建议 Python 3.10~3.12），然后点「一键安装 / 更新依赖」。

**手机上连不上电脑？**
确认两台设备在同一 WiFi、电脑防火墙放行 8686 端口、设置里「手机连接」已开启，并使用带 `token=` 的完整地址。

**macOS 提示“无法打开，因为无法验证开发者”？**
右键 `MiniMindPro.app` →「打开」再确认一次；也可以到「系统设置 → 隐私与安全性」点「仍要打开」。请按芯片选择 Apple Silicon 或 Intel 安装包。

**安装包为什么变小了？**
8.0 起训练数据不再打进安装包，改为按需从 GitHub `datasets-v1` 分支下载；安装包只包含界面与训练引擎，手机 APK 通常在 10 MB 以内。

**在线数据集下载失败？**
先确认网络能访问 `github.com`；魔塔社区数据需要能访问 `modelscope.cn`。GitHub 接口有匿名访问频率限制，稍等一会儿再试即可。网络训练的单个来源失败不会影响其他来源。

**手机上训练的数据和模型存在哪？**
默认保存在手机应用内（IndexedDB），在「模型」页可以下载导出；不会上传云端。

**训练产物保存在哪？**
电脑端在应用同目录的 `out/`，手机端在 `Download/MiniMindPro/out/`；训练中途按“保存间隔”自动落盘。

## 构建

- Windows（便携 zip + NSIS 安装 exe）、macOS（Intel / Apple Silicon 便携 zip + 安装 dmg）、Linux（便携 tar.gz + 安装 deb）与 Android（APK）由 GitHub Actions 自动构建（`.github/workflows/build.yml`），推送 `v*` 标签即自动发布 Release。
- 同一个流水线会运行 `scripts/gen_offline_data.py`，把压缩后的训练数据推送到 `datasets-v1` 分支，供「在线数据集」下载；安装包本身不包含这些数据，APK 体积校验上限为 60 MB。
- 本地构建 APK：`cd mobile && npm ci && npm run sync:android && cd android && ./gradlew assembleDebug`。
- 本地构建 Linux 包：`pip install pyinstaller && pyinstaller --onedir --name MiniMindPro --add-data "webui:webui" --add-data "engine/chat_worker.py:engine" run.py`。
- 本地构建 macOS 包：`pip install pyinstaller pywebview && pyinstaller --windowed --name MiniMindPro --add-data "webui:webui" --add-data "engine/chat_worker.py:engine" --collect-all webview run.py`。

## 致谢

- 训练内核来自 [jingyaogong/minimind](https://github.com/jingyaogong/minimind)，MiniMind Pro 只是把它的能力做成了图形界面。
- 界面使用原生 HTML / CSS / JavaScript，桌面窗口基于 [pywebview](https://github.com/r0x0r/pywebview)，手机端基于 [Capacitor](https://capacitorjs.com/)。

## License

[MIT](LICENSE)
