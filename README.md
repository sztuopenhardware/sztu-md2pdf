# 论文编辑室 ｜ 深圳技术大学本科模板（本机便携版）

**Windows 10/11 x64：完整解压，再双击 Start.cmd。** 不需要安装 Python、Node、Pandoc、Typst、Word、TeX 或 Jupyter，不需要账号和联网。启动后自动打开浏览器，关闭命令窗口即停止服务。地址默认为 http://127.0.0.1:18746/；若端口被占用，请用窗口实际显示的地址。仅双击网页 HTML 不会启动排版器。

本工作区已按照深圳技术大学本科毕业论文 LaTeX 模板 [`SZTU-ACM/SZTU-Thesis-Latex-Template`](https://github.com/SZTU-ACM/SZTU-Thesis-Latex-Template)（GPL-3.0）1:1 复刻为纯 Typst 版式，无需安装 TeX Live / XeLaTeX 即可在本机和浏览器 WASM 中零依赖生成一致的规范 PDF。

## 第一次写作

1. 点「导入 Markdown」，或把 UTF-8 的 .md 文件拖入左侧。也可直接在示例上试。上方文件名显示当前稿件，右侧会在短暂停笔后同步，支持标题、表格、脚注、代码和数学公式。链接仅作文本展示，不执行 Markdown 中的 HTML 或脚本，也不拉取外部图片。
2. 在 Markdown 顶部 YAML 元数据填写封面与摘要信息（未填写项将使用默认占位值，不会中断生成）：
   - `title`（单行字符串或两行列表，也支持 `\\` 换行）、`title-en`
   - `author`、`student-id`
   - `department`、`major`
   - `supervisor`（如 `[李四, 助理教授]` 或 `"李四 助理教授"`，也支持单独 `supervisor-title`）、`submit-date`（`YYYY-MM-DD`）
   - 可选：`anonymous` / `blind-review`（盲审隐藏姓名/学号/导师）、`keywords`、`keywords-en`
3. 如文中有图片，用「附件」添加 PNG/JPG/WebP（WASM 版还支持 SVG）；如有 [@key] 引用，添加一份 .bib。图片按不区分大小写的唯一文件名匹配，例如 figures/chart.png 需选择 chart.png；不同图片请勿重名。默认根据 YAML 与 `app/assets/school_title.pdf` 自动生成深圳技术大学本科封面与诚信声明页；如上传一份纵向 A4 前置 PDF，将自动跳过内置封面与声明并改用该前置 PDF 拼接在正文之前。不要用需要保留数字签章的文件做拼接。引用、最终章编号及页码以导出 PDF 为准。
4. 点「格式检查」：可查看原文行号、修复差异和人工复核项。点击行号回到原稿位置；选择「应用安全修复」才改动编辑区。可在再次编辑之前到检查面板撤销。用「保存 MD」或在编辑区按 Ctrl+S 下载副本。不会覆盖导入文件。
5. 选择「学校模板字体（SZTU）」或「阅读稿 · 开源字体」，再点「生成 PDF」。排版日志展示实际步骤；成功后自动下载，同时提供「查看 PDF」「下载 PDF」「保存报告」。导出对当前文本的副本做安全修复，不会悄悄更改编辑区。如果阻断，先按显示的行号改稿或添加缺失的附件。编辑过的稿件需重新生成 PDF。
6. 建议先试示例正文里的 27.5um，再对照命令里的相同文本。前者应该变成 27.5 μm；后者不会被改。

## 输入边界

- 单篇 Markdown，支持最多 3 级标题（`#` 到 `###`，对应 `1`、`1.1`、`1.1.1`），不手填章号。推荐按深圳技术大学本科模板顺序组织：`# 摘要` → `# Abstract` → 正文章 → `# 参考文献`（可选，或使用 `--bib`） → `# 致谢` → `# 附录 标题`（可选）。若沿用旧稿将 `# Abstract` 写在致谢之后，导出 PDF 时也会按 SZTU 规范自动置于中文摘要之后、正文之前。自动文献库与手工参考文献章二选一，手工上标引文（如 `^\[1\]^`、`^\[1,2\]^`）支持 PDF 点击跳转。示例见 app/examples/。
- 版式规范对齐 `SZTUthesis.cls` 与 `sztuthesis_main.tex`：
  - 页面：A4，上下 25.4 mm、左右 31 mm（封面/目录左右 31.7 mm）；封面后与诚信声明页后各自动附加 1 页纯空白页以适配全局双面打印；目录（「目  录」三号黑体、条目四号宋体 1.5 倍行距、0 / 21 / 42 pt 左缩进、一级编号带句点）若占奇数页则在尾部自动补 1 页空白页，确保独立成双面印刷单元；页眉小五号宋体居中「深圳技术大学本科毕业论文—题目」加 1 pt 底线（封面/声明/空白/目录页均不显示页眉页脚）；摘要用罗马页码（`I, II…`），正文起重置为「第 X 页，共 Y 页」。
  - 字体：一级标题小二号黑体居中另起页、二级三号黑体、三级小三号黑体；正文小四号宋体（英文/数字 Times New Roman）1.5 倍行距；图表与公式按章编号（`图 1-1`、`表 1-1`、`(1.1)`），图题在下、表题在上，表文五号宋体；参考文献五号楷体。
  - 学校模板模式检查 `Times New Roman`、`Arial`、`Courier New`、`SimSun`、`SimHei`、`KaiTi`、`FangSong`（若系统安装 `STZhongsong` 华文中宋则自动用于中文摘要题名，否则以 `SimSun` 无警告降级）；阅读稿使用包内开源中文字体及 Typst 内置字体，不依赖系统学校字体。两者都须人工复核，不代表官方验收。全部规则在「查看规则」及 app/rules.json。
- 支持 UTF-8 Markdown（≤1 MiB），最多 99 个附件，单个 ≤12 MiB，总计 ≤22 MiB，生成 PDF ≤48 MiB。一个实例同一时间只处理一个导出。单次导出超时 120 秒。不执行 Quarto 代码块，也不接受远程图片、任意插件或 Harness 多文件章节清单。
- 没有上传到云端。浏览器只把当前材料发给本机服务，排版临时文件在请求结束后清理；如进程被强制终止，系统临时目录可能留下 sztu-paper-* 目录。文本使用当前标签页的 sessionStorage 恢复刷新前的草稿，不是持久备份；附件仅在内存，刷新后重新添加。重要修改请保存 MD。下载文件由浏览器保存。服务只监听 127.0.0.1，不适合作为无认证的公网服务。

## 工程结构

| 位置 | 用途 |
|---|---|
| Start.cmd | 便携启动入口，可传 --no-browser 或 --port 端口 |
| app/bootstrap.py、server.py | 本机 HTTP、预览、流式导出与独立排版进程 |
| app/web/ | 原生 HTML、CSS、JavaScript；无前端构建步骤或 CDN |
| app/workflow.py、checks.py、layout.typ、rules.json | 基于 SZTU 规范的纯 Typst 排版、只读检查和安全修复 |
| app/assets/ | 深圳技术大学封面校名矢量横幅（`school_title.pdf`） |
| app/fonts/ | 阅读稿字体及 OFL 许可证 |
| runtime/ | Windows x64 嵌入式 Python 和已安装的锁定依赖、Pandoc 二进制 |
| qa/ | 可选的开发者浏览器端测试，用户运行网页时不需要 |
| package_project.py | 从本目录现有内容生成便携包或精简源码包 |
| docs/ | 纯前端 WASM 静态版（可直接部署至 GitHub Pages） |
| build_pages.py | 同步字体/模板/示例到 docs/ 静态资源 |

## GitHub Pages 纯前端 WASM 版（`docs/`）

`docs/` 为完全静态的纯前端版本，基于浏览器端 WebAssembly（`@myriaddreamin/typst.ts` 0.7.0 + `markdown-it` + `KaTeX` + `tex2typst` + `pdf-lib`）在本地完成格式检查、数学预览、Typst 编译与 A4/PDF 拼接校验，全程零服务端、零外部 CDN 请求、文稿不离开浏览器：

- **部署方式**：将仓库推送至 GitHub 后，在仓库 `Settings → Pages` 中选择 `Deploy from a branch`（`main` 分支 `/docs` 目录），或启用自带的 `.github/workflows/pages.yml`（GitHub Actions）自动发布。
- **字体模式**：默认「阅读稿 · 开源字体」内置 `NotoSerifSC.ttf`、`DejaVuSansMono.ttf` 与 `NewCMMath`，打开网页即可使用；切换「学校模板字体（SZTU）」时，可通过 Chrome/Edge「授权读取本机字体」（Local Font Access API）或「导入字体文件」加载本机字体。
- **资源重建**：若修改了 `app/layout.typ`、`app/rules.json`、`app/assets/` 或 `app/examples/`，运行 `runtime\python.exe build_pages.py` 即可同步更新 `docs/`。

**源码包**不含 Windows 运行时，含开源字体与模板资源。把源码解压后，在带有 Python 3.13 和兼容 wheel 的机器上运行：

~~~text
python -m venv .venv
.venv\Scripts\python -m pip install -r app/requirements.txt
.venv\Scripts\python app/bootstrap.py
~~~

macOS/Linux 环境改用 .venv/bin/python，未在这些平台上验收。测试运行方式：在开发环境的 app 目录运行 `python -m unittest -v test_flow`（学校模板测试需要对应字体）。浏览器测试见 qa/browser_test.py；它是开发者工具，不是启动依赖。

## 第三方组件

- Windows 包采用 [CPython 3.13.16 官方嵌入式发行](https://www.python.org/downloads/release/python-31316/)，原许可证随 runtime/ 提供。
- Pandoc 由 pypandoc_binary 提供，版权与分发说明见 runtime/site-packages/pypandoc/files/COPYRIGHT.txt；对应版本源代码：[Pandoc 3.9](https://github.com/jgm/pandoc/tree/3.9)。
- 深圳技术大学本科毕业论文格式规范与封面校名横幅 `school_title.pdf` 源自 [`SZTU-ACM/SZTU-Thesis-Latex-Template`](https://github.com/SZTU-ACM/SZTU-Thesis-Latex-Template)（GPL-3.0 许可证），本工具将其完整复刻为原生 Typst 模板，不依赖 TeX 发行版。
- 开源字体来源为 [Google Fonts / Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)，许可证见 app/fonts/OFL.txt。字体文件 SHA-256：050080d9255a86808f2945bffac582b31ef32bc6411ce29563b4961670c66f9。未分发微软商业字体及华文商业字体。
