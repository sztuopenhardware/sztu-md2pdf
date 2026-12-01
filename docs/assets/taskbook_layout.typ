// SZTU Undergraduate Thesis Task Book Typst Layout (1:1 port of 1 任务书.doc)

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

#let tb-fonts = if sztu-reading {
  (
    宋体: "Noto Serif SC",
    黑体: "Noto Serif SC",
    行楷: "Noto Serif SC",
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei"),
    行楷: if sztu-has-xingkai {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "STXingkai")
    } else {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "KaiTi")
    },
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let tb-fakebold(font: auto, size: auto, body) = {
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

#let tb-justify-label(s, width: 21mm) = {
  let parts = s.clusters()
  box(width: width)[#parts.join(h(1fr))]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 31.75mm, right: 31.75mm),
  header: none,
  footer: none,
)
#set text(font: tb-fonts.宋体, size: 字号.小四, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.85em, spacing: 0.65em, first-line-indent: 0pt)
#show strong: it => tb-fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.6em)
  set text(font: tb-fonts.等宽, size: 10pt)
  it
}
#show raw.where(block: false): set text(font: tb-fonts.等宽)

#let tb-checkbox(checked) = box(width: 0.85em, height: 0pt)[
  #place(top + left, dy: -0.72em, box(
    width: 0.82em,
    height: 0.82em,
    stroke: 0.5pt + black,
  )[
    #if checked {
      place(top + left, line(start: (18%, 52%), end: (42%, 78%), stroke: 0.9pt + black))
      place(top + left, line(start: (42%, 78%), end: (84%, 22%), stroke: 0.9pt + black))
    }
  ])
]

#let tb-uline(val, width: 30mm, align-mode: center, size: 字号.小四, min-size: 9pt, font: tb-fonts.宋体, height: auto) = {
  let content-text = str(val)
  let h-val = if height == auto { size * 1.45 } else { height }
  box(
    width: width,
    height: h-val,
    stroke: (bottom: 0.5pt + black),
  )[
    #layout(bounds => {
      let max-w = bounds.width - 3mm
      align(align-mode + bottom)[
        #pad(x: 1.5mm, bottom: 2pt)[
          #context {
            let chosen = size
            let cur = size
            while cur >= min-size {
              let m = measure(text(font: font, size: cur)[#content-text])
              if m.width <= max-w {
                chosen = cur
                break
              }
              cur = cur - 0.5pt
              chosen = cur
            }
            if chosen < min-size { chosen = min-size }
            set par(first-line-indent: 0pt, justify: false)
            text(font: font, size: chosen)[#content-text]
          }
        ]
      ]
    })
  ]
}

#let tb-at-baseline(y-top, body) = place(
  top + left,
  dy: y-top - 72pt,
  block(width: 100%, spacing: 0pt)[
    #set text(top-edge: "baseline", bottom-edge: "baseline")
    #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
    #body
  ],
)

#let tb-cover-line(y-baseline, dx, width) = place(
  top + left,
  dx: dx,
  dy: y-baseline + 2.40pt - 72pt,
  line(length: width, stroke: 0.72pt + black),
)

#let tb-cover-val(val, y-baseline, dx, width, font: tb-fonts.宋体, size: 字号.三号, min-size: 10.5pt, pad-x: 0.5pt) = {
  let content-text = str(val)
  if content-text != "" {
    place(
      top + left,
      dx: dx,
      dy: y-baseline - 72pt,
      box(width: width)[
        #set text(top-edge: "baseline", bottom-edge: "baseline")
        #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
        #align(center)[
          #context {
            let max-w = width - 2 * pad-x
            let chosen = size
            let cur = size
            while cur >= min-size {
              let m = measure(text(font: font, size: cur)[#content-text])
              if m.width <= max-w {
                chosen = cur
                break
              }
              cur = cur - 0.5pt
              chosen = cur
            }
            if chosen < min-size { chosen = min-size }
            text(font: font, size: chosen)[#content-text]
          }
        ]
      ],
    )
  }
}

