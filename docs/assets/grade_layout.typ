// SZTU Undergraduate Thesis Grade Assessment Typst Layout (1:1 port of 8 成绩考核表.doc)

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
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei"),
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
    #box(width: 30pt, align(center)[#y])#text(font: gr-fonts.黑体)[年]#box(width: 22pt, align(center)[#m])#text(font: gr-fonts.黑体)[月]#box(width: 22pt, align(center)[#d])#text(font: gr-fonts.黑体)[日]
  ]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.8mm, right: 29.8mm),
  header: none,
  footer: none,
)
#set text(font: gr-fonts.宋体, size: 字号.四号, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.75em, spacing: 0.5em, first-line-indent: 0pt)
#show strong: it => gr-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: gr-fonts.等宽, size: 9.5pt)
  it
}
#show raw.where(block: false): set text(font: gr-fonts.等宽)

#let sztu-grade(opinion: [], has-opinion: false) = {
  show link: set text(fill: black)

  // Title block
  block(above: 0pt, below: 12pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0.45em, justify: false)
    #align(center)[
      #gr-fakebold(font: gr-fonts.黑体, size: 字号.小二)[深圳技术大学本科毕业论文(设计)]
    ]
    #align(center)[
      #gr-fakebold(font: gr-fonts.黑体, size: 字号.小二)[成绩考核表]
    ]
  ]

  // Subtitle row: 学院 / 专业
  block(above: 0pt, below: 8pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
    #grid(
      columns: (1fr, 1fr),
      column-gutter: 8pt,
      [
        #text(font: gr-fonts.黑体, size: 字号.四号)[学院：]
        #text(font: gr-fonts.宋体, size: 字号.四号)[#gr-info.at("department", default: "")]
      ],
      [
        #text(font: gr-fonts.黑体, size: 字号.四号)[专业：]
        #text(font: gr-fonts.宋体, size: 字号.四号)[#gr-info.at("major", default: "")]
      ],
    )
  ]

  let gr-kv(label, val) = {
    set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: false)
    text(font: gr-fonts.黑体, size: 字号.四号)[#label]
    text(font: gr-fonts.宋体, size: 字号.四号)[#val]
  }

  let opinion-head = block(above: 0pt, below: 8pt, sticky: true)[
    #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: true)
    #text(font: gr-fonts.黑体, size: 字号.四号)[答辩小组意见：]
    #text(font: gr-fonts.宋体, size: 字号.小四)[（从选题价值和难度、工作量、工作态度、论文的创新性、论证的严密性和论文撰写规范性、答辩中表现等方面给予评价）]
  ]

  let opinion-body = if has-opinion {
    block(above: 0pt, below: 0pt, width: 100%)[
      #set text(font: gr-fonts.宋体, size: 字号.小四)
      #set par(justify: true, leading: 0.8em, spacing: 0.55em, first-line-indent: (amount: 2em, all: true))
      #show heading: it => block(
        above: 6pt,
        below: 3pt,
        sticky: true,
        par(first-line-indent: 0pt, justify: false, leading: 0.6em, spacing: 0pt)[
          #gr-fakebold(font: gr-fonts.宋体, size: 字号.小四)[#it.body]
        ],
      )
      #set list(indent: 2em, body-indent: 0.4em, spacing: 4pt)
      #set enum(indent: 2em, body-indent: 0.4em, spacing: 4pt)
      #show list: set par(first-line-indent: 0pt)
      #show enum: set par(first-line-indent: 0pt)
      #opinion
    ]
  } else {
    []
  }

  let sign-tail = block(above: 10pt, below: 0pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
    #align(right)[
      #text(font: gr-fonts.黑体, size: 字号.四号)[组长签名：]
      #box(width: 85pt, align(center)[
        #text(font: gr-fonts.宋体, size: 字号.四号)[#gr-info.at("chair-sign", default: "")]
      ])
      #h(6pt)
      #gr-date-line(
        gr-info.at("grade-year", default: ""),
        gr-info.at("grade-month", default: ""),
        gr-info.at("grade-day", default: ""),
      )
    ]
  ]

  {
    set table(stroke: 0.5pt + black, inset: (x: 3mm, y: 2.5mm))
    table(
      columns: (213.0fr, 213.1fr),
      rows: (auto, 34pt, auto, auto, 38pt),
      // R0
      table.cell(colspan: 2, align: left + horizon)[
        #grid(columns: (0pt, 1fr), box(height: 20pt), gr-kv("论文（设计）题目：", gr-info.at("title-single", default: "")))
      ],
      // R1
      table.cell(align: left + horizon)[#gr-kv("姓名：", gr-info.at("author", default: ""))],
      table.cell(align: left + horizon)[#gr-kv("学号：", gr-info.at("student-id", default: ""))],
      // R2: 答辩小组成员签名
      table.cell(colspan: 2, align: left + top)[
        #grid(
          columns: (0pt, 1fr),
          box(height: 56pt),
          {
            set par(first-line-indent: 0pt, leading: 0.65em, spacing: 4pt, justify: false)
            text(font: gr-fonts.黑体, size: 字号.四号)[答辩小组成员签名：]
            let signs = str(gr-info.at("committee-signs", default: ""))
            if signs != "" {
              [\ #text(font: gr-fonts.宋体, size: 字号.小四)[#signs]]
            }
          },
        )
      ],
      // R3: 答辩小组意见
      table.cell(colspan: 2, align: left + top)[
        #layout(bounds => context {
          let top-part = [
            #opinion-head
            #opinion-body
          ]
          let top-h = measure(block(width: bounds.width)[#top-part]).height
          let tail-h = measure(block(width: bounds.width)[#sign-tail]).height
          let target-inner-h = 330pt
          let pad-h = calc.max(12pt, target-inner-h - top-h - tail-h)
          [
            #top-part
            #v(pad-h)
            #sign-tail
          ]
        })
      ],
      // R4: 最终成绩
      table.cell(colspan: 2, align: left + horizon)[
        #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: false)
        #text(font: gr-fonts.黑体, size: 字号.四号)[毕业论文（设计）成绩]
        #text(font: gr-fonts.黑体, size: 字号.五号)[（如有小数点，请四舍五入保留整数）：]
        #text(font: gr-fonts.宋体, size: 字号.四号)[#gr-info.at("final-score", default: "")]
      ],
    )
  }
}
