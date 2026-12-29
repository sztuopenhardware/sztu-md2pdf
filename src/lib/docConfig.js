export const DOC_CONFIG = {
  taskbook: {
    label: "毕业论文（设计）任务书",
    defaultName: "02-202300102047-陈柏熹-任务书.md",
    fallbackBase: "任务书",
    rulesKey: "taskbook_rules",
    checkTitle: "任务书格式检查",
    rulesTitle: "深圳技术大学任务书模板格式说明",
    kicker: "深圳技术大学　/　本科毕业论文（设计）任务书",
    desc: "选择「1 任务书」后，导入或编辑任务书文稿，即可直接导出符合学校规范的标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）任务书模板 · 按官方模板排版",
    placeholder: "---\ntitle: 基于...\nyear: 2027\n---\n\n# 基本内容与要求\n\n在此输入任务书正文，或拖入文稿文件。",
  },
  proposal: {
    label: "毕业论文（设计）开题报告",
    defaultName: "03-202300102047-陈柏熹-开题报告.md",
    fallbackBase: "开题报告",
    rulesKey: "proposal_rules",
    checkTitle: "开题报告格式检查",
    rulesTitle: "深圳技术大学开题报告模板格式说明",
    kicker: "深圳技术大学　/　本科毕业论文（设计）开题报告",
    desc: "选择「2 开题报告」后，导入或编辑内容，即可一键导出签字栏独立成末页的标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）开题报告模板 · 按官方模板排版",
    placeholder: "---\ndoc-type: proposal\ntitle: 基于...\nauthor: 姓名\nstudent-id: \"202300000000\"\n---\n\n# 本选题的意义及国内外发展状况\n\n在此输入开题报告正文，或拖入文稿文件。",
  },
  guidance: {
    label: "指导过程记录表",
    defaultName: "04-202300102047-陈柏熹-指导过程记录表.md",
    fallbackBase: "指导过程记录表",
    rulesKey: "guidance_rules",
    checkTitle: "指导过程记录表格式检查",
    rulesTitle: "深圳技术大学指导过程记录表模板格式说明",
    kicker: "深圳技术大学　/　本科毕业论文（设计）指导过程记录表",
    desc: "支持表格或「## 日期」分条写法，自动补齐 5 行或跨页续排并重复表头，一键导出标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）指导过程记录表模板 · 按官方模板排版",
    placeholder: "---\ndoc-type: guidance\ntitle: 基于...\nauthor: 姓名\n---\n\n| 时间 | 讨论内容 | 指导教师签名 |\n|---|---|---|\n| 2027-01-10 | 讨论开题与方案设计。 | |",
  },
  midterm: {
    label: "中期检查表",
    defaultName: "05-202300102047-陈柏熹-中期检查表.md",
    fallbackBase: "中期检查表",
    rulesKey: "midterm_rules",
    checkTitle: "中期检查表格式检查",
    rulesTitle: "深圳技术大学中期检查表模板格式说明",
    kicker: "深圳技术大学　/　本科毕业论文（设计）中期检查表",
    desc: "选择「4 中期检查表」后，导入或编辑中期检查文稿，自动将教师勾选与签字栏独立排成末页并导出标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）中期检查表模板 · 按官方模板排版",
    placeholder: "---\ndoc-type: midterm\ntitle: 基于...\nauthor: 姓名\ndepartment: 学院\nmajor: 专业\nclass: 班级\nsupervisor: 导师\ncheck-date: \"2027年3月20日\"\n---\n\n# 目录和主要研究内容\n\n...",
  },
  thesis: {
    label: "毕业论文（设计）",
    defaultName: "示例论文.md",
    fallbackBase: "论文",
    rulesKey: "rules",
    checkTitle: "格式检查",
    rulesTitle: "深圳技术大学本科毕业论文（设计）模板格式说明",
    kicker: "深圳技术大学　/　毕业论文（设计）",
    desc: "按深圳技术大学本科毕业论文规范一键排版，所见即所得，轻松导出标准 PDF。",
    footer: "深圳技术大学本科毕业论文规范模板",
    placeholder: "# 绪论\n\n在此输入正文，或拖入文稿文件。",
  },
  advisor_review: {
    label: "指导教师评审表",
    defaultName: "05-202300102047-陈柏熹-指导教师评审表.md",
    fallbackBase: "指导教师评审表",
    rulesKey: "advisor_review_rules",
    checkTitle: "指导教师评审表格式检查",
    rulesTitle: "深圳技术大学指导教师评审表模板格式说明",
    kicker: "深圳技术大学　/　本科毕业论文（设计）指导教师评审表",
    desc: "选择「5 指导教师评审表」后，导入或编辑评审表文稿，直接导出符合学校规范的标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）指导教师评审表模板 · 按官方模板排版",
    placeholder: "---\ndoc-type: advisor_review\ndepartment: 学院\nmajor: 专业\ntitle: 基于...\nauthor: 姓名\nstudent-id: \"202300000000\"\nsupervisor: [导师, 职称]\n---\n\n# 指导教师评语\n\n...",
  },
  review: {
    label: "评阅人评审表",
    defaultName: "06-202300102047-陈柏熹-评阅人评审表.md",
    fallbackBase: "评阅人评审表",
    rulesKey: "review_rules",
    checkTitle: "评阅人评审表格式检查",
    rulesTitle: "深圳技术大学评阅人评审表模板格式说明",
    kicker: "深圳技术大学　/　本科毕业论文（设计）评阅人评审表",
    desc: "选择「6 评阅人评审表」后，导入或编辑评审表文稿，直接导出符合学校规范的标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）评阅人评审表模板 · 按官方模板排版",
    placeholder: "---\ndoc-type: review\ndepartment: 学院\nmajor: 专业\ntitle: 基于...\nauthor: 姓名\nstudent-id: \"202300000000\"\n---\n\n# 评阅教师评语\n\n...",
  },
  defense: {
    label: "答辩记录表",
    defaultName: "07-202300102047-陈柏熹-答辩记录表.md",
    fallbackBase: "答辩记录表",
    rulesKey: "defense_rules",
    checkTitle: "答辩记录表格式检查",
    rulesTitle: "深圳技术大学答辩记录表模板格式说明",
    kicker: "深圳技术大学　/　本科毕业论文（设计）答辩记录表",
    desc: "选择「7 答辩记录表」后，导入或编辑答辩记录文稿，直接导出符合学校规范的标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）答辩记录表模板 · 按官方模板排版",
    placeholder: "---\ndoc-type: defense\ndefense-date: \"2027年5月18日\"\ndefense-place: C4教学楼 302室\ntitle: 基于...\n---\n\n# 答辩问题及回答\n\n1. **问：**...\n\n   答：...",
  },
  grade: {
    label: "成绩考核表",
    defaultName: "08-202300102047-陈柏熹-成绩考核表.md",
    fallbackBase: "成绩考核表",
    rulesKey: "grade_rules",
    checkTitle: "成绩考核表格式检查",
    rulesTitle: "深圳技术大学成绩考核表模板格式说明",
    kicker: "深圳技术大学　/　本科毕业论文（设计）成绩考核表",
    desc: "选择「8 成绩考核表」后，导入或编辑成绩考核表文稿，直接导出符合学校规范的标准 PDF。",
    footer: "深圳技术大学本科毕业论文（设计）成绩考核表模板 · 按官方模板排版",
    placeholder: "---\ndoc-type: grade\ndepartment: 学院\nmajor: 专业\ntitle: 基于...\nauthor: 姓名\nstudent-id: \"202300000000\"\nfinal-score: \"91\"\n---\n\n# 答辩小组意见\n\n...",
  },
  practice_report: {
    label: "实践课程报告",
    defaultName: "实践课程报告.md",
    fallbackBase: "实践课程报告",
    rulesKey: "practice_report_rules",
    checkTitle: "实践课程报告格式检查",
    rulesTitle: "深圳技术大学实践课程报告模板格式说明",
    kicker: "深圳技术大学　/　实践课程报告",
    desc: "导入文稿或直接编辑下方结构模板，一键生成含标准封面、自动目录、论文规范正文与教师批阅末页的标准 A4 PDF。",
    footer: "深圳技术大学实践课程报告模板 · 封面与批阅末页按官方模板排版 · 正文沿用本科毕业论文规范",
    placeholder: "---\ndoc-type: practice_report\ncourse-name: 工程项目实践\ncourse-code: SG00000\nproject-name: 实践项目名称\ninstructor: 指导教师\nstudent-name: 姓名\nstudent-id: \"2022000000\"\nclass-name: 班级名称\npractice-location: 实践地点\npractice-time: 2026.03.01-2026.06.20\nsubmit-date: 2026年6月25日\n---\n\n# 项目背景与任务目标\n\n请在此撰写正文内容...",
  },
  honors_application: {
    label: "优等成绩申请表",
    defaultName: "附件4-优等成绩申请表.md",
    fallbackBase: "优等成绩申请表",
    rulesKey: "honors_application_rules",
    checkTitle: "优等成绩申请表格式检查",
    rulesTitle: "深圳技术大学优等成绩申请表说明",
    kicker: "深圳技术大学　/　优等成绩申请表",
    desc: "按「附件4-优等成绩申请表.docx」8 列结构排版，自动计算累计学时与纯矢量勾选框；第 1 页为项目题目至指导教师意见，第 2 页固定为成绩评定小组意见与官方「填表说明」（共 2 页）。",
    footer: "深圳技术大学优等成绩申请表模板 · 第 2 页固定包含成绩评定小组意见与填表说明",
    placeholder: "---\ndoc-type: honors_application\ncourse-name: 工程项目实践\nproject-title: 项目题目\ntopic-source: 教师自拟\ncourse-code: SG00443\ninstructor: 指导教师\nstudent-name: 姓名\nstudent-id: \"202400000000\"\nphone: \"13800000000\"\nguidance-hours: 18\nindependent-hours: 54\n---\n\n# 工程项目设计内容和要求\n\n...",
  },
  grade_register: {
    label: "成绩登记表",
    defaultName: "附件5-成绩登记表.md",
    fallbackBase: "成绩登记表",
    rulesKey: "grade_register_rules",
    checkTitle: "成绩登记表格式检查",
    rulesTitle: "深圳技术大学成绩登记表说明",
    kicker: "深圳技术大学　/　成绩登记表",
    desc: "按官方附件 5 结构排版，自动按课程模板权重计算总分（通用 9 列 20%/50%/30%，SG04027 自动切 10 列 20%/40%/30%/10%）、统计授课人数，并附纯矢量绩点对照表。",
    footer: "深圳技术大学成绩登记表模板 · 按官方附件 5 排版 · 支持多页自动重复表头",
    placeholder: "---\ndoc-type: grade_register\ntitle: 《工程项目实践》成绩登记表\nsemester: 2025-2026-2\ndepartment: 中德智能制造学院\ninstructor: 任课教师\ntarget-students: 2024级电子科学与技术\ncourse-code: SG00325\ncourse-name: 《工程项目实践Ⅱ》\ncourse-nature: 实践\ncredits: \"2\"\nhours: \"36\"\n---\n\n# 学生成绩明细\n\n| 学号 | 姓名 | 班级 | 平时表现 | 项目完成情况 | 撰写报告 | 总分 | 备注 |\n|---|---|---|---|---|---|---|---|\n| 202400101001 | 张三 | 24电子1班 | 95 | 85 | 80 | | A |",
  },
  lecture_poster: {
    label: "名师进中学海报",
    defaultName: "深圳技术大学讲座海报.md",
    fallbackBase: "讲座海报",
    rulesKey: "lecture_poster_rules",
    checkTitle: "海报格式检查",
    rulesTitle: "深圳技术大学讲座海报模板说明",
    kicker: "深圳技术大学　/　名师进中学海报",
    desc: "编辑左侧文稿并在附件中上传主讲人头像或自定义二维码，右侧等比实时预览，一键导出单页纵向 A3（297mm × 420mm）矢量 PDF。",
    footer: "深圳技术大学讲座海报模板 · 默认内置 MiSans 字体 · 全矢量深蓝紫版式 · 导出单页 A3 竖版 PDF",
    placeholder: "---\ndoc-type: lecture_poster\nseries: 名师进中学\ntitle-label: 讲座主题：\ntitle: 讲座题目\ndate: 2026/11/17\ntime: 15:30—17:30\nvenue: 报告厅\nspeaker: 主讲人姓名\nspeaker-title: 主讲人单位与职称\navatar: speaker.jpg\nshow-footer: true\n---\n\n# 主讲人简介\n\n请在此填写主讲人简介...\n\n# 讲座摘要\n\n请在此填写讲座摘要...",
  },
  zd_seminar_poster: {
    label: "中德邀请学术报告",
    defaultName: "中德智能制造学院邀请学术报告海报.md",
    fallbackBase: "中德邀请学术报告",
    rulesKey: "zd_seminar_poster_rules",
    checkTitle: "海报格式检查",
    rulesTitle: "中德智能制造学院邀请学术报告海报说明",
    kicker: "深圳技术大学　/　中德邀请学术报告",
    desc: "编辑左侧文稿并在附件中上传主讲人头像，右侧真排版实时预览，一键导出双纯矢量校院徽与蓝绿波浪底图的单页纵向 A3（297mm × 420mm）PDF。",
    footer: "中德智能制造学院邀请学术报告海报模板 · 默认内置 MiSans 字体 · 纯矢量校院徽与波浪底图 · 导出单页 A3 竖版 PDF",
    placeholder: "---\ndoc-type: zd_seminar_poster\norg-line1: 广东省高校先进MEMS传感器芯片工程技术研究中心\ndepartment: 电子科学与技术系\nseries-zh: 邀请学术报告\nseries-en: Invited Seminar\ntitle: \"报告题目第一行\\n报告题目第二行\"\nspeaker: 主讲人姓名，单位与职称\ntime: 2026年5月29日（星期五）14:30-16:30\nvenue: 深圳技术大学中德智能制造学院502会议室\navatar: speaker.jpg\n---\n\n# 报告人简介\n\n请在此填写报告人简介...\n\n# 报告摘要\n\n请在此填写报告摘要...",
  },
  course_syllabus: {
    label: "课程教学大纲",
    defaultName: "附件1-课程教学大纲.md",
    fallbackBase: "课程教学大纲",
    rulesKey: "course_syllabus_rules",
    checkTitle: "课程教学大纲格式检查",
    rulesTitle: "深圳技术大学课程教学大纲模板说明",
    kicker: "深圳技术大学　/　课程教学大纲",
    desc: "按官方「附件1 课程教学大纲（Course Syllabus）」排版：封面无页码且自动移除空白页，正文自第 1 页起居中编页码，第三部分子板块按需自动顺延编号，第四/六部分表格自动纵向合并。",
    footer: "深圳技术大学课程教学大纲模板 · 按官方最新模板规范化排版 · 导出标准 A4 PDF",
    placeholder: "---\ndoc-type: course_syllabus\ncourse-code: SG00000\ncourse-name: 课程名称\ncourse-name-en: Course Name\nunit: 开课学院\ndraft: \"\"\nreview: \"\"\napproval: \"\"\ndraft-date: \"2026年12月30日\"\ncredits: \"2\"\ncredits-teaching: \"2\"\ncredits-in-practice: \"0\"\ncredits-off-practice: \"0\"\ntotal-hours: \"32\"\npractice-hours: \"0\"\ncourse-nature: 专业必修课\nstudents: 大二 电子科学与技术专业\nprerequisite: 无\n---\n\n# 一、课程基本信息\n\n## 课程中英文简介\n\n...",
  },
};

