import fs from "node:fs";
import path from "node:path";
import { examine } from "../lib/checks.js";
import {
  compileDocumentCore,
  DOC_BUILD_META,
  LAYOUT_ASSET_FILES,
  POSTER_SVG_FILES,
  SCHOOL_FONT_FAMILIES,
} from "../lib/compilerCore.js";
import {
  detectExplicitDocType,
  DOC_CONFIG,
  DOC_TYPE_ALIASES,
  isPosterDocType,
} from "../lib/docConfig.js";
import { probeImageDimensions } from "../lib/figureLayout.js";
import { parseFrontmatter } from "../lib/md2typst.js";
import { AssetStore, DEFAULT_BASE_URL, getDefaultCacheDir } from "./assets.js";
import { scanSchoolFonts } from "./fonts.js";

const CLI_VERSION = "1.0.0";

const ALL_DOC_TYPES = [
  "taskbook",
  "proposal",
  "guidance",
  "midterm",
  "advisor_review",
  "review",
  "defense",
  "grade",
  "thesis",
  "practice_report",
  "honors_application",
  "grade_register",
  "lecture_poster",
  "zd_seminar_poster",
  "course_syllabus",
];

function printHelp() {
  const text = `
sztu-md2pdf CLI v${CLI_VERSION} — 深圳技术大学 Markdown 本地排版编译器（与网页版 1:1 同源）

用法:
  node sztu-md2pdf.mjs <input.md> [output.pdf] [选项]

选项:
  -o, --output <path>       输出 PDF 路径（默认与输入文件同目录同名 .pdf）
  -t, --type <docType>      指定文档类型或中文别名（默认读取 YAML 的 doc-type，否则 thesis）
  -m, --mode <mode>         字体模式: school | reading
                            （默认：海报类为 reading/MiSans，其余 13 类为 school/自动扫描系统字体）
      --font-dir <dir>      额外扫描的字体目录（可重复指定）
      --no-system-fonts     不扫描系统默认字体目录（仅使用 --font-dir 指定的目录）
      --attach <path>       附加图片 / .bib / .pdf 文件（可重复指定）
      --bib <path>          显式指定 BibTeX 文献库路径
      --front-pdf <path>    为毕业论文指定前置封面/声明 PDF
      --check-only          仅执行格式检查，不生成 PDF
      --write-fixed         将安全格式自动修正结果写回输入 .md 文件
      --json                stdout 输出结构化 JSON 报告（进度信息输出至 stderr）
      --base-url <url>      静态资源站点地址（默认 ${DEFAULT_BASE_URL}）
      --local-docs <dir>    直接使用本地 docs/ 目录作为模板与引擎来源
      --cache-dir <dir>     远程资源本地缓存目录（默认 ${getDefaultCacheDir()}）
      --offline             离线模式，仅使用本地缓存资源
      --list-types          列出全部 15 类支持文档及默认字体模式
  -v, --version             显示版本号
  -h, --help                显示帮助信息
`.trim();
  console.log(text);
}

