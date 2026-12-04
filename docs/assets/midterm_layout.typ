// SZTU Undergraduate Thesis Midterm Check Typst Layout (1:1 port of 4 中期检查表.doc)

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

#let mt-fonts = if sztu-reading {
  (
    宋体: "Noto Serif SC",
    黑体: "Noto Serif SC",
    小标宋: "Noto Serif SC",
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei"),
    小标宋: if sztu-has-fzxbs {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "FZXiaoBiaoSong-B05S")
    } else if sztu-has-zhongsong {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "STZhongsong")
    } else {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun")
    },
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let mt-fakebold(font: auto, size: auto, body) = {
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

#let mt-checkbox(checked) = box(width: 0.9em, height: 0pt)[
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

#let mt-cell-val(val, align-mode: center, size: 字号.五号, wrap: false) = {
  let s = str(val)
  if s == "" {
    []
  } else if wrap {
    align(align-mode + horizon)[
      #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
      #text(font: mt-fonts.宋体, size: size)[#s]
    ]
  } else {
    align(align-mode + horizon)[
      #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
      #text(font: mt-fonts.宋体, size: size)[#s]
    ]
  }
}

#let mt-date-line(y, m, d) = {
  set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
  text(font: mt-fonts.宋体, size: 字号.小四)[
    #box(width: 28pt, align(center)[#y])年#box(width: 20pt, align(center)[#m])月#box(width: 20pt, align(center)[#d])日
  ]
}

#let mt-sign-line(label, val, blank-w: 45mm) = {
  set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
  text(font: mt-fonts.宋体, size: 字号.小四)[
    #label#box(width: blank-w, align(center)[#val])
  ]
}

#let mt-research-heading(body) = block(
  above: 12pt,
  below: 3pt,
  sticky: true,
  par(first-line-indent: 0pt, justify: false, leading: 0.45em, spacing: 0pt)[
    #text(font: mt-fonts.宋体, size: 字号.小四, top-edge: "ascender", bottom-edge: "descender")[#body]
  ],
)

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.84mm, right: 29.84mm),
  header: none,
  footer: none,
)
#set text(font: mt-fonts.宋体, size: 字号.小四, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.7em, spacing: 0.45em, first-line-indent: 0pt)
#show strong: it => mt-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: mt-fonts.等宽, size: 9.5pt)
  it
}
#show raw.where(block: false): set text(font: mt-fonts.等宽)