export const isPosterDocType = (t) => t === "lecture_poster" || t === "zd_seminar_poster";

export const DOC_ORDER = [
  "taskbook",
  "proposal",
  "guidance",
  "midterm",
  "advisor_review",
  "review",
  "defense",
  "grade",
  "thesis",
];

export const REPORT_DOC_ORDER = ["practice_report", "honors_application", "grade_register"];

export const POSTER_DOC_ORDER = ["lecture_poster", "zd_seminar_poster"];

export const TEACHING_DOC_ORDER = ["course_syllabus"];

export const DOC_OPTION_LABELS = {
  taskbook: "1 任务书",
  proposal: "2 开题报告",
  guidance: "3 指导过程记录表",
  midterm: "4 中期检查表",
  advisor_review: "5 指导教师评审表",
  review: "6 评阅人评审表",
  defense: "7 答辩记录表",
  grade: "8 成绩考核表",
  thesis: "9 毕业论文（设计）",
  practice_report: "1 实践课程报告",
  honors_application: "2 优等成绩申请表",
  grade_register: "3 成绩登记表",
  lecture_poster: "1 名师进中学海报",
  zd_seminar_poster: "2 中德邀请学术报告",
  course_syllabus: "1 课程教学大纲",
};

export const DOC_TYPE_ALIASES = {
  taskbook: "taskbook",
  "任务书": "taskbook",
  proposal: "proposal",
  "开题报告": "proposal",
  guidance: "guidance",
  "指导过程记录表": "guidance",
  "指导过程": "guidance",
  "指导记录": "guidance",
  midterm: "midterm",
  "中期检查表": "midterm",
  "中期检查": "midterm",
  advisor_review: "advisor_review",
  "advisor-review": "advisor_review",
  advisor: "advisor_review",
  "指导教师评审表": "advisor_review",
  "指导老师评审表": "advisor_review",
  "导师评审表": "advisor_review",
  thesis: "thesis",
  "论文": "thesis",
  "本科毕业论文": "thesis",
  "毕业论文": "thesis",
  "毕业论文（设计）": "thesis",
  "毕业论文(设计)": "thesis",
  review: "review",
  "评阅人评审表": "review",
  "评阅评审表": "review",
  "评阅表": "review",
  defense: "defense",
  "答辩记录表": "defense",
  "答辩记录": "defense",
  grade: "grade",
  "成绩考核表": "grade",
  "成绩表": "grade",
  practice_report: "practice_report",
  "practice-report": "practice_report",
  "实践课程报告": "practice_report",
  "实践报告": "practice_report",
  "课程报告": "practice_report",
  "项目报告": "practice_report",
  honors_application: "honors_application",
  "honors-application": "honors_application",
  honors: "honors_application",
  "优等成绩申请表": "honors_application",
  "优等成绩": "honors_application",
  "优秀成绩申请表": "honors_application",
  grade_register: "grade_register",
  "grade-register": "grade_register",
  "成绩登记表": "grade_register",
  "工程项目实践成绩登记表": "grade_register",
  "课程成绩登记表": "grade_register",
  lecture_poster: "lecture_poster",
  "lecture-poster": "lecture_poster",
  poster: "lecture_poster",
  "讲座海报": "lecture_poster",
  "名师进中学海报": "lecture_poster",
  zd_seminar_poster: "zd_seminar_poster",
  "zd-seminar-poster": "zd_seminar_poster",
  zd_seminar: "zd_seminar_poster",
  "中德邀请学术报告": "zd_seminar_poster",
  "中德学术报告": "zd_seminar_poster",
  "邀请学术报告": "zd_seminar_poster",
  "学术报告海报": "zd_seminar_poster",
  "活动海报": "lecture_poster",
  "海报": "lecture_poster",
  course_syllabus: "course_syllabus",
  "course-syllabus": "course_syllabus",
  syllabus: "course_syllabus",
  "课程教学大纲": "course_syllabus",
  "教学大纲": "course_syllabus",
  "课程大纲": "course_syllabus",
};