function parseArgs(argv) {
  const opts = {
    positionals: [],
    output: null,
    type: null,
    mode: null,
    fontDirs: [],
    useSystemFonts: true,
    attaches: [],
    bib: null,
    frontPdf: null,
    checkOnly: false,
    writeFixed: false,
    json: false,
    baseUrl: DEFAULT_BASE_URL,
    localDocs: null,
    cacheDir: getDefaultCacheDir(),
    offline: false,
    listTypes: false,
    help: false,
    version: false,
  };

  const takeValue = (flag, i) => {
    const val = argv[i + 1];
    if (val === undefined) {
      throw new Error(`选项 ${flag} 缺少参数值。`);
    }
    return val;
  };

  for (let i = 0; i < argv.length; i++) {
    const raw = argv[i];
    if (raw === "--") {
      opts.positionals.push(...argv.slice(i + 1));
      break;
    }
    if (!raw.startsWith("-") || raw === "-") {
      opts.positionals.push(raw);
      continue;
    }
    const eqIdx = raw.indexOf("=");
    const flag = eqIdx > 0 ? raw.slice(0, eqIdx) : raw;
    const inlineVal = eqIdx > 0 ? raw.slice(eqIdx + 1) : null;
    const getVal = () => (inlineVal !== null ? inlineVal : takeValue(flag, i++));

    switch (flag) {
      case "-o":
      case "--output":
        opts.output = getVal();
        break;
      case "-t":
      case "--type":
        opts.type = getVal();
        break;
      case "-m":
      case "--mode":
        opts.mode = getVal().trim().toLowerCase();
        break;
      case "--font-dir":
        opts.fontDirs.push(getVal());
        break;
      case "--no-system-fonts":
        opts.useSystemFonts = false;
        break;
      case "--attach":
        opts.attaches.push(getVal());
        break;
      case "--bib":
        opts.bib = getVal();
        break;
      case "--front-pdf":
        opts.frontPdf = getVal();
        break;
      case "--check-only":
        opts.checkOnly = true;
        break;
      case "--write-fixed":
        opts.writeFixed = true;
        break;
      case "--json":
        opts.json = true;
        break;
      case "--base-url":
        opts.baseUrl = getVal();
        break;
      case "--local-docs":
        opts.localDocs = getVal();
        break;
      case "--cache-dir":
        opts.cacheDir = getVal();
        break;
      case "--offline":
        opts.offline = true;
        break;
      case "--list-types":
        opts.listTypes = true;
        break;
      case "-h":
      case "--help":
        opts.help = true;
        break;
      case "-v":
      case "--version":
        opts.version = true;
        break;
      default:
        throw new Error(`未知选项：${flag}（运行 --help 查看帮助）`);
    }
  }
  return opts;
}

function resolveDocType(explicitType, source) {
  if (explicitType) {
    const key = explicitType.trim().toLowerCase();
    const mapped = DOC_TYPE_ALIASES[key];
    if (!mapped) {
      throw new Error(`不支持的文档类型：${explicitType}（运行 --list-types 查看全部 15 类）`);
    }
    return mapped;
  }
  return detectExplicitDocType(source) || "thesis";
}

function listDocTypes(asJson) {
  const rows = ALL_DOC_TYPES.map((type) => ({
    doc_type: type,
    label: DOC_CONFIG[type]?.label || type,
    default_mode: isPosterDocType(type) ? "reading" : "school",
    page_size: DOC_BUILD_META[type]?.pageSize === "a3" ? "A3" : "A4",
    aliases: Object.entries(DOC_TYPE_ALIASES)
      .filter(([, v]) => v === type)
      .map(([k]) => k),
  }));
  if (asJson) {
    console.log(JSON.stringify({ doc_types: rows }, null, 2));
    return;
  }
  for (const r of rows) {
    console.log(`${r.doc_type.padEnd(20)} ${r.page_size}  default=${r.default_mode.padEnd(7)} ${r.label}`);
  }
}

