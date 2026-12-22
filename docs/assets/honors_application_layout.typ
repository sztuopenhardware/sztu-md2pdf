// SZTU Engineering Project Practice Honors Application Layout (1:1 port of 附件4-优等成绩申请表.docx)

#let ha-fonts = if ha-reading {
  (
    正文: "MiSans",
    等宽: ("DejaVu Sans Mono", "MiSans"),
  )
} else {
  (
    正文: if ha-has-yahei {
      ((name: "Microsoft YaHei", covers: "latin-in-cjk"), "Microsoft YaHei")
    } else {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei")
    },
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let ha-fakebold(font: auto, size: auto, body) = {
  set text(font: font) if font != auto
  set text(size: size) if size != auto
  set text(weight: "bold")
  show regex("[\p{script=Han}！-･〇-〰—]+"): it => context text(
    weight: "regular",
    stroke: 0.02857em + text.fill,
    it,
  )
  body
}

#let ha-checkbox(checked) = box(width: 0.92em, height: 0pt)[
  #place(top + left, dy: -0.74em, dx: 0.05em, box(
    width: 0.8em,
    height: 0.8em,
    stroke: 0.55pt + black,
  )[
    #if checked {
      place(top + left, line(start: (18%, 52%), end: (42%, 78%), stroke: 0.9pt + black))
      place(top + left, line(start: (42%, 78%), end: (84%, 22%), stroke: 0.9pt + black))
    }
  ])
]

#let ha-underline(val, width: 20mm) = box(
  width: width,
  stroke: (bottom: 0.5pt + black),
  outset: (bottom: 1.2pt),
  align(center)[#text(font: ha-fonts.正文, size: 9.5pt)[#val]],
)

#let ha-date-line(y, m, d) = {
  set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
  text(font: ha-fonts.正文, size: 10pt)[
    #box(width: 11mm, align(center)[#y])年#box(width: 7mm, align(center)[#m])月#box(width: 7mm, align(center)[#d])日
  ]
}

#let ha-min-h(min-height, body, valign: top) = grid(
  columns: (0pt, 1fr),
  column-gutter: 0pt,
  box(width: 0pt, height: min-height),
  align(left + valign)[#body],
)

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 20mm, bottom: 18mm, left: 27.79mm, right: 27.79mm),
  header: none,
  footer: none,
)
#set text(font: ha-fonts.正文, size: 10.5pt, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.5em, spacing: 0.35em, first-line-indent: 0pt)
#show strong: it => ha-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.6em, spacing: 0.35em)
  set text(font: ha-fonts.等宽, size: 8.8pt)
  it
}
#show raw.where(block: false): set text(font: ha-fonts.等宽)

