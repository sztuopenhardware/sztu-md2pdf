// SZTU Practice Course Report Typst Layout
// Cover & Final Evaluation page aligned with 附件3- 实践课程报告模板.docx;
// Body typography & pagination aligned with SZTU Undergraduate Thesis specification.

#let 字号 = (
  二号: 22pt,
  小二: 18pt,
  三号: 16pt,
  小三: 15pt,
  四号: 14pt,
  小四: 12pt,
  五号: 10.5pt,
  小五: 9pt,
)

#let prp-fonts = if prp-reading {
  (
    宋体: "Noto Serif SC",
    黑体: "Noto Serif SC",
    楷体: "Noto Serif SC",
    楷体编号: "Noto Serif SC",
    仿宋: "Noto Serif SC",
    中宋: "Noto Serif SC",
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei"),
    楷体: ((name: "Times New Roman", covers: "latin-in-cjk"), "KaiTi"),
    楷体编号: "KaiTi",
    仿宋: ((name: "Times New Roman", covers: "latin-in-cjk"), "FangSong"),
    中宋: if prp-has-zhongsong {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "STZhongsong")
    } else {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun")
    },
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let fakebold(font: auto, size: auto, body) = {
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

#let justify-label(s, width: 4em) = {
  let parts = s.clusters()
  box(width: width)[#parts.join(h(1fr))]
}

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#set page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
  header-ascent: 6.2mm,
  footer-descent: 4.8mm,
  header: none,
  footer: none,
)
#set text(font: prp-fonts.宋体, size: 字号.小四, lang: "zh", region: "cn")
#set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: true))
#show strong: it => fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.6em)
  set text(font: prp-fonts.等宽, size: 10pt, top-edge: "ascender", bottom-edge: "descender")
  it
}
#show raw.where(block: false): set text(font: prp-fonts.等宽)

#let sztu-cite-sup(body) = super(
  typographic: false,
  size: 0.65em,
  baseline: -0.45em,
  text(font: prp-fonts.宋体, fill: black, body),
)

#let prp-ref-entry(num, body) = grid(
  columns: (auto, 1fr),
  column-gutter: 0.45em,
  align: (left + top, left + top),
  text(font: prp-fonts.楷体编号, size: 字号.小四, top-edge: "ascender", bottom-edge: "descender")[[#num]],
  {
    set text(font: prp-fonts.楷体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
    set par(justify: true, first-line-indent: 0pt, leading: 5.25pt, spacing: 0pt)
    body
  },
)

#let prp-blank-page() = page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
  header: none,
  footer: none,
)[]

#let prp-header-title = if prp-info.project-name != "" {
  prp-info.project-name
} else if prp-info.course-name != "" {
  prp-info.course-name
} else {
  "实践课程报告"
}

#let prp-header = align(center)[
  #text(font: prp-fonts.宋体, size: 字号.小五, top-edge: "ascender", bottom-edge: "descender")[深圳技术大学实践课程报告 —— #prp-header-title]
  #v(-0.65em)
  #line(length: 100%, stroke: 0.5pt)
]

#let prp-in-appendix = state("prp-in-appendix", false)

#let prp-subfig-cap(body) = {
  set text(font: prp-fonts.宋体, size: 字号.五号, top-edge: "ascender", bottom-edge: "descender")
  set par(first-line-indent: 0pt, leading: 5pt, spacing: 0pt, justify: false)
  align(center, body)
}