#let sztu-midterm(
  outline: [],
  progress-detail: [],
  supervisor-opinion: [],
  group-opinion: [],
  has-outline: false,
  has-progress-detail: false,
  has-supervisor-opinion: false,
  has-group-opinion: false,
) = {
  show link: set text(fill: black)

  // Title block on Page 1
  block(above: 0pt, below: 10pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0.45em, justify: false)
    #if not sztu-reading and not sztu-has-fzxbs and not sztu-has-zhongsong {
      align(center)[#mt-fakebold(font: mt-fonts.小标宋, size: 字号.小二)[深圳技术大学本科毕业论文（设计）]]
      align(center)[#mt-fakebold(font: mt-fonts.小标宋, size: 字号.小二)[中期检查表]]
    } else {
      align(center)[#text(font: mt-fonts.小标宋, size: 字号.小二)[深圳技术大学本科毕业论文（设计）]]
      align(center)[#text(font: mt-fonts.小标宋, size: 字号.小二)[中期检查表]]
    }
  ]

  let mt-label-cell(txt) = table.cell(align: center + horizon)[
    #grid(
      columns: (0pt, 1fr),
      box(height: 6.4mm),
      align(center + horizon)[
        #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
        #text(font: mt-fonts.宋体, size: 字号.小四)[#txt]
      ],
    )
  ]

  let mt-body-cell(title, body, has-body, blank-h, min-h: 0mm) = table.cell(colspan: 4)[
    #let inner = [
      #block(above: 0pt, below: 0pt, sticky: true)[
        #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
        #text(font: mt-fonts.宋体, size: 字号.小四)[#title]
      ]
      #if has-body {
        set text(font: mt-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
        set par(justify: true, leading: 2.5pt, spacing: 3pt, first-line-indent: (amount: 2em, all: true))
        show heading: it => block(
          above: 5pt,
          below: 2.5pt,
          sticky: true,
          par(first-line-indent: 0pt, justify: false, leading: 2.5pt, spacing: 0pt)[
            #mt-fakebold(font: mt-fonts.宋体, size: 字号.五号)[#it.body]
          ],
        )
        set list(indent: 2em, body-indent: 0.25em, spacing: 3pt)
        set enum(indent: 2em, body-indent: 0.25em, spacing: 3pt)
        show list: set par(first-line-indent: 0pt)
        show enum: set par(first-line-indent: 0pt)
        show quote: set par(first-line-indent: 0pt)
        show figure: set par(first-line-indent: 0pt)
        show table: it => {
          set text(font: mt-fonts.宋体, size: 字号.小五, top-edge: "ascender", bottom-edge: "descender")
          set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
          it
        }
        body
        v(4mm)
      } else {
        v(blank-h)
      }
    ]
    #if min-h > 0mm {
      grid(columns: (0pt, 1fr), box(height: min-h), inner)
    } else {
      inner
    }
  ]

  // Table 1: Student info + Outline + Progress detail
  {
    set table(stroke: 0.5pt + black, inset: (x: 1.905mm, y: 1.5mm))
    table(
      columns: (25.03mm, 48.54mm, 29.90mm, 46.85mm),
      rows: (auto, auto, auto, auto, auto, auto),
      // R0
      mt-label-cell("学生姓名"),
      table.cell(align: center + horizon)[#mt-cell-val(mt-info.at("author", default: ""))],
      mt-label-cell("学院"),
      table.cell(align: center + horizon)[#mt-cell-val(mt-info.at("department", default: ""))],
      // R1
      mt-label-cell("专业"),
      table.cell(align: center + horizon)[#mt-cell-val(mt-info.at("major", default: ""))],
      mt-label-cell("班级"),
      table.cell(align: center + horizon)[#mt-cell-val(mt-info.at("class-name", default: ""))],
      // R2
      mt-label-cell("指导教师"),
      table.cell(align: center + horizon)[#mt-cell-val(mt-info.at("supervisor", default: ""))],
      mt-label-cell("中期检查时间"),
      table.cell(align: center + horizon)[#mt-cell-val(mt-info.at("check-date", default: ""))],
      // R3
      mt-label-cell("论文题目"),
      table.cell(colspan: 3, align: left + horizon)[#mt-cell-val(mt-info.at("title-single", default: ""), align-mode: left, wrap: true)],
      // R4-R5
      mt-body-cell("毕业论文（设计）的目录和主要研究内容：", outline, has-outline, 30mm),
      mt-body-cell("毕业论文（设计）工作进展情况（详述）：", progress-detail, has-progress-detail, 45mm, min-h: 52.12mm),
    )
  }

  pagebreak()

  // Table 2: Dedicated final teacher & review-group page (R6-R14)
  {
    set table(stroke: 0.5pt + black, inset: (x: 1.905mm, y: 1.5mm))

    let progress = mt-info.at("progress", default: "")
    let attitude = mt-info.at("attitude", default: "")
    let literature = mt-info.at("literature", default: "")
    let quality = mt-info.at("quality", default: "")
    let dir-chg = mt-info.at("direction-changed", default: "")
    let on-sched = mt-info.at("on-schedule", default: "")

    let q-cell(min-h: 9.28mm, body) = block(breakable: false, width: 100%)[
      #grid(
        columns: (0pt, 1fr),
        box(height: min-h),
        {
          set text(font: mt-fonts.宋体, size: 字号.小四)
          set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0.35em, justify: false)
          body
        },
      )
    ]

    let sup-op-str = str(mt-info.at("supervisor-opinion", default: ""))
    let grp-op-str = str(mt-info.at("group-opinion", default: ""))

    let r13 = block(breakable: false, width: 100%, height: 81mm)[
      #par(first-line-indent: 0pt, leading: 0.5em, spacing: 0pt, justify: false)[
        #text(font: mt-fonts.宋体, size: 字号.小四)[存在的问题及后期指导工作意见：]
      ]
      #v(4pt)
      #if has-supervisor-opinion {
        set text(font: mt-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
        set par(justify: true, leading: 2.5pt, spacing: 3pt, first-line-indent: (amount: 2em, all: true))
        supervisor-opinion
      } else if sup-op-str != "" {
        set text(font: mt-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
        set par(justify: true, leading: 2.5pt, spacing: 3pt, first-line-indent: 2em)
        [#sup-op-str]
      }
      #v(1fr)
      #pad(right: 7.5mm)[
        #align(right)[#mt-sign-line("指导教师签名：", mt-info.at("supervisor-sign", default: ""), blank-w: 45mm)]
        #v(6pt)
        #align(right)[
          #mt-date-line(
            mt-info.at("supervisor-year", default: ""),
            mt-info.at("supervisor-month", default: ""),
            mt-info.at("supervisor-day", default: ""),
          )
        ]
      ]
    ]

    let r14 = block(breakable: false, width: 100%, height: 69mm)[
      #par(first-line-indent: 0pt, leading: 0.5em, spacing: 0pt, justify: false)[
        #text(font: mt-fonts.宋体, size: 字号.小四)[审查小组检查意见：]
      ]
      #v(4pt)
      #if has-group-opinion {
        set text(font: mt-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
        set par(justify: true, leading: 2.5pt, spacing: 3pt, first-line-indent: (amount: 2em, all: true))
        group-opinion
      } else if grp-op-str != "" {
        set text(font: mt-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
        set par(justify: true, leading: 2.5pt, spacing: 3pt, first-line-indent: 2em)
        [#grp-op-str]
      }
      #v(1fr)
      #pad(right: 7.5mm)[
        #align(right)[#mt-sign-line("审查小组负责人签名：", mt-info.at("group-sign", default: ""), blank-w: 35mm)]
        #v(6pt)
        #align(right)[
          #mt-date-line(
            mt-info.at("group-year", default: ""),
            mt-info.at("group-month", default: ""),
            mt-info.at("group-day", default: ""),
          )
        ]
      ]
    ]

    table(
      columns: (150.32mm,),
      table.cell(align: left + horizon)[
        #box(height: 5.01mm)[
          #align(left + horizon)[
            #mt-fakebold(font: mt-fonts.宋体, size: 字号.小四)[指导教师填写栏目（在正确项后方框内划√）]
          ]
        ]
      ],
      q-cell(min-h: 9.1mm)[
        1、毕业论文（设计）进展情况： \
        (1)提前完成#mt-checkbox(progress == "提前完成")；　（2）正常进行#mt-checkbox(progress == "正常进行")；　（3）延期滞后#mt-checkbox(progress == "延期滞后")
      ],
      q-cell(min-h: 9.28mm)[
        2、学生对毕业论文（设计）的认真程度： \
        （1）认真#mt-checkbox(attitude == "认真")；　　（2）较认真#mt-checkbox(attitude == "较认真")；　　（3）不认真#mt-checkbox(attitude == "不认真")
      ],
      q-cell(min-h: 9.28mm)[
        3、查阅文献资料的能力： \
        （1）强#mt-checkbox(literature == "强")；　　（2）一般#mt-checkbox(literature == "一般")；　　（3）差#mt-checkbox(literature == "差")
      ],
      q-cell(min-h: 9.28mm)[
        4、已完成的毕业论文（设计）中期质量评价： \
        （1）好#mt-checkbox(quality == "好")；　　（2）中#mt-checkbox(quality == "中")；　　（3）差#mt-checkbox(quality == "差")
      ],
      q-cell(min-h: 9.28mm)[
        5、毕业论文（设计）方向有无更改：（1）有#mt-checkbox(dir-chg == "有")；　　（2）无#mt-checkbox(dir-chg == "无")
      ],
      q-cell(min-h: 9.28mm)[
        6.对能否按期完成毕业论文（设计）的评估：（1）能#mt-checkbox(on-sched == "能")；　　（2）否#mt-checkbox(on-sched == "否")
      ],
      r13,
      r14,
    )
  }
}
