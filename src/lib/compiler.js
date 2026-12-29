import { PDFDocument } from "pdf-lib";
import { examine } from "./checks.js";
import {
  buildAdvisorReviewTypstDocument,
  buildCourseSyllabusTypstDocument,
  buildDefenseTypstDocument,
  buildGradeRegisterTypstDocument,
  buildGradeTypstDocument,
  buildGuidanceTypstDocument,
  buildHonorsApplicationTypstDocument,
  buildLecturePosterTypstDocument,
  buildMidtermTypstDocument,
  buildPracticeReportTypstDocument,
  buildProposalTypstDocument,
  buildReviewTypstDocument,
  buildTaskbookTypstDocument,
  buildTypstDocument,
  buildZdSeminarPosterTypstDocument,
} from "./md2typst.js";

export const SCHOOL_FONT_FAMILIES = [
  "Times New Roman",
  "Courier New",
  "SimSun",
  "SimHei",
  "KaiTi",
  "FangSong",
];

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

const POSTER_SVG_FILES = [
  "poster-bg.svg",
  "poster-zd-bg.svg",
  "sztu-logo-white.svg",
  "poster-sg-logo-white.svg",
  "poster-series-mingshi.svg",
  "poster-avatar-placeholder.svg",
  "poster-qr-official.svg",
  "poster-qr-admissions.svg",
];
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

const LAYOUT_ASSET_FILES = {
  thesis: "layout.typ",
  taskbook: "taskbook_layout.typ",
  proposal: "proposal_layout.typ",
  guidance: "guidance_layout.typ",
  midterm: "midterm_layout.typ",
  advisor_review: "advisor_review_layout.typ",
  review: "review_layout.typ",
  defense: "defense_layout.typ",
  grade: "grade_layout.typ",
  practice_report: "practice_report_layout.typ",
  honors_application: "honors_application_layout.typ",
  grade_register: "grade_register_layout.typ",
  lecture_poster: "poster_layout.typ",
  zd_seminar_poster: "zd_seminar_poster_layout.typ",
  course_syllabus: "course_syllabus_layout.typ",
};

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