#let prp-fig-ref(target) = context {
  let els = query(target)
  if els.len() == 0 {
    text(fill: red)[[??]]
  } else {
    let el = els.first()
    let loc = el.location()
    if el.func() == metadata and type(el.value) == dictionary and el.value.at("kind", default: "") == "subfig" {
      let parents = query(el.value.parent)
      if parents.len() > 0 {
        let ploc = parents.first().location()
        let app = prp-in-appendix.at(ploc)
        let chs = counter(heading).at(ploc)
        let ch = if chs.len() > 0 { chs.first() } else { 0 }
        let prefix = if app { "附录" + str(ch) } else { str(ch) }
        let num = counter(figure.where(kind: image)).at(ploc).first()
        text(fill: black)[#link(loc)[图 #(prefix + "-" + str(num) + "(" + el.value.letter + ")")]]
      }
    } else {
      let app = prp-in-appendix.at(loc)
      let chs = counter(heading).at(loc)
      let ch = if chs.len() > 0 { chs.first() } else { 0 }
      let prefix = if app { "附录" + str(ch) } else { str(ch) }
      let num = counter(figure.where(kind: image)).at(loc).first()
      text(fill: black)[#link(loc)[图 #(prefix + "-" + str(num))]]
    }
  }
}

#let prp-cover() = {
  page(
    paper: "a4",
    margin: 0mm,
    header: none,
    footer: none,
  )[
    #set par(first-line-indent: 0pt, justify: false)
    #let fit-cover-val(val) = box(width: 100%, height: 8.0mm, stroke: (bottom: 1.44pt))[
      #layout(avail => context {
        let target = avail.width - 4pt
        let candidates = (14pt, 13pt, 12pt, 11pt, 10.5pt, 10pt, 9.5pt, 9pt, 8.5pt, 8pt)
        let chosen = 8pt
        for sz in candidates {
          let rendered = fakebold(font: prp-fonts.宋体, size: sz)[#val]
          if measure(rendered).width <= target {
            chosen = sz
            break
          }
        }
        box(width: 100%, height: 100%)[
          #set par(first-line-indent: 0pt, leading: 0.35em)
          #align(center + bottom)[
            #pad(x: 2pt, bottom: 2.2pt)[
              #fakebold(font: prp-fonts.宋体, size: chosen)[#val]
            ]
          ]
        ]
      })
    ]

    #let cover-line(lbl, val) = grid(
      columns: (auto, 1fr),
      align: (left + bottom, center + bottom),
      [#pad(bottom: 1.8pt)[#fakebold(font: prp-fonts.宋体, size: 字号.四号)[#lbl]]],
      fit-cover-val(val),
    )

    #box(width: 210mm, height: 296mm)[
      #place(top + left, dx: 139.5mm, dy: 27.4mm)[
        #grid(
          columns: (auto, 21.8mm),
          align: (left + bottom, center + bottom),
          [#pad(bottom: 1.5pt)[#fakebold(font: prp-fonts.仿宋, size: 字号.三号)[分数：]]],
          box(width: 21.8mm, height: 6.2mm, stroke: (bottom: 0.72pt))[
            #align(center + bottom)[
              #pad(bottom: 1.5pt)[
                #fakebold(font: prp-fonts.仿宋, size: 字号.三号)[#prp-info.cover-score]
              ]
            ]
          ],
        )
      ]

      #place(top + center, dy: 48.26mm)[
        #image("assets/sztu-emblem.svg", width: 31.0mm, height: 36.2mm, fit: "stretch")
      ]

      #place(top + center, dy: 92.8mm)[
        #fakebold(font: prp-fonts.宋体, size: 字号.二号)[
          #justify-label("深圳技术大学实践课程报告", width: 117.2mm)
        ]
      ]

      #place(top + left, dx: 50.82mm, dy: 116.07mm)[
        #box(width: 111.56mm)[
          #stack(
            dir: ttb,
            spacing: 8.515mm,
            cover-line("课程名称：", prp-info.course-name),
            cover-line("课程编号：", prp-info.course-code),
            cover-line("项目名称：", prp-info.project-name),
            cover-line("任课教师：", prp-info.instructor),
            grid(
              columns: (auto, 1fr, auto, 1fr),
              align: (left + bottom, center + bottom, left + bottom, center + bottom),
              [#pad(bottom: 1.8pt)[#fakebold(font: prp-fonts.宋体, size: 字号.四号)[#justify-label("学生", width: 4em)：]]],
              fit-cover-val(prp-info.student-name),
              [#pad(bottom: 1.8pt)[#fakebold(font: prp-fonts.宋体, size: 字号.四号)[学 号：]]],
              fit-cover-val(prp-info.student-id),
            ),
            cover-line([#justify-label("班级", width: 4em)：], prp-info.class-name),
            cover-line("报告/实践地点：", prp-info.practice-location),
            cover-line("报告/实践时间：", prp-info.practice-time),
            cover-line("提交时间：", prp-info.submit-date),
          )
        ]
      ]
    ]
  ]
  prp-blank-page()
}

