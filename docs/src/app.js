import { examine, unifiedDiff } from "./checks.js?v=6ebf504b";
import { renderPreview } from "./preview.js?v=6ebf504b";
import { uriKey } from "./md2typst.js?v=6ebf504b";
import {
  buildPdf,
  loadLocalSystemFonts,
  loadManualFontFiles,
  loadRulesAndExample,
  supportsLocalFontsApi,
} from "./compiler.js?v=6ebf504b";

const $ = (id) => document.getElementById(id);
const src = $("source");
const frame = $("preview");
const MAX_MD = 1024 * 1024;
const MAX_ATTACHMENTS = 99;
const STORAGE_KEY = "thesis-desk-sztu-pages-v2";
const LEGACY_STORAGE_KEY = "thesis-desk-sztu-pages-v1";
const DEFAULT_NAMES = {
  thesis: "示例论文.md",
  taskbook: "02-202300102047-陈柏熹-任务书.md",
  proposal: "03-202300102047-陈柏熹-开题报告.md",
};
const DOC_COPY = {
  thesis: {
    kicker: "SZTU　/　深圳技术大学本科毕业论文（纯前端 WASM）",
    desc: "全部检查与 Typst PDF 排版均在当前浏览器本地运行，按 SZTU-Thesis-Latex-Template 规范生成，不上传任何文稿与图片。",
    footer: "深圳技术大学本科模板 · SZTU-Thesis-Latex-Template (Typst) · GitHub Pages WASM 版",
    placeholder: "# 绪论\n\n在此输入正文，或拖入 .md 文件。",
  },
  taskbook: {
    kicker: "SZTU　/　深圳技术大学本科毕业论文（设计）任务书（纯前端 WASM）",
    desc: "选择「任务书」模式后，上传或编辑任务书 Markdown，即可在浏览器本地导出 1:1 对齐官方模板的标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）任务书模板 · 1:1 Typst 复刻 · GitHub Pages WASM 版",
    placeholder: "---\ntitle: 基于...\nyear: 2027\n---\n\n# 基本内容与要求\n\n在此输入任务书正文，或拖入 .md 文件。",
  },
  proposal: {
    kicker: "SZTU　/　深圳技术大学本科毕业论文（设计）开题报告（纯前端 WASM）",
    desc: "选择「开题报告」模式后，上传或编辑开题报告 Markdown，即可在浏览器本地导出 1:1 对齐官方模板且签字栏独立成末页的标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）开题报告模板 · 1:1 Typst 复刻 · GitHub Pages WASM 版",
    placeholder: "---\ndoc-type: proposal\ntitle: 基于...\nauthor: 姓名\nstudent-id: \"202300000000\"\n---\n\n# 本选题的意义及国内外发展状况\n\n在此输入开题报告正文，或拖入 .md 文件。",
  },
};

const files = new Map();
const urls = [];
let initData = null;
let docType = "thesis";
let dirty = false;
let currentName = DEFAULT_NAMES.thesis;
let drafts = {
  thesis: { name: DEFAULT_NAMES.thesis, source: "", dirty: false },
  taskbook: { name: DEFAULT_NAMES.taskbook, source: "", dirty: false },
  proposal: { name: DEFAULT_NAMES.proposal, source: "", dirty: false },
};
let rev = 0;
let timer = null;
let liveSeq = 0;
let building = false;
let lastUndo = null;
let schoolFontBuffers = [];
let schoolFontLabel = "";
let schoolHasZhongsong = false;
let schoolHasCalibri = false;
let schoolHasXingkai = false;

const safe = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));

function note(s, bad = false) {
  $("status").textContent = s;
  $("status").classList.toggle("error", bad);
}

function tag(n, text, cl) {
  const el = document.createElement(n);
  if (text !== undefined) el.textContent = text;
  if (cl) el.className = cl;
  return el;
}

function action(id, fn) {
  $(id).addEventListener("click", () => Promise.resolve().then(fn).catch((e) => note(e.message, true)));
}

function button(label, fn) {
  const el = tag("button", label);
  el.onclick = () => Promise.resolve().then(fn).catch((e) => note(e.message, true));
  return el;
}

