// SZTU Undergraduate Thesis Reviewer Evaluation Form Typst Layout (2026 calibrated spec)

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

#let rv-fonts = if sztu-reading {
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

#let rv-fakebold(font: auto, size: auto, body) = {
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

#let rv-date-line(y, m, d) = {
  set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
  text(font: rv-fonts.宋体, size: 字号.四号)[
    #box(width: 12.35mm, align(center)[#y])年#box(width: 9.88mm, align(center)[#m])月#box(width: 9.88mm, align(center)[#d])日
  ]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.803mm, right: 29.878mm),
  header: none,
  footer: none,
)
#set text(font: rv-fonts.宋体, size: 字号.五号, lang: "zh", region: "cn")
#set par(justify: true, leading: 5.1pt, spacing: 5.1pt, first-line-indent: 0pt)
#show strong: it => rv-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: rv-fonts.等宽, size: 9.5pt, top-edge: "ascender", bottom-edge: "descender")
  it
}
#show raw.where(block: false): set text(font: rv-fonts.等宽)

#let sztu-review(comment: [], has-comment: false) = {
  show link: set text(fill: black)

  // Fixed header block locking table top at y = 58.42 mm
  block(above: 0pt, below: 0pt, width: 150.319mm, height: 33.02mm, breakable: false)[
    #place(top + left, dy: 2.68mm, box(width: 100%)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #align(center)[#rv-fakebold(font: rv-fonts.标题黑体, size: 字号.小二)[深圳技术大学本科毕业论文(设计)]]
    ])
    #place(top + left, dy: 13.69mm, box(width: 100%)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #align(center)[#rv-fakebold(font: rv-fonts.标题黑体, size: 字号.小二)[评阅人评审表]]
    ])
    #place(top + left, dx: 4.807mm, dy: 25.03mm)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #rv-fakebold(font: rv-fonts.黑体, size: 字号.三号)[学院：]#text(font: rv-fonts.宋体, size: 字号.三号)[#rv-info.at("department", default: "")]
    ]
    #place(top + left, dx: 92.297mm, dy: 25.03mm)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #rv-fakebold(font: rv-fonts.黑体, size: 字号.三号)[专业：]#text(font: rv-fonts.宋体, size: 字号.三号)[#rv-info.at("major", default: "")]
    ]
  ]

  let rv-kv(label, val, leading-val: 4.2pt) = {
    set par(first-line-indent: 0pt, leading: leading-val, spacing: 0pt, justify: false)
    text(font: rv-fonts.黑体, size: 字号.四号)[#label] + text(font: rv-fonts.宋体, size: 字号.四号)[#val]
  }

  let comment-head = block(above: 0pt, below: 4pt, sticky: true)[
    #set par(first-line-indent: 0pt, leading: 5.5pt, spacing: 0pt, justify: true)
    #text(font: rv-fonts.黑体, size: 字号.四号)[评阅教师评语]#text(font: rv-fonts.宋体, size: 字号.五号)[（从选题价值和难度、工作量、材料翔实性与论证严密性、创新性、撰写的水平与规范性等方面进行评述）]#text(font: rv-fonts.黑体, size: 字号.四号)[：]
  ]

  let comment-body = if has-comment {
    block(above: 0pt, below: 0pt, width: 100%)[
      #set text(font: rv-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
      #set par(justify: true, leading: 5.1pt, spacing: 5.1pt, first-line-indent: (amount: 2em, all: true))
      #show heading: it => block(
        above: 5pt,
        below: 2.5pt,
        sticky: true,
        par(first-line-indent: 0pt, justify: false, leading: 5.1pt, spacing: 0pt)[
          #rv-fakebold(font: rv-fonts.宋体, size: 字号.五号)[#it.body]
        ],
      )
      #set list(indent: 2em, body-indent: 0.25em, spacing: 3pt)
      #set enum(indent: 2em, body-indent: 0.25em, spacing: 3pt)
      #show list: set par(first-line-indent: 0pt)
      #show enum: set par(first-line-indent: 0pt)
      #comment
    ]
  } else {
    []
  }

  let sign-tail = box(width: 146.509mm, height: 18pt)[
    #place(top + left, dx: 35.88mm, dy: 0pt)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: rv-fonts.黑体, size: 字号.四号)[签名：]
      #box(width: 34mm, align(center)[
        #text(font: rv-fonts.宋体, size: 字号.四号)[#rv-info.at("reviewer-sign", default: "")]
      ])
    ]
    #place(top + left, dx: 90.19mm, dy: 0pt)[
      #rv-date-line(
        rv-info.at("review-year", default: ""),
        rv-info.at("review-month", default: ""),
        rv-info.at("review-day", default: ""),
      )
    ]
  ]

  context {
    let title-node = rv-kv("论文（设计）题目：", rv-info.at("title-single", default: ""), leading-val: 4.2pt)
    let title-m = measure(block(width: 146.509mm)[#title-node])
    let r0-h = calc.max(11.176mm, title-m.height + 6mm)
    let title-delta = r0-h - 11.176mm
    let r3-target = 167.876mm - title-delta
    let r3-inner-target = r3-target - 5.2mm
    let top-part = [
      #comment-head
      #comment-body
    ]
    let top-h = measure(block(width: 146.509mm)[#top-part]).height
    let tail-h = measure(block(width: 146.509mm)[#sign-tail]).height
    let pad-h = calc.max(4mm, r3-inner-target - top-h - tail-h)

    set table(stroke: 0.5pt + black, inset: (x: 1.905mm, y: 0mm))
    block(above: 0pt, below: 0pt, width: 150.319mm)[#table(
      columns: (75.1595mm, 75.1595mm),
      rows: (r0-h, 11.176mm, 11.176mm, auto, 11.176mm),
      // R0
      table.cell(colspan: 2, align: left + horizon)[#title-node],
      // R1
      table.cell(align: left + horizon)[#rv-kv("姓名：", rv-info.at("author", default: ""))],
      table.cell(align: left + horizon)[#rv-kv("学号：", rv-info.at("student-id", default: ""))],
      // R2
      table.cell(align: left + horizon)[#rv-kv("评阅教师姓名：", rv-info.at("reviewer", default: ""))],
      table.cell(align: left + horizon)[#rv-kv("职称：", rv-info.at("reviewer-title", default: ""))],
      // R3
      table.cell(colspan: 2, align: left + top, inset: (x: 1.905mm, top: 3.2mm, bottom: 2.0mm))[
        #block(above: 0pt, below: 0pt, width: 100%)[#top-part]
        #v(pad-h, weak: true)
        #block(above: 0pt, below: 0pt, width: 100%)[#sign-tail]
      ],
      // R4
      table.cell(colspan: 2, align: left + horizon)[
        #rv-kv("建议成绩：", rv-info.at("suggested-score", default: ""))
      ],
    )]
  }
}
