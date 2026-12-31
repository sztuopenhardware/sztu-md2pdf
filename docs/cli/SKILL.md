---
name: sztu-md2pdf
description: 使用 sztu-md2pdf 官方本地 Node.js CLI 将 Markdown 编译为深圳技术大学标准 PDF（毕业论文、任务书、开题报告、评审表、项目报告、A3 讲座海报、课程教学大纲等 15 类模板），无需打开浏览器、无需上传文件或手动导入字体。
---

# sztu-md2pdf 本地编译技能

当用户要求把 Markdown 转为深圳技术大学（SZTU）模板 PDF，或提到 `https://sztuopenhardware.github.io/sztu-md2pdf/` 时，**优先使用本机 Node.js CLI 编译**，不要通过浏览器逐次点击网页导入文档和字体。网页端仅供人工在线试用与交互微调。

## 1. 确保本地 CLI 脚本就绪

需要 `Node.js >= 18`（无需 `git`、`npm`、Typst、TeX Live 或 Python）。

### Windows (PowerShell)

```powershell
$dir = "$env:LOCALAPPDATA\sztu-md2pdf"
$cli = "$dir\sztu-md2pdf.mjs"
if (-not (Test-Path $cli)) {
  New-Item -ItemType Directory -Force -Path $dir | Out-Null
  Invoke-WebRequest -Uri "https://sztuopenhardware.github.io/sztu-md2pdf/cli/sztu-md2pdf.mjs" -OutFile $cli
}
```

### macOS / Linux (Bash)

```bash
DIR="${XDG_CACHE_HOME:-$HOME/.cache}/sztu-md2pdf"
CLI="$DIR/sztu-md2pdf.mjs"
if [ ! -f "$CLI" ]; then
  mkdir -p "$DIR"
  curl -fsSL "https://sztuopenhardware.github.io/sztu-md2pdf/cli/sztu-md2pdf.mjs" -o "$CLI"
fi
```

如遇模板升级需要更新 CLI 本体，重新下载覆盖 `$cli` 即可；`.typ` 模板与规则会由 CLI 按 `assets/version.json` 自动增量刷新。

## 2. 执行本地编译

```bash
node "$CLI" "<input.md>" -o "<output.pdf>" --json
```

关键行为说明：
- **自动识别类型**：读取 YAML Frontmatter 中的 `doc-type`（或通过 `-t <docType>` 显式指定）。运行 `node "$CLI" --list-types` 可查看全部 15 类。
- **自动解析附件**：自动从输入 `.md` 同目录/相对路径加载图片、头像、二维码、`.bib`（如文内引用且同目录恰好存在单个 `.bib` 文件），也可用 `--attach <path>`、`--bib <path>`、`--front-pdf <path>` 显式传入。
- **默认字体策略**：
  - 除海报外的 13 类文档默认 `--mode school`，自动扫描操作系统字体目录并校验 6 类核心学校字体（`SimSun`、`SimHei`、`KaiTi`、`FangSong`、`Times New Roman`、`Courier New`）。
  - 若报错缺失核心学校字体，请如实向用户说明缺失字体；只有用户允许预览降级时，才使用 `--mode reading`，或用 `--font-dir <dir>` 指向用户提供的字体目录。
  - 海报类（`lecture_poster`、`zd_seminar_poster`）默认 `--mode reading`（内置 MiSans 字体）。
- **仅格式检查**：先快速验证语法与结构问题时可加 `--check-only --json`（不启动 WASM，瞬时完成）。
- **离线复用缓存**：网络受限且曾运行过时可加 `--offline`。

## 3. 错误处理与校验

- `--json` 模式下，进度输出在 `stderr`，结果 JSON 输出在 `stdout`。
- 若返回 `status: "error"` 且包含 `issues`，按行号修复 Markdown 中的结构错误后重新运行。
- 若遇到 `SINGLE_PAGE_OVERFLOW`（评审表、答辩记录表、成绩考核表严格单页）或海报超出 A3 单页安全区，请精简文字或调整海报字号/行距后重试，不要绕过门禁。
- 导出后如环境具备 PDF 检查工具，建议确认页数、尺寸与嵌入字体符合预期，并提醒用户提交前人工复核 `issues` 中的 `review` 提示项。

## 4. 支持的 `doc-type`

`taskbook`、`proposal`、`guidance`、`midterm`、`advisor_review`、`review`、`defense`、`grade`、`thesis`、`practice_report`、`honors_application`、`grade_register`、`lecture_poster`、`zd_seminar_poster`、`course_syllabus`（完整别名见 https://sztuopenhardware.github.io/sztu-md2pdf/llms.txt）。
