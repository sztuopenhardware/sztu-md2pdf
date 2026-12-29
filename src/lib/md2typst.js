import MarkdownIt from "markdown-it";
import {
  advisorReviewSectionName,
  courseSyllabusPart3SubName,
  courseSyllabusSectionName,
  defenseSectionName,
  gradeSectionName,
  GRADE_REGISTER_TEMPLATE_BY_COURSE_CODE,
  GRADE_REGISTER_TEMPLATE_DEFAULT,
  gradeRegisterSectionName,
  guidanceSectionName,
  honorsApplicationSectionName,
  lecturePosterSectionName,
  midtermSectionName,
  normalizeTaskbookOrigin,
  parseTaskbookSource,
  practiceReportSectionName,
  proposalSectionName,
  resolveGradeRegisterTemplate,
  reviewSectionName,
  sectionName,
  taskbookSectionName,
  zdSeminarPosterSectionName,
} from "./checks.js";
import {
  computeFigureMetrics,
  computeGroupLayoutMetrics,
  DEFAULT_FIGURE_CONFIG,
  figureUriKey,
  isFullFigureDocType,
  normalizeFigureId,
  parseFigureFrontmatter,
  probeImageDimensions,
  splitFigureKey,
} from "./figureLayout.js";

export function uriKey(s) {
  return figureUriKey(s);
}

export function typstStr(s) {
  let out = '"';
  for (const ch of String(s)) {
    const code = ch.codePointAt(0);
    if (ch === "\\") out += "\\\\";
    else if (ch === '"') out += '\\"';
    else if (ch === "\n") out += "\\n";
    else if (ch === "\r") out += "\\r";
    else if (ch === "\t") out += "\\t";
    else if (code < 0x20) out += `\\u{${code.toString(16)}}`;
    else out += ch;
  }
  return out + '"';
}

export function typstArray(items) {
  const arr = Array.from(items || []);
  if (!arr.length) return "()";
  if (arr.length === 1) return `(${typstStr(arr[0])},)`;
  return `(${arr.map(typstStr).join(", ")})`;
}

export function escapeTypstText(text) {
  return String(text || "").replace(/([\\#\[\]*_`$<@~])/g, "\\$1");
}

function unquoteYaml(val) {
  const s = val.trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    if (s.startsWith('"')) {
      return inner.replace(/\\"/g, '"').replace(/\\\\/g, "\\").replace(/\\n/g, "\n");
    }
    return inner.replace(/''/g, "'");
  }
  if (s === "true") return true;
  if (s === "false") return false;
  return s;
}

export function parseFrontmatter(source) {
  const clean = String(source || "").replace(/^\ufeff/, "");
  const lines = clean.split(/\r?\n/);
  if (!lines.length || lines[0].trim() !== "---") {
    return { meta: {}, body: clean };
  }
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    const st = lines[i].trim();
    if (st === "---" || st === "...") {
      end = i;
      break;
    }
  }
  if (end < 0) {
    throw new Error("文首信息栏缺少结束分隔线（---）");
  }

  const meta = {};
  let currentKey = null;
  let skipNestedBlock = false;
  for (let i = 1; i < end; i++) {
    const raw = lines[i];
    if (!raw.trim() || raw.trim().startsWith("#")) continue;
    if (skipNestedBlock && /^\s/.test(raw)) continue;
    if (!/^\s/.test(raw)) skipNestedBlock = false;
    const listMatch = raw.match(/^\s+-\s+(.*)$/);
    if (listMatch && currentKey) {
      if (!Array.isArray(meta[currentKey])) meta[currentKey] = [];
      meta[currentKey].push(unquoteYaml(listMatch[1]));
      continue;
    }
    const kvMatch = raw.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (kvMatch) {
      const key = kvMatch[1];
      const val = kvMatch[2].trim();
      if ((key === "figure-defaults" || key === "figures") && !val) {
        skipNestedBlock = true;
        currentKey = null;
        continue;
      }
      currentKey = key;
      if (!val) {
        meta[key] = [];
      } else if (val.startsWith("[") && val.endsWith("]")) {
        const inner = val.slice(1, -1).trim();
        meta[key] = inner ? inner.split(",").map((x) => unquoteYaml(x)) : [];
      } else {
        meta[key] = unquoteYaml(val);
      }
    }
  }
  return { meta, body: lines.slice(end + 1).join("\n") };
}

function metaStr(meta, ...keys) {
  for (const k of keys) {
    const v = meta[k];
    if (v === undefined || v === null || v === false) continue;
    if (Array.isArray(v)) {
      const s = v.map((x) => String(x).trim()).filter(Boolean).join(" ");
      if (s) return s;
    } else {
      const s = String(v).trim();
      if (s) return s;
    }
  }
  return "";
}

function metaList(meta, ...keys) {
  for (const k of keys) {
    const v = meta[k];
    if (v === undefined || v === null) continue;
    if (Array.isArray(v)) {
      const items = v.map((x) => String(x).trim()).filter(Boolean);
      if (items.length) return items;
    } else {
      const s = String(v).trim();
      if (s) return [s];
    }
  }
  return [];
}

function metaBool(meta, key, def = false) {
  const v = meta[key];
  if (typeof v === "boolean") return v;
  if (typeof v === "string") {
    const s = v.trim().toLowerCase();
    if (s === "true" || s === "yes" || s === "1") return true;
    if (s === "false" || s === "no" || s === "0") return false;
  }
  return def;
}

function parseSupervisor(meta, key, titleKey, defaultPair) {
  const v = meta[key];
  if (Array.isArray(v)) {
    const items = v.map((x) => String(x).trim()).filter(Boolean);
    if (items.length) {
      const supTitle = items.length > 1 ? items[1] : metaStr(meta, titleKey);
      return [items[0], supTitle];
    }
  } else if (v !== undefined && v !== null) {
    const raw = String(v).trim();
    if (raw) {
      const explicitTitle = metaStr(meta, titleKey);
      if (explicitTitle) return [raw, explicitTitle];
      const parts = raw.split(/\s+/);
      return [parts[0], parts.slice(1).join(" ")];
    }
  }
  const explicitTitle = metaStr(meta, titleKey);
  if (explicitTitle) return [defaultPair[0], explicitTitle];
  return defaultPair;
}

function formatSztuDate(val) {
  const s = String(val || "").trim();
  if (!s) {
    const now = new Date();
    return `${now.getFullYear()}年${now.getMonth() + 1}月${now.getDate()}日`;
  }
  const m = s.match(/^(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})$/);
  if (m) {
    const y = Number(m[1]), mo = Number(m[2]), d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) {
      return `${y}年${mo}月${d}日`;
    }
  }
  return s;
}

export function extractTaskbookInfo(meta) {
  let titleLines = [];
  for (const item of metaList(meta, "title")) {
    for (const part of item.replaceAll("\\\\", "\n").split(/\r?\n/)) {
      const p = part.trim();
      if (p) titleLines.push(p);
    }
  }
  if (titleLines.length > 2) {
    titleLines = [titleLines[0], titleLines.slice(1).join("")];
  }
  const titleSingle = titleLines.join("");
  const supList = metaList(meta, "supervisor");
  const supName = supList.length ? supList[0] : "";

  const normNature = (v) => {
    const s = String(v || "").replace(/\s+/g, "").toLowerCase();
    if (s === "毕业设计" || s === "design") return "毕业设计";
    if (s === "毕业论文" || s === "thesis") return "毕业论文";
    return "";
  };
  const parsedSource = parseTaskbookSource(metaStr(meta, "topic-source", "source"));
  const parseOpDate = (v) => {
    const m = String(v || "").trim().match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/);
    if (!m) return ["", "", ""];
    return [m[1], String(parseInt(m[2], 10)), String(parseInt(m[3], 10))];
  };
  const [opYear, opMonth, opDay] = parseOpDate(metaStr(meta, "opinion-date", "opinion_date"));

  const info = {
    title: titleLines,
    "title-single": titleSingle,
    year: metaStr(meta, "year", "cohort", "graduation-year", "grade"),
    department: metaStr(meta, "department", "college"),
    major: metaStr(meta, "major", "priormajor"),
    "class-name": metaStr(meta, "class", "class-name", "class_name"),
    "student-id": metaStr(meta, "student-id", "student_id"),
    author: metaStr(meta, "author", "student", "name"),
    supervisor: supName,
    "topic-nature": normNature(metaStr(meta, "topic-nature", "nature")),
    "topic-source": parsedSource.source,
    "topic-vertical-level": parsedSource.verticalLevel,
    "topic-source-detail": metaStr(meta, "topic-source-detail", "topic_source_detail"),
    "topic-origin": normalizeTaskbookOrigin(metaStr(meta, "topic-origin", "topic_origin", "topic-method")),
    "supervisor-sign": metaStr(meta, "supervisor-sign", "supervisor_sign"),
    "college-opinion": metaStr(meta, "college-opinion", "college_opinion"),
    "college-sign": metaStr(meta, "college-sign", "college_sign"),
    "opinion-year": opYear,
    "opinion-month": opMonth,
    "opinion-day": opDay,
  };

  const fields = Object.entries(info).map(([k, v]) =>
    k === "title" ? `${k}: ${typstArray(v)}` : `${k}: ${typstStr(v)}`
  );

  return {
    info,
    infoTyp: `(\n  ${fields.join(",\n  ")},\n)`,
  };
}

export function extractProposalInfo(meta) {
  let titleLines = [];
  for (const item of metaList(meta, "title")) {
    for (const part of item.replaceAll("\\\\", "\n").split(/\r?\n/)) {
      const p = part.trim();
      if (p) titleLines.push(p);
    }
  }
  if (titleLines.length > 2) {
    titleLines = [titleLines[0], titleLines.slice(1).join("")];
  }
  const titleSingle = titleLines.join("");
  const supList = metaList(meta, "supervisor");
  const supName = supList.length ? supList[0] : "";

  const parseDate = (v) => {
    const m = String(v || "").trim().match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/);
    if (!m) return ["", "", ""];
    return [m[1], String(parseInt(m[2], 10)), String(parseInt(m[3], 10))];
  };
  const [stYear, stMonth, stDay] = parseDate(metaStr(meta, "student-date", "student_date"));
  const [opYear, opMonth, opDay] = parseDate(metaStr(meta, "opinion-date", "opinion_date"));

  const info = {
    title: titleLines,
    "title-single": titleSingle,
    author: metaStr(meta, "author", "student", "name"),
    "student-id": metaStr(meta, "student-id", "student_id"),
    major: metaStr(meta, "major", "priormajor"),
    department: metaStr(meta, "department", "college"),
    supervisor: supName,
    "student-sign": metaStr(meta, "student-sign", "student_sign"),
    "student-year": stYear,
    "student-month": stMonth,
    "student-day": stDay,
    "supervisor-opinion": metaStr(meta, "supervisor-opinion", "supervisor_opinion"),
    "supervisor-sign": metaStr(meta, "supervisor-sign", "supervisor_sign"),
    "college-opinion": metaStr(meta, "college-opinion", "college_opinion"),
    "college-sign": metaStr(meta, "college-sign", "college_sign"),
    "opinion-year": opYear,
    "opinion-month": opMonth,
    "opinion-day": opDay,
  };

  const fields = Object.entries(info).map(([k, v]) =>
    k === "title" ? `${k}: ${typstArray(v)}` : `${k}: ${typstStr(v)}`
  );

  return {
    info,
    infoTyp: `(\n  ${fields.join(",\n  ")},\n)`,
  };
}

function parseTitleSingle(meta) {
  const parts = [];
  for (const item of metaList(meta, "title")) {
    for (const part of item.replaceAll("\\\\", "\n").split(/\r?\n/)) {
      const p = part.trim();
      if (p) parts.push(p);
    }
  }
  return parts.join("");
}

function parseYmdDate(val) {
  const m = String(val || "").trim().match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/);
  if (!m) return ["", "", ""];
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  if (dt.getUTCFullYear() !== y || dt.getUTCMonth() !== mo - 1 || dt.getUTCDate() !== d) {
    return ["", "", ""];
  }
  return [m[1], String(mo), String(d)];
}

function infoToTypst(info) {
  const fields = Object.entries(info).map(([k, v]) => `${k}: ${typstStr(v)}`);
  return `(\n  ${fields.join(",\n  ")},\n)`;
}

export function extractGuidanceInfo(meta) {
  const info = {
    "title-single": parseTitleSingle(meta),
    author: metaStr(meta, "author", "student", "name"),
  };
  return { info, infoTyp: infoToTypst(info) };
}

function normMidtermChoice(val, mapping) {
  const s = String(val || "").replace(/[\s()（）]/g, "").toLowerCase();
  return mapping[s] || "";
}

export function extractMidtermInfo(meta) {
  const supList = metaList(meta, "supervisor");
  const [supY, supM, supD] = parseYmdDate(metaStr(meta, "supervisor-date", "supervisor_date"));
  const [grpY, grpM, grpD] = parseYmdDate(metaStr(meta, "group-date", "group_date", "opinion-date", "opinion_date"));

  const info = {
    "title-single": parseTitleSingle(meta),
    author: metaStr(meta, "author", "student", "name"),
    department: metaStr(meta, "department", "college"),
    major: metaStr(meta, "major", "priormajor"),
    "class-name": metaStr(meta, "class", "class-name", "class_name"),
    supervisor: supList.length ? supList[0] : "",
    "check-date": metaStr(meta, "check-date", "check_date", "midterm-date"),
    progress: normMidtermChoice(metaStr(meta, "progress"), { "提前完成": "提前完成", "1": "提前完成", "正常进行": "正常进行", "2": "正常进行", "延期滞后": "延期滞后", "3": "延期滞后" }),
    attitude: normMidtermChoice(metaStr(meta, "attitude"), { "认真": "认真", "1": "认真", "较认真": "较认真", "2": "较认真", "不认真": "不认真", "3": "不认真" }),
    literature: normMidtermChoice(metaStr(meta, "literature"), { "强": "强", "1": "强", "一般": "一般", "2": "一般", "差": "差", "3": "差" }),
    quality: normMidtermChoice(metaStr(meta, "quality"), { "好": "好", "1": "好", "中": "中", "2": "中", "差": "差", "3": "差" }),
    "direction-changed": normMidtermChoice(metaStr(meta, "direction-changed", "direction_changed"), { "有": "有", "是": "有", "1": "有", "无": "无", "否": "无", "2": "无" }),
    "on-schedule": normMidtermChoice(metaStr(meta, "on-schedule", "on_schedule"), { "能": "能", "是": "能", "1": "能", "否": "否", "2": "否" }),
    "supervisor-opinion": metaStr(meta, "supervisor-opinion", "supervisor_opinion"),
    "supervisor-sign": metaStr(meta, "supervisor-sign", "supervisor_sign"),
    "supervisor-year": supY,
    "supervisor-month": supM,
    "supervisor-day": supD,
    "group-opinion": metaStr(meta, "group-opinion", "group_opinion"),
    "group-sign": metaStr(meta, "group-sign", "group_sign"),
    "group-year": grpY,
    "group-month": grpM,
    "group-day": grpD,
  };
  return { info, infoTyp: infoToTypst(info) };
}

export function extractAdvisorReviewInfo(meta) {
  let [supName, supTitle] = parseSupervisor(meta, "supervisor", "supervisor-title", ["", ""]);
  if (!supName) {
    [supName, supTitle] = parseSupervisor(meta, "advisor", "advisor-title", ["", ""]);
  }
  if (!supTitle) {
    supTitle = metaStr(meta, "supervisor-title", "supervisor_title", "advisor-title", "advisor_title", "title-rank");
  }
  const [arY, arM, arD] = parseYmdDate(metaStr(meta, "advisor-date", "advisor_date", "review-date", "review_date", "date"));
  const info = {
    "title-single": parseTitleSingle(meta),
    department: metaStr(meta, "department", "college"),
    major: metaStr(meta, "major", "priormajor"),
    author: metaStr(meta, "author", "student", "name"),
    "student-id": metaStr(meta, "student-id", "student_id"),
    supervisor: supName,
    "supervisor-title": supTitle,
    "advisor-sign": metaStr(meta, "advisor-sign", "advisor_sign", "supervisor-sign", "supervisor_sign"),
    "advisor-year": arY,
    "advisor-month": arM,
    "advisor-day": arD,
    "suggested-score": metaStr(meta, "suggested-score", "suggested_score", "score"),
  };
  return { info, infoTyp: infoToTypst(info) };
}

export function extractReviewInfo(meta) {
  const [rvY, rvM, rvD] = parseYmdDate(metaStr(meta, "review-date", "review_date", "date"));
  const info = {
    "title-single": parseTitleSingle(meta),
    department: metaStr(meta, "department", "college"),
    major: metaStr(meta, "major", "priormajor"),
    author: metaStr(meta, "author", "student", "name"),
    "student-id": metaStr(meta, "student-id", "student_id"),
    reviewer: metaStr(meta, "reviewer", "reviewer-name", "reviewer_name"),
    "reviewer-title": metaStr(meta, "reviewer-title", "reviewer_title", "title-rank"),
    "reviewer-sign": metaStr(meta, "reviewer-sign", "reviewer_sign"),
    "review-year": rvY,
    "review-month": rvM,
    "review-day": rvD,
    "suggested-score": metaStr(meta, "suggested-score", "suggested_score", "score"),
  };
  return { info, infoTyp: infoToTypst(info) };
}

function parseDefenseDate(val) {
  const raw = String(val || "").trim();
  if (!raw) return { y: "", m: "", d: "", display: "" };
  const m = raw.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})(?:日(\s*.*)|($|\s+.*))$/);
  if (m) {
    const y = Number(m[1]);
    const mo = Number(m[2]);
    const d = Number(m[3]);
    const dt = new Date(Date.UTC(y, mo - 1, d));
    if (dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d) {
      const suffix = m[4] !== undefined ? m[4] : (m[5] || "");
      return {
        y: m[1],
        m: String(mo),
        d: String(d),
        display: `${m[1]}年${mo}月${d}日${suffix}`,
      };
    }
  }
  return { y: "", m: "", d: "", display: raw };
}

export function extractDefenseInfo(meta) {
  const [supName, supTitle] = parseSupervisor(meta, "supervisor", "supervisor-title", ["", ""]);
  const parsedDate = parseDefenseDate(metaStr(meta, "defense-date", "defense_date", "date"));
  const explicitTime = metaStr(meta, "defense-time", "defense_time", "time");
  const membersList = metaList(meta, "committee-members", "committee_members", "members");
  const membersStr = membersList.length > 1 ? membersList.join("、") : (membersList[0] || "");

  const info = {
    "defense-time": explicitTime || parsedDate.display,
    "defense-place": metaStr(meta, "defense-place", "defense_place", "place", "location"),
    "title-single": parseTitleSingle(meta),
    supervisor: supName,
    "supervisor-title": supTitle,
    author: metaStr(meta, "author", "student", "name"),
    major: metaStr(meta, "major", "priormajor"),
    "student-id": metaStr(meta, "student-id", "student_id"),
    "committee-members": membersStr,
    recorder: metaStr(meta, "recorder"),
    chair: metaStr(meta, "chair", "leader", "group-leader"),
    "defense-year": parsedDate.y,
    "defense-month": parsedDate.m,
    "defense-day": parsedDate.d,
  };
  return { info, infoTyp: infoToTypst(info) };
}

export function extractGradeInfo(meta) {
  const [grY, grM, grD] = parseYmdDate(metaStr(meta, "grade-date", "grade_date", "date"));
  const signsList = metaList(meta, "committee-signs", "committee_signs");
  const signsStr = signsList.length > 1 ? signsList.join("、") : (signsList[0] || "");
  const info = {
    "title-single": parseTitleSingle(meta),
    department: metaStr(meta, "department", "college"),
    major: metaStr(meta, "major", "priormajor"),
    author: metaStr(meta, "author", "student", "name"),
    "student-id": metaStr(meta, "student-id", "student_id"),
    "committee-signs": signsStr,
    "chair-sign": metaStr(meta, "chair-sign", "chair_sign", "leader-sign"),
    "grade-year": grY,
    "grade-month": grM,
    "grade-day": grD,
    "final-score": metaStr(meta, "final-score", "final_score", "score"),
  };
  return { info, infoTyp: infoToTypst(info) };
}

export function extractSztuInfo(meta) {
  let titleLines = [];
  for (const item of metaList(meta, "title")) {
    for (const part of item.replaceAll("\\\\", "\n").split(/\r?\n/)) {
      const p = part.trim();
      if (p) titleLines.push(p);
    }
  }
  if (!titleLines.length) titleLines = ["深圳技术大学本科毕业论文"];
  else if (titleLines.length > 2) titleLines = [titleLines[0], titleLines.slice(1).join("")];
  const titleSingle = titleLines.join("");

  const [supName, supTitle] = parseSupervisor(meta, "supervisor", "supervisor-title", ["指导教师", ""]);

  const kwZh = [];
  for (const item of metaList(meta, "keywords", "keywords-zh")) {
    kwZh.push(...item.split(/[;；]/).map((x) => x.trim()).filter(Boolean));
  }
  const kwEn = [];
  for (const item of metaList(meta, "keywords-en", "keywords_en")) {
    kwEn.push(...item.split(/[;；]/).map((x) => x.trim()).filter(Boolean));
  }

  const fields = [
    `title: ${typstArray(titleLines)}`,
    `title-single: ${typstStr(titleSingle)}`,
    `title-en: ${typstStr(metaStr(meta, "title-en", "title_en") || "Shenzhen Technology University Undergraduate Thesis")}`,
    `author: ${typstStr(metaStr(meta, "author") || "姓名")}`,
    `student-id: ${typstStr(metaStr(meta, "student-id", "student_id") || "2022000000")}`,
    `department: ${typstStr(metaStr(meta, "department", "college") || "学院名称")}`,
    `major: ${typstStr(metaStr(meta, "major", "priormajor") || "专业名称")}`,
    `supervisor: ${typstStr(supName)}`,
    `supervisor-title: ${typstStr(supTitle)}`,
    `submit-date: ${typstStr(formatSztuDate(metaStr(meta, "submit-date", "submit_date", "date")))}`,
  ];

  return {
    title: titleSingle,
    infoTyp: `(\n  ${fields.join(",\n  ")},\n)`,
    anonymous: metaBool(meta, "anonymous", false) || metaBool(meta, "blind-review", false),
    keywordsZh: kwZh,
    keywordsEn: kwEn,
  };
}

