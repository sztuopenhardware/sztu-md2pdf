// SZTU Course Syllabus Typst Layout
// Aligned with 附件1 课程教学大纲（Course Syllabus）（最新模板）.docx
// Cleaned defects: removes accidental blank page 2, adds centered body page numbers,
// enables repeating table headers across pages, and supports smart cover signature lines.

#let 字号 = (
  二号: 22pt,
  小二: 18pt,
  三号: 16pt,
  小三: 15pt,
  四号: 14pt,
  小四: 12pt,
  五号: 10.5pt,
  小五: 9pt,
)

#let syl-fonts = if syl-reading {
  (
    宋体: "Noto Serif SC",
    黑体: "Noto Serif SC",
    楷体: "Noto Serif SC",
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei"),
    楷体: ((name: "Times New Roman", covers: "latin-in-cjk"), "KaiTi"),
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let syl-fakebold(font: auto, size: auto, body) = {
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

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 19mm, right: 19mm),
  header: none,
  footer: none,
)
#set text(font: syl-fonts.宋体, size: 字号.小四, lang: "zh", region: "cn")
#set par(justify: true, leading: 9.8pt, spacing: 11.5pt, first-line-indent: (amount: 2em, all: true))
#set enum(spacing: 11.5pt, indent: 2em, body-indent: 0.5em)
#show strong: it => syl-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.6em)
  set text(font: syl-fonts.等宽, size: 10pt)
  it
}
#show raw.where(block: false): set text(font: syl-fonts.等宽)

#let syl-cover-underline(val, prompt: "", suffix: "", min-w: 62mm) = {
  let content-node = if val != "" {
    if suffix != "" {
      grid(
        columns: (1fr, auto),
        align: (center + bottom, right + bottom),
        [#text(font: syl-fonts.楷体, size: 15pt)[#val]],
        [#text(font: syl-fonts.楷体, size: 14pt)[#suffix]],
      )
    } else {
      align(center + bottom)[#text(font: syl-fonts.楷体, size: 15pt)[#val]]
    }
  } else if prompt != "" and suffix != "" {
    grid(
      columns: (1fr, auto),
      align: (center + bottom, right + bottom),
      [#text(font: syl-fonts.楷体, size: 13.5pt, fill: rgb("#444"))[#prompt]],
      [#text(font: syl-fonts.楷体, size: 14pt)[#suffix]],
    )
  } else if prompt != "" {
    align(center + bottom)[#text(font: syl-fonts.楷体, size: 13.5pt, fill: rgb("#444"))[#prompt]]
  } else if suffix != "" {
    align(right + bottom)[#text(font: syl-fonts.楷体, size: 14pt)[#suffix]]
  } else {
    []
  }
  box(
    width: min-w,
    stroke: (bottom: 0.75pt + black),
    inset: (bottom: 2pt, x: 3pt),
    baseline: 2pt,
  )[#content-node]
}

#let syl-cover() = {
  set page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 19mm, right: 19mm),
    header: none,
    footer: none,
  )
  set par(first-line-indent: 0pt, justify: false, leading: 0.65em, spacing: 0pt)

  v(28mm)
  align(center)[
    #syl-fakebold(font: syl-fonts.楷体, size: 26pt)[深圳技术大学]
    #v(10pt)
    #syl-fakebold(font: syl-fonts.楷体, size: 22pt)[Shenzhen Technology University]
    #v(14pt)
    #syl-fakebold(font: syl-fonts.楷体, size: 26pt)[课程教学大纲]
    #v(10pt)
    #syl-fakebold(font: syl-fonts.楷体, size: 22pt)[Course Syllabus]
  ]

  v(26mm)

  let course-code = syl-info.at("course-code", default: "")
  let course-name-full = syl-info.at("course-name-full", default: syl-info.at("course-name", default: ""))
  let unit = syl-info.at("unit", default: "")
  let draft = syl-info.at("draft", default: "")
  let review = syl-info.at("review", default: "")
  let approval = syl-info.at("approval", default: "")
  let d-year = syl-info.at("draft-year", default: "")
  let d-month = syl-info.at("draft-month", default: "")
  let d-day = syl-info.at("draft-day", default: "")
  let d-raw = syl-info.at("draft-date", default: "")

  let cover-row(lbl, val, prompt: "", suffix: "") = block(above: 0pt, below: 12mm)[
    #grid(
      columns: (auto, 1fr),
      column-gutter: 4pt,
      align: (left + bottom, left + bottom),
      [#text(font: syl-fonts.楷体, size: 15.5pt)[#lbl]],
      [#syl-cover-underline(val, prompt: prompt, suffix: suffix, min-w: 100%)],
    )
  ]

  pad(left: 16mm, right: 16mm)[
    #cover-row("课程编号(Course Code)：", course-code)
    #cover-row("课程名称(Course)：", course-name-full)
    #cover-row("开课院系(Unit)：", unit, suffix: "（盖章）")
    #cover-row("制订(修订)人(Draft)：", draft, prompt: "（制定人签字）")
    #cover-row("审核人(Review)：", review, prompt: "（专业负责人签字）")
    #cover-row("批准人(Approval)：", approval, prompt: "（教学副院长签字）")
  ]

  v(1fr)
  align(center)[
    #text(font: syl-fonts.楷体, size: 15.5pt)[
      #if d-year != "" and d-month != "" and d-day != "" {
        [#d-year 年 #d-month 月 #d-day 日制(修)订(Draft Date)]
      } else if d-raw != "" {
        [#d-raw 制(修)订(Draft Date)]
      } else {
        [#h(1.6em) 年 #h(1.2em) 月 #h(1.2em) 日制(修)订(Draft Date)]
      }
    ]
  ]
  v(12mm)

  pagebreak(weak: true)
}

#let syl-body-setup(body) = {
  counter(page).update(1)
  set page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 19mm, right: 19mm),
    header: none,
    footer: context align(center)[
      #text(font: syl-fonts.宋体, size: 字号.五号)[#counter(page).display("1")]
    ],
  )
  set text(
    font: syl-fonts.宋体,
    size: 字号.小四,
    lang: "zh",
    region: "cn",
    top-edge: 0.85em,
    bottom-edge: -0.15em,
  )
  set par(
    justify: true,
    leading: 11.4pt,
    spacing: 11.4pt,
    first-line-indent: (amount: 2em, all: true),
  )
  set enum(spacing: 11.4pt, indent: 2em, body-indent: 0.5em)
  body
}

#let syl-h1(body) = block(above: 23.1pt, below: 11.1pt, sticky: true)[
  #set par(first-line-indent: 0pt, leading: 9.4pt, spacing: 0pt, justify: false)
  #syl-fakebold(font: syl-fonts.宋体, size: 字号.四号)[#body]
]

#let syl-h2(body) = block(above: 23.1pt, below: 11.1pt, sticky: true)[
  #set par(first-line-indent: 0pt, leading: 9.4pt, spacing: 0pt, justify: false)
  #syl-fakebold(font: syl-fonts.宋体, size: 字号.四号)[#body]
]

#let syl-h3(body) = block(above: 11.4pt, below: 11.4pt, sticky: true)[
  #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: false)
  #syl-fakebold(font: syl-fonts.宋体, size: 字号.小四)[#body]
]