function filenameBase() {
  return currentName.replace(/\.(md|markdown|txt)$/i, "").replace(/[\\/:*?"<>|]/g, "_") || (docType === "taskbook" ? "任务书" : docType === "proposal" ? "开题报告" : "论文");
}

function download(blob, filename, retain = false) {
  const u = URL.createObjectURL(blob);
  const a = tag("a", "下载 PDF", "button");
  a.href = u;
  a.download = filename;
  if (retain) {
    urls.push(u);
    return a;
  }
  a.click();
  setTimeout(() => URL.revokeObjectURL(u), 30000);
  return a;
}

function discard() {
  return !dirty || confirm("替换当前编辑内容？如需保留，请先点「保存 MD」。");
}

function forgetResult() {
  for (const u of urls.splice(0)) URL.revokeObjectURL(u);
  $("downloads").replaceChildren();
  $("result").hidden = true;
}

function syncCopy() {
  const c = DOC_COPY[docType];
  $("kicker").textContent = c.kicker;
  $("introDesc").textContent = c.desc;
  $("footerSpec").textContent = c.footer;
  src.placeholder = c.placeholder;
  $("docType").value = docType;
}

function saveDrafts() {
  drafts[docType] = { name: currentName, source: src.value, dirty };
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ docType, drafts, hadFiles: files.size > 0 })
    );
  } catch {}
}

function changed(mark = true) {
  rev++;
  if (mark) dirty = true;
  lastUndo = null;
  forgetResult();
  $("filename").textContent = currentName;
  $("stats").textContent = src.value.length.toLocaleString() + " 字符";
  $("draftState").textContent = dirty ? "· 已编辑" : "";
  clearTimeout(timer);
  $("previewState").textContent = "更新中";
  const v = ++liveSeq;
  timer = setTimeout(() => updatePreview(v), 180);
  saveDrafts();
}

const paperCSS =
  'body{color:#263c36;background:#fff;margin:0;padding:25px clamp(18px,4vw,55px) 55px;font:16px/1.8 "Times New Roman","SimSun",serif;overflow-wrap:anywhere}' +
  "h1,h2,h3,h4{line-height:1.35;margin:1.1em 0 .45em}h1{font-size:24px}h2{font-size:20px}h3{font-size:17px}" +
  ".paper-title{font-weight:700;font-size:27px;margin:0 0 20px;border-bottom:1px solid #ccd8d3;padding-bottom:14px}" +
  ".tb-meta-card{background:#f5faf7;border:1px solid #bfd3c8;border-radius:6px;padding:14px 16px;margin:0 0 20px;font-size:14px;line-height:1.65}" +
  ".tb-meta-head{font-weight:700;color:#12664f;margin-bottom:8px;font-size:15px}" +
  ".tb-meta-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px}.tb-meta-full{grid-column:1 / -1}" +
  ".unlinked{color:#88542f;background:#fff3e5;padding:3px 6px}p{margin:.65em 0}" +
  "table{border-collapse:collapse;margin:1em auto}th,td{border-bottom:1px solid #bdccc4;padding:4px 12px}th{border-top:2px solid #647e70}" +
  "pre{background:#f0f5f2;white-space:pre-wrap;padding:12px}code{font-size:.9em;background:#f0f5f2}" +
  "figure{text-align:center;margin:1em 0}img,math{max-width:100%}figcaption,caption{color:#486759}" +
  "blockquote{border-left:2px solid #98b8a9;padding-left:14px}.math-block{overflow-x:auto;padding:4px 0;text-align:center}";

const katexCssUrl = new URL("./vendor/katex/katex.min.css", location.href).href;

