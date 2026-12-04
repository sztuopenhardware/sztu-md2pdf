// SZTU Undergraduate Thesis Defense Record Typst Layout (2026 calibrated spec)

#let 字号 = (
  大号: 36pt,
  一号: 24pt,
  二号: 22pt,
  小二: 18pt,
  三号: 16pt,
  小三: 15pt,
  四号: 14pt,
  小四: 12pt,
  五号: 10.5pt,
  小五: 9pt,
)

#let df-fonts = if sztu-reading {
  (
    宋体: "Noto Serif SC",
    黑体: "Noto Serif SC",
    标题黑体: "Noto Serif SC",
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei"),
    标题黑体: "SimHei",
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let df-fakebold(font: auto, size: auto, body) = {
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

#let df-justify-label(s, width: 2.5em) = {
  let parts = s.clusters()
  box(width: width)[#parts.join(h(1fr))]
}

#let df-cell-val(val, align-mode: center, size: 字号.小四, leading-val: 3.6pt) = {
  let s = str(val)
  if s == "" {
    []
  } else {
    align(align-mode + horizon)[
      #set par(first-line-indent: 0pt, leading: leading-val, spacing: 0pt, justify: false)
      #text(font: df-fonts.宋体, size: size)[#s]
    ]
  }
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.803mm, right: 29.878mm),
  header: none,
  footer: none,
)
#set text(font: df-fonts.宋体, size: 字号.五号, lang: "zh", region: "cn")
#set par(justify: true, leading: 5.1pt, spacing: 5.1pt, first-line-indent: 0pt)
#show strong: it => df-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: df-fonts.等宽, size: 9.5pt, top-edge: "ascender", bottom-edge: "descender")
  it
}
#show raw.where(block: false): set text(font: df-fonts.等宽)

