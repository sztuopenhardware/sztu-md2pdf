// SZTU Undergraduate Thesis Reviewer Evaluation Form Typst Layout (1:1 port of 6 评阅人评审表.doc)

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
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei"),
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
    #box(width: 30pt, align(center)[#y])年#box(width: 22pt, align(center)[#m])月#box(width: 22pt, align(center)[#d])日
  ]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.8mm, right: 29.8mm),
  header: none,
  footer: none,
)
#set text(font: rv-fonts.宋体, size: 字号.四号, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.75em, spacing: 0.5em, first-line-indent: 0pt)
#show strong: it => rv-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: rv-fonts.等宽, size: 9.5pt)
  it
}
#show raw.where(block: false): set text(font: rv-fonts.等宽)

#let sztu-review(comment: [], has-comment: false) = {
  show link: set text(fill: black)

  // Title block
  block(above: 0pt, below: 12pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0.45em, justify: false)
    #align(center)[
      #rv-fakebold(font: rv-fonts.黑体, size: 字号.小二)[深圳技术大学本科毕业论文(设计)]
    ]
    #align(center)[
      #rv-fakebold(font: rv-fonts.黑体, size: 字号.小二)[评阅人评审表]
    ]
  ]

  // Subtitle row: 学院 / 专业
  block(above: 0pt, below: 8pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
    #grid(
      columns: (1fr, 1fr),
      column-gutter: 8pt,
      [
        #text(font: rv-fonts.黑体, size: 字号.四号)[学院：]
        #text(font: rv-fonts.宋体, size: 字号.四号)[#rv-info.at("department", default: "")]
      ],
      [
        #text(font: rv-fonts.黑体, size: 字号.四号)[专业：]
        #text(font: rv-fonts.宋体, size: 字号.四号)[#rv-info.at("major", default: "")]
      ],
    )
  ]

  let rv-kv(label, val) = {
    set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: false)
    text(font: rv-fonts.黑体, size: 字号.四号)[#label]
    text(font: rv-fonts.宋体, size: 字号.四号)[#val]
  }

  let comment-head = block(above: 0pt, below: 8pt, sticky: true)[
    #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: true)
    #text(font: rv-fonts.黑体, size: 字号.四号)[评阅教师评语（从选题价值和难度、工作量、材料翔实性与论证严密性、创新性、撰写的水平与规范性等方面进行评述）：]
  ]

  let comment-body = if has-comment {
    block(above: 0pt, below: 0pt, width: 100%)[
      #set text(font: rv-fonts.宋体, size: 字号.小四)
      #set par(justify: true, leading: 0.8em, spacing: 0.55em, first-line-indent: (amount: 2em, all: true))
      #show heading: it => block(
        above: 6pt,
        below: 3pt,
        sticky: true,
        par(first-line-indent: 0pt, justify: false, leading: 0.6em, spacing: 0pt)[
          #rv-fakebold(font: rv-fonts.宋体, size: 字号.小四)[#it.body]
        ],
      )
      #set list(indent: 2em, body-indent: 0.4em, spacing: 4pt)
      #set enum(indent: 2em, body-indent: 0.4em, spacing: 4pt)
      #show list: set par(first-line-indent: 0pt)
      #show enum: set par(first-line-indent: 0pt)
      #comment
    ]
  } else {
    []
  }

  let sign-tail = block(above: 10pt, below: 0pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
    #align(right)[
      #text(font: rv-fonts.黑体, size: 字号.四号)[签名：]
      #box(width: 85pt, align(center)[
        #text(font: rv-fonts.宋体, size: 字号.四号)[#rv-info.at("reviewer-sign", default: "")]
      ])
      #h(6pt)
      #rv-date-line(
        rv-info.at("review-year", default: ""),
        rv-info.at("review-month", default: ""),
        rv-info.at("review-day", default: ""),
      )
    ]
  ]

  {
    set table(stroke: 0.5pt + black, inset: (x: 3mm, y: 2.5mm))
    table(
      columns: (213.0fr, 213.1fr),
      rows: (auto, 34pt, 34pt, auto, 38pt),
      // R0
      table.cell(colspan: 2, align: left + horizon)[
        #grid(columns: (0pt, 1fr), box(height: 20pt), rv-kv("论文（设计）题目：", rv-info.at("title-single", default: "")))
      ],
      // R1
      table.cell(align: left + horizon)[#rv-kv("姓名：", rv-info.at("author", default: ""))],
      table.cell(align: left + horizon)[#rv-kv("学号：", rv-info.at("student-id", default: ""))],
      // R2
      table.cell(align: left + horizon)[#rv-kv("评阅教师姓名：", rv-info.at("reviewer", default: ""))],
      table.cell(align: left + horizon)[#rv-kv("职称：", rv-info.at("reviewer-title", default: ""))],
      // R3
      table.cell(colspan: 2, align: left + top)[
        #layout(bounds => context {
          let top-part = [
            #comment-head
            #comment-body
          ]
          let top-h = measure(block(width: bounds.width)[#top-part]).height
          let tail-h = measure(block(width: bounds.width)[#sign-tail]).height
          let target-inner-h = 385pt
          let pad-h = calc.max(12pt, target-inner-h - top-h - tail-h)
          [
            #top-part
            #v(pad-h)
            #sign-tail
          ]
        })
      ],
      // R4
      table.cell(colspan: 2, align: left + horizon)[
        #rv-kv("建议成绩：", rv-info.at("suggested-score", default: ""))
      ],
    )
  }
}