#let syl-label(body) = block(above: 11.4pt, below: 11.4pt, sticky: true)[
  #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: false)
  #syl-fakebold(font: syl-fonts.宋体, size: 字号.小四)[#body]
]

#let syl-tag-line(body) = block(above: 11.4pt, below: 11.4pt, sticky: true)[
  #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: false)
  #text(font: syl-fonts.宋体, size: 字号.小四)[#body]
]

#let syl-course-info-block() = {
  let c-name = syl-info.at("course-name-full", default: syl-info.at("course-name", default: ""))
  let credits = syl-info.at("credits", default: "")
  let c-teach = syl-info.at("credits-teaching", default: "0")
  let c-inp = syl-info.at("credits-in-practice", default: "0")
  let c-offp = syl-info.at("credits-off-practice", default: "0")
  let t-hours = syl-info.at("total-hours", default: "")
  let p-hours = syl-info.at("practice-hours", default: "0")
  let nature = syl-info.at("course-nature", default: "")
  let students = syl-info.at("students", default: "")
  let prereq = syl-info.at("prerequisite", default: "")

  let info-line(lbl, val) = block(above: 11.4pt, below: 11.4pt)[
    #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: true)
    #syl-fakebold(font: syl-fonts.宋体, size: 字号.小四)[#lbl]#text(font: syl-fonts.宋体, size: 字号.小四)[#val]
  ]

  let num-ul(val) = underline(extent: 0pt, offset: 2pt)[#h(0.15em)#if val != "" { val } else { h(1.4em) }#h(0.15em)]

  info-line("课程名称(Course)：", c-name)

  block(above: 11.4pt, below: 11.4pt)[
    #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: false)
    #syl-fakebold(font: syl-fonts.宋体, size: 字号.小四)[学分(Credit(s))：]
    #text(font: syl-fonts.宋体, size: 字号.小四)[#num-ul(credits)学分]
    #h(0.3em)
    #text(font: syl-fonts.宋体, size: 字号.小四)[其中：课堂讲授#num-ul(c-teach)学分；课内实践#num-ul(c-inp)学分；课外实践#num-ul(c-offp)学分]
  ]
  block(above: 11.4pt, below: 11.4pt, inset: (left: 42mm))[
    #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: false)
    #set text(font: syl-fonts.宋体, size: 字号.小四)
    #grid(
      columns: (auto, auto),
      column-gutter: 4pt,
      row-gutter: 11.4pt,
      [(Including:], [In-class Teaching: #num-ul(c-teach) Credits;],
      [], [In-class Practice: #num-ul(c-inp) Credits;],
      [], [Off-class Practice: #num-ul(c-offp) Credits)],
    )
  ]

  block(above: 11.4pt, below: 11.4pt)[
    #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: false)
    #syl-fakebold(font: syl-fonts.宋体, size: 字号.小四)[总学时(Credit Hours)：]
    #text(font: syl-fonts.宋体, size: 字号.小四)[#num-ul(t-hours)学时]
    #h(0.3em)
    #text(font: syl-fonts.宋体, size: 字号.小四)[其中：课内实践#num-ul(p-hours)学时]
  ]
  block(above: 11.4pt, below: 11.4pt, inset: (left: 42mm))[
    #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: false)
    #text(font: syl-fonts.宋体, size: 字号.小四)[(Including experiment/practice: #num-ul(p-hours) hour(s))]
  ]

  info-line("课程性质(Compulsory/Elective)：", nature)
  info-line("授课对象(Students)：", students)
  info-line("先修课程(Prerequisite Course)：", prereq)
}

#let syl-note(body) = block(above: 6pt, below: 9pt)[
  #set text(font: syl-fonts.宋体, size: 字号.五号)
  #set par(first-line-indent: 0pt, leading: 0.6em, spacing: 0pt, justify: true)
  #h(2em)#body
]

#let syl-table-caption(zh, en) = block(width: 100%, above: 8pt, below: 4pt, sticky: true)[
  #set align(center)
  #set text(font: syl-fonts.宋体, size: 字号.五号)
  #set par(first-line-indent: 0pt, leading: 0.5em, spacing: 2pt, justify: false)
  #zh
  #if en != "" {
    linebreak()
    en
  }
]