function renderTaskbookCard(m) {
  if (!m) return "";
  const val = (v) => (v ? safe(v) : '<span class="muted">（未填）</span>');
  const nature = m["topic-nature"] || "未勾选";
  const source = m["topic-source"] || "未勾选";
  return (
    '<div class="tb-meta-card"><div class="tb-meta-head">任务书封面与选题信息预览</div><div class="tb-meta-grid">' +
    `<div class="tb-meta-full"><strong>题目：</strong>${val(m["title-single"])}</div>` +
    `<div><strong>届次：</strong>${val(m.year ? `${m.year} 届` : "")}</div>` +
    `<div><strong>编号(学号)：</strong>${val(m["student-id"])}</div>` +
    `<div><strong>学院：</strong>${val(m.department)}</div>` +
    `<div><strong>专业：</strong>${val(m.major)}</div>` +
    `<div><strong>班级：</strong>${val(m["class-name"])}</div>` +
    `<div><strong>学号：</strong>${val(m["student-id"])}</div>` +
    `<div><strong>学生姓名：</strong>${val(m.author)}</div>` +
    `<div><strong>指导教师：</strong>${val(m.supervisor)}</div>` +
    `<div><strong>选题性质：</strong>${safe(nature)}</div>` +
    `<div><strong>选题来源：</strong>${safe(source)}${m["project-id"] ? `（编号 ${safe(m["project-id"])}）` : ""}</div>` +
    "</div></div>"
  );
}

function renderProposalCard(m) {
  if (!m) return "";
  const val = (v) => (v ? safe(v) : '<span class="muted">（未填）</span>');
  return (
    '<div class="tb-meta-card"><div class="tb-meta-head">开题报告表头信息预览</div><div class="tb-meta-grid">' +
    `<div class="tb-meta-full"><strong>题目：</strong>${val(m["title-single"])}</div>` +
    `<div><strong>学生姓名：</strong>${val(m.author)}</div>` +
    `<div><strong>学号：</strong>${val(m["student-id"])}</div>` +
    `<div><strong>专业：</strong>${val(m.major)}</div>` +
    `<div><strong>学院：</strong>${val(m.department)}</div>` +
    `<div class="tb-meta-full"><strong>指导教师：</strong>${val(m.supervisor)}</div>` +
    "</div></div>"
  );
}

function updatePreview(seq) {
  try {
    const r = renderPreview(src.value, docType);
    if (seq !== liveSeq) return;
    const body = r.html.replace(/<img\b[^>]*\bsrc="cid:paperasset-(\d+)"[^>]*>/g, (_, i) => {
      const ref = r.images[Number(i)];
      const item = files.get(uriKey(ref));
      return item && item.dataUrl
        ? `<img alt="${safe(ref)}" src="${item.dataUrl}">`
        : `<span class="unlinked">待添加图片：${safe(ref)}</span>`;
    });
    const oldY = frame.contentWindow?.scrollY || 0;
    frame.onload = () => {
      if (seq === liveSeq) frame.contentWindow.scrollTo(0, oldY);
    };
    const headHtml =
      docType === "taskbook"
        ? renderTaskbookCard(r.taskbookMeta)
        : docType === "proposal"
        ? renderProposalCard(r.proposalMeta)
        : r.title
        ? `<div class="paper-title">${safe(r.title)}</div>`
        : "";
    frame.srcdoc =
      '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\' \'unsafe-inline\'; font-src \'self\' data:; img-src data:; base-uri \'none\'; form-action \'none\'">' +
      `<link rel="stylesheet" href="${safe(katexCssUrl)}"><style>${paperCSS}</style></head><body>` +
      headHtml +
      (body || "<p>输入 Markdown，预览会在这里出现。</p>") +
      "</body></html>";
    $("previewState").textContent = "已同步";
  } catch (e) {
    if (seq === liveSeq) {
      $("previewState").textContent = "预览未更新";
      note(e.message, true);
    }
  }
}

function dbox(title) {
  $("dialogTitle").textContent = title;
  const d = $("dialogContent");
  d.replaceChildren();
  $("dialogActions").replaceChildren();
  if (!$("dialog").open) $("dialog").showModal();
  return d;
}

function goLine(n) {
  $("dialog").close();
  const rows = src.value.split("\n");
  let pos = 0;
  for (let i = 0; i < n - 1; i++) pos += (rows[i] || "").length + 1;
  src.focus();
  src.setSelectionRange(pos, pos + (rows[n - 1] || "").length);
  src.scrollTop = Math.max(0, (n - 3) * 26);
}

