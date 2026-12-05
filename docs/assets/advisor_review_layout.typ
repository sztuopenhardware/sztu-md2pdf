// SZTU Undergraduate Thesis Advisor Evaluation Form Typst Layout (2026 calibrated spec)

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

#let ar-fonts = if sztu-reading {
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

#let ar-fakebold(font: auto, size: auto, body) = {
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

#let ar-date-line(y, m, d) = {
  set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
  text(font: ar-fonts.宋体, size: 字号.四号)[
    #box(width: 10mm, align(center)[#y])#text(font: ar-fonts.黑体)[年]#box(width: 8.5mm, align(center)[#m])#text(font: ar-fonts.黑体)[月]#box(width: 8.5mm, align(center)[#d])#text(font: ar-fonts.黑体)[日]
  ]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.803mm, right: 29.878mm),
  header: none,
  footer: none,
)
#set text(font: ar-fonts.宋体, size: 字号.四号, lang: "zh", region: "cn")
#set par(justify: true, leading: 1.6pt, spacing: 5.6pt, first-line-indent: 0pt)
#show strong: it => ar-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: ar-fonts.等宽, size: 9.5pt, top-edge: "ascender", bottom-edge: "descender")
  it
}
#show raw.where(block: false): set text(font: ar-fonts.等宽)

