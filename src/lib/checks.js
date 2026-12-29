import MarkdownIt from "markdown-it";
import { extractDocumentFigures, extractFigureReferences, isFullFigureDocType } from "./figureLayout.js";

const MEASURE = /(?<![A-Za-z0-9_./:+-])([-+]?\d+(?:\.\d+)?)([ \t]*)(μm|µm|um|mm|cm|nm|ms|mV|MHz|kHz|Hz)(?![A-Za-z0-9_/^²³-]|\.[A-Za-z0-9])/g;
const LABEL = /^(【(?:关键词|Key words|Keywords|摘要|Abstract)[：:]?】[：:]?)( *)(.+)$/i;
const MANUAL = {
  "摘要": "zh",
  "中文摘要": "zh",
  "abstract": "en",
  "英文摘要": "en",
  "参考文献": "ref",
  "致谢": "ack",
};

const NON_PROSE_TYPES = new Set([
  "fence",
  "code_block",
  "html_block",
  "table_open",
  "blockquote_open",
  "bullet_list_open",
  "ordered_list_open",
]);

function splitLinesKeepEnds(text) {
  if (!text) return [];
  return text.match(/[^\r\n]+(?:\r\n|\r|\n)?|(?:\r\n|\r|\n)/g) || [];
}

export function sectionName(s) {
  const key = String(s || "").replace(/\s+/g, "").toLowerCase();
  if (Object.prototype.hasOwnProperty.call(MANUAL, key)) return MANUAL[key];
  if (key === "附录" || key.startsWith("附录")) return "appendix";
  return "body";
}

export function taskbookSectionName(s) {
  const key = String(s || "")
    .replace(/[\s：:（）()]/g, "")
    .toLowerCase()
    .replace(/^(?:[一二三四五六]、|\d+[.、])/, "");
  if (key.includes("基本内容") || key.includes("内容与要求") || key.includes("任务要求")) return "content";
  if (key.includes("进度安排") || key.includes("时间安排") || key.includes("日程")) return "schedule";
  if (key.includes("参考文献") || key.includes("需收集的资料") || key.includes("参考资料")) return "references";
  if (key.includes("选题信息")) return "topic";
  if (key.includes("领导意见")) return "opinion";
  return "other";
}

const TASKBOOK_SOURCE_MAP = {
  "纵向科研项目": { source: "纵向科研项目", verticalLevel: "" },
  "国家级": { source: "纵向科研项目", verticalLevel: "国家级" },
  "纵向科研项目-国家级": { source: "纵向科研项目", verticalLevel: "国家级" },
  "纵向科研项目(国家级)": { source: "纵向科研项目", verticalLevel: "国家级" },
  "省部级": { source: "纵向科研项目", verticalLevel: "省部级" },
  "纵向科研项目-省部级": { source: "纵向科研项目", verticalLevel: "省部级" },
  "纵向科研项目(省部级)": { source: "纵向科研项目", verticalLevel: "省部级" },
  "纵向其他级别": { source: "纵向科研项目", verticalLevel: "其他级别" },
  "其他级别": { source: "纵向科研项目", verticalLevel: "其他级别" },
  "纵向科研项目-其他级别": { source: "纵向科研项目", verticalLevel: "其他级别" },
  "纵向科研项目(其他级别)": { source: "纵向科研项目", verticalLevel: "其他级别" },
  "横向科研项目": { source: "横向科研项目", verticalLevel: "" },
  "企业/行业真实项目": { source: "企业/行业真实项目（非合同项目）", verticalLevel: "" },
  "企业/行业真实项目(非合同项目)": { source: "企业/行业真实项目（非合同项目）", verticalLevel: "" },
  "企业真实项目": { source: "企业/行业真实项目（非合同项目）", verticalLevel: "" },
  "行业真实项目": { source: "企业/行业真实项目（非合同项目）", verticalLevel: "" },
  "学生创新训练/学科竞赛/实习实践": { source: "学生创新训练 / 学科竞赛 / 实习实践", verticalLevel: "" },
  "学生创新训练": { source: "学生创新训练 / 学科竞赛 / 实习实践", verticalLevel: "" },
  "学科竞赛": { source: "学生创新训练 / 学科竞赛 / 实习实践", verticalLevel: "" },
  "实习实践": { source: "学生创新训练 / 学科竞赛 / 实习实践", verticalLevel: "" },
  "其他": { source: "其他", verticalLevel: "" },
};

/** Parse taskbook topic-source per 1210 template into canonical source and vertical sublevel. */
export function parseTaskbookSource(v) {
  const s = String(v || "")
    .replace(/\s+/g, "")
    .replace(/（/g, "(")
    .replace(/）/g, ")")
    .replace(/／/g, "/");
  return TASKBOOK_SOURCE_MAP[s] || { source: "", verticalLevel: "" };
}

/** Normalize taskbook topic-origin (题目拟定方式). */
export function normalizeTaskbookOrigin(v) {
  const s = String(v || "").replace(/\s+/g, "");
  if (["教师自拟", "学生自拟", "师生共拟"].includes(s)) return s;
  return "";
}

export function proposalSectionName(s) {
  const key = String(s || "")
    .replace(/[\s：:（）()、，,]/g, "")
    .toLowerCase()
    .replace(/^(?:[一二三四五六]、|\d+[.、])/, "");
  if (
    key.includes("选题的意义") ||
    key.includes("国内外发展") ||
    key.includes("选题背景") ||
    key.includes("立题依据") ||
    key.includes("研究意义")
  ) {
    return "significance";
  }
  if (key.includes("研究内容") || key.includes("主要内容")) return "content";
  if (
    key.includes("研究方法") ||
    key.includes("手段及步骤") ||
    key.includes("技术路线") ||
    key.includes("实施步骤")
  ) {
    return "methods";
  }
  if (key.includes("参考文献") || key.includes("参考资料")) return "references";
  if (key.includes("指导教师意见") || key.includes("导师意见")) return "supervisor_opinion";
  if (key.includes("学院领导意见") || key.includes("领导意见") || key.includes("学院意见")) return "college_opinion";
  return "other";
}

function normSectionKey(s) {
  return String(s || "")
    .replace(/[\s：:（）()、，,]/g, "")
    .toLowerCase()
    .replace(/^(?:[一二三四五六]、|\d+[.、])/, "");
}

export function guidanceSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("指导过程") || key.includes("指导记录")) return "records";
  return "other";
}

export function midtermSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("目录") || key.includes("主要研究内容")) return "outline";
  if (key.includes("进展情况") || key.includes("工作进展")) return "progress_detail";
  if (key.includes("存在的问题") || key.includes("后期指导") || key.includes("指导工作意见") || key.includes("指导教师意见")) {
    return "supervisor_opinion";
  }
  if (key.includes("审查小组") || key.includes("检查意见")) return "group_opinion";
  return "other";
}

export function advisorReviewSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("分工")) return "division";
  if (key.includes("评语") || key.includes("指导教师")) return "comment";
  return "other";
}

export function reviewSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("评阅") || key.includes("评语")) return "comment";
  return "other";
}

export function defenseSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("成员名单") || key.includes("答辩小组名单")) return "members";
  if (key.includes("问题") || key.includes("回答") || key.includes("答辩记录")) return "qa";
  return "other";
}

export function gradeSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("答辩小组意见") || key.includes("小组意见")) return "opinion";
  return "other";
}

export function practiceReportSectionName(s) {
  const base = sectionName(s);
  if (base === "zh" || base === "en" || base === "ref" || base === "appendix") return base;
  const key = normSectionKey(s);
  if (key.includes("心得体会") || key.includes("实践心得") || key.includes("个人心得") || key.includes("总结体会")) {
    return "reflection";
  }
  if (key.includes("指导教师批阅意见") || key.includes("教师批阅意见") || key === "批阅意见") {
    return "eval";
  }
  return "body";
}

export function honorsApplicationSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("设计内容") || key.includes("内容和要求") || key.includes("项目内容")) return "design_content";
  if (key.includes("创新性") || key.includes("工作创新")) return "innovation";
  if (key.includes("作品") || key.includes("实物") || key.includes("成果形式")) return "artifact";
  if (key.includes("完成度") || key.includes("完成情况")) return "completion";
  if (key === "其它" || key === "其他" || key.includes("其它说明") || key.includes("其他说明")) return "other";
  if (key.includes("指导教师意见") || key.includes("导师意见") || key.includes("教师意见")) return "teacher_opinion";
  if (key.includes("成绩评定小组") || key.includes("评定小组") || key.includes("小组意见")) return "panel_opinion";
  return "other";
}

export function gradeRegisterSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("学生成绩明细") || key.includes("成绩明细") || key.includes("成绩表") || key.includes("成绩登记")) {
    return "scores";
  }
  return "other";
}

export function lecturePosterSectionName(s) {
  const key = normSectionKey(s);
  if (key.includes("主讲人简介") || key.includes("讲者简介") || key.includes("嘉宾简介") || key.includes("个人简介") || key.includes("主讲人介绍")) {
    return "bio";
  }
  if (key.includes("讲座摘要") || key.includes("报告摘要") || key.includes("内容简介") || key.includes("活动简介") || key === "摘要") {
    return "abstract";
  }
  return "other";
}

export function zdSeminarPosterSectionName(s) {
  const key = normSectionKey(s);
  if (
    key.includes("报告人简介") ||
    key.includes("主讲人简介") ||
    key.includes("讲者简介") ||
    key.includes("嘉宾简介") ||
    key.includes("个人简介") ||
    key.includes("主讲人介绍")
  ) {
    return "bio";
  }
  if (key.includes("报告摘要") || key.includes("讲座摘要") || key.includes("内容简介") || key === "摘要") {
    return "abstract";
  }
  return "other";
}