function issuesTo(container, items) {
  for (const x of items) {
    const row = tag("div", undefined, "entry");
    const kind = { error: "需先修正", review: "需复核", fixed: "可修复" }[x.level] || x.level;
    row.append(tag("strong", `${x.rule} · ${kind} `), tag("span", x.before));
    if (x.line) row.append(button(`第 ${x.line} 行`, () => goLine(x.line)));
    container.append(row);
  }
}

function checkFormat() {
  const v = rev;
  note("正在检查格式…");
  const [fixed, issues] = examine(src.value, docType);
  const diff = unifiedDiff(src.value, fixed, "原稿", "修订稿");
  const el = dbox(docType === "taskbook" ? "任务书格式检查" : docType === "proposal" ? "开题报告格式检查" : "格式检查");
  const fixes = issues.filter((x) => x.level === "fixed").length;
  const errors = issues.filter((x) => x.level === "error").length;
  el.append(tag("p", `可安全修复 ${fixes} 项，阻断 ${errors} 项。人工复核项不会改写原文。`));
  issuesTo(el, issues);
  if (diff) {
    el.append(tag("h3", "修复前后"), tag("pre", diff, "diff"));
    $("dialogActions").append(
      button("应用安全修复", () => {
        if (rev !== v) throw new Error("稿件已变化，请重新检查。");
        const old = src.value;
        src.value = fixed;
        changed();
        lastUndo = old;
        $("dialog").close();
        note("安全修复已应用。可在「格式检查」中撤销，或保存为新的 MD。");
      })
    );
  }
  if (lastUndo !== null) {
    $("dialogActions").append(
      button("撤销上次修复", () => {
        src.value = lastUndo;
        changed();
        $("dialog").close();
        note("已恢复上次修复前的文本。");
      })
    );
  }
  note("检查完成。");
}

