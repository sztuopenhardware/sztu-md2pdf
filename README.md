# cyhhuan-MiniSized · 静态预压缩发行分支

[打开线上工作台](https://md2pdf.tools.sztumems.com/) · [Nginx 配置](deploy/minisized/nginx.conf) · [压缩与校验脚本](precompress.py)

这个分支适合在低带宽网络上自托管论文工作台。它从 `main@1a71b68` 派生，保留全部排版功能、中文字体和浏览器本地 PDF 编译；优化的是**网络传输量**，不是通过裁剪字体或模板缩小功能范围。`docs/` 同时提交原文件和预生成的 `.gz` 文件，服务端无需逐次压缩。仓库体积会增大，浏览器下载量会减少。

| 资源（本版） | 原大小 | gzip 传输量 |
| --- | ---: | ---: |
| 首页主脚本 | 1.08 MB | 0.39 MB |
| Typst 编译器 WASM | 28.33 MB | 10.73 MB |
| 中文正文字体 | 10.89 MB | 6.32 MB |
| 39 个预压缩资源合计 | 44.55 MB | 19.67 MB |

本版验收：39 个 `.gz` 解压后与各自原文件逐字节一致，压缩文件集合的 SHA-256 与线上发布目录一致（`c13b443286e5147cae69133b2ddf057434b67087fc9f2eecbc7c22c0b58ca536`）。这是对当前快照的核对值，不是后续发行的固定值。

**直接预览已提交的发行版**（无需 Node、无需重新构建）：

```sh
git clone --branch cyhhuan-MiniSized --single-branch https://github.com/sztuopenhardware/sztu-md2pdf.git
cd sztu-md2pdf
docker compose -f deploy/minisized/compose.yaml up -d
curl -I -H "Accept-Encoding: gzip" http://127.0.0.1:5246/vendor/typst_ts_web_compiler_bg.wasm
```

打开 [本机预览](http://127.0.0.1:5246/)。上述响应应有 `Content-Type: application/wasm`、`Content-Encoding: gzip` 和 `Vary: Accept-Encoding`；不接受 gzip 的客户端仍获取原文件。带内容指纹的脚本缓存一年，字体一天，未带指纹的第三方资源一小时，首页与版本清单每次复验。预览仅监听本机，不包含线上证书、私钥或账户配置。GitHub Pages 与 Vite 预览不使用这份 Nginx 配置。

**更新发行版：**修改源码后依次运行 `npm ci`、`npm run build`、`python build_pages.py`、`python precompress.py --check`（Python 3.9+）。若只需校验当前分支，直接运行最后一条即可；它不修改文件，会检查缺失、过期和多余的压缩包。发布时将整个 `docs/` 作为同一版替换，不能只复制新的原文件而保留旧的 `.gz`。

---

<p align="center">
  <img src="./assets/readme/hero.svg" width="100%" alt="文档工作台 sztu-md2pdf：基于 React 与 Typst WASM 的深圳技术大学浏览器本地 Markdown 排版工具集，覆盖 A4 论文表格与 A3 矢量海报">
</p>

<p align="center">
  压缩版网页 入口：<a href="https://md2pdf.tools.sztumems.com"><strong>https://md2pdf.tools.sztumems.com</strong></a>
  &nbsp;·&nbsp;
  <a href="#本科毕业论文工作台9-类文档">13 类官方模板</a>
  &nbsp;·&nbsp;
  <a href="#本地编译机制与隐私边界">本地编译机制</a>
  &nbsp;·&nbsp;
  <a href="#本地开发与构建">快速开始与开发</a>
</p>

<p align="center">
  <img src="./assets/readme/workbench-light.png" width="100%" alt="文档工作台本科毕业论文浅色模式界面实景：顶部三模块切换栏、左侧 Markdown 与 YAML 编辑区、右侧实时预览区及操作栏">
</p>

<details open>
  <summary>查看海报编辑室实景（A3 矢量 SVG 实时预览）</summary>
  <br>
  <p align="center">
    <img src="./assets/readme/workbench-poster.png" width="100%" alt="文档工作台海报编辑室界面实景：左侧 Markdown 文稿、字号行距微调条与右侧等比 A3 讲座海报矢量 SVG 实时预览">
  </p>
</details>

<details>
  <summary>查看深色模式界面预览</summary>
  <br>
  <p align="center">
    <img src="./assets/readme/workbench-dark.png" width="100%" alt="文档工作台深色模式界面实景：支持一键切换深浅主题">
  </p>
</details>

基于 React + `styled-components` + Vite 构建的浏览器本地文档排版单页应用（SPA），无需安装 TeX Live、XeLaTeX、Word、Python 或 Pandoc。打开网页即可通过顶部导航在 <strong>「本科毕业论文」「项目报告」「海报」</strong> 三大模块间原地无刷新切换，在本地完成格式检查、实时预览与 1:1 对齐深圳技术大学官方模板的标准 **A4 论文表格**和 **A3 矢量讲座海报** PDF 导出。**全程无服务器上传，文稿与附件始终保留在本机浏览器。**

---

<p align="center">
  <img src="./assets/readme/section-docs.svg" width="100%" alt="01 三大模块、13 类官方模板一站覆盖">
</p>

### 本科毕业论文工作台（9 类文档）

在顶部「文档类型」下拉框可直接切换，或直接上传带有 `doc-type` YAML 声明的 `.md` 文件自动识别切换：

| 序号 | 下拉框名称 | `doc-type` 值 / 别名 | 核心排版特性与 Markdown 约定 |
| --- | --- | --- | --- |
| 1 | `1 任务书` | `taskbook` / `任务书` | 对齐官方模板封面（含华文行楷校名与双行题目下划线）、独立须知页、主表三大栏与独立末页「四、选题信息」「学院领导意见」 |
| 2 | `2 开题报告` | `proposal` / `开题报告` | 7 列信息表头、四大正文栏、上标引文 `[1]` PDF 内跳转，以及独立成末页的签字与意见页 |
| 3 | `3 指导过程记录表` | `guidance` / `指导过程记录表` | **同时兼容** Markdown 表格（`\| 时间 \| 讨论内容 \| 指导教师签名 \|`）与二级标题分条（`## 日期`）；不足 5 条自动补齐 5 行（1 页），超长/超 5 条自动跨页并重复表头 |
| 4 | `4 中期检查表` | `midterm` / `中期检查表` | 4 列基本情况表头 + 目录/进展两大正文区；**强制从「指导教师填写栏目」起另起独立末页**（纯矢量 6 项勾选框 + 指导教师/审查小组两栏签字） |
| 5 | `5 指导教师评审表` | `advisor_review` / `指导教师评审表` | 学院/专业栏、题目/姓名/学号/指导教师/职称表头、指导教师评语大框（含签名与年月日）、分工情况栏及建议成绩栏，严格单页（`SINGLE_PAGE_OVERFLOW` 门禁） |
| 6 | `6 评阅人评审表` | `review` / `评阅人评审表` | 学院/专业栏、题目/姓名/学号/评阅教师/职称表头、评阅教师评语大框（含签名与年月日）及建议成绩栏，严格单页（`SINGLE_PAGE_OVERFLOW` 门禁） |
| 7 | `7 答辩记录表` | `defense` / `答辩记录表` | 时间/地点栏、7 列交叉表头、答辩问答记录区、成员名单及表外「记录员 / 组长 / 年月日」落款行，支持问答数学公式，严格单页 |
| 8 | `8 成绩考核表` | `grade` / `成绩考核表` | 学院/专业栏、答辩小组成员签名栏、答辩小组意见大框（含组长签名与年月日）及末行成绩栏（带小数点时自动给出取整提示），严格单页 |
| 9 | `9 毕业论文（设计）` | `thesis` / `毕业论文（设计）`（默认） | 对齐 [`sztu-thesis-toolkit`](https://github.com/AmaziiingChen/sztu-thesis-toolkit) 2026 规范与 [`SZTU-ACM/SZTU-Thesis-Latex-Template`](https://github.com/SZTU-ACM/SZTU-Thesis-Latex-Template)（封面与声明后双面空白页、目录与摘要奇数页补白、罗马/「第 X 页」页码、图表公式按章编号、GB/T 7714-2025 参考文献或手工跳转引文） |

### 项目报告编辑室（3 类文档）

切换顶部胶囊导航至「项目报告」，即可编写《工程项目实践》课程报告与配套表格：

| 序号 | 下拉框名称 | `doc-type` 值 / 别名 | 核心排版特性与 Markdown 约定 |
| --- | --- | --- | --- |
| 1 | `1 实践课程报告` | `practice_report` / `practice-report` / `实践课程报告` / `项目报告` | 生成含课程编号/任课教师/实践地点的官方封面、自动目录、对齐 2026 毕业论文规范的正文（图表公式按章编号）以及独立教师批阅与成绩末页 |
| 2 | `2 优等成绩申请表` | `honors_application` / `honors-application` / `优等成绩申请表` | 按「附件4-优等成绩申请表」8 列结构排版，自动计算累计学时与纯矢量勾选框；固定 2 页（第 2 页含成绩评定小组意见与官方「填表说明」） |
| 3 | `3 成绩登记表` | `grade_register` / `grade-register` / `成绩登记表` | 按「附件5-(新)成绩登记表」9 列结构排版，自动按 20%/50%/30% 权重计算总分、统计授课人数、多页重复表头并附纯矢量绩点对照表 |

### 海报编辑室（1 类文档）

切换顶部胶囊导航至「海报」，即可用 Markdown 生成可印刷的矢量宣传海报：

| 序号 | 下拉框名称 | `doc-type` 值 / 别名 | 核心排版特性与 Markdown 约定 |
| --- | --- | --- | --- |
| 1 | `1 讲座海报` | `lecture_poster` / `lecture-poster` / `poster` / `讲座海报` / `活动海报` / `海报` | 等比实时 Typst SVG 预览、字号/行距微调条与底部间距溢出提示、主讲人头像自动居中正圆裁切、自定义二维码与联系方式、内置 MiSans 字体，一键导出单页纵向 **A3（297mm × 420mm）** 矢量 PDF |

> 所有表格中的**教师评语、成绩、中期勾选、签名与日期字段均支持留空**：填写则自动排版填入，留空则严格保留官方空白书写格、未勾选框或空白年月日位供打印手签。每类文档均内置可直接修改试用的完整示范文稿（点击「载入示例」即可查看）。

---

<p align="center">
  <img src="./assets/readme/section-architecture.svg" width="100%" alt="02 零安装、零上传：浏览器本地排版机制">
</p>

<p align="center">
  <img src="./assets/readme/workflow.svg" width="100%" alt="浏览器本地四步排版流水线：编写与导入、实时预览校验、Typst WASM 本地编译渲染、标准 A4/A3 PDF 导出与 Strict CSP 隐私边界">
</p>

### 本地编译机制与隐私边界

- **即时预览与交互式插图排布**：编辑器通过 `markdown-it` 与自托管 KaTeX 实时同步渲染，内置 `rules.json` 规则检查器定位格式问题行；论文与报告模式支持点击预览区插图打开 `FigureLayoutModal`，可视化调整缩放比例、多图并排组与交叉引用。
- **海报等比矢量预览与排版微调**：海报模式调用自托管 `typst_ts_renderer_bg.wasm` 实时渲染等比 A3 SVG，配合 `PosterTypographyBar` 快捷调整标题/正文/行距并实时提醒底部间距溢出。
- **纯前端 WASM 编译与单页门禁**：通过 `tex2typst` 将 LaTeX 公式转换为 Typst 语法，由 `@myriaddreamin/typst.ts` WASM 引擎编译 13 套官方 `.typ` 模板，再经 `pdf-lib` 拼合矢量校名封面（`school_title.pdf`）；单页表格内置 `SINGLE_PAGE_OVERFLOW` 门禁防止意外跨页。
- **多轨字体策略**：论文与表格默认内置开源阅读字体（子集化 Noto Serif SC / NewCMMath / DejaVu Sans Mono），正式提交时可通过浏览器 Local Font Access API 读取本机学校规定字体或手动导入字体文件；海报模式默认内置 MiSans 字体开箱即用。
- **严格隐私隔离**：生产构建注入严格内容安全策略（`default-src 'none'; connect-src 'self'`），文稿、插图、头像二维码与 `.bib` 文献库全程仅在本地浏览器内存中处理。

---

<p align="center">
  <img src="./assets/readme/section-quickstart.svg" width="100%" alt="03 一分钟上手：在线使用或本地二次开发">
</p>

### 在线使用（零配置）

1. 打开 **[https://sztuopenhardware.github.io/sztu-md2pdf/](https://sztuopenhardware.github.io/sztu-md2pdf/)**。
2. 在顶部选择「本科毕业论文」「项目报告」或「海报」，点「载入示例」体验对应模板，或点击「导入文稿」拖入 `.md` 及插图 / `.bib` / 头像二维码附件。
3. 核对右侧实时预览与「格式检查」结果后，点击「导出 PDF」即可下载标准 A4 或 A3 文档。

### 本地开发与构建

```powershell
# 1. 安装前端依赖（仅需 Node.js >= 18）
npm install

# 2. 启动本地实时热更新预览（默认 http://127.0.0.1:5173/）
npm run dev

# 3. 构建生产静态产物到 docs/ 并刷新版本清单（需 Python 3）
npm run build
python build_pages.py
```

### 仓库结构

| 路径 | 说明 |
| --- | --- |
| `index.html`、`vite.config.js`、`package.json` | Vite + React 工程入口与生产构建配置（注入 Strict CSP 并输出至 `docs/`） |
| `src/App.jsx`、`src/styles/GlobalStyle.js` | 单页应用外壳、顶部三模块胶囊导航（`TopNavRadio`）与浅/深色主题设计系统 |
| `src/components/` | `ThesisWorkbench.jsx`（工作台核心）、`FigureLayoutModal.jsx`（插图排布弹窗）、`PosterTypographyBar.jsx`（海报排版微调条）、`DocTypeSelect.jsx`、`CodeEditorPane.jsx`、`ExportButton.jsx` 等组件 |
| `src/lib/` | `docConfig.js`、`checks.js`、`md2typst.js`、`figureLayout.js`、`preview.js`、`compiler.js` |
| `docs/` | GitHub Pages 发布目录，含构建产物、13 套官方 `.typ` 模板与示例、自托管 SVG/字体及 WASM 运行时 |
| `assets/readme/` | README 首页使用的项目原生 SVG 视觉模块与工作台实景截图 |
| `build_pages.py` | 校验 `docs/assets/`、`docs/fonts/`、`docs/vendor/` 完整性并生成 `docs/assets/version.json` |
| `.github/workflows/pages.yml` | GitHub Pages 手动触发部署备份工作流（仓库默认由 `main` 分支 `/docs` 目录发布） |
