import "../vendor/typst-main.bundle.js";
import { PDFDocument } from "../vendor/pdf-lib.esm.min.js";
import { examine } from "./checks.js?v=6ebf504b";
import { buildProposalTypstDocument, buildTaskbookTypstDocument, buildTypstDocument } from "./md2typst.js?v=6ebf504b";

export const SCHOOL_FONT_FAMILIES = [
  "Times New Roman",
  "Arial",
  "Courier New",
  "SimSun",
  "SimHei",
  "KaiTi",
  "FangSong",
];

let wasmModulePromise = null;
let schoolTitlePdfPromise = null;
let openFontsPromise = null;
let rulesPromise = null;
let lastVersionManifest = null;

const textFallbackCache = new Map();
const compilerCache = new Map();

function getTypstModule() {
  const mod = globalThis.TypstCompileModule;
  if (!mod) throw new Error("Typst WASM 模块尚未加载完成。");
  return mod;
}

async function fetchBytes(url) {
  const r = await fetch(url);
  if (!r.ok) throw new Error(`资源加载失败（${r.status}）：${url}`);
  return new Uint8Array(await r.arrayBuffer());
}

async function fetchAssetVersions() {
  try {
    const r = await fetch("./assets/version.json", { cache: "no-cache" });
    if (r.ok) {
      const data = await r.json();
      lastVersionManifest = data;
      return data;
    }
  } catch {
    // Offline or local dev without version.json: fall back to last manifest or empty
  }
  return lastVersionManifest || { build: "", assets: {} };
}

function withVersion(url, ver) {
  return ver ? `${url}?v=${encodeURIComponent(ver)}` : url;
}

async function fetchFreshText(relAssetPath, label, manifestOverride = null) {
  const manifest = manifestOverride || (await fetchAssetVersions());
  const ver = manifest?.assets?.[relAssetPath] || "";
  const url = withVersion(`./assets/${relAssetPath}`, ver);
  try {
    const r = await fetch(url, { cache: "no-cache" });
    if (!r.ok) throw new Error(`无法加载 ${label}（${r.status}）`);
    const text = await r.text();
    textFallbackCache.set(relAssetPath, { text, version: ver });
    return { text, version: ver };
  } catch (err) {
    const cached = textFallbackCache.get(relAssetPath);
    if (cached) return cached;
    throw err;
  }
}

export async function loadRulesAndExample() {
  if (!rulesPromise) {
    rulesPromise = (async () => {
      const manifest = await fetchAssetVersions();
      const [rulesRes, exampleRes, taskbookRes, proposalRes] = await Promise.all([
        fetchFreshText("rules.json", "rules.json", manifest),
        fetchFreshText("examples/thesis.md", "示例论文", manifest),
        fetchFreshText("examples/taskbook.md", "任务书示例", manifest),
        fetchFreshText("examples/proposal.md", "开题报告示例", manifest),
      ]);
      const thesisEx = exampleRes.text;
      const taskbookEx = taskbookRes.text;
      const proposalEx = proposalRes.text;
      return {
        rulesJson: JSON.parse(rulesRes.text),
        example: thesisEx,
        examples: { thesis: thesisEx, taskbook: taskbookEx, proposal: proposalEx },
      };
    })();
  }
  return rulesPromise;
}

async function getWasmModule() {
  if (!wasmModulePromise) {
    wasmModulePromise = (async () => {
      const bytes = await fetchBytes("./vendor/typst_ts_web_compiler_bg.wasm");
      return await WebAssembly.compile(bytes);
    })();
  }
  return wasmModulePromise;
}

async function getLayoutTyp() {
  return fetchFreshText("layout.typ", "layout.typ");
}

async function getTaskbookLayoutTyp() {
  return fetchFreshText("taskbook_layout.typ", "taskbook_layout.typ");
}

async function getProposalLayoutTyp() {
  return fetchFreshText("proposal_layout.typ", "proposal_layout.typ");
}

async function getSchoolTitlePdf() {
  if (!schoolTitlePdfPromise) {
    schoolTitlePdfPromise = fetchBytes("./assets/school_title.pdf");
  }
  return schoolTitlePdfPromise;
}

async function getOpenFonts() {
  if (!openFontsPromise) {
    openFontsPromise = Promise.all([
      fetchBytes("./fonts/NotoSerifSC.ttf"),
      fetchBytes("./fonts/DejaVuSansMono.ttf"),
      fetchBytes("./fonts/NewCMMath-Regular.otf"),
      fetchBytes("./fonts/NewCMMath-Bold.otf"),
    ]);
  }
  return openFontsPromise;
}