function detectExplicitDocType(txt) {
  const m = txt.match(/^\ufeff?---\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)(?:\r?\n|$)/);
  if (!m) return null;
  const dm = m[1].match(/^(?:doc-type|doc_type|type)\s*:\s*(.+)$/im);
  if (!dm) return null;
  const v = dm[1].trim().replace(/^["']|["']$/g, "").toLowerCase();
  if (v === "taskbook" || v === "任务书") return "taskbook";
  if (v === "proposal" || v === "开题报告") return "proposal";
  if (v === "thesis" || v === "论文") return "thesis";
  return null;
}

async function importMD(f) {
  if (!f) return;
  if (!/\.(md|markdown|txt)$/i.test(f.name) || f.size > MAX_MD) {
    throw new Error("请选择不超过 1 MiB 的 UTF-8 Markdown 文件。");
  }
  const txt = new TextDecoder("utf-8", { fatal: true }).decode(await f.arrayBuffer());
  if (!discard()) return;
  const explicit = detectExplicitDocType(txt);
  let switched = false;
  if (explicit && explicit !== docType) {
    saveDrafts();
    docType = explicit;
    syncCopy();
    switched = true;
  }
  src.value = txt;
  currentName = f.name;
  dirty = false;
  files.clear();
  updateCount();
  changed(false);
  const label = docType === "taskbook" ? "任务书" : docType === "proposal" ? "开题报告" : "毕业论文";
  note(
    switched
      ? `检测到 doc-type 声明，已自动切换至「${label}」并导入 ${currentName}。`
      : "已导入 " + currentName + "；原文件不会被覆盖。"
  );
}

function updateCount() {
  $("assetCount").textContent = String(files.size);
}

function assetsPane() {
  const el = dbox("稿件附件");
  el.append(
    tag(
      "p",
      docType === "taskbook"
        ? `任务书模式支持添加文内引用的 PNG、JPG、WebP、SVG 图片，按唯一文件名匹配，最多 ${MAX_ATTACHMENTS} 个，单件 12 MiB，总计 22 MiB。`
        : docType === "proposal"
        ? `开题报告模式支持添加文内引用的 PNG、JPG、WebP、SVG 图片，按唯一文件名匹配，最多 ${MAX_ATTACHMENTS} 个，单件 12 MiB，总计 22 MiB。`
        : `可添加 PNG、JPG、WebP、SVG 图片、一份 .bib 文献库和一份可选的 A4 前置 PDF（默认由模板自动生成深圳技术大学封面与诚信声明；上传前置 PDF 时将直接替代）。按唯一文件名匹配文中相对路径，最多 ${MAX_ATTACHMENTS} 个，单件 12 MiB，总计 22 MiB。`
    )
  );
  for (const [k, f] of files) {
    const row = tag("div", undefined, "entry");
    row.append(
      tag("span", `${f.name} · ${Math.ceil(f.size / 1024)} KiB`),
      button("移除", () => {
        files.delete(k);
        updateCount();
        changed(false);
        assetsPane();
      })
    );
    el.append(row);
  }
  if (!files.size) el.append(tag("p", "当前没有附件。"));
  $("dialogActions").append(button("选择附件", () => $("assets").click()));
}

function readDataUrl(f) {
  return new Promise((resolve, reject) => {
    const rd = new FileReader();
    rd.onload = () => resolve(String(rd.result));
    rd.onerror = () => reject(new Error("附件读取失败"));
    rd.readAsDataURL(f);
  });
}

async function addFiles(list) {
  const next = new Map(files);
  for (const f of list) {
    const ext = f.name.split(".").pop().toLowerCase();
    const mime = {
      png: "image/png",
      jpg: "image/jpeg",
      jpeg: "image/jpeg",
      webp: "image/webp",
      svg: "image/svg+xml",
    }[ext];
    if (!mime && !["bib", "pdf"].includes(ext)) throw new Error("不支持：" + f.name);
    if (f.size > 12 * 1024 ** 2 || next.has(f.name.toLowerCase()) || next.size >= MAX_ATTACHMENTS) {
      throw new Error(`附件太大、重名或数量超过 ${MAX_ATTACHMENTS}。`);
    }
    if (!mime && [...next.values()].some((x) => x.ext === ext)) {
      throw new Error("同类文献库或前置 PDF 只能选一份。");
    }
    if ([...next.values()].reduce((n, x) => n + x.size, 0) + f.size > 22 * 1024 ** 2) {
      throw new Error("附件合计超过 22 MiB。");
    }
    const bytes = new Uint8Array(await f.arrayBuffer());
    const dataUrl = mime ? await readDataUrl(f) : "";
    next.set(f.name.toLowerCase(), { name: f.name, size: f.size, mime, ext, bytes, dataUrl });
  }
  files.clear();
  for (const [k, f] of next) files.set(k, f);
  updateCount();
  changed(false);
  assetsPane();
}

function setFont() {
  const reading = $("mode").value === "reading";
  $("schoolFontControls").hidden = reading;
  if (reading) {
    $("fontNote").textContent = "使用内置开源字体，开箱即用，不作学校字体合规声明。";
  } else {
    $("authLocalFonts").hidden = !supportsLocalFontsApi();
    $("fontNote").textContent = schoolFontBuffers.length
      ? `已载入本机/自定义字体（${schoolFontLabel}）；提交前仍需复核。`
      : "请点击「授权读取本机字体」或「导入字体文件」（SimSun/SimHei/KaiTi/Times 等）。";
  }
}

async function build() {
  if (building) return;
  building = true;
  const v = rev;
  const mode = $("mode").value;
  forgetResult();
  $("build").disabled = true;
  $("result").hidden = false;
  $("resultTitle").textContent = "排版中";
  $("progress").value = 0;
  $("log").textContent = "";
  note("正在浏览器本地 WASM 中安全检查并排版…");

  try {
    const out = await buildPdf({
      source: src.value,
      mode,
      docType,
      attachments: [...files.values()],
      schoolFontBuffers,
      hasZhongsong: schoolHasZhongsong,
      hasCalibri: schoolHasCalibri,
      hasXingkai: schoolHasXingkai,
      onEvent: (msg) => {
        if (v !== rev) return;
        $("log").textContent += msg + "\n";
        const m = msg.match(/^\[(\d)\/6\]/);
        if (m) $("progress").value = +m[1];
      },
    });
    if (v !== rev) {
      note("稿件已更改，请为当前版本重新生成 PDF。");
      return;
    }
    const a = download(
      new Blob([out.pdfBytes], { type: "application/pdf" }),
      filenameBase() + (mode === "reading" ? "-阅读稿" : "") + "-" + out.pages + "p.pdf",
      true
    );
    const view = tag("a", "查看 PDF", "button");
    view.href = a.href;
    view.target = "_blank";
    view.rel = "noopener";
    $("downloads").append(
      view,
      a,
      button("保存报告", () =>
        download(
          new Blob([JSON.stringify(out.report, null, 2)], { type: "application/json" }),
          filenameBase() + "-格式报告.json"
        )
      )
    );
    $("progress").value = 6;
    $("resultTitle").textContent = `PDF 已生成 · ${out.pages} 页`;
    $("log").textContent += `共 ${out.seconds} 秒。待复核明细见格式报告。\n`;
    note("PDF 已在本地生成并触发下载；也可点击「查看 PDF」。");
    a.click();
  } catch (e) {
    if (v === rev) {
      $("resultTitle").textContent = "未生成 PDF";
      if (e.issues) {
        for (const x of e.issues.filter((i) => i.level === "error")) {
          $("log").textContent += `第 ${x.line || "—"} 行：${x.before}\n`;
        }
      }
      $("log").textContent += e.message + "\n";
      note(e.message, true);
    }
  } finally {
    building = false;
    $("build").disabled = false;
  }
}

$("mdfile").onchange = async (e) => {
  try {
    await importMD(e.target.files[0]);
  } catch (x) {
    note(x.message, true);
  } finally {
    e.target.value = "";
  }
};

$("assets").onchange = async (e) => {
  try {
    await addFiles([...e.target.files]);
  } catch (x) {
    $("dialogContent").append(tag("p", x.message, "bad"));
  } finally {
    e.target.value = "";
  }
};

$("fontFiles").onchange = async (e) => {
  try {
    const res = await loadManualFontFiles([...e.target.files]);
    if (res.buffers.length) {
      schoolFontBuffers = res.buffers;
      schoolHasZhongsong = Boolean(res.hasZhongsong);
      schoolHasCalibri = Boolean(res.hasCalibri);
      schoolHasXingkai = Boolean(res.hasXingkai);
      schoolFontLabel = `${res.names.length} 个文件`;
      setFont();
      note(`已导入字体文件：${res.names.join("、")}`);
    }
  } catch (x) {
    note(x.message, true);
  } finally {
    e.target.value = "";
  }
};

$("docType").onchange = () => {
  const next = $("docType").value;
  if (next === docType) return;
  saveDrafts();
  docType = next;
  const d = drafts[docType];
  currentName = d.name || DEFAULT_NAMES[docType];
  src.value = d.source || initData.examples[docType];
  dirty = Boolean(d.dirty);
  syncCopy();
  changed(false);
  note(
    docType === "taskbook"
      ? "已切换至「毕业论文（设计）任务书」模式，可直接上传任务书 MD 或基于示例编辑。"
      : docType === "proposal"
      ? "已切换至「毕业论文（设计）开题报告」模式，可直接上传开题报告 MD 或基于示例编辑。"
      : "已切换至「本科毕业论文」模式。"
  );
};

action("open", () => $("mdfile").click());
action("close", () => $("dialog").close());
action("check", checkFormat);
action("build", build);
action("assetBtn", assetsPane);
action("uploadFonts", () => $("fontFiles").click());
action("authLocalFonts", async () => {
  note("请在浏览器弹窗中授权读取本机字体…");
  const res = await loadLocalSystemFonts();
  if (!res.buffers.length) throw new Error("未读取到所需学校字体，请尝试「导入字体文件」或切换「阅读稿」。");
  schoolFontBuffers = res.buffers;
  schoolHasZhongsong = Boolean(res.hasZhongsong);
  schoolHasCalibri = Boolean(res.hasCalibri);
  schoolHasXingkai = Boolean(res.hasXingkai);
  schoolFontLabel = res.foundFamilies.join("、");
  setFont();
  if (res.missingFamilies.length) {
    note(`已读取 ${schoolFontLabel}；缺少：${res.missingFamilies.join("、")}`, true);
  } else {
    note(`已授权读取全部学校字体：${schoolFontLabel}`);
  }
});

action("save", () => {
  download(new Blob([src.value], { type: "text/markdown;charset=utf-8" }), filenameBase() + ".md");
  dirty = false;
  $("draftState").textContent = "· 已下载";
  saveDrafts();
  note("当前编辑内容已另存为 MD。");
});

action("rules", () => {
  const isTb = docType === "taskbook";
  const isPr = docType === "proposal";
  const list = isTb
    ? (initData.rulesJson.taskbook_rules || [])
    : isPr
    ? (initData.rulesJson.proposal_rules || [])
    : initData.rulesJson.rules;
  const d = dbox(
    isTb
      ? "深圳技术大学任务书模板规则与自动化边界"
      : isPr
      ? "深圳技术大学开题报告模板规则与自动化边界"
      : "深圳技术大学本科模板规则与自动化边界"
  );
  for (const r of list) {
    const row = tag("div", undefined, "entry");
    row.append(tag("strong", `${r.id} · ${r.mode} · ${r.page} `), tag("span", r.rule));
    d.append(row);
  }
});

action("example", () => {
  if (!discard()) return;
  files.clear();
  updateCount();
  currentName = DEFAULT_NAMES[docType];
  src.value = initData.examples[docType];
  dirty = false;
  changed(false);
  note(
    docType === "taskbook"
      ? "已加载已填写任务书示例。"
      : docType === "proposal"
      ? "已加载已填写开题报告示例。"
      : "已加载示例。"
  );
});

$("mode").onchange = () => {
  rev++;
  forgetResult();
  setFont();
};

src.oninput = () => changed();
src.onkeydown = (e) => {
  if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === "s") {
    e.preventDefault();
    $("save").click();
  }
};