#let sztu-taskbook-cover() = {
  page(
    paper: "a4",
    margin: (top: 72pt, bottom: 72pt, left: 90pt, right: 90pt),
    header: none,
    footer: none,
  )[
    #set par(first-line-indent: 0pt, justify: false)
    #tb-at-baseline(92.66pt)[
      #text(font: tb-fonts.宋体, size: 字号.四号)[编号(学号)：#tb-info.at("student-id", default: "")]
    ]
    #tb-at-baseline(205.51pt)[
      #align(center)[#tb-fakebold(font: tb-fonts.行楷, size: 字号.大号)[深圳技术大学]]
    ]
    #tb-at-baseline(252.31pt)[
      #align(center)[#tb-fakebold(font: tb-fonts.黑体, size: 字号.一号)[本科毕业论文(设计)任务书]]
    ]
    #tb-at-baseline(279.94pt)[
      #let yr = tb-info.at("year", default: "")
      #align(center)[
        #tb-fakebold(font: tb-fonts.黑体, size: 字号.四号)[
          #if yr != "" [（ #yr 届）] else [（#h(3.2em)届）]
        ]
      ]
    ]

    #tb-at-baseline(374.28pt)[
      #text(font: tb-fonts.黑体, size: 字号.三号)[题目：]
    ]
    #tb-cover-line(374.28pt, 48pt, 367.28pt)
    #tb-cover-line(405.48pt, 0pt, 415.28pt)
    #context {
      let lines = tb-info.at("title", default: ("",))
      let l1 = if lines.len() >= 1 { lines.at(0) } else { "" }
      let l2 = if lines.len() >= 2 { lines.at(1) } else { "" }
      let available = 365pt
      if l2 == "" and l1 != "" {
        let full-w = measure(text(font: tb-fonts.黑体, size: 字号.三号)[#l1]).width
        if full-w > available {
          let chars = l1.clusters()
          let split-idx = chars.len()
          for idx in range(1, chars.len() + 1) {
            let sub = chars.slice(0, idx).join("")
            if measure(text(font: tb-fonts.黑体, size: 字号.三号)[#sub]).width > available {
              split-idx = idx - 1
              break
            }
          }
          if split-idx < 1 { split-idx = 1 }
          l2 = chars.slice(split-idx).join("").trim()
          l1 = chars.slice(0, split-idx).join("").trim()
        }
      }
      tb-cover-val(l1, 374.28pt, 48pt, 367.28pt, font: tb-fonts.黑体, size: 字号.三号, min-size: 12pt)
      tb-cover-val(l2, 405.48pt, 0pt, 415.28pt, font: tb-fonts.黑体, size: 字号.三号, min-size: 12pt)
    }

    #let cover-info-row(y, left-label, left-key, right-label, right-key) = {
      place(top + left, dx: 0pt, dy: y - 72pt)[
        #set text(top-edge: "baseline", bottom-edge: "baseline")
        #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
        #text(font: tb-fonts.黑体, size: 字号.三号)[#tb-justify-label(left-label, width: 64.5pt)：]
      ]
      tb-cover-val(tb-info.at(left-key, default: ""), y, 80.5pt, 129.0pt, font: tb-fonts.宋体, size: 字号.三号, min-size: 10.5pt, pad-x: 0.2pt)
      tb-cover-line(y, 80.5pt, 129.0pt)
      place(top + left, dx: 213.0pt, dy: y - 72pt)[
        #set text(top-edge: "baseline", bottom-edge: "baseline")
        #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
        #text(font: tb-fonts.黑体, size: 字号.三号)[#tb-justify-label(right-label, width: 64.5pt)：]
      ]
      tb-cover-val(tb-info.at(right-key, default: ""), y, 293.5pt, 121.78pt, font: tb-fonts.宋体, size: 字号.三号, min-size: 10.5pt, pad-x: 0.2pt)
      tb-cover-line(y, 293.5pt, 121.78pt)
    }
    #cover-info-row(530.33pt, "学院", "department", "专业", "major")
    #cover-info-row(592.73pt, "班级", "class-name", "学号", "student-id")
    #cover-info-row(655.15pt, "学生姓名", "author", "指导教师", "supervisor")
  ]
}