async function getCompiler(mode, schoolFontBuffers) {
  const {
    createTypstCompiler,
    MemoryAccessModel,
    withAccessModel,
    loadFonts,
  } = getTypstModule();

  let cacheKey = mode;
  let fontBuffers;
  if (mode === "reading") {
    fontBuffers = await getOpenFonts();
  } else {
    if (!schoolFontBuffers || !schoolFontBuffers.length) {
      throw new Error("学校模板模式需要本机中文字体：请先点击「授权读取本机字体」或「导入字体文件」，或切换「阅读稿 · 开源字体」。");
    }
    const openFonts = await getOpenFonts();
    fontBuffers = [...schoolFontBuffers, ...openFonts];
    const sig = schoolFontBuffers.map((b) => b.byteLength).join(",");
    cacheKey = `school:${sig}`;
  }

  if (compilerCache.has(cacheKey)) {
    return compilerCache.get(cacheKey);
  }

  const wasmModule = await getWasmModule();
  const am = new MemoryAccessModel();
  am.isFile = (path) => am.mData.has(path);

  const compiler = createTypstCompiler();
  await compiler.init({
    getModule: () => wasmModule,
    beforeBuild: [
      loadFonts(fontBuffers, { assets: false }),
      withAccessModel(am),
    ],
  });

  compilerCache.set(cacheKey, compiler);
  return compiler;
}

export function supportsLocalFontsApi() {
  return typeof window !== "undefined" && typeof window.queryLocalFonts === "function";
}

function bufferContainsFamily(bytes, family) {
  const textLatin = new TextDecoder("latin1").decode(bytes);
  if (textLatin.includes(family)) return true;
  const target = family.split("").join("\0");
  return textLatin.includes(target);
}

export async function loadLocalSystemFonts() {
  if (!supportsLocalFontsApi()) {
    throw new Error("当前浏览器不支持 Local Font Access API，请使用「导入字体文件」或切换「阅读稿」。");
  }
  const wanted = new Set([...SCHOOL_FONT_FAMILIES, "STZhongsong", "Calibri", "STXingkai"]);
  const localFonts = await window.queryLocalFonts();
  const foundFamilies = new Set();
  const buffers = [];
  for (const font of localFonts) {
    if (!wanted.has(font.family)) continue;
    foundFamilies.add(font.family);
    const blob = await font.blob();
    buffers.push(new Uint8Array(await blob.arrayBuffer()));
  }
  const missingFamilies = SCHOOL_FONT_FAMILIES.filter((f) => !foundFamilies.has(f));
  return {
    foundFamilies: [...foundFamilies],
    missingFamilies,
    hasZhongsong: foundFamilies.has("STZhongsong"),
    hasCalibri: foundFamilies.has("Calibri"),
    hasXingkai: foundFamilies.has("STXingkai"),
    buffers,
  };
}

export async function loadManualFontFiles(fileList) {
  const buffers = [];
  const names = [];
  let hasZhongsong = false;
  let hasCalibri = false;
  let hasXingkai = false;
  for (const f of fileList) {
    if (!/\.(ttf|otf|ttc)$/i.test(f.name)) {
      throw new Error("仅支持 .ttf / .otf / .ttc 字体文件：" + f.name);
    }
    const bytes = new Uint8Array(await f.arrayBuffer());
    if (/zhongsong|hwzs/i.test(f.name) || bufferContainsFamily(bytes, "STZhongsong")) {
      hasZhongsong = true;
    }
    if (/calibri/i.test(f.name) || bufferContainsFamily(bytes, "Calibri")) {
      hasCalibri = true;
    }
    if (/xingkai|stxk/i.test(f.name) || bufferContainsFamily(bytes, "STXingkai")) {
      hasXingkai = true;
    }
    buffers.push(bytes);
    names.push(f.name);
  }
  return { names, buffers, hasZhongsong, hasCalibri, hasXingkai };
}

function formatDiag(d) {
  if (typeof d === "string") return d;
  const sev = d.severity || "error";
  const loc = [d.package, d.path, d.range].filter(Boolean).join(":");
  return `${sev}${loc ? ` (${loc})` : ""}: ${d.message || JSON.stringify(d)}`;
}

