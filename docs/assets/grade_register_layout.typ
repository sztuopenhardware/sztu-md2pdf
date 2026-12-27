// SZTU Engineering Project Practice Grade Register Layout (1:1 port of 附件5-(新)成绩登记表.xls)

#let grr-fonts = if grr-reading {
  (
    宋体: "Noto Serif SC",
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let grr-fakebold(font: auto, size: auto, body) = {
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

#let grr-min-h(min-height, body, halign: center, valign: horizon) = grid(
  columns: (0pt, 1fr),
  column-gutter: 0pt,
  box(width: 0pt, height: min-height),
  align(halign + valign)[#body],
)

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 14mm, bottom: 14mm, left: 15mm, right: 15mm),
  header: none,
  footer: context {
    let total = counter(page).final().first()
    if total > 1 {
      align(right)[
        #text(font: grr-fonts.宋体, size: 9pt)[第 #counter(page).display() 页，共 #total 页]
      ]
    }
  },
)
#set text(font: grr-fonts.宋体, size: 9pt, lang: "zh", region: "cn", cjk-latin-spacing: none)
#set par(justify: false, leading: 0.45em, spacing: 0pt, first-line-indent: 0pt)
#show strong: it => grr-fakebold(it.body)

#let sztu-grade-register(rows: (), show-example: false) = {
  show link: set text(fill: black)

  let is-sg04027 = grr-info.at("register-template", default: "default") == "sg04027"
  let cols = if is-sg04027 {
    (28fr, 57fr, 33fr, 65fr, 44fr, 61fr, 44fr, 78fr, 44fr, 33fr)
  } else {
    (32fr, 75fr, 44fr, 62fr, 61fr, 62fr, 64fr, 44fr, 51fr)
  }
  let meta-left-span = if is-sg04027 { 3 } else { 2 }
  let red-ink = rgb("#D80000")
  let default-title = if is-sg04027 { "《项目工作》成绩登记表" } else { "《工程项目实践》成绩登记表" }

  // Title
  block(above: 0pt, below: 4pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.2em, spacing: 0pt, justify: false)
    #align(center)[
      #grr-fakebold(font: grr-fonts.宋体, size: 18pt)[#grr-info.at("title", default: default-title)]
    ]
  ]

  // Block A: Course Metadata Table (4 rows x 9/10 cols)
  block(above: 0pt, below: 0pt, width: 100%, breakable: false)[
    #set table(
      stroke: (x, y) => (
        top: 0.5pt + black,
        left: 0.5pt + black,
        right: 0.5pt + black,
        bottom: if y == 3 { none } else { 0.5pt + black },
      ),
      inset: (x: 1.6mm, y: 1.1mm),
    )
    #set text(font: grr-fonts.宋体, size: 9pt)
    #table(
      columns: cols,
      rows: (6.2mm, 6.2mm, 6.2mm, 6.2mm),
      table.cell(rowspan: 2, colspan: meta-left-span, align: left + horizon)[开课学期：#grr-info.at("semester", default: "")],
      table.cell(colspan: 4, align: left + horizon)[开课单位：#grr-info.at("department", default: "")],
      table.cell(colspan: 3, align: left + horizon)[任课教师：#grr-info.at("instructor", default: "")],

      table.cell(colspan: 4, align: left + horizon)[开课对象：#grr-info.at("target-students", default: "")],
      table.cell(colspan: 3, align: left + horizon)[授课人数：#grr-info.at("student-count", default: "")],

      table.cell(colspan: meta-left-span, align: left + horizon)[课程编号：#grr-info.at("course-code", default: "")],
      table.cell(rowspan: 2, colspan: 4, align: left + horizon)[课程名称：#grr-info.at("course-name", default: "")],
      table.cell(rowspan: 2, colspan: 3, align: left + horizon)[课程性质：#grr-info.at("course-nature", default: "")],

      table.cell(colspan: meta-left-span, align: left + horizon)[学分：#grr-info.at("credits", default: "")#h(0.9em)学时：#grr-info.at("hours", default: "")],
    )
  ]

  // Block B: Student Score Table (flush directly beneath Block A)
  let body-cells = ()
  if show-example {
    let ex = if is-sg04027 {
      ("例", "2024xxxxx", "张三", "24级自动化x班", "95", "86", "85", "70", "85.9", "")
    } else {
      ("例", "2023xxxx", "张三", "23电子x班", "95", "85", "80", "85.5", "")
    }
    for val in ex {
      body-cells.push(
        table.cell(align: center + horizon)[
          #grr-min-h(7.2mm, text(font: grr-fonts.宋体, size: 9pt, fill: red-ink)[#val])
        ],
      )
    }
  }
  for r in rows {
    let seq = r.at("seq", default: "")
    let sid = r.at("student-id", default: "")
    let name = r.at("name", default: "")
    let cls = r.at("class-name", default: "")
    let daily = r.at("daily", default: "")
    let project = r.at("project", default: "")
    let report = r.at("report", default: "")
    let feature = r.at("feature", default: "")
    let total = r.at("total", default: "")
    let remark = r.at("remark", default: "")

    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#seq])])
    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#sid])])
    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#name])])
    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#cls])])
    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#daily])])
    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#project])])
    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#report])])
    if is-sg04027 {
      body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#feature])])
    }
    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#total])])
    body-cells.push(table.cell(align: center + horizon)[#grr-min-h(6.0mm, text(size: 9pt)[#remark])])
  }

  block(above: 0pt, below: 0pt, width: 100%)[
    #set table(stroke: 0.5pt + black, inset: (x: 1.2mm, y: 0.9mm))
    #set text(font: grr-fonts.宋体, size: 9pt)
    #if is-sg04027 {
      set table(stroke: 0.5pt + black, inset: (x: 0.8mm, y: 0.9mm))
      table(
        columns: cols,
        table.header(
          repeat: true,
          table.cell(rowspan: 2, align: center + horizon)[#grr-min-h(14mm, [序号])],
          table.cell(rowspan: 2, align: center + horizon)[#grr-min-h(14mm, [学号])],
          table.cell(rowspan: 2, align: center + horizon)[#grr-min-h(14mm, [姓名])],
          table.cell(rowspan: 2, align: center + horizon)[#grr-min-h(14mm, [班级])],
          table.cell(align: center + horizon)[#grr-min-h(9.6mm, [平时表现\ 20%])],
          table.cell(align: center + horizon)[#grr-min-h(9.6mm, [项目完成情况\ 40%])],
          table.cell(align: center + horizon)[#grr-min-h(9.6mm, [撰写报告\ 30%])],
          table.cell(align: center + horizon)[#grr-min-h(9.6mm, [工作特色（作品或\ 其它成果）\ 10%])],
          table.cell(align: center + horizon)[#grr-min-h(9.6mm, [综合成绩])],
          table.cell(align: center + horizon)[#grr-min-h(9.6mm, [备注])],
          table.cell(colspan: 5, align: center + horizon)[
            #grr-min-h(5.8mm, grr-fakebold(font: grr-fonts.宋体, size: 9pt)[#text(fill: red-ink)[注意：各项请填写百分制成绩！]])
          ],
          table.cell(align: center + horizon)[],
        ),
        ..body-cells,
      )
    } else {
      table(
        columns: cols,
        table.header(
          repeat: true,
          table.cell(rowspan: 2, align: center + horizon)[#grr-min-h(14mm, [序号])],
          table.cell(rowspan: 2, align: center + horizon)[#grr-min-h(14mm, [学号])],
          table.cell(rowspan: 2, align: center + horizon)[#grr-min-h(14mm, [姓名])],
          table.cell(rowspan: 2, align: center + horizon)[#grr-min-h(14mm, [班级])],
          table.cell(align: center + horizon)[#grr-min-h(8.2mm, [平时表现\ 20%])],
          table.cell(align: center + horizon)[#grr-min-h(8.2mm, [项目完成情况\ 50%])],
          table.cell(align: center + horizon)[#grr-min-h(8.2mm, [撰写报告\ 30%])],
          table.cell(align: center + horizon)[#grr-min-h(8.2mm, [总分])],
          table.cell(align: center + horizon)[#grr-min-h(8.2mm, [备注])],
          table.cell(colspan: 4, align: center + horizon)[
            #grr-min-h(5.8mm, grr-fakebold(font: grr-fonts.宋体, size: 9pt)[#text(fill: red-ink)[注意：各项请填写百分制成绩！]])
          ],
          table.cell(align: center + horizon)[],
        ),
        ..body-cells,
      )
    }
  ]

  // Block C: Scoring Notes + Pure-Vector GPA Conversion Table
  block(
    above: 0pt,
    below: 0pt,
    width: 100%,
    stroke: (top: none, rest: 0.5pt + black),
    inset: (x: 2.2mm, top: 2.2mm, bottom: 4.5mm),
    breakable: false,
  )[
    #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0.25em, justify: true)
    #if is-sg04027 {
      grr-fakebold(font: grr-fonts.宋体, size: 9pt)[
        注：附表为综合基本成绩、总评成绩、绩点对照表，供教师评分参考。其中：
        \ 1）A+超过打分人数的10%需要写情况说明；
        \ 2）对于态度特别恶劣的同学，可以给F，该课为必修课，得F的同学需要重修本课程；
        \ 3）平时表现：是否按时完成教师布置内容，满分100分，占比20%；
        \ 4）项目完成情况：是否积极讨论，能够独立解决或者根据教师提示解决项目中出现的问题，达到或者超出预期的效果，满分100分，占比40%；
        \ 5）撰写报告：格式规范性，包括字体，段落，图片居中，是否按照教师要求陈述、分析、总结学习过程，展示工作成果，繁简得当，语言通顺，无错别字，无抄袭网络资料，满分100分，占比30%；
        \ 6）工作特色（作品或其它成果）：是否有实物作品，或其它成果形式（专利、论文），要求能反映项目工作量、工作难度、专业能力，满分100分，占比10%。
      ]
    } else {
      grr-fakebold(font: grr-fonts.宋体, size: 9pt)[
        注：下页附表为综合基本成绩、总评成绩、绩点对照表，供教师评分参考。其中：
        \ 1）A+超过打分人数的10%需要写情况说明；
        \ 2）对于态度特别恶劣的同学，可以给F，该课为必修课，得F的同学需要重修本课程；
        \ 3）平时表现：是否按时完成教师布置内容，满分100分，占比20%；
        \ 4）项目完成情况：是否积极讨论，能够独立解决或者根据教师提示解决项目中出现的问题，达到或者超出预期的效果，满分100分，占比50%；
        \ 5）撰写报告：格式规范性，包括字体，段落，图片居中，是否按照教师要求陈述、分析、总结学习过程，展示工作成果，繁简得当，语言通顺，无错别字，无抄袭网络资料，满分100分，占比30%。
      ]
    }

    #v(4mm)
    #align(center)[
      #set table(stroke: 0.5pt + black, inset: (x: 2mm, y: 1.9mm), align: center + horizon)
      #set text(font: grr-fonts.宋体, size: 10pt)
      #table(
        columns: (32mm, 24mm, 24mm),
        table.cell(align: center + horizon)[#set par(leading: 0.4em); 综合成绩\ （无附加题）],
        table.cell(align: center + horizon)[总评成绩],
        table.cell(align: center + horizon)[对应绩点],
        [93-100], [A+], [4.5],
        [85-92], [A], [4.0],
        [80-84], [B+], [3.5],
        [75-79], [B], [3.0],
        [70-74], [C+], [2.5],
        [65-69], [C], [2.0],
        [60-64], [D], [1.0],
        [\<60], [F], [0.0],
      )
    ]
  ]

  // Block D: Signature Line
  block(above: 6mm, below: 0pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
    #text(font: grr-fonts.宋体, size: 14pt)[
      指导老师签名：#box(width: 48mm)[#grr-info.at("instructor-sign", default: "")]日期：#box(width: 48mm)[#grr-info.at("sign-date", default: "")]
    ]
  ]
}