#let sztu-advisor-review(comment: [], division: [], has-comment: false, has-division: false) = {
  show link: set text(fill: black)

  // Fixed header block locking table top at y = 58.42 mm
  block(above: 0pt, below: 0pt, width: 150.319mm, height: 33.02mm, breakable: false)[
    #place(top + left, dy: 2.68mm, box(width: 100%)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #align(center)[#ar-fakebold(font: ar-fonts.标题黑体, size: 字号.小二)[深圳技术大学本科毕业论文(设计)]]
    ])
    #place(top + left, dy: 13.69mm, box(width: 100%)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #align(center)[#ar-fakebold(font: ar-fonts.标题黑体, size: 字号.小二)[指导教师评审表]]
    ])
    #place(top + left, dx: 4.807mm, dy: 25.03mm)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: ar-fonts.黑体, size: 字号.三号)[学院：]#text(font: ar-fonts.宋体, size: 字号.三号)[#ar-info.at("department", default: "")]
    ]
    #place(top + left, dx: 92.297mm, dy: 25.03mm)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: ar-fonts.黑体, size: 字号.三号)[专业：]#text(font: ar-fonts.宋体, size: 字号.三号)[#ar-info.at("major", default: "")]
    ]
  ]

  let ar-kv(label, val, leading-val: 4.2pt) = {
    set par(first-line-indent: 0pt, leading: leading-val, spacing: 0pt, justify: false)
    text(font: ar-fonts.黑体, size: 字号.四号)[#label] + text(font: ar-fonts.宋体, size: 字号.四号)[#val]
  }

  let comment-head = block(above: 0pt, below: 4pt, sticky: true)[
    #set par(first-line-indent: 0pt, leading: 5.5pt, spacing: 0pt, justify: true)
    #text(font: ar-fonts.黑体, size: 字号.四号)[指导教师评语]#text(font: ar-fonts.宋体, size: 字号.五号)[（从选题价值和难度、工作量、工作态度、材料翔实性与论证严密性、创新性、撰写水平与规范性等方面进行评述）]#text(font: ar-fonts.宋体, size: 字号.四号)[：]
  ]

  let ar-body-block(body) = block(above: 0pt, below: 0pt, width: 100%)[
    #set text(font: ar-fonts.宋体, size: 字号.四号, top-edge: 14pt * 0.85, bottom-edge: -14pt * 0.15)
    #set par(justify: true, leading: 1.6pt, spacing: 5.6pt, first-line-indent: (amount: 2em, all: true))
    #show heading: it => block(
      above: 5pt,
      below: 2.5pt,
      sticky: true,
      par(first-line-indent: 0pt, justify: false, leading: 1.6pt, spacing: 0pt)[
        #ar-fakebold(font: ar-fonts.宋体, size: 字号.四号)[#it.body]
      ],
    )
    #set list(indent: 2em, body-indent: 0.25em, spacing: 3pt)
    #set enum(indent: 2em, body-indent: 0.25em, spacing: 3pt)
    #show list: set par(first-line-indent: 0pt)
    #show enum: set par(first-line-indent: 0pt)
    #body
  ]

  let comment-body = if has-comment { ar-body-block(comment) } else { [] }

  let division-head = block(above: 0pt, below: 3pt, sticky: true)[
    #set par(first-line-indent: 0pt, leading: 4pt, spacing: 0pt, justify: true)
    #text(font: ar-fonts.黑体, size: 字号.四号)[毕业论文（设计）的分工情况：]#text(font: ar-fonts.宋体, size: 字号.五号)[（合作一个论文（设计）题目时填写）]
  ]

  let division-body = if has-division { ar-body-block(division) } else { [] }

  let sign-tail = box(width: 146.509mm, height: 18pt)[
    #place(top + left, dx: 32.18mm, dy: 0pt)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: ar-fonts.黑体, size: 字号.四号)[指导教师签名：]
      #box(width: 30.5mm, align(center)[
        #text(font: ar-fonts.宋体, size: 字号.四号)[#ar-info.at("advisor-sign", default: "")]
      ])
    ]
    #place(top + left, dx: 97.5mm, dy: 0pt)[
      #ar-date-line(
        ar-info.at("advisor-year", default: ""),
        ar-info.at("advisor-month", default: ""),
        ar-info.at("advisor-day", default: ""),
      )
    ]
  ]

  context {
    let title-node = ar-kv("论文（设计）题目：", ar-info.at("title-single", default: ""), leading-val: 4.2pt)
    let title-m = measure(block(width: 146.509mm)[#title-node])
    let r0-h = calc.max(11.176mm, title-m.height + 6mm)
    let title-delta = r0-h - 11.176mm

    let r3-target = 122.216mm - title-delta
    let r3-inner-target = r3-target - 5.2mm
    let top-part = [
      #comment-head
      #comment-body
    ]
    let top-h = measure(block(width: 146.509mm)[#top-part]).height
    let tail-h = measure(block(width: 146.509mm)[#sign-tail]).height
    let pad-r3 = calc.max(4mm, r3-inner-target - top-h - tail-h)

    let r4-inner-target = 45.66mm - 4.0mm
    let div-part = [
      #division-head
      #division-body
    ]
    let div-h = measure(block(width: 146.509mm)[#div-part]).height
    let pad-r4 = calc.max(0pt, r4-inner-target - div-h)

    set table(stroke: 0.5pt + black, inset: (x: 1.905mm, y: 0mm))
    block(above: 0pt, below: 0pt, width: 150.319mm)[#table(
      columns: (75.1595mm, 75.1595mm),
      rows: (r0-h, 11.176mm, 11.176mm, auto, auto, 11.176mm),
      // R0
      table.cell(colspan: 2, align: left + horizon)[#title-node],
      // R1
      table.cell(align: left + horizon)[#ar-kv("姓名：", ar-info.at("author", default: ""))],
      table.cell(align: left + horizon)[#ar-kv("学号：", ar-info.at("student-id", default: ""))],
      // R2
      table.cell(align: left + horizon)[#ar-kv("指导教师姓名：", ar-info.at("supervisor", default: ""))],
      table.cell(align: left + horizon)[#ar-kv("职称：", ar-info.at("supervisor-title", default: ""))],
      // R3
      table.cell(colspan: 2, align: left + top, inset: (x: 1.905mm, top: 3.2mm, bottom: 2.0mm))[
        #block(above: 0pt, below: 0pt, width: 100%)[#top-part]
        #v(pad-r3, weak: true)
        #block(above: 0pt, below: 0pt, width: 100%)[#sign-tail]
      ],
      // R4
      table.cell(colspan: 2, align: left + top, inset: (x: 1.905mm, top: 2.0mm, bottom: 2.0mm))[
        #block(above: 0pt, below: 0pt, width: 100%)[#div-part]
        #if pad-r4 > 0pt { v(pad-r4, weak: true) }
      ],
      // R5
      table.cell(colspan: 2, align: left + horizon)[
        #ar-kv("建议成绩：", ar-info.at("suggested-score", default: ""))
      ],
    )]
  }
}