for (const type of ["dragenter", "dragover", "dragleave", "drop"]) {
  src.addEventListener(type, (e) => {
    if (!e.dataTransfer.types.includes("Files")) return;
    e.preventDefault();
    src.classList.toggle("drag", type === "dragenter" || type === "dragover");
    if (type === "drop") importMD(e.dataTransfer.files[0]).catch((x) => note(x.message, true));
  });
}

(async () => {
  try {
    initData = await loadRulesAndExample();
    drafts.thesis.source = initData.examples?.thesis ?? initData.example;
    drafts.taskbook.source = initData.examples?.taskbook ?? "";
    drafts.proposal.source = initData.examples?.proposal ?? "";
    let saved = null;
    let legacy = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    } catch {}
    if (!saved) {
      try {
        legacy = JSON.parse(sessionStorage.getItem(LEGACY_STORAGE_KEY));
      } catch {}
    }
    if (saved?.drafts) {
      docType = (saved.docType === "taskbook" || saved.docType === "proposal") ? saved.docType : "thesis";
      for (const k of ["thesis", "taskbook", "proposal"]) {
        if (saved.drafts[k] && typeof saved.drafts[k].source === "string") {
          drafts[k] = {
            name: saved.drafts[k].name || DEFAULT_NAMES[k],
            source: saved.drafts[k].source,
            dirty: Boolean(saved.drafts[k].dirty),
          };
        }
      }
    } else if (legacy && typeof legacy.source === "string") {
      drafts.thesis = {
        name: legacy.name || DEFAULT_NAMES.thesis,
        source: legacy.source,
        dirty: Boolean(legacy.dirty),
      };
    }
    const cur = drafts[docType];
    src.value = cur.source;
    currentName = cur.name;
    dirty = cur.dirty;
    syncCopy();
    setFont();
    src.disabled = false;
    changed(false);
    note(
      saved?.hadFiles || legacy?.hadFiles
        ? "已恢复本标签的文字草稿，请重新添加附件。"
        : "就绪。纯前端 WASM 模式已加载，可切换文档类型，导入 Markdown 或直接编辑示例。"
    );
  } catch (e) {
    note("初始化失败：" + e.message, true);
  }
})();