export const PRACTICE_REPORT_EVAL_DEFAULT = {
  id: "default",
  label: "通用 4 列（平时20% / 完成50% / 报告30%）",
};

export const PRACTICE_REPORT_EVAL_BY_COURSE_CODE = {
  SG04027: {
    id: "sg04027",
    label: "自动化-项目工作 5 列（平时20% / 完成40% / 报告30% / 特色10%）",
  },
};

export function resolvePracticeReportEvalPreset(courseCode) {
  const normalized = String(courseCode || "").trim().toUpperCase();
  return PRACTICE_REPORT_EVAL_BY_COURSE_CODE[normalized] || PRACTICE_REPORT_EVAL_DEFAULT;
}

export function extractPracticeReportInfo(meta) {
  const projectName = metaStr(meta, "project-name", "project_name") || parseTitleSingle(meta);
  const courseCode = metaStr(meta, "course-code", "course_code", "course-id", "course_id");
  const evalPreset = resolvePracticeReportEvalPreset(courseCode);
  const [evY, evM, evD] = parseYmdDate(metaStr(meta, "eval-date", "eval_date"));

  const kwZh = [];
  for (const item of metaList(meta, "keywords", "keywords-zh")) {
    kwZh.push(...item.split(/[;；]/).map((x) => x.trim()).filter(Boolean));
  }
  const kwEn = [];
  for (const item of metaList(meta, "keywords-en", "keywords_en")) {
    kwEn.push(...item.split(/[;；]/).map((x) => x.trim()).filter(Boolean));
  }

  const info = {
    "course-name": metaStr(meta, "course-name", "course_name", "course"),
    "course-code": courseCode,
    "eval-template": evalPreset.id,
    "eval-template-label": evalPreset.label,
    "project-name": projectName,
    "project-name-en":
      metaStr(meta, "project-name-en", "project_name_en", "title-en", "title_en") ||
      "Shenzhen Technology University Practice Course Report",
    instructor: metaStr(meta, "instructor", "teacher", "supervisor"),
    "student-name": metaStr(meta, "student-name", "student_name", "author", "student", "name"),
    "student-id": metaStr(meta, "student-id", "student_id"),
    "class-name": metaStr(meta, "class-name", "class_name", "class"),
    "practice-location": metaStr(meta, "practice-location", "practice_location", "location", "place"),
    "practice-time": metaStr(meta, "practice-time", "practice_time", "period", "duration"),
    "submit-date": metaStr(meta, "submit-date", "submit_date", "date"),
    "cover-score": metaStr(meta, "cover-score", "cover_score", "score"),
    "teacher-comment": metaStr(meta, "teacher-comment", "teacher_comment", "eval-comment", "eval_comment"),
    "eval-col1": metaStr(meta, "eval-col1", "eval_col1"),
    "eval-col2": metaStr(meta, "eval-col2", "eval_col2"),
    "eval-col3": metaStr(meta, "eval-col3", "eval_col3"),
    "eval-col4": metaStr(meta, "eval-col4", "eval_col4"),
    "eval-col5": metaStr(meta, "eval-col5", "eval_col5"),
    "score-daily": metaStr(meta, "score-daily", "score_daily"),
    "score-project": metaStr(meta, "score-project", "score_project"),
    "score-report": metaStr(meta, "score-report", "score_report"),
    "score-feature": metaStr(meta, "score-feature", "score_feature"),
    "score-total": metaStr(meta, "score-total", "score_total"),
    "teacher-sign": metaStr(meta, "teacher-sign", "teacher_sign"),
    "eval-year": evY,
    "eval-month": evM,
    "eval-day": evD,
  };

  return {
    title: projectName || info["course-name"] || "实践课程报告",
    info,
    infoTyp: infoToTypst(info),
    keywordsZh: kwZh,
    keywordsEn: kwEn,
  };
}

export function texToTypstMath(tex) {
  const raw = String(tex || "").trim();
  if (!raw) return "";
  const safe = raw.replace(/(?<!\\)%/g, "\\%");
  const fn = globalThis.tex2typst;
  if (typeof fn === "function") {
    try {
      return String(fn(safe)).trim();
    } catch {
      return safe;
    }
  }
  return safe;
}

export function parseGridTable(lines) {
  // Parse Pandoc grid table border positions from top border
  const top = lines[0];
  const bounds = [];
  for (let i = 0; i < top.length; i++) {
    if (top[i] === "+") bounds.push(i);
  }
  if (bounds.length < 2) return null;
  const nCols = bounds.length - 1;

  // Determine alignments from top border
  const aligns = [];
  for (let c = 0; c < nCols; c++) {
    const seg = top.slice(bounds[c] + 1, bounds[c + 1]);
    const leftColon = seg.startsWith(":");
    const rightColon = seg.endsWith(":");
    if (leftColon && rightColon) aligns.push("center");
    else if (rightColon) aligns.push("right");
    else if (leftColon) aligns.push("left");
    else aligns.push("auto");
  }

  // Group content lines into bands separated by horizontal '+' border lines
  const bands = [];
  let curBand = [];
  let headerBandEnd = -1;
  for (let idx = 1; idx < lines.length; idx++) {
    const ln = lines[idx];
    const isBorder = ln.startsWith("+") || (ln.startsWith("|") && /\+[=-]+\+/.test(ln));
    if (isBorder) {
      if (curBand.length) {
        bands.push({ content: curBand, sepAfter: ln });
        if (ln.includes("=") && headerBandEnd < 0) {
          headerBandEnd = bands.length;
        }
        curBand = [];
      }
    } else if (ln.startsWith("|")) {
      curBand.push(ln);
    }
  }
  if (!bands.length) return null;

  const nRows = bands.length;
  const covered = Array.from({ length: nRows }, () => Array(nCols).fill(false));
  const parsedRows = [];

  for (let r = 0; r < nRows; r++) {
    const rowCells = [];
    for (let c = 0; c < nCols; c++) {
      if (covered[r][c]) continue;
      // Check horizontal colspan (usually 1)
      let colspan = 1;
      while (c + colspan < nCols) {
        const bPos = bounds[c + colspan];
        const allBar = bands[r].content.every((ln) => (ln[bPos] || " ") === "|");
        if (allBar) break;
        colspan++;
      }
      // Check vertical rowspan across following bands when sepAfter has spaces instead of '-'/'='
      let rowspan = 1;
      while (r + rowspan - 1 < nRows - 1) {
        const sep = bands[r + rowspan - 1].sepAfter;
        const seg = sep.slice(bounds[c] + 1, bounds[c + colspan]);
        if (/[-=]/.test(seg)) break;
        rowspan++;
      }
      for (let rr = r; rr < r + rowspan; rr++) {
        for (let cc = c; cc < c + colspan; cc++) {
          covered[rr][cc] = true;
        }
      }
      const textParts = [];
      for (let rr = r; rr < r + rowspan; rr++) {
        for (const ln of bands[rr].content) {
          const piece = ln.slice(bounds[c] + 1, bounds[c + colspan]).trim();
          if (piece) textParts.push(piece);
        }
      }
      rowCells.push({
        text: textParts.join(" "),
        rowspan,
        colspan,
      });
    }
    parsedRows.push(rowCells);
  }

  // If no explicit '===' separator, treat first row as header when multi-row and top border had alignment markers or plain grid
  const hasHeader = headerBandEnd > 0 ? headerBandEnd : (parsedRows.length > 1 ? 1 : 0);
  return { nCols, aligns, headerRows: parsedRows.slice(0, hasHeader), bodyRows: parsedRows.slice(hasHeader) };
}

export function preprocessMarkdown(rawBody, { protectPlaceholders = true } = {}) {
  const lines = rawBody.split(/\r?\n/);
  const footnotes = new Map();
  const blocks = [];
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  // First pass: extract footnote definitions outside code fences
  const bodyLines = [];
  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const fm = ln.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fm) {
      const ch = fm[1][0];
      if (!inFence) {
        inFence = true; fenceChar = ch; fenceLen = fm[1].length;
      } else if (ch === fenceChar && fm[1].length >= fenceLen && /^\s*$/.test(ln.slice(fm[0].length))) {
        inFence = false;
      }
      bodyLines.push(ln);
      continue;
    }
    if (!inFence) {
      const fnm = ln.match(/^\[\^([^\]]+)\]:\s*(.*)$/);
      if (fnm) {
        const id = fnm[1];
        const parts = [fnm[2]];
        while (i + 1 < lines.length && /^(?:\t| {4})\S/.test(lines[i + 1])) {
          i++;
          parts.push(lines[i].trim());
        }
        footnotes.set(id, parts.join(" ").trim());
        continue;
      }
    }
    bodyLines.push(ln);
  }

  // Second pass: extract Pandoc grid tables and $$ ... $$ display math blocks outside code fences
  const placeholders = new Map();
  let seq = 0;
  inFence = false;
  for (let i = 0; i < bodyLines.length; i++) {
    const ln = bodyLines[i];
    const fm = ln.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fm) {
      const ch = fm[1][0];
      if (!inFence) {
        inFence = true; fenceChar = ch; fenceLen = fm[1].length;
      } else if (ch === fenceChar && fm[1].length >= fenceLen && /^\s*$/.test(ln.slice(fm[0].length))) {
        inFence = false;
      }
      blocks.push(ln);
      continue;
    }
    if (inFence || /^(?:\t| {4})/.test(ln)) {
      blocks.push(ln);
      continue;
    }

    // Grid table starting with +---+ or +:---+
    if (/^\+[-=:+]+\+$/.test(ln.trim()) && i + 2 < bodyLines.length && bodyLines[i + 1].trim().startsWith("|")) {
      const tblLines = [ln.trim()];
      let j = i + 1;
      while (j < bodyLines.length && /^[+|]/.test(bodyLines[j].trim())) {
        tblLines.push(bodyLines[j].trim());
        j++;
      }
      if (tblLines.length >= 3 && tblLines[tblLines.length - 1].startsWith("+")) {
        let caption = "";
        let k = j;
        while (k < bodyLines.length && !bodyLines[k].trim()) k++;
        if (k < bodyLines.length && /^:\s*(.+)$/.test(bodyLines[k].trim())) {
          caption = bodyLines[k].trim().replace(/^:\s*/, "").trim();
          j = k + 1;
        }
        const parsed = parseGridTable(tblLines);
        if (parsed && protectPlaceholders) {
          const token = `SZUDESKPLACEHOLDER${seq++}TOKEN`;
          placeholders.set(token, { kind: "gridtable", table: parsed, caption });
          blocks.push("", token, "");
          i = j - 1;
          continue;
        }
      }
    }

    // Display math block $$...$$ (single line or multi-line)
    if (ln.trim().startsWith("$$")) {
      const st = ln.trim();
      if (st.length > 4 && st.endsWith("$$")) {
        if (protectPlaceholders) {
          const token = `SZUDESKPLACEHOLDER${seq++}TOKEN`;
          placeholders.set(token, { kind: "displaymath", tex: st.slice(2, -2).trim() });
          blocks.push("", token, "");
          continue;
        }
      } else if (st === "$$") {
        let j = i + 1;
        const inner = [];
        while (j < bodyLines.length && bodyLines[j].trim() !== "$$") {
          inner.push(bodyLines[j]);
          j++;
        }
        if (j < bodyLines.length && protectPlaceholders) {
          const token = `SZUDESKPLACEHOLDER${seq++}TOKEN`;
          placeholders.set(token, { kind: "displaymath", tex: inner.join("\n").trim() });
          blocks.push("", token, "");
          i = j;
          continue;
        }
      }
    }

    blocks.push(ln);
  }

  return { text: blocks.join("\n"), footnotes, placeholders };
}