#let sztu-taskbook-notice() = {
  page(
    paper: "a4",
    margin: (top: 72pt, bottom: 72pt, left: 90pt, right: 90pt),
    header: none,
    footer: none,
  )[
    #tb-at-baseline(123.89pt)[
      #align(center)[#text(font: tb-fonts.黑体, size: 字号.四号)[本科生毕业论文（设计）须知]]
    ]
    #v(181.73pt - 72pt - 12pt * 0.85)
    #{
      set text(font: tb-fonts.宋体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
      set par(justify: true, leading: 11.40pt, spacing: 11.40pt, first-line-indent: 0pt)
      let item(n, txt) = block(above: 0pt, below: 11.40pt, width: 100%)[
        #grid(columns: (20.16pt, 1fr), column-gutter: 0pt, [#n．], [#txt])
      ]
      item("1", "努力学习、勤于实践、勇于创新，保质保量地完成任务书规定的内容。")
      item("2", "独立完成规定的工作任务，不弄虚作假，不抄袭别人的工作内容。")
      item("3", "实验时，爱护仪器设备，节约材料，严格遵守操作规程及实验室有关制度。")
      item("4", "毕业论文（设计）必须符合深圳技术大学本科生毕业论文（设计）撰写规范与要求，否则不能取得考核成绩。")
      item("5", "毕业论文（设计）成果、资料应于答辩结束后及时交给学院收存，学生不得擅自带离学校。经指导教师推荐可作为论文发表。")
      item("6", "妥善保存《深圳技术大学本科毕业论文（设计）任务书》。")
    }
  ]
}

