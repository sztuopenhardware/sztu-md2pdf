// SZTU Undergraduate Thesis Defense Record Typst Layout (1:1 port of 7 答辩记录表.doc)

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
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei"),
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

#let df-cell-val(val, align-mode: center, size: 字号.五号, min-size: 8.5pt, wrap: false) = {
  let s = str(val)
  if s == "" {
    []
  } else if wrap {
    layout(bounds => align(align-mode + horizon)[
      #context {
        let m = measure(text(font: df-fonts.宋体, size: size)[#s])
        let chosen = if m.width > (bounds.width - 2pt) * 2 { 9pt } else { size }
        set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0pt, justify: false)
        text(font: df-fonts.宋体, size: chosen)[#s]
      }
    ])
  } else {
    layout(bounds => {
      let max-w = bounds.width - 1pt
      align(align-mode + horizon)[
        #context {
          let chosen = size
          let cur = size
          while cur >= min-size {
            let m = measure(text(font: df-fonts.宋体, size: cur)[#s])
            if m.width <= max-w {
              chosen = cur
              break
            }
            cur = cur - 0.5pt
            chosen = cur
          }
          if chosen < min-size { chosen = min-size }
          set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
          text(font: df-fonts.宋体, size: chosen)[#s]
        }
      ]
    })
  }
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 29.8mm, right: 29.8mm),
  header: none,
  footer: none,
)
#set text(font: df-fonts.宋体, size: 字号.五号, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.7em, spacing: 0.45em, first-line-indent: 0pt)
#show strong: it => df-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.45em)
  set text(font: df-fonts.等宽, size: 9.5pt)
  it
}
#show raw.where(block: false): set text(font: df-fonts.等宽)

#let sztu-defense(qa: [], has-qa: false) = {
  show link: set text(fill: black)

  // Title block
  block(above: 0pt, below: 12pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.45em, spacing: 0.45em, justify: false)
    #align(center)[
      #df-fakebold(font: df-fonts.黑体, size: 字号.小二)[深圳技术大学本科毕业论文（设计）]
    ]
    #align(center)[
      #df-fakebold(font: df-fonts.黑体, size: 字号.小二)[答辩记录表]
    ]
  ]

  // Time & Place row
  block(above: 0pt, below: 6pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
    #grid(
      columns: (1fr, 1fr),
      column-gutter: 8pt,
      [
        #text(font: df-fonts.黑体, size: 字号.小四)[答辩时间：]
        #text(font: df-fonts.宋体, size: 字号.小四)[#df-info.at("defense-time", default: "")]
      ],
      [
        #text(font: df-fonts.黑体, size: 字号.小四)[地点：]
        #text(font: df-fonts.宋体, size: 字号.小四)[#df-info.at("defense-place", default: "")]
      ],
    )
  ]

  let df-hlabel(txt) = {
    set par(first-line-indent: 0pt, leading: 0.35em, spacing: 0pt, justify: false)
    text(font: df-fonts.黑体, size: 字号.小四)[#txt]
  }

  let qa-head = block(above: 0pt, below: 6pt, sticky: true)[
    #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: true)
    #text(font: df-fonts.宋体, size: 字号.小四)[答辩小组（学院答辩委员会）对学生毕业设计（论文）的陈述提出的问题及学生的回答情况：]
  ]

  let qa-body = if has-qa {
    block(above: 0pt, below: 0pt, width: 100%)[
      #set text(font: df-fonts.宋体, size: 字号.五号)
      #set par(justify: true, leading: 0.7em, spacing: 0.5em, first-line-indent: 0pt)
      #show heading: it => block(
        above: 5pt,
        below: 2.5pt,
        sticky: true,
        par(first-line-indent: 0pt, justify: false, leading: 0.55em, spacing: 0pt)[
          #df-fakebold(font: df-fonts.宋体, size: 字号.五号)[#it.body]
        ],
      )
      #set list(indent: 1.5em, body-indent: 0.4em, spacing: 4pt)
      #set enum(indent: 1.5em, body-indent: 0.4em, spacing: 4pt)
      #qa
    ]
  } else {
    []
  }

  let members-str = str(df-info.at("committee-members", default: ""))
  let members-tail = block(above: 10pt, below: 0pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0.55em, spacing: 0pt, justify: false)
    #text(font: df-fonts.宋体, size: 字号.小四)[答辩小组（学院答辩委员会）成员名单：#members-str]
  ]

  {
    set table(stroke: 0.5pt + black, inset: (x: 2mm, y: 1.8mm))
    table(
      columns: (60.85fr, 60.85fr, 60.85fr, 60.85fr, 60.9fr, 43.1fr, 78.7fr),
      rows: (36pt, 34pt, auto),
      // R0
      table.cell(align: center + horizon)[#df-hlabel(df-justify-label("题目", width: 2.5em))],
      table.cell(colspan: 2, align: left + horizon)[#df-cell-val(df-info.at("title-single", default: ""), align-mode: left, size: 字号.五号, wrap: true)],
      table.cell(align: center + horizon)[#df-hlabel("指导教师\n姓名")],
      table.cell(align: center + horizon)[#df-cell-val(df-info.at("supervisor", default: ""), size: 字号.五号)],
      table.cell(align: center + horizon)[#df-hlabel("职称")],
      table.cell(align: center + horizon)[#df-cell-val(df-info.at("supervisor-title", default: ""), size: 字号.五号)],
      // R1
      table.cell(align: center + horizon)[#df-hlabel("学生姓名")],
      table.cell(align: center + horizon)[#df-cell-val(df-info.at("author", default: ""), size: 字号.五号)],
      table.cell(align: center + horizon)[#df-hlabel("专业")],
      table.cell(align: center + horizon)[#df-cell-val(df-info.at("major", default: ""), size: 字号.五号)],
      table.cell(align: center + horizon)[#df-hlabel("学号")],
      table.cell(colspan: 2, align: center + horizon)[#df-cell-val(df-info.at("student-id", default: ""), size: 字号.五号)],
      // R2
      table.cell(colspan: 7, align: left + top)[
        #layout(bounds => context {
          let top-part = [
            #qa-head
            #qa-body
          ]
          let top-h = measure(block(width: bounds.width)[#top-part]).height
          let tail-h = measure(block(width: bounds.width)[#members-tail]).height
          let target-inner-h = 465pt
          let pad-h = calc.max(12pt, target-inner-h - top-h - tail-h)
          [
            #top-part
            #v(pad-h)
            #members-tail
          ]
        })
      ],
    )
  }

  // Footer signature row below table
  block(above: 12pt, below: 0pt, width: 100%, breakable: false)[
    #set par(first-line-indent: 0pt, leading: 0pt, spacing: 0pt, justify: false)
    #text(font: df-fonts.宋体, size: 字号.五号)[
      #h(1em)记录员：#box(width: 66pt, align(center)[#df-info.at("recorder", default: "")])
      #h(1fr)
      答辩小组（答辩委员会）组长：#box(width: 66pt, align(center)[#df-info.at("chair", default: "")])
      #h(1fr)
      #box(width: 28pt, align(center)[#df-info.at("defense-year", default: "")])年#box(width: 18pt, align(center)[#df-info.at("defense-month", default: "")])月#box(width: 18pt, align(center)[#df-info.at("defense-day", default: "")])日
    ]
  ]
}