function bufferContainsFamily(bytes, family) {
  const textLatin = new TextDecoder("latin1").decode(bytes);
  if (textLatin.includes(family)) return true;
  const target = family.split("").join("\0");
  return textLatin.includes(target);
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

function formatDiag(d) {
  if (typeof d === "string") return d;
  const sev = d.severity || "error";
  const loc = [d.package, d.path, d.range].filter(Boolean).join(":");
  return `${sev}${loc ? ` (${loc})` : ""}: ${d.message || JSON.stringify(d)}`;
}

const DOC_BUILD_META = {
  thesis: {
    label: "深圳技术大学本科毕业论文模板",
    profile: null,
    rulesKey: "rules",
    minPages: 1,
    allowFront: true,
    reviewRule: "COVER",
    reviewMsg: "已由模板自动生成深圳技术大学封面与诚信声明；提交前请核对封面信息，答辩后按要求手签扫描替换声明页。",
  },
  taskbook: {
    label: "深圳技术大学任务书模板",
    profile: "深圳技术大学 · 本科毕业论文（设计）任务书模板",
    rulesKey: "taskbook_rules",
    minPages: 4,
    minPageErr: "任务书 PDF 页数异常（少于 4 页）。",
    reviewRule: "TB-COVER",
    reviewMsg: "已按深圳技术大学任务书模板生成封面、须知页与任务书主表；打印提交前请核对学院、学号、选题勾选及签字栏。",
  },
  proposal: {
    label: "深圳技术大学开题报告模板",
    profile: "深圳技术大学 · 本科毕业论文（设计）开题报告模板",
    rulesKey: "proposal_rules",
    minPages: 2,
    minPageErr: "开题报告 PDF 页数异常（少于 2 页）。",
    reviewRule: "PR-HEAD",
    reviewMsg: "已按深圳技术大学开题报告模板生成表头、四大正文栏及独立签字末页；打印提交前请核对表头信息与签字栏。",
  },
  guidance: {
    label: "深圳技术大学指导过程记录表模板",
    profile: "深圳技术大学 · 本科毕业论文（设计）指导过程记录表模板",
    rulesKey: "guidance_rules",
    minPages: 1,
    minPageErr: "指导过程记录表 PDF 页数异常。",
    reviewRule: "GD-HEAD",
    reviewMsg: "已按深圳技术大学指导过程记录表模板生成 PDF；打印提交前请核对题目、姓名及指导教师签名栏。",
  },
  midterm: {
    label: "深圳技术大学中期检查表模板",
    profile: "深圳技术大学 · 本科毕业论文（设计）中期检查表模板",
    rulesKey: "midterm_rules",
    minPages: 2,
    minPageErr: "中期检查表 PDF 页数异常（少于 2 页）。",
    reviewRule: "MT-HEAD",
    reviewMsg: "已按深圳技术大学中期检查表模板生成表头、正文区及独立教师勾选与签字末页；打印提交前请核对各项内容。",
  },
  advisor_review: {
    label: "深圳技术大学指导教师评审表模板",
    profile: "深圳技术大学 · 本科毕业论文（设计）指导教师评审表模板",
    rulesKey: "advisor_review_rules",
    minPages: 1,
    maxPages: 1,
    minPageErr: "指导教师评审表 PDF 页数异常。",
    maxPageErr: "SINGLE_PAGE_OVERFLOW：按深圳技术大学规范，指导教师评审表必须严格控制在 1 页内（禁止缩字或跨页）。当前内容已超出单页容量，请精简评语、分工或标题后再导出。",
    reviewRule: "AR-HEAD",
    reviewMsg: "已按深圳技术大学指导教师评审表模板生成 PDF；打印提交前请核对指导教师信息、评语、分工情况、建议成绩与签字栏。",
  },
  review: {
    label: "深圳技术大学评阅人评审表模板",
    profile: "深圳技术大学 · 本科毕业论文（设计）评阅人评审表模板",
    rulesKey: "review_rules",
    minPages: 1,
    maxPages: 1,
    minPageErr: "评阅人评审表 PDF 页数异常。",
    maxPageErr: "SINGLE_PAGE_OVERFLOW：按深圳技术大学规范，评阅人评审表必须严格控制在 1 页内（禁止缩字或跨页）。当前内容已超出单页容量，请精简评语或标题后再导出。",
    reviewRule: "RV-HEAD",
    reviewMsg: "已按深圳技术大学评阅人评审表模板生成 PDF；打印提交前请核对评阅人信息、评语、建议成绩与签字栏。",
  },
  defense: {
    label: "深圳技术大学答辩记录表模板",
    profile: "深圳技术大学 · 本科毕业论文（设计）答辩记录表模板",
    rulesKey: "defense_rules",
    minPages: 1,
    maxPages: 1,
    minPageErr: "答辩记录表 PDF 页数异常。",
    maxPageErr: "SINGLE_PAGE_OVERFLOW：按深圳技术大学规范，答辩记录表必须严格控制在 1 页内（禁止缩字或跨页）。当前内容已超出单页容量，请精简答辩问答或成员名单后再导出。",
    reviewRule: "DF-HEAD",
    reviewMsg: "已按深圳技术大学答辩记录表模板生成 PDF；打印提交前请核对答辩时间地点、成员名单、记录员与组长签字栏。",
  },
  grade: {
    label: "深圳技术大学成绩考核表模板",
    profile: "深圳技术大学 · 本科毕业论文（设计）成绩考核表模板",
    rulesKey: "grade_rules",
    minPages: 1,
    maxPages: 1,
    minPageErr: "成绩考核表 PDF 页数异常。",
    maxPageErr: "SINGLE_PAGE_OVERFLOW：按深圳技术大学规范，成绩考核表必须严格控制在 1 页内（禁止缩字或跨页）。当前内容已超出单页容量，请精简答辩小组意见后再导出。",
    reviewRule: "GR-HEAD",
    reviewMsg: "已按深圳技术大学成绩考核表模板生成 PDF；打印提交前请核对答辩小组成员签名、组长签名及最终成绩。",
  },
  practice_report: {
    label: "深圳技术大学实践课程报告模板",
    profile: "深圳技术大学 · 实践课程报告模板",
    rulesKey: "practice_report_rules",
    needsEmblem: true,
    minPages: 2,
    minPageErr: "实践课程报告 PDF 页数异常（少于 2 页）。",
    reviewRule: "PRP-COVER",
    reviewMsg: "已按深圳技术大学实践课程报告模板生成封面、目录、正文与指导教师批阅意见末页；提交前请核对封面课程信息与正文图表编号。",
  },
  honors_application: {
    label: "深圳技术大学优等成绩申请表模板",
    profile: "深圳技术大学 · 优等成绩申请表模板",
    rulesKey: "honors_application_rules",
    fontPack: "poster",
    minPages: 2,
    maxPages: 2,
    minPageErr: "优等成绩申请表 PDF 页数异常（应为 2 页：第 1 页申请表主体、第 2 页成绩评定小组意见与填表说明）。",
    maxPageErr: "按当前版式，优等成绩申请表固定为 2 页（第 1 页至指导教师意见，第 2 页为成绩评定小组意见与填表说明），当前内容已超出 2 页容量，请适当精简后再导出。",
    reviewRule: "HA-HEAD",
    reviewMsg: "已按官方「附件4-优等成绩申请表.docx」生成 2 页 PDF（第 1 页至指导教师意见、第 2 页成绩评定小组意见与官方填表说明）；打印提交前请核对项目信息、学时统计及签字栏。",
  },
  grade_register: {
    label: "深圳技术大学成绩登记表模板",
    profile: "深圳技术大学 · 成绩登记表模板",
    rulesKey: "grade_register_rules",
    minPages: 1,
    minPageErr: "成绩登记表 PDF 页数异常。",
    reviewRule: "GRR-HEAD",
    reviewMsg: "已按官方「附件5-(新)成绩登记表.xls」生成 PDF；提交前请核对课程信息、各项成绩、A+ 比例及签名日期栏。",
  },
  lecture_poster: {
    label: "深圳技术大学讲座海报模板",
    profile: "深圳技术大学 · 讲座海报模板（A3 单页）",
    rulesKey: "lecture_poster_rules",
    needsPosterAssets: true,
    fontPack: "poster",
    pageSize: "a3",
    minPages: 1,
    maxPages: 1,
    minPageErr: "讲座海报 PDF 页数异常。",
    maxPageErr: "海报内容已超出单页 A3 有效区域（讲座摘要距下方二维码上边缘至少需保留 5mm 间距），请在下方适当调小字号或行距（或点击「自动」），或精简文字后重新导出。",
    reviewRule: "PST-HEAD",
    reviewMsg: "已生成单页纵向 A3（297mm × 420mm）全矢量讲座海报 PDF；印制或发布前请核对讲座时间地点、主讲人头像及底部二维码。",
  },
  zd_seminar_poster: {
    label: "中德智能制造学院邀请学术报告海报模板",
    profile: "中德智能制造学院 · 邀请学术报告海报模板（A3 单页）",
    rulesKey: "zd_seminar_poster_rules",
    needsPosterAssets: true,
    fontPack: "poster",
    pageSize: "a3",
    minPages: 1,
    maxPages: 1,
    minPageErr: "中德邀请学术报告海报 PDF 页数异常。",
    maxPageErr: "海报内容已超出单页 A3 有效区域（底部已为蓝绿波浪预留安全区），请在下方适当调小字号或行距，或精简文字后重新导出。",
    reviewRule: "ZD-HEAD",
    reviewMsg: "已生成单页纵向 A3（297mm × 420mm）全矢量邀请学术报告海报 PDF；印制或发布前请核对报告信息与主讲人头像。",
  },
  course_syllabus: {
    label: "深圳技术大学课程教学大纲模板",
    profile: "深圳技术大学 · 课程教学大纲模板",
    rulesKey: "course_syllabus_rules",
    minPages: 2,
    minPageErr: "课程教学大纲 PDF 页数异常（少于 2 页）。",
    reviewRule: "SYL-COVER",
    reviewMsg: "已按深圳技术大学最新课程教学大纲模板生成双语封面（无页码、无空白页）及规范化正文 PDF；正式提交前请核对学分学时、考核占比及毕业要求指标点支撑矩阵。",
  },
};

export async function buildPdf({
  source,
  mode,
  docType = "thesis",
  attachments,
  schoolFontBuffers,
  hasZhongsong = false,
  hasCalibri = false,
  hasXingkai = false,
  hasFzxbs = false,
  hasYahei = false,
  onEvent,
}) {
  const started = performance.now();
  const events = [];
  const emit = (stage, msg) => {
    const elapsed_s = Math.round((performance.now() - started) / 10) / 100;
    events.push({ stage, message: msg, elapsed_s });
    onEvent?.(`步骤 ${stage}：${msg}`);
  };

  if (mode !== "reading" && mode !== "school") {
    throw new Error("未知字体模式。");
  }
  const buildMeta = DOC_BUILD_META[docType];
  if (!buildMeta) {
    throw new Error("未知文档类型。");
  }
  const utf8Bytes = new TextEncoder().encode(source);
  if (utf8Bytes.byteLength > 10 * 1024 * 1024) {
    throw new Error("文稿文件过大，请控制在 10 MB 以内。");
  }
  const cleanSource = source.replace(/^\ufeff/, "");
  if (!cleanSource.trim()) {
    throw new Error("文稿内容为空，请先输入或导入内容。");
  }

  emit("1/6", "读取文稿内容与格式规范");
  const { rulesJson } = await loadRulesAndExample();

  emit("2/6", "检查文档结构、版式与行号");
  const [fixed, foundBefore] = examine(cleanSource, docType, attachments);

  emit("3/6", "执行安全格式整理与复核");
  const [again, remaining] = examine(fixed, docType, attachments);
  if (again !== fixed) {
    throw new Error("自动整理格式时出现异常，请稍后重试。");
  }
  const blocking = remaining.filter((x) => x.level === "error");
  if (blocking.length) {
    const err = new Error("文稿存在需要优先修改的结构问题，请点击「格式检查」按行号修改。");
    err.issues = remaining;
    throw err;
  }

  const { text: layoutTyp, version: tplVer } = await getLayoutAsset(docType);
  emit("4/6", `核对附件并按${buildMeta.label}整理排版内容`);

  const reading = mode === "reading";
  const frontAtt = buildMeta.allowFront ? (attachments.find((a) => a.ext === "pdf") || null) : null;

  const builders = {
    thesis: () =>
      buildTypstDocument({
        source: fixed,
        reading,
        hasZhongsong: !reading && hasZhongsong,
        hasCalibri: !reading && hasCalibri,
        attachments,
        layoutTyp,
        hasFrontPdf: Boolean(frontAtt),
      }),
    taskbook: () =>
      buildTaskbookTypstDocument({
        source: fixed,
        reading,
        hasXingkai: !reading && hasXingkai,
        attachments,
        layoutTyp,
      }),
    proposal: () => buildProposalTypstDocument({ source: fixed, reading, attachments, layoutTyp }),
    guidance: () => buildGuidanceTypstDocument({ source: fixed, reading, attachments, layoutTyp }),
    midterm: () =>
      buildMidtermTypstDocument({
        source: fixed,
        reading,
        hasFzxbs: !reading && hasFzxbs,
        hasZhongsong: !reading && hasZhongsong,
        attachments,
        layoutTyp,
      }),
    advisor_review: () => buildAdvisorReviewTypstDocument({ source: fixed, reading, attachments, layoutTyp }),
    review: () => buildReviewTypstDocument({ source: fixed, reading, attachments, layoutTyp }),
    defense: () => buildDefenseTypstDocument({ source: fixed, reading, attachments, layoutTyp }),
    grade: () => buildGradeTypstDocument({ source: fixed, reading, attachments, layoutTyp }),
    practice_report: () =>
      buildPracticeReportTypstDocument({
        source: fixed,
        reading,
        hasZhongsong: !reading && hasZhongsong,
        attachments,
        layoutTyp,
      }),
    honors_application: () =>
      buildHonorsApplicationTypstDocument({
        source: fixed,
        reading,
        hasYahei: !reading && hasYahei,
        attachments,
        layoutTyp,
      }),
    grade_register: () =>
      buildGradeRegisterTypstDocument({
        source: fixed,
        reading,
        attachments,
        layoutTyp,
      }),
    lecture_poster: () =>
      buildLecturePosterTypstDocument({
        source: fixed,
        reading,
        hasYahei: !reading && hasYahei,
        attachments,
        layoutTyp,
      }),
    zd_seminar_poster: () =>
      buildZdSeminarPosterTypstDocument({
        source: fixed,
        reading,
        hasYahei: !reading && hasYahei,
        attachments,
        layoutTyp,
      }),
    course_syllabus: () =>
      buildCourseSyllabusTypstDocument({
        source: fixed,
        reading,
        attachments,
        layoutTyp,
      }),
  };

  const compiledDoc = builders[docType]();
  const { mainTyp, usedAssets, bibAtt, extraIssues } = compiledDoc;
  for (const [rule, msg] of extraIssues) {
    remaining.push({ rule, line: null, before: msg, after: null, level: "review" });
  }

  emit("5/6", "正在生成标准 PDF（首次使用可能稍慢）");
  const compiler = await getCompiler(mode, schoolFontBuffers, buildMeta.fontPack || "default");
  const [posterEntries, titleBytes, emblemBytes] = await Promise.all([
    buildMeta.needsPosterAssets ? getPosterSvgBytes() : Promise.resolve(null),
    buildMeta.allowFront && !frontAtt ? getSchoolTitlePdf() : Promise.resolve(null),
    buildMeta.needsEmblem ? getSchoolEmblemSvg() : Promise.resolve(null),
  ]);

  const compiled = await runCompilerExclusive(async () => {
    compiler.resetShadow();
    compiler.addSource("/main.typ", mainTyp);
    if (titleBytes) {
      compiler.mapShadow("/assets/school_title.pdf", titleBytes);
    }
    if (emblemBytes) {
      compiler.mapShadow("/assets/sztu-emblem.svg", emblemBytes);
    }
    if (posterEntries) {
      for (const [fn, bytes] of posterEntries) {
        compiler.mapShadow(`/assets/${fn}`, bytes);
      }
    }
    for (const [assetKey, att] of usedAssets.entries()) {
      compiler.mapShadow(`/assets/${assetKey}`, att.bytes);
    }
    if (bibAtt) {
      compiler.mapShadow("/sources.bib", bibAtt.bytes);
    }

    return await compiler.compile({
      mainFilePath: "/main.typ",
      format: 1,
      diagnostics: "full",
    });
  });

  const diags = (compiled.diagnostics || []).map(formatDiag);
  const errors = (compiled.diagnostics || []).filter((d) => String(d?.severity || "error").toLowerCase() === "error");
  if (!compiled.result || errors.length) {
    throw new Error("PDF 生成失败：" + (diags.join("; ") || "未知错误"));
  }
  if (diags.length) {
    throw new Error("排版存在格式警告，暂未生成 PDF：" + diags.join("; "));
  }

  emit("6/6", buildMeta.pageSize === "a3" ? "校验 A3 页面尺寸并整理检查报告" : "校验 A4 页面尺寸并整理检查报告");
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
  if (pageCount < buildMeta.minPages) {
    throw new Error(buildMeta.minPageErr || "生成 PDF 页数异常。");
  }
  const effectiveMaxPages = typeof compiledDoc.maxPages === "number" ? compiledDoc.maxPages : buildMeta.maxPages;
  if (effectiveMaxPages && pageCount > effectiveMaxPages) {
    throw new Error(`${buildMeta.maxPageErr}（当前排布为 ${pageCount} 页）`);
  }
  const expectedW = buildMeta.pageSize === "a3" ? 841.89 : 595.28;
  const expectedH = buildMeta.pageSize === "a3" ? 1190.55 : 841.89;
  const expectedLabel = buildMeta.pageSize === "a3" ? "纵向 A3" : "纵向 A4";
  for (let i = 0; i < pageCount; i++) {
    const { width, height } = finalDoc.getPage(i).getSize();
    if (Math.abs(width - expectedW) > 2 || Math.abs(height - expectedH) > 2) {
      throw new Error(`第 ${i + 1} 页不是标准${expectedLabel}页面，请检查页面配置或上传的附件。`);
    }
  }
  if (finalBytes.byteLength > 200 * 1024 * 1024) {
    throw new Error("生成的 PDF 超过 200 MB，请适当压缩文内图片后重试。");
  }

  if (!reading) {
    if (docType === "thesis" && !hasZhongsong) {
      remaining.push({
        rule: "BODY",
        line: null,
        before: "学校字体模式下未检测到「华文中宋（STZhongsong）」，中文摘要大标题已自动回退宋体；正式提交前建议补装或导入华文中宋字体。",
        after: null,
        level: "review",
      });
    }
    if (docType === "midterm" && !hasFzxbs) {
      remaining.push({
        rule: "MT-HEAD",
        line: null,
        before: "学校字体模式下未检测到「方正小标宋简体（FZXiaoBiaoSong-B05S）」，大标题已自动回退备用字体；正式提交前建议补装或导入方正小标宋简体。",
        after: null,
        level: "review",
      });
    }
  }

  if (!buildMeta.allowFront || !frontAtt) {
    remaining.push({
      rule: buildMeta.reviewRule,
      line: null,
      before: buildMeta.reviewMsg,
      after: null,
      level: "review",
    });
  }

  const seconds = Math.round((performance.now() - started) / 10) / 100;
  events.push({ stage: "done", message: `完成（耗时 ${seconds} 秒）：已生成 ${pageCount} 页 PDF`, elapsed_s: seconds });
  onEvent?.(`完成（耗时 ${seconds} 秒）：已生成 ${pageCount} 页 PDF，提交前请对照核对清单人工复核。`);

  const activeRules = rulesJson[buildMeta.rulesKey] || [];
  const report = {
    doc_type: docType,
    profile: buildMeta.profile || rulesJson.version,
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
  const builder =
    targetType === "zd_seminar_poster"
      ? buildZdSeminarPosterTypstDocument
      : buildLecturePosterTypstDocument;
  const { mainTyp, usedAssets } = builder({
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