#let syl-exp-table(headers, rows) = block(above: 6pt, below: 8pt, breakable: true)[
  #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
  #set text(font: syl-fonts.宋体, size: 字号.五号)
  #table(
    columns: (10.4fr, 35.1fr, 9.1fr, 6.5fr, 7.8fr, 7.8fr, 9.1fr, 14.2fr),
    stroke: 0.5pt + black,
    inset: (x: 3.5pt, y: 4.5pt),
    align: (x, y) => if y == 0 or x != 1 { center + horizon } else { left + horizon },
    table.header(
      ..headers.map(h => syl-fakebold(size: 字号.五号)[#h])
    ),
    ..rows.flatten(),
  )
]

#let syl-obe-table(groups) = block(above: 6pt, below: 8pt, breakable: true)[
  #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: true)
  #set text(font: syl-fonts.宋体, size: 字号.五号)
  #let cells = ()
  #for grp in groups {
    let rs = grp.items.len()
    for (idx, item) in grp.items.enumerate() {
      if idx == 0 {
        cells.push(table.cell(rowspan: rs, align: center + horizon)[
          #set par(justify: false, leading: 0.5em)
          #grp.label
        ])
      }
      cells.push(table.cell(align: left + horizon)[#item])
    }
  }
  #table(
    columns: (22.5fr, 77.5fr),
    stroke: 0.5pt + black,
    inset: (x: 6pt, y: 6pt),
    ..cells,
  )
]

#let syl-outline-table(headers, rows) = block(above: 6pt, below: 8pt, breakable: true)[
  #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
  #set text(font: syl-fonts.宋体, size: 字号.五号)
  #table(
    columns: (8.5fr, 10.5fr, 28.5fr, 11.5fr, 22.0fr, 19.0fr),
    stroke: 0.5pt + black,
    inset: (x: 3.5pt, y: 4.5pt),
    align: (x, y) => if y == 0 or x == 0 or x == 1 or x == 3 { center + horizon } else { left + horizon },
    table.header(
      ..headers.map(h => align(center + horizon)[#syl-fakebold(size: 字号.五号)[#h]])
    ),
    ..rows.flatten(),
  )
]

