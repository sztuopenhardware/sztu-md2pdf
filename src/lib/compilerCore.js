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

export const POSTER_SVG_FILES = [
  "poster-bg.svg",
  "poster-zd-bg.svg",
  "sztu-logo-white.svg",
  "poster-sg-logo-white.svg",
  "poster-series-mingshi.svg",
  "poster-avatar-placeholder.svg",
  "poster-qr-official.svg",
  "poster-qr-admissions.svg",
];

export const LAYOUT_ASSET_FILES = {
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

export const DOC_BUILD_META = {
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

export function bufferContainsFamily(bytes, family) {
  const textLatin = new TextDecoder("latin1").decode(bytes);
  if (textLatin.includes(family)) return true;
  const target = family.split("").join("\0");
  return textLatin.includes(target);
}

export function formatDiag(d) {
  if (typeof d === "string") return d;
  const sev = d.severity || "error";
  const loc = [d.package, d.path, d.range].filter(Boolean).join(":");
  return `${sev}${loc ? ` (${loc})` : ""}: ${d.message || JSON.stringify(d)}`;
}

export function buildTypstDocumentForType({
  docType,
  source,
  reading,
  hasZhongsong = false,
  hasCalibri = false,
  hasXingkai = false,
  hasFzxbs = false,
  hasYahei = false,
  attachments = [],
  layoutTyp,
  hasFrontPdf = false,
}) {
  const builders = {
    thesis: () =>
      buildTypstDocument({
        source,
        reading,
        hasZhongsong: !reading && hasZhongsong,
        hasCalibri: !reading && hasCalibri,
        attachments,
        layoutTyp,
        hasFrontPdf,
      }),
    taskbook: () =>
      buildTaskbookTypstDocument({
        source,
        reading,
        hasXingkai: !reading && hasXingkai,
        attachments,
        layoutTyp,
      }),
    proposal: () => buildProposalTypstDocument({ source, reading, attachments, layoutTyp }),
    guidance: () => buildGuidanceTypstDocument({ source, reading, attachments, layoutTyp }),
    midterm: () =>
      buildMidtermTypstDocument({
        source,
        reading,
        hasFzxbs: !reading && hasFzxbs,
        hasZhongsong: !reading && hasZhongsong,
        attachments,
        layoutTyp,
      }),
    advisor_review: () => buildAdvisorReviewTypstDocument({ source, reading, attachments, layoutTyp }),
    review: () => buildReviewTypstDocument({ source, reading, attachments, layoutTyp }),
    defense: () => buildDefenseTypstDocument({ source, reading, attachments, layoutTyp }),
    grade: () => buildGradeTypstDocument({ source, reading, attachments, layoutTyp }),
    practice_report: () =>
      buildPracticeReportTypstDocument({
        source,
        reading,
        hasZhongsong: !reading && hasZhongsong,
        attachments,
        layoutTyp,
      }),
    honors_application: () =>
      buildHonorsApplicationTypstDocument({
        source,
        reading,
        hasYahei: !reading && hasYahei,
        attachments,
        layoutTyp,
      }),
    grade_register: () =>
      buildGradeRegisterTypstDocument({
        source,
        reading,
        attachments,
        layoutTyp,
      }),
    lecture_poster: () =>
      buildLecturePosterTypstDocument({
        source,
        reading,
        hasYahei: !reading && hasYahei,
        attachments,
        layoutTyp,
      }),
    zd_seminar_poster: () =>
      buildZdSeminarPosterTypstDocument({
        source,
        reading,
        hasYahei: !reading && hasYahei,
        attachments,
        layoutTyp,
      }),
    course_syllabus: () =>
      buildCourseSyllabusTypstDocument({
        source,
        reading,
        attachments,
        layoutTyp,
      }),
  };

  const fn = builders[docType];
  if (!fn) {
    throw new Error("未知文档类型：" + String(docType));
  }
  return fn();
}

export async function compileDocumentCore({
  source,
  mode,
  docType = "thesis",
  attachments = [],
  rulesJson,
  layoutTyp,
  tplVer = null,
  compiler,
  runExclusive = (fn) => fn(),
  titleBytes = null,
  emblemBytes = null,
  posterEntries = null,
  hasZhongsong = false,
  hasCalibri = false,
  hasXingkai = false,
  hasFzxbs = false,
  hasYahei = false,
  runtime = "browser-wasm",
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

  emit("4/6", `核对附件并按${buildMeta.label}整理排版内容`);
  const reading = mode === "reading";
  const frontAtt = buildMeta.allowFront ? (attachments.find((a) => a.ext === "pdf") || null) : null;

  const compiledDoc = buildTypstDocumentForType({
    docType,
    source: fixed,
    reading,
    hasZhongsong,
    hasCalibri,
    hasXingkai,
    hasFzxbs,
    hasYahei,
    attachments,
    layoutTyp,
    hasFrontPdf: Boolean(frontAtt),
  });
  const { mainTyp, usedAssets, bibAtt, extraIssues } = compiledDoc;
  for (const [rule, msg] of extraIssues) {
    remaining.push({ rule, line: null, before: msg, after: null, level: "review" });
  }

  emit("5/6", "正在生成标准 PDF（首次使用可能稍慢）");
  const compiled = await runExclusive(async () => {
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
  const errors = (compiled.diagnostics || []).filter(
    (d) => String(d?.severity || "error").toLowerCase() === "error"
  );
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

  const activeRules = rulesJson?.[buildMeta.rulesKey] || [];
  const report = {
    doc_type: docType,
    profile: buildMeta.profile || rulesJson?.version,
    template_version: tplVer || null,
    status: "built-needs-review",
    font_mode: mode === "reading" ? "reading-not-for-submission" : "school",
    runtime,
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