#let sztu-honors-application(
  design-content: [],
  has-design-content: false,
  innovation: [],
  artifact: [],
  completion: [],
  other: [],
  teacher-opinion: [],
  panel-opinion: [],
) = {
  show link: set text(fill: black)

  let src = ha-info.at("topic-source", default: "")
  let src-detail = ha-info.at("topic-source-detail", default: "")
  let ent-detail = ha-info.at("enterprise-detail", default: if src == "企业课题" { src-detail } else { "" })
  let ver-detail = ha-info.at("vertical-detail", default: if src == "纵向课题" { src-detail } else { "" })
  let oth-detail = ha-info.at("other-detail", default: if src == "其他" { src-detail } else { "" })

  let course-name = ha-info.at("course-name", default: "")
  let course-code = ha-info.at("course-code", default: "")
  let diff = ha-info.at("difficulty", default: "")
  let contrib = ha-info.at("contribution", default: "")

  let rich-cell(min-h, body, placeholder: none) = {
    let inner = if body != [] and body != none {
      set text(font: ha-fonts.正文, size: 9.2pt)
      set par(justify: true, leading: 0.48em, spacing: 0.3em, first-line-indent: 0pt)
      set list(indent: 1em, body-indent: 0.3em, spacing: 0.28em)
      set enum(indent: 1em, body-indent: 0.3em, spacing: 0.28em)
      body
    } else if placeholder != none {
      text(font: ha-fonts.正文, size: 9.2pt, fill: luma(120))[#placeholder]
    } else {
      []
    }
    ha-min-h(min-h, inner, valign: top)
  }

  let sign-row(label, sign-val, y, m, d) = box(width: 100%)[
    #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
    #grid(
      columns: (48mm, 1fr, auto),
      column-gutter: 4pt,
      align: (right + horizon, center + horizon, right + horizon),
      [#text(font: ha-fonts.正文, size: 10pt)[#label]],
      [#text(font: ha-fonts.正文, size: 10pt)[#sign-val]],
      [#ha-date-line(y, m, d)],
    )
  ]

  let opt-cols = (26.5mm, 24.5mm, 24.5mm, 1fr)

  let title-course = if course-name != "" {
    [#course-name]
  } else {
    box(width: 30mm, stroke: (bottom: 0.75pt + black), outset: (bottom: 1.5pt))[]
  }

  // Page 1 Title
  block(above: 0pt, below: 8pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.2em, spacing: 0pt, justify: false)
    #align(center)[
      #ha-fakebold(font: ha-fonts.正文, size: 14pt)[附件 4-《#title-course》优等成绩申请表]
    ]
  ]

  // Main 8-column table matching exact Word geometry (154.42 mm)
  {
    set table(stroke: 0.5pt + black, inset: (x: 2.0mm, y: 1.4mm))
    table(
      columns: (21.89mm, 34.94mm, 5.03mm, 19.98mm, 8.25mm, 14.27mm, 15.77mm, 34.29mm),

      // Row 0: 项目题目
      table.cell(align: left + horizon)[#ha-min-h(6.0mm, text(size: 10.5pt)[项目题目], valign: horizon)],
      table.cell(colspan: 7, align: left + horizon)[
        #ha-min-h(6.0mm, text(size: 10.5pt)[#ha-info.at("project-title", default: "")], valign: horizon)
      ],

      // Row 1: 题目来源
      table.cell(align: left + horizon)[#ha-min-h(10.5mm, text(size: 10.5pt)[题目来源], valign: horizon)],
      table.cell(colspan: 7, align: left + horizon)[
        #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
        #text(size: 9.8pt)[
          #grid(
            columns: (auto, 1fr, auto, 1fr, auto),
            align: (left + horizon, left, center + horizon, left, right + horizon),
            [#ha-checkbox(src == "教师自拟")教师自拟],
            [],
            [#ha-checkbox(src == "校内课题")校内课题],
            [],
            [#ha-checkbox(src == "企业课题")企业课题(合同编号#ha-underline(ent-detail, width: 26mm))],
          )
          #v(4.5pt)
          #grid(
            columns: (auto, 1fr, auto),
            align: (left + horizon, left, right + horizon),
            [#ha-checkbox(src == "纵向课题")纵向课题(级别及课题号#ha-underline(ver-detail, width: 28mm))],
            [],
            [#ha-checkbox(src == "其他")其他#ha-underline(oth-detail, width: 22mm)],
          )
        ]
      ],

      // Row 2: 课程编号
      table.cell(align: left + horizon)[#ha-min-h(6.5mm, text(size: 10.5pt)[课程编号], valign: horizon)],
      table.cell(colspan: 7, align: left + horizon)[
        #let code-view = if course-code != "" {
          [#course-code]
        } else {
          [SG00#ha-underline("", width: 18mm)]
        }
        #ha-min-h(6.5mm, text(size: 10.5pt)[#code-view], valign: horizon)
      ],

      // Rows 3-5: 指导教师 + 学生信息
      table.cell(rowspan: 3, align: left + horizon)[#text(size: 10.5pt)[指导教师]],
      table.cell(rowspan: 3, align: center + horizon)[#text(size: 10.5pt)[#ha-info.at("instructor", default: "")]],
      table.cell(rowspan: 3, colspan: 2, align: center + horizon)[#text(size: 10.5pt)[学生信息]],
      table.cell(colspan: 2, align: center + horizon)[#ha-min-h(5.2mm, align(center)[#text(size: 10.5pt)[姓名]], valign: horizon)],
      table.cell(colspan: 2, align: left + horizon)[#ha-min-h(5.2mm, text(size: 10.5pt)[#ha-info.at("student-name", default: "")], valign: horizon)],

      table.cell(colspan: 2, align: center + horizon)[#ha-min-h(5.2mm, align(center)[#text(size: 10.5pt)[学号]], valign: horizon)],
      table.cell(colspan: 2, align: left + horizon)[#ha-min-h(5.2mm, text(size: 10.5pt)[#ha-info.at("student-id", default: "")], valign: horizon)],

      table.cell(colspan: 2, align: center + horizon)[#ha-min-h(5.2mm, align(center)[#text(size: 10.5pt)[电话]], valign: horizon)],
      table.cell(colspan: 2, align: left + horizon)[#ha-min-h(5.2mm, text(size: 10.5pt)[#ha-info.at("phone", default: "")], valign: horizon)],

      // Row 6: 工程项目设计内容和要求
      table.cell(align: center + horizon)[
        #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
        #text(size: 10.2pt)[工程项目设计内容和要求]
      ],
      table.cell(colspan: 7, align: left + top)[
        #rich-cell(
          34mm,
          if has-design-content { design-content } else { [] },
          placeholder: "（根据学院公布的选题资料如实填写）",
        )
      ],

      // Rows 7-8: 工程项目设计时间
      table.cell(rowspan: 2, align: center + horizon)[
        #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
        #text(size: 10.2pt)[工程项目设计时间]
      ],
      table.cell(colspan: 2, align: left + horizon)[#ha-min-h(6.0mm, text(size: 9.8pt)[教师指导及答疑时间], valign: horizon)],
      table.cell(colspan: 2, align: center + horizon)[
        #ha-min-h(6.0mm, align(center)[#text(size: 10pt)[#ha-underline(ha-info.at("guidance-hours", default: ""), width: 13mm)学时]], valign: horizon)
      ],
      table.cell(rowspan: 2, colspan: 2, align: center + horizon)[#text(size: 10.2pt)[累计时间]],
      table.cell(rowspan: 2, align: center + horizon)[
        #text(size: 10pt)[#ha-underline(ha-info.at("total-hours", default: ""), width: 14mm)学时]
      ],

      table.cell(colspan: 2, align: left + horizon)[#ha-min-h(6.0mm, text(size: 9.8pt)[学生独立工作时间], valign: horizon)],
      table.cell(colspan: 2, align: center + horizon)[
        #ha-min-h(6.0mm, align(center)[#text(size: 10pt)[#ha-underline(ha-info.at("independent-hours", default: ""), width: 13mm)学时]], valign: horizon)
      ],

      // Rows 9-13: 申报理由
      table.cell(rowspan: 5, align: center + horizon)[#text(size: 10.5pt)[申报理由]],
      table.cell(align: left + horizon)[#text(size: 10pt)[工作创新性]],
      table.cell(colspan: 6, align: left + top)[#rich-cell(13mm, innovation)],

      table.cell(align: left + horizon)[
        #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
        #text(size: 9.8pt)[作品（实物、动画、专利等或其他形式）]
      ],
      table.cell(colspan: 6, align: left + top)[#rich-cell(14mm, artifact)],

      table.cell(align: left + horizon)[#text(size: 10pt)[项目完成度]],
      table.cell(colspan: 6, align: left + top)[#rich-cell(13mm, completion)],

      table.cell(align: left + horizon)[#text(size: 10pt)[其它]],
      table.cell(colspan: 6, align: left + top)[#rich-cell(10mm, other)],

      table.cell(colspan: 7, align: left + bottom, inset: (x: 2.0mm, top: 4.5mm, bottom: 2.2mm))[
        #sign-row(
          "申请者签名：",
          ha-info.at("applicant-sign", default: ""),
          ha-info.at("apply-year", default: ""),
          ha-info.at("apply-month", default: ""),
          ha-info.at("apply-day", default: ""),
        )
      ],

      // Rows 14-16: 指导教师意见
      table.cell(rowspan: 3, align: center + horizon)[
        #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
        #text(size: 10.2pt)[指导教师意见]
      ],
      table.cell(align: left + horizon)[#ha-min-h(6.8mm, text(size: 10pt)[① 项目难度系数], valign: horizon)],
      table.cell(colspan: 6, align: left + horizon)[
        #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
        #pad(left: 1.5mm)[
          #text(size: 9.8pt)[
            #grid(
              columns: opt-cols,
              align: left + horizon,
              [#ha-checkbox(diff == "难")难],
              [#ha-checkbox(diff == "中")中],
              [#ha-checkbox(diff == "易")易],
              [],
            )
          ]
        ]
      ],

      table.cell(align: left + horizon)[#ha-min-h(6.5mm, text(size: 10pt)[② 学生贡献度], valign: horizon)],
      table.cell(colspan: 6, align: left + horizon)[
        #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
        #pad(left: 1.5mm)[
          #text(size: 9.8pt)[
            #grid(
              columns: opt-cols,
              align: left + horizon,
              [#ha-checkbox(contrib == "80%-100%")80%-100%],
              [#ha-checkbox(contrib == "60%-80%")60%-80%],
              [#ha-checkbox(contrib == "40%-60%")40%-60%],
              [#ha-checkbox(contrib == "<40%")\<40%],
            )
          ]
        ]
      ],

      table.cell(colspan: 7, align: left + top, inset: (x: 2.0mm, top: 1.8mm, bottom: 2.2mm))[
        #grid(
          columns: (1fr,),
          rows: (auto, auto),
          row-gutter: 3mm,
          ha-min-h(14mm, {
            set par(justify: true, leading: 0.48em, spacing: 0.3em, first-line-indent: 0pt)
            text(font: ha-fonts.正文, size: 10pt)[③]
            h(0.35em)
            text(font: ha-fonts.正文, size: 9.2pt)[#teacher-opinion]
          }, valign: top),
          sign-row(
            "签名：",
            ha-info.at("instructor-sign", default: ""),
            ha-info.at("instructor-year", default: ""),
            ha-info.at("instructor-month", default: ""),
            ha-info.at("instructor-day", default: ""),
          ),
        )
      ],
    )
  }

  // Fixed Page 2: 成绩评定小组意见 + Official 填表说明
  pagebreak()
  {
    set table(stroke: 0.5pt + black, inset: (x: 2.0mm, y: 1.4mm))
    table(
      columns: (21.89mm, 132.53mm),
      table.cell(align: center + horizon)[
        #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
        #text(size: 10.2pt)[成绩评定小组意见]
      ],
      table.cell(align: left + top, inset: (x: 2.0mm, top: 1.8mm, bottom: 2.2mm))[
        #grid(
          columns: (1fr,),
          rows: (auto, auto),
          row-gutter: 3mm,
          rich-cell(22mm, panel-opinion),
          sign-row(
            "组长签名：",
            ha-info.at("panel-leader-sign", default: ""),
            ha-info.at("panel-year", default: ""),
            ha-info.at("panel-month", default: ""),
            ha-info.at("panel-day", default: ""),
          ),
        )
      ],
    )
  }
  v(8mm)
  block(above: 0pt, below: 8pt, width: 100%)[
    #ha-fakebold(font: ha-fonts.正文, size: 11pt)[填表说明]
  ]
  let note-course = if course-name != "" {
    [#course-name]
  } else {
    box(width: 22mm, stroke: (bottom: 0.5pt + black), outset: (bottom: 1.2pt))[]
  }
  {
    set text(font: ha-fonts.正文, size: 10.5pt)
    set par(justify: true, leading: 0.65em, spacing: 0.55em, first-line-indent: 0pt)
    set enum(indent: 0pt, body-indent: 0.5em, spacing: 0.55em)
    [
      + 本表用于“#note-course”中工作量大、工作效果突出的学生申请 A 或者 A+等级成绩使用，表格填写以学生为主，指导教师对其内容进行指导和审核，并确认签字。
      + 申报条件：需同时具备以下两个条件 1）提供 1 件实物作品，或其他成果形式（专利、论文）反映项目设计工作难度、以及专业能力，提倡作品形式为实物作品；2）工作时间累计不少于总学时的 1.5 倍（学时定义方式详见第 4 条）。除了提交该表格，学生需要准备 3-5 分钟的陈述报告（建议 PPT）。
      + 表格页面不能扩展（控制在一页之内），可根据内容调节格子大小，但不能改变其基本结构；填写内容尽量精简。
      + 表格填写内容中“时间填写”：以学时为单位（40 分钟为 1 学时）；其中“教师指导及答疑时间”是指有记录的教师和学生在一起的工作时间（包括授课、指导、答疑）；
      + “学生独立工作时间”是指学生独立在实验室、图书馆等其他场所在项目设计上花费的时间，由学生根据实际情况估算填写。
      + 同一项目组同时申请答辩，学生需陈述各自独立工作成果贡献。
      + 成绩评定流程：提交表格——按通知向成绩评定小组现场报告（3-5 分钟，建议 PPT）——成绩评定小组评定成绩——表格存档。
    ]
  }
}