export function detectExplicitDocType(txt) {
  const m = txt.match(/^\ufeff?---\r?\n([\s\S]*?)\r?\n(?:---|\.\.\.)(?:\r?\n|$)/);
  if (!m) return null;
  const dm = m[1].match(/^(?:doc-type|doc_type|type)\s*:\s*(.+)$/im);
  if (!dm) return null;
  const v = dm[1].trim().replace(/^["']|["']$/g, "").toLowerCase();
  return DOC_TYPE_ALIASES[v] || null;
}

export const escapeHtml = (s) =>
  String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));

export function getPaperCSS(dark = false) {
  if (dark) {
    return (
      'body{color:#d4d8e8;background:#141518;margin:0;padding:25px clamp(18px,4vw,55px) 55px;font:16px/1.8 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;overflow-wrap:anywhere}' +
      "h1,h2,h3,h4{color:#F3F5FF;line-height:1.35;margin:1.1em 0 .45em}h1{font-size:24px}h2{font-size:20px}h3{font-size:17px}" +
      ".paper-title{color:#F3F5FF;font-weight:700;font-size:27px;margin:0 0 20px;border-bottom:1px solid rgba(255,255,255,.1);padding-bottom:14px}" +
      ".tb-meta-card{background:#1d1f24;border:1px solid rgba(255,255,255,.1);border-radius:12px;padding:14px 16px;margin:0 0 20px;font-size:14px;line-height:1.65}" +
      ".tb-meta-head{font-weight:700;color:#6E8FFB;margin-bottom:8px;font-size:15px}" +
      ".tb-meta-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px}.tb-meta-full{grid-column:1 / -1}" +
      ".unlinked{color:#FFB273;background:rgba(255,165,92,.15);padding:3px 6px;border-radius:4px}p{margin:.65em 0}" +
      "table{border-collapse:collapse;margin:1em auto}th,td{border-bottom:1px solid rgba(255,255,255,.1);padding:5px 12px}th{border-top:2px solid #6E8FFB;color:#F3F5FF}" +
      ".syl-merged-table th,.syl-merged-table td{border:1px solid rgba(255,255,255,.18);vertical-align:middle}.syl-merged-table th{border-top:1px solid rgba(255,255,255,.22);background:rgba(110,143,251,.08)}" +
      "pre{background:#1d1f24;color:#ECEEF8;white-space:pre-wrap;padding:12px;border-radius:8px}code{font-size:.9em;background:#1d1f24;color:#ECEEF8;padding:1px 4px;border-radius:4px}" +
      "figure{text-align:center;margin:1.1em 0}img,math{max-width:100%}" +
      "figure.fig-sized img{width:var(--fig-w,80%);max-width:100%;height:auto;display:inline-block;border-radius:4px}" +
      "figure.fig-interactive{position:relative;padding:10px 12px 9px;border-radius:10px;border:1.5px solid transparent;cursor:pointer;transition:border-color .15s,background .15s,box-shadow .15s}" +
      "figure.fig-interactive:hover{border-color:rgba(110,143,251,.45);background:rgba(110,143,251,.06)}" +
      "figure.fig-interactive.fig-custom{border-color:rgba(110,143,251,.28);border-style:dashed}" +
      "figure.fig-interactive.fig-selected{border-color:#6E8FFB;border-style:solid;background:rgba(110,143,251,.12);box-shadow:0 0 0 3px rgba(110,143,251,.18)}" +
      "figcaption,caption{color:#9AA0C2;font-size:13.5px;line-height:1.55;margin-top:6px}" +
      ".fig-num{font-weight:600;color:#CBD0E6;margin-right:.7em}.fig-cap-empty{opacity:.7}" +
      ".fig-meta{display:inline-block;margin-top:5px;padding:1px 8px;border-radius:999px;font-size:11.5px;line-height:1.6;border:1px solid rgba(255,255,255,.12);background:rgba(255,255,255,.04);color:#9AA0C2}" +
      ".fig-meta-ok{color:#6EE7B7;border-color:rgba(110,231,183,.28);background:rgba(16,185,129,.12)}" +
      ".fig-meta-warn{color:#FCD34D;border-color:rgba(252,211,77,.3);background:rgba(245,158,11,.13)}" +
      ".fig-meta-error{color:#FCA5A5;border-color:rgba(252,165,165,.32);background:rgba(239,68,68,.15)}" +
      ".fig-grid{width:var(--grp-w,96%);max-width:100%;margin:0 auto;display:flex;flex-direction:column;gap:8px}" +
      ".fig-row{display:flex;align-items:flex-start;justify-content:center;gap:12px}" +
      ".fig-cell{width:var(--cell-w,48%);min-width:0;display:flex;flex-direction:column;align-items:center}" +
      ".fig-cell img{width:100%;height:auto;border-radius:4px}" +
      ".fig-subcap{font-size:13px;color:#9AA0C2;margin-top:4px;line-height:1.45}" +
      ".fig-ref{color:#8AA4FC;font-weight:600;cursor:pointer;border-bottom:1px dashed rgba(138,164,252,.5)}" +
      ".fig-ref:hover{color:#BAC8FF;border-bottom-style:solid}" +
      ".fig-ref-broken{color:#FCA5A5;background:rgba(239,68,68,.14);padding:0 4px;border-radius:4px;border-bottom:1px solid rgba(252,165,165,.5)}" +
      "blockquote{border-left:3px solid #6E8FFB;padding-left:14px;color:#9AA0C2}.math-block{overflow-x:auto;padding:4px 0;text-align:center}"
    );
  }
  return (
    'body{color:#333752;background:#fff;margin:0;padding:25px clamp(18px,4vw,55px) 55px;font:16px/1.8 "Microsoft YaHei","PingFang SC",system-ui,sans-serif;overflow-wrap:anywhere}' +
    "h1,h2,h3,h4{color:#00054B;line-height:1.35;margin:1.1em 0 .45em}h1{font-size:24px}h2{font-size:20px}h3{font-size:17px}" +
    ".paper-title{color:#00054B;font-weight:700;font-size:27px;margin:0 0 20px;border-bottom:1px solid #E6E9F4;padding-bottom:14px}" +
    ".tb-meta-card{background:#F8F9FC;border:1px solid #E6E9F4;border-radius:12px;padding:14px 16px;margin:0 0 20px;font-size:14px;line-height:1.65}" +
    ".tb-meta-head{font-weight:700;color:#4A74FB;margin-bottom:8px;font-size:15px}" +
    ".tb-meta-grid{display:grid;grid-template-columns:repeat(2,minmax(0,1fr));gap:4px 14px}.tb-meta-full{grid-column:1 / -1}" +
    ".unlinked{color:#C45A1A;background:#FFF5EB;padding:3px 6px;border-radius:4px}p{margin:.65em 0}" +
    "table{border-collapse:collapse;margin:1em auto}th,td{border-bottom:1px solid #E6E9F4;padding:5px 12px}th{border-top:2px solid #4A74FB;color:#00054B}" +
    ".syl-merged-table th,.syl-merged-table td{border:1px solid #CBD5E1;vertical-align:middle}.syl-merged-table th{border-top:1px solid #CBD5E1;background:#F1F5F9}" +
    "pre{background:#F5F6FA;color:#131523;white-space:pre-wrap;padding:12px;border-radius:8px}code{font-size:.9em;background:#F5F6FA;color:#131523;padding:1px 4px;border-radius:4px}" +
    "figure{text-align:center;margin:1.1em 0}img,math{max-width:100%}" +
    "figure.fig-sized img{width:var(--fig-w,80%);max-width:100%;height:auto;display:inline-block;border-radius:4px}" +
    "figure.fig-interactive{position:relative;padding:10px 12px 9px;border-radius:10px;border:1.5px solid transparent;cursor:pointer;transition:border-color .15s,background .15s,box-shadow .15s}" +
    "figure.fig-interactive:hover{border-color:#B8C9FB;background:#F5F8FF}" +
    "figure.fig-interactive.fig-custom{border-color:#C7D6FE;border-style:dashed}" +
    "figure.fig-interactive.fig-selected{border-color:#4A74FB;border-style:solid;background:#EEF2FF;box-shadow:0 0 0 3px rgba(74,116,251,.14)}" +
    "figcaption,caption{color:#5A6082;font-size:13.5px;line-height:1.55;margin-top:6px}" +
    ".fig-num{font-weight:600;color:#131523;margin-right:.7em}.fig-cap-empty{opacity:.7}" +
    ".fig-meta{display:inline-block;margin-top:5px;padding:1px 8px;border-radius:999px;font-size:11.5px;line-height:1.6;border:1px solid #E6E9F4;background:#F8F9FC;color:#72759C}" +
    ".fig-meta-ok{color:#0F766E;border-color:#99F6E4;background:#F0FDFA}" +
    ".fig-meta-warn{color:#B45309;border-color:#FDE68A;background:#FFFBEB}" +
    ".fig-meta-error{color:#B91C1C;border-color:#FECACA;background:#FEF2F2}" +
    ".fig-grid{width:var(--grp-w,96%);max-width:100%;margin:0 auto;display:flex;flex-direction:column;gap:8px}" +
    ".fig-row{display:flex;align-items:flex-start;justify-content:center;gap:12px}" +
    ".fig-cell{width:var(--cell-w,48%);min-width:0;display:flex;flex-direction:column;align-items:center}" +
    ".fig-cell img{width:100%;height:auto;border-radius:4px}" +
    ".fig-subcap{font-size:13px;color:#5A6082;margin-top:4px;line-height:1.45}" +
    ".fig-ref{color:#3660EA;font-weight:600;cursor:pointer;border-bottom:1px dashed rgba(54,96,234,.45)}" +
    ".fig-ref:hover{color:#1D4ED8;border-bottom-style:solid}" +
    ".fig-ref-broken{color:#B91C1C;background:#FEF2F2;padding:0 4px;border-radius:4px;border-bottom:1px solid #FCA5A5}" +
    "blockquote{border-left:3px solid #4A74FB;padding-left:14px;color:#565D64}.math-block{overflow-x:auto;padding:4px 0;text-align:center}"
  );
}