function isLocalRef(ref) {
  const s = String(ref || "").trim();
  if (!s) return false;
  if (/^(?:https?:|data:|blob:|mailto:|#)/i.test(s)) return false;
  return true;
}

function stripFragmentAndQuery(ref) {
  return String(ref || "").trim().replace(/[?#].*$/, "");
}

function loadAttachmentFromPath(filePath) {
  const abs = path.resolve(filePath);
  const buf = fs.readFileSync(abs);
  const bytes = new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
  const name = path.basename(abs);
  const ext = path.extname(name).replace(/^\./, "").toLowerCase();
  const dims = probeImageDimensions(bytes, ext);
  return { name, size: bytes.byteLength, ext, bytes, dims, path: abs };
}

function discoverAttachments({ inputPath, source, docType, explicitAttaches, bibPath, frontPdfPath, log }) {
  const baseDir = path.dirname(path.resolve(inputPath));
  const byKey = new Map();
  const missingRefs = [];

  const addFile = (rawPath, label = rawPath) => {
    const abs = path.isAbsolute(rawPath) ? rawPath : path.resolve(baseDir, rawPath);
    if (!fs.existsSync(abs) || !fs.statSync(abs).isFile()) {
      missingRefs.push(label);
      return false;
    }
    const att = loadAttachmentFromPath(abs);
    byKey.set(att.name.toLowerCase(), att);
    return true;
  };

  for (const p of explicitAttaches) {
    const abs = path.resolve(p);
    if (!fs.existsSync(abs)) {
      throw new Error(`--attach 指定的文件不存在：${abs}`);
    }
    const att = loadAttachmentFromPath(abs);
    byKey.set(att.name.toLowerCase(), att);
  }
  if (bibPath) {
    const abs = path.resolve(bibPath);
    if (!fs.existsSync(abs)) {
      throw new Error(`--bib 指定的文件不存在：${abs}`);
    }
    const att = loadAttachmentFromPath(abs);
    byKey.set(att.name.toLowerCase(), att);
  }
  if (frontPdfPath) {
    const abs = path.resolve(frontPdfPath);
    if (!fs.existsSync(abs)) {
      throw new Error(`--front-pdf 指定的文件不存在：${abs}`);
    }
    const att = loadAttachmentFromPath(abs);
    byKey.set(att.name.toLowerCase(), att);
  }

  let meta = {};
  let body = source;
  try {
    const parsed = parseFrontmatter(source);
    meta = parsed.meta || {};
    body = parsed.body || "";
  } catch {
    // Let examine() report frontmatter errors cleanly
  }

  const candidateRefs = [];
  const fmAssetKeys = [
    "avatar",
    "qr-code",
    "qr-official",
    "qr-admissions",
    "qr-left",
    "qr-right",
    "bibliography",
    "bib",
    "front-pdf",
    "cover",
  ];
  for (const k of fmAssetKeys) {
    const val = meta[k];
    const values = Array.isArray(val) ? val : val ? [val] : [];
    for (const v of values) {
      if (typeof v === "string" && isLocalRef(v)) {
        candidateRefs.push(stripFragmentAndQuery(v));
      }
    }
  }

  const mdImgRe = /!\[[^\]]*\]\(\s*<?([^>\s")]+)>?(?:\s+["'][^"']*["'])?\s*\)/g;
  let m;
  while ((m = mdImgRe.exec(body)) !== null) {
    const ref = stripFragmentAndQuery(m[1]);
    if (isLocalRef(ref)) candidateRefs.push(ref);
  }

  const htmlImgRe = /<img\b[^>]*\bsrc\s*=\s*["']([^"']+)["']/gi;
  while ((m = htmlImgRe.exec(body)) !== null) {
    const ref = stripFragmentAndQuery(m[1]);
    if (isLocalRef(ref)) candidateRefs.push(ref);
  }

  const seenRefs = new Set();
  for (const rawRef of candidateRefs) {
    let decoded = rawRef;
    try {
      decoded = decodeURIComponent(rawRef);
    } catch {}
    if (!decoded || seenRefs.has(decoded)) continue;
    seenRefs.add(decoded);
    const key = path.basename(decoded.replaceAll("\\", "/")).toLowerCase();
    if (byKey.has(key)) continue;
    addFile(decoded, rawRef);
  }

  // Auto-load a single sibling .bib file if the thesis/report cites keys and no .bib was loaded yet
  if ((docType === "thesis" || docType === "practice_report") && ![...byKey.values()].some((a) => a.ext === "bib")) {
    if (/\[[^\]]*@[\w:-]+/.test(body)) {
      try {
        const bibFiles = fs.readdirSync(baseDir).filter((f) => /\.bib$/i.test(f));
        if (bibFiles.length === 1) {
          addFile(bibFiles[0], bibFiles[0]);
        }
      } catch {}
    }
  }

  if (missingRefs.length) {
    log(`提示：以下文内引用文件在同目录未找到（将由格式检查进一步报告）：${missingRefs.join("、")}`);
  }

  return [...byKey.values()];
}

function formatIssueLine(issue) {
  const loc = issue.line ? `L${issue.line}` : "-";
  const lvl = issue.level || "info";
  const msg = issue.before || issue.after || "";
  return `[${lvl}] (${issue.rule || "RULE"} @ ${loc}) ${msg}`;
}

function emitError(err, asJson) {
  if (asJson) {
    const payload = {
      status: "error",
      error: err.message || String(err),
      ...(err.missingFonts ? { missing_fonts: err.missingFonts } : {}),
      ...(err.searchedDirs ? { searched_dirs: err.searchedDirs } : {}),
      ...(err.issues ? { issues: err.issues } : {}),
    };
    console.log(JSON.stringify(payload, null, 2));
  } else {
    console.error(`错误：${err.message || String(err)}`);
    if (err.issues?.length) {
      for (const issue of err.issues) {
        if (issue.level === "error") {
          console.error("  " + formatIssueLine(issue));
        }
      }
    }
  }
}

async function main() {
  const opts = parseArgs(process.argv.slice(2));
  if (opts.version) {
    console.log(`sztu-md2pdf-cli ${CLI_VERSION}`);
    return;
  }
  if (opts.help) {
    printHelp();
    return;
  }
  if (opts.listTypes) {
    listDocTypes(opts.json);
    return;
  }

  const inputArg = opts.positionals[0];
  if (!inputArg) {
    printHelp();
    throw new Error("请提供输入的 Markdown 文件路径。");
  }
  const inputPath = path.resolve(inputArg);
  if (!fs.existsSync(inputPath) || !fs.statSync(inputPath).isFile()) {
    throw new Error(`输入文件不存在：${inputPath}`);
  }

  const log = (msg) => {
    console.error(msg);
  };

  const rawSource = fs.readFileSync(inputPath, "utf-8");
  const cleanSource = rawSource.replace(/^\ufeff/, "");
  const docType = resolveDocType(opts.type, cleanSource);
  const mode = opts.mode || (isPosterDocType(docType) ? "reading" : "school");
  if (mode !== "school" && mode !== "reading") {
    throw new Error(`无效的 --mode 参数：${mode}（可选：school 或 reading）`);
  }

  const outputArg = opts.output || opts.positionals[1];
  const outputPath = outputArg
    ? path.resolve(outputArg)
    : path.join(path.dirname(inputPath), `${path.basename(inputPath, path.extname(inputPath))}.pdf`);

  const attachments = discoverAttachments({
    inputPath,
    source: cleanSource,
    docType,
    explicitAttaches: opts.attaches,
    bibPath: opts.bib,
    frontPdfPath: opts.frontPdf,
    log,
  });

  if (opts.checkOnly) {
    const [fixed, issuesBefore] = examine(cleanSource, docType, attachments);
    const [, remaining] = examine(fixed, docType, attachments);
    const changed = fixed !== cleanSource;
    if (opts.writeFixed && changed) {
      fs.writeFileSync(inputPath, fixed, "utf-8");
      log(`已写入安全格式修正：${inputPath}`);
    }
    const blocking = remaining.filter((x) => x.level === "error");
    if (opts.json) {
      console.log(
        JSON.stringify(
          {
            status: blocking.length ? "check-failed" : "check-ok",
            doc_type: docType,
            input: inputPath,
            fixed_changed: changed,
            wrote_fixed: Boolean(opts.writeFixed && changed),
            findings_before: issuesBefore,
            remaining,
          },
          null,
          2
        )
      );
    } else {
      log(`文档类型：${docType}（${DOC_CONFIG[docType]?.label || docType}）`);
      log(`附件数量：${attachments.length}`);
      log(`检查结果：${blocking.length} 个错误，${remaining.length - blocking.length} 条提示`);
      for (const issue of remaining) {
        log("  " + formatIssueLine(issue));
      }
    }
    if (blocking.length) {
      process.exitCode = 1;
    }
    return;
  }

  const buildMeta = DOC_BUILD_META[docType];
  if (!buildMeta) {
    throw new Error(`未知文档类型：${docType}`);
  }

  let fontInfo = {
    buffers: [],
    foundFamilies: [],
    missingFamilies: [],
    hasZhongsong: false,
    hasCalibri: false,
    hasXingkai: false,
    hasFzxbs: false,
    hasYahei: false,
  };

  if (mode === "school") {
    log("扫描本机学校规定字体…");
    fontInfo = scanSchoolFonts({
      useSystemFonts: opts.useSystemFonts,
      extraFontDirs: opts.fontDirs,
      includeOptional: true,
    });
    if (fontInfo.missingFamilies.length > 0) {
      const searchedText = fontInfo.searchedDirs.length
        ? fontInfo.searchedDirs.join("、")
        : "（无可用目录）";
      const err = new Error(
        `学校字体模式缺少核心字体：${fontInfo.missingFamilies.join("、")}。已扫描目录：${searchedText}。` +
          `可通过 --font-dir <目录> 补充字体，或显式使用 --mode reading 降级为内置开源预览字体（不建议直接用于正式提交）。`
      );
      err.missingFonts = fontInfo.missingFamilies;
      err.searchedDirs = fontInfo.searchedDirs;
      throw err;
    }
    log(`已匹配字体：${fontInfo.foundFamilies.join("、")}`);
  } else {
    log(
      buildMeta.fontPack === "poster"
        ? "字体模式：reading（海报内置 MiSans 字体）"
        : "字体模式：reading（内置开源预览字体，正式提交建议使用 school 模式）"
    );
  }

  if (opts.writeFixed) {
    const [fixed] = examine(cleanSource, docType, attachments);
    if (fixed !== cleanSource) {
      fs.writeFileSync(inputPath, fixed, "utf-8");
      log(`已写入安全格式修正：${inputPath}`);
    }
  }

  const store = new AssetStore({
    baseUrl: opts.baseUrl,
    localDocsDir: opts.localDocs,
    cacheDir: opts.cacheDir,
    offline: opts.offline,
    log,
  });
  log(`资源来源：${store.describeSource()}`);

  const frontAtt = buildMeta.allowFront ? (attachments.find((a) => a.ext === "pdf") || null) : null;
  const layoutRel = LAYOUT_ASSET_FILES[docType];

  await store.ensureTex2Typst();
  const [rulesText, layoutRes, engineFontBuffers, posterEntries, titleBytes, emblemBytes] = await Promise.all([
    store.getAssetText("rules.json"),
    store.getAssetText(layoutRel),
    store.getFontBuffers(mode, buildMeta.fontPack || "default"),
    buildMeta.needsPosterAssets
      ? Promise.all(
          POSTER_SVG_FILES.map(async (fn) => [fn, await store.getAssetBytes(fn, { mutable: true })])
        )
      : Promise.resolve(null),
    buildMeta.allowFront && !frontAtt ? store.getAssetBytes("school_title.pdf") : Promise.resolve(null),
    buildMeta.needsEmblem ? store.getAssetBytes("sztu-emblem.svg") : Promise.resolve(null),
  ]);

  const rulesJson = JSON.parse(rulesText.text);
  const allFontBuffers =
    mode === "school" ? [...fontInfo.buffers, ...engineFontBuffers] : engineFontBuffers;
  const compiler = await store.createTypstCompilerInstance(allFontBuffers);

  const result = await compileDocumentCore({
    source: cleanSource,
    mode,
    docType,
    attachments,
    rulesJson,
    layoutTyp: layoutRes.text,
    tplVer: layoutRes.version,
    compiler,
    titleBytes,
    emblemBytes,
    posterEntries,
    hasZhongsong: fontInfo.hasZhongsong,
    hasCalibri: fontInfo.hasCalibri,
    hasXingkai: fontInfo.hasXingkai,
    hasFzxbs: fontInfo.hasFzxbs,
    hasYahei: fontInfo.hasYahei,
    runtime: "node-wasm",
    onEvent: log,
  });

  fs.mkdirSync(path.dirname(outputPath), { recursive: true });
  fs.writeFileSync(outputPath, result.pdfBytes);

  if (opts.json) {
    console.log(
      JSON.stringify(
        {
          status: result.report.status,
          output: outputPath,
          input: inputPath,
          doc_type: docType,
          pages: result.pages,
          bytes: result.pdfBytes.byteLength,
          seconds: result.seconds,
          font_mode: result.report.font_mode,
          found_fonts: mode === "school" ? fontInfo.foundFamilies : ["bundled"],
          missing_fonts: SCHOOL_FONT_FAMILIES.filter(
            (f) => mode === "school" && !fontInfo.foundFamilies.includes(f)
          ),
          attachments: attachments.map((a) => a.name),
          template_version: result.report.template_version,
          issues: result.report.remaining,
          manual: result.report.manual,
        },
        null,
        2
      )
    );
  } else {
    log(`已导出：${outputPath}（${result.pages} 页，${(result.pdfBytes.byteLength / 1024).toFixed(1)} KB，耗时 ${result.seconds} 秒）`);
    const warnings = result.report.remaining.filter((x) => x.level !== "error");
    if (warnings.length) {
      log(`复核提示（${warnings.length} 条）：`);
      for (const w of warnings) {
        log("  " + formatIssueLine(w));
      }
    }
  }
}

main().catch((err) => {
  const asJson = process.argv.includes("--json");
  emitError(err, asJson);
  process.exit(1);
});