function unescapeMd(s) {
  return String(s || "").replace(/\\([\\`*_{}[\]()#+\-.!~])/g, "$1");
}

function formatCitationSuperscript(inner, refNums, useThesisSup = false) {
  const text = String(inner || "").trim();
  if (!refNums || !refNums.size || !/^(?:\[\s*\d+(?:\s*[,，、\-–—~]\s*\d+)*\s*\])+$/.test(text)) {
    return null;
  }
  const nums = (text.match(/\d+/g) || []).map((x) => parseInt(x, 10));
  if (!nums.some((n) => refNums.has(n))) {
    return null;
  }
  const wrapSup = (s) => (useThesisSup ? `#sztu-cite-sup[${s}]` : `#super[${s}]`);
  const single = text.match(/^\[\s*(\d+)\s*\]$/);
  if (single) {
    const n = parseInt(single[1], 10);
    if (refNums.has(n)) {
      return wrapSup(`#link(<sztu-ref-${n}>)[\\[${n}\\]]`);
    }
  }
  const body = text
    .replace(/\[/g, "\\[")
    .replace(/\]/g, "\\]")
    .replace(/~/g, "\\~")
    .replace(/\d+/g, (m) => {
      const n = parseInt(m, 10);
      return refNums.has(n) ? `#link(<sztu-ref-${n}>)[${n}]` : m;
    });
  return wrapSup(body);
}

function renderTextSegments(rawText, ctx) {
  // Handle inline math $...$, superscripts ^...^, citations [@key], footnotes [^id]
  let out = "";
  let i = 0;
  const s = rawText;
  while (i < s.length) {
    // Escaped char in markdown text (e.g. \[1\])
    if (s[i] === "\\" && i + 1 < s.length && /[\\`*_{}[\]()#+\-.!~$^@]/.test(s[i + 1])) {
      out += escapeTypstText(s[i + 1]);
      i += 2;
      continue;
    }
    // Inline math $...$
    if (s[i] === "$" && s[i + 1] !== "$" && !/^\s/.test(s[i + 1] || "")) {
      let j = i + 1;
      let closed = -1;
      while (j < s.length) {
        if (s[j] === "\\" && j + 1 < s.length) { j += 2; continue; }
        if (s[j] === "$" && !/\s/.test(s[j - 1] || "")) { closed = j; break; }
        j++;
      }
      if (closed > i + 1) {
        const tex = s.slice(i + 1, closed);
        const typMath = texToTypstMath(tex);
        out += `$${typMath}$`;
        i = closed + 1;
        continue;
      }
    }
    // Superscript ^...^ (e.g. ^\[1\]^ or ^[1]^)
    if (s[i] === "^") {
      let j = i + 1;
      let closed = -1;
      while (j < s.length) {
        if (s[j] === "\\" && j + 1 < s.length) { j += 2; continue; }
        if (s[j] === "^") { closed = j; break; }
        if (s[j] === "\n") break;
        j++;
      }
      if (closed > i + 1) {
        const inner = unescapeMd(s.slice(i + 1, closed));
        const cit = ctx.area !== "ref" && ctx.refNums?.size
          ? formatCitationSuperscript(inner, ctx.refNums, Boolean(ctx.thesisCiteSup))
          : null;
        out += cit ?? `#super[${escapeTypstText(inner)}]`;
        i = closed + 1;
        continue;
      }
    }
    // Footnote reference [^id]
    if (s[i] === "[" && s[i + 1] === "^") {
      const m = s.slice(i).match(/^\[\^([^\]]+)\]/);
      if (m && ctx.footnotes.has(m[1])) {
        const fnText = ctx.footnotes.get(m[1]);
        out += `#footnote[${renderTextSegments(fnText, ctx)}]`;
        i += m[0].length;
        continue;
      }
    }
    // Citation [@key] or [@a; @b]
    if (s[i] === "[" && s[i + 1] === "@") {
      const m = s.slice(i).match(/^\[(@[A-Za-z0-9_.:-]+(?:\s*;\s*@[A-Za-z0-9_.:-]+)*)\]/);
      if (m) {
        ctx.cited = true;
        const keys = m[1].split(";").map((x) => x.trim());
        out += keys.join(" ");
        i += m[0].length;
        continue;
      }
    }
    // Dynamic figure reference @fig-xxx
    if (
      isFullFigureDocType(ctx.docType) &&
      s[i] === "@" &&
      (i === 0 || !/[A-Za-z0-9_.\[@]/.test(s[i - 1]))
    ) {
      const m = s.slice(i).match(/^@(fig-[A-Za-z0-9_-]+)/i);
      if (m) {
        const targetId = normalizeFigureId(m[1]);
        const macro = ctx.docType === "practice_report" ? "prp-fig-ref" : "sztu-fig-ref";
        out += `#${macro}(<${targetId}>)`;
        i += m[0].length;
        continue;
      }
    }
    out += escapeTypstText(s[i]);
    i++;
  }
  return out;
}

function renderInlineTokens(children, ctx) {
  let out = "";
  for (let i = 0; i < (children || []).length; i++) {
    const t = children[i];
    switch (t.type) {
      case "text":
        out += renderTextSegments(t.content, ctx);
        break;
      case "softbreak":
        out += "\n";
        break;
      case "hardbreak":
        out += " \\\n";
        break;
      case "code_inline":
        out += "`" + t.content.replace(/`/g, "\\`") + "`";
        break;
      case "strong_open":
        out += "*";
        break;
      case "strong_close":
        out += "*";
        break;
      case "em_open":
        out += "_";
        break;
      case "em_close":
        out += "_";
        break;
      case "s_open":
        out += "#strike[";
        break;
      case "s_close":
        out += "]";
        break;
      case "link_open": {
        const href = t.attrGet("href") || "";
        if (isFullFigureDocType(ctx.docType) && /^#(fig-[A-Za-z0-9_-]+)$/i.test(href)) {
          let closeIdx = i + 1;
          let linkText = "";
          while (closeIdx < children.length && children[closeIdx].type !== "link_close") {
            linkText += children[closeIdx].content || "";
            closeIdx++;
          }
          if (closeIdx < children.length && (!linkText.trim() || /^(?:图|fig\.?)$/i.test(linkText.trim()))) {
            const targetId = normalizeFigureId(href.slice(1));
            const macro = ctx.docType === "practice_report" ? "prp-fig-ref" : "sztu-fig-ref";
            out += `#${macro}(<${targetId}>)`;
            i = closeIdx;
            break;
          }
        }
        if (href && !/^(?:#|https?:\/\/|mailto:)/i.test(href)) {
          ctx.extraIssues.push(["CHECK", "本地文件链接在导出的 PDF 中可能无法打开：" + href]);
        }
        if (href && /^(?:https?:\/\/|mailto:)/i.test(href)) {
          out += `#link(${typstStr(href)})[`;
        } else {
          out += "#text[";
        }
        break;
      }
      case "link_close":
        out += "]";
        break;
      case "image": {
        const src = t.attrGet("src") || "";
        const alt = t.content || (t.children || []).map((c) => c.content || "").join("");
        const key = uriKey(src);
        if (!key || !ctx.attachmentsMap.has(key)) {
          throw new Error(`未导入图片：${src}；请在「附件」中选择对应文件。`);
        }
        const att = ctx.attachmentsMap.get(key);
        const safePath = `assets/${att.assetKey}`;
        ctx.usedAssets.set(att.assetKey, att);
        if (!alt.trim()) {
          ctx.extraIssues.push(["FIG", "图片缺少说明：" + src]);
        }
        const occ = (ctx.figOccurrenceMap.get(key) || 0) + 1;
        ctx.figOccurrenceMap.set(key, occ);
        const figKey = occ === 1 ? key : `${key}#${occ}`;
        if (!att.dims && att.bytes) {
          att.dims = probeImageDimensions(att.bytes, att.ext);
        }
        const override = ctx.figureOverrideMap?.get(figKey) || null;
        const inContainer = ctx.blockquoteDepth > 0 || ctx.inList || ctx.inTableCell;
        const metrics = computeFigureMetrics({
          docType: ctx.docType,
          dims: att.dims || null,
          defaults: ctx.figureDefaults,
          override,
          charsSinceH1: ctx.charsSinceH1,
          inContainer,
          isStandalone: Boolean(ctx.standaloneImage),
        });
        const imgCall = metrics.typstWidth
          ? `image(${typstStr(safePath)}, width: ${metrics.typstWidth})`
          : `image(${typstStr(safePath)})`;
        const placementArg =
          isFullFigureDocType(ctx.docType) && metrics.typstPlacement !== "none"
            ? `, placement: ${metrics.typstPlacement}`
            : "";
        const figId = override?.id ? normalizeFigureId(override.id) : "";
        const lblSuffix = figId ? ` <${figId}>` : "";
        out += `#figure(${imgCall}, caption: [${renderTextSegments(alt.trim(), ctx)}]${placementArg})${lblSuffix}`;
        break;
      }
      case "html_inline":
        throw new Error("包含网页或排版源码标签，导出时可能无法显示，请改用普通文本或常规文档写法。");
      default:
        if (t.content) out += renderTextSegments(t.content, ctx);
    }
  }
  return out;
}

function renderGridTableTypst(tbl, caption, ctx) {
  if (!caption) {
    ctx.extraIssues.push(["TAB", "有表格缺少表题；在表格后加空行及「: 表题」。"]);
  }
  const alignsTyp = "(" + tbl.aligns.join(", ") + (tbl.aligns.length === 1 ? "," : "") + ")";
  const lines = [
    "#figure(",
    "  align(center)[#table(",
    `    columns: ${tbl.nCols},`,
    `    align: ${alignsTyp},`,
  ];
  const emitCell = (c) => {
    const content = `[${renderTextSegments(c.text, ctx)}]`;
    if (c.rowspan > 1 || c.colspan > 1) {
      const attrs = [];
      if (c.rowspan > 1) attrs.push(`rowspan: ${c.rowspan}`);
      if (c.colspan > 1) attrs.push(`colspan: ${c.colspan}`);
      return `table.cell(${attrs.join(", ")})${content}`;
    }
    return content;
  };
  if (ctx.threeLineTables) {
    if (tbl.headerRows.length) {
      const hdrItems = tbl.headerRows.flatMap((row) => row.map(emitCell)).join(", ");
      lines.push(`    table.header(repeat: true, table.hline(stroke: 1.1pt), ${hdrItems}, table.hline(stroke: 0.6pt)),`);
    } else {
      lines.push("    table.hline(stroke: 1.1pt),");
    }
    for (const row of tbl.bodyRows) {
      lines.push(`    ${row.map(emitCell).join(", ")},`);
    }
    lines.push("    table.hline(stroke: 1.1pt),");
  } else {
    if (tbl.headerRows.length) {
      for (const row of tbl.headerRows) {
        lines.push(`    table.header(${row.map(emitCell).join(", ")},),`);
      }
      lines.push("    table.hline(stroke: 0.6pt),");
    }
    for (const row of tbl.bodyRows) {
      lines.push(`    ${row.map(emitCell).join(", ")},`);
    }
  }
  lines.push("  )]");
  if (caption) {
    lines.push(`  , caption: [${renderTextSegments(caption, ctx)}]`);
  }
  lines.push("  , kind: table");
  lines.push(")");
  return lines.join("\n");
}

function parseTableTokenBlock(tokens, startIdx, ctx) {
  // Consumes table_open ... table_close and returns { endIdx, aligns, headerRows, bodyRows }
  const aligns = [];
  const headerRows = [];
  const bodyRows = [];
  let inHead = false;
  let curRow = null;
  let curCell = null;
  let i = startIdx + 1;
  while (i < tokens.length && tokens[i].type !== "table_close") {
    const t = tokens[i];
    if (t.type === "thead_open") inHead = true;
    else if (t.type === "thead_close") inHead = false;
    else if (t.type === "tr_open") curRow = [];
    else if (t.type === "tr_close") {
      if (inHead) headerRows.push(curRow);
      else bodyRows.push(curRow);
      curRow = null;
    } else if (t.type === "th_open" || t.type === "td_open") {
      if (inHead) {
        const style = t.attrGet("style") || "";
        if (style.includes("center")) aligns.push("center");
        else if (style.includes("right")) aligns.push("right");
        else if (style.includes("left")) aligns.push("left");
        else aligns.push("auto");
      }
      curCell = "";
    } else if (t.type === "th_close" || t.type === "td_close") {
      curRow.push(curCell);
      curCell = null;
    } else if (t.type === "inline" && curCell !== null) {
      const prevInCell = ctx.inTableCell;
      ctx.inTableCell = true;
      try {
        curCell += renderInlineTokens(t.children, ctx);
      } finally {
        ctx.inTableCell = prevInCell;
      }
    }
    i++;
  }
  return { endIdx: i, aligns, headerRows, bodyRows };
}

function renderPipeTableTypst(tbl, caption, ctx) {
  if (!caption) {
    ctx.extraIssues.push(["TAB", "有表格缺少表题；在表格后加空行及「: 表题」。"]);
  }
  const nCols = tbl.aligns.length || (tbl.headerRows[0]?.length || 1);
  const alignsTyp = "(" + (tbl.aligns.length ? tbl.aligns : Array(nCols).fill("auto")).join(", ") + (nCols === 1 ? "," : "") + ")";
  const lines = [
    "#figure(",
    "  align(center)[#table(",
    `    columns: ${nCols},`,
    `    align: ${alignsTyp},`,
  ];
  if (ctx.threeLineTables) {
    if (tbl.headerRows.length) {
      const hdrItems = tbl.headerRows.flatMap((row) => row.map((c) => `[${c}]`)).join(", ");
      lines.push(`    table.header(repeat: true, table.hline(stroke: 1.1pt), ${hdrItems}, table.hline(stroke: 0.6pt)),`);
    } else {
      lines.push("    table.hline(stroke: 1.1pt),");
    }
    for (const row of tbl.bodyRows) {
      lines.push(`    ${row.map((c) => `[${c}]`).join(", ")},`);
    }
    lines.push("    table.hline(stroke: 1.1pt),");
  } else {
    for (const row of tbl.headerRows) {
      lines.push(`    table.header(${row.map((c) => `[${c}]`).join(", ")},),`);
    }
    if (tbl.headerRows.length) lines.push("    table.hline(stroke: 0.6pt),");
    for (const row of tbl.bodyRows) {
      lines.push(`    ${row.map((c) => `[${c}]`).join(", ")},`);
    }
  }
  lines.push("  )]");
  if (caption) {
    lines.push(`  , caption: [${renderTextSegments(caption, ctx)}]`);
  }
  lines.push("  , kind: table");
  lines.push(")");
  return lines.join("\n");
}

function isStandaloneImageInline(inlineToken) {
  const ch = inlineToken?.children || [];
  return ch.length === 1 && ch[0].type === "image";
}

function tryRenderStandaloneImageGroup(tokens, paraOpenIdx, ctx) {
  if (!isFullFigureDocType(ctx.docType) || !ctx.figureGroupByFirstKey?.size) return null;
  const firstInline = tokens[paraOpenIdx + 1];
  if (!isStandaloneImageInline(firstInline)) return null;
  const firstSrc = firstInline.children[0].attrGet("src") || "";
  const firstBase = uriKey(firstSrc);
  if (!firstBase) return null;
  const firstOcc = (ctx.figOccurrenceMap.get(firstBase) || 0) + 1;
  const firstFigKey = firstOcc === 1 ? firstBase : `${firstBase}#${firstOcc}`;

  const candidates = ctx.figureGroupByFirstKey.get(firstFigKey);
  if (!candidates || !candidates.length) return null;

  for (const groupEntry of candidates) {
    const targetKeys = groupEntry.group.map((g) => splitFigureKey(g).figKey);
    const n = targetKeys.length;
    if (paraOpenIdx + n * 3 - 1 >= tokens.length) continue;

    const tempOcc = new Map(ctx.figOccurrenceMap);
    const matched = [];
    let ok = true;
    for (let k = 0; k < n; k++) {
      const pOpen = tokens[paraOpenIdx + k * 3];
      const inl = tokens[paraOpenIdx + k * 3 + 1];
      const pClose = tokens[paraOpenIdx + k * 3 + 2];
      if (
        pOpen?.type !== "paragraph_open" ||
        pClose?.type !== "paragraph_close" ||
        !isStandaloneImageInline(inl)
      ) {
        ok = false;
        break;
      }
      const imgTok = inl.children[0];
      const src = imgTok.attrGet("src") || "";
      const alt = imgTok.content || (imgTok.children || []).map((c) => c.content || "").join("");
      const base = uriKey(src);
      if (!base) {
        ok = false;
        break;
      }
      const occ = (tempOcc.get(base) || 0) + 1;
      tempOcc.set(base, occ);
      const fk = occ === 1 ? base : `${base}#${occ}`;
      if (fk !== targetKeys[k]) {
        ok = false;
        break;
      }
      matched.push({ src, alt: alt.trim(), baseKey: base, figKey: fk });
    }
    if (!ok) continue;

    // Commit occurrence counts and resolve assets
    ctx.figOccurrenceMap = tempOcc;
    const resolvedItems = matched.map((m) => {
      if (!ctx.attachmentsMap.has(m.baseKey)) {
        throw new Error(`未导入图片：${m.src}；请在「附件」中选择对应文件。`);
      }
      const att = ctx.attachmentsMap.get(m.baseKey);
      ctx.usedAssets.set(att.assetKey, att);
      if (!att.dims && att.bytes) {
        att.dims = probeImageDimensions(att.bytes, att.ext);
      }
      return {
        ...m,
        att,
        safePath: `assets/${att.assetKey}`,
        dims: att.dims || null,
      };
    });

    const gMetrics = computeGroupLayoutMetrics({
      docType: ctx.docType,
      items: resolvedItems,
      groupEntry,
      defaults: ctx.figureDefaults,
      charsSinceH1: ctx.charsSinceH1,
      inContainer: ctx.blockquoteDepth > 0,
    });

    const subCapFn = ctx.docType === "practice_report" ? "prp-subfig-cap" : "sztu-subfig-cap";
    const subIds = Array.isArray(groupEntry.subIds)
      ? groupEntry.subIds.map((s) => (s ? normalizeFigureId(s) : ""))
      : [];

    if (gMetrics.mode === "subfigure") {
      const hasAnySubId = subIds.some(Boolean);
      const parentId = groupEntry.id
        ? normalizeFigureId(groupEntry.id)
        : hasAnySubId
          ? `sztu-subfig-grp-${++ctx.groupSeq}`
          : "";
      const rowTypsts = [];
      let itemIdx = 0;
      for (const rowMetrics of gMetrics.rows) {
        const colWidths = rowMetrics.map((rm) => rm.typstWidth).join(", ");
        const cells = rowMetrics.map((rm) => {
          const it = resolvedItems[itemIdx];
          const letter = String.fromCharCode(97 + itemIdx);
          const sid = subIds[itemIdx];
          itemIdx++;
          const subMeta = sid
            ? `#box[#metadata((kind: "subfig", parent: <${parentId}>, letter: "${letter}")) <${sid}>];`
            : "";
          const capPart = it.alt ? `(${letter}) ${renderTextSegments(it.alt, ctx)}` : `(${letter})`;
          return `    stack(dir: ttb, spacing: 4pt, image(${typstStr(it.safePath)}, width: ${rm.typstWidth}), ${subCapFn}[${subMeta}${capPart}])`;
        });
        rowTypsts.push(
          `  grid(\n    columns: (${colWidths}),\n    column-gutter: ${gMetrics.gutterMm}mm,\n    align: top + center,\n${cells.join(",\n")},\n  )`
        );
      }
      const gridBody = rowTypsts.length > 1 ? rowTypsts.join(",\n  v(6pt),\n") : rowTypsts[0];
      const capText = groupEntry.caption?.trim()
        || resolvedItems.map((it) => it.alt).filter(Boolean).join("与")
        || "组合图";
      if (!groupEntry.caption?.trim()) {
        ctx.extraIssues.push(["FIG", `子图组合缺少总图题，已暂用默认说明：「${capText}」`]);
      }
      const placementArg = gMetrics.typstPlacement !== "none" ? `, placement: ${gMetrics.typstPlacement}` : "";
      const parentLbl = parentId ? ` <${parentId}>` : "";
      const bodyExpr = rowTypsts.length > 1 ? `stack(dir: ttb,\n${gridBody}\n)` : gridBody.trim();
      const typst = `#figure(\n  align(center)[#${bodyExpr}],\n  caption: [${renderTextSegments(capText, ctx)}],\n  kind: image${placementArg}\n)${parentLbl}`;
      return { typst, endIdx: paraOpenIdx + n * 3 - 1 };
    }

    // side-by-side mode: independent figure numbers side by side
    const rowTypsts = [];
    let itemIdx = 0;
    for (const rowMetrics of gMetrics.rows) {
      const colWidths = rowMetrics.map((rm) => rm.typstWidth).join(", ");
      const cells = rowMetrics.map((rm) => {
        const it = resolvedItems[itemIdx];
        const singleOv = ctx.figureOverrideMap?.get(it.figKey);
        const sid = subIds[itemIdx] || (singleOv?.id ? normalizeFigureId(singleOv.id) : "");
        itemIdx++;
        if (!it.alt) {
          ctx.extraIssues.push(["FIG", "图片缺少说明：" + it.src]);
        }
        const lbl = sid ? ` <${sid}>` : "";
        return `    [#figure(image(${typstStr(it.safePath)}, width: ${rm.typstWidth}), caption: [${renderTextSegments(it.alt, ctx)}], kind: image, placement: none)${lbl}]`;
      });
      rowTypsts.push(
        `  #grid(\n    columns: (${colWidths}),\n    column-gutter: ${gMetrics.gutterMm}mm,\n    align: top + center,\n${cells.join(",\n")},\n  )`
      );
    }
    const inner = rowTypsts.join("\n  #v(6pt)\n");
    const blockExpr = `block(width: 100%, breakable: false, above: 11pt, below: 11pt)[\n  #show figure: set block(above: 0pt, below: 0pt)\n  #align(center)[\n${inner}\n  ]\n]`;
    const typst = gMetrics.typstPlacement !== "none"
      ? `#place(${gMetrics.typstPlacement}, float: true, ${blockExpr})`
      : `#${blockExpr}`;
    return { typst, endIdx: paraOpenIdx + n * 3 - 1 };
  }

  return null;
}

function stripLeadingLabel(inlineContent, regex) {
  const m = inlineContent.match(regex);
  if (!m) return null;
  return inlineContent.slice(m[0].length);
}

function renderCommonBlockToken(tokens, idx, ctx, pushFn, listStack, placeholders) {
  const t = tokens[idx];
  if (t.type === "html_block") {
    throw new Error("包含网页或排版源码标签，导出时可能无法显示，请改用普通文本或常规文档写法。");
  }
  if (t.type === "blockquote_open") {
    ctx.blockquoteDepth = (ctx.blockquoteDepth || 0) + 1;
    pushFn("#quote(block: true)[");
    return idx;
  }
  if (t.type === "blockquote_close") {
    ctx.blockquoteDepth = Math.max(0, (ctx.blockquoteDepth || 0) - 1);
    pushFn("]");
    return idx;
  }
  if (t.type === "bullet_list_open") {
    listStack.push({ kind: "ul", indent: "  ".repeat(listStack.length) });
    return idx;
  }
  if (t.type === "ordered_list_open") {
    listStack.push({ kind: "ol", indent: "  ".repeat(listStack.length) });
    return idx;
  }
  if (t.type === "bullet_list_close" || t.type === "ordered_list_close") {
    listStack.pop();
    if (!listStack.length) pushFn("");
    return idx;
  }
  if (t.type === "list_item_open" || t.type === "list_item_close") {
    return idx;
  }
  if (t.type === "hr") {
    pushFn("#horizontalrule");
    return idx;
  }
  if (t.type === "fence" || t.type === "code_block") {
    const lang = (t.info || "").trim().split(/\s+/)[0] || "";
    const code = t.content.replace(/\n$/, "");
    const runs = code.match(/`+/g) || [];
    const maxRun = runs.reduce((m, r) => Math.max(m, r.length), 2);
    const fence = "`".repeat(maxRun + 1);
    pushFn(`${fence}${lang}\n${code}\n${fence}`);
    return idx;
  }
  if (t.type === "table_open") {
    const tbl = parseTableTokenBlock(tokens, idx, ctx);
    let endIdx = tbl.endIdx;
    let caption = "";
    if (
      endIdx + 3 < tokens.length &&
      tokens[endIdx + 1].type === "paragraph_open" &&
      tokens[endIdx + 2].type === "inline" &&
      /^:\s*(.+)$/.test(tokens[endIdx + 2].content.trim())
    ) {
      caption = tokens[endIdx + 2].content.trim().replace(/^:\s*/, "").trim();
      endIdx += 3;
    }
    pushFn(renderPipeTableTypst(tbl, caption, ctx));
    return endIdx;
  }
  return null;
}

function createDocContext(
  attachments,
  footnotes,
  refNums = new Set(),
  { threeLineTables = false, thesisCiteSup = false, docType = "form", figureConfig = null } = {}
) {
  const attachmentsMap = new Map();
  attachments.forEach((a, idx) => {
    if (a.mime || a.ext === "svg") {
      attachmentsMap.set(a.name.toLowerCase(), { ...a, assetKey: `file-${idx}.${a.ext}` });
    }
  });
  const figureOverrideMap = new Map();
  const figureGroupByFirstKey = new Map();
  if (figureConfig?.entries) {
    for (const entry of figureConfig.entries) {
      if (Array.isArray(entry?.group) && entry.group.length >= 2) {
        const firstKey = splitFigureKey(entry.group[0]).figKey;
        if (firstKey) {
          if (!figureGroupByFirstKey.has(firstKey)) figureGroupByFirstKey.set(firstKey, []);
          figureGroupByFirstKey.get(firstKey).push(entry);
        }
        continue;
      }
      if (!entry?.src) continue;
      const { figKey } = splitFigureKey(entry.src);
      if (figKey) figureOverrideMap.set(figKey, entry);
    }
  }
  return {
    footnotes,
    attachmentsMap,
    usedAssets: new Map(),
    extraIssues: [],
    cited: false,
    refNums,
    area: null,
    threeLineTables,
    thesisCiteSup,
    docType,
    figureDefaults: figureConfig?.defaults || DEFAULT_FIGURE_CONFIG,
    figureOverrideMap,
    figureGroupByFirstKey,
    figOccurrenceMap: new Map(),
    groupSeq: 0,
    charsSinceH1: 9999,
    blockquoteDepth: 0,
    inTableCell: false,
    inList: false,
    standaloneImage: false,
  };
}

export function buildTaskbookTypstDocument({ source, reading, hasXingkai = false, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const tbMeta = extractTaskbookInfo(meta);
  const { text: preText, footnotes, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const md = new MarkdownIt("commonmark", { html: true }).enable("table").enable("strikethrough");
  const tokens = md.parse(preText, {});
  const ctx = createDocContext(attachments, footnotes);

  const sections = { content: [], schedule: [], references: [], opinion: [] };
  let area = "content";
  const listStack = [];
  const pushToSection = (chunk) => {
    if (!chunk || area === "topic") return;
    sections[area].push(chunk);
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open") {
      const lvl = parseInt(t.tag.slice(1), 10);
      const inlineTok = tokens[i + 1];
      const htext = (inlineTok?.content || "").trim();
      i += 2;
      if (lvl === 1) {
        const sec = taskbookSectionName(htext);
        if (["content", "schedule", "references", "opinion"].includes(sec)) {
          area = sec;
          ctx.area = sec;
          continue;
        }
        if (sec === "topic") {
          area = "topic";
          ctx.area = "topic";
          continue;
        }
      }
      if (area === "topic") continue;
      pushToSection(`*${renderInlineTokens(inlineTok.children, ctx)}*`);
      continue;
    }

    const handled = renderCommonBlockToken(tokens, i, ctx, pushToSection, listStack, placeholders);
    if (handled !== null) {
      i = handled;
      continue;
    }

    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      if (area === "topic") continue;
      const rawContent = inlineTok?.content || "";
      const trimmed = rawContent.trim();

      if (placeholders.has(trimmed)) {
        const ph = placeholders.get(trimmed);
        if (ph.kind === "gridtable") {
          pushToSection(renderGridTableTypst(ph.table, ph.caption, ctx));
        } else if (ph.kind === "displaymath") {
          pushToSection(`$ ${texToTypstMath(ph.tex)} $`);
        }
        continue;
      }

      if (listStack.length) {
        const cur = listStack[listStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        pushToSection(`${cur.indent}${marker}${renderInlineTokens(inlineTok.children, ctx)}`);
        continue;
      }

      pushToSection(renderInlineTokens(inlineTok.children, ctx));
    }
  }

  if (ctx.cited) {
    throw new Error("任务书模式不支持自动文献引用标记，请直接填写参考文献条目。");
  }

  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let sztu-has-xingkai = ${!reading && hasXingkai ? "true" : "false"}`,
    `#let tb-info = ${tbMeta.infoTyp}`,
    "",
  ].join("\n");

  const joinSec = (arr) => arr.join("\n\n").trim();
  const cTyp = joinSec(sections.content);
  const sTyp = joinSec(sections.schedule);
  const rTyp = joinSec(sections.references);
  const oTyp = joinSec(sections.opinion);

  const tableCall = [
    "#sztu-taskbook-cover()",
    "#sztu-taskbook-notice()",
    "#sztu-taskbook-table(",
    `  has-content: ${cTyp ? "true" : "false"},`,
    `  has-schedule: ${sTyp ? "true" : "false"},`,
    `  has-references: ${rTyp ? "true" : "false"},`,
    `  has-opinion: ${oTyp ? "true" : "false"},`,
    `  content: [\n${cTyp}\n  ],`,
    `  schedule: [\n${sTyp}\n  ],`,
    `  references: [\n${rTyp}\n  ],`,
    `  opinion: [\n${oTyp}\n  ],`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, tableCall].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    tbMeta,
  };
}

export function buildProposalTypstDocument({ source, reading, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const prMeta = extractProposalInfo(meta);
  const { text: preText, footnotes, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const md = new MarkdownIt("commonmark", { html: true }).enable("table").enable("strikethrough");
  const tokens = md.parse(preText, {});

  const refNums = new Set();
  let scanArea = "significance";
  for (let idx = 0; idx < tokens.length; idx++) {
    const tok = tokens[idx];
    if (tok.type === "heading_open") {
      const lvl = parseInt(tok.tag.slice(1), 10);
      if (lvl === 1) {
        const sec = proposalSectionName((tokens[idx + 1]?.content || "").trim());
        if (sec !== "other") scanArea = sec;
      }
      idx += 2;
      continue;
    }
    if (scanArea === "references" && tok.type === "paragraph_open") {
      const raw = unescapeMd((tokens[idx + 1]?.content || "").trim());
      const mRef = raw.match(/^\[(\d+)\]/);
      if (mRef) refNums.add(parseInt(mRef[1], 10));
      idx += 2;
    }
  }

  const figureConfig = parseFigureFrontmatter(source);
  const ctx = createDocContext(attachments, footnotes, refNums, {
    docType: "practice_report",
    figureConfig,
  });
  const emittedRefLabels = new Set();

  const sections = {
    significance: [],
    content: [],
    methods: [],
    references: [],
    supervisor_opinion: [],
    college_opinion: [],
  };
  let area = "significance";
  ctx.area = "significance";
  const listStack = [];
  const pushToSection = (chunk) => {
    if (!chunk) return;
    sections[area].push(chunk);
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open") {
      const lvl = parseInt(t.tag.slice(1), 10);
      const inlineTok = tokens[i + 1];
      const htext = (inlineTok?.content || "").trim();
      i += 2;
      if (lvl === 1) {
        const sec = proposalSectionName(htext);
        if (Object.prototype.hasOwnProperty.call(sections, sec)) {
          area = sec;
          ctx.area = sec === "references" ? "ref" : sec;
          continue;
        }
      }
      const outLvl = Math.max(2, lvl);
      pushToSection(`${"=".repeat(outLvl)} ${renderInlineTokens(inlineTok.children, ctx)}`);
      continue;
    }

    const handled = renderCommonBlockToken(tokens, i, ctx, pushToSection, listStack, placeholders);
    if (handled !== null) {
      i = handled;
      continue;
    }

    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      const rawContent = inlineTok?.content || "";
      const trimmed = rawContent.trim();

      if (placeholders.has(trimmed)) {
        const ph = placeholders.get(trimmed);
        if (ph.kind === "gridtable") {
          pushToSection(renderGridTableTypst(ph.table, ph.caption, ctx));
        } else if (ph.kind === "displaymath") {
          pushToSection(`$ ${texToTypstMath(ph.tex)} $`);
        }
        continue;
      }

      if (listStack.length) {
        const cur = listStack[listStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        pushToSection(`${cur.indent}${marker}${renderInlineTokens(inlineTok.children, ctx)}`);
        continue;
      }

      if (area === "references" && refNums.size) {
        const mRef = unescapeMd(trimmed).match(/^\[(\d+)\]/);
        if (mRef) {
          const n = parseInt(mRef[1], 10);
          if (!emittedRefLabels.has(n)) {
            emittedRefLabels.add(n);
            pushToSection(`#box[]<sztu-ref-${n}>${renderInlineTokens(inlineTok.children, ctx)}`);
            continue;
          }
        }
      }

      pushToSection(renderInlineTokens(inlineTok.children, ctx));
    }
  }

  if (ctx.cited) {
    throw new Error("开题报告模式不支持自动文献引用标记，请直接填写参考文献条目。");
  }

  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let pr-info = ${prMeta.infoTyp}`,
    "",
  ].join("\n");

  const joinSec = (arr) => arr.join("\n\n").trim();
  const sigTyp = joinSec(sections.significance);
  const cntTyp = joinSec(sections.content);
  const mthTyp = joinSec(sections.methods);
  const refTyp = joinSec(sections.references);
  const supOpTyp = joinSec(sections.supervisor_opinion);
  const colOpTyp = joinSec(sections.college_opinion);

  const proposalCall = [
    "#sztu-proposal(",
    `  has-significance: ${sigTyp ? "true" : "false"},`,
    `  has-content: ${cntTyp ? "true" : "false"},`,
    `  has-methods: ${mthTyp ? "true" : "false"},`,
    `  has-references: ${refTyp ? "true" : "false"},`,
    `  has-supervisor-opinion: ${supOpTyp ? "true" : "false"},`,
    `  has-college-opinion: ${colOpTyp ? "true" : "false"},`,
    `  significance: [\n${sigTyp}\n  ],`,
    `  content: [\n${cntTyp}\n  ],`,
    `  methods: [\n${mthTyp}\n  ],`,
    `  references: [\n${refTyp}\n  ],`,
    `  supervisor-opinion: [\n${supOpTyp}\n  ],`,
    `  college-opinion: [\n${colOpTyp}\n  ],`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, proposalCall].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    prMeta,
  };
}

function parseFormSections({ body, attachments, sectionKeys, defaultArea, classifySection, subheadingMode = "bold", midtermOutlineMode = false }) {
  const { text: preText, footnotes, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const md = new MarkdownIt("commonmark", { html: true }).enable("table").enable("strikethrough");
  const tokens = md.parse(preText, {});
  const ctx = createDocContext(attachments, footnotes);

  const sections = {};
  for (const k of sectionKeys) sections[k] = [];
  let area = defaultArea;
  ctx.area = defaultArea;
  const listStack = [];
  const pushToSection = (chunk) => {
    if (!chunk) return;
    if (sections[area]) sections[area].push(chunk);
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open") {
      const lvl = parseInt(t.tag.slice(1), 10);
      const inlineTok = tokens[i + 1];
      const htext = (inlineTok?.content || "").trim();
      i += 2;
      if (lvl === 1 && classifySection) {
        const sec = classifySection(htext);
        if (Object.prototype.hasOwnProperty.call(sections, sec)) {
          area = sec;
          ctx.area = sec;
          continue;
        }
      }
      if (midtermOutlineMode && area === "outline" && /^主要研究内容/.test(htext)) {
        pushToSection(`#mt-research-heading[${renderInlineTokens(inlineTok.children, ctx)}]`);
        continue;
      }
      if (subheadingMode === "heading") {
        const outLvl = Math.max(2, lvl);
        pushToSection(`${"=".repeat(outLvl)} ${renderInlineTokens(inlineTok.children, ctx)}`);
      } else {
        pushToSection(`*${renderInlineTokens(inlineTok.children, ctx)}*`);
      }
      continue;
    }

    const handled = renderCommonBlockToken(tokens, i, ctx, pushToSection, listStack, placeholders);
    if (handled !== null) {
      i = handled;
      continue;
    }

    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      const rawContent = inlineTok?.content || "";
      const trimmed = rawContent.trim();

      if (placeholders.has(trimmed)) {
        const ph = placeholders.get(trimmed);
        if (ph.kind === "gridtable") {
          pushToSection(renderGridTableTypst(ph.table, ph.caption, ctx));
        } else if (ph.kind === "displaymath") {
          pushToSection(`$ ${texToTypstMath(ph.tex)} $`);
        }
        continue;
      }

      if (listStack.length) {
        const cur = listStack[listStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        pushToSection(`${cur.indent}${marker}${renderInlineTokens(inlineTok.children, ctx)}`);
        continue;
      }

      if (midtermOutlineMode && area === "outline") {
        const mResearch = unescapeMd(trimmed).match(/^(主要研究内容[：:]?)\s*(.*)$/);
        if (mResearch) {
          pushToSection(`#mt-research-heading[${escapeTypstText(mResearch[1])}]`);
          if (mResearch[2]) {
            const restInline = md.parseInline(mResearch[2], {});
            const restChildren = restInline?.[0]?.children || [];
            pushToSection(renderInlineTokens(restChildren, ctx));
          }
          continue;
        }
      }

      pushToSection(renderInlineTokens(inlineTok.children, ctx));
    }
  }

  return { ctx, sections };
}

