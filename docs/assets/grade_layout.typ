// SZTU Undergraduate Thesis Grade Assessment Typst Layout (2026 calibrated spec)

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

#let gr-fonts = if sztu-reading {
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

#let gr-fakebold(font: auto, size: auto, body) = {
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

#let gr-date-line(y, m, d) = {
  set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
  text(font: gr-fonts.宋体, size: 字号.四号)[
    #box(width: 12.35mm, align(center)[#y])#text(font: gr-fonts.黑体)[年]#box(width: 9.88mm, align(center)[#m])#text(font: gr-fonts.黑体)[月]#box(width: 9.88mm, align(center)[#d])#text(font: gr-fonts.黑体)[日]
  ]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.803mm, right: 29.878mm),
  header: none,
  footer: none,
)
#set text(font: gr-fonts.宋体, size: 字号.五号, lang: "zh", region: "cn")
#set par(justify: true, leading: 5.1pt, spacing: 5.1pt, first-line-indent: 0pt)
#show strong: it => gr-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: gr-fonts.等宽, size: 9.5pt, top-edge: "ascender", bottom-edge: "descender")
  it
}
#show raw.where(block: false): set text(font: gr-fonts.等宽)

#let sztu-grade(opinion: [], has-opinion: false) = {
  show link: set text(fill: black)

  // Fixed header block locking table top at y = 58.42 mm
  block(above: 0pt, below: 0pt, width: 150.319mm, height: 33.02mm, breakable: false)[
    #place(top + left, dy: 2.68mm, box(width: 100%)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #align(center)[#gr-fakebold(font: gr-fonts.标题黑体, size: 字号.小二)[深圳技术大学本科毕业论文(设计)]]
    ])
    #place(top + left, dy: 13.76mm, box(width: 100%)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #align(center)[#gr-fakebold(font: gr-fonts.标题黑体, size: 字号.小二)[成绩考核表]]
    ])
    #place(top + left, dx: 1.987mm, dy: 25.03mm)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: gr-fonts.黑体, size: 字号.三号)[学院：]#text(font: gr-fonts.宋体, size: 字号.三号)[#gr-info.at("department", default: "")]
    ]
    #place(top + left, dx: 89.467mm, dy: 25.03mm)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: gr-fonts.黑体, size: 字号.三号)[专业：]#text(font: gr-fonts.宋体, size: 字号.三号)[#gr-info.at("major", default: "")]
    ]
  ]

  let gr-kv(label, val, leading-val: 4.2pt) = {
    set par(first-line-indent: 0pt, leading: leading-val, spacing: 0pt, justify: false)
    text(font: gr-fonts.黑体, size: 字号.四号)[#label] + text(font: gr-fonts.宋体, size: 字号.四号)[#val]
  }

  let opinion-head = block(above: 0pt, below: 4pt, sticky: true)[
    #set par(first-line-indent: 0pt, leading: 8pt, spacing: 0pt, justify: true)
    #text(font: gr-fonts.黑体, size: 字号.四号)[答辩小组意见：]#text(font: gr-fonts.宋体, size: 字号.五号)[（从选题价值和难度、工作量、工作态度、论文的创新性、论证的严密性和论文撰写规范性、答辩中表现等方面给予评价）]
  ]

  let opinion-body = if has-opinion {
    block(above: 0pt, below: 0pt, width: 100%)[
      #set text(font: gr-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
      #set par(justify: true, leading: 5.1pt, spacing: 5.1pt, first-line-indent: (amount: 2em, all: true))
      #show heading: it => block(
        above: 5pt,
        below: 2.5pt,
        sticky: true,
        par(first-line-indent: 0pt, justify: false, leading: 5.1pt, spacing: 0pt)[
          #gr-fakebold(font: gr-fonts.宋体, size: 字号.五号)[#it.body]
        ],
      )
      #set list(indent: 2em, body-indent: 0.25em, spacing: 3pt)
      #set enum(indent: 2em, body-indent: 0.25em, spacing: 3pt)
      #show list: set par(first-line-indent: 0pt)
      #show enum: set par(first-line-indent: 0pt)
      #opinion
    ]
  } else {
    []
  }

  let sign-tail = box(width: 146.509mm, height: 18pt)[
    #place(top + left, dx: 27.24mm, dy: 0pt)[
      #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
      #text(font: gr-fonts.黑体, size: 字号.四号)[组长签名：]
      #box(width: 34mm, align(center)[
        #text(font: gr-fonts.宋体, size: 字号.四号)[#gr-info.at("chair-sign", default: "")]
      ])
    ]
    #place(top + left, dx: 96.37mm, dy: 0pt)[
      #gr-date-line(
        gr-info.at("grade-year", default: ""),
        gr-info.at("grade-month", default: ""),
        gr-info.at("grade-day", default: ""),
      )
    ]
  ]

  context {
    let title-node = gr-kv("论文（设计）题目：", gr-info.at("title-single", default: ""), leading-val: 4.2pt)
    let title-m = measure(block(width: 146.509mm)[#title-node])
    let r0-h = calc.max(11.176mm, title-m.height + 6mm)
    let title-delta = r0-h - 11.176mm
    let r3-target = 145.515mm - title-delta
    let r3-inner-target = r3-target - 4.0mm
    let top-part = [
      #opinion-head
      #opinion-body
    ]
    let top-h = measure(block(width: 146.509mm)[#top-part]).height
    let tail-h = measure(block(width: 146.509mm)[#sign-tail]).height
    let pad-h = calc.max(4mm, r3-inner-target - top-h - tail-h)

    set table(stroke: 0.5pt + black, inset: (x: 1.905mm, y: 0mm))
    block(above: 0pt, below: 0pt, width: 150.319mm)[#table(
      columns: (75.1595mm, 75.1595mm),
      rows: (r0-h, 11.176mm, 32.183mm, auto, 12.53mm),
      // R0
      table.cell(colspan: 2, align: left + horizon)[#title-node],
      // R1
      table.cell(align: left + horizon)[#gr-kv("姓名：", gr-info.at("author", default: ""))],
      table.cell(align: left + horizon)[#gr-kv("学号：", gr-info.at("student-id", default: ""))],
      // R2: 答辩小组成员签名
      table.cell(colspan: 2, align: left + top, inset: (x: 1.905mm, top: 2.0mm, bottom: 1.5mm))[
        #set par(first-line-indent: 0pt, leading: 5.1pt, spacing: 4pt, justify: false)
        #text(font: gr-fonts.黑体, size: 字号.四号)[答辩小组成员签名：]
        #let signs = str(gr-info.at("committee-signs", default: ""))
        #if signs != "" {
          [\ #text(font: gr-fonts.宋体, size: 字号.五号)[#signs]]
        }
      ],
      // R3: 答辩小组意见
      table.cell(colspan: 2, align: left + top, inset: (x: 1.905mm, top: 2.0mm, bottom: 2.0mm))[
        #block(above: 0pt, below: 0pt, width: 100%)[#top-part]
        #v(pad-h, weak: true)
        #block(above: 0pt, below: 0pt, width: 100%)[#sign-tail]
      ],
      // R4: 最终成绩
      table.cell(colspan: 2, align: left + horizon)[
        #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
        #text(font: gr-fonts.黑体, size: 字号.四号)[毕业论文（设计）成绩]#text(font: gr-fonts.宋体, size: 字号.五号)[（如有小数点，请四舍五入保留整数）]#text(font: gr-fonts.黑体, size: 字号.四号)[：]#text(font: gr-fonts.宋体, size: 字号.四号)[#gr-info.at("final-score", default: "")]
      ],
    )]
  }
}