#let sztu-defense(qa: [], has-qa: false) = {
  show link: set text(fill: black)

  // Fixed header block locking table top at y = 69.427 mm
  block(above: 0pt, below: 0pt, width: 150.319mm, height: 44.027mm, breakable: false)[
    #place(top + left, dy: 2.68mm, box(width: 100%)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #align(center)[#df-fakebold(font: df-fonts.标题黑体, size: 字号.小二)[深圳技术大学本科毕业论文（设计）]]
    ])
    #place(top + left, dy: 13.69mm, box(width: 100%)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #align(center)[#df-fakebold(font: df-fonts.标题黑体, size: 字号.小二)[答辩记录表]]
    ])
    #place(top + left, dx: 1.947mm, dy: 36.63mm)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: df-fonts.黑体, size: 字号.小四)[答辩时间：]#text(font: df-fonts.宋体, size: 字号.小四)[#df-info.at("defense-time", default: "")]
    ]
    #place(top + left, dx: 82.417mm, dy: 36.63mm)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: df-fonts.黑体, size: 字号.小四)[地点：]#text(font: df-fonts.宋体, size: 字号.小四)[#df-info.at("defense-place", default: "")]
    ]
  ]

  let df-hlabel(txt) = {
    set par(first-line-indent: 0pt, leading: 3.6pt, spacing: 0pt, justify: false)
    text(font: df-fonts.黑体, size: 字号.小四)[#txt]
  }

  let qa-head = block(above: 0pt, below: 4pt, sticky: true)[
    #set par(first-line-indent: 2.5em, leading: 5.1pt, spacing: 0pt, justify: true)
    #text(font: df-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)[答辩小组（学院答辩委员会）对学生毕业设计（论文）的陈述提出的问题及学生的回答情况：]
  ]

  let qa-body = if has-qa {
    block(above: 0pt, below: 0pt, width: 100%)[
      #set text(font: df-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
      #set par(justify: true, leading: 5.1pt, spacing: 5.1pt, first-line-indent: 0pt)
      #show heading: it => block(
        above: 4pt,
        below: 2pt,
        sticky: true,
        par(first-line-indent: 0pt, justify: false, leading: 5.1pt, spacing: 0pt)[
          #df-fakebold(font: df-fonts.宋体, size: 字号.五号)[#it.body]
        ],
      )
      #set list(indent: 1.5em, body-indent: 0.35em, spacing: 3pt)
      #set enum(indent: 1.5em, body-indent: 0.35em, spacing: 3pt)
      #qa
    ]
  } else {
    []
  }

  let members-str = str(df-info.at("committee-members", default: ""))
  let members-tail = block(above: 0pt, below: 0pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 3.5pt, spacing: 0pt, justify: false)
    #text(font: df-fonts.宋体, size: 字号.五号)[答辩小组（学院答辩委员会）成员名单：#members-str]
  ]

  context {
    let title-node = df-cell-val(df-info.at("title-single", default: ""), align-mode: center, size: 字号.小四, leading-val: 3.6pt)
    let sup-node = df-cell-val(df-info.at("supervisor", default: ""), size: 字号.小四, leading-val: 3.6pt)
    let sup-title-node = df-cell-val(df-info.at("supervisor-title", default: ""), size: 字号.小四, leading-val: 3.6pt)
    let r0-m1 = measure(block(width: 39.123mm)[#title-node]).height
    let r0-m2 = measure(block(width: 17.674mm)[#sup-node]).height
    let r0-m3 = measure(block(width: 23.954mm)[#sup-title-node]).height
    let r0-h = calc.max(11.994mm, calc.max(r0-m1, calc.max(r0-m2, r0-m3)) + 3mm)

    let author-node = df-cell-val(df-info.at("author", default: ""), size: 字号.小四, leading-val: 2.4pt)
    let major-node = df-cell-val(df-info.at("major", default: ""), size: 字号.小四, leading-val: 2.4pt)
    let sid-node = df-cell-val(df-info.at("student-id", default: ""), size: 字号.小四, leading-val: 2.4pt)
    let r1-m1 = measure(block(width: 17.6565mm)[#author-node]).height
    let r1-m2 = measure(block(width: 17.6565mm)[#major-node]).height
    let r1-m3 = measure(block(width: 39.158mm)[#sid-node]).height
    let r1-h = calc.max(11.994mm, calc.max(r1-m1, calc.max(r1-m2, r1-m3)) + 3mm)

    let delta = (r0-h - 11.994mm) + (r1-h - 11.994mm)
    let r2-target = 164.871mm - delta
    let r2-inner-target = r2-target - 4.0mm

    let top-part = [
      #qa-head
      #qa-body
    ]
    let top-h = measure(block(width: 146.509mm)[#top-part]).height
    let tail-h = measure(block(width: 146.509mm)[#members-tail]).height
    let pad-h = calc.max(4mm, r2-inner-target - top-h - tail-h)

    set table(stroke: 0.5pt + black, inset: (x: 1.905mm, y: 0mm))
    block(above: 0pt, below: 0pt, width: 150.319mm)[#table(
      columns: (21.4665mm, 21.4665mm, 21.4665mm, 21.4665mm, 21.4842mm, 15.2047mm, 27.7638mm),
      rows: (r0-h, r1-h, auto),
      // R0
      table.cell(align: center + horizon)[#df-hlabel(df-justify-label("题目", width: 2.5em))],
      table.cell(colspan: 2, align: center + horizon)[#title-node],
      table.cell(align: center + horizon)[#df-hlabel("指导教师\n姓 名")],
      table.cell(align: center + horizon)[#sup-node],
      table.cell(align: center + horizon)[#df-hlabel("职称")],
      table.cell(align: center + horizon)[#sup-title-node],
      // R1
      table.cell(align: center + horizon)[#df-hlabel("学生姓名")],
      table.cell(align: center + horizon)[#author-node],
      table.cell(align: center + horizon)[#df-hlabel("专业")],
      table.cell(align: center + horizon)[#major-node],
      table.cell(align: center + horizon)[#df-hlabel("学号")],
      table.cell(colspan: 2, align: center + horizon)[#sid-node],
      // R2
      table.cell(colspan: 7, align: left + top, inset: (x: 1.905mm, top: 2.0mm, bottom: 2.0mm))[
        #block(above: 0pt, below: 0pt, width: 100%)[#top-part]
        #v(pad-h, weak: true)
        #block(above: 0pt, below: 0pt, width: 100%)[#members-tail]
      ],
    )]
  }

  // Footer signature row below table (y ≈ 264.74 mm)
  block(above: 6.45mm, below: 0pt, width: 150.319mm, breakable: false)[
    #box(width: 150.319mm, height: 14pt)[
      #place(top + left, dx: 11.25mm, dy: 0pt)[
        #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
        #text(font: df-fonts.宋体, size: 字号.五号)[
          记录员：#box(width: 18mm, align(center)[#df-info.at("recorder", default: "")])
        ]
      ]
      #place(top + left, dx: 50.14mm, dy: 0pt)[
        #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
        #text(font: df-fonts.宋体, size: 字号.五号)[
          答辩小组（答辩委员会）组长：#box(width: 22mm, align(center)[#df-info.at("chair", default: "")])
        ]
      ]
      #place(top + left, dx: 122.37mm, dy: 0pt)[
        #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
        #text(font: df-fonts.宋体, size: 字号.五号)[
          #box(width: 5.5mm, align(center)[#df-info.at("defense-year", default: "")])年#box(width: 3.71mm, align(center)[#df-info.at("defense-month", default: "")])月#box(width: 3.71mm, align(center)[#df-info.at("defense-day", default: "")])日
        ]
      ]
    ]
  ]
}
