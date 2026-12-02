# 论文工作台 · 深圳技术大学本科毕业论文与过程表格（纯前端 WASM 版）

在线体验：**https://sztuopenhardware.github.io/sztu-undergraduate-thesis/**

纯静态浏览器 WebAssembly 排版工作台，无需安装 TeX Live / XeLaTeX / Word / Python / Pandoc，打开网页即可本地完成 Markdown 格式检查、实时数学公式预览与 1:1 对齐深圳技术大学官方模板的标准 A4 PDF 生成。**全程零服务端、零外部 CDN 请求、文稿与附件不离开本机浏览器。**

---

## 支持的 8 类文档（按深技大完整流程顺序）

在页面顶部「文档类型」下拉框可直接切换，或上传顶部带有 `doc-type` YAML 声明的 `.md` 文件自动识别切换：

| 序号 | 下拉框名称 | `doc-type` 值 / 别名 | 核心排版特性与 Markdown 约定 |
|---|---|---|---|
| 1 | `1 任务书` | `taskbook` / `任务书` | 1:1 复刻封面（含华文行楷校名与双行题目下划线）、独立须知页、主表三大栏与独立末页「四、选题信息」「学院领导意见」 |
| 2 | `2 开题报告` | `proposal` / `开题报告` | 7 列信息表头、四大正文栏、上标引文 `[1]` PDF 内跳转，以及独立成末页的签字与意见页 |
| 3 | `3 指导过程记录表` | `guidance` / `指导过程记录表` | **同时兼容** Markdown 表格（`\| 时间 \| 讨论内容 \| 指导教师签名 \|`）与二级标题分条（`## 日期`）；不足 5 条自动补齐 5 行（1 页），超长/超 5 条自动跨页并重复表头 |
| 4 | `4 中期检查表` | `midterm` / `中期检查表` | 4 列基本情况表头 + 目录/进展两大正文区；**强制从「指导教师填写栏目」起另起独立末页**（纯矢量 6 项勾选框 + 指导教师/审查小组两栏签字） |
| 5 | `5 本科毕业论文` | `thesis` / `论文`（默认） | 1:1 复刻 [`SZTU-ACM/SZTU-Thesis-Latex-Template`](https://github.com/SZTU-ACM/SZTU-Thesis-Latex-Template)（封面与声明后双面空白页、目录奇数页补白、罗马/「第 X 页，共 Y 页」页码、图表公式按章编号、`.bib` 自动文献或手工跳转引文） |
| 6 | `6 评阅人评审表` | `review` / `评阅人评审表` | 学院/专业栏、题目/姓名/学号/评阅教师/职称表头、评阅教师评语大框（含签名与年月日）及建议成绩栏，默认精确占满 1 页 A4 |
| 7 | `7 答辩记录表` | `defense` / `答辩记录表` | 时间/地点栏、7 列交叉表头、答辩问答记录区、成员名单及表外「记录员 / 组长 / 年月日」落款行，支持问答数学公式 |
| 8 | `8 成绩考核表` | `grade` / `成绩考核表` | 学院/专业栏、答辩小组成员签名栏、答辩小组意见大框（含组长签名与年月日）及末行成绩栏（带小数点时自动给出取整提示） |

> 所有表格中的**教师评语、成绩、中期勾选、签名与日期字段均支持留空**：在 YAML / 正文中填写则自动排版填入，留空则严格保留官方空白书写格、未勾选框或空白年月日位供打印手签。每类文档均内置可直接修改试用的完整示范 `.md`（点「载入示例」即可查看完整字段写法）。

---

## 字体模式说明

1. **阅读稿 · 开源字体（默认，开箱即用）**：内置 `NotoSerifSC.ttf`、`DejaVuSansMono.ttf` 与 `NewCMMath` 数学字体，任何操作系统打开网页即可直接导出 PDF。
2. **学校模板字体（SZTU）**：使用 Chrome / Edge 的 **「授权读取本机字体」**（Local Font Access API）或点击 **「导入字体文件」** 加载本机 `Times New Roman`、`Arial`、`Courier New`、`SimSun`、`SimHei`、`KaiTi`、`FangSong`（以及可选 `STZhongsong` / `STXingkai` / `FZXiaoBiaoSong-B05S`）后即可按学校原生字体导出。

---

## 仓库结构

| 路径 | 说明 |
|---|---|
| `docs/index.html`、`docs/style.css` | 纯前端单页工作台界面与严格 CSP 策略 |
| `docs/src/` | 纯浏览器模块化引擎：`app.js`（界面与草稿）、`checks.js`（只读格式检查与单位安全修复）、`preview.js`（实时 HTML + KaTeX 预览）、`md2typst.js`（Markdown AST → Typst 组装）、`compiler.js`（Typst WASM 编译与 `pdf-lib` A4 校验） |
| `docs/assets/` | 8 套纯 Typst 版式模板（`*_layout.typ`）、`rules.json`、封面矢量校名 `school_title.pdf`、8 份内置示例 `examples/*.md` 与静态资源版本清单 `version.json` |
| `docs/fonts/` | 内置开源字体及 OFL 许可证 |
| `docs/vendor/` | 自托管固定版本浏览器运行库（`@myriaddreamin/typst.ts` 0.7.0 WASM、`markdown-it`、`KaTeX`、`tex2typst`、`pdf-lib`） |
| `build_pages.py` | 静态资源校验、第三方 vendor 补齐及 `version.json` / `?v=` 缓存版本号刷新脚本 |
| `.github/workflows/pages.yml` | GitHub Pages 手动触发部署备份工作流（仓库默认由 `main` 分支 `/docs` 目录发布） |

---

## 本地预览与开发

1. **本地启动静态预览**（需 Python 3 或任意静态 HTTP 服务器；直接双击 `index.html` 受 `file://` 模块与 WASM 限制无法运行）：

   ```powershell
   python -m http.server -d docs 8080
   ```

   随后浏览器访问 `http://127.0.0.1:8080/`。

2. **修改模板、示例或前端 JS/CSS 后刷新缓存哈希**：

   ```powershell
   python build_pages.py
   ```

   脚本会自动校验 `docs/assets/` 与 `docs/fonts/` 完整性，更新 `docs/assets/version.json` 以及 `docs/index.html`、`docs/src/*.js` 中的 `?v=` 缓存指纹。

---

## 第三方组件与致谢

- 深圳技术大学本科毕业论文格式规范与封面校名横幅 `school_title.pdf` 源自 [`SZTU-ACM/SZTU-Thesis-Latex-Template`](https://github.com/SZTU-ACM/SZTU-Thesis-Latex-Template)（GPL-3.0 许可证），本工具将其完整复刻为零依赖纯 Typst 模板。
- Typst WASM 排版引擎由 [`@myriaddreamin/typst.ts`](https://github.com/Myriad-Dreamin/typst.ts)（v0.7.0）提供，配合 [`markdown-it`](https://github.com/markdown-it/markdown-it)、[`KaTeX`](https://github.com/KaTeX/KaTeX)、[`tex2typst`](https://github.com/qwinsi/tex2typst) 与 [`pdf-lib`](https://github.com/Hopding/pdf-lib) 在浏览器本地自托管运行。
- 开源中文字体源自 [Google Fonts / Noto Serif SC](https://github.com/google/fonts/tree/main/ofl/notoserifsc)（许可证见 `docs/fonts/OFL.txt`），等宽与数学字体源自 `typst-assets`。未分发任何微软或华文商业字体。