#let prp-toc() = {
  set page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
    header: none,
    footer: none,
  )
  context {
    let hs = query(heading.where(outlined: true))
    if hs.len() > 0 {
      pagebreak(weak: true)
      block(above: 0pt, below: 15.6pt, inset: (top: 12pt), width: 100%)[
        #place(top + left)[#metadata("toc-start") <prp-toc-start>]
        #align(center)[
          #par(first-line-indent: 0pt)[
            #fakebold(font: prp-fonts.黑体, size: 字号.小二)[目录]
          ]
        ]
      ]
      set text(
        font: prp-fonts.宋体,
        size: 字号.四号,
        weight: "regular",
        top-edge: 14pt * 0.85,
        bottom-edge: -14pt * 0.15,
      )
      set par(first-line-indent: 0pt, leading: 10.15pt, spacing: 10.15pt)
      show outline.entry: it => {
        let loc = it.element.location()
        let in-app = prp-in-appendix.at(loc)
        let indent-len = if it.level == 1 { 0pt } else if it.level == 2 { 21pt } else { 42pt }
        let pfx = if it.element.numbering != none {
          if it.level == 1 and not in-app {
            [#it.prefix(). ]
          } else {
            [#it.prefix() ]
          }
        } else {
          []
        }
        block(
          above: 10.15pt,
          below: 10.15pt,
          inset: (left: indent-len),
          width: 100%,
          breakable: false,
        )[
          #place(top + left)[#metadata("toc-item") <prp-toc-item>]
          #link(loc)[#pfx#it.body()#h(0.25em)#box(width: 1fr, { set text(top-edge: 8pt, bottom-edge: 0pt); repeat(gap: 0.16em)[.] })#h(0.2em)#it.page()]
        ]
      }
      outline(title: none, depth: 3)
    }
  }
  context {
    let starts = query(<prp-toc-start>)
    if starts.len() > 0 {
      let start-pg = starts.first().location().page()
      let items = query(<prp-toc-item>)
      let end-pg = if items.len() > 0 { items.last().location().page() } else { start-pg }
      if calc.rem(end-pg - start-pg + 1, 2) == 1 {
        prp-blank-page()
      }
    }
  }
}

#let prp-abstract-pages(body) = {
  pagebreak(weak: true)
  counter(page).update(1)
  set page(
    numbering: "I",
    header: none,
    footer: align(center)[#text(font: prp-fonts.宋体, size: 字号.小五, top-edge: "ascender", bottom-edge: "descender")[#context counter(page).display("I")]],
  )
  body
}

#let prp-abstract-cn(keywords: (), body) = {
  pagebreak(weak: true)
  place(top + left)[#metadata("abs-cn-start") <prp-abs-cn-start>]
  place(top + left, hide(heading(level: 1, numbering: none, outlined: true)[摘要]))
  align(center)[
    #par(first-line-indent: 0pt, leading: 0.9em)[
      #fakebold(font: prp-fonts.中宋, size: 字号.二号)[#prp-header-title]
    ]
  ]
  v(0.5cm)
  {
    set text(font: prp-fonts.楷体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
    set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: false))
    [#text(font: prp-fonts.楷体, size: 字号.小四)[【]#fakebold(font: prp-fonts.楷体, size: 字号.四号)[摘要]#text(font: prp-fonts.楷体, size: 字号.小四)[】]#h(0.25em)#body]
  }
  if keywords.len() > 0 {
    v(0.5cm)
    par(first-line-indent: 0pt, justify: false)[
      #text(font: prp-fonts.楷体, size: 字号.小四)[【]#fakebold(font: prp-fonts.楷体, size: 字号.四号)[关键词]#text(font: prp-fonts.楷体, size: 字号.小四)[】]#h(0.25em)#text(font: prp-fonts.楷体, size: 字号.小四)[#keywords.join("；")]
    ]
  }
  [#metadata("abs-cn-end") <prp-abs-cn-end>]
  context {
    let sp = query(<prp-abs-cn-start>).first().location().page()
    let ep = query(<prp-abs-cn-end>).first().location().page()
    if calc.rem(ep - sp + 1, 2) == 1 {
      prp-blank-page()
      counter(page).update(n => n - 1)
    }
  }
}