export function buildGuidanceTypstDocument({ source, reading, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const gdMeta = extractGuidanceInfo(meta);
  const { text: preText, footnotes, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const md = new MarkdownIt("commonmark", { html: true }).enable("table").enable("strikethrough");
  const tokens = md.parse(preText, {});
  const ctx = createDocContext(attachments, footnotes);

  const records = [];
  let curRec = null;
  const listStack = [];
  const flushRec = () => {
    if (curRec) {
      records.push(curRec);
      curRec = null;
    }
  };
  const pushToRec = (chunk) => {
    if (!chunk || !curRec) return;
    curRec.chunks.push(chunk);
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "html_block") {
      throw new Error("包含网页或排版源码标签，导出时可能无法显示，请改用普通文本或常规文档写法。");
    }
    if (t.type === "heading_open") {
      const lvl = parseInt(t.tag.slice(1), 10);
      const inlineTok = tokens[i + 1];
      const htext = (inlineTok?.content || "").trim();
      i += 2;
      if (lvl === 1) {
        const sec = guidanceSectionName(htext);
        if (sec === "records") {
          flushRec();
          continue;
        }
      }
      if (lvl === 2 || lvl === 3) {
        flushRec();
        curRec = { time: htext, chunks: [], sign: "" };
        continue;
      }
      if (curRec) {
        pushToRec(`*${renderInlineTokens(inlineTok.children, ctx)}*`);
      }
      continue;
    }

    if (t.type === "table_open") {
      flushRec();
      const tbl = parseTableTokenBlock(tokens, i, ctx);
      i = tbl.endIdx;
      const hdrs = (tbl.headerRows[0] || []).map((h) => String(h || "").replace(/\s+/g, ""));
      let timeCol = hdrs.findIndex((h) => h.includes("时间") || h.includes("日期"));
      let contentCol = hdrs.findIndex((h) => h.includes("讨论") || h.includes("内容") || h.includes("问题"));
      let signCol = hdrs.findIndex((h) => h.includes("签名"));
      if (timeCol < 0) timeCol = 0;
      if (contentCol < 0) contentCol = hdrs.length > 1 ? 1 : 0;
      if (signCol < 0) signCol = hdrs.length > 2 ? 2 : -1;

      for (const row of tbl.bodyRows) {
        const timeTyp = (row[timeCol] || "").trim();
        const contentTyp = (row[contentCol] || "").trim();
        const signTyp = signCol >= 0 ? (row[signCol] || "").trim() : "";
        if (timeTyp || contentTyp || signTyp) {
          records.push({ timeTyp, contentTyp, signTyp });
        }
      }
      continue;
    }

    if (curRec) {
      const handled = renderCommonBlockToken(tokens, i, ctx, pushToRec, listStack, placeholders);
      if (handled !== null) {
        i = handled;
        continue;
      }
    }

    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      if (!curRec) continue;
      const rawContent = inlineTok?.content || "";
      const trimmed = rawContent.trim();

      if (placeholders.has(trimmed)) {
        const ph = placeholders.get(trimmed);
        if (ph.kind === "displaymath") {
          pushToRec(`$ ${texToTypstMath(ph.tex)} $`);
        }
        continue;
      }

      if (listStack.length) {
        const cur = listStack[listStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        pushToRec(`${cur.indent}${marker}${renderInlineTokens(inlineTok.children, ctx)}`);
        continue;
      }

      const sigMatch = unescapeMd(trimmed).match(/^(?:指导教师)?签名\s*[：:]\s*(.*)$/);
      if (sigMatch) {
        curRec.sign = sigMatch[1].trim();
        continue;
      }

      pushToRec(renderInlineTokens(inlineTok.children, ctx));
    }
  }
  flushRec();

  if (ctx.cited) {
    throw new Error("指导过程记录表模式不支持自动文献引用标记，请直接填写文字内容。");
  }

  const recordEntries = records.map((r) => {
    if ("contentTyp" in r) {
      return `  (time: [${r.timeTyp}], content: [${r.contentTyp}], sign: [${r.signTyp}])`;
    }
    const contentBody = r.chunks.join("\n\n").trim();
    return `  (time: ${typstStr(r.time)}, content: [\n${contentBody}\n  ], sign: ${typstStr(r.sign)})`;
  });
  const recordsTyp = recordEntries.length
    ? `(\n${recordEntries.join(",\n")},\n)`
    : "()";

  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let gd-info = ${gdMeta.infoTyp}`,
    "",
  ].join("\n");

  const call = `#sztu-guidance(records: ${recordsTyp})\n`;

  return {
    mainTyp: [preamble, layoutTyp, call].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    gdMeta,
  };
}

export function buildMidtermTypstDocument({ source, reading, hasFzxbs = false, hasZhongsong = false, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const mtMeta = extractMidtermInfo(meta);
  const { ctx, sections } = parseFormSections({
    body,
    attachments,
    sectionKeys: ["outline", "progress_detail", "supervisor_opinion", "group_opinion"],
    defaultArea: "outline",
    classifySection: midtermSectionName,
    subheadingMode: "heading",
    midtermOutlineMode: true,
  });

  if (ctx.cited) {
    throw new Error("中期检查表模式不支持自动文献引用标记，请直接填写文字内容。");
  }

  const joinSec = (arr) => arr.join("\n\n").trim();
  const outTyp = joinSec(sections.outline);
  const progTyp = joinSec(sections.progress_detail);
  const supOpTyp = joinSec(sections.supervisor_opinion);
  const grpOpTyp = joinSec(sections.group_opinion);

  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let sztu-has-fzxbs = ${!reading && hasFzxbs ? "true" : "false"}`,
    `#let sztu-has-zhongsong = ${!reading && hasZhongsong ? "true" : "false"}`,
    `#let mt-info = ${mtMeta.infoTyp}`,
    "",
  ].join("\n");

  const call = [
    "#sztu-midterm(",
    `  has-outline: ${outTyp ? "true" : "false"},`,
    `  has-progress-detail: ${progTyp ? "true" : "false"},`,
    `  has-supervisor-opinion: ${supOpTyp ? "true" : "false"},`,
    `  has-group-opinion: ${grpOpTyp ? "true" : "false"},`,
    `  outline: [\n${outTyp}\n  ],`,
    `  progress-detail: [\n${progTyp}\n  ],`,
    `  supervisor-opinion: [\n${supOpTyp}\n  ],`,
    `  group-opinion: [\n${grpOpTyp}\n  ],`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, call].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    mtMeta,
  };
}

export function buildAdvisorReviewTypstDocument({ source, reading, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const arMeta = extractAdvisorReviewInfo(meta);
  const { ctx, sections } = parseFormSections({
    body,
    attachments,
    sectionKeys: ["comment", "division"],
    defaultArea: "comment",
    classifySection: advisorReviewSectionName,
    subheadingMode: "heading",
  });

  if (ctx.cited) {
    throw new Error("指导教师评审表模式不支持自动文献引用标记，请直接填写文字内容。");
  }

  const cmtTyp = sections.comment.join("\n\n").trim();
  const divTyp = sections.division.join("\n\n").trim();
  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let ar-info = ${arMeta.infoTyp}`,
    "",
  ].join("\n");

  const call = [
    "#sztu-advisor-review(",
    `  has-comment: ${cmtTyp ? "true" : "false"},`,
    `  has-division: ${divTyp ? "true" : "false"},`,
    `  comment: [\n${cmtTyp}\n  ],`,
    `  division: [\n${divTyp}\n  ],`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, call].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    arMeta,
  };
}

export function buildReviewTypstDocument({ source, reading, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const rvMeta = extractReviewInfo(meta);
  const { ctx, sections } = parseFormSections({
    body,
    attachments,
    sectionKeys: ["comment"],
    defaultArea: "comment",
    classifySection: reviewSectionName,
    subheadingMode: "heading",
  });

  if (ctx.cited) {
    throw new Error("评阅人评审表模式不支持自动文献引用标记，请直接填写文字内容。");
  }

  const cmtTyp = sections.comment.join("\n\n").trim();
  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let rv-info = ${rvMeta.infoTyp}`,
    "",
  ].join("\n");

  const call = [
    "#sztu-review(",
    `  has-comment: ${cmtTyp ? "true" : "false"},`,
    `  comment: [\n${cmtTyp}\n  ],`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, call].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    rvMeta,
  };
}

export function inlineChildrenPlainText(children) {
  let out = "";
  for (const t of children || []) {
    if (t.type === "text" || t.type === "code_inline") out += t.content || "";
    else if (t.type === "softbreak" || t.type === "hardbreak") out += "\n";
  }
  return out;
}

export function isDefenseQuestionText(txt) {
  const s = String(txt || "").trim().replace(/^[*_~\s]+/, "");
  return /^(?:问题?\s*\d*\s*[：:]|Q\s*\d*\s*[：:])/i.test(s);
}

export function isDefenseAnswerText(txt) {
  const s = String(txt || "").trim().replace(/^[*_~\s]+/, "");
  return /^(?:回?答\s*[：:]|A\s*\d*\s*[：:])/i.test(s);
}

export function splitInlineAtAnswerBreak(children) {
  const arr = children || [];
  if (!arr.length) return [];
  const segs = [];
  let segStart = 0;
  let depth = 0;
  for (let i = 0; i < arr.length; i++) {
    const t = arr[i];
    if (t.type === "strong_open" || t.type === "em_open" || t.type === "s_open" || t.type === "link_open") {
      depth++;
    } else if (t.type === "strong_close" || t.type === "em_close" || t.type === "s_close" || t.type === "link_close") {
      depth = Math.max(0, depth - 1);
    } else if (depth === 0 && (t.type === "softbreak" || t.type === "hardbreak")) {
      let nextText = "";
      for (let k = i + 1; k < arr.length; k++) {
        const nt = arr[k];
        if (nt.type === "softbreak" || nt.type === "hardbreak") break;
        if (nt.type === "text" || nt.type === "code_inline") nextText += nt.content || "";
      }
      if (isDefenseAnswerText(nextText)) {
        if (i > segStart) segs.push(arr.slice(segStart, i));
        segStart = i + 1;
      }
    }
  }
  if (segStart < arr.length) segs.push(arr.slice(segStart));
  return segs;
}

function parseDefenseSections({ body, attachments }) {
  const { text: preText, footnotes, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const md = new MarkdownIt("commonmark", { html: true }).enable("table").enable("strikethrough");
  const tokens = md.parse(preText, {});
  const ctx = createDocContext(attachments, footnotes);

  const qaBlocks = [];
  const membersChunks = [];
  let area = "qa";
  ctx.area = "qa";

  let inTopOl = false;
  let topOlStart = 1;
  let topOlItemCount = 0;
  let inTopOlItem = false;
  let topOlItemHasContent = false;
  const nestedListStack = [];
  let nestedListLines = [];

  const appendToActiveQaItem = (chunk, startNum = null) => {
    if (!chunk) return;
    const last = qaBlocks[qaBlocks.length - 1];
    if (!topOlItemHasContent || !last || last.kind !== "qa_item") {
      qaBlocks.push({ kind: "qa_item", start: startNum, chunks: [chunk] });
      topOlItemHasContent = true;
    } else {
      last.chunks.push(chunk);
    }
  };

  const pushQaBlock = (chunk) => {
    if (!chunk) return;
    if (nestedListStack.length) {
      nestedListLines.push(chunk);
      return;
    }
    if (inTopOlItem) {
      appendToActiveQaItem(chunk, topOlItemCount === 1 ? topOlStart : null);
      return;
    }
    qaBlocks.push({ kind: "raw", text: chunk });
  };

  const pushMembers = (chunk) => {
    if (!chunk) return;
    membersChunks.push(chunk);
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open") {
      const lvl = parseInt(t.tag.slice(1), 10);
      const inlineTok = tokens[i + 1];
      const htext = (inlineTok?.content || "").trim();
      i += 2;
      if (lvl === 1) {
        const sec = defenseSectionName(htext);
        if (sec === "qa" || sec === "members") {
          area = sec;
          ctx.area = sec;
          continue;
        }
      }
      const outLvl = Math.max(2, lvl);
      const renderedHeading = `${"=".repeat(outLvl)} ${renderInlineTokens(inlineTok.children, ctx)}`;
      if (area === "members") pushMembers(renderedHeading);
      else pushQaBlock(renderedHeading);
      continue;
    }

    if (area === "members") {
      const handled = renderCommonBlockToken(tokens, i, ctx, pushMembers, nestedListStack, placeholders);
      if (handled !== null) {
        i = handled;
        continue;
      }
      if (t.type === "paragraph_open") {
        const inlineTok = tokens[i + 1];
        i += 2;
        const trimmed = (inlineTok?.content || "").trim();
        if (placeholders.has(trimmed)) {
          const ph = placeholders.get(trimmed);
          if (ph.kind === "gridtable") pushMembers(renderGridTableTypst(ph.table, ph.caption, ctx));
          else if (ph.kind === "displaymath") pushMembers(`$ ${texToTypstMath(ph.tex)} $`);
          continue;
        }
        if (nestedListStack.length) {
          const cur = nestedListStack[nestedListStack.length - 1];
          const marker = cur.kind === "ol" ? "+ " : "- ";
          pushMembers(`${cur.indent}${marker}${renderInlineTokens(inlineTok.children, ctx)}`);
          continue;
        }
        pushMembers(renderInlineTokens(inlineTok.children, ctx));
      }
      continue;
    }

    if (t.type === "ordered_list_open") {
      if (!inTopOl && nestedListStack.length === 0) {
        inTopOl = true;
        topOlStart = parseInt(t.attrGet("start") || "1", 10) || 1;
        topOlItemCount = 0;
        continue;
      }
      nestedListStack.push({ kind: "ol", indent: "  ".repeat(nestedListStack.length) });
      continue;
    }
    if (t.type === "ordered_list_close") {
      if (nestedListStack.length) {
        nestedListStack.pop();
        if (!nestedListStack.length && nestedListLines.length) {
          const listTyp = nestedListLines.join("\n");
          nestedListLines = [];
          if (inTopOlItem) appendToActiveQaItem(listTyp, topOlItemCount === 1 ? topOlStart : null);
          else qaBlocks.push({ kind: "raw", text: listTyp });
        }
        continue;
      }
      if (inTopOl) {
        inTopOl = false;
        inTopOlItem = false;
        continue;
      }
    }
    if (t.type === "bullet_list_open") {
      nestedListStack.push({ kind: "ul", indent: "  ".repeat(nestedListStack.length) });
      continue;
    }
    if (t.type === "bullet_list_close") {
      if (nestedListStack.length) {
        nestedListStack.pop();
        if (!nestedListStack.length && nestedListLines.length) {
          const listTyp = nestedListLines.join("\n");
          nestedListLines = [];
          if (inTopOlItem) appendToActiveQaItem(listTyp, topOlItemCount === 1 ? topOlStart : null);
          else qaBlocks.push({ kind: "raw", text: listTyp });
        }
      }
      continue;
    }
    if (t.type === "list_item_open") {
      if (inTopOl && nestedListStack.length === 0) {
        inTopOlItem = true;
        topOlItemHasContent = false;
        topOlItemCount++;
      }
      continue;
    }
    if (t.type === "list_item_close") {
      if (inTopOl && nestedListStack.length === 0) {
        inTopOlItem = false;
      }
      continue;
    }

    const handled = renderCommonBlockToken(tokens, i, ctx, pushQaBlock, nestedListStack, placeholders);
    if (handled !== null) {
      i = handled;
      continue;
    }

    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      const rawContent = inlineTok?.content || "";
      const trimmed = rawContent.trim();

      if (placeholders.has(trimmed)) {
        const ph = placeholders.get(trimmed);
        if (ph.kind === "gridtable") pushQaBlock(renderGridTableTypst(ph.table, ph.caption, ctx));
        else if (ph.kind === "displaymath") pushQaBlock(`$ ${texToTypstMath(ph.tex)} $`);
        continue;
      }

      if (nestedListStack.length) {
        const cur = nestedListStack[nestedListStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        nestedListLines.push(`${cur.indent}${marker}${renderInlineTokens(inlineTok.children, ctx)}`);
        continue;
      }

      const plainText = inlineChildrenPlainText(inlineTok.children);
      const segs = splitInlineAtAnswerBreak(inlineTok.children);
      const renderedParts = (segs.length ? segs : [inlineTok.children])
        .map((seg) => renderInlineTokens(seg, ctx).trim())
        .filter(Boolean);
      if (!renderedParts.length) continue;

      if (inTopOlItem) {
        if (!topOlItemHasContent) {
          const prev = qaBlocks[qaBlocks.length - 1];
          if (isDefenseAnswerText(plainText) && prev && prev.kind === "qa_item") {
            prev.chunks.push(...renderedParts);
            topOlItemHasContent = true;
          } else {
            qaBlocks.push({
              kind: "qa_item",
              start: topOlItemCount === 1 ? topOlStart : null,
              chunks: renderedParts,
            });
            topOlItemHasContent = true;
          }
        } else {
          appendToActiveQaItem(renderedParts.join("\n\n"));
        }
        continue;
      }

      if (isDefenseQuestionText(plainText)) {
        qaBlocks.push({ kind: "qa_item", start: null, chunks: renderedParts });
        continue;
      }

      const prev = qaBlocks[qaBlocks.length - 1];
      if (isDefenseAnswerText(plainText) && prev && prev.kind === "qa_item") {
        prev.chunks.push(...renderedParts);
        continue;
      }

      for (const part of renderedParts) {
        qaBlocks.push({ kind: "raw", text: part });
      }
    }
  }

  const qaOut = [];
  let enumRun = [];
  let expectedNum = 1;
  const flushEnumRun = () => {
    if (!enumRun.length) return;
    const firstStart = enumRun[0].start;
    const lines = ["#enum(", "  tight: false,"];
    if (firstStart !== null && firstStart > 1) {
      lines.push(`  start: ${firstStart},`);
    }
    for (const item of enumRun) {
      const bodyStr = item.chunks.filter(Boolean).join("\n\n");
      lines.push("  [");
      if (bodyStr) lines.push(bodyStr);
      lines.push("  ],");
    }
    lines.push(")");
    qaOut.push(lines.join("\n"));
    enumRun = [];
    expectedNum = 1;
  };
  for (const blk of qaBlocks) {
    if (blk.kind === "qa_item") {
      if (enumRun.length && blk.start !== null && blk.start !== expectedNum) {
        flushEnumRun();
      }
      if (!enumRun.length && blk.start !== null) {
        expectedNum = blk.start;
      }
      enumRun.push(blk);
      expectedNum += 1;
    } else {
      flushEnumRun();
      if (blk.text) qaOut.push(blk.text);
    }
  }
  flushEnumRun();

  return {
    ctx,
    qaTyp: qaOut.join("\n\n").trim(),
    members: membersChunks,
  };
}