export const paperCSS = getPaperCSS(false);

function renderTaskbookCard(m) {
  if (!m) return "";
  const val = (v) => (v ? escapeHtml(v) : '<span class="muted">（未填）</span>');
  const nature = m["topic-nature"] || "未勾选";
  const sourceBase = m["topic-source"] || "未勾选";
  const vlevel = m["topic-vertical-level"];
  const detail = m["topic-source-detail"];
  const sourceExtra = [vlevel, detail].filter(Boolean).map(escapeHtml).join("：");
  const sourceText = `${escapeHtml(sourceBase)}${sourceExtra ? `（${sourceExtra}）` : ""}`;
  const origin = m["topic-origin"] || "未勾选";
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
    `<div><strong>选题性质：</strong>${escapeHtml(nature)}</div>` +
    `<div><strong>选题来源：</strong>${sourceText}</div>` +
    `<div class="tb-meta-full"><strong>题目拟定方式：</strong>${escapeHtml(origin)}</div>` +
    "</div></div>"
  );
}

function renderProposalCard(m) {
  if (!m) return "";
  const val = (v) => (v ? escapeHtml(v) : '<span class="muted">（未填）</span>');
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

function renderFormCard(type, m) {
  if (!m) return "";
  const val = (v) => (v ? escapeHtml(v) : '<span class="muted">（未填）</span>');
  const full = (lbl, v) => `<div class="tb-meta-full"><strong>${lbl}：</strong>${val(v)}</div>`;
  const cell = (lbl, v) => `<div><strong>${lbl}：</strong>${val(v)}</div>`;
  const wrap = (title, items) =>
    `<div class="tb-meta-card"><div class="tb-meta-head">${title}</div><div class="tb-meta-grid">${items.join("")}</div></div>`;

  if (type === "guidance") {
    return wrap("指导过程记录表表头预览", [full("题目", m["title-single"]), full("学生姓名", m.author)]);
  }
  if (type === "midterm") {
    const chk = (v) => (v ? escapeHtml(v) : "未勾选");
    return wrap("中期检查表与教师勾选预览", [
      full("论文题目", m["title-single"]),
      cell("学生姓名", m.author),
      cell("学院", m.department),
      cell("专业", m.major),
      cell("班级", m["class-name"]),
      cell("指导教师", m.supervisor),
      cell("中期检查时间", m["check-date"]),
      cell("进展情况", chk(m.progress)),
      cell("认真程度", chk(m.attitude)),
      cell("文献能力", chk(m.literature)),
      cell("中期质量", chk(m.quality)),
      cell("方向更改", chk(m["direction-changed"])),
      cell("按期完成", chk(m["on-schedule"])),
    ]);
  }
  if (type === "advisor_review") {
    return wrap("指导教师评审表表头预览", [
      cell("学院", m.department),
      cell("专业", m.major),
      full("论文（设计）题目", m["title-single"]),
      cell("姓名", m.author),
      cell("学号", m["student-id"]),
      cell("指导教师姓名", m.supervisor),
      cell("职称", m["supervisor-title"]),
      full("建议成绩", m["suggested-score"]),
    ]);
  }
  if (type === "review") {
    return wrap("评阅人评审表表头预览", [
      cell("学院", m.department),
      cell("专业", m.major),
      full("论文（设计）题目", m["title-single"]),
      cell("姓名", m.author),
      cell("学号", m["student-id"]),
      cell("评阅教师", m.reviewer),
      cell("职称", m["reviewer-title"]),
      full("建议成绩", m["suggested-score"]),
    ]);
  }
  if (type === "defense") {
    const sup = [m.supervisor, m["supervisor-title"]].filter(Boolean).join(" / ");
    const dfDate =
      m["defense-year"] && m["defense-month"] && m["defense-day"]
        ? `${m["defense-year"]}年${m["defense-month"]}月${m["defense-day"]}日`
        : "";
    return wrap("答辩记录表表头预览", [
      cell("答辩日期", dfDate),
      cell("答辩时间", m["defense-time"]),
      cell("地点", m["defense-place"]),
      full("题目", m["title-single"]),
      cell("指导教师", sup),
      cell("学生姓名", m.author),
      cell("专业", m.major),
      cell("学号", m["student-id"]),
      full("答辩小组成员", m["committee-members"]),
    ]);
  }
  if (type === "grade") {
    return wrap("成绩考核表表头预览", [
      cell("学院", m.department),
      cell("专业", m.major),
      full("论文（设计）题目", m["title-single"]),
      cell("姓名", m.author),
      cell("学号", m["student-id"]),
      full("毕业论文（设计）成绩", m["final-score"]),
    ]);
  }
  if (type === "practice_report") {
    return wrap("实践课程报告封面信息预览", [
      cell("课程名称", m["course-name"]),
      cell("课程编号", m["course-code"]),
      full("项目名称", m["project-name"]),
      cell("任课教师", m.instructor),
      cell("班级", m["class-name"]),
      cell("学生姓名", m["student-name"]),
      cell("学号", m["student-id"]),
      cell("报告/实践地点", m["practice-location"]),
      cell("报告/实践时间", m["practice-time"]),
      full("提交时间", m["submit-date"]),
      full("末页成绩评定", m["eval-template-label"] || "通用 4 列（平时20% / 完成50% / 报告30%）"),
    ]);
  }
  if (type === "honors_application") {
    const srcText = m["topic-source"]
      ? `${m["topic-source"]}${m["topic-source-detail"] ? `（${m["topic-source-detail"]}）` : ""}`
      : "";
    return wrap("优等成绩申请表信息预览", [
      full("课程名称", m["course-name"]),
      full("项目题目", m["project-title"]),
      full("题目来源", srcText),
      cell("课程编号", m["course-code"]),
      cell("指导教师", m.instructor),
      cell("学生姓名", m["student-name"]),
      cell("学号", m["student-id"]),
      cell("电话", m.phone),
      cell("教师指导学时", m["guidance-hours"]),
      cell("独立工作学时", m["independent-hours"]),
      cell("累计时间", m["total-hours"] ? `${m["total-hours"]} 学时` : ""),
      cell("项目难度系数", m.difficulty),
      cell("学生贡献度", m.contribution),
    ]);
  }
  if (type === "grade_register") {
    return wrap("成绩登记表课程信息预览", [
      full("表题", m.title),
      cell("开课学期", m.semester),
      cell("开课单位", m.department),
      cell("任课教师", m.instructor),
      cell("开课对象", m["target-students"]),
      cell("授课人数", m["student-count"] || "（自动统计表格行数）"),
      cell("课程编号", m["course-code"]),
      cell("课程名称", m["course-name"]),
      cell("课程性质", m["course-nature"]),
      cell("学分 / 学时", [m.credits && `${m.credits} 学分`, m.hours && `${m.hours} 学时`].filter(Boolean).join(" / ")),
      cell("显示示例行", m["show-example-row"] ? "是" : "否"),
      cell("最少学生行数", String(m["min-rows"] || 5)),
      full("登记表模板", m["register-template-label"] || "通用 9 列（平时20% / 完成50% / 报告30%）"),
    ]);
  }
  if (type === "course_syllabus") {
    const creditDetail = `总 ${m.credits || "（未填）"}（讲授 ${m["credits-teaching"] || 0} / 课内实践 ${m["credits-in-practice"] || 0} / 课外实践 ${m["credits-off-practice"] || 0}）`;
    const hoursDetail = `总 ${m["total-hours"] || "（未填）"} 学时（课内实践 ${m["practice-hours"] || 0} 学时）`;
    return wrap("课程教学大纲封面与课程参数预览", [
      cell("课程编号", m["course-code"]),
      cell("开课院系", m.unit),
      full("课程名称", m["course-name-full"] || m["course-name"]),
      full("学分", creditDetail),
      full("总学时", hoursDetail),
      cell("课程性质", m["course-nature"]),
      cell("授课对象", m.students),
      full("先修课程", m.prerequisite),
      cell("制订(修订)人", m.draft || "（留空显示签字提示）"),
      cell("审核人", m.review || "（留空显示签字提示）"),
      cell("批准人", m.approval || "（留空显示签字提示）"),
      cell("制订日期", m["draft-date"]),
    ]);
  }
  return "";
}

export function renderPreviewHeaderHtml(docType, r) {
  if (docType === "taskbook") return renderTaskbookCard(r.taskbookMeta);
  if (docType === "proposal") return renderProposalCard(r.proposalMeta);
  if (r.formMeta) return renderFormCard(docType, r.formMeta);
  return r.title ? `<div class="paper-title">${escapeHtml(r.title)}</div>` : "";
}