#let syl-grading-table(groups) = block(above: 6pt, below: 4pt, breakable: true)[
  #set par(first-line-indent: 0pt, leading: 0.48em, spacing: 0pt, justify: false)
  #set text(font: syl-fonts.宋体, size: 字号.五号)
  #let cells = ()
  #for grp in groups {
    let rs = grp.items.len()
    for (idx, row) in grp.items.enumerate() {
      if idx == 0 {
        cells.push(table.cell(rowspan: rs, align: center + horizon)[#grp.label])
      }
      cells.push(table.cell(align: center + horizon)[#row.at(0)])
      cells.push(table.cell(align: center + horizon)[#row.at(1)])
      cells.push(table.cell(align: left + horizon)[#row.at(2)])
      cells.push(table.cell(align: center + horizon)[#row.at(3)])
    }
  }
  #table(
    columns: (12.4fr, 17.0fr, 13.0fr, 37.8fr, 19.8fr),
    stroke: 0.5pt + black,
    inset: (x: 4pt, y: 5pt),
    table.header(
      table.cell(colspan: 2, align: center + horizon)[#syl-fakebold(size: 字号.五号)[考核方式 evaluation mode]],
      table.cell(align: center + horizon)[#syl-fakebold(size: 字号.五号)[成绩占比 \ The proportion \ of grade]],
      table.cell(align: center + horizon)[#syl-fakebold(size: 字号.五号)[考核评定办法 \ Assessment and Evaluation Methodology]],
      table.cell(align: center + horizon)[#syl-fakebold(size: 字号.五号)[支撑课程目标 \ Supporting the Course Objectives]],
    ),
    ..cells,
  )
]

#let syl-indicators-table(rows) = {
  syl-table-caption(
    "本课程支撑的毕业要求指标点及具体内涵",
    "The graduation requirement indicators supported by this course and their specific meanings",
  )
  block(above: 0pt, below: 4pt, breakable: true)[
    #set par(first-line-indent: 0pt, leading: 0.48em, spacing: 0pt, justify: false)
    #set text(font: syl-fonts.宋体, size: 字号.五号)
    #table(
      columns: (9.5fr, 29.5fr, 61.0fr),
      stroke: 0.5pt + black,
      inset: (x: 4.5pt, y: 5pt),
      align: (x, y) => if y == 0 or x == 0 or x == 1 { center + horizon } else { left + horizon },
      table.header(
        [#syl-fakebold(size: 字号.五号)[序号]],
        [#syl-fakebold(size: 字号.五号)[毕业要求指标点 \ Graduation Requirements Indicators]],
        [#syl-fakebold(size: 字号.五号)[毕业要求指标点具体内容 \ Specific details of the graduation requirement indicators]],
      ),
      ..rows.flatten(),
    )
  ]
}

#let syl-matrix-table(indicator-headers, rows) = {
  syl-table-caption(
    "细化课程目标与毕业要求的支撑关系",
    "The relationship between curriculum objectives and graduation requirements",
  )
  let n = calc.max(1, indicator-headers.len())
  let col-widths = (36fr,) + (64fr / n,) * n
  block(above: 0pt, below: 4pt, breakable: true)[
    #set par(first-line-indent: 0pt, leading: 0.48em, spacing: 0pt, justify: false)
    #set text(font: syl-fonts.宋体, size: 字号.五号)
    #table(
      columns: col-widths,
      stroke: 0.5pt + black,
      inset: (x: 4.5pt, y: 5.5pt),
      align: center + horizon,
      table.header(
        [#syl-fakebold(size: 字号.五号)[毕业要求指标点 \ Graduation Requirements Indicators]],
        ..indicator-headers.map(h => syl-fakebold(size: 字号.五号)[#h]),
      ),
      ..rows.flatten(),
    )
  ]
}

#let syl-olist(items) = {
  for it in items {
    block(above: 11.4pt, below: 11.4pt)[
      #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: true)
      #pad(left: 2em)[#it.label#it.body]
    ]
    if it.children.len() > 0 {
      for sub in it.children {
        block(above: 11.4pt, below: 11.4pt)[
          #set par(first-line-indent: 0pt, leading: 11.4pt, spacing: 0pt, justify: true)
          #pad(left: 4em)[#sub.label#sub.body]
        ]
      }
    }
  }
}

#let syl-generic-table(headers, rows, aligns: ()) = block(above: 6pt, below: 8pt, breakable: true)[
  #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
  #set text(font: syl-fonts.宋体, size: 字号.五号)
  #let col-n = if headers.len() > 0 { headers.len() } else if rows.len() > 0 { rows.at(0).len() } else { 1 }
  #table(
    columns: (1fr,) * calc.max(1, col-n),
    stroke: 0.5pt + black,
    inset: (x: 4pt, y: 4.5pt),
    align: (x, y) => if y == 0 { center + horizon } else if x < aligns.len() { aligns.at(x) + horizon } else { center + horizon },
    ..if headers.len() > 0 {
      (table.header(..headers.map(h => syl-fakebold(size: 字号.五号)[#h])),)
    } else {
      ()
    },
    ..rows.flatten(),
  )
]