export function buildDefenseTypstDocument({ source, reading, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const dfMeta = extractDefenseInfo(meta);
  const { ctx, qaTyp, members } = parseDefenseSections({
    body,
    attachments,
  });

  if (ctx.cited) {
    throw new Error("答辩记录表模式不支持自动文献引用标记，请直接填写文字内容。");
  }

  // Allow optional "# 答辩小组成员名单" section if YAML omitted committee-members
  if (!dfMeta.info["committee-members"] && members.length) {
    const plainMembers = members.join("、").replace(/\n+/g, "、").trim();
    dfMeta.info["committee-members"] = plainMembers;
    dfMeta.infoTyp = infoToTypst(dfMeta.info);
  }

  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let df-info = ${dfMeta.infoTyp}`,
    "",
  ].join("\n");

  const call = [
    "#sztu-defense(",
    `  has-qa: ${qaTyp ? "true" : "false"},`,
    `  qa: [\n${qaTyp}\n  ],`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, call].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    dfMeta,
  };
}

export function buildGradeTypstDocument({ source, reading, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const grMeta = extractGradeInfo(meta);
  const { ctx, sections } = parseFormSections({
    body,
    attachments,
    sectionKeys: ["opinion"],
    defaultArea: "opinion",
    classifySection: gradeSectionName,
    subheadingMode: "heading",
  });

  if (ctx.cited) {
    throw new Error("成绩考核表模式不支持自动文献引用标记，请直接填写文字内容。");
  }

  const opTyp = sections.opinion.join("\n\n").trim();
  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let gr-info = ${grMeta.infoTyp}`,
    "",
  ].join("\n");

  const call = [
    "#sztu-grade(",
    `  has-opinion: ${opTyp ? "true" : "false"},`,
    `  opinion: [\n${opTyp}\n  ],`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, call].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    grMeta,
  };
}