#let prp-abstract-en(keywords: (), body) = {
  pagebreak(weak: true)
  place(top + left)[#metadata("abs-en-start") <prp-abs-en-start>]
  place(top + left, hide(heading(level: 1, numbering: none, outlined: true)[Abstract]))
  align(center)[
    #par(first-line-indent: 0pt, leading: 0.9em)[
      #text(font: prp-fonts.宋体, size: 字号.二号, weight: "bold", lang: "en", hyphenate: false)[#prp-info.project-name-en]
    ]
  ]
  v(0.5cm)
  {
    set text(font: prp-fonts.宋体, size: 字号.小四, lang: "en", top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
    set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: false))
    [#text(font: prp-fonts.宋体, size: 字号.小四)[【]#fakebold(font: prp-fonts.宋体, size: 字号.四号)[Abstract]#text(font: prp-fonts.宋体, size: 字号.小四)[】] #body]
  }
  if keywords.len() > 0 {
    v(0.5cm)
    par(first-line-indent: 0pt, justify: false)[
      #text(font: prp-fonts.宋体, size: 字号.小四)[【]#fakebold(font: prp-fonts.宋体, size: 字号.四号)[Key words]#text(font: prp-fonts.宋体, size: 字号.小四)[】] #text(font: prp-fonts.宋体, size: 字号.小四, lang: "en")[#keywords.join("; ")]
    ]
  }
  [#metadata("abs-en-end") <prp-abs-en-end>]
  context {
    let sp = query(<prp-abs-en-start>).first().location().page()
    let ep = query(<prp-abs-en-end>).first().location().page()
    if calc.rem(ep - sp + 1, 2) == 1 {
      prp-blank-page()
      counter(page).update(n => n - 1)
    }
  }
}

#let prp-mainmatter(body) = {
  pagebreak(weak: true)
  counter(page).update(1)
  counter(heading).update(0)
  prp-in-appendix.update(false)
  set page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
    header-ascent: 6.2mm,
    footer-descent: 4.8mm,
    numbering: "1",
    header: prp-header,
    footer: align(center)[
      #text(font: prp-fonts.宋体, size: 字号.小五, top-edge: "ascender", bottom-edge: "descender")[
        #context [第 #counter(page).display("1") 页]
      ]
    ],
  )
  set text(font: prp-fonts.宋体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
  set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: true))
  set heading(numbering: "1.1")
  show heading: set par(first-line-indent: 0pt)
  show heading: set text(top-edge: "ascender", bottom-edge: "descender")
  show heading.where(level: 1): it => {
    pagebreak(weak: true)
    counter(figure.where(kind: image)).update(0)
    counter(figure.where(kind: table)).update(0)
    counter(math.equation).update(0)
    block(above: 7.8pt, below: 7.8pt, width: 100%)[
      #align(center)[
        #fakebold(font: prp-fonts.黑体, size: 字号.小二)[
          #context if it.numbering != none {
            if prp-in-appendix.get() [#counter(heading).display()#h(1em)] else [#counter(heading).display().#h(0.6em)]
          }#it.body
        ]
      ]
    ]
  }
  show heading.where(level: 2): it => block(above: 7.8pt, below: 7.8pt, width: 100%)[
    #fakebold(font: prp-fonts.黑体, size: 字号.三号)[
      #if it.numbering != none [#counter(heading).display()#h(1em)]#it.body
    ]
  ]
  show heading.where(level: 3): it => block(above: 7.8pt, below: 7.8pt, width: 100%)[
    #fakebold(font: prp-fonts.黑体, size: 字号.小三)[
      #if it.numbering != none [#counter(heading).display()#h(1em)]#it.body
    ]
  ]

  show figure: set par(first-line-indent: 0pt)
  show figure: set block(above: 11pt, below: 11pt)
  set figure(gap: 6pt)
  show figure.where(kind: image): set block(breakable: false)
  show figure.where(kind: table): set block(breakable: true)
  show figure.where(kind: table): set figure.caption(position: top)
  show figure.where(kind: image): set figure.caption(position: bottom)
  set figure(numbering: n => {
    let app = prp-in-appendix.get()
    let chs = counter(heading).get()
    let ch = if chs.len() > 0 { chs.first() } else { 0 }
    let prefix = if app { "附录" + str(ch) } else { str(ch) }
    prefix + "-" + str(n)
  })
  show figure.caption: it => context {
    let app = prp-in-appendix.get()
    let chs = counter(heading).at(here())
    let ch = if chs.len() > 0 { chs.first() } else { 0 }
    let prefix = if app { "附录" + str(ch) } else { str(ch) }
    let num = it.counter.display("1")
    let lbl = if it.kind == table { "表" } else if it.kind == image { "图" } else { it.supplement }
    set text(font: prp-fonts.宋体, size: 字号.五号, top-edge: "ascender", bottom-edge: "descender")
    let tag = [#lbl #(prefix + "-" + num)#h(1em)]
    let full = [#tag#it.body]
    layout(avail => {
      if measure(full).width <= avail.width {
        align(center, full)
      } else {
        block(width: 100%)[
          #set par(first-line-indent: 0pt, justify: true, leading: 5.25pt, spacing: 0pt)
          #grid(
            columns: (auto, 1fr),
            align: (left + top, left + top),
            tag,
            it.body,
          )
        ]
      }
    })
  }

  set table(stroke: none, inset: (x: 7pt, y: 4pt))
  show table: set text(font: prp-fonts.宋体, size: 字号.五号, top-edge: "ascender", bottom-edge: "descender")
  show table: set par(first-line-indent: 0pt, leading: 0.75em, spacing: 0.5em)

  set math.equation(numbering: n => {
    let app = prp-in-appendix.get()
    let chs = counter(heading).get()
    let ch = if chs.len() > 0 { chs.first() } else { 0 }
    let prefix = if app { "附录" + str(ch) } else { str(ch) }
    "(" + prefix + "-" + str(n) + ")"
  })
  show cite: set text(font: prp-fonts.宋体, size: 字号.小四, fill: black)
  show cite: set super(typographic: false, size: 0.65em, baseline: -0.45em)
  show link: set text(fill: black)

  set list(indent: 1.5em, body-indent: 0.5em)
  set enum(indent: 1.5em, body-indent: 0.5em)
  show list: set par(first-line-indent: 0pt)
  show enum: set par(first-line-indent: 0pt)
  show quote: set par(first-line-indent: 0pt)

  body
  context {
    let ends = query(<prp-body-end>)
    if ends.len() > 0 {
      let ep = ends.first().location().page()
      if calc.rem(ep, 2) == 1 {
        prp-blank-page()
      }
    }
  }
}

