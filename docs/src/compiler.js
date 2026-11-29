import "../vendor/typst-main.bundle.js";
import { PDFDocument } from "../vendor/pdf-lib.esm.min.js";
import { examine } from "./checks.js";
import { buildTypstDocument } from "./md2typst.js";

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
let packagesPromise = null;
let openFontsPromise = null;
let layoutTypPromise = null;
let rulesPromise = null;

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

export async function loadRulesAndExample() {
  if (!rulesPromise) {
    rulesPromise = (async () => {
      const [rulesResp, exampleResp] = await Promise.all([
        fetch("./assets/rules.json"),
        fetch("./assets/examples/thesis.md"),
      ]);
      if (!rulesResp.ok) throw new Error("无法加载 rules.json");
      if (!exampleResp.ok) throw new Error("无法加载示例论文");
      return {
        rulesJson: await rulesResp.json(),
        example: await exampleResp.text(),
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
  if (!layoutTypPromise) {
    layoutTypPromise = fetch("./assets/layout.typ").then((r) => {
      if (!r.ok) throw new Error("无法加载 layout.typ");
      return r.text();
    });
  }
  return layoutTypPromise;
}

async function getPackagesMap() {
  if (!packagesPromise) {
    packagesPromise = (async () => {
      const mResp = await fetch("./packages/manifest.json");
      if (!mResp.ok) throw new Error("无法加载 Typst 包清单");
      const keys = await mResp.json();
      const map = new Map();
      await Promise.all(
        keys.map(async (key) => {
          const bytes = await fetchBytes(`./packages/${key}.tar.gz`);
          map.set(key, bytes);
        })
      );
      return map;
    })();
  }
  return packagesPromise;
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

class LocalPackageRegistry {
  constructor(am, packagesMap) {
    this.am = am;
    this.packagesMap = packagesMap;
    this.cache = new Map();
  }

  resolve(spec, context) {
    if (spec.namespace !== "preview") return undefined;
    const key = `${spec.name}-${spec.version}`;
    if (this.cache.has(key)) return this.cache.get(key)();
    const data = this.packagesMap.get(key);
    if (!data) return undefined;
    const previewDir = `/@memory/packages/${spec.namespace}/${spec.name}/${spec.version}`;
    const entries = [];
    context.untar(data, (path, fileData, mtime) => {
      const clean = String(path).replace(/^\.\//, "");
      entries.push([`${previewDir}/${clean}`, fileData, new Date(mtime || 0)]);
    });
    const writeFn = () => {
      for (const [p, d, m] of entries) {
        this.am.insertFile(p, d, m);
      }
      return previewDir;
    };
    this.cache.set(key, writeFn);
    return writeFn();
  }
}

async function getCompiler(mode, schoolFontBuffers) {
  const {
    createTypstCompiler,
    MemoryAccessModel,
    withAccessModel,
    withPackageRegistry,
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

  const [wasmModule, packagesMap] = await Promise.all([getWasmModule(), getPackagesMap()]);
  const am = new MemoryAccessModel();
  am.isFile = (path) => am.mData.has(path);
  const registry = new LocalPackageRegistry(am, packagesMap);

  const compiler = createTypstCompiler();
  await compiler.init({
    getModule: () => wasmModule,
    beforeBuild: [
      loadFonts(fontBuffers, { assets: false }),
      withAccessModel(am),
      withPackageRegistry(registry),
    ],
  });

  compilerCache.set(cacheKey, compiler);
  return compiler;
}

export function supportsLocalFontsApi() {
  return typeof window !== "undefined" && typeof window.queryLocalFonts === "function";
}

export async function loadLocalSystemFonts() {
  if (!supportsLocalFontsApi()) {
    throw new Error("当前浏览器不支持 Local Font Access API，请使用「导入字体文件」或切换「阅读稿」。");
  }
  const wanted = new Set(SCHOOL_FONT_FAMILIES);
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
    buffers,
  };
}

export async function loadManualFontFiles(fileList) {
  const buffers = [];
  const names = [];
  for (const f of fileList) {
    if (!/\.(ttf|otf|ttc)$/i.test(f.name)) {
      throw new Error("仅支持 .ttf / .otf / .ttc 字体文件：" + f.name);
    }
    buffers.push(new Uint8Array(await f.arrayBuffer()));
    names.push(f.name);
  }
  return { names, buffers };
}

function formatDiag(d) {
  if (typeof d === "string") return d;
  const sev = d.severity || "error";
  const loc = [d.package, d.path, d.range].filter(Boolean).join(":");
  return `${sev}${loc ? ` (${loc})` : ""}: ${d.message || JSON.stringify(d)}`;
}

export async function buildPdf({ source, mode, attachments, schoolFontBuffers, onEvent }) {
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
  const [fixed, foundBefore] = examine(cleanSource);

  emit("3/6", "生成安全修复副本并复检幂等性");
  const [again, remaining] = examine(fixed);
  if (again !== fixed) {
    throw new Error("修复幂等性检查失败。");
  }
  const blocking = remaining.filter((x) => x.level === "error");
  if (blocking.length) {
    const err = new Error("存在阻断性结构错误，请按行号修正。");
    err.issues = remaining;
    throw err;
  }

  emit("4/6", "解析全文、核对本地附件并按 modern-szu-thesis 组装排版源");
  const layoutTyp = await getLayoutTyp();
  const frontAtt = attachments.find((a) => a.ext === "pdf") || null;
  const { mainTyp, usedAssets, bibAtt, extraIssues } = buildTypstDocument({
    source: fixed,
    reading: mode === "reading",
    attachments,
    layoutTyp,
    hasFrontPdf: Boolean(frontAtt),
  });
  for (const [rule, msg] of extraIssues) {
    remaining.push({ rule, line: null, before: msg, after: null, level: "review" });
  }

  emit("5/6", "Typst WASM 引擎编译 PDF（首次需加载字体与内置包）");
  const compiler = await getCompiler(mode, schoolFontBuffers);
  compiler.resetShadow();
  compiler.addSource("/main.typ", mainTyp);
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
  for (let i = 0; i < pageCount; i++) {
    const { width, height } = finalDoc.getPage(i).getSize();
    if (Math.abs(width - 595.28) > 2 || Math.abs(height - 841.89) > 2) {
      throw new Error(`第 ${i + 1} 页不是纵向 A4（实际 ${width.toFixed(1)}×${height.toFixed(1)} pt）。`);
    }
  }
  if (finalBytes.byteLength > 48 * 1024 * 1024) {
    throw new Error("成品超过 48 MiB，请压缩图片。");
  }

  if (!frontAtt) {
    remaining.push({
      rule: "COVER",
      line: null,
      before: "已由模板自动生成深圳大学封面与诚信声明；提交前请核对封面元数据，答辩后按要求手签扫描替换声明页。",
      after: null,
      level: "review",
    });
  }

  const seconds = Math.round((performance.now() - started) / 10) / 100;
  events.push({ stage: "done", message: `已输出 ${pageCount} 页；保留人工复核清单`, elapsed_s: seconds });
  onEvent?.(`[done] +${seconds.toFixed(2)}s  已输出 ${pageCount} 页；保留人工复核清单`);

  const report = {
    profile: rulesJson.version,
    status: "built-needs-review",
    font_mode: mode === "reading" ? "reading-not-for-submission" : "school",
    runtime: "browser-wasm",
    events,
    findings_before: foundBefore,
    remaining,
    manual: rulesJson.rules.filter((r) => ["人工", "复核", "排版"].some((k) => r.mode.includes(k))),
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
