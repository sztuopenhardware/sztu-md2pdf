// SZTU Undergraduate Thesis Proposal Typst Layout (1:1 port of 2 开题报告.doc)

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

#let pr-fonts = if sztu-reading {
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

#let pr-fakebold(font: auto, size: auto, body) = {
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

#let pr-justify-label(s, width: 4em) = {
  let parts = s.clusters()
  box(width: width)[#parts.join(h(1fr))]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 30.9mm, right: 30.9mm),
  header: none,
  footer: none,
)
#set text(font: pr-fonts.宋体, size: 字号.五号, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.75em, spacing: 0.5em, first-line-indent: 0pt)
#show strong: it => pr-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.5em)
  set text(font: pr-fonts.等宽, size: 9.5pt)
  it
}
#show raw.where(block: false): set text(font: pr-fonts.等宽)

#let pr-header-label(txt) = {
  set par(first-line-indent: 0pt, leading: 0.4em, spacing: 0pt, justify: false)
  box(text(font: pr-fonts.黑体, size: 字号.小四)[#txt])
}

#let pr-cell-val(val, align-mode: center, size: 字号.五号, min-size: 8.5pt, wrap: false) = {
  let s = str(val)
  if s == "" {
    []
  } else if wrap {
    set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: false)
    text(font: pr-fonts.宋体, size: size)[#s]
  } else {
    layout(bounds => {
      let max-w = bounds.width - 1pt
      align(align-mode + horizon)[
        #context {
          let chosen = size
          let cur = size
          while cur >= min-size {
            let m = measure(text(font: pr-fonts.宋体, size: cur)[#s])
            if m.width <= max-w {
              chosen = cur
              break
            }
            cur = cur - 0.5pt
            chosen = cur
          }
          if chosen < min-size { chosen = min-size }
          set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
          text(font: pr-fonts.宋体, size: chosen)[#s]
        }
      ]
    })
  }
}

#let pr-section-head(title) = block(
  above: 0pt,
  below: 5pt,
  sticky: true,
  par(first-line-indent: 0pt, leading: 3.6pt, spacing: 0pt, justify: false)[
    #text(font: pr-fonts.黑体, size: 字号.小四)[#title]
  ],
)

#let pr-date-line(y, m, d) = {
  set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
  text(font: pr-fonts.宋体, size: 字号.小四)[
    #box(width: 28pt, align(center)[#y])年#box(width: 20pt, align(center)[#m])月#box(width: 20pt, align(center)[#d])日
  ]
}

#let pr-sign-line(val) = {
  set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
  text(font: pr-fonts.宋体, size: 字号.小四)[
    签名：#box(width: 85pt, align(center)[#val])
  ]
}

