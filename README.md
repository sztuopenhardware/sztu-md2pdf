# 论文工作台 · 深圳技术大学 Markdown → PDF 工具集（React + Vite）

在线访问：**https://sztuopenhardware.github.io/sztu-md2pdf/**

基于 React + `styled-components` + Vite 构建的浏览器本地排版单页应用（SPA），无需安装 TeX Live / XeLaTeX / Word / Python / Pandoc，打开网页即可通过顶部导航在「本科毕业论文」与「项目报告」之间原地无刷新切换，在本地完成格式检查、实时数学公式预览与 1:1 对齐深圳技术大学官方模板的标准 A4 PDF 导出。**全程无服务器上传，文稿与附件始终保留在本机浏览器。**

---

## 本科毕业论文与过程表格（支持 8 类文档）

在「本科毕业论文」工作台顶部「文档类型」下拉框可直接切换，或上传顶部带有 `doc-type` 声明的 `.md` 文件自动识别切换：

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

> 所有表格中的**教师评语、成绩、中期勾选、签名与日期字段均支持留空**：填写则自动排版填入，留空则严格保留官方空白书写格、未勾选框或空白年月日位供打印手签。每类文档均内置可直接修改试用的完整示范文稿（点「载入示例」即可查看）。

---

## 本地开发与构建

```powershell
# 1. 安装前端依赖（仅需 Node.js >= 18）
npm install

# 2. 启动本地实时热更新预览（默认 http://127.0.0.1:5173/）
npm run dev

# 3. 构建生产静态产物到 docs/ 并刷新版本清单
npm run build
python build_pages.py
```

---

## 仓库结构

| 路径 | 说明 |
|---|---|
| `index.html`、`vite.config.js`、`package.json` | Vite + React 工程入口与生产构建配置（输出至 `docs/`） |
| `src/App.jsx`、`src/styles/GlobalStyle.js` | 单页应用外壳、Apple 风格顶部胶囊切换栏（`TopNavRadio`）与全局主题样式 |
| `src/components/` | `TopNavRadio.jsx`（顶部导航）、`ExportButton.jsx`（导出旋转加载按钮）、`ThesisWorkbench.jsx`（8 类文档工作台）、`ProjectReportView.jsx`（项目报告模块） |
| `src/lib/` | `docConfig.js`、`checks.js`、`md2typst.js`、`preview.js`、`compiler.js` |
| `docs/` | GitHub Pages 发布目录，含构建产物 `index.html` / `bundle/` 及自托管 `assets/`、`fonts/`、`vendor/` |
| `build_pages.py` | 校验 `docs/assets/`、`docs/fonts/`、`docs/vendor/` 完整性并生成 `docs/assets/version.json` |
| `.github/workflows/pages.yml` | GitHub Pages 手动触发部署备份工作流（仓库默认由 `main` 分支 `/docs` 目录发布） |