#let sztu-taskbook-table(content: [], schedule: [], references: [], opinion: [], has-content: false, has-schedule: false, has-references: false, has-opinion: false) = {
  page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 29.84mm, right: 29.84mm),
    header: none,
    footer: none,
  )[
    #set table(stroke: 0.5pt + black, inset: (x: 2.5mm, y: 2.5mm))
    #show link: set text(fill: black)
    #let nature = tb-info.at("topic-nature", default: "")
    #let source = tb-info.at("topic-source", default: "")

    #let row0 = block(breakable: false, width: 100%)[
      #set par(first-line-indent: 0pt)
      #text(font: tb-fonts.黑体, size: 字号.小四)[题目名称：#tb-info.at("title-single", default: "")]
    ]

    #let tb-section-head(title) = block(
      above: 0pt,
      below: 6.60pt,
      sticky: true,
      par(first-line-indent: 0pt, leading: 3.60pt, spacing: 0pt)[
        #text(font: tb-fonts.黑体, size: 字号.小四)[#title]
      ],
    )

    #let row1 = {
      set text(font: tb-fonts.宋体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
      set par(justify: true, leading: 3.60pt, spacing: 6.60pt, first-line-indent: 0pt)
      [
        #tb-section-head[一、毕业论文(设计)基本内容与要求：]
        #if has-content {
          set par(justify: true, leading: 3.60pt, spacing: 6.60pt, first-line-indent: (amount: 2em, all: true))
          set list(indent: 2em, body-indent: 0.4em, spacing: 3.60pt)
          set enum(indent: 2em, body-indent: 0.4em, spacing: 3.60pt)
          show list: set par(first-line-indent: 0pt)
          show enum: set par(first-line-indent: 0pt)
          show quote: set par(first-line-indent: 0pt)
          show figure: set par(first-line-indent: 0pt)
          show table: it => {
            set text(font: tb-fonts.宋体, size: 字号.五号, top-edge: "ascender", bottom-edge: "descender")
            set par(first-line-indent: 0pt, leading: 0.75em, spacing: 0.5em)
            it
          }
          content
        } else {
          v(55mm)
        }
      ]
    }

    #let row2 = {
      set text(font: tb-fonts.宋体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
      set par(justify: true, leading: 3.60pt, spacing: 3.60pt, first-line-indent: 0pt)
      [
        #tb-section-head[二、进度安排：]
        #if has-schedule {
          set list(indent: 0pt, body-indent: 0.35em, spacing: 3.60pt)
          set enum(indent: 0pt, body-indent: 0.35em, spacing: 3.60pt)
          schedule
        } else {
          v(45mm)
        }
      ]
    }

    #let row3 = {
      set text(font: tb-fonts.宋体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
      set par(justify: true, leading: 3.60pt, spacing: 3.60pt, first-line-indent: 0pt)
      [
        #tb-section-head[三、需收集的资料和指导性参考文献：]
        #if has-references {
          set list(indent: 0pt, body-indent: 0.35em, spacing: 3.60pt)
          set enum(indent: 0pt, body-indent: 0.35em, spacing: 3.60pt)
          references
        } else {
          v(45mm)
        }
        #v(1fr)
      ]
    }

    #let r4-text(y, dx, body) = place(
      top + left,
      dx: dx,
      dy: y,
      {
        set text(top-edge: "baseline", bottom-edge: "baseline")
        set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
        body
      },
    )
    #let r4-uline-val(val, y, dx, width, size: 字号.五号, min-size: 8pt, align-mode: left) = {
      let s = str(val)
      if s != "" {
        place(
          top + left,
          dx: dx,
          dy: y,
          box(width: width)[
            #set text(top-edge: "baseline", bottom-edge: "baseline")
            #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
            #align(align-mode)[
              #context {
                let max-w = width - 2pt
                let chosen = size
                let cur = size
                while cur >= min-size {
                  let m = measure(text(font: tb-fonts.宋体, size: cur)[#s])
                  if m.width <= max-w {
                    chosen = cur
                    break
                  }
                  cur = cur - 0.5pt
                  chosen = cur
                }
                if chosen < min-size { chosen = min-size }
                text(font: tb-fonts.宋体, size: chosen)[#s]
              }
            ]
          ],
        )
      }
    }

    #let row4 = block(breakable: false, width: 100%, height: 128.30pt)[
      #let y0 = 10.20pt
      #let y1 = 28.20pt
      #let y2 = 42.36pt
      #let y3 = 56.04pt
      #let y4 = 69.72pt
      #let y5 = 83.16pt
      #let y6 = 96.86pt
      #let y7 = 110.54pt
      #let y8 = 125.90pt

      #r4-text(y0, 0pt)[#text(font: tb-fonts.黑体, size: 字号.小四)[四、选题信息：]]

      #{
        set text(font: tb-fonts.宋体, size: 字号.五号)
        r4-text(y1, 0pt)[选题性质：毕业设计#tb-checkbox(nature == "毕业设计")]
        r4-text(y1, 126.3pt)[毕业论文#tb-checkbox(nature == "毕业论文")]

        r4-text(y2, 0pt)[选题来源：]
        r4-text(y2, 52.8pt)[1.]
        r4-text(y2, 65.8pt)[科研项目]
        r4-text(y2, 123.7pt)[国家级#tb-checkbox(source == "国家级")]
        r4-text(y2, 181.3pt)[省部级#tb-checkbox(source == "省部级")]
        r4-text(y2, 244.2pt)[其他：]
        place(top + left, dx: 275.9pt, dy: y2 + 1.92pt, line(length: 78.5pt, stroke: 0.5pt + black))
        r4-uline-val(tb-info.at("research-other", default: ""), y2, 276.9pt, 77.5pt, size: 字号.五号, min-size: 8pt, align-mode: left)

        r4-text(y3, 65.8pt)[项目编号：]
        place(top + left, dx: 118.4pt, dy: y3 + 1.92pt, line(length: 236.0pt, stroke: 0.5pt + black))
        r4-uline-val(tb-info.at("project-id", default: ""), y3, 119.4pt, 235.0pt, size: 字号.五号, min-size: 8pt, align-mode: left)

        r4-text(y4, 52.8pt)[2.]
        r4-text(y4, 65.8pt)[实践项目#tb-checkbox(source == "实践项目")]

        r4-text(y5, 52.8pt)[3.]
        r4-text(y5, 65.8pt)[自拟题目]

        r4-text(y6, 65.8pt)[教师自拟#tb-checkbox(source == "教师自拟")]
        r4-text(y7, 65.8pt)[学生自拟#tb-checkbox(source == "学生自拟")]
        r4-text(y8, 65.8pt)[师生共拟#tb-checkbox(source == "师生共拟")]
      }

      #place(top + right, dx: -85.04pt, dy: y8)[
        #set text(top-edge: "baseline", bottom-edge: "baseline")
        #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
        #text(font: tb-fonts.黑体, size: 字号.小四)[指导教师签名：]
      ]
      #place(top + right, dy: y8 + 2.40pt, line(length: 85.04pt, stroke: 0.5pt + black))
      #{
        let sign = str(tb-info.at("supervisor-sign", default: ""))
        if sign != "" {
          place(
            top + right,
            dy: y8,
            box(width: 85.04pt)[
              #set text(top-edge: "baseline", bottom-edge: "baseline")
              #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
              #align(center)[#text(font: tb-fonts.宋体, size: 字号.小四)[#sign]]
            ],
          )
        }
      }
    ]

    #let op-text = tb-info.at("college-opinion", default: "")
    #let row5 = block(breakable: false, width: 100%)[
      #par(first-line-indent: 0pt)[
        #text(font: tb-fonts.黑体, size: 字号.小四)[学院领导意见：]
      ]
      #if has-opinion {
        set text(font: tb-fonts.宋体, size: 字号.小四)
        set par(justify: true, leading: 0.85em, spacing: 0.55em, first-line-indent: (amount: 2em, all: true))
        opinion
      } else if op-text != "" {
        set text(font: tb-fonts.宋体, size: 字号.小四)
        set par(justify: true, leading: 0.85em, first-line-indent: 2em)
        [#op-text]
      } else {
        v(16mm)
      }
      #v(6pt)
      #set par(first-line-indent: 0pt, justify: false)
      #block(width: 100%, height: 16pt)[
        #place(top + right, dx: -85.04pt, dy: 12pt)[
          #set text(top-edge: "baseline", bottom-edge: "baseline")
          #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
          #text(font: tb-fonts.黑体, size: 字号.小四)[签名：]
        ]
        #place(top + right, dy: 14.40pt, line(length: 85.04pt, stroke: 0.5pt + black))
        #{
          let csign = str(tb-info.at("college-sign", default: ""))
          if csign != "" {
            place(
              top + right,
              dy: 12pt,
              box(width: 85.04pt)[
                #set text(top-edge: "baseline", bottom-edge: "baseline")
                #set par(leading: 0pt, spacing: 0pt, first-line-indent: 0pt, justify: false)
                #align(center)[
                  #context {
                    let max-w = 85.04pt - 3mm
                    let chosen = 字号.小四
                    let cur = 字号.小四
                    while cur >= 9pt {
                      let m = measure(text(font: tb-fonts.宋体, size: cur)[#csign])
                      if m.width <= max-w {
                        chosen = cur
                        break
                      }
                      cur = cur - 0.5pt
                      chosen = cur
                    }
                    if chosen < 9pt { chosen = 9pt }
                    text(font: tb-fonts.宋体, size: chosen)[#csign]
                  }
                ]
              ],
            )
          }
        }
      ]
      #v(8pt)
      #align(right)[
        #text(font: tb-fonts.宋体, size: 字号.小四)[
          #tb-uline(tb-info.at("opinion-year", default: ""), width: 34.04pt, align-mode: center, size: 字号.小四, height: 16pt)年#tb-uline(tb-info.at("opinion-month", default: ""), width: 22.50pt, align-mode: center, size: 字号.小四, height: 16pt)月#tb-uline(tb-info.at("opinion-day", default: ""), width: 22.50pt, align-mode: center, size: 字号.小四, height: 16pt)日
        ]
      ]
    ]

    #table(
      columns: (100%,),
      row0,
      row1,
      row2,
      row3,
    )
    #pagebreak()
    #table(
      columns: (100%,),
      row4,
      row5,
    )
  ]
}