#let sztu-proposal(
  significance: [],
  content: [],
  methods: [],
  references: [],
  supervisor-opinion: [],
  college-opinion: [],
  has-significance: false,
  has-content: false,
  has-methods: false,
  has-references: false,
  has-supervisor-opinion: false,
  has-college-opinion: false,
) = {
  show link: set text(fill: black)

  // Title block on Page 1 above Table 1
  block(above: 0pt, below: 10pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0.45em, justify: false)
    #align(center)[
      #pr-fakebold(font: pr-fonts.黑体, size: 字号.小二)[深圳技术大学本科毕业论文（设计）]
    ]
    #align(center)[
      #pr-fakebold(font: pr-fonts.黑体, size: 字号.小二)[开题报告]
    ]
  ]

  let pr-body-cell(title, body, has-body, blank-h, fill-tail: false) = table.cell(colspan: 7)[
    #pr-section-head(title)
    #if has-body {
      set text(font: pr-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
      set par(justify: true, leading: 4.5pt, spacing: 4.5pt, first-line-indent: (amount: 2em, all: true))
      show heading: it => block(
        above: 5.5pt,
        below: 2.5pt,
        sticky: true,
        par(first-line-indent: 0pt, justify: false, leading: 4.5pt, spacing: 0pt)[
          #pr-fakebold(font: pr-fonts.宋体, size: 字号.五号)[#it.body]
        ],
      )
      set list(indent: 2em, body-indent: 0.4em, spacing: 4pt)
      set enum(indent: 2em, body-indent: 0.4em, spacing: 4pt)
      show list: set par(first-line-indent: 0pt)
      show enum: set par(first-line-indent: 0pt)
      show quote: set par(first-line-indent: 0pt)
      show figure: set par(first-line-indent: 0pt)
      show table: it => {
        set text(font: pr-fonts.宋体, size: 字号.小五, top-edge: "ascender", bottom-edge: "descender")
        set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
        it
      }
      body
    } else {
      v(blank-h)
    }
    #if fill-tail {
      v(1fr)
    }
  ]

  let pr-ref-cell(body, has-body, blank-h) = table.cell(colspan: 7)[
    #pr-section-head("参考文献：")
    #if has-body {
      set text(font: pr-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
      set par(justify: false, leading: 4.5pt, spacing: 4.5pt, first-line-indent: 0pt, hanging-indent: 2em)
      show heading: it => block(
        above: 5pt,
        below: 2.5pt,
        sticky: true,
        par(first-line-indent: 0pt, hanging-indent: 0pt, justify: false, leading: 4.5pt, spacing: 0pt)[
          #pr-fakebold(font: pr-fonts.宋体, size: 字号.五号)[#it.body]
        ],
      )
      set list(indent: 0pt, body-indent: 0.35em, spacing: 4pt)
      set enum(indent: 0pt, body-indent: 0.35em, spacing: 4pt)
      body
    } else {
      v(blank-h)
    }
    #v(1fr)
  ]

  // Table 1: Header rows 0-2 + Content rows 3-6
  {
    set table(stroke: 0.5pt + black, inset: (x: 2.5mm, y: 2.2mm))
    let hdr-inset = (x: 1.0mm, y: 1.5mm)
    table(
      columns: (84.0fr, 91.5fr, 35.45fr, 41.05fr, 36.9fr, 35.45fr, 95.75fr),
      rows: (24pt, 25pt, 24pt, auto, auto, auto, auto),
      // Row 0
      table.cell(align: center + horizon, inset: hdr-inset)[#pr-header-label(pr-justify-label("题目", width: 4em))],
      table.cell(colspan: 6, align: left + horizon, inset: (x: 2.5mm, y: 1.5mm))[#pr-cell-val(pr-info.at("title-single", default: ""), align-mode: left, wrap: true)],
      // Row 1
      table.cell(align: center + horizon, inset: hdr-inset)[#pr-header-label("学生姓名")],
      table.cell(align: center + horizon, inset: hdr-inset)[#pr-cell-val(pr-info.at("author", default: ""))],
      table.cell(align: center + horizon, inset: hdr-inset)[#pr-header-label("学号")],
      table.cell(colspan: 2, align: center + horizon, inset: hdr-inset)[#pr-cell-val(pr-info.at("student-id", default: ""))],
      table.cell(align: center + horizon, inset: hdr-inset)[#pr-header-label("专业")],
      table.cell(align: center + horizon, inset: hdr-inset)[#pr-cell-val(pr-info.at("major", default: ""))],
      // Row 2
      table.cell(align: center + horizon, inset: hdr-inset)[#pr-header-label(pr-justify-label("学院", width: 4em))],
      table.cell(align: center + horizon, inset: hdr-inset)[#pr-cell-val(pr-info.at("department", default: ""))],
      table.cell(colspan: 2, align: center + horizon, inset: hdr-inset)[#pr-header-label("指导教师")],
      table.cell(colspan: 3, align: center + horizon, inset: hdr-inset)[#pr-cell-val(pr-info.at("supervisor", default: ""))],
      // Rows 3-6
      pr-body-cell("本选题的意义及国内外发展状况：", significance, has-significance, 45mm),
      pr-body-cell("研究内容：", content, has-content, 50mm),
      pr-body-cell("研究方法、手段及步骤：", methods, has-methods, 45mm),
      pr-ref-cell(references, has-references, 45mm),
    )
  }

  pagebreak()

  // Table 2: Dedicated final signature page (Row 7 + Row 8)
  {
    set table(stroke: 0.5pt + black, inset: (x: 2.5mm, y: 2.5mm))

    let row7 = block(breakable: false, above: 0pt, below: 0pt, width: 100%, height: 62.4pt)[
      #set par(first-line-indent: 0pt, justify: false)
      #text(font: pr-fonts.黑体, size: 字号.小四)[学生签名：]
      #let ssign = str(pr-info.at("student-sign", default: ""))
      #if ssign != "" {
        h(4pt)
        text(font: pr-fonts.宋体, size: 字号.小四)[#ssign]
      }
      #v(1fr)
      #align(right)[
        #pr-date-line(
          pr-info.at("student-year", default: ""),
          pr-info.at("student-month", default: ""),
          pr-info.at("student-day", default: ""),
        )
      ]
    ]

    let sup-op-str = str(pr-info.at("supervisor-opinion", default: ""))
    let col-op-str = str(pr-info.at("college-opinion", default: ""))

    let pr-opinion-half(min-h, top-body, bottom-footer, after-gap: 0pt) = layout(bounds => context {
      let natural-top = measure(width: bounds.width, top-body).height
      let natural-bot = measure(width: bounds.width, bottom-footer).height
      let min-gap = 10pt
      let needed = natural-top + min-gap + natural-bot + after-gap
      if needed <= min-h {
        block(breakable: false, above: 0pt, below: 0pt, width: 100%, height: min-h)[
          #top-body
          #v(1fr)
          #bottom-footer
          #if after-gap > 0pt { v(after-gap) }
        ]
      } else {
        block(breakable: false, above: 0pt, below: 0pt, width: 100%)[
          #top-body
          #v(min-gap)
          #bottom-footer
          #if after-gap > 0pt { v(after-gap) }
        ]
      }
    })

    let sup-top = {
      par(first-line-indent: 0pt, leading: 3.6pt, spacing: 0pt, justify: false)[
        #text(font: pr-fonts.黑体, size: 字号.小四)[指导教师意见：]
      ]
      v(6pt)
      if has-supervisor-opinion {
        set text(font: pr-fonts.宋体, size: 字号.五号)
        set par(justify: true, leading: 4.5pt, spacing: 4.5pt, first-line-indent: (amount: 2em, all: true))
        supervisor-opinion
      } else if sup-op-str != "" {
        set text(font: pr-fonts.宋体, size: 字号.五号)
        set par(justify: true, leading: 4.5pt, spacing: 4.5pt, first-line-indent: 2em)
        [#sup-op-str]
      }
    }

    let sup-bot = align(right)[#pr-sign-line(pr-info.at("supervisor-sign", default: ""))]

    let col-top = {
      par(first-line-indent: 0pt, leading: 3.6pt, spacing: 0pt, justify: false)[
        #text(font: pr-fonts.黑体, size: 字号.小四)[学院领导意见：]
      ]
      v(6pt)
      if has-college-opinion {
        set text(font: pr-fonts.宋体, size: 字号.五号)
        set par(justify: true, leading: 4.5pt, spacing: 4.5pt, first-line-indent: (amount: 2em, all: true))
        college-opinion
      } else if col-op-str != "" {
        set text(font: pr-fonts.宋体, size: 字号.五号)
        set par(justify: true, leading: 4.5pt, spacing: 4.5pt, first-line-indent: 2em)
        [#col-op-str]
      }
    }

    let col-bot = {
      align(right)[#pr-sign-line(pr-info.at("college-sign", default: ""))]
      v(6pt)
      align(right)[
        #pr-date-line(
          pr-info.at("opinion-year", default: ""),
          pr-info.at("opinion-month", default: ""),
          pr-info.at("opinion-day", default: ""),
        )
      ]
    }

    let row8 = block(breakable: false, above: 0pt, below: 0pt, width: 100%)[
      #pr-opinion-half(124.8pt, sup-top, sup-bot, after-gap: 10pt)
      #pr-opinion-half(109.2pt, col-top, col-bot, after-gap: 0pt)
    ]

    table(
      columns: (100%,),
      row7,
      row8,
    )
  }
}