export function buildTypstDocument({ source, reading, hasZhongsong = false, hasCalibri = false, attachments, layoutTyp, hasFrontPdf }) {
  const { meta, body } = parseFrontmatter(source);
  if ("chapters" in meta) {
    throw new Error("检测到分章节索引文件；请先将各章节合并为一个完整的文稿后再导入。");
  }
  const bibAtt = attachments.find((a) => a.ext === "bib");
  if ("bibliography" in meta && !bibAtt) {
    throw new Error("请点击「附件」导入参考文献文件（.bib）。");
  }
  for (const bad of ["include-before", "include-after", "header-includes", "abstract", "csl"]) {
    if (bad in meta) {
      throw new Error("文首信息栏不支持自动导入外部文件或自定义样式；摘要请直接写作一级标题，参考文献请通过「附件」添加 .bib 文件。");
    }
  }

  const sztuMeta = extractSztuInfo(meta);
  const { text: preText, footnotes, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const md = new MarkdownIt("commonmark", { html: true }).enable("table").enable("strikethrough");
  const tokens = md.parse(preText, {});

  const refNums = new Set();
  if (!bibAtt) {
    let scanArea = null;
    for (let idx = 0; idx < tokens.length; idx++) {
      const tok = tokens[idx];
      if (tok.type === "heading_open") {
        const lvl = parseInt(tok.tag.slice(1), 10);
        if (lvl === 1) scanArea = sectionName((tokens[idx + 1]?.content || "").trim());
        idx += 2;
        continue;
      }
      if (scanArea === "ref" && tok.type === "paragraph_open") {
        const raw = unescapeMd((tokens[idx + 1]?.content || "").trim());
        const mRef = raw.match(/^\[(\d+)\]/);
        if (mRef) refNums.add(parseInt(mRef[1], 10));
        idx += 2;
      }
    }
  }

  const figureConfig = parseFigureFrontmatter(source);
  const ctx = createDocContext(attachments, footnotes, refNums, {
    threeLineTables: true,
    thesisCiteSup: true,
    docType: "thesis",
    figureConfig,
  });
  const emittedRefLabels = new Set();
  const manualRefTexts = [];

  const sections = { zh: [], en: [], body: [], ref: [], ack: [], appendix: [] };
  const present = new Set();
  const seenHeadingIds = new Set();
  let area = null;
  let listStack = [];

  function pushToSection(chunk) {
    if (!chunk) return;
    if (area === null) {
      area = "body";
      present.add("body");
    }
    sections[area].push(chunk);
  }

  function uniqueLabel(raw) {
    const base = raw.trim().replace(/[^A-Za-z0-9_\u4e00-\u9fff-]/g, "-") || "sec";
    let cand = base;
    let n = 2;
    while (seenHeadingIds.has(cand)) {
      cand = `${base}-${n++}`;
    }
    seenHeadingIds.add(cand);
    return cand;
  }

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];

    if (t.type === "heading_open") {
      const lvl = parseInt(t.tag.slice(1), 10);
      const inlineTok = tokens[i + 1];
      const htext = (inlineTok?.content || "").trim();
      i += 2; // skip inline + heading_close

      if (lvl === 1) {
        area = sectionName(htext);
        ctx.area = area;
        present.add(area);
        if (area === "ref" && bibAtt) {
          throw new Error("使用参考文献文件（.bib）自动生成列表时，请删去手写的「参考文献」章节，以免重复。");
        }
        if (area === "zh" || area === "en" || area === "ref" || area === "ack") {
          continue;
        }
        if (area === "appendix") {
          ctx.charsSinceH1 = 0;
          const stripped = htext.replace(/^\s*附录(?:\s*[：:]\s*|\s+|$)/, "").trim();
          const lbl = uniqueLabel("appendix-" + (stripped || "sec"));
          if (stripped) {
            pushToSection(`= ${renderTextSegments(stripped, ctx)}\n<${lbl}>`);
          } else {
            pushToSection(`#heading(level: 1)[]\n<${lbl}>`);
          }
          continue;
        }
        if (area === "body") {
          ctx.charsSinceH1 = 0;
        }
      }
      const lbl = uniqueLabel(htext);
      pushToSection(`${"=".repeat(lvl)} ${renderInlineTokens(inlineTok.children, ctx)}\n<${lbl}>`);
      continue;
    }

    const handled = renderCommonBlockToken(tokens, i, ctx, pushToSection, listStack, placeholders);
    if (handled !== null) {
      if (t.type === "fence" || t.type === "code_block" || t.type === "table_open") {
        ctx.charsSinceH1 += 200;
      }
      i = handled;
      continue;
    }

    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2; // skip inline + paragraph_close
      const rawContent = inlineTok?.content || "";
      const trimmed = rawContent.trim();

      if (placeholders.has(trimmed)) {
        const ph = placeholders.get(trimmed);
        if (ph.kind === "gridtable") {
          pushToSection(renderGridTableTypst(ph.table, ph.caption, ctx));
        } else if (ph.kind === "displaymath") {
          pushToSection(`$ ${texToTypstMath(ph.tex)} $`);
        }
        ctx.charsSinceH1 += 200;
        continue;
      }

      if (listStack.length) {
        const cur = listStack[listStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        ctx.inList = true;
        try {
          pushToSection(`${cur.indent}${marker}${renderInlineTokens(inlineTok.children, ctx)}`);
        } finally {
          ctx.inList = false;
        }
        ctx.charsSinceH1 += trimmed.length;
        continue;
      }

      if (area === "zh" || area === "en") {
        const isZh = area === "zh";
        const kwMatch = trimmed.match(
          isZh
            ? /^(?:【\s*关键词\s*[：:]?\s*】[：:]?\s*|关键词\s*[：:]\s*)(.*)$/i
            : /^(?:【\s*Key\s*words?\s*[：:]?\s*】[：:]?\s*|Key\s*words?\s*[：:]\s*)(.*)$/i
        );
        if (kwMatch) {
          const parsed = kwMatch[1].split(/[;；]/).map((x) => x.trim()).filter(Boolean);
          if (parsed.length) {
            if (isZh) sztuMeta.keywordsZh = parsed;
            else sztuMeta.keywordsEn = parsed;
          }
          continue;
        }
        const absPrefix = isZh
          ? /^(?:【\s*摘要\s*[：:]?\s*】[：:]?\s*|摘要\s*[：:]\s*)/i
          : /^(?:【\s*Abstract\s*[：:]?\s*】[：:]?\s*|Abstract\s*[：:]\s*)/i;
        if (absPrefix.test(trimmed)) {
          const rest = stripLeadingLabel(trimmed, absPrefix);
          if (rest && rest.trim()) {
            pushToSection(renderTextSegments(rest.trim(), ctx));
          }
          continue;
        }
      }

      if (isStandaloneImageInline(inlineTok)) {
        const grpRes = tryRenderStandaloneImageGroup(tokens, i - 2, ctx);
        if (grpRes) {
          pushToSection(grpRes.typst);
          i = grpRes.endIdx;
          continue;
        }
        ctx.standaloneImage = true;
        try {
          pushToSection(renderInlineTokens(inlineTok.children, ctx));
        } finally {
          ctx.standaloneImage = false;
        }
        continue;
      }

      if (area === "ref" && !bibAtt) {
        const mRef = unescapeMd(trimmed).match(/^\[(\d+)\]\s*(.*)$/);
        if (mRef) {
          const n = parseInt(mRef[1], 10);
          manualRefTexts.push(mRef[2] || trimmed);
          const restRaw = rawContent.trim().replace(/^(?:\\?\[(\d+)\\?\])\s*/, "");
          const restInline = md.parseInline(restRaw, {});
          const restChildren = restInline?.[0]?.children || [];
          const restTyp = renderInlineTokens(restChildren, ctx);
          const lblPrefix = !emittedRefLabels.has(n) ? (emittedRefLabels.add(n), `#box[]<sztu-ref-${n}>`) : "";
          pushToSection(`${lblPrefix}#sztu-ref-entry(${typstStr(String(n))})[${restTyp}]`);
          continue;
        }
      }

      pushToSection(renderInlineTokens(inlineTok.children, ctx));
      ctx.charsSinceH1 += trimmed.length;
      continue;
    }
  }

  if (ctx.cited && !bibAtt) {
    throw new Error("文中包含文献引用标记，请在「附件」中添加对应的参考文献文件（.bib）。");
  }

  if (bibAtt) {
    const bibText = new TextDecoder("utf-8").decode(bibAtt.bytes);
    const entries = bibText.split(/(?=^@\w+\s*\{)/m).filter((blk) => {
      const m = blk.match(/^@(\w+)\s*\{/);
      return m && !["comment", "preamble", "string"].includes(m[1].toLowerCase());
    });
    const foreignCount = entries.filter((blk) => {
      if (/\blanguage\s*=\s*[{"']?(?:zh|chinese)/i.test(blk)) return false;
      const bodyOnly = blk.replace(/^@\w+\s*\{[^,]*,/, "");
      return !/[\u4e00-\u9fff]/.test(bodyOnly);
    }).length;
    if (entries.length < 10 || foreignCount < 2) {
      ctx.extraIssues.push([
        "REF",
        `当前 .bib 文献库共 ${entries.length} 篇（外文约 ${foreignCount} 篇）；按学校规范正式论文通常要求不少于 10 篇参考文献且外文不少于 2 篇。`,
      ]);
    }
  } else if (present.has("ref")) {
    const foreignManual = manualRefTexts.filter((txt) => !/[\u4e00-\u9fff]/.test(txt)).length;
    if (manualRefTexts.length < 10 || foreignManual < 2) {
      ctx.extraIssues.push([
        "REF",
        `当前「参考文献」共 ${manualRefTexts.length} 篇（外文约 ${foreignManual} 篇）；按学校规范正式论文通常要求不少于 10 篇参考文献且外文不少于 2 篇。`,
      ]);
    }
  }

  const preamble = [
    `#let sztu-reading = ${reading ? "true" : "false"}`,
    `#let sztu-has-zhongsong = ${!reading && hasZhongsong ? "true" : "false"}`,
    `#let sztu-has-calibri = ${!reading && hasCalibri ? "true" : "false"}`,
    `#let sztu-anonymous = ${sztuMeta.anonymous ? "true" : "false"}`,
    `#let sztu-has-bib = ${bibAtt ? "true" : "false"}`,
    `#let sztu-info = ${sztuMeta.infoTyp}`,
    "",
  ].join("\n");

  const joinSec = (arr) => arr.join("\n\n");
  const parts = [preamble, layoutTyp];
  if (!hasFrontPdf) {
    parts.push("#sztu-cover()\n#sztu-declaration()\n");
  }
  parts.push("#sztu-toc()\n");
  if (present.has("zh") || present.has("en")) {
    parts.push("#{\n  show: sztu-abstract-pages");
    if (present.has("zh")) {
      parts.push(`  sztu-abstract-cn(keywords: ${typstArray(sztuMeta.keywordsZh)})[\n${joinSec(sections.zh)}\n  ]`);
    }
    if (present.has("en")) {
      parts.push(`  sztu-abstract-en(keywords: ${typstArray(sztuMeta.keywordsEn)})[\n${joinSec(sections.en)}\n  ]`);
    }
    parts.push("}\n");
  }
  parts.push(`#show: sztu-mainmatter\n${joinSec(sections.body)}\n`);
  if (bibAtt) {
    parts.push("#sztu-bibliography()\n");
  } else if (present.has("ref")) {
    parts.push(`#sztu-manual-references[\n${joinSec(sections.ref)}\n]\n`);
  }
  if (present.has("ack")) {
    parts.push(`#sztu-acknowledgement[\n${joinSec(sections.ack)}\n]\n`);
  }
  if (present.has("appendix")) {
    parts.push(`#show: sztu-appendix\n${joinSec(sections.appendix)}\n`);
  }

  return {
    mainTyp: parts.join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt,
    extraIssues: ctx.extraIssues,
    sztuMeta,
  };
}

export function buildPracticeReportTypstDocument({ source, reading, hasZhongsong = false, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const bibAtt = attachments.find((a) => a.ext === "bib");
  if ("bibliography" in meta && !bibAtt) {
    throw new Error("请点击「附件」导入参考文献文件（.bib）。");
  }

  const prpMeta = extractPracticeReportInfo(meta);
  const { text: preText, footnotes, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const md = new MarkdownIt("commonmark", { html: true }).enable("table").enable("strikethrough");
  const tokens = md.parse(preText, {});

  const refNums = new Set();
  if (!bibAtt) {
    let scanArea = null;
    for (let idx = 0; idx < tokens.length; idx++) {
      const tok = tokens[idx];
      if (tok.type === "heading_open") {
        const lvl = parseInt(tok.tag.slice(1), 10);
        if (lvl === 1) scanArea = practiceReportSectionName((tokens[idx + 1]?.content || "").trim());
        idx += 2;
        continue;
      }
      if (scanArea === "ref" && tok.type === "paragraph_open") {
        const raw = unescapeMd((tokens[idx + 1]?.content || "").trim());
        const mRef = raw.match(/^\[(\d+)\]/);
        if (mRef) refNums.add(parseInt(mRef[1], 10));
        idx += 2;
      }
    }
  }

  const figureConfig = parseFigureFrontmatter(source);
  const ctx = createDocContext(attachments, footnotes, refNums, {
    threeLineTables: true,
    thesisCiteSup: true,
    docType: "practice_report",
    figureConfig,
  });
  const emittedRefLabels = new Set();

  const sections = { zh: [], en: [], body: [], reflection: [], ref: [], appendix: [], eval: [] };
  const present = new Set();
  const seenHeadingIds = new Set();
  let area = null;
  let listStack = [];

  function pushToSection(chunk) {
    if (!chunk) return;
    if (area === null) {
      area = "body";
      present.add("body");
    }
    sections[area].push(chunk);
  }

  function uniqueLabel(raw) {
    const base = raw.trim().replace(/[^A-Za-z0-9_\u4e00-\u9fff-]/g, "-") || "prp-sec";
    let cand = base;
    let n = 2;
    while (seenHeadingIds.has(cand)) {
      cand = `${base}-${n++}`;
    }
    seenHeadingIds.add(cand);
    return cand;
  }

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];

    if (t.type === "heading_open") {
      const lvl = parseInt(t.tag.slice(1), 10);
      const inlineTok = tokens[i + 1];
      const htext = (inlineTok?.content || "").trim();
      i += 2;

      if (lvl === 1) {
        area = practiceReportSectionName(htext);
        ctx.area = area;
        present.add(area);
        if (area === "ref" && bibAtt) {
          throw new Error("使用参考文献文件（.bib）自动生成列表时，请删去手写的「参考文献」章节，以免重复。");
        }
        if (area === "zh" || area === "en" || area === "ref" || area === "reflection" || area === "eval") {
          continue;
        }
        if (area === "appendix") {
          ctx.charsSinceH1 = 0;
          const stripped = htext.replace(/^\s*附录(?:\s*[：:]\s*|\s+|$)/, "").trim();
          const lbl = uniqueLabel("prp-appendix-" + (stripped || "sec"));
          if (stripped) {
            pushToSection(`= ${renderTextSegments(stripped, ctx)}\n<${lbl}>`);
          } else {
            pushToSection(`#heading(level: 1)[]\n<${lbl}>`);
          }
          continue;
        }
        if (area === "body") {
          ctx.charsSinceH1 = 0;
        }
      }
      if (area === "eval") {
        pushToSection(`*${renderInlineTokens(inlineTok.children, ctx)}*`);
        continue;
      }
      const lbl = uniqueLabel(htext);
      pushToSection(`${"=".repeat(lvl)} ${renderInlineTokens(inlineTok.children, ctx)}\n<${lbl}>`);
      continue;
    }

    const handled = renderCommonBlockToken(tokens, i, ctx, pushToSection, listStack, placeholders);
    if (handled !== null) {
      if (t.type === "fence" || t.type === "code_block" || t.type === "table_open") {
        ctx.charsSinceH1 += 200;
      }
      i = handled;
      continue;
    }

    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      const rawContent = inlineTok?.content || "";
      const trimmed = rawContent.trim();

      if (placeholders.has(trimmed)) {
        const ph = placeholders.get(trimmed);
        if (ph.kind === "gridtable") {
          pushToSection(renderGridTableTypst(ph.table, ph.caption, ctx));
        } else if (ph.kind === "displaymath") {
          pushToSection(`$ ${texToTypstMath(ph.tex)} $`);
        }
        ctx.charsSinceH1 += 200;
        continue;
      }

      if (listStack.length) {
        const cur = listStack[listStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        ctx.inList = true;
        try {
          pushToSection(`${cur.indent}${marker}${renderInlineTokens(inlineTok.children, ctx)}`);
        } finally {
          ctx.inList = false;
        }
        ctx.charsSinceH1 += trimmed.length;
        continue;
      }

      if (area === "zh" || area === "en") {
        const isZh = area === "zh";
        const kwMatch = trimmed.match(
          isZh
            ? /^(?:【\s*关键词\s*[：:]?\s*】[：:]?\s*|关键词\s*[：:]\s*)(.*)$/i
            : /^(?:【\s*Key\s*words?\s*[：:]?\s*】[：:]?\s*|Key\s*words?\s*[：:]\s*)(.*)$/i
        );
        if (kwMatch) {
          const parsed = kwMatch[1].split(/[;；]/).map((x) => x.trim()).filter(Boolean);
          if (parsed.length) {
            if (isZh) prpMeta.keywordsZh = parsed;
            else prpMeta.keywordsEn = parsed;
          }
          continue;
        }
        const absPrefix = isZh
          ? /^(?:【\s*摘要\s*[：:]?\s*】[：:]?\s*|摘要\s*[：:]\s*)/i
          : /^(?:【\s*Abstract\s*[：:]?\s*】[：:]?\s*|Abstract\s*[：:]\s*)/i;
        if (absPrefix.test(trimmed)) {
          const rest = stripLeadingLabel(trimmed, absPrefix);
          if (rest && rest.trim()) {
            pushToSection(renderTextSegments(rest.trim(), ctx));
          }
          continue;
        }
      }

      if (isStandaloneImageInline(inlineTok)) {
        const grpRes = tryRenderStandaloneImageGroup(tokens, i - 2, ctx);
        if (grpRes) {
          pushToSection(grpRes.typst);
          i = grpRes.endIdx;
          continue;
        }
        ctx.standaloneImage = true;
        try {
          pushToSection(renderInlineTokens(inlineTok.children, ctx));
        } finally {
          ctx.standaloneImage = false;
        }
        continue;
      }

      if (area === "ref" && !bibAtt && refNums.size) {
        const mRef = unescapeMd(trimmed).match(/^\[(\d+)\]\s*(.*)$/);
        if (mRef) {
          const n = parseInt(mRef[1], 10);
          const restRaw = rawContent.trim().replace(/^(?:\\?\[(\d+)\\?\])\s*/, "");
          const restInline = md.parseInline(restRaw, {});
          const restChildren = restInline?.[0]?.children || [];
          const restTyp = renderInlineTokens(restChildren, ctx);
          const lblPrefix = !emittedRefLabels.has(n) ? (emittedRefLabels.add(n), `#box[]<sztu-ref-${n}>`) : "";
          pushToSection(`${lblPrefix}#prp-ref-entry(${typstStr(String(n))})[${restTyp}]`);
          continue;
        }
      }

      pushToSection(renderInlineTokens(inlineTok.children, ctx));
      ctx.charsSinceH1 += trimmed.length;
    }
  }

  if (ctx.cited && !bibAtt) {
    throw new Error("文中包含文献引用标记，请在「附件」中添加对应的参考文献文件（.bib）。");
  }

  const preamble = [
    `#let prp-reading = ${reading ? "true" : "false"}`,
    `#let prp-has-zhongsong = ${!reading && hasZhongsong ? "true" : "false"}`,
    `#let prp-has-bib = ${bibAtt ? "true" : "false"}`,
    `#let prp-info = ${prpMeta.infoTyp}`,
    "",
  ].join("\n");

  const joinSec = (arr) => arr.join("\n\n");
  const parts = [preamble, layoutTyp, "#prp-cover()\n#prp-toc()\n"];

  if (present.has("zh") || present.has("en")) {
    parts.push("#{\n  show: prp-abstract-pages");
    if (present.has("zh")) {
      parts.push(`  prp-abstract-cn(keywords: ${typstArray(prpMeta.keywordsZh)})[\n${joinSec(sections.zh)}\n  ]`);
    }
    if (present.has("en")) {
      parts.push(`  prp-abstract-en(keywords: ${typstArray(prpMeta.keywordsEn)})[\n${joinSec(sections.en)}\n  ]`);
    }
    parts.push("}\n");
  }

  const hasMainChunks =
    present.has("body") ||
    present.has("reflection") ||
    present.has("ref") ||
    Boolean(bibAtt) ||
    present.has("appendix");

  if (hasMainChunks) {
    const mainParts = [];
    if (sections.body.length) mainParts.push(joinSec(sections.body));
    if (bibAtt) {
      mainParts.push("#prp-bibliography()");
    } else if (present.has("ref")) {
      mainParts.push(`#prp-manual-references[\n${joinSec(sections.ref)}\n]`);
    }
    if (present.has("appendix")) {
      mainParts.push(`#prp-appendix[\n${joinSec(sections.appendix)}\n]`);
    }
    if (present.has("reflection")) {
      mainParts.push(`#prp-reflection[\n${joinSec(sections.reflection)}\n]`);
    }
    mainParts.push('#metadata("body-end") <prp-body-end>');
    parts.push(`#prp-mainmatter[\n${mainParts.join("\n\n")}\n]\n`);
  }

  if (present.has("eval") && sections.eval.length) {
    parts.push(`#prp-eval-page(comment-body: [\n${joinSec(sections.eval)}\n])\n`);
  } else {
    parts.push("#prp-eval-page()\n");
  }

  return {
    mainTyp: parts.join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt,
    extraIssues: ctx.extraIssues,
  };
}

function parseBoolFlag(val, fallback = false) {
  if (val === undefined || val === null || val === "") return fallback;
  if (typeof val === "boolean") return val;
  const s = String(val).trim().toLowerCase();
  if (["true", "1", "yes", "on", "是"].includes(s)) return true;
  if (["false", "0", "no", "off", "否"].includes(s)) return false;
  return fallback;
}

function parseFormDateParts(v) {
  const m = String(v || "").trim().match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/);
  if (!m) return ["", "", ""];
  return [m[1], String(parseInt(m[2], 10)), String(parseInt(m[3], 10))];
}

function formatScoreNum(n) {
  const rounded = Math.round(n * 10) / 10;
  return Number.isInteger(rounded) ? String(rounded) : String(rounded);
}

export function extractHonorsApplicationInfo(meta = {}) {
  const rawSrc = metaStr(meta, "topic-source", "topic_source", "题目来源").replace(/\s+/g, "");
  let topicSource = "";
  if (rawSrc.includes("教师自拟")) topicSource = "教师自拟";
  else if (rawSrc.includes("校内")) topicSource = "校内课题";
  else if (rawSrc.includes("企业")) topicSource = "企业课题";
  else if (rawSrc.includes("纵向")) topicSource = "纵向课题";
  else if (rawSrc.includes("其他") || rawSrc.includes("其它")) topicSource = "其他";

  const srcDetail = metaStr(
    meta,
    "topic-source-detail",
    "topic_source_detail",
    "enterprise-contract",
    "vertical-info",
    "other-source"
  );
  const entDetail = metaStr(meta, "enterprise-contract", "enterprise_contract") || (topicSource === "企业课题" ? srcDetail : "");
  const verDetail = metaStr(meta, "vertical-info", "vertical_info") || (topicSource === "纵向课题" ? srcDetail : "");
  const othDetail = metaStr(meta, "other-source", "other_source") || (topicSource === "其他" ? srcDetail : "");

  const guidanceRaw = metaStr(meta, "guidance-hours", "guidance_hours", "教师指导学时") || "18";
  const independentRaw = metaStr(meta, "independent-hours", "independent_hours", "独立工作学时") || "54";
  let totalRaw = metaStr(meta, "total-hours", "total_hours", "累计时间", "累计学时");
  if (!totalRaw && guidanceRaw !== "" && independentRaw !== "") {
    const g = Number(guidanceRaw);
    const ind = Number(independentRaw);
    if (Number.isFinite(g) && Number.isFinite(ind)) {
      totalRaw = formatScoreNum(g + ind);
    }
  }

  const rawDiff = metaStr(meta, "difficulty", "项目难度系数").replace(/\s+/g, "");
  const difficulty = ["难", "中", "易"].includes(rawDiff) ? rawDiff : "";

  const rawContrib = metaStr(meta, "contribution", "学生贡献度")
    .replace(/\s+/g, "")
    .replace(/[～~—–]/g, "-");
  let contribution = "";
  if (["80%-100%", "60%-80%", "40%-60%", "<40%"].includes(rawContrib)) {
    contribution = rawContrib;
  } else if (rawContrib === "＜40%") {
    contribution = "<40%";
  }

  const [applyYear, applyMonth, applyDay] = parseFormDateParts(metaStr(meta, "apply-date", "apply_date"));
  const [instructorYear, instructorMonth, instructorDay] = parseFormDateParts(
    metaStr(meta, "instructor-date", "instructor_date")
  );
  const [panelYear, panelMonth, panelDay] = parseFormDateParts(metaStr(meta, "panel-date", "panel_date"));

  const courseName = metaStr(meta, "course-name", "course_name", "课程名称")
    .replace(/^[\s《]+|[\s》]+$/g, "")
    .trim();

  const info = {
    "course-name": courseName,
    "project-title": metaStr(meta, "project-title", "project_title", "title", "项目题目"),
    "topic-source": topicSource,
    "topic-source-detail": srcDetail,
    "enterprise-detail": entDetail,
    "vertical-detail": verDetail,
    "other-detail": othDetail,
    "course-code": metaStr(meta, "course-code", "course_code", "课程编号"),
    instructor: metaStr(meta, "instructor", "supervisor", "指导教师"),
    "student-name": metaStr(meta, "student-name", "student_name", "author", "name", "姓名"),
    "student-id": metaStr(meta, "student-id", "student_id", "学号"),
    phone: metaStr(meta, "phone", "tel", "电话"),
    "guidance-hours": guidanceRaw,
    "independent-hours": independentRaw,
    "total-hours": totalRaw,
    difficulty,
    contribution,
    "applicant-sign": metaStr(meta, "applicant-sign", "applicant_sign"),
    "apply-year": applyYear,
    "apply-month": applyMonth,
    "apply-day": applyDay,
    "instructor-sign": metaStr(meta, "instructor-sign", "instructor_sign"),
    "instructor-year": instructorYear,
    "instructor-month": instructorMonth,
    "instructor-day": instructorDay,
    "panel-leader-sign": metaStr(meta, "panel-leader-sign", "panel_leader_sign"),
    "panel-year": panelYear,
    "panel-month": panelMonth,
    "panel-day": panelDay,
  };

  return {
    info,
    infoTyp: infoToTypst(info),
  };
}

export function buildHonorsApplicationTypstDocument({ source, reading, hasYahei = false, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const haMeta = extractHonorsApplicationInfo(meta);
  const { ctx, sections } = parseFormSections({
    body,
    attachments,
    sectionKeys: [
      "design_content",
      "innovation",
      "artifact",
      "completion",
      "other",
      "teacher_opinion",
      "panel_opinion",
    ],
    defaultArea: "design_content",
    classifySection: honorsApplicationSectionName,
    subheadingMode: "bold",
  });

  if (ctx.cited) {
    throw new Error("优等成绩申请表模式不支持自动文献引用标记，请直接填写文字内容。");
  }

  const joinSec = (k) => (sections[k] || []).join("\n\n").trim();
  const designContent = joinSec("design_content");

  const preamble = [
    `#let ha-reading = ${reading ? "true" : "false"}`,
    `#let ha-has-yahei = ${!reading && hasYahei ? "true" : "false"}`,
    `#let ha-info = ${haMeta.infoTyp}`,
    "",
  ].join("\n");

  const call = [
    "#sztu-honors-application(",
    `  has-design-content: ${designContent ? "true" : "false"},`,
    `  design-content: [\n${designContent}\n  ],`,
    `  innovation: [\n${joinSec("innovation")}\n  ],`,
    `  artifact: [\n${joinSec("artifact")}\n  ],`,
    `  completion: [\n${joinSec("completion")}\n  ],`,
    `  other: [\n${joinSec("other")}\n  ],`,
    `  teacher-opinion: [\n${joinSec("teacher_opinion")}\n  ],`,
    `  panel-opinion: [\n${joinSec("panel_opinion")}\n  ],`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, call].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    haMeta,
  };
}

export {
  GRADE_REGISTER_TEMPLATE_BY_COURSE_CODE,
  GRADE_REGISTER_TEMPLATE_DEFAULT,
  resolveGradeRegisterTemplate,
};

export function extractGradeRegisterInfo(meta = {}) {
  const minRowsRaw = Number(metaStr(meta, "min-rows", "min_rows") || "5");
  const minRows = Number.isFinite(minRowsRaw) && minRowsRaw >= 0 ? Math.min(200, Math.floor(minRowsRaw)) : 5;
  const courseCode = metaStr(meta, "course-code", "course_code", "课程编号");
  const tpl = resolveGradeRegisterTemplate(courseCode);
  const info = {
    title: metaStr(meta, "title", "表题") || tpl.defaultTitle,
    semester: metaStr(meta, "semester", "开课学期"),
    department: metaStr(meta, "department", "college", "开课单位"),
    instructor: metaStr(meta, "instructor", "teacher", "任课教师"),
    "target-students": metaStr(meta, "target-students", "target_students", "开课对象"),
    "student-count": metaStr(meta, "student-count", "student_count", "授课人数"),
    "course-code": courseCode,
    "register-template": tpl.id,
    "register-template-label": tpl.label,
    "course-name": metaStr(meta, "course-name", "course_name", "课程名称"),
    "course-nature": metaStr(meta, "course-nature", "course_nature", "课程性质") || "实践",
    credits: metaStr(meta, "credits", "学分"),
    hours: metaStr(meta, "hours", "学时"),
    "show-example-row": parseBoolFlag(meta["show-example-row"] ?? meta.show_example_row, false),
    "min-rows": minRows,
    "instructor-sign": metaStr(meta, "instructor-sign", "instructor_sign"),
    "sign-date": metaStr(meta, "sign-date", "sign_date"),
  };

  const infoTypObj = Object.fromEntries(
    Object.entries(info).filter(
      ([k]) => k !== "show-example-row" && k !== "min-rows" && k !== "register-template-label"
    )
  );
  return {
    info,
    showExample: info["show-example-row"],
    minRows,
    infoTyp: infoToTypst(infoTypObj),
  };
}

export function buildGradeRegisterTypstDocument({ source, reading, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const grrMeta = extractGradeRegisterInfo(meta);
  const isSg04027 = grrMeta.info["register-template"] === "sg04027";
  const md = new MarkdownIt("commonmark", { html: false }).enable("table").enable("strikethrough");
  const { text: preText } = preprocessMarkdown(body, { protectPlaceholders: true });
  const tokens = md.parse(preText, {});
  const ctx = createDocContext(attachments, new Map());

  const parsedRows = [];
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type !== "table_open") continue;
    let headers = [];
    const bodyRows = [];
    let inHead = false;
    let curRow = null;
    let k = i + 1;
    while (k < tokens.length && tokens[k].type !== "table_close") {
      const tok = tokens[k];
      if (tok.type === "thead_open") inHead = true;
      else if (tok.type === "thead_close") inHead = false;
      else if (tok.type === "tr_open") curRow = [];
      else if (tok.type === "tr_close") {
        if (inHead && !headers.length) headers = curRow;
        else if (!inHead) bodyRows.push(curRow);
        curRow = null;
      } else if (tok.type === "inline" && curRow) {
        curRow.push((tok.content || "").trim());
      }
      k++;
    }
    i = k;

    const norm = headers.map((h) => h.replace(/\s+/g, ""));
    const hasSeqCol = norm.some((h) => h.includes("序号"));
    const findColExact = (preds) => norm.findIndex((h) => preds.some((p) => h.includes(p)));
    const findCol = (preds, fallback) => {
      const idx = findColExact(preds);
      return idx >= 0 ? idx : fallback;
    };
    const offset = hasSeqCol ? 1 : 0;
    const seqIdx = hasSeqCol ? findCol(["序号"], 0) : -1;
    const sidIdx = findCol(["学号"], 0 + offset);
    const nameIdx = findCol(["姓名"], 1 + offset);
    const clsIdx = findCol(["班级"], 2 + offset);
    const dailyIdx = findCol(["平时"], 3 + offset);
    const projIdx = findCol(["项目", "完成"], 4 + offset);
    const repIdx = findCol(["报告"], 5 + offset);
    let featIdx = -1;
    let totalIdx;
    let remarkIdx;
    if (isSg04027) {
      const featHeaderIdx = findColExact(["特色", "作品", "成果"]);
      featIdx = featHeaderIdx >= 0 ? featHeaderIdx : headers.length >= 9 + offset ? 6 + offset : -1;
      totalIdx = findCol(["综合", "总分"], featIdx >= 0 ? 7 + offset : 6 + offset);
      remarkIdx = findCol(["备注"], featIdx >= 0 ? 8 + offset : 7 + offset);
    } else {
      totalIdx = findCol(["总分", "综合"], 6 + offset);
      remarkIdx = findCol(["备注"], 7 + offset);
    }

    for (const row of bodyRows) {
      const cell = (idx) => (idx >= 0 && idx < row.length ? String(row[idx] || "").trim() : "");
      const sid = cell(sidIdx);
      const name = cell(nameIdx);
      const cls = cell(clsIdx);
      const daily = cell(dailyIdx);
      const project = cell(projIdx);
      const report = cell(repIdx);
      const feature = featIdx >= 0 ? cell(featIdx) : "";
      let total = cell(totalIdx);
      const remark = cell(remarkIdx);
      if (!sid && !name && !cls && !daily && !project && !report && !feature && !total && !remark) continue;
      if (!total) {
        if (isSg04027) {
          if (daily !== "" && project !== "" && report !== "" && feature !== "") {
            const d = Number(daily);
            const p = Number(project);
            const r = Number(report);
            const f = Number(feature);
            if (Number.isFinite(d) && Number.isFinite(p) && Number.isFinite(r) && Number.isFinite(f)) {
              total = formatScoreNum(d * 0.2 + p * 0.4 + r * 0.3 + f * 0.1);
            }
          }
        } else if (daily !== "" && project !== "" && report !== "") {
          const d = Number(daily);
          const p = Number(project);
          const r = Number(report);
          if (Number.isFinite(d) && Number.isFinite(p) && Number.isFinite(r)) {
            total = formatScoreNum(d * 0.2 + p * 0.5 + r * 0.3);
          }
        }
      }
      parsedRows.push({
        seq: cell(seqIdx) || String(parsedRows.length + 1),
        "student-id": sid,
        name,
        "class-name": cls,
        daily,
        project,
        report,
        feature,
        total,
        remark,
      });
    }
  }

  const effectiveInfo = { ...grrMeta.info };
  if (!effectiveInfo["student-count"] && parsedRows.length > 0) {
    effectiveInfo["student-count"] = String(parsedRows.length);
  }
  const infoTypObj = Object.fromEntries(
    Object.entries(effectiveInfo).filter(
      ([k]) => k !== "show-example-row" && k !== "min-rows" && k !== "register-template-label"
    )
  );
  const finalInfoTyp = infoToTypst(infoTypObj);

  const outputRows = [...parsedRows];
  while (outputRows.length < grrMeta.minRows) {
    outputRows.push({
      seq: String(outputRows.length + 1),
      "student-id": "",
      name: "",
      "class-name": "",
      daily: "",
      project: "",
      report: "",
      feature: "",
      total: "",
      remark: "",
    });
  }

  const rowsTyp = outputRows.length
    ? "(\n" +
      outputRows
        .map(
          (r) =>
            `  (seq: ${typstStr(r.seq)}, student-id: ${typstStr(r["student-id"])}, name: ${typstStr(r.name)}, class-name: ${typstStr(r["class-name"])}, daily: ${typstStr(r.daily)}, project: ${typstStr(r.project)}, report: ${typstStr(r.report)}, feature: ${typstStr(r.feature)}, total: ${typstStr(r.total)}, remark: ${typstStr(r.remark)}),`
        )
        .join("\n") +
      "\n)"
    : "()";

  const preamble = [
    `#let grr-reading = ${reading ? "true" : "false"}`,
    `#let grr-info = ${finalInfoTyp}`,
    "",
  ].join("\n");

  const call = [
    "#sztu-grade-register(",
    `  rows: ${rowsTyp},`,
    `  show-example: ${grrMeta.showExample ? "true" : "false"},`,
    ")",
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, call].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    grrMeta: { ...grrMeta, info: effectiveInfo, studentCount: parsedRows.length },
  };
}

function parsePosterSizePt(val, fallback) {
  if (val === undefined || val === null || val === "") return fallback;
  const s = String(val).trim().toLowerCase();
  const m = s.match(/^(\d+(?:\.\d+)?)\s*(pt|mm)?$/);
  if (!m) return fallback;
  const n = parseFloat(m[1]);
  if (!Number.isFinite(n) || n <= 0) return fallback;
  if (m[2] === "mm") return `${n}mm`;
  return `${n}pt`;
}

function parsePosterLineHeight(val, fallback) {
  if (val === undefined || val === null || val === "") return fallback;
  const s = String(val).trim().replace(/[倍xX]$/i, "").trim();
  const n = parseFloat(s);
  if (!Number.isFinite(n) || n < 1.05 || n > 3.5) return fallback;
  return Math.round(n * 100) / 100;
}

const POSTER_TYPO_ALIASES = {
  "bio-size": ["bio-size", "bio_size", "简介字号"],
  "bio-line-height": ["bio-line-height", "bio_line_height", "bio-leading", "简介行距"],
  "abstract-size": ["abstract-size", "abstract_size", "摘要字号"],
  "abstract-line-height": ["abstract-line-height", "abstract_line_height", "abstract-leading", "摘要行距"],
};

export function updatePosterFrontmatterFields(source, updates = {}) {
  const text = String(source || "");
  const eol = text.includes("\r\n") ? "\r\n" : "\n";
  const fmMatch = text.match(/^(\ufeff?)---\r?\n([\s\S]*?)\r?\n(---|\.\.\.)(\r?\n|$)/);

  const aliasToCanon = new Map();
  for (const [canon, aliases] of Object.entries(POSTER_TYPO_ALIASES)) {
    for (const a of aliases) aliasToCanon.set(a.toLowerCase(), canon);
  }
  const touchedKeys = new Set(Object.keys(updates));

  if (!fmMatch) {
    const newLines = ["doc-type: lecture_poster"];
    for (const [canon, val] of Object.entries(updates)) {
      if (val !== null && val !== undefined && String(val).trim() !== "") {
        newLines.push(`${canon}: ${String(val).trim()}`);
      }
    }
    return `---${eol}${newLines.join(eol)}${eol}---${eol}${eol}${text}`;
  }

  const bom = fmMatch[1];
  const rawBody = fmMatch[2];
  const closer = fmMatch[3];
  const afterSep = fmMatch[4];
  const rest = text.slice(fmMatch[0].length);
  const lines = rawBody.split(/\r?\n/);

  const kept = [];
  const placed = new Set();
  for (const ln of lines) {
    const m = ln.match(/^\s*([^:#]+?)\s*:\s*(.*)$/);
    if (m) {
      const canon = aliasToCanon.get(m[1].trim().toLowerCase());
      if (canon && touchedKeys.has(canon)) {
        const val = updates[canon];
        if (!placed.has(canon) && val !== null && val !== undefined && String(val).trim() !== "") {
          kept.push(`${canon}: ${String(val).trim()}`);
          placed.add(canon);
        }
        continue;
      }
    }
    kept.push(ln);
  }
  for (const [canon, val] of Object.entries(updates)) {
    if (!placed.has(canon) && val !== null && val !== undefined && String(val).trim() !== "") {
      kept.push(`${canon}: ${String(val).trim()}`);
      placed.add(canon);
    }
  }
  return `${bom}---${eol}${kept.join(eol)}${eol}${closer}${afterSep || eol}${rest}`;
}

export function extractLecturePosterInfo(meta = {}) {
  const get = (...keys) => {
    for (const k of keys) {
      if (meta[k] !== undefined && meta[k] !== null) return meta[k];
      const low = k.toLowerCase();
      for (const mk of Object.keys(meta)) {
        if (mk.toLowerCase() === low && meta[mk] !== undefined && meta[mk] !== null) {
          return meta[mk];
        }
      }
    }
    return undefined;
  };
  const str = (v, fb = "") => {
    if (v === undefined || v === null) return fb;
    if (Array.isArray(v)) return v.map((x) => String(x)).join(" ").trim();
    return String(v).trim();
  };
  const bool = (v, fb = true) => {
    if (v === undefined || v === null || v === "") return fb;
    if (typeof v === "boolean") return v;
    const s = String(v).trim().toLowerCase();
    if (["false", "0", "no", "off", "否"].includes(s)) return false;
    if (["true", "1", "yes", "on", "是"].includes(s)) return true;
    return fb;
  };

  const seriesRaw = get("series", "系列", "活动系列");
  const titleLabelRaw = get("title-label", "title_label", "主题标签");
  const speakerLabelRaw = get("speaker-label", "speaker_label", "主讲人标签");
  const abstractLabelRaw = get("abstract-label", "abstract_label", "摘要标签");

  const info = {
    series: seriesRaw === undefined ? "名师进中学" : str(seriesRaw, ""),
    "title-label": titleLabelRaw === undefined ? "讲座主题：" : str(titleLabelRaw, ""),
    title: str(get("title", "讲座主题", "主题"), ""),
    date: str(get("date", "日期"), ""),
    time: str(get("time", "时间"), ""),
    venue: str(get("venue", "location", "地点"), ""),
    "speaker-label": speakerLabelRaw === undefined ? "主讲人：" : str(speakerLabelRaw, ""),
    speaker: str(get("speaker", "主讲人"), ""),
    "speaker-title": str(get("speaker-title", "speaker_title", "主讲人头衔", "职称"), ""),
    avatar: str(get("avatar", "头像"), ""),
    "abstract-label": abstractLabelRaw === undefined ? "讲座摘要：" : str(abstractLabelRaw, ""),
    "show-footer": bool(get("show-footer", "show_footer", "显示底部"), true),
    "qr1-image": str(get("qr1-image", "qr1_image", "二维码1"), ""),
    "qr1-label": get("qr1-label", "qr1_label", "二维码1标题") === undefined ? "学校官方公众号" : str(get("qr1-label", "qr1_label", "二维码1标题"), ""),
    "qr2-image": str(get("qr2-image", "qr2_image", "二维码2"), ""),
    "qr2-label": get("qr2-label", "qr2_label", "二维码2标题") === undefined ? "招生办公室公众号" : str(get("qr2-label", "qr2_label", "二维码2标题"), ""),
    "contact-phone": get("contact-phone", "contact_phone", "咨询热线", "电话") === undefined ? "0755-23256666" : str(get("contact-phone", "contact_phone", "咨询热线", "电话"), ""),
    "contact-email": get("contact-email", "contact_email", "咨询邮箱", "邮箱") === undefined ? "zsb@sztu.edu.cn" : str(get("contact-email", "contact_email", "咨询邮箱", "邮箱"), ""),
    "contact-web": get("contact-web", "contact_web", "学校网址", "网址") === undefined ? "www.sztu.edu.cn" : str(get("contact-web", "contact_web", "学校网址", "网址"), ""),
    "contact-address": get("contact-address", "contact_address", "学校地址", "地址") === undefined ? "广东省深圳市坪山区兰田路3002号" : str(get("contact-address", "contact_address", "学校地址", "地址"), ""),
    "title-size": parsePosterSizePt(get("title-size", "title_size", "标题字号"), "38pt"),
    "bio-size": parsePosterSizePt(get("bio-size", "bio_size", "简介字号"), "13.5pt"),
    "bio-size-custom": (() => {
      const raw = get("bio-size", "bio_size", "简介字号");
      return raw !== undefined && raw !== null && String(raw).trim() !== "";
    })(),
    "bio-line-height": parsePosterLineHeight(get("bio-line-height", "bio_line_height", "bio-leading", "简介行距"), 1.8),
    "bio-line-height-custom": (() => {
      const raw = get("bio-line-height", "bio_line_height", "bio-leading", "简介行距");
      return raw !== undefined && raw !== null && String(raw).trim() !== "";
    })(),
    "abstract-size": parsePosterSizePt(get("abstract-size", "abstract_size", "摘要字号"), "17pt"),
    "abstract-size-auto": (() => {
      const raw = get("abstract-size", "abstract_size", "摘要字号");
      return raw === undefined || raw === null || String(raw).trim() === "";
    })(),
    "abstract-line-height": parsePosterLineHeight(
      get("abstract-line-height", "abstract_line_height", "abstract-leading", "摘要行距"),
      2.12
    ),
    "abstract-line-height-auto": (() => {
      const raw = get("abstract-line-height", "abstract_line_height", "abstract-leading", "摘要行距");
      return raw === undefined || raw === null || String(raw).trim() === "";
    })(),
  };
  return { info };
}

export function buildLecturePosterTypstDocument({ source, reading, hasYahei = false, attachments = [], layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const { info } = extractLecturePosterInfo(meta);

  const md = new MarkdownIt("commonmark", { html: false }).enable("table").enable("strikethrough");
  const { text: preText, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const tokens = md.parse(preText, {});
  const ctx = {
    attachments,
    usedAssets: new Map(),
    extraIssues: [],
    docType: "lecture_poster",
    reading,
    inList: false,
    standaloneImage: false,
    cited: false,
  };

  const attByKey = new Map();
  for (const a of attachments || []) {
    if (a?.name) attByKey.set(uriKey(a.name), a);
    if (a?.key) attByKey.set(String(a.key).toLowerCase(), a);
  }
  const resolveImage = (rawName, defaultAsset = "") => {
    const cleaned = String(rawName || "").trim();
    if (!cleaned) return { mode: defaultAsset ? "default" : "none", path: defaultAsset };
    if (["none", "false", "null", "无"].includes(cleaned.toLowerCase())) {
      return { mode: "none", path: "" };
    }
    const att = attByKey.get(uriKey(cleaned));
    if (att) {
      const ext = att.ext || cleaned.split(".").pop().toLowerCase() || "png";
      const assetKey = `poster-${uriKey(cleaned).replace(/[^a-z0-9._-]/g, "_")}`;
      const finalKey = assetKey.endsWith(`.${ext}`) ? assetKey : `${assetKey}.${ext}`;
      ctx.usedAssets.set(finalKey, att);
      return { mode: "image", path: `assets/${finalKey}` };
    }
    return { mode: defaultAsset ? "default" : "placeholder", path: defaultAsset };
  };

  const avatarRes = resolveImage(info.avatar, "");
  const qr1Res = resolveImage(info["qr1-image"], "assets/poster-qr-official.svg");
  const qr2Res = resolveImage(info["qr2-image"], "assets/poster-qr-admissions.svg");

  const sections = { bio: [], abstract: [] };
  let area = "abstract";
  const listStack = [];
  const pushToSection = (chunk) => {
    if (!chunk) return;
    if (!sections[area]) area = "abstract";
    sections[area].push(chunk);
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open" && t.tag === "h1") {
      const htext = (tokens[i + 1]?.content || "").trim();
      const mapped = lecturePosterSectionName(htext);
      if (mapped === "bio" || mapped === "abstract") area = mapped;
      i += 2;
      continue;
    }
    if (t.type === "heading_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      pushToSection(`*${renderInlineTokens(inlineTok?.children || [], ctx)}*`);
      continue;
    }
    const handled = renderCommonBlockToken(tokens, i, ctx, pushToSection, listStack, placeholders);
    if (handled !== null) {
      i = handled;
      continue;
    }
    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      if (listStack.length) {
        const cur = listStack[listStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        ctx.inList = true;
        try {
          pushToSection(`${cur.indent}${marker}${renderInlineTokens(inlineTok?.children || [], ctx)}`);
        } finally {
          ctx.inList = false;
        }
      } else {
        pushToSection(renderInlineTokens(inlineTok?.children || [], ctx));
      }
    }
  }

  const infoTyp = `(\n` +
    `  series: ${typstStr(info.series)},\n` +
    `  title-label: ${typstStr(info["title-label"])},\n` +
    `  title: ${typstStr(info.title)},\n` +
    `  date: ${typstStr(info.date)},\n` +
    `  time: ${typstStr(info.time)},\n` +
    `  venue: ${typstStr(info.venue)},\n` +
    `  speaker-label: ${typstStr(info["speaker-label"])},\n` +
    `  speaker: ${typstStr(info.speaker)},\n` +
    `  speaker-title: ${typstStr(info["speaker-title"])},\n` +
    `  avatar-mode: ${typstStr(avatarRes.mode)},\n` +
    `  avatar-path: ${typstStr(avatarRes.path)},\n` +
    `  abstract-label: ${typstStr(info["abstract-label"])},\n` +
    `  show-footer: ${info["show-footer"] ? "true" : "false"},\n` +
    `  qr1-path: ${typstStr(qr1Res.path)},\n` +
    `  qr1-label: ${typstStr(info["qr1-label"])},\n` +
    `  qr2-path: ${typstStr(qr2Res.path)},\n` +
    `  qr2-label: ${typstStr(info["qr2-label"])},\n` +
    `  contact-phone: ${typstStr(info["contact-phone"])},\n` +
    `  contact-email: ${typstStr(info["contact-email"])},\n` +
    `  contact-web: ${typstStr(info["contact-web"])},\n` +
    `  contact-address: ${typstStr(info["contact-address"])},\n` +
    `  title-size: ${info["title-size"]},\n` +
    `  bio-size: ${info["bio-size"]},\n` +
    `  bio-leading: ${Math.max(0.15, info["bio-line-height"] - 1).toFixed(3)}em,\n` +
    `  abstract-size: ${info["abstract-size"]},\n` +
    `  abstract-size-auto: ${info["abstract-size-auto"] ? "true" : "false"},\n` +
    `  abstract-leading: ${Math.max(0.15, info["abstract-line-height"] - 1).toFixed(3)}em,\n` +
    `  abstract-leading-auto: ${info["abstract-line-height-auto"] ? "true" : "false"},\n` +
    `)`;

  const preamble = [
    `#let poster-reading = ${reading ? "true" : "false"}`,
    `#let poster-has-yahei = ${!reading && hasYahei ? "true" : "false"}`,
    `#let poster-info = ${infoTyp}`,
    "",
  ].join("\n");

  const mainTyp = [
    preamble,
    layoutTyp,
    `#poster-page(\n  bio-body: [\n${sections.bio.join("\n\n")}\n  ],\n  abstract-body: [\n${sections.abstract.join("\n\n")}\n  ],\n)\n`,
  ].join("\n");

  return {
    mainTyp,
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
  };
}

export function extractZdSeminarPosterInfo(meta = {}) {
  const get = (...keys) => {
    for (const k of keys) {
      if (meta[k] !== undefined && meta[k] !== null) return meta[k];
      const low = k.toLowerCase();
      for (const mk of Object.keys(meta)) {
        if (mk.toLowerCase() === low && meta[mk] !== undefined && meta[mk] !== null) {
          return meta[mk];
        }
      }
    }
    return undefined;
  };
  const str = (v, fb = "") => {
    if (v === undefined || v === null) return fb;
    if (Array.isArray(v)) return v.map((x) => String(x)).join(" ").trim();
    return String(v).trim();
  };

  const rawTitle = get("title", "报告题目", "题目");
  const titleStr = Array.isArray(rawTitle)
    ? rawTitle.map((x) => String(x).trim()).filter(Boolean).join("\n")
    : String(rawTitle || "").replace(/\\n/g, "\n").replaceAll("\\\\", "\n").trim();

  const bioSizeRaw = get("bio-size", "bio_size", "简介字号");
  const bioLhRaw = get("bio-line-height", "bio_line_height", "bio-leading", "简介行距");
  const absSizeRaw = get("abstract-size", "abstract_size", "摘要字号");
  const absLhRaw = get("abstract-line-height", "abstract_line_height", "abstract-leading", "摘要行距");

  const info = {
    "org-line1": get("org-line1", "org_line1", "机构", "研究中心") === undefined
      ? "广东省高校先进MEMS传感器芯片工程技术研究中心"
      : str(get("org-line1", "org_line1", "机构", "研究中心"), ""),
    department: get("department", "系部", "院系") === undefined
      ? "电子科学与技术系"
      : str(get("department", "系部", "院系"), ""),
    "series-zh": get("series-zh", "series_zh", "系列", "报告类型") === undefined
      ? "邀请学术报告"
      : str(get("series-zh", "series_zh", "系列", "报告类型"), ""),
    "series-en": get("series-en", "series_en", "英文副标") === undefined
      ? "Invited Seminar"
      : str(get("series-en", "series_en", "英文副标"), ""),
    title: titleStr,
    speaker: str(get("speaker", "报告人", "主讲人"), ""),
    time: str(get("time", "时间", "报告时间"), ""),
    venue: str(get("venue", "location", "地点", "报告地点"), ""),
    avatar: str(get("avatar", "头像"), ""),
    "bio-label": get("bio-label", "bio_label", "简介标题") === undefined
      ? "报告人简介"
      : str(get("bio-label", "bio_label", "简介标题"), ""),
    "abstract-label": get("abstract-label", "abstract_label", "摘要标题") === undefined
      ? "报告摘要"
      : str(get("abstract-label", "abstract_label", "摘要标题"), ""),
    "bio-size": parsePosterSizePt(bioSizeRaw, "15pt"),
    "bio-size-custom": bioSizeRaw !== undefined && bioSizeRaw !== null && String(bioSizeRaw).trim() !== "",
    "bio-line-height": parsePosterLineHeight(bioLhRaw, 1.85),
    "bio-line-height-custom": bioLhRaw !== undefined && bioLhRaw !== null && String(bioLhRaw).trim() !== "",
    "abstract-size": parsePosterSizePt(absSizeRaw, "15pt"),
    "abstract-size-custom": absSizeRaw !== undefined && absSizeRaw !== null && String(absSizeRaw).trim() !== "",
    "abstract-line-height": parsePosterLineHeight(absLhRaw, 1.85),
    "abstract-line-height-custom": absLhRaw !== undefined && absLhRaw !== null && String(absLhRaw).trim() !== "",
  };
  return { info };
}

export function buildZdSeminarPosterTypstDocument({ source, reading, hasYahei = false, attachments = [], layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const { info } = extractZdSeminarPosterInfo(meta);

  const md = new MarkdownIt("commonmark", { html: false }).enable("table").enable("strikethrough");
  const { text: preText, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const tokens = md.parse(preText, {});
  const ctx = {
    attachments,
    usedAssets: new Map(),
    extraIssues: [],
    docType: "zd_seminar_poster",
    reading,
    inList: false,
    standaloneImage: false,
    cited: false,
  };

  const attByKey = new Map();
  for (const a of attachments || []) {
    if (a?.name) attByKey.set(uriKey(a.name), a);
    if (a?.key) attByKey.set(String(a.key).toLowerCase(), a);
  }
  const resolveAvatar = (rawName) => {
    const cleaned = String(rawName || "").trim();
    if (!cleaned || ["none", "false", "null", "无"].includes(cleaned.toLowerCase())) {
      return { mode: "none", path: "" };
    }
    const att = attByKey.get(uriKey(cleaned));
    if (att) {
      const ext = att.ext || cleaned.split(".").pop().toLowerCase() || "png";
      const assetKey = `zd-avatar-${uriKey(cleaned).replace(/[^a-z0-9._-]/g, "_")}`;
      const finalKey = assetKey.endsWith(`.${ext}`) ? assetKey : `${assetKey}.${ext}`;
      ctx.usedAssets.set(finalKey, att);
      return { mode: "image", path: `assets/${finalKey}` };
    }
    return { mode: "placeholder", path: "" };
  };
  const avatarRes = resolveAvatar(info.avatar);

  const sections = { bio: [], abstract: [] };
  let area = "bio";
  const listStack = [];
  const pushToSection = (chunk) => {
    if (!chunk) return;
    if (!sections[area]) area = "abstract";
    sections[area].push(chunk);
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open" && t.tag === "h1") {
      const htext = (tokens[i + 1]?.content || "").trim();
      const mapped = zdSeminarPosterSectionName(htext);
      if (mapped === "bio" || mapped === "abstract") area = mapped;
      i += 2;
      continue;
    }
    if (t.type === "heading_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      pushToSection(`*${renderInlineTokens(inlineTok?.children || [], ctx)}*`);
      continue;
    }
    const handled = renderCommonBlockToken(tokens, i, ctx, pushToSection, listStack, placeholders);
    if (handled !== null) {
      i = handled;
      continue;
    }
    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      if (listStack.length) {
        const cur = listStack[listStack.length - 1];
        const marker = cur.kind === "ol" ? "+ " : "- ";
        ctx.inList = true;
        try {
          pushToSection(`${cur.indent}${marker}${renderInlineTokens(inlineTok?.children || [], ctx)}`);
        } finally {
          ctx.inList = false;
        }
      } else {
        pushToSection(renderInlineTokens(inlineTok?.children || [], ctx));
      }
    }
  }

  const hasBio = sections.bio.length > 0;
  const hasAbstract = sections.abstract.length > 0;

  const infoTyp = `(\n` +
    `  org-line1: ${typstStr(info["org-line1"])},\n` +
    `  department: ${typstStr(info.department)},\n` +
    `  series-zh: ${typstStr(info["series-zh"])},\n` +
    `  series-en: ${typstStr(info["series-en"])},\n` +
    `  title: ${typstStr(info.title)},\n` +
    `  speaker: ${typstStr(info.speaker)},\n` +
    `  time: ${typstStr(info.time)},\n` +
    `  venue: ${typstStr(info.venue)},\n` +
    `  avatar-mode: ${typstStr(avatarRes.mode)},\n` +
    `  avatar-path: ${typstStr(avatarRes.path)},\n` +
    `  bio-label: ${typstStr(info["bio-label"] || "报告人简介")},\n` +
    `  abstract-label: ${typstStr(info["abstract-label"] || "报告摘要")},\n` +
    `  has-bio: ${hasBio ? "true" : "false"},\n` +
    `  has-abstract: ${hasAbstract ? "true" : "false"},\n` +
    `  bio-size: ${info["bio-size"]},\n` +
    `  bio-leading: ${Math.max(0.15, info["bio-line-height"] - 1).toFixed(3)}em,\n` +
    `  abstract-size: ${info["abstract-size"]},\n` +
    `  abstract-leading: ${Math.max(0.15, info["abstract-line-height"] - 1).toFixed(3)}em,\n` +
    `)`;

  const preamble = [
    `#let zd-reading = ${reading ? "true" : "false"}`,
    `#let zd-has-yahei = ${!reading && hasYahei ? "true" : "false"}`,
    `#let zd-info = ${infoTyp}`,
    "",
  ].join("\n");

  const mainTyp = [
    preamble,
    layoutTyp,
    `#zd-seminar-poster-page(\n  bio-body: [\n${sections.bio.join("\n\n")}\n  ],\n  abstract-body: [\n${sections.abstract.join("\n\n")}\n  ],\n)\n`,
  ].join("\n");

  return {
    mainTyp,
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
  };
}

function formatCleanNum(n) {
  if (!Number.isFinite(n)) return "";
  return Number(n.toFixed(4)).toString();
}

function parseSyllabusDraftDate(raw) {
  const s = String(raw || "").trim();
  const m = s.match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?$/);
  if (!m) return { year: "", month: "", day: "" };
  return {
    year: m[1],
    month: String(parseInt(m[2], 10)),
    day: String(parseInt(m[3], 10)),
  };
}

export function extractCourseSyllabusInfo(meta = {}) {
  const courseName = metaStr(meta, "course-name", "course_name", "title", "课程名称");
  const courseNameEn = metaStr(meta, "course-name-en", "course_name_en", "英文名称", "课程英文名称");
  const courseNameFull =
    courseName && courseNameEn
      ? `${courseName}（${courseNameEn}）`
      : courseName || courseNameEn;

  const cTeachRaw = metaStr(meta, "credits-teaching", "credits_teaching", "课堂讲授学分");
  const cInRaw = metaStr(meta, "credits-in-practice", "credits_in_practice", "课内实践学分");
  const cOffRaw = metaStr(meta, "credits-off-practice", "credits_off_practice", "课外实践学分");
  const cTeach = cTeachRaw || "0";
  const cIn = cInRaw || "0";
  const cOff = cOffRaw || "0";

  let credits = metaStr(meta, "credits", "total-credits", "学分", "总学分");
  if (!credits && (cTeachRaw || cInRaw || cOffRaw)) {
    const nt = Number(cTeach);
    const ni = Number(cIn);
    const no = Number(cOff);
    if (Number.isFinite(nt) && Number.isFinite(ni) && Number.isFinite(no)) {
      credits = formatCleanNum(nt + ni + no);
    }
  }

  const studentsDirect = metaStr(meta, "students", "target-students", "target_students", "授课对象");
  const stGrade = metaStr(meta, "student-grade", "grade");
  const stMajor = metaStr(meta, "student-major", "major");
  const students =
    studentsDirect ||
    (stGrade || stMajor
      ? `${stGrade ? `大${stGrade.replace(/^大/, "")}` : ""}${stGrade && stMajor ? " " : ""}${stMajor ? (stMajor.endsWith("专业") ? stMajor : `${stMajor}专业`) : ""}`.trim()
      : "");

  const draftDateRaw = metaStr(meta, "draft-date", "draft_date", "date", "制订日期", "修订日期");
  const parsedDate = parseSyllabusDraftDate(draftDateRaw);

  const info = {
    "course-code": metaStr(meta, "course-code", "course_code", "课程编号"),
    "course-name": courseName,
    "course-name-en": courseNameEn,
    "course-name-full": courseNameFull,
    unit: metaStr(meta, "unit", "department", "college", "开课院系", "开课单位"),
    draft: metaStr(meta, "draft", "drafter", "制订人", "修订人", "制订(修订)人"),
    review: metaStr(meta, "review", "reviewer", "审核人"),
    approval: metaStr(meta, "approval", "approver", "批准人"),
    "draft-date": draftDateRaw,
    "draft-year": parsedDate.year,
    "draft-month": parsedDate.month,
    "draft-day": parsedDate.day,
    credits,
    "credits-teaching": cTeach,
    "credits-in-practice": cIn,
    "credits-off-practice": cOff,
    "total-hours": metaStr(meta, "total-hours", "total_hours", "hours", "总学时"),
    "practice-hours": metaStr(meta, "practice-hours", "practice_hours", "课内实践学时", "实验学时") || "0",
    "course-nature": metaStr(meta, "course-nature", "course_nature", "nature", "课程性质"),
    students,
    prerequisite: metaStr(meta, "prerequisite", "prerequisites", "先修课程"),
  };

  return { info, infoTyp: infoToTypst(info) };
}

export function groupMergedColumnRows(rows) {
  const groups = [];
  for (const row of rows) {
    if (!row || !row.length || row.every((c) => !String(c || "").trim())) continue;
    const rawLbl = String(row[0] || "").trim();
    const rest = row.slice(1);
    const prev = groups[groups.length - 1];
    if (prev && (rawLbl === "" || rawLbl === prev.label)) {
      prev.items.push(rest);
    } else {
      groups.push({ label: rawLbl, items: [rest] });
    }
  }
  return groups;
}

function normalizeObeGroupLabelTypst(label) {
  const s = String(label || "").trim();
  const compact = s.replace(/\s+/g, "");
  if (compact === "知识目标") return "[知识目标 \\\nKnowledge Objective]";
  if (compact === "能力目标") return "[能力目标 \\\nCompetency Objective]";
  if (compact === "素质目标") return "[素质目标 \\\nQuality Objective]";
  return `[${escapeTypstText(s)}]`;
}

export function buildDefaultGradingFormula(rows) {
  const terms = [];
  let seq = 0;
  for (const row of rows) {
    if (!row || row.length < 3 || row.every((c) => !String(c || "").trim())) continue;
    const nameCell = String(row[1] || "").trim();
    const pctCell = String(row[2] || "").trim();
    const pm = pctCell.match(/(\d+(?:\.\d+)?)\s*%?/);
    if (!pm) continue;
    const cm = nameCell.match(/[（(]\s*([A-Za-z])\s*[）)]/);
    const code = cm ? cm[1].toUpperCase() : String.fromCharCode(65 + (seq % 26));
    seq++;
    terms.push(`${code}*${pm[1]}%`);
  }
  if (!terms.length) return "";
  return `备注：考核总评成绩=${terms.join("+")}`;
}

function canonicalSyllabusLabel(text) {
  const raw = String(text || "").trim();
  const compact = raw.replace(/[\s：:（）()]/g, "").toLowerCase();
  if (compact === "课程中英文简介" || compact === "课程简介") {
    return "课程中英文简介（Course Introduction in Chinese&English）：";
  }
  if (compact === "课程总目标") return "课程总目标(Course Goal)：";
  if (compact === "思政育人目标") return "思政育人目标(Goal of Ideological and Political Education)：";
  if (compact === "推荐教材") return "推荐教材(Recommended Teaching Materials)：";
  if (compact === "参考教材") return "参考教材(Additional Reading Materials)：";
  if (compact === "教学内容") return "教学内容(Content)：";
  if (compact === "学习目标") return "学习目标(Objective)：";
  if (compact === "课程思政教学内容") return "课程思政教学内容(Content of Ideological and Political Education)：";
  if (compact.includes("开展形式") && compact.includes("仪器设备")) {
    return "开展形式（Form）/仪器设备（Apparatus）：";
  }
  if (compact === "开展形式") return "开展形式（Form）：";
  return raw;
}

const SYL_PART3_CN_NUM = ["（一）", "（二）", "（三）"];
const SYL_PART3_CANON_TITLE = {
  teaching: "课堂讲授内容(In-class Teaching)",
  in_practice: "课内实践内容（In-class Practice）",
  off_practice: "课外实践内容（Off-class Practice）",
};

function isSyllabusSection7Caption(text) {
  const norm = String(text || "")
    .replace(/[\s：:。.,，()（）]/g, "")
    .toLowerCase();
  return (
    norm === "本课程支撑的毕业要求指标点及具体内涵" ||
    norm === "细化课程目标与毕业要求的支撑关系" ||
    norm.startsWith("thegraduationrequirementindicatorssupportedbythiscourse") ||
    norm.startsWith("therelationshipbetweencurriculumobjectivesandgraduationrequirements")
  );
}

function parseMdTableToken(tokens, startIdx) {
  let headers = [];
  let headerInlines = [];
  const bodyRows = [];
  const bodyInlines = [];
  let inHead = false;
  let curRow = null;
  let curInl = null;
  let k = startIdx + 1;
  while (k < tokens.length && tokens[k].type !== "table_close") {
    const tok = tokens[k];
    if (tok.type === "thead_open") inHead = true;
    else if (tok.type === "thead_close") inHead = false;
    else if (tok.type === "tr_open") {
      curRow = [];
      curInl = [];
    } else if (tok.type === "tr_close") {
      if (inHead && !headers.length) {
        headers = curRow;
        headerInlines = curInl;
      } else if (!inHead) {
        bodyRows.push(curRow);
        bodyInlines.push(curInl);
      }
      curRow = null;
      curInl = null;
    } else if (tok.type === "inline" && curRow) {
      curRow.push((tok.content || "").trim());
      curInl.push(tok.children || []);
    }
    k++;
  }
  return { headers, headerInlines, bodyRows, bodyInlines, endIdx: k };
}

function renderSyllabusOrderedList(tokens, startIdx, ctx) {
  const items = [];
  let j = startIdx + 1;
  let depth = 1;
  while (j < tokens.length && depth > 0) {
    const t = tokens[j];
    if (t.type === "ordered_list_open") {
      depth++;
      j++;
      continue;
    }
    if (t.type === "ordered_list_close") {
      depth--;
      if (depth === 0) break;
      j++;
      continue;
    }
    if (depth === 1 && t.type === "list_item_open") {
      let liEnd = j + 1;
      let liDepth = 1;
      while (liEnd < tokens.length && liDepth > 0) {
        if (tokens[liEnd].type === "list_item_open") liDepth++;
        else if (tokens[liEnd].type === "list_item_close") liDepth--;
        if (liDepth === 0) break;
        liEnd++;
      }
      const bodyParts = [];
      const children = [];
      let m = j + 1;
      while (m < liEnd) {
        const ct = tokens[m];
        if (ct.type === "paragraph_open") {
          bodyParts.push(renderInlineTokens(tokens[m + 1]?.children, ctx));
          m += 3;
          continue;
        }
        if (ct.type === "ordered_list_open") {
          let subEnd = m + 1;
          let sd = 1;
          while (subEnd < liEnd && sd > 0) {
            if (tokens[subEnd].type === "ordered_list_open") sd++;
            else if (tokens[subEnd].type === "ordered_list_close") sd--;
            if (sd === 0) break;
            subEnd++;
          }
          let sm = m + 1;
          let subIdx = 1;
          while (sm < subEnd) {
            if (tokens[sm].type === "list_item_open") {
              let sle = sm + 1;
              let sld = 1;
              while (sle < subEnd && sld > 0) {
                if (tokens[sle].type === "list_item_open") sld++;
                else if (tokens[sle].type === "list_item_close") sld--;
                if (sld === 0) break;
                sle++;
              }
              const subBody = [];
              for (let x = sm + 1; x < sle; x++) {
                if (tokens[x].type === "paragraph_open") {
                  subBody.push(renderInlineTokens(tokens[x + 1]?.children, ctx));
                  x += 2;
                }
              }
              children.push({ label: `${subIdx++}）`, body: subBody.join(" ") });
              sm = sle + 1;
              continue;
            }
            sm++;
          }
          m = subEnd + 1;
          continue;
        }
        m++;
      }
      items.push({ label: `（${items.length + 1}）`, body: bodyParts.join(" "), children });
      j = liEnd + 1;
      continue;
    }
    j++;
  }
  const itemsTyp = items
    .map((it) => {
      const chTyp = it.children
        .map((c) => `(label: ${typstStr(c.label)}, body: [${c.body}])`)
        .join(", ");
      return `  (label: ${typstStr(it.label)}, body: [${it.body}], children: (${chTyp}${it.children.length === 1 ? "," : ""}))`;
    })
    .join(",\n");
  return {
    typst: `#syl-olist((\n${itemsTyp}${items.length === 1 ? "," : ""}\n))`,
    endIdx: j,
  };
}

function renderSyllabusInlineCell(children, text, ctx) {
  if (children && children.length) return `[${renderInlineTokens(children, ctx)}]`;
  return `[${escapeTypstText(String(text || "").trim())}]`;
}

export function buildCourseSyllabusTypstDocument({ source, reading, attachments, layoutTyp }) {
  const { meta, body } = parseFrontmatter(source);
  const sylMeta = extractCourseSyllabusInfo(meta);
  const { text: preText, footnotes, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });
  const md = new MarkdownIt("commonmark", { html: false }).enable("table").enable("strikethrough");
  const tokens = md.parse(preText, {});
  const ctx = createDocContext(attachments, footnotes, new Set(), { docType: "course_syllabus" });

  const buckets = {
    info: [],
    references: [],
    content: [],
    objectives: [],
    outline: [],
    grading: [],
    graduation: [],
    other: [],
  };

  let curSec = "other";
  let curPart3Sub = "";
  let part3SubCount = 0;
  let gradTableCount = 0;
  let hasManualGradingNote = false;
  let hasManualIndicatorNote = false;
  let hasManualMatrixNote = false;
  let gradingRowsForFormula = [];
  let objHasIntro = false;
  let gradingHasIntro = false;

  const listStack = [];
  const pushTo = (sec, chunk) => {
    if (!chunk) return;
    (buckets[sec] || buckets.other).push(chunk);
  };

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];

    if (t.type === "heading_open") {
      const lvl = parseInt(t.tag.slice(1), 10);
      const inlineTok = tokens[i + 1];
      const htext = (inlineTok?.content || "").trim();
      i += 2;

      if (lvl === 1) {
        const sec = courseSyllabusSectionName(htext);
        curSec = sec;
        curPart3Sub = "";
        gradTableCount = 0;
        continue;
      }

      if (curSec === "content" && lvl === 2) {
        const sub = courseSyllabusPart3SubName(htext);
        curPart3Sub = sub;
        if (sub !== "other") {
          const prefix = SYL_PART3_CN_NUM[part3SubCount] || `（${part3SubCount + 1}）`;
          part3SubCount++;
          pushTo(curSec, `#syl-h2[${prefix}${SYL_PART3_CANON_TITLE[sub]}]`);
        } else {
          pushTo(curSec, `#syl-h2[${renderInlineTokens(inlineTok.children, ctx)}]`);
        }
        continue;
      }

      if (curSec === "info" || curSec === "references") {
        const label = canonicalSyllabusLabel(htext);
        pushTo(curSec, `#syl-label[${escapeTypstText(label)}]`);
        continue;
      }

      if (curSec === "content") {
        if (lvl === 3) {
          pushTo(curSec, `#syl-h3[${renderInlineTokens(inlineTok.children, ctx)}]`);
        } else {
          const label = canonicalSyllabusLabel(htext);
          pushTo(curSec, `#syl-label[${escapeTypstText(label)}]`);
        }
        continue;
      }

      if (curSec === "graduation" && isSyllabusSection7Caption(htext)) {
        continue;
      }

      pushTo(curSec, `#syl-h3[${renderInlineTokens(inlineTok.children, ctx)}]`);
      continue;
    }

    if (t.type === "table_open") {
      const tbl = parseMdTableToken(tokens, i);
      i = tbl.endIdx;
      const nonEmptyRows = tbl.bodyRows.filter((r) => r.some((c) => String(c || "").trim() !== ""));

      if (curSec === "content" && curPart3Sub === "in_practice" && tbl.headers.length >= 6) {
        const hdrs =
          tbl.headers.length === 8
            ? tbl.headers.map((h) => `[${escapeTypstText(h)}]`)
            : [
                "[实验项目 \\ 编号]",
                "[实验项目名称]",
                "[实验 \\ 类型]",
                "[实验 \\ 性质]",
                "[实验 \\ 学时]",
                "[每组 \\ 人数]",
                "[首次开 \\ 出年月]",
                "[备注]",
              ];
        const rowsTyp = nonEmptyRows.map((row, ri) => {
          const padded = Array.from({ length: 8 }, (_, ci) =>
            renderSyllabusInlineCell(tbl.bodyInlines[ri]?.[ci], row[ci], ctx)
          );
          return `  (${padded.join(", ")})`;
        });
        pushTo(
          curSec,
          `#syl-exp-table(\n  (${hdrs.join(", ")}),\n  (\n${rowsTyp.join(",\n")}${rowsTyp.length === 1 ? "," : ""}\n  ),\n)`
        );
        continue;
      }

      if (curSec === "objectives") {
        const groups = groupMergedColumnRows(
          tbl.bodyRows.map((r, ri) => r.map((c, ci) => (ci === 0 ? c : renderSyllabusInlineCell(tbl.bodyInlines[ri]?.[ci], c, ctx))))
        );
        const groupsTyp = groups.map((g) => {
          const lblTyp = normalizeObeGroupLabelTypst(g.label);
          const items = g.items.map((it) => it[0] || "[]");
          return `  (label: ${lblTyp}, items: (${items.join(", ")}${items.length === 1 ? "," : ""}))`;
        });
        pushTo(
          curSec,
          `#syl-obe-table((\n${groupsTyp.join(",\n")}${groupsTyp.length === 1 ? "," : ""}\n))`
        );
        continue;
      }

      if (curSec === "outline") {
        const hdrs = [
          "[周次 \\ Week]",
          "[周学时 \\ Week Hour]",
          "[主要教学内容 \\ Course Content]",
          "[教学手段 \\ /方式 \\ Teaching \\ Methods]",
          "[实验实践教学内容 \\ Exercise/Experiment]",
          "[课程思政融入点 \\ Integration of \\ Ideological and \\ Political \\ Education]",
        ];
        const rowsTyp = nonEmptyRows.map((row, ri) => {
          const padded = Array.from({ length: 6 }, (_, ci) =>
            renderSyllabusInlineCell(tbl.bodyInlines[ri]?.[ci], row[ci], ctx)
          );
          return `  (${padded.join(", ")})`;
        });
        pushTo(
          curSec,
          `#syl-outline-table(\n  (${hdrs.join(", ")}),\n  (\n${rowsTyp.join(",\n")}${rowsTyp.length === 1 ? "," : ""}\n  ),\n)`
        );
        continue;
      }

      if (curSec === "grading") {
        gradingRowsForFormula = nonEmptyRows;
        const groups = groupMergedColumnRows(
          tbl.bodyRows.map((r, ri) => {
            const padded = Array.from({ length: 5 }, (_, ci) => r[ci] ?? "");
            return padded.map((c, ci) => (ci === 0 ? c : renderSyllabusInlineCell(tbl.bodyInlines[ri]?.[ci], c, ctx)));
          })
        );
        const groupsTyp = groups.map((g) => {
          const lblTyp = `[${escapeTypstText(g.label)}]`;
          const items = g.items.map((it) => `(${it.slice(0, 4).join(", ")})`);
          return `  (label: ${lblTyp}, items: (${items.join(", ")}${items.length === 1 ? "," : ""}))`;
        });
        pushTo(
          curSec,
          `#syl-grading-table((\n${groupsTyp.join(",\n")}${groupsTyp.length === 1 ? "," : ""}\n))`
        );
        continue;
      }

      if (curSec === "graduation") {
        gradTableCount++;
        if (gradTableCount === 1) {
          const rowsTyp = nonEmptyRows.map((row, ri) => {
            const padded = Array.from({ length: 3 }, (_, ci) =>
              renderSyllabusInlineCell(tbl.bodyInlines[ri]?.[ci], row[ci], ctx)
            );
            return `  (${padded.join(", ")})`;
          });
          pushTo(
            curSec,
            `#syl-indicators-table((\n${rowsTyp.join(",\n")}${rowsTyp.length === 1 ? "," : ""}\n))`
          );
          continue;
        }
        if (gradTableCount === 2) {
          const indHdrs = tbl.headers.slice(1).map((h, hi) =>
            renderSyllabusInlineCell(tbl.headerInlines[hi + 1], h, ctx)
          );
          const rowsTyp = nonEmptyRows.map((row, ri) => {
            const padded = Array.from({ length: tbl.headers.length }, (_, ci) =>
              renderSyllabusInlineCell(tbl.bodyInlines[ri]?.[ci], row[ci], ctx)
            );
            return `  (${padded.join(", ")})`;
          });
          pushTo(
            curSec,
            `#syl-matrix-table(\n  (${indHdrs.join(", ")}${indHdrs.length === 1 ? "," : ""}),\n  (\n${rowsTyp.join(",\n")}${rowsTyp.length === 1 ? "," : ""}\n  ),\n)`
          );
          continue;
        }
      }

      const gHdrs = tbl.headers.map((h, hi) => renderSyllabusInlineCell(tbl.headerInlines[hi], h, ctx));
      const gRows = nonEmptyRows.map((row, ri) => {
        const padded = Array.from({ length: Math.max(tbl.headers.length, row.length) }, (_, ci) =>
          renderSyllabusInlineCell(tbl.bodyInlines[ri]?.[ci], row[ci], ctx)
        );
        return `  (${padded.join(", ")})`;
      });
      pushTo(
        curSec,
        `#syl-generic-table(\n  (${gHdrs.join(", ")}${gHdrs.length === 1 ? "," : ""}),\n  (\n${gRows.join(",\n")}${gRows.length === 1 ? "," : ""}\n  ),\n)`
      );
      continue;
    }

    if (t.type === "ordered_list_open" && curSec === "content") {
      const ol = renderSyllabusOrderedList(tokens, i, ctx);
      pushTo(curSec, ol.typst);
      i = ol.endIdx;
      continue;
    }

    const handled = renderCommonBlockToken(tokens, i, ctx, (chunk) => pushTo(curSec, chunk), listStack, placeholders);
    if (handled !== null) {
      i = handled;
      continue;
    }

    if (t.type === "paragraph_open") {
      const inlineTok = tokens[i + 1];
      i += 2;
      const rawText = (inlineTok?.content || "").trim();
      if (!rawText) continue;

      if (placeholders.has(rawText)) {
        const ph = placeholders.get(rawText);
        if (ph.kind === "displaymath") {
          pushTo(curSec, `$ ${texToTypstMath(ph.tex)} $`);
          continue;
        }
      }

      const rendered = renderInlineTokens(inlineTok.children, ctx);
      if (curSec === "objectives") objHasIntro = true;
      if (curSec === "grading") {
        if (/^备注\s*[：:]/.test(rawText)) {
          hasManualGradingNote = true;
          pushTo(curSec, `#syl-note[${rendered}]`);
          continue;
        }
        gradingHasIntro = true;
      }
      if (curSec === "graduation" && isSyllabusSection7Caption(rawText)) {
        continue;
      }
      if (curSec === "graduation" && /^备注\s*[：:]/.test(rawText)) {
        if (gradTableCount <= 1) hasManualIndicatorNote = true;
        else hasManualMatrixNote = true;
        pushTo(curSec, `#syl-note[${rendered}]`);
        continue;
      }
      if (curSec === "content" && /^【(?:掌握|理解|了解)/.test(rawText)) {
        pushTo(curSec, `#syl-tag-line[${rendered}]`);
        continue;
      }
      pushTo(curSec, rendered);
      continue;
    }
  }

  // Build final 7-section flow
  const sectionsTyp = [];

  // I. Course Information
  sectionsTyp.push("#syl-h1[一、课程基本信息(I Course Information)]");
  sectionsTyp.push("#syl-course-info-block()");
  if (buckets.info.length) sectionsTyp.push(buckets.info.join("\n\n"));

  // II. References
  sectionsTyp.push("#syl-h1[二、阅读材料(II References)]");
  if (buckets.references.length) sectionsTyp.push(buckets.references.join("\n\n"));

  // III. Course Description and Objectives
  sectionsTyp.push("#syl-h1[三、教学内容与学习目标(III Course Description and Objectives)]");
  if (buckets.content.length) sectionsTyp.push(buckets.content.join("\n\n"));

  // IV. Teaching Objectives
  sectionsTyp.push("#syl-h1[四、教学目标(IV Teaching Objectives)]");
  if (!objHasIntro) {
    sectionsTyp.push(
      "根据 OBE 理论，学生在修完该门课程后，在知识、能力、素质三个方面达到如下要求："
    );
    sectionsTyp.push(
      "According to the OBE theory, upon completing this course, students must meet the following requirements in three areas: knowledge, skills, and competencies."
    );
  }
  if (buckets.objectives.length) sectionsTyp.push(buckets.objectives.join("\n\n"));

  // V. Course Outline
  sectionsTyp.push("#syl-h1[五、教学进度(V Course Outline)]");
  if (buckets.outline.length) sectionsTyp.push(buckets.outline.join("\n\n"));

  // VI. Grading
  sectionsTyp.push("#syl-h1[六、考核方式(VI Grading)]");
  if (!gradingHasIntro) {
    sectionsTyp.push("考核满分 100 分，包括平时考核和期末考核，各项具体评定办法见下表。");
  }
  if (buckets.grading.length) sectionsTyp.push(buckets.grading.join("\n\n"));
  if (!hasManualGradingNote) {
    const formula = buildDefaultGradingFormula(gradingRowsForFormula);
    if (formula) {
      sectionsTyp.push(`#syl-note[${escapeTypstText(formula)}]`);
    }
  }

  // VII. Relationship Between Course Objectives and Graduation Requirements
  sectionsTyp.push("#syl-h1[七、课程目标与毕业要求的支撑关系(VII The Relationship Between Course Objectives and Graduation Requirements)]");
  if (buckets.graduation.length) {
    // Inject official notes cleanly right after each table if user didn't supply manual ones
    const gradOut = [];
    let tblSeen = 0;
    for (const chunk of buckets.graduation) {
      gradOut.push(chunk);
      if (chunk.startsWith("#syl-indicators-table(")) {
        tblSeen = 1;
        if (!hasManualIndicatorNote) {
          gradOut.push(
            "#syl-note[备注：需明确列出本门课程所支撑的 1-3 项核心毕业要求指标点。毕业要求指标点可参考培养方案-培养要求-本专业毕业要求指标点描述。]"
          );
        }
      } else if (chunk.startsWith("#syl-matrix-table(")) {
        tblSeen = 2;
        if (!hasManualMatrixNote) {
          gradOut.push(
            "#syl-note[备注：课程目标按毕业要求指标点设定并反向支撑，对指标点的支持力度填写 H 或 M 或 L。H（强支撑）：课程目标对该指标点起直接、核心支撑作用；M（中支撑）：课程目标对该指标点起间接、辅助支撑作用；L（低支撑）：课程目标对该指标点起边缘、拓展性的弱支撑作用，仅通过少量教学环节间接覆盖该指标点的部分要求。]"
          );
        }
      }
    }
    void tblSeen;
    sectionsTyp.push(gradOut.join("\n\n"));
  }

  if (buckets.other.length) {
    sectionsTyp.push(buckets.other.join("\n\n"));
  }

  const preamble = [
    `#let syl-reading = ${reading ? "true" : "false"}`,
    `#let syl-info = ${sylMeta.infoTyp}`,
    "",
  ].join("\n");

  const docBody = [
    "#syl-cover()",
    "#show: syl-body-setup",
    "",
    sectionsTyp.join("\n\n"),
    "",
  ].join("\n");

  return {
    mainTyp: [preamble, layoutTyp, docBody].join("\n"),
    usedAssets: ctx.usedAssets,
    bibAtt: null,
    extraIssues: ctx.extraIssues,
    formMeta: sylMeta.info,
  };
}