export function courseSyllabusSectionName(s) {
  const key = String(s || "")
    .replace(/[\s：:（）()、，,]/g, "")
    .toLowerCase()
    .replace(/^(?:[一二三四五六七八九十]+、?|\d+[.、]?)/, "");
  if (key.includes("毕业要求") || key.includes("支撑关系") || key.includes("graduationrequirements")) return "graduation";
  if (key.includes("课程基本信息") || key.includes("基本信息") || key.includes("courseinformation")) return "info";
  if (key.includes("阅读材料") || key.includes("references") || key.includes("参考资料")) return "references";
  if (key.includes("教学内容与学习目标") || key.includes("coursedescription") || key.includes("教学内容")) return "content";
  if (key.includes("教学目标") || key.includes("teachingobjectives") || key.includes("obe")) return "objectives";
  if (key.includes("教学进度") || key.includes("courseoutline")) return "outline";
  if (key.includes("考核方式") || key.includes("grading")) return "grading";
  return "other";
}

export function courseSyllabusPart3SubName(s) {
  const key = String(s || "")
    .replace(/[\s：:（）()、，,]/g, "")
    .toLowerCase()
    .replace(/^(?:[一二三四五]+|\d+[.、]?)/, "");
  if (key.includes("课堂讲授") || key.includes("理论教学") || key.includes("inclassteaching")) return "teaching";
  if (key.includes("课内实践") || key.includes("实验教学") || key.includes("inclasspractice")) return "in_practice";
  if (key.includes("课外实践") || key.includes("offclasspractice")) return "off_practice";
  return "other";
}

function parseFrontmatterBounds(lines) {
  if (lines.length && lines[0].trim() === "---") {
    for (let i = 1; i < lines.length; i++) {
      const st = lines[i].trim();
      if (st === "---" || st === "...") {
        return { start: i + 1, closed: true };
      }
    }
    return { start: 0, closed: false };
  }
  return { start: 0, closed: true };
}

function buildMasksAndTokens(lines, start) {
  const masks = new Set();
  for (let i = 0; i < start; i++) masks.add(i);

  const md = new MarkdownIt("commonmark", { html: true }).enable("table");
  const tokens = md.parse(lines.slice(start).join(""), {});

  for (const t of tokens) {
    if (t.map && NON_PROSE_TYPES.has(t.type)) {
      for (let ln = start + t.map[0]; ln < start + t.map[1]; ln++) {
        masks.add(ln);
      }
    }
  }

  let delim = null;
  for (let i = start; i < lines.length; i++) {
    if (masks.has(i)) continue;
    const s = lines[i].trim();
    if (delim) {
      masks.add(i);
      if (s.includes(delim)) delim = null;
    } else if (s.includes("$$") || s.includes("\\[") || s.includes("\\begin{")) {
      masks.add(i);
      const ddMatches = s.match(/\$\$/g);
      if (s.includes("$$") && ddMatches && ddMatches.length % 2 === 1) {
        delim = "$$";
      } else if (s.includes("\\[") && !s.includes("\\]")) {
        delim = "\\]";
      } else {
        const bm = s.match(/\\begin\{([^}]+)\}/);
        if (bm) {
          const end = `\\end{${bm[1]}}`;
          if (!s.includes(end)) delim = end;
        }
      }
    }
  }
  return { tokens, masks };
}

function fixUnitLine(line) {
  return line.replace(MEASURE, (_, num, _ws, unitRaw) => {
    const unit = (unitRaw === "um" || unitRaw === "µm" || unitRaw === "μm") ? "μm" : unitRaw;
    return `${num} ${unit}`;
  });
}

