# MiniMind Pro

**把训练 MiniMind 的命令，全部变成按钮。**

MiniMind Pro 是一个图形化的大模型训练工作台：导入数据、选择参数、启动训练、实时看 loss 曲线、管理模型产物、训练完直接对话测试 —— 全程点选完成，不用再记任何命令行参数。同一套界面同时提供 **Windows / Linux 电脑应用** 与 **Android 手机应用**，训练中途保存的权重会自动归档。

> **2.0 新变化**：新增 Linux 版本；首次启动可选择「炫酷 / 简洁」界面风格与「中文 / English」界面语言（设置里随时可改，界面语言不影响模型回答的语言）；设置页新增「训练文件格式」卡片，列出预训练、SFT、DPO 的文件格式、默认文件，并可一键生成示例数据集。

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
| 格式说明 | 设置页列出每类训练任务的文件格式、必需字段、默认文件名与示例，可一键生成示例数据集 |
| 手机连接 | 开启后手机和电脑连同一 WiFi 即可远程启动、监控训练；手机内存足够时也能在手机本机训练 |

## 快速开始

### 方式一：直接下载安装包（推荐）

到 [Releases](https://github.com/lcz-ok/minimind-pro/releases) 下载：

- Windows：`MiniMindPro-*-windows-x64.zip`，解压后双击 `MiniMindPro.exe`
- Linux：`MiniMindPro-*-linux-x64.tar.gz`，解压后运行 `./MiniMindPro/MiniMindPro`（或执行 `bash MiniMindPro/install.sh` 注册开始菜单图标）
- 手机：`MiniMindPro-*-android.apk`，安装后打开

> Windows 版是免安装绿色版，第一次运行如提示“Windows 已保护你的电脑”，点“更多信息 → 仍要运行”即可。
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

## 文件保存位置

| 平台 | 默认保存位置 |
| --- | --- |
| 电脑 | 与应用程序**同一目录**：`out/`（权重）、`datasets/`（数据集）、`logs/`（日志）、`checkpoints/`（断点） |
| 手机 | 下载目录：`Download/MiniMindPro/` 下同名结构 |

手机上从远程电脑下载权重时，会保存到系统下载目录（`Download/MiniMindPro/`）。

## 手机端

### 远程控制电脑训练（推荐）

1. 电脑上打开应用 → 设置 → 「手机连接」打开开关；
2. 复制形如 `http://192.168.1.10:8686/?token=xxxx` 的地址；
3. 手机 App（或手机浏览器打开该地址）粘贴连接，即可看到完整界面：导入数据、启动训练、看曲线、下载权重。

手机浏览器打开地址后，可用浏览器菜单「添加到主屏幕」，获得接近原生 App 的体验。

### 手机本机训练（进阶）

手机内存足够（建议 8GB+，预留 12GB 存储）时，可以在手机本地跑训练：

1. 安装 [Termux](https://f-droid.org/packages/com.termux/)；
2. 在 Termux 中执行：

```bash
pkg install -y git
git clone --depth 1 https://github.com/lcz-ok/minimind-pro.git
bash minimind-pro/scripts/termux_bootstrap.sh
```

脚本会自动安装 Ubuntu（proot）、CPU 版 PyTorch 与 MiniMind，并启动引擎。之后在手机 App 里连接 `http://127.0.0.1:8686` 即可，训练产物保存在 `Download/MiniMindPro/`。

> 说明：手机上只能跑 CPU 训练，速度取决于手机性能；大规模预训练仍建议在电脑 / GPU 上完成。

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
├── webui/                 # 桌面 + 手机共用界面（原生 HTML/CSS/JS，内置中英文案）
├── mobile/                # Capacitor Android 工程
├── linux/                 # Linux 安装脚本（注册开始菜单图标）
├── scripts/               # Termux 本机训练脚本
└── .github/workflows/     # 自动构建 Windows / Linux / Android 安装包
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

**训练产物保存在哪？**
电脑端在应用同目录的 `out/`，手机端在 `Download/MiniMindPro/out/`；训练中途按“保存间隔”自动落盘。

## 构建

- Windows（zip）、Linux（tar.gz）与 Android（APK）安装包由 GitHub Actions 自动构建（`.github/workflows/build.yml`），推送 `v*` 标签即自动发布 Release。
- 本地构建 APK：`cd mobile && npm ci && npm run sync:android && cd android && ./gradlew assembleDebug`。
- 本地构建 Linux 包：`pip install pyinstaller && pyinstaller --onedir --name MiniMindPro --add-data "webui:webui" --add-data "engine/chat_worker.py:engine" run.py`。

## 致谢

- 训练内核来自 [jingyaogong/minimind](https://github.com/jingyaogong/minimind)，MiniMind Pro 只是把它的能力做成了图形界面。
- 界面使用原生 HTML / CSS / JavaScript，桌面窗口基于 [pywebview](https://github.com/r0x0r/pywebview)，手机端基于 [Capacitor](https://capacitorjs.com/)。

## License

[MIT](LICENSE)
