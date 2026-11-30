import { examine, unifiedDiff } from "./checks.js";
import { renderPreview } from "./preview.js";
import { uriKey } from "./md2typst.js";
import {
  buildPdf,
  loadLocalSystemFonts,
  loadManualFontFiles,
  loadRulesAndExample,
  supportsLocalFontsApi,
} from "./compiler.js";

const $ = (id) => document.getElementById(id);
const src = $("source");
const frame = $("preview");
const MAX_MD = 1024 * 1024;
const MAX_ATTACHMENTS = 99;
const STORAGE_KEY = "thesis-desk-sztu-pages-v1";

const files = new Map();
const urls = [];
let initData = null;
let dirty = false;
let currentName = "示例论文.md";
let rev = 0;
let timer = null;
let liveSeq = 0;
let building = false;
let lastUndo = null;
let schoolFontBuffers = [];
let schoolFontLabel = "";
let schoolHasZhongsong = false;
let schoolHasCalibri = false;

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
  return currentName.replace(/\.(md|markdown|txt)$/i, "").replace(/[\\/:*?"<>|]/g, "_") || "论文";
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
  try {
    sessionStorage.setItem(
      STORAGE_KEY,
      JSON.stringify({ name: currentName, source: src.value, dirty, hadFiles: files.size > 0 })
    );
  } catch {}
}

const paperCSS =
  'body{color:#263c36;background:#fff;margin:0;padding:25px clamp(18px,4vw,55px) 55px;font:16px/1.8 "Times New Roman","SimSun",serif;overflow-wrap:anywhere}' +
  "h1,h2,h3,h4{line-height:1.35;margin:1.1em 0 .45em}h1{font-size:24px}h2{font-size:20px}h3{font-size:17px}" +
  ".paper-title{font-weight:700;font-size:27px;margin:0 0 20px;border-bottom:1px solid #ccd8d3;padding-bottom:14px}" +
  ".unlinked{color:#88542f;background:#fff3e5;padding:3px 6px}p{margin:.65em 0}" +
  "table{border-collapse:collapse;margin:1em auto}th,td{border-bottom:1px solid #bdccc4;padding:4px 12px}th{border-top:2px solid #647e70}" +
  "pre{background:#f0f5f2;white-space:pre-wrap;padding:12px}code{font-size:.9em;background:#f0f5f2}" +
  "figure{text-align:center;margin:1em 0}img,math{max-width:100%}figcaption,caption{color:#486759}" +
  "blockquote{border-left:2px solid #98b8a9;padding-left:14px}.math-block{overflow-x:auto;padding:4px 0;text-align:center}";

const katexCssUrl = new URL("./vendor/katex/katex.min.css", location.href).href;

function updatePreview(seq) {
  try {
    const r = renderPreview(src.value);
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
    frame.srcdoc =
      '<!doctype html><html lang="zh-CN"><head><meta charset="utf-8">' +
      '<meta http-equiv="Content-Security-Policy" content="default-src \'none\'; style-src \'self\' \'unsafe-inline\'; font-src \'self\' data:; img-src data:; base-uri \'none\'; form-action \'none\'">' +
      `<link rel="stylesheet" href="${safe(katexCssUrl)}"><style>${paperCSS}</style></head><body>` +
      (r.title ? `<div class="paper-title">${safe(r.title)}</div>` : "") +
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
  const [fixed, issues] = examine(src.value);
  const diff = unifiedDiff(src.value, fixed, "原稿", "修订稿");
  const el = dbox("格式检查");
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

async function importMD(f) {
  if (!f) return;
  if (!/\.(md|markdown|txt)$/i.test(f.name) || f.size > MAX_MD) {
    throw new Error("请选择不超过 1 MiB 的 UTF-8 Markdown 文件。");
  }
  const txt = new TextDecoder("utf-8", { fatal: true }).decode(await f.arrayBuffer());
  if (!discard()) return;
  src.value = txt;
  currentName = f.name;
  dirty = false;
  files.clear();
  updateCount();
  changed(false);
  note("已导入 " + currentName + "；原文件不会被覆盖。");
}

function updateCount() {
  $("assetCount").textContent = String(files.size);
}

function assetsPane() {
  const el = dbox("稿件附件");
  el.append(
    tag(
      "p",
      `可添加 PNG、JPG、WebP、SVG 图片、一份 .bib 文献库和一份可选的 A4 前置 PDF（默认由模板自动生成深圳技术大学封面与诚信声明；上传前置 PDF 时将直接替代）。按唯一文件名匹配文中相对路径，最多 ${MAX_ATTACHMENTS} 个，单件 12 MiB，总计 22 MiB。`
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
      attachments: [...files.values()],
      schoolFontBuffers,
      hasZhongsong: schoolHasZhongsong,
      hasCalibri: schoolHasCalibri,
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
  note("当前编辑内容已另存为 MD。");
});

action("rules", () => {
  const d = dbox("深圳技术大学本科模板规则与自动化边界");
  for (const r of initData.rulesJson.rules) {
    const row = tag("div", undefined, "entry");
    row.append(tag("strong", `${r.id} · ${r.mode} · ${r.page} `), tag("span", r.rule));
    d.append(row);
  }
});

action("example", () => {
  if (!discard()) return;
  files.clear();
  updateCount();
  currentName = "示例论文.md";
  src.value = initData.example;
  dirty = false;
  changed(false);
  note("已加载示例。");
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
    let saved = null;
    try {
      saved = JSON.parse(sessionStorage.getItem(STORAGE_KEY));
    } catch {}
    src.value = saved?.source ?? initData.example;
    currentName = saved?.name || currentName;
    dirty = Boolean(saved?.dirty);
    setFont();
    src.disabled = false;
    changed(false);
    note(
      saved?.hadFiles
        ? "已恢复本标签的文字草稿，请重新添加附件。"
        : "就绪。纯前端 WASM 模式已加载，可以导入 Markdown 或直接编辑示例。"
    );
  } catch (e) {
    note("初始化失败：" + e.message, true);
  }
})();
