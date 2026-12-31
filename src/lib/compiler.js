import { examine } from "./checks.js";
import {
  buildTypstDocumentForType,
  bufferContainsFamily,
  compileDocumentCore,
  DOC_BUILD_META,
  formatDiag,
  LAYOUT_ASSET_FILES,
  POSTER_SVG_FILES,
  SCHOOL_FONT_FAMILIES,
} from "./compilerCore.js";

export { SCHOOL_FONT_FAMILIES };

let typstBundlePromise = null;
let wasmModulePromise = null;
let rendererWasmPromise = null;
let typstRendererPromise = null;
let schoolTitlePdfPromise = null;
let schoolEmblemSvgPromise = null;
let posterSvgBytesPromise = null;
let baseOpenFontsPromise = null;

let compilerQueue = Promise.resolve();
function runCompilerExclusive(fn) {
  const run = compilerQueue.then(fn, fn);
  compilerQueue = run.catch(() => {});
  return run;
}

let readingFontsPromise = null;
let posterReadingFontsPromise = null;
let rulesPromise = null;
let lastVersionManifest = null;

const textFallbackCache = new Map();
const compilerCache = new Map();

async function ensureTypstBundle() {
  if (!typstBundlePromise) {
    const bundleUrl = new URL("./vendor/typst-main.bundle.js", window.location.href).href;
    typstBundlePromise = import(/* @vite-ignore */ bundleUrl);
  }
  const renderMod = await typstBundlePromise;
  const compileMod = globalThis.TypstCompileModule;
  if (!compileMod) throw new Error("排版引擎尚未加载完成，请稍候重试。");
  return { compileMod, renderMod };
}

async function ensureTypstModule() {
  const { compileMod } = await ensureTypstBundle();
  return compileMod;
}

async function getRendererWasmModule() {
  if (!rendererWasmPromise) {
    rendererWasmPromise = (async () => {
      const bytes = await fetchBytes("./vendor/typst_ts_renderer_bg.wasm");
      return await WebAssembly.compile(bytes);
    })();
  }
  return rendererWasmPromise;
}

async function getTypstRenderer() {
  if (!typstRendererPromise) {
    typstRendererPromise = (async () => {
      const [{ renderMod }, wasmMod] = await Promise.all([
        ensureTypstBundle(),
        getRendererWasmModule(),
      ]);
      if (typeof renderMod?.createTypstRenderer !== "function") {
        throw new Error("页面矢量渲染模块尚未加载完成。");
      }
      const renderer = renderMod.createTypstRenderer();
      await renderer.init({ getModule: () => wasmMod });
      return renderer;
    })();
  }
  return typstRendererPromise;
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
      const [
        rulesRes,
        exampleRes,
        taskbookRes,
        proposalRes,
        guidanceRes,
        midtermRes,
        advisorReviewRes,
        reviewRes,
        defenseRes,
        gradeRes,
        practiceReportRes,
        honorsApplicationRes,
        gradeRegisterRes,
        lecturePosterRes,
        zdSeminarPosterRes,
        courseSyllabusRes,
        ...posterSvgResults
      ] = await Promise.all([
        fetchFreshText("rules.json", "rules.json", manifest),
        fetchFreshText("examples/thesis.md", "示例论文", manifest),
        fetchFreshText("examples/taskbook.md", "任务书示例", manifest),
        fetchFreshText("examples/proposal.md", "开题报告示例", manifest),
        fetchFreshText("examples/guidance.md", "指导过程记录表示例", manifest),
        fetchFreshText("examples/midterm.md", "中期检查表示例", manifest),
        fetchFreshText("examples/advisor_review.md", "指导教师评审表示例", manifest),
        fetchFreshText("examples/review.md", "评阅人评审表示例", manifest),
        fetchFreshText("examples/defense.md", "答辩记录表示例", manifest),
        fetchFreshText("examples/grade.md", "成绩考核表示例", manifest),
        fetchFreshText("examples/practice_report.md", "实践课程报告示例", manifest),
        fetchFreshText("examples/honors_application.md", "优等成绩申请表示例", manifest),
        fetchFreshText("examples/grade_register.md", "成绩登记表示例", manifest),
        fetchFreshText("examples/lecture_poster.md", "讲座海报示例", manifest),
        fetchFreshText("examples/zd_seminar_poster.md", "中德邀请学术报告示例", manifest),
        fetchFreshText("examples/course_syllabus.md", "课程教学大纲示例", manifest),
        ...POSTER_SVG_FILES.map((fn) => fetchFreshText(fn, fn, manifest)),
      ]);
      const posterAssets = {};
      POSTER_SVG_FILES.forEach((fn, idx) => {
        const svgText = posterSvgResults[idx]?.text || "";
        posterAssets[fn] = svgText
          ? `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svgText)}`
          : "";
      });
      const thesisEx = exampleRes.text;
      return {
        rulesJson: JSON.parse(rulesRes.text),
        example: thesisEx,
        posterAssets,
        examples: {
          thesis: thesisEx,
          taskbook: taskbookRes.text,
          proposal: proposalRes.text,
          guidance: guidanceRes.text,
          midterm: midtermRes.text,
          advisor_review: advisorReviewRes.text,
          review: reviewRes.text,
          defense: defenseRes.text,
          grade: gradeRes.text,
          practice_report: practiceReportRes.text,
          honors_application: honorsApplicationRes.text,
          grade_register: gradeRegisterRes.text,
          lecture_poster: lecturePosterRes.text,
          zd_seminar_poster: zdSeminarPosterRes.text,
          course_syllabus: courseSyllabusRes.text,
        },
      };
    })();
  }
  return rulesPromise;
}

