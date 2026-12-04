// SZTU Undergraduate Thesis Guidance Record Typst Layout (1:1 port of 3 指导过程记录表.doc)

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

#let gd-fonts = if sztu-reading {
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

#let gd-fakebold(font: auto, size: auto, body) = {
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

#let gd-justify-label(s, width: 4em) = {
  let parts = s.clusters()
  box(width: width)[#parts.join(h(1fr))]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.84mm, right: 29.84mm),
  header: none,
  footer: none,
)
#set text(font: gd-fonts.宋体, size: 字号.五号, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.7em, spacing: 0.45em, first-line-indent: 0pt)
#show strong: it => gd-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: gd-fonts.等宽, size: 9.5pt, top-edge: "ascender", bottom-edge: "descender")
  it
}
#show raw.where(block: false): set text(font: gd-fonts.等宽)

#let sztu-guidance(records: ()) = {
  show link: set text(fill: black)

  // Title block
  block(above: 0pt, below: 12pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0.45em, justify: false)
    #align(center)[
      #gd-fakebold(font: gd-fonts.标题黑体, size: 字号.小二)[深圳技术大学本科毕业论文（设计）]
    ]
    #align(center)[
      #gd-fakebold(font: gd-fonts.标题黑体, size: 字号.小二)[指导过程记录表]
    ]
  ]

  // Meta lines above table
  block(above: 0pt, below: 10pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 8pt, justify: false)
    #grid(
      columns: (auto, 1fr),
      column-gutter: 0pt,
      text(font: gd-fonts.黑体, size: 字号.小四)[#gd-justify-label("题目", width: 4em)：],
      text(font: gd-fonts.宋体, size: 字号.小四)[#gd-info.at("title-single", default: "")],
    )
    #v(2pt)
    #grid(
      columns: (auto, 1fr),
      column-gutter: 0pt,
      text(font: gd-fonts.黑体, size: 字号.小四)[学生姓名：],
      text(font: gd-fonts.宋体, size: 字号.小四)[#gd-info.at("author", default: "")],
    )
  ]

  let padded = records
  while padded.len() < 5 {
    padded.push((time: "", content: [], sign: ""))
  }

  let body-rows = ()
  for rec in padded {
    let t-val = rec.at("time", default: "")
    let c-val = rec.at("content", default: [])
    let s-val = rec.at("sign", default: "")

    let time-cell = table.cell(align: left + top)[
      #grid(
        columns: (0pt, 1fr),
        box(height: 71pt),
        {
          set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0.3em, justify: false)
          text(font: gd-fonts.宋体, size: 字号.五号)[#t-val]
        },
      )
    ]

    let content-cell = table.cell(align: left + top)[
      #set text(font: gd-fonts.宋体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
      #set par(justify: true, leading: 5.1pt, spacing: 4.5pt, first-line-indent: 0pt)
      #set list(indent: 1em, body-indent: 0.35em, spacing: 4pt)
      #set enum(indent: 1em, body-indent: 0.35em, spacing: 4pt)
      #c-val
    ]

    let sign-cell = table.cell(align: center + horizon)[
      #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0.3em, justify: false)
      #text(font: gd-fonts.宋体, size: 字号.五号)[#s-val]
    ]

    body-rows.push(time-cell)
    body-rows.push(content-cell)
    body-rows.push(sign-cell)
  }

  {
    set table(stroke: 0.5pt + black, inset: (x: 1.905mm, y: 2mm))
    table(
      columns: (59.4fr, 279.0fr, 90.0fr),
      table.header(
        repeat: true,
        table.cell(colspan: 3, align: center + horizon)[
          #box(width: 100%, height: 22pt)[
            #align(center + horizon)[
              #text(font: gd-fonts.黑体, size: 字号.四号)[指导教师对学生论文（设计）指导过程记录]
            ]
          ]
        ],
        table.cell(align: center + horizon)[
          #box(width: 100%, height: 22pt)[
            #align(center + horizon)[
              #text(font: gd-fonts.黑体, size: 字号.五号)[时间]
            ]
          ]
        ],
        table.cell(align: center + horizon)[
          #box(width: 100%, height: 22pt)[
            #align(center + horizon)[
              #text(font: gd-fonts.黑体, size: 字号.五号)[讨论内容（包括存在的问题和改进措施）]
            ]
          ]
        ],
        table.cell(align: center + horizon)[
          #box(width: 100%, height: 22pt)[
            #align(center + horizon)[
              #text(font: gd-fonts.黑体, size: 字号.五号)[指导教师签名]
            ]
          ]
        ],
      ),
      ..body-rows,
    )
  }
}