function examineTaskbook(source) {
  const lines = splitLinesKeepEnds(source);
  const issues = [];
  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue("TB-CHECK", 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  const yamlMeta = {};
  for (let i = 1; i < Math.max(1, start - 1); i++) {
    if (/^\s/.test(lines[i])) continue;
    const mKv = lines[i].trim().match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (mKv) {
      yamlMeta[mKv[1].toLowerCase()] = mKv[2].trim().replace(/^["']|["']$/g, "");
    }
  }

  const metaChecks = [
    [["title"], "题目"],
    [["year", "cohort", "graduation-year", "grade"], "届次"],
    [["department", "college"], "学院"],
    [["major", "priormajor"], "专业"],
    [["class", "class-name", "class_name"], "班级"],
    [["student-id", "student_id"], "学号"],
    [["author", "student", "name"], "学生姓名"],
    [["supervisor"], "指导教师"],
  ];
  const missingFields = metaChecks.filter(([keys]) => !keys.some((k) => yamlMeta[k])).map(([, lbl]) => lbl);
  if (missingFields.length) {
    issue("TB-COVER", null, "封面信息未填全（导出时将留空）：" + missingFields.join("、"));
  }

  const nature = ["topic-nature", "nature"].map((k) => yamlMeta[k]).find(Boolean) || "";
  if (!nature) {
    issue("TB-TOPIC", null, "未填写选题性质（topic-nature：毕业设计 / 毕业论文），第四栏将保持未勾选。");
  } else if (!["毕业设计", "毕业论文", "design", "thesis"].includes(nature)) {
    issue("TB-TOPIC", null, `未能识别选题性质「${nature}」，请填写「毕业设计」或「毕业论文」。`);
  }

  const tsrc = ["topic-source", "source"].map((k) => yamlMeta[k]).find(Boolean) || "";
  if (!tsrc) {
    issue(
      "TB-TOPIC",
      null,
      "未填写选题来源（topic-source：纵向科研项目 / 国家级 / 省部级 / 纵向其他级别 / 横向科研项目 / 企业/行业真实项目 / 学生创新训练 / 学科竞赛 / 实习实践 / 其他），第四栏第 2 项将保持未勾选。",
    );
  } else if (!parseTaskbookSource(tsrc).source) {
    issue(
      "TB-TOPIC",
      null,
      `未能识别选题来源「${tsrc}」，请按新版任务书模板填写（国家级 / 省部级 / 纵向其他级别 / 横向科研项目 / 企业/行业真实项目 / 学生创新训练 / 学科竞赛 / 实习实践 / 其他）；自拟/共拟请改填 topic-origin。`,
    );
  }

  const origin = ["topic-origin", "topic_origin", "topic-method"].map((k) => yamlMeta[k]).find(Boolean) || "";
  if (!origin) {
    issue("TB-TOPIC", null, "未填写题目拟定方式（topic-origin：教师自拟 / 学生自拟 / 师生共拟），第四栏第 3 项将保持未勾选。");
  } else if (!normalizeTaskbookOrigin(origin)) {
    issue("TB-TOPIC", null, `未能识别题目拟定方式「${origin}」，请填写「教师自拟」「学生自拟」或「师生共拟」。`);
  }

  const legacyDetail = ["project-id", "project_id", "research-other", "source-other"].find((k) => yamlMeta[k]);
  if (legacyDetail) {
    issue("TB-TOPIC", null, `新版任务书已移除「${legacyDetail}」字段，请改用「topic-source-detail」填写补充说明。`);
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);
  const seen = new Set();
  let area = "content";

  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (t.type === "html_block") {
      issue("TB-CHECK", i + 1, "包含网页标签代码，导出时可能无法显示，请改用普通文本或常规文档写法。", null, "error");
      continue;
    }
    if (masks.has(i)) continue;
    if (t.type === "heading_open") {
      const title = (tokens[j + 1]?.content || "").trim();
      const n = parseInt(t.tag.slice(1), 10);
      if (n === 1) {
        const sec = taskbookSectionName(title);
        if (["content", "schedule", "references", "opinion"].includes(sec) && seen.has(sec)) {
          issue("TB-CHECK", i + 1, "重复的任务书分区：" + title, null, "error");
        }
        if (sec !== "other") {
          seen.add(sec);
          area = sec;
        }
      }
      continue;
    }
    if (t.type !== "inline" || j === 0 || tokens[j - 1].type !== "paragraph_open") continue;
    const children = t.children || [];
    if (children.some((x) => x.type !== "text" && x.type !== "softbreak")) continue;
    if (t.content.includes("$") || t.content.includes("\\") || t.content.includes("`")) continue;
    if (!["content", "schedule", "opinion"].includes(area)) continue;

    for (let k = i; k < start + t.map[1]; k++) {
      if (masks.has(k)) continue;
      const line = lines[k].replace(/(?:\r\n|\r|\n)$/, "");
      const eol = lines[k].slice(line.length);
      if (/[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):/.test(line) || /^[ :!【]/.test(line)) continue;
      const changed = fixUnitLine(line);
      if (changed !== line) {
        issue("TB-CONTENT", k + 1, line, changed, "fixed");
        lines[k] = changed + eol;
      }
    }
  }

  for (const [sec, label] of [
    ["content", "基本内容与要求"],
    ["schedule", "进度安排"],
    ["references", "需收集的资料和指导性参考文献"],
  ]) {
    if (!seen.has(sec)) {
      issue("TB-CHECK", null, `未发现一级标题「# ${label}」，对应表格区域将留空。`);
    }
  }

  return [lines.join(""), issues];
}

function examineProposal(source) {
  const lines = splitLinesKeepEnds(source);
  const issues = [];
  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue("PR-CHECK", 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  const yamlMeta = {};
  for (let i = 1; i < Math.max(1, start - 1); i++) {
    if (/^\s/.test(lines[i])) continue;
    const mKv = lines[i].trim().match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (mKv) {
      yamlMeta[mKv[1].toLowerCase()] = mKv[2].trim().replace(/^["']|["']$/g, "");
    }
  }

  const metaChecks = [
    [["title"], "题目"],
    [["author", "student", "name"], "学生姓名"],
    [["student-id", "student_id"], "学号"],
    [["major", "priormajor"], "专业"],
    [["department", "college"], "学院"],
    [["supervisor"], "指导教师"],
  ];
  const missingFields = metaChecks.filter(([keys]) => !keys.some((k) => yamlMeta[k])).map(([, lbl]) => lbl);
  if (missingFields.length) {
    issue("PR-HEAD", null, "表头信息未填全（导出时将留空）：" + missingFields.join("、"));
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);
  const seen = new Set();
  let area = "significance";

  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (t.type === "html_block") {
      issue("PR-CHECK", i + 1, "包含网页标签代码，导出时可能无法显示，请改用普通文本或常规文档写法。", null, "error");
      continue;
    }
    if (masks.has(i)) continue;
    if (t.type === "heading_open") {
      const title = (tokens[j + 1]?.content || "").trim();
      const n = parseInt(t.tag.slice(1), 10);
      if (n === 1) {
        const sec = proposalSectionName(title);
        if (["significance", "content", "methods", "references", "supervisor_opinion", "college_opinion"].includes(sec) && seen.has(sec)) {
          issue("PR-CHECK", i + 1, "重复的开题报告分区：" + title, null, "error");
        }
        if (sec !== "other") {
          seen.add(sec);
          area = sec;
        }
      }
      continue;
    }
    if (t.type !== "inline" || j === 0 || tokens[j - 1].type !== "paragraph_open") continue;
    const children = t.children || [];
    if (children.some((x) => x.type !== "text" && x.type !== "softbreak")) continue;
    if (t.content.includes("$") || t.content.includes("\\") || t.content.includes("`")) continue;
    if (!["significance", "content", "methods", "supervisor_opinion", "college_opinion"].includes(area)) continue;

    for (let k = i; k < start + t.map[1]; k++) {
      if (masks.has(k)) continue;
      const line = lines[k].replace(/(?:\r\n|\r|\n)$/, "");
      const eol = lines[k].slice(line.length);
      if (/[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):/.test(line) || /^[ :!【]/.test(line)) continue;
      const changed = fixUnitLine(line);
      if (changed !== line) {
        issue("PR-BODY", k + 1, line, changed, "fixed");
        lines[k] = changed + eol;
      }
    }
  }

  for (const [sec, label] of [
    ["significance", "本选题的意义及国内外发展状况"],
    ["content", "研究内容"],
    ["methods", "研究方法、手段及步骤"],
    ["references", "参考文献"],
  ]) {
    if (!seen.has(sec)) {
      issue("PR-CHECK", null, `未发现一级标题「# ${label}」，对应表格区域将留空。`);
    }
  }

  return [lines.join(""), issues];
}

const MIDTERM_VALID_OPTIONS = {
  progress: ["提前完成", "正常进行", "延期滞后", "1", "2", "3", "(1)", "(2)", "(3)", "（1）", "（2）", "（3）"],
  attitude: ["认真", "较认真", "不认真", "1", "2", "3", "(1)", "(2)", "(3)", "（1）", "（2）", "（3）"],
  literature: ["强", "一般", "差", "1", "2", "3", "(1)", "(2)", "(3)", "（1）", "（2）", "（3）"],
  quality: ["好", "中", "差", "1", "2", "3", "(1)", "(2)", "(3)", "（1）", "（2）", "（3）"],
  "direction-changed": ["有", "无", "1", "2", "(1)", "(2)", "（1）", "（2）", "是", "否"],
  "on-schedule": ["能", "否", "1", "2", "(1)", "(2)", "（1）", "（2）", "是"],
};

const MIDTERM_OPTION_LABELS = {
  progress: "进展情况",
  attitude: "认真程度",
  literature: "文献能力",
  quality: "中期质量",
  "direction-changed": "方向更改",
  "on-schedule": "按期完成",
};

function examineFormCommon(source, cfg) {
  const lines = splitLinesKeepEnds(source);
  const issues = [];
  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue(cfg.checkRule, 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  const yamlMeta = {};
  for (let i = 1; i < Math.max(1, start - 1); i++) {
    if (/^\s/.test(lines[i])) continue;
    const mKv = lines[i].trim().match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (mKv) {
      yamlMeta[mKv[1].toLowerCase()] = mKv[2].trim().replace(/^["']|["']$/g, "");
    }
  }

  const missingFields = cfg.metaChecks
    .filter(([keys]) => !keys.some((k) => yamlMeta[k]))
    .map(([, lbl]) => lbl);
  if (missingFields.length) {
    issue(cfg.headRule, null, "表头信息未填全（导出时将留空）：" + missingFields.join("、"));
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);
  const seen = new Set();
  let area = cfg.defaultArea;

  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (t.type === "html_block") {
      issue(cfg.checkRule, i + 1, "包含网页标签代码，导出时可能无法显示，请改用普通文本或常规文档写法。", null, "error");
      continue;
    }
    if (masks.has(i)) continue;
    if (t.type === "heading_open") {
      const title = (tokens[j + 1]?.content || "").trim();
      const n = parseInt(t.tag.slice(1), 10);
      if (n === 1 && cfg.sectionClassifier) {
        const sec = cfg.sectionClassifier(title);
        if (cfg.uniqueSections && cfg.uniqueSections.includes(sec) && seen.has(sec)) {
          issue(cfg.checkRule, i + 1, `重复的${cfg.docLabel}分区：` + title, null, "error");
        }
        if (sec !== "other") {
          seen.add(sec);
          area = sec;
        }
      }
      continue;
    }
    if (t.type !== "inline" || j === 0 || tokens[j - 1].type !== "paragraph_open") continue;
    const children = t.children || [];
    if (children.some((x) => x.type !== "text" && x.type !== "softbreak")) continue;
    if (t.content.includes("$") || t.content.includes("\\") || t.content.includes("`")) continue;
    if (cfg.unitAreas && !cfg.unitAreas.includes(area)) continue;

    for (let k = i; k < start + t.map[1]; k++) {
      if (masks.has(k)) continue;
      const line = lines[k].replace(/(?:\r\n|\r|\n)$/, "");
      const eol = lines[k].slice(line.length);
      if (/[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):/.test(line) || /^[ :!【]/.test(line)) continue;
      const changed = fixUnitLine(line);
      if (changed !== line) {
        issue(cfg.bodyRule, k + 1, line, changed, "fixed");
        lines[k] = changed + eol;
      }
    }
  }

  if (cfg.requiredSections) {
    for (const [sec, label] of cfg.requiredSections) {
      if (!seen.has(sec)) {
        issue(cfg.checkRule, null, `未发现一级标题「# ${label}」，对应表格区域将留空。`);
      }
    }
  }

  if (cfg.extraChecks) {
    cfg.extraChecks(yamlMeta, tokens, seen, issue);
  }

  return [lines.join(""), issues];
}

function examineGuidance(source) {
  return examineFormCommon(source, {
    docLabel: "指导过程记录表",
    checkRule: "GD-CHECK",
    headRule: "GD-HEAD",
    bodyRule: "GD-ROW",
    defaultArea: "records",
    sectionClassifier: guidanceSectionName,
    metaChecks: [
      [["title"], "题目"],
      [["author", "student", "name"], "学生姓名"],
    ],
    extraChecks(_yamlMeta, tokens, _seen, issue) {
      const hasTable = tokens.some((t) => t.type === "table_open");
      const hasL2Heading = tokens.some((t) => t.type === "heading_open" && (t.tag === "h2" || t.tag === "h3"));
      if (!hasTable && !hasL2Heading) {
        issue("GD-ROW", null, "未检测到指导记录（请使用「| 时间 | 讨论内容 | 指导教师签名 |」表格或「## 日期」分条写法）；导出时将保留 5 行空白表。");
      }
    },
  });
}

function examineMidterm(source) {
  return examineFormCommon(source, {
    docLabel: "中期检查表",
    checkRule: "MT-CHECK",
    headRule: "MT-HEAD",
    bodyRule: "MT-BODY",
    defaultArea: "outline",
    sectionClassifier: midtermSectionName,
    uniqueSections: ["outline", "progress_detail", "supervisor_opinion", "group_opinion"],
    unitAreas: ["outline", "progress_detail", "supervisor_opinion", "group_opinion"],
    metaChecks: [
      [["author", "student", "name"], "学生姓名"],
      [["department", "college"], "学院"],
      [["major", "priormajor"], "专业"],
      [["class", "class-name", "class_name"], "班级"],
      [["supervisor"], "指导教师"],
      [["check-date", "check_date", "midterm-date"], "中期检查时间"],
      [["title"], "论文题目"],
    ],
    requiredSections: [
      ["outline", "目录和主要研究内容"],
      ["progress_detail", "工作进展情况"],
    ],
    extraChecks(yamlMeta, _tokens, _seen, issue) {
      for (const [key, valid] of Object.entries(MIDTERM_VALID_OPTIONS)) {
        const val = yamlMeta[key];
        if (val && !valid.includes(val.replace(/\s+/g, ""))) {
          const optLabel = MIDTERM_OPTION_LABELS[key] || key;
          issue("MT-TEACHER", null, `未能识别「${optLabel}」的填写值「${val}」，请核对可选项。`);
        }
      }
    },
  });
}

function formBodyTextLength(tokens) {
  let len = 0;
  for (let j = 0; j < tokens.length; j++) {
    if (tokens[j].type === "inline" && j > 0 && tokens[j - 1].type !== "heading_open") {
      len += (tokens[j].content || "").trim().length;
    }
  }
  return len;
}

function examineAdvisorReview(source) {
  return examineFormCommon(source, {
    docLabel: "指导教师评审表",
    checkRule: "AR-CHECK",
    headRule: "AR-HEAD",
    bodyRule: "AR-BODY",
    defaultArea: "comment",
    sectionClassifier: advisorReviewSectionName,
    uniqueSections: ["comment", "division"],
    metaChecks: [
      [["department", "college"], "学院"],
      [["major", "priormajor"], "专业"],
      [["title"], "论文（设计）题目"],
      [["author", "student", "name"], "姓名"],
      [["student-id", "student_id"], "学号"],
      [["supervisor", "advisor", "advisor-name"], "指导教师姓名"],
    ],
    extraChecks(yamlMeta, tokens, _seen, issue) {
      const supRaw = yamlMeta["supervisor"] || yamlMeta["advisor"] || "";
      const hasInlineTitle = /^\[[^,\]]+,\s*[^\]]+\]$/.test(supRaw) || /\S+\s+\S+/.test(supRaw);
      const hasExplicitTitle = Boolean(yamlMeta["supervisor-title"] || yamlMeta["advisor-title"] || yamlMeta["title-rank"]);
      if (!hasInlineTitle && !hasExplicitTitle) {
        issue("AR-HEAD", null, "表头信息未填全（导出时将留空）：职称");
      }
      const len = formBodyTextLength(tokens);
      if (len > 450) {
        issue("AR-BODY", null, `指导教师评语与分工正文约 ${len} 字，可能超出单页容量；导出时将严格执行单页门禁，超页会被拦截。`);
      }
    },
  });
}

function examineReview(source) {
  return examineFormCommon(source, {
    docLabel: "评阅人评审表",
    checkRule: "RV-CHECK",
    headRule: "RV-HEAD",
    bodyRule: "RV-BODY",
    defaultArea: "comment",
    sectionClassifier: reviewSectionName,
    uniqueSections: ["comment"],
    metaChecks: [
      [["department", "college"], "学院"],
      [["major", "priormajor"], "专业"],
      [["title"], "论文（设计）题目"],
      [["author", "student", "name"], "姓名"],
      [["student-id", "student_id"], "学号"],
      [["reviewer", "reviewer-name"], "评阅教师姓名"],
      [["reviewer-title", "title-rank"], "职称"],
    ],
    extraChecks(_yamlMeta, tokens, _seen, issue) {
      const len = formBodyTextLength(tokens);
      if (len > 650) {
        issue("RV-BODY", null, `评语正文约 ${len} 字，可能超出单页容量；导出时将严格执行单页门禁，超页会被拦截。`);
      }
    },
  });
}

function hasValidDefenseDate(val) {
  const m = String(val || "")
    .trim()
    .match(/^(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})(?:日(?:\s*.*)|(?:\s+.*)?)$/);
  if (!m) return false;
  const y = Number(m[1]);
  const mo = Number(m[2]);
  const d = Number(m[3]);
  const dt = new Date(Date.UTC(y, mo - 1, d));
  return dt.getUTCFullYear() === y && dt.getUTCMonth() === mo - 1 && dt.getUTCDate() === d;
}

function examineDefense(source) {
  return examineFormCommon(source, {
    docLabel: "答辩记录表",
    checkRule: "DF-CHECK",
    headRule: "DF-HEAD",
    bodyRule: "DF-QA",
    defaultArea: "qa",
    sectionClassifier: defenseSectionName,
    uniqueSections: ["qa", "members"],
    metaChecks: [
      [["defense-date", "defense_date", "date"], "答辩日期"],
      [["defense-place", "defense_place", "place", "location"], "地点"],
      [["title"], "题目"],
      [["supervisor"], "指导教师姓名"],
      [["author", "student", "name"], "学生姓名"],
      [["major", "priormajor"], "专业"],
      [["student-id", "student_id"], "学号"],
    ],
    extraChecks(yamlMeta, tokens, _seen, issue) {
      const rawDate = yamlMeta["defense-date"] || yamlMeta["defense_date"] || yamlMeta["date"] || "";
      if (rawDate && !hasValidDefenseDate(rawDate)) {
        issue("DF-HEAD", null, `答辩日期未包含有效年月日（「${rawDate}」），表外底部「年 月 日」将留空，建议使用如 2027年5月18日 或 2027-05-18 14:30。`);
      }
      const len = formBodyTextLength(tokens);
      if (len > 900) {
        issue("DF-QA", null, `答辩问答与成员区正文约 ${len} 字，可能超出单页容量；导出时将严格执行单页门禁，超页会被拦截。`);
      }
    },
  });
}

function examineGrade(source) {
  return examineFormCommon(source, {
    docLabel: "成绩考核表",
    checkRule: "GR-CHECK",
    headRule: "GR-HEAD",
    bodyRule: "GR-OPINION",
    defaultArea: "opinion",
    sectionClassifier: gradeSectionName,
    uniqueSections: ["opinion"],
    metaChecks: [
      [["department", "college"], "学院"],
      [["major", "priormajor"], "专业"],
      [["title"], "论文（设计）题目"],
      [["author", "student", "name"], "姓名"],
      [["student-id", "student_id"], "学号"],
    ],
    extraChecks(yamlMeta, tokens, _seen, issue) {
      const score = yamlMeta["final-score"] || yamlMeta["final_score"] || yamlMeta["score"] || "";
      if (/\d+\.\d+/.test(score)) {
        issue("GR-OPINION", null, `成绩「${score}」含小数点；按表格要求如有小数点请四舍五入保留整数。`);
      }
      const len = formBodyTextLength(tokens);
      if (len > 550) {
        issue("GR-OPINION", null, `答辩小组意见约 ${len} 字，可能超出单页容量；导出时将严格执行单页门禁，超页会被拦截。`);
      }
    },
  });
}

function examinePracticeReport(source) {
  const lines = splitLinesKeepEnds(source);
  let area = null;

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    return [source, []];
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);

  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (masks.has(i)) continue;

    if (t.type === "heading_open") {
      const title = (tokens[j + 1]?.content || "").trim();
      const n = parseInt(t.tag.slice(1), 10);
      if (n === 1) {
        area = practiceReportSectionName(title);
      }
      continue;
    }

    if (t.type !== "inline" || j === 0 || tokens[j - 1].type !== "paragraph_open") continue;

    const children = t.children || [];
    if (children.some((x) => x.type !== "text" && x.type !== "softbreak")) continue;
    if (t.content.includes("$") || t.content.includes("\\") || t.content.includes("`")) continue;

    for (let k = i; k < start + t.map[1]; k++) {
      if (masks.has(k)) continue;
      const line = lines[k].replace(/(?:\r\n|\r|\n)$/, "");
      const eol = lines[k].slice(line.length);
      if (/[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):/.test(line)) continue;

      if (["body", "reflection", "zh", "appendix"].includes(area) && !/^[ :!【]/.test(line)) {
        const changed = fixUnitLine(line);
        if (changed !== line) {
          lines[k] = changed + eol;
        }
      }
    }
  }

  return [lines.join(""), []];
}

function appendFigureHealthIssues(source, docType, attachments, issues) {
  if (!isFullFigureDocType(docType)) return;
  const refs = extractFigureReferences(source);
  const hasAtts = attachments && (attachments instanceof Map
    ? attachments.size > 0
    : Array.isArray(attachments) && attachments.length > 0);
  if (!refs.length && !hasAtts) return;

  const summary = extractDocumentFigures(source, docType, hasAtts ? attachments : null);
  for (const ref of refs) {
    if (!summary.refTargets.has(ref.id)) {
      issues.push({
        rule: "FIG",
        line: ref.line,
        before: `未找到图引用目标「${ref.id}」；请在「图片排版」面板核对或重新复制图引用。`,
        after: null,
        level: "error",
      });
    }
  }
  if (!hasAtts) return;
  for (const fig of summary.figures) {
    if (fig.health.level === "warn" || fig.health.level === "error") {
      issues.push({
        rule: "FIG",
        line: fig.line,
        before: `${fig.figNumber}（${fig.alt || fig.src}）：${fig.health.label}${fig.health.advice ? "，" + fig.health.advice : ""}`,
        after: null,
        level: "review",
      });
    }
  }
}

function examineLecturePoster(source, attachments = null) {
  const lines = splitLinesKeepEnds(source);
  const issues = [];
  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue("PST-CHECK", 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  const meta = {};
  for (let i = 1; i < Math.max(1, start - 1); i++) {
    const raw = lines[i].trim();
    const m = raw.match(/^([^:#]+?)\s*:\s*(.*)$/);
    if (m) {
      meta[m[1].trim().toLowerCase()] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  }
  const pick = (...ks) => {
    for (const k of ks) {
      const v = meta[k.toLowerCase()];
      if (v !== undefined && v !== "") return v;
    }
    return "";
  };

  if (!pick("title", "讲座主题", "主题")) {
    issue("PST-HEAD", null, "未填写讲座主题（title），导出海报主标题将留空。");
  }
  if (!pick("speaker", "主讲人")) {
    issue("PST-HEAD", null, "未填写主讲人姓名（speaker），导出海报主讲人栏将留空。");
  }

  const hasAttachment = (name) => {
    if (!name) return true;
    const norm = String(name).trim().replace(/^assets\//i, "").replace(/^\.\//, "").toLowerCase();
    if (!attachments) return false;
    if (attachments instanceof Map) {
      if (attachments.has(norm)) return true;
      for (const [, f] of attachments.entries()) {
        if (String(f?.name || "").trim().toLowerCase() === norm) return true;
      }
      return false;
    }
    if (Array.isArray(attachments)) {
      return attachments.some((a) => String(a?.name || a?.key || "").trim().toLowerCase() === norm);
    }
    return false;
  };

  const avatar = pick("avatar", "头像");
  if (avatar && !["none", "false", "null", "无"].includes(avatar.toLowerCase()) && !hasAttachment(avatar)) {
    issue("PST-AVATAR", null, `尚未上传头像附件「${avatar}」，当前将显示默认矢量头像占位图；如需隐藏头像位请将文首 avatar 留空。`);
  }

  const showFooterRaw = pick("show-footer", "show_footer", "显示底部");
  const showFooter = !["false", "0", "no", "off", "否"].includes(showFooterRaw.toLowerCase());
  if (showFooter) {
    for (const [keys, label] of [
      [["qr1-image", "qr1_image", "二维码1"], "左侧二维码"],
      [["qr2-image", "qr2_image", "二维码2"], "右侧二维码"],
    ]) {
      const qv = pick(...keys);
      if (qv && !["none", "false", "null", "无"].includes(qv.toLowerCase()) && !hasAttachment(qv)) {
        issue("PST-FOOTER", null, `尚未上传${label}附件「${qv}」，当前将回退使用内置默认学校二维码。`);
      }
    }
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);
  const seen = [];
  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (masks.has(i)) continue;
    if (t.type === "heading_open" && t.tag === "h1") {
      const htitle = (tokens[j + 1]?.content || "").trim();
      const area = lecturePosterSectionName(htitle);
      if ((area === "bio" || area === "abstract") && seen.includes(area)) {
        issue("PST-CHECK", i + 1, "重复的海报栏目：" + htitle, null, "error");
      }
      seen.push(area);
    }
  }
  if (!seen.includes("bio") && !seen.includes("abstract")) {
    issue("PST-BODY", null, "未发现「# 主讲人简介」或「# 讲座摘要」一级标题，海报双栏正文将为空。");
  }

  return [lines.join(""), issues];
}

function parseSimpleYamlMeta(lines, start) {
  const meta = {};
  for (let i = 1; i < Math.max(1, start - 1); i++) {
    if (/^\s/.test(lines[i])) continue;
    const raw = lines[i].trim();
    if (!raw || raw.startsWith("#")) continue;
    const m = raw.match(/^([^:#]+?)\s*:\s*(.*)$/);
    if (m) {
      meta[m[1].trim().toLowerCase()] = m[2].trim().replace(/^["']|["']$/g, "");
    }
  }
  return meta;
}

function examineHonorsApplication(source) {
  const lines = splitLinesKeepEnds(source);
  const issues = [];
  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue("HA-CHECK", 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  const meta = parseSimpleYamlMeta(lines, start);
  const rawCourseName = (meta["course-name"] || meta.course_name || meta["课程名称"] || "")
    .replace(/^[\s《]+|[\s》]+$/g, "")
    .trim();
  if (!rawCourseName) {
    issue("HA-HEAD", null, "未填写「课程名称」，表头《》及第 2 页填表说明将以下划线留空占位。");
  }
  const hasVal = (...keys) => keys.some((k) => Boolean(meta[k.toLowerCase()]));
  const reqFields = [
    [["project-title", "project_title", "title", "项目题目"], "项目题目"],
    [["course-code", "course_code", "课程编号"], "课程编号"],
    [["instructor", "supervisor", "指导教师"], "指导教师"],
    [["student-name", "student_name", "author", "name", "姓名"], "学生姓名"],
    [["student-id", "student_id", "学号"], "学号"],
  ];
  for (const [keys, label] of reqFields) {
    if (!hasVal(...keys)) {
      issue("HA-HEAD", null, `未填写「${label}」，导出表格对应栏将留空。`);
    }
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);
  const seen = new Set();
  const uniqueNames = new Set([
    "design_content",
    "innovation",
    "artifact",
    "completion",
    "other",
    "teacher_opinion",
    "panel_opinion",
  ]);
  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (masks.has(i)) continue;
    if (t.type === "heading_open" && t.tag === "h1") {
      const title = (tokens[j + 1]?.content || "").trim();
      const sec = honorsApplicationSectionName(title);
      if (uniqueNames.has(sec) && seen.has(sec)) {
        issue("HA-CHECK", i + 1, "重复的申请表栏目：" + title, null, "error");
      }
      seen.add(sec);
      continue;
    }
    if (t.type !== "inline" || j === 0 || tokens[j - 1].type !== "paragraph_open") continue;
    const children = t.children || [];
    if (children.some((x) => x.type !== "text" && x.type !== "softbreak")) continue;
    if (t.content.includes("$") || t.content.includes("\\") || t.content.includes("`")) continue;
    for (let k = i; k < start + t.map[1]; k++) {
      if (masks.has(k)) continue;
      const line = lines[k].replace(/(?:\r\n|\r|\n)$/, "");
      const eol = lines[k].slice(line.length);
      if (/[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):/.test(line)) continue;
      const changed = fixUnitLine(line);
      if (changed !== line) {
        issue("HA-REASON", k + 1, line, changed, "fixed");
        lines[k] = changed + eol;
      }
    }
  }

  const len = formBodyTextLength(tokens);
  if (len > 620) {
    issue("HA-PAGE", null, `申请表正文约 ${len} 字，可能超出单页容量；导出时将严格执行单页校验，超页会被拦截。`);
  }

  return [lines.join(""), issues];
}

export const GRADE_REGISTER_TEMPLATE_DEFAULT = {
  id: "default",
  label: "通用 9 列（平时20% / 完成50% / 报告30%）",
  defaultTitle: "《工程项目实践》成绩登记表",
};

export const GRADE_REGISTER_TEMPLATE_BY_COURSE_CODE = {
  SG04027: {
    id: "sg04027",
    label: "自动化-项目工作 10 列（平时20% / 完成40% / 报告30% / 特色10%）",
    defaultTitle: "《项目工作》成绩登记表",
  },
};

export function resolveGradeRegisterTemplate(courseCode) {
  const normalized = String(courseCode || "").trim().toUpperCase();
  return GRADE_REGISTER_TEMPLATE_BY_COURSE_CODE[normalized] || GRADE_REGISTER_TEMPLATE_DEFAULT;
}

function examineGradeRegister(source) {
  const lines = splitLinesKeepEnds(source);
  const issues = [];
  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue("GRR-CHECK", 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  const meta = parseSimpleYamlMeta(lines, start);
  const hasVal = (...keys) => keys.some((k) => Boolean(meta[k.toLowerCase()]));
  const reqFields = [
    [["semester", "开课学期"], "开课学期"],
    [["course-code", "course_code", "课程编号"], "课程编号"],
    [["course-name", "course_name", "课程名称"], "课程名称"],
  ];
  for (const [keys, label] of reqFields) {
    if (!hasVal(...keys)) {
      issue("GRR-HEAD", null, `未填写「${label}」，表头对应栏将留空。`);
    }
  }

  const rawCourseCode = meta["course-code"] || meta.course_code || meta["课程编号"] || "";
  const tpl = resolveGradeRegisterTemplate(rawCourseCode);
  const isSg04027 = tpl.id === "sg04027";
  const rawTitle = meta.title || meta["表题"] || "";
  if (isSg04027 && rawTitle.includes("工程项目实践")) {
    issue(
      "GRR-HEAD",
      null,
      "当前课程编号为 SG04027（自动化-项目工作），表题仍包含「工程项目实践」，请确认是否改为「《项目工作》成绩登记表」或留空自动生成。"
    );
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);
  let studentCount = 0;
  let aPlusCount = 0;
  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (t.type !== "table_open") continue;
    let headers = [];
    let rows = [];
    let inHead = false;
    let curRow = null;
    let k = j + 1;
    while (k < tokens.length && tokens[k].type !== "table_close") {
      const tok = tokens[k];
      if (tok.type === "thead_open") inHead = true;
      else if (tok.type === "thead_close") inHead = false;
      else if (tok.type === "tr_open") curRow = [];
      else if (tok.type === "tr_close") {
        if (inHead && !headers.length) headers = curRow;
        else if (!inHead) rows.push(curRow);
        curRow = null;
      } else if (tok.type === "inline" && curRow) {
        curRow.push((tok.content || "").trim());
      }
      k++;
    }
    const normHdrs = headers.map((h) => h.replace(/\s+/g, ""));
    const dailyIdx = normHdrs.findIndex((h) => h.includes("平时"));
    const projIdx = normHdrs.findIndex((h) => h.includes("项目") || h.includes("完成"));
    const repIdx = normHdrs.findIndex((h) => h.includes("报告"));
    const featIdx = normHdrs.findIndex((h) => h.includes("特色") || h.includes("作品") || h.includes("成果"));
    const totalIdx = normHdrs.findIndex((h) => h.includes("综合") || h.includes("总分"));
    const remarkIdx = normHdrs.findIndex((h) => h.includes("备注"));
    const lineNo = t.map ? start + t.map[0] + 1 : null;

    if (isSg04027 && featIdx < 0) {
      issue(
        "GRR-TABLE",
        lineNo,
        "当前为 SG04027（自动化-项目工作）10 列模板，成绩表缺少「工作特色」列；导出时该列及未手填的综合成绩将留空，建议补充「工作特色」列。"
      );
    }

    const scoreCols = [
      [dailyIdx, "平时表现"],
      [projIdx, "项目完成情况"],
      [repIdx, "撰写报告"],
    ];
    if (isSg04027 && featIdx >= 0) {
      scoreCols.push([featIdx, "工作特色"]);
    }
    scoreCols.push([totalIdx, isSg04027 ? "综合成绩" : "总分"]);

    for (let ri = 0; ri < rows.length; ri++) {
      const row = rows[ri];
      if (row.every((c) => !c)) continue;
      studentCount++;
      for (const [ci, lbl] of scoreCols) {
        if (ci < 0 || ci >= row.length || !row[ci]) continue;
        const n = Number(row[ci]);
        if (!Number.isFinite(n) || n < 0 || n > 100) {
          issue("GRR-TABLE", lineNo, `第 ${ri + 1} 行「${lbl}」分值「${row[ci]}」不在 0–100 范围内，请核对。`);
        }
      }
      const remark = remarkIdx >= 0 ? (row[remarkIdx] || "").trim().toUpperCase() : "";
      let totalVal = totalIdx >= 0 && row[totalIdx] !== "" ? Number(row[totalIdx]) : NaN;
      if (!Number.isFinite(totalVal) && dailyIdx >= 0 && projIdx >= 0 && repIdx >= 0) {
        const d = row[dailyIdx] !== "" ? Number(row[dailyIdx]) : NaN;
        const p = row[projIdx] !== "" ? Number(row[projIdx]) : NaN;
        const r = row[repIdx] !== "" ? Number(row[repIdx]) : NaN;
        if (isSg04027) {
          const f = featIdx >= 0 && row[featIdx] !== "" ? Number(row[featIdx]) : NaN;
          if (Number.isFinite(d) && Number.isFinite(p) && Number.isFinite(r) && Number.isFinite(f)) {
            totalVal = d * 0.2 + p * 0.4 + r * 0.3 + f * 0.1;
          }
        } else if (Number.isFinite(d) && Number.isFinite(p) && Number.isFinite(r)) {
          totalVal = d * 0.2 + p * 0.5 + r * 0.3;
        }
      }
      if (remark.includes("A+") || (Number.isFinite(totalVal) && totalVal >= 93)) {
        aPlusCount++;
      }
    }
    j = k;
  }

  if (studentCount > 0 && aPlusCount > studentCount * 0.1) {
    issue(
      "GRR-NOTE",
      null,
      `当前 A+（或总分 ≥ 93）共 ${aPlusCount} 人，占 ${studentCount} 名打分学生的 ${Math.round((aPlusCount / studentCount) * 100)}%（超过 10%）；按表格说明需另附情况说明。`
    );
  }

  return [lines.join(""), issues];
}

function examineZdSeminarPoster(source, attachments = null) {
  const lines = splitLinesKeepEnds(source);
  const issues = [];
  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue("ZD-CHECK", 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  const meta = parseSimpleYamlMeta(lines, start);
  const pick = (...ks) => {
    for (const k of ks) {
      const v = meta[k.toLowerCase()];
      if (v !== undefined && v !== "") return v;
    }
    return "";
  };

  if (!pick("title", "报告题目", "题目")) {
    issue("ZD-HEAD", null, "未填写报告题目（title），导出海报主标题将留空。");
  }
  if (!pick("speaker", "报告人", "主讲人")) {
    issue("ZD-HEAD", null, "未填写报告人信息（speaker），导出海报报告人栏将留空。");
  }

  const hasAttachment = (name) => {
    if (!name) return true;
    const norm = String(name).trim().replace(/^assets\//i, "").replace(/^\.\//, "").toLowerCase();
    if (!attachments) return false;
    if (attachments instanceof Map) {
      if (attachments.has(norm)) return true;
      for (const [, f] of attachments.entries()) {
        if (String(f?.name || "").trim().toLowerCase() === norm) return true;
      }
      return false;
    }
    if (Array.isArray(attachments)) {
      return attachments.some((a) => String(a?.name || a?.key || "").trim().toLowerCase() === norm);
    }
    return false;
  };

  const avatar = pick("avatar", "头像");
  if (avatar && !["none", "false", "null", "无"].includes(avatar.toLowerCase()) && !hasAttachment(avatar)) {
    issue("ZD-AVATAR", null, `尚未上传头像附件「${avatar}」，当前将显示默认矢量头像占位图；如需隐藏头像框请将文首 avatar 留空。`);
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);
  const seen = [];
  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (masks.has(i)) continue;
    if (t.type === "heading_open" && t.tag === "h1") {
      const htitle = (tokens[j + 1]?.content || "").trim();
      const area = zdSeminarPosterSectionName(htitle);
      if ((area === "bio" || area === "abstract") && seen.includes(area)) {
        issue("ZD-CHECK", i + 1, "重复的海报栏目：" + htitle, null, "error");
      }
      seen.push(area);
    }
  }
  if (!seen.includes("bio") && !seen.includes("abstract")) {
    issue("ZD-BODY", null, "未发现「# 报告人简介」或「# 报告摘要」一级标题，海报正文将为空。");
  }

  return [lines.join(""), issues];
}

function examineCourseSyllabus(source) {
  const lines = splitLinesKeepEnds(source);
  const issues = [];
  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue("SYL-CHECK", 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  const meta = parseSimpleYamlMeta(lines, start);
  const pick = (...ks) => {
    for (const k of ks) {
      const v = meta[k.toLowerCase()];
      if (v !== undefined && v !== "") return v;
    }
    return "";
  };

  const missingCover = [];
  if (!pick("course-code", "course_code", "课程编号")) missingCover.push("课程编号");
  if (!pick("course-name", "course_name", "title", "课程名称")) missingCover.push("课程名称");
  if (!pick("unit", "department", "college", "开课院系", "开课单位")) missingCover.push("开课院系");
  if (missingCover.length) {
    issue("SYL-COVER", null, `封面信息未填全（导出时对应处将留空）：${missingCover.join("、")}`);
  }

  const parseNum = (v) => {
    if (v === undefined || v === null || String(v).trim() === "") return NaN;
    const m = String(v).trim().match(/^-?\d+(?:\.\d+)?/);
    return m ? Number(m[0]) : NaN;
  };

  const cTeachRaw = pick("credits-teaching", "credits_teaching", "课堂讲授学分");
  const cInRaw = pick("credits-in-practice", "credits_in_practice", "课内实践学分");
  const cOffRaw = pick("credits-off-practice", "credits_off_practice", "课外实践学分");
  const cTotalRaw = pick("credits", "total-credits", "学分", "总学分");
  const cTeach = cTeachRaw ? parseNum(cTeachRaw) : 0;
  const cIn = cInRaw ? parseNum(cInRaw) : 0;
  const cOff = cOffRaw ? parseNum(cOffRaw) : 0;
  const cTotal = parseNum(cTotalRaw);
  const hasAnySub = Boolean(cTeachRaw || cInRaw || cOffRaw);

  if (!cTotalRaw && !hasAnySub) {
    issue("SYL-INFO", null, "未填写课程学分（credits 或分项学分），第一部分将留空。");
  } else if (
    cTotalRaw &&
    hasAnySub &&
    Number.isFinite(cTotal) &&
    Number.isFinite(cTeach) &&
    Number.isFinite(cIn) &&
    Number.isFinite(cOff) &&
    Math.abs(cTeach + cIn + cOff - cTotal) > 0.01
  ) {
    const sumStr = Number((cTeach + cIn + cOff).toFixed(4)).toString();
    issue(
      "SYL-INFO",
      null,
      `学分拆分子项之和（${cTeach} + ${cIn} + ${cOff} = ${sumStr}）与总学分（${cTotal}）不一致，请核对。`
    );
  }

  const tHoursRaw = pick("total-hours", "total_hours", "hours", "总学时");
  const pHoursRaw = pick("practice-hours", "practice_hours", "课内实践学时", "实验学时");
  const tHours = parseNum(tHoursRaw);
  const pHours = pHoursRaw ? parseNum(pHoursRaw) : 0;
  if (!tHoursRaw) {
    issue("SYL-INFO", null, "未填写总学时（total-hours），第一部分将留空。");
  } else if (Number.isFinite(tHours) && Number.isFinite(pHours) && pHours > tHours) {
    issue("SYL-INFO", null, `课内实践学时（${pHours}）大于总学时（${tHours}），请核对。`);
  }

  if (!pick("course-nature", "course_nature", "nature", "课程性质")) {
    issue("SYL-INFO", null, "未填写课程性质（course-nature，须与培养方案保持一致）。");
  }

  const studentsVal =
    pick("students", "target-students", "target_students", "授课对象") ||
    (() => {
      const g = pick("student-grade", "grade");
      const m = pick("student-major", "major");
      return g || m ? `大${g} ${m}`.trim() : "";
    })();
  if (!studentsVal) {
    issue("SYL-INFO", null, "未填写授课对象（students），第一部分将留空。");
  } else if (/大\s*[1-4一二三四]/.test(studentsVal) && /大\s*[1-4]/.test(studentsVal)) {
    issue("SYL-INFO", null, `授课对象「${studentsVal}」使用了阿拉伯数字年级，官方模板要求填写中文大写（一、二、三、四）。`);
  }

  if (!pick("prerequisite", "prerequisites", "先修课程")) {
    issue("SYL-INFO", null, "未填写先修课程（prerequisite）；按官方模板要求，确实没有先修课程必须填写「无」。");
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);
  const seenH1 = new Set();
  const seenPart3Subs = new Set();
  let curH1 = "other";
  let obeObjCount = 0;
  let matrixObjCount = 0;
  let gradTableIdx = 0;

  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (t.type === "html_block") {
      issue("SYL-CHECK", i + 1, "包含网页标签代码，导出时可能无法显示，请改用普通文本或常规文档写法。", null, "error");
      continue;
    }

    if (t.type === "table_open") {
      const lineNo = start + t.map[0] + 1;
      let headers = [];
      const bodyRows = [];
      let inHead = false;
      let curRow = null;
      let k = j + 1;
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
      j = k;

      const nonEmptyRows = bodyRows.filter((r) => r.some((c) => c !== ""));
      if (curH1 === "objectives") {
        obeObjCount += nonEmptyRows.length;
      } else if (curH1 === "grading") {
        let pctSum = 0;
        let pctCount = 0;
        for (const row of nonEmptyRows) {
          const cellVal = row.length >= 3 ? row[2] : "";
          const pm = String(cellVal || "").match(/(\d+(?:\.\d+)?)\s*%?/);
          if (pm && String(cellVal).trim() !== "") {
            pctSum += Number(pm[1]);
            pctCount++;
          }
        }
        if (pctCount > 0 && Math.abs(pctSum - 100) > 0.01) {
          const sumStr = Number(pctSum.toFixed(2)).toString();
          issue("SYL-GRADING", lineNo, `考核方式成绩占比之和为 ${sumStr}%，按规范应等于 100%，请核对。`);
        }
      } else if (curH1 === "graduation") {
        gradTableIdx++;
        if (gradTableIdx === 1) {
          if (nonEmptyRows.length === 0) {
            issue("SYL-MATRIX", lineNo, "毕业要求指标点表为空，建议列出 1–3 项核心指标点。");
          } else if (nonEmptyRows.length > 3) {
            issue("SYL-MATRIX", lineNo, `当前毕业要求指标点共 ${nonEmptyRows.length} 项，官方模板备注要求列出 1–3 项核心毕业要求指标点。`);
          }
        } else if (gradTableIdx === 2) {
          matrixObjCount = nonEmptyRows.length;
          for (let ri = 0; ri < nonEmptyRows.length; ri++) {
            const row = nonEmptyRows[ri];
            for (let ci = 1; ci < row.length; ci++) {
              const v = String(row[ci] || "").trim().toUpperCase();
              if (v && v !== "H" && v !== "M" && v !== "L") {
                const colLbl = headers[ci] || `第 ${ci + 1} 列`;
                issue(
                  "SYL-MATRIX",
                  lineNo,
                  `支撑矩阵第 ${ri + 1} 行「${colLbl}」填写值「${row[ci]}」不规范，支持力度应填写 H、M 或 L。`
                );
              }
            }
          }
        }
      }
      continue;
    }

    if (masks.has(i)) continue;

    if (t.type === "heading_open") {
      const title = (tokens[j + 1]?.content || "").trim();
      const lvl = parseInt(t.tag.slice(1), 10);
      if (lvl === 1) {
        const sec = courseSyllabusSectionName(title);
        if (sec !== "other" && seenH1.has(sec)) {
          issue("SYL-CHECK", i + 1, `重复的课程教学大纲主章节：${title}`, null, "error");
        }
        curH1 = sec;
        if (sec !== "other") seenH1.add(sec);
      } else if (lvl === 2 && curH1 === "content") {
        const sub = courseSyllabusPart3SubName(title);
        if (sub !== "other") seenPart3Subs.add(sub);
      }
      continue;
    }

    if (t.type !== "inline" || j === 0 || tokens[j - 1].type !== "paragraph_open") continue;
    const children = t.children || [];
    if (children.some((x) => x.type !== "text" && x.type !== "softbreak")) continue;
    if (t.content.includes("$") || t.content.includes("\\") || t.content.includes("`")) continue;
    if (!["info", "content", "objectives", "grading", "graduation"].includes(curH1)) continue;

    for (let k = i; k < start + t.map[1]; k++) {
      if (masks.has(k)) continue;
      const line = lines[k].replace(/(?:\r\n|\r|\n)$/, "");
      const eol = lines[k].slice(line.length);
      if (/[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):/.test(line) || /^[ :!【]/.test(line)) continue;
      const changed = fixUnitLine(line);
      if (changed !== line) {
        issue("SYL-CONTENT", k + 1, line, changed, "fixed");
        lines[k] = changed + eol;
      }
    }
  }

  for (const [sec, label] of [
    ["info", "一、课程基本信息"],
    ["references", "二、阅读材料"],
    ["content", "三、教学内容与学习目标"],
    ["objectives", "四、教学目标"],
    ["outline", "五、教学进度"],
    ["grading", "六、考核方式"],
    ["graduation", "七、课程目标与毕业要求的支撑关系"],
  ]) {
    if (!seenH1.has(sec)) {
      issue("SYL-CHECK", null, `未发现一级标题「# ${label}」，对应章节将留空或仅显示标题框架。`);
    }
  }

  if (
    ((Number.isFinite(cIn) && cIn > 0) || (Number.isFinite(pHours) && pHours > 0)) &&
    !seenPart3Subs.has("in_practice")
  ) {
    issue("SYL-CONTENT", null, "文首填写了课内实践学分或学时，但第三部分未检测到「## 课内实践内容」子板块，请核对。");
  }
  if (Number.isFinite(cOff) && cOff > 0 && !seenPart3Subs.has("off_practice")) {
    issue("SYL-CONTENT", null, "文首填写了课外实践学分，但第三部分未检测到「## 课外实践内容」子板块，请核对。");
  }
  if (obeObjCount > 0 && matrixObjCount > 0 && obeObjCount !== matrixObjCount) {
    issue(
      "SYL-OBE",
      null,
      `第四部分课程目标共 ${obeObjCount} 条，与第七部分支撑矩阵行数（${matrixObjCount} 行）不一致，请核对。`
    );
  }

  return [lines.join(""), issues];
}

export function examine(source, docType = "thesis", attachments = null) {
  if (docType === "taskbook") return examineTaskbook(source);
  if (docType === "proposal") return examineProposal(source);
  if (docType === "guidance") return examineGuidance(source);
  if (docType === "midterm") return examineMidterm(source);
  if (docType === "advisor_review") return examineAdvisorReview(source);
  if (docType === "review") return examineReview(source);
  if (docType === "defense") return examineDefense(source);
  if (docType === "grade") return examineGrade(source);
  if (docType === "practice_report") return examinePracticeReport(source);
  if (docType === "honors_application") return examineHonorsApplication(source);
  if (docType === "grade_register") return examineGradeRegister(source);
  if (docType === "lecture_poster") return examineLecturePoster(source, attachments);
  if (docType === "zd_seminar_poster") return examineZdSeminarPoster(source, attachments);
  if (docType === "course_syllabus") return examineCourseSyllabus(source);
  if (docType !== "thesis") throw new Error("未知文档类型：" + String(docType));

  const lines = splitLinesKeepEnds(source);
  const issues = [];
  const levels = [];
  const seen = [];
  const keys = new Set();
  const manualRefs = [];
  let area = null;

  function issue(rule, line, oldVal, newVal = null, level = "review") {
    issues.push({ rule, line, before: oldVal, after: newVal, level });
  }

  const { start, closed } = parseFrontmatterBounds(lines);
  if (!closed) {
    issue("CHECK", 1, "文首信息栏缺少结束分隔线（---）", null, "error");
    return [source, issues];
  }

  for (let i = 1; i < Math.max(1, start - 1); i++) {
    if (/^\s/.test(lines[i])) continue;
    const yamlLine = lines[i].trim();
    if (/^keywords\s*:\s*\S+/i.test(yamlLine)) {
      keys.add("zh");
    } else if (/^keywords-en\s*:\s*\S+/i.test(yamlLine)) {
      keys.add("en");
    }
  }

  const { tokens, masks } = buildMasksAndTokens(lines, start);

  for (let j = 0; j < tokens.length; j++) {
    const t = tokens[j];
    if (!t.map) continue;
    const i = start + t.map[0];
    if (masks.has(i)) continue;

    if (t.type === "heading_open") {
      const title = (tokens[j + 1]?.content || "").trim();
      const n = parseInt(t.tag.slice(1), 10);
      const prevLevel = levels.length ? levels[levels.length - 1] : 0;
      if (n > 3 || n > prevLevel + 1) {
        issue("HEAD", i + 1, "请确认标题层级（论文模板最多支持三级标题）：" + title, null, "error");
      }
      levels.push(n);
      if (n === 1) {
        area = sectionName(title);
        if ((area === "zh" || area === "en" || area === "ref" || area === "ack") && seen.includes(area)) {
          issue("CHECK", i + 1, "重复分区：" + title, null, "error");
        }
        seen.push(area);
      }
      if (/^(?:第[一二三四五六七八九十\d]+[章节]|\d+(?:\.\d+)*[.、]?\s|附录\s*[A-Za-z0-9一二三四五六七八九十](?![a-z]))/.test(title)) {
        issue("HEAD", i + 1, "手工标题编号可能与自动编号重复：" + title, null, "error");
      }
      continue;
    }

    if (t.type !== "inline" || j === 0 || tokens[j - 1].type !== "paragraph_open") continue;

    if (area === "ref") {
      if (/https?:\/\/|\bdoi\s*:|\b10\.\d{4,9}\//i.test(t.content)) {
        issue("REF", i + 1, "文后发现 DOI/网址；核对是否为文章类型，不删除原始记录。");
      }
      const mRef = t.content.trim().match(/^(?:\\?\[(\d+)\\?\])\s*(.*)$/);
      if (mRef) {
        manualRefs.push(mRef[2] || t.content.trim());
      }
    }

    const children = t.children || [];
    for (const ch of children) {
      if (ch.type === "image") {
        const cap = (ch.content || (ch.children || []).map((x) => x.content || "").join("")).trim();
        if (cap && /[。．.!！？?；;：:,，、]$/.test(cap)) {
          issue("FIG", i + 1, `图题末尾不应加句末标点：「${cap}」`);
        }
      }
    }
    if (j >= 2 && tokens[j - 2].type === "table_close" && /^:\s*(.+)$/.test(t.content.trim())) {
      const tabCap = t.content.trim().replace(/^:\s*/, "").trim();
      if (tabCap && /[。．.!！？?；;：:,，、]$/.test(tabCap)) {
        issue("TAB", i + 1, `表题末尾不应加句末标点：「${tabCap}」`);
      }
    }

    if (children.some((x) => x.type !== "text" && x.type !== "softbreak")) continue;
    if (t.content.includes("$") || t.content.includes("\\") || t.content.includes("`")) continue;

    for (let k = i; k < start + t.map[1]; k++) {
      if (masks.has(k)) continue;
      const line = lines[k].replace(/(?:\r\n|\r|\n)$/, "");
      const eol = lines[k].slice(line.length);

      if (/[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):/.test(line)) continue;

      let nextLine = line;
      const m = LABEL.exec(line);
      if (m && (area === "zh" || area === "en")) {
        const [, label, space, value] = m;
        const normLabel = label.replace(/[【】:\s：]/g, "").toLowerCase();
        const zh = normLabel === "摘要" || normLabel === "关键词";
        if ((area === "zh") !== zh) continue;
        const keyword = normLabel === "关键词" || normLabel === "keywords";
        if (keyword) {
          keys.add(area);
          if (/[,，、()（）"“”]/.test(value)) {
            issue(zh ? "KZH" : "KEN", k + 1, "分隔符有歧义，请确认：" + value);
            continue;
          }
        }
        if (space !== " ") {
          nextLine = label + " " + value;
          issue("ABSLABEL", k + 1, line, nextLine, "fixed");
        }
        if (keyword && /[;；]$/.test(value.trimEnd())) {
          issue(zh ? "KZH" : "KEN", k + 1, "关键词列表以分号结尾，请确认是否缺词。");
        } else if (keyword) {
          const rule = zh ? "KZH" : "KEN";
          if (/[;；]\s*[;；]/.test(value)) {
            issue(rule, k + 1, "有空关键词，请确认：" + value);
          } else {
            const changed = label + " " + value.replace(/[ \t]*[;；][ \t]*/g, zh ? "；" : "; ");
            if (changed !== nextLine) {
              issue(rule, k + 1, nextLine, changed, "fixed");
              nextLine = changed;
            }
          }
        }
      } else if ((area === "body" || area === "zh" || area === "ack" || area === "appendix") && !/^[ :!【]/.test(line)) {
        const changed = fixUnitLine(line);
        if (changed !== line) {
          issue("UNIT", k + 1, line, changed, "fixed");
          nextLine = changed;
        }
      }
      lines[k] = nextLine + eol;
    }
  }

  if (!seen.includes("body")) {
    issue("CHECK", null, "缺少一级正文章标题。", null, "error");
  }
  for (const [a, name] of [["zh", "摘要"], ["en", "Abstract"], ["ack", "致谢"]]) {
    if (!seen.includes(a)) {
      issue("CHECK", null, "未发现独立一级标题：" + name);
    } else if ((a === "zh" || a === "en") && !keys.has(a)) {
      issue("CHECK", null, name + "：未识别关键词标签，请人工确认。");
    }
  }

  const sztuRank = { zh: 0, en: 1, body: 2, ref: 3, ack: 4, appendix: 5 };
  const altRank = { zh: 0, body: 1, ref: 2, ack: 3, en: 4, appendix: 5 };
  const isSorted = (arr) => arr.every((v, idx) => idx === 0 || arr[idx - 1] <= v);
  const sztuOk = isSorted(seen.map((s) => sztuRank[s]));
  const altOk = isSorted(seen.map((s) => altRank[s]));

  if (!(sztuOk || altOk)) {
    issue("CHECK", null, "本模板需要按中文摘要、Abstract、正文章、参考文献、致谢、附录排列（也兼容后置 Abstract）。", null, "error");
  } else if (altOk && !sztuOk && seen.includes("en")) {
    issue("CHECK", null, "检测到英文摘要位于致谢之后；导出深圳技术大学本科 PDF 时将按模板规范置于中文摘要之后、正文之前。");
  }

  if (seen.includes("ref")) {
    const foreignManual = manualRefs.filter((txt) => !/[\u4e00-\u9fff]/.test(txt)).length;
    if (manualRefs.length < 10 || foreignManual < 2) {
      issue("REF", null, `当前「参考文献」共 ${manualRefs.length} 篇（外文约 ${foreignManual} 篇）；按学校规范正式论文通常要求不少于 10 篇参考文献且外文不少于 2 篇。`);
    }
  }

  const outText = lines.join("");
  appendFigureHealthIssues(outText, docType, attachments, issues);
  return [outText, issues];
}

export function unifiedDiff(orig, fixed, fromName = "原稿", toName = "修订稿") {
  if (orig === fixed) return "";
  const a = orig.split(/\r?\n/);
  const b = fixed.split(/\r?\n/);
  const m = a.length;
  const n = b.length;

  // Compute line-level LCS via DP (fast for thesis-sized documents <= ~5000 lines, trim common prefix/suffix first)
  let p = 0;
  while (p < m && p < n && a[p] === b[p]) p++;
  let q = 0;
  while (q < (m - p) && q < (n - p) && a[m - 1 - q] === b[n - 1 - q]) q++;

  const aMid = a.slice(p, m - q);
  const bMid = b.slice(p, n - q);
  const ops = [];
  for (let i = 0; i < p; i++) ops.push([" ", i, i]);

  const am = aMid.length;
  const bn = bMid.length;
  if (am === 0 && bn > 0) {
    for (let j = 0; j < bn; j++) ops.push(["+", p, p + j]);
  } else if (bn === 0 && am > 0) {
    for (let i = 0; i < am; i++) ops.push(["-", p + i, p]);
  } else if (am * bn <= 2_500_000) {
    const dp = Array.from({ length: am + 1 }, () => new Int32Array(bn + 1));
    for (let i = am - 1; i >= 0; i--) {
      for (let j = bn - 1; j >= 0; j--) {
        dp[i][j] = aMid[i] === bMid[j] ? 1 + dp[i + 1][j + 1] : Math.max(dp[i + 1][j], dp[i][j + 1]);
      }
    }
    let i = 0;
    let j = 0;
    while (i < am && j < bn) {
      if (aMid[i] === bMid[j]) {
        ops.push([" ", p + i, p + j]);
        i++; j++;
      } else if (dp[i + 1][j] >= dp[i][j + 1]) {
        ops.push(["-", p + i, p + j]);
        i++;
      } else {
        ops.push(["+", p + i, p + j]);
        j++;
      }
    }
    while (i < am) { ops.push(["-", p + i, p + j]); i++; }
    while (j < bn) { ops.push(["+", p + i, p + j]); j++; }
  } else {
    for (let i = 0; i < am; i++) ops.push(["-", p + i, p]);
    for (let j = 0; j < bn; j++) ops.push(["+", p + am, p + j]);
  }
  for (let k = 0; k < q; k++) ops.push([" ", m - q + k, n - q + k]);

  // Group into hunks with 3 lines of context
  const hunks = [];
  const ctx = 3;
  let idx = 0;
  while (idx < ops.length) {
    if (ops[idx][0] === " ") {
      idx++;
      continue;
    }
    const startIdx = Math.max(0, idx - ctx);
    let endIdx = idx;
    let cleanRun = 0;
    while (endIdx < ops.length) {
      if (ops[endIdx][0] === " ") {
        cleanRun++;
        if (cleanRun > ctx * 2) {
          endIdx -= ctx;
          break;
        }
      } else {
        cleanRun = 0;
      }
      endIdx++;
    }
    endIdx = Math.min(ops.length, endIdx);
    const slice = ops.slice(startIdx, endIdx);
    let aStart = slice[0][1] + 1;
    let bStart = slice[0][2] + 1;
    let aCount = 0;
    let bCount = 0;
    const body = [];
    for (const [kind, ai, bi] of slice) {
      if (kind === " ") {
        aCount++; bCount++;
        body.push(" " + a[ai]);
      } else if (kind === "-") {
        aCount++;
        body.push("-" + a[ai]);
      } else {
        bCount++;
        body.push("+" + b[bi]);
      }
    }
    hunks.push(`@@ -${aStart},${aCount} +${bStart},${bCount} @@\n` + body.join("\n"));
    idx = endIdx;
  }
  if (!hunks.length) return "";
  return `--- ${fromName}\n+++ ${toName}\n` + hunks.join("\n") + "\n";
}