async function getLayoutAsset(docType) {
  const rel = LAYOUT_ASSET_FILES[docType];
  if (!rel) throw new Error("未知文档类型：" + String(docType));
  return fetchFreshText(rel, rel);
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

async function getSchoolTitlePdf() {
  if (!schoolTitlePdfPromise) {
    schoolTitlePdfPromise = fetchBytes("./assets/school_title.pdf");
  }
  return schoolTitlePdfPromise;
}

async function getSchoolEmblemSvg() {
  if (!schoolEmblemSvgPromise) {
    schoolEmblemSvgPromise = fetchBytes("./assets/sztu-emblem.svg");
  }
  return schoolEmblemSvgPromise;
}

async function getPosterSvgBytes() {
  if (!posterSvgBytesPromise) {
    posterSvgBytesPromise = (async () => {
      const manifest = await fetchAssetVersions();
      const entries = await Promise.all(
        POSTER_SVG_FILES.map(async (fn) => {
          const ver = manifest?.assets?.[fn] || "";
          const bytes = await fetchBytes(withVersion(`./assets/${fn}`, ver));
          return [fn, bytes];
        })
      );
      return entries;
    })();
  }
  return posterSvgBytesPromise;
}

async function getBaseOpenFonts() {
  if (!baseOpenFontsPromise) {
    baseOpenFontsPromise = Promise.all([
      fetchBytes("./fonts/DejaVuSansMono.ttf"),
      fetchBytes("./fonts/NewCMMath-Regular.otf"),
      fetchBytes("./fonts/NewCMMath-Bold.otf"),
    ]);
  }
  return baseOpenFontsPromise;
}

async function getReadingFonts() {
  if (!readingFontsPromise) {
    readingFontsPromise = Promise.all([
      fetchBytes("./fonts/NotoSerifSC.ttf"),
      fetchBytes("./fonts/NotoSerifSC-Bold.ttf"),
    ]);
  }
  return readingFontsPromise;
}

async function getPosterReadingFonts() {
  if (!posterReadingFontsPromise) {
    posterReadingFontsPromise = Promise.all([
      fetchBytes("./fonts/MiSans-Regular.ttf"),
      fetchBytes("./fonts/MiSans-Bold.ttf"),
    ]);
  }
  return posterReadingFontsPromise;
}

async function getCompiler(mode, schoolFontBuffers, fontPack = "default") {
  const {
    createTypstCompiler,
    MemoryAccessModel,
    withAccessModel,
    loadFonts,
  } = await ensureTypstModule();

  let cacheKey = mode;
  let fontBuffers;
  if (mode === "reading" && fontPack === "poster") {
    cacheKey = "reading:poster";
    const [posterFonts, baseFonts] = await Promise.all([getPosterReadingFonts(), getBaseOpenFonts()]);
    fontBuffers = [...posterFonts, ...baseFonts];
  } else if (mode === "reading") {
    const [readingFonts, baseFonts] = await Promise.all([getReadingFonts(), getBaseOpenFonts()]);
    fontBuffers = [...readingFonts, ...baseFonts];
  } else {
    if (!schoolFontBuffers || !schoolFontBuffers.length) {
      throw new Error("学校模板模式需要电脑中文字体：请先点击「读取电脑字体」或「导入字体文件」，或切换「快速预览字体（打开即用）」。");
    }
    const baseFonts = await getBaseOpenFonts();
    fontBuffers = [...schoolFontBuffers, ...baseFonts];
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

export async function loadLocalSystemFonts() {
  if (!supportsLocalFontsApi()) {
    throw new Error("当前浏览器不支持直接读取电脑字体，请改用「导入字体文件」或切换「快速预览字体」。");
  }
  const wanted = new Set([
    ...SCHOOL_FONT_FAMILIES,
    "STZhongsong",
    "Calibri",
    "STXingkai",
    "FZXiaoBiaoSong-B05S",
    "方正小标宋简体",
    "Microsoft YaHei",
    "Microsoft YaHei UI",
  ]);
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
    hasFzxbs: foundFamilies.has("FZXiaoBiaoSong-B05S") || foundFamilies.has("方正小标宋简体"),
    hasYahei: foundFamilies.has("Microsoft YaHei") || foundFamilies.has("Microsoft YaHei UI"),
    buffers,
  };
}

export async function loadManualFontFiles(fileList) {
  const buffers = [];
  const names = [];
  let hasZhongsong = false;
  let hasCalibri = false;
  let hasXingkai = false;
  let hasFzxbs = false;
  let hasYahei = false;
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
    if (/fzxbs|xiaobiaosong/i.test(f.name) || bufferContainsFamily(bytes, "FZXiaoBiaoSong-B05S")) {
      hasFzxbs = true;
    }
    if (/msyh|yahei/i.test(f.name) || bufferContainsFamily(bytes, "Microsoft YaHei")) {
      hasYahei = true;
    }
    buffers.push(bytes);
    names.push(f.name);
  }
  return { names, buffers, hasZhongsong, hasCalibri, hasXingkai, hasFzxbs, hasYahei };
}

export async function buildPdf({
  source,
  mode,
  docType = "thesis",
  attachments = [],
  schoolFontBuffers,
  hasZhongsong = false,
  hasCalibri = false,
  hasXingkai = false,
  hasFzxbs = false,
  hasYahei = false,
  onEvent,
}) {
  const buildMeta = DOC_BUILD_META[docType];
  if (!buildMeta) {
    throw new Error("未知文档类型。");
  }
  const frontAtt = buildMeta.allowFront ? (attachments.find((a) => a.ext === "pdf") || null) : null;
  const [{ rulesJson }, { text: layoutTyp, version: tplVer }, compiler, posterEntries, titleBytes, emblemBytes] =
    await Promise.all([
      loadRulesAndExample(),
      getLayoutAsset(docType),
      getCompiler(mode, schoolFontBuffers, buildMeta.fontPack || "default"),
      buildMeta.needsPosterAssets ? getPosterSvgBytes() : Promise.resolve(null),
      buildMeta.allowFront && !frontAtt ? getSchoolTitlePdf() : Promise.resolve(null),
      buildMeta.needsEmblem ? getSchoolEmblemSvg() : Promise.resolve(null),
    ]);

  return await compileDocumentCore({
    source,
    mode,
    docType,
    attachments,
    rulesJson,
    layoutTyp,
    tplVer,
    compiler,
    runExclusive: runCompilerExclusive,
    titleBytes,
    emblemBytes,
    posterEntries,
    hasZhongsong,
    hasCalibri,
    hasXingkai,
    hasFzxbs,
    hasYahei,
    runtime: "browser-wasm",
    onEvent,
  });
}

export async function renderPosterLiveSvg({
  source,
  docType = "lecture_poster",
  mode = "reading",
  attachments = [],
  schoolFontBuffers = [],
  hasYahei = false,
  shouldAbort = null,
}) {
  const cleanSource = String(source || "").replace(/^\ufeff/, "");
  if (!cleanSource.trim()) return null;
  if (mode === "school" && (!schoolFontBuffers || !schoolFontBuffers.length)) {
    return { fallbackReason: "need-school-fonts" };
  }

  const targetType = docType === "zd_seminar_poster" ? "zd_seminar_poster" : "lecture_poster";
  const [fixed] = examine(cleanSource, targetType, attachments);
  const [{ text: layoutTyp }, posterEntries, compiler, renderer] = await Promise.all([
    getLayoutAsset(targetType),
    getPosterSvgBytes(),
    getCompiler(mode, schoolFontBuffers, "poster"),
    getTypstRenderer(),
  ]);
  if (shouldAbort?.()) return { aborted: true };

  const reading = mode === "reading";
  const { mainTyp, usedAssets } = buildTypstDocumentForType({
    docType: targetType,
    source: fixed,
    reading,
    hasYahei: !reading && hasYahei,
    attachments,
    layoutTyp,
  });

  const compiled = await runCompilerExclusive(async () => {
    if (shouldAbort?.()) return null;
    compiler.resetShadow();
    compiler.addSource("/main.typ", mainTyp);
    for (const [fn, bytes] of posterEntries) {
      compiler.mapShadow(`/assets/${fn}`, bytes);
    }
    for (const [assetKey, att] of usedAssets.entries()) {
      compiler.mapShadow(`/assets/${assetKey}`, att.previewBytes || att.bytes);
    }
    return await compiler.compile({
      mainFilePath: "/main.typ",
      format: 0,
      diagnostics: "full",
    });
  });

  if (!compiled || shouldAbort?.()) return { aborted: true };
  const errors = (compiled.diagnostics || []).filter(
    (d) => String(d?.severity || "error").toLowerCase() === "error"
  );
  if (!compiled.result || errors.length) {
    return { error: (compiled.diagnostics || []).map(formatDiag).join("; ") || "排版渲染失败" };
  }

  return await renderer.runWithSession(
    { format: "vector", artifactContent: compiled.result },
    async (session) => {
      const pagesInfo = session.retrievePagesInfo();
      const pageCount = pagesInfo?.length || 1;
      const svg = await renderer.renderSvg({
        renderSession: session,
        data_selection: { body: true, defs: true, css: true, js: false },
      });
      return { svg, pageCount, overflow: pageCount > 1 };
    }
  );
}