#let prp-reflection(body) = {
  prp-in-appendix.update(false)
  set heading(numbering: none)
  heading(level: 1, numbering: none, outlined: true)[心得体会]
  set text(font: prp-fonts.宋体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
  set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: true))
  body
}

#let prp-bibliography() = {
  heading(level: 1, numbering: none, outlined: true)[参考文献]
  show link: set text(fill: black)
  set par(first-line-indent: 0pt, spacing: 0pt, leading: 5.25pt, justify: true)
  set text(font: prp-fonts.楷体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
  bibliography("sources.bib", title: none, style: "gb-7714-2015-numeric")
}

#let prp-manual-references(body) = {
  heading(level: 1, numbering: none, outlined: true)[参考文献]
  show link: set text(fill: black)
  set par(first-line-indent: 0pt, spacing: 0pt, leading: 5.25pt, justify: true)
  set text(font: prp-fonts.楷体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
  body
}

#let prp-appendix(body) = {
  prp-in-appendix.update(true)
  counter(heading).update(0)
  set heading(numbering: (..nums) => {
    let a = nums.pos()
    if a.len() == 1 { "附录" + str(a.first()) } else { "附录" + a.map(str).join(".") }
  })
  body
  prp-in-appendix.update(false)
}

#let prp-eval-page(comment-body: none) = {
  page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
    header: none,
    footer: none,
  )[
    #set par(first-line-indent: 0pt, justify: false)
    #set text(font: prp-fonts.宋体, size: 字号.四号)
    #let eval-tpl = prp-info.at("eval-template", default: "default")
    #let comment-content = if comment-body != none {
      comment-body
    } else if prp-info.teacher-comment != "" {
      prp-info.teacher-comment
    } else {
      []
    }

    #box(width: 100%, height: 222mm, stroke: 0.8pt, inset: 12pt)[
      #fakebold(font: prp-fonts.宋体, size: 字号.四号)[指导教师批阅意见：]
      #v(6pt)
      #box(width: 100%, height: 92mm)[
        #set par(first-line-indent: 2em, justify: true, leading: 1.0em)
        #comment-content
      ]
      #v(6pt)
      #fakebold(font: prp-fonts.宋体, size: 字号.四号)[成绩评定：]#text(font: prp-fonts.宋体, size: 字号.五号)[（注意各项请填写百分制成绩）]
      #v(8pt)
      #if eval-tpl == "sg04027" {
        let label1 = if prp-info.eval-col1 != "" { prp-info.eval-col1 } else { "平时表现（20%）" }
        let label2 = if prp-info.eval-col2 != "" { prp-info.eval-col2 } else { "项目完成情况（40%）" }
        let label3 = if prp-info.eval-col3 != "" { prp-info.eval-col3 } else { "撰写报告（30%）" }
        let label4 = if prp-info.eval-col4 != "" { prp-info.eval-col4 } else { [工作特色（作品或其它成果）#linebreak()（10%）] }
        let col5-val = prp-info.at("eval-col5", default: "")
        let label5 = if col5-val != "" { col5-val } else { "总分" }
        set table(stroke: 0.6pt, inset: (x: 4pt, y: 7pt))
        set par(first-line-indent: 0pt, leading: 0.45em, justify: false)
        table(
          columns: (0.78fr, 0.96fr, 0.78fr, 1.92fr, 0.56fr),
          align: center + horizon,
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label1]],
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label2]],
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label3]],
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label4]],
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label5]],
          [#box(height: 12mm, align(center + horizon)[#prp-info.score-daily])],
          [#box(height: 12mm, align(center + horizon)[#prp-info.score-project])],
          [#box(height: 12mm, align(center + horizon)[#prp-info.score-report])],
          [#box(height: 12mm, align(center + horizon)[#prp-info.at("score-feature", default: "")])],
          [#box(height: 12mm, align(center + horizon)[#prp-info.score-total])],
        )
      } else {
        let label1 = if prp-info.eval-col1 != "" { prp-info.eval-col1 } else { "平时表现（20%）" }
        let label2 = if prp-info.eval-col2 != "" { prp-info.eval-col2 } else { "项目完成情况（50%）" }
        let label3 = if prp-info.eval-col3 != "" { prp-info.eval-col3 } else { "撰写报告（30%）" }
        let label4 = if prp-info.eval-col4 != "" { prp-info.eval-col4 } else { "总分" }
        set table(stroke: 0.6pt, inset: (x: 6pt, y: 8pt))
        table(
          columns: (1fr, 1.15fr, 1fr, 0.75fr),
          align: center + horizon,
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label1]],
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label2]],
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label3]],
          [#text(font: prp-fonts.宋体, size: 字号.五号)[#label4]],
          [#box(height: 12mm, align(center + horizon)[#prp-info.score-daily])],
          [#box(height: 12mm, align(center + horizon)[#prp-info.score-project])],
          [#box(height: 12mm, align(center + horizon)[#prp-info.score-report])],
          [#box(height: 12mm, align(center + horizon)[#prp-info.score-total])],
        )
      }
      #v(1fr)
      #align(right)[
        #par(first-line-indent: 0pt)[
          #fakebold(font: prp-fonts.宋体, size: 字号.四号)[
            教师签字：#box(width: 3.6cm)[#align(center)[#prp-info.teacher-sign]]
          ]
        ]
        #v(4pt)
        #par(first-line-indent: 0pt)[
          #fakebold(font: prp-fonts.宋体, size: 字号.四号)[
            #if prp-info.eval-year != "" [#prp-info.eval-year] else [#h(2.6em)] 年 #if prp-info.eval-month != "" [#prp-info.eval-month] else [#h(1.6em)] 月 #if prp-info.eval-day != "" [#prp-info.eval-day] else [#h(1.6em)] 日
          ]
        ]
      ]
      #v(4pt)
    ]
    #v(6pt)
    #par(first-line-indent: 0pt)[
      #text(font: prp-fonts.宋体, size: 字号.五号)[注：成绩评定内容可根据实际情况进行调整。]
    ]
  ]
}