export async function buildPdf({ source, mode, docType = "thesis", attachments, schoolFontBuffers, hasZhongsong = false, hasCalibri = false, hasXingkai = false, onEvent }) {
  const started = performance.now();
  const events = [];
  const emit = (stage, msg) => {
    const elapsed_s = Math.round((performance.now() - started) / 10) / 100;
    events.push({ stage, message: msg, elapsed_s });
    onEvent?.(`[${stage}] +${elapsed_s.toFixed(2)}s  ${msg}`);
  };

  if (mode !== "reading" && mode !== "school") {
    throw new Error("未知字体模式。");
  }
  if (docType !== "thesis" && docType !== "taskbook" && docType !== "proposal") {
    throw new Error("未知文档类型。");
  }
  const utf8Bytes = new TextEncoder().encode(source);
  if (utf8Bytes.byteLength > 1024 * 1024) {
    throw new Error("Markdown 须为 UTF-8，大小不超过 1 MiB。");
  }
  const cleanSource = source.replace(/^\ufeff/, "");
  if (!cleanSource.trim()) {
    throw new Error("稿件为空。");
  }

  emit("1/6", "读取 UTF-8 Markdown 和规则");
  const { rulesJson } = await loadRulesAndExample();

  emit("2/6", "解析段落、检查规则和行号");
  const [fixed, foundBefore] = examine(cleanSource, docType);

  emit("3/6", "生成安全修复副本并复检幂等性");
  const [again, remaining] = examine(fixed, docType);
  if (again !== fixed) {
    throw new Error("修复幂等性检查失败。");
  }
  const blocking = remaining.filter((x) => x.level === "error");
  if (blocking.length) {
    const err = new Error("存在阻断性结构错误，请按行号修正。");
    err.issues = remaining;
    throw err;
  }

  const isTaskbook = docType === "taskbook";
  const isProposal = docType === "proposal";
  const { text: layoutTyp, version: tplVer } = isTaskbook
    ? await getTaskbookLayoutTyp()
    : isProposal
    ? await getProposalLayoutTyp()
    : await getLayoutTyp();
  const tplTag = tplVer ? `（${tplVer}）` : "";
  emit(
    "4/6",
    isTaskbook
      ? `解析全文、核对本地附件并按 SZTU 任务书模板${tplTag}组装排版源`
      : isProposal
      ? `解析全文、核对本地附件并按 SZTU 开题报告模板${tplTag}组装排版源`
      : `解析全文、核对本地附件并按 SZTU 本科模板${tplTag}组装排版源`,
  );
  const frontAtt = (isTaskbook || isProposal) ? null : (attachments.find((a) => a.ext === "pdf") || null);
  const compiledDoc = isTaskbook
    ? buildTaskbookTypstDocument({
        source: fixed,
        reading: mode === "reading",
        hasXingkai: mode === "school" && hasXingkai,
        attachments,
        layoutTyp,
      })
    : isProposal
    ? buildProposalTypstDocument({
        source: fixed,
        reading: mode === "reading",
        attachments,
        layoutTyp,
      })
    : buildTypstDocument({
        source: fixed,
        reading: mode === "reading",
        hasZhongsong: mode === "school" && hasZhongsong,
        hasCalibri: mode === "school" && hasCalibri,
        attachments,
        layoutTyp,
        hasFrontPdf: Boolean(frontAtt),
      });
  const { mainTyp, usedAssets, bibAtt, extraIssues } = compiledDoc;
  for (const [rule, msg] of extraIssues) {
    remaining.push({ rule, line: null, before: msg, after: null, level: "review" });
  }

  emit("5/6", "Typst WASM 引擎编译 PDF（首次需加载字体与模板资源）");
  const compiler = await getCompiler(mode, schoolFontBuffers);
  compiler.resetShadow();
  compiler.addSource("/main.typ", mainTyp);
  if (!isTaskbook && !isProposal && !frontAtt) {
    const titleBytes = await getSchoolTitlePdf();
    compiler.mapShadow("/assets/school_title.pdf", titleBytes);
  }
  for (const [assetKey, att] of usedAssets.entries()) {
    compiler.mapShadow(`/assets/${assetKey}`, att.bytes);
  }
  if (bibAtt) {
    compiler.mapShadow("/sources.bib", bibAtt.bytes);
  }

  const compiled = await compiler.compile({
    mainFilePath: "/main.typ",
    format: 1,
    diagnostics: "full",
  });

  const diags = (compiled.diagnostics || []).map(formatDiag);
  const errors = (compiled.diagnostics || []).filter((d) => String(d?.severity || "error").toLowerCase() === "error");
  if (!compiled.result || errors.length) {
    throw new Error("Typst 编译失败：" + (diags.join("; ") || "未知错误"));
  }
  if (diags.length) {
    throw new Error("排版器警告，未发布：" + diags.join("; "));
  }

  emit("6/6", "校验纵向 A4 尺寸、拼接前置 PDF 与生成审计报告");
  let finalBytes = compiled.result;
  let frontCount = 0;

  if (frontAtt) {
    const frontDoc = await PDFDocument.load(frontAtt.bytes);
    const bodyDoc = await PDFDocument.load(finalBytes);
    frontCount = frontDoc.getPageCount();
    const merged = await PDFDocument.create();
    const frontPages = await merged.copyPages(frontDoc, frontDoc.getPageIndices());
    for (const pg of frontPages) merged.addPage(pg);
    const bodyPages = await merged.copyPages(bodyDoc, bodyDoc.getPageIndices());
    for (const pg of bodyPages) merged.addPage(pg);
    finalBytes = new Uint8Array(await merged.save());
  }

  const finalDoc = await PDFDocument.load(finalBytes);
  const pageCount = finalDoc.getPageCount();
  if (isTaskbook && pageCount < 4) {
    throw new Error("任务书 PDF 页数异常（少于 4 页）。");
  }
  if (isProposal && pageCount < 2) {
    throw new Error("开题报告 PDF 页数异常（少于 2 页）。");
  }
  for (let i = 0; i < pageCount; i++) {
    const { width, height } = finalDoc.getPage(i).getSize();
    if (Math.abs(width - 595.28) > 2 || Math.abs(height - 841.89) > 2) {
      throw new Error(`第 ${i + 1} 页不是纵向 A4（实际 ${width.toFixed(1)}×${height.toFixed(1)} pt）。`);
    }
  }
  if (finalBytes.byteLength > 48 * 1024 * 1024) {
    throw new Error("成品超过 48 MiB，请压缩图片。");
  }

  if (!isTaskbook && !isProposal && !frontAtt) {
    remaining.push({
      rule: "COVER",
      line: null,
      before: "已由模板自动生成深圳技术大学封面与诚信声明；提交前请核对封面元数据，答辩后按要求手签扫描替换声明页。",
      after: null,
      level: "review",
    });
  } else if (isTaskbook) {
    remaining.push({
      rule: "TB-COVER",
      line: null,
      before: "已按深圳技术大学任务书模板生成封面、须知页与任务书主表；打印提交前请核对学院、学号、选题勾选及签字栏。",
      after: null,
      level: "review",
    });
  } else if (isProposal) {
    remaining.push({
      rule: "PR-HEAD",
      line: null,
      before: "已按深圳技术大学开题报告模板生成表头、四大正文栏及独立签字末页；打印提交前请核对表头信息与签字栏。",
      after: null,
      level: "review",
    });
  }

  const seconds = Math.round((performance.now() - started) / 10) / 100;
  events.push({ stage: "done", message: `已输出 ${pageCount} 页；保留人工复核清单`, elapsed_s: seconds });
  onEvent?.(`[done] +${seconds.toFixed(2)}s  已输出 ${pageCount} 页；保留人工复核清单`);

  const activeRules = isTaskbook
    ? (rulesJson.taskbook_rules || [])
    : isProposal
    ? (rulesJson.proposal_rules || [])
    : rulesJson.rules;
  const report = {
    doc_type: docType,
    profile: isTaskbook
      ? "深圳技术大学（SZTU）· 本科毕业论文（设计）任务书模板"
      : isProposal
      ? "深圳技术大学（SZTU）· 本科毕业论文（设计）开题报告模板"
      : rulesJson.version,
    template_version: tplVer || null,
    status: "built-needs-review",
    font_mode: mode === "reading" ? "reading-not-for-submission" : "school",
    runtime: "browser-wasm",
    events,
    findings_before: foundBefore,
    remaining,
    manual: activeRules.filter((r) => ["人工", "复核", "排版"].some((k) => r.mode.includes(k))),
    typesetter_warnings: [],
    pdf: {
      pages: pageCount,
      front_pages: frontCount,
      auto_front: !frontAtt,
      bytes: finalBytes.byteLength,
    },
  };

  return { pdfBytes: finalBytes, pages: pageCount, seconds, report };
}
