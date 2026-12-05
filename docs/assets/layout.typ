// SZTU Undergraduate Thesis Typst Layout (1:1 port of SZTU-ACM/SZTU-Thesis-Latex-Template, GPL-3.0)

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

#let sztu-fonts = if sztu-reading {
  (
    宋体: "Noto Serif SC",
    黑体: "Noto Serif SC",
    楷体: "Noto Serif SC",
    楷体编号: "Noto Serif SC",
    封面楷体: "Noto Serif SC",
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
    封面楷体: ((name: "Times New Roman", covers: "latin-in-cjk"), "KaiTi"),
    仿宋: ((name: "Times New Roman", covers: "latin-in-cjk"), "FangSong"),
    中宋: if sztu-has-zhongsong {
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

#let justify-label(s, width: 5em) = {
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
#set text(font: sztu-fonts.宋体, size: 字号.小四, lang: "zh", region: "cn")
#set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: true))
#show strong: it => fakebold(it.body)
#show raw.where(block: true): it => {
  set par(first-line-indent: 0pt, leading: 0.7em, spacing: 0.6em)
  set text(font: sztu-fonts.等宽, size: 10pt, top-edge: "ascender", bottom-edge: "descender")
  it
}
#show raw.where(block: false): set text(font: sztu-fonts.等宽)

#let sztu-header = align(center)[
  #text(font: sztu-fonts.宋体, size: 字号.小五, top-edge: "ascender", bottom-edge: "descender")[深圳技术大学本科毕业设计（论文）—— #sztu-info.title-single]
  #v(-0.65em)
  #line(length: 100%, stroke: 0.5pt)
]

#let sztu-cite-sup(body) = super(
  typographic: false,
  size: 0.65em,
  baseline: -0.45em,
  text(font: sztu-fonts.宋体, fill: black, body),
)

#let sztu-ref-entry(num, body) = grid(
  columns: (auto, 1fr),
  column-gutter: 0.45em,
  align: (left + top, left + top),
  text(font: sztu-fonts.楷体编号, size: 字号.小四, top-edge: "ascender", bottom-edge: "descender")[[#num]],
  {
    set text(font: sztu-fonts.楷体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
    set par(justify: true, first-line-indent: 0pt, leading: 5.25pt, spacing: 0pt)
    body
  },
)

#let sztu-in-appendix = state("sztu-in-appendix", false)

#let sztu-subfig-cap(body) = {
  set text(font: sztu-fonts.宋体, size: 字号.五号, top-edge: "ascender", bottom-edge: "descender")
  set par(first-line-indent: 0pt, leading: 5pt, spacing: 0pt, justify: false)
  align(center, body)
}

#let sztu-fig-ref(target) = context {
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
        let app = sztu-in-appendix.at(ploc)
        let chs = counter(heading).at(ploc)
        let ch = if chs.len() > 0 { chs.first() } else { 0 }
        let prefix = if app { "附录" + str(ch) } else { str(ch) }
        let num = counter(figure.where(kind: image)).at(ploc).first()
        text(fill: black)[#link(loc)[图 #(prefix + "-" + str(num) + "(" + el.value.letter + ")")]]
      }
    } else {
      let app = sztu-in-appendix.at(loc)
      let chs = counter(heading).at(loc)
      let ch = if chs.len() > 0 { chs.first() } else { 0 }
      let prefix = if app { "附录" + str(ch) } else { str(ch) }
      let num = counter(figure.where(kind: image)).at(loc).first()
      text(fill: black)[#link(loc)[图 #(prefix + "-" + str(num))]]
    }
  }
}

#let sztu-blank-page() = page(
  paper: "a4",
  margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
  header: none,
  footer: none,
)[]

#let sztu-cover() = {
  page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
    header: none,
    footer: none,
  )[
    #set par(first-line-indent: 0pt, justify: false)
    #let val(k) = {
      if sztu-anonymous and k in ("author", "student-id", "supervisor", "supervisor-title") {
        ""
      } else {
        sztu-info.at(k, default: "")
      }
    }
    #let cover-row(label-text, key) = (
      align(left + bottom)[
        #pad(x: 1.9mm, bottom: 2.5pt)[
          #text(font: sztu-fonts.黑体, size: 字号.三号, tracking: 1.5pt)[
            #justify-label(label-text, width: 29.78mm)
          ]
        ]
      ],
      box(width: 84.54mm, height: 12mm, stroke: (bottom: 0.5pt))[
        #align(center + bottom)[
          #pad(x: 1.9mm, bottom: 2.5pt)[
            #text(tracking: 1.5pt)[#fakebold(font: sztu-fonts.封面楷体, size: 字号.三号)[#val(key)]]
          ]
        ]
      ],
    )

    #align(center)[#image("assets/school_title.pdf", width: 109.27mm)]
    #v(15.6pt)
    #align(center)[#fakebold(font: sztu-fonts.宋体, size: 字号.二号)[本科毕业论文（设计）]]
    #v(31mm)

    #align(center)[
      #set par(leading: 0.95em)
      #set text(tracking: 1.5pt)
      #fakebold(font: sztu-fonts.黑体, size: 字号.三号)[题目]#fakebold(font: sztu-fonts.封面楷体, size: 字号.二号)[：]#underline(offset: 3.5pt, stroke: 0.8pt, evade: false)[#fakebold(font: sztu-fonts.封面楷体, size: 字号.二号)[#sztu-info.title.join(linebreak())]]
    ]

    #v(1fr)
    #align(center)[
      #grid(
        columns: (33.58mm, 84.54mm),
        rows: 12mm,
        align: (left + bottom, center + bottom),
        ..cover-row("姓名", "author"),
        ..cover-row("学院", "department"),
        ..cover-row("专业", "major"),
        ..cover-row("学号", "student-id"),
        ..cover-row("指导教师", "supervisor"),
        ..cover-row("职称", "supervisor-title"),
        ..cover-row("提交日期", "submit-date"),
      )
    ]
    #v(24mm)
  ]
  sztu-blank-page()
}

#let sztu-declaration() = {
  page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
    header: none,
    footer: none,
  )[
    #v(2.5cm)
    #align(center)[
      #par(first-line-indent: 0pt)[
        #fakebold(font: sztu-fonts.黑体, size: 字号.小二)[深圳技术大学本科毕业论文（设计）诚信声明]
      ]
    ]
    #v(2.0cm)
    #{
      set text(font: sztu-fonts.宋体, size: 字号.四号)
      set par(justify: true, leading: 1.05em, spacing: 1.0em, first-line-indent: (amount: 2em, all: true))
      [本人郑重声明：所呈交的毕业论文（设计），题目《#sztu-info.title-single》 是本人在指导教师的指导下，独立进行研究工作所取得的成果。对本文的研究做出重要贡献的个人和集体，均已在文中以明确方式注明。除此之外，本论文不包含任何其他个人或集体已经发表或撰写过的作品成果。本人完全意识到本声明的法律结果。]
    }
    #v(4.0cm)
    #{
      set text(font: sztu-fonts.宋体, size: 字号.四号)
      set par(first-line-indent: 0pt, leading: 1.2em)
      align(right)[
        毕业论文（设计）作者签名：#h(6em) \
        日期：#h(4em) 年 #h(2em) 月 #h(2em) 日
      ]
    }
  ]
  sztu-blank-page()
}

#let sztu-toc() = {
  set page(
    paper: "a4",
    margin: (top: 25.4mm, bottom: 25.4mm, left: 31.7mm, right: 31.7mm),
    header: none,
    footer: none,
  )
  pagebreak(weak: true)
  block(above: 0pt, below: 15.6pt, inset: (top: 12pt), width: 100%)[
    #place(top + left)[#metadata("toc-start") <sztu-toc-start>]
    #align(center)[
      #par(first-line-indent: 0pt)[
        #fakebold(font: sztu-fonts.黑体, size: 字号.小二)[目录]
      ]
    ]
  ]
  set text(
    font: sztu-fonts.宋体,
    size: 字号.四号,
    weight: "regular",
    top-edge: 14pt * 0.85,
    bottom-edge: -14pt * 0.15,
  )
  set par(first-line-indent: 0pt, leading: 10.15pt, spacing: 10.15pt)
  show outline.entry: it => {
    let loc = it.element.location()
    let in-app = sztu-in-appendix.at(loc)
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
      #place(top + left)[#metadata("toc-item") <sztu-toc-item>]
      #link(loc)[#pfx#it.body()#h(0.25em)#box(width: 1fr, { set text(top-edge: 8pt, bottom-edge: 0pt); repeat(gap: 0.16em)[.] })#h(0.2em)#it.page()]
    ]
  }
  outline(title: none, depth: 3)
  context {
    let start-pg = query(<sztu-toc-start>).first().location().page()
    let items = query(<sztu-toc-item>)
    let end-pg = if items.len() > 0 { items.last().location().page() } else { start-pg }
    let toc-pages = end-pg - start-pg + 1
    if calc.rem(toc-pages, 2) == 1 {
      sztu-blank-page()
    }
  }
}

#let sztu-abstract-pages(body) = {
  pagebreak(weak: true)
  counter(page).update(1)
  set page(
    numbering: "I",
    header: none,
    footer: align(center)[#text(font: sztu-fonts.宋体, size: 字号.小五, top-edge: "ascender", bottom-edge: "descender")[#context counter(page).display("I")]],
  )
  body
}

#let sztu-abstract-cn(keywords: (), body) = {
  pagebreak(weak: true)
  place(top + left)[#metadata("abs-cn-start") <sztu-abs-cn-start>]
  place(top + left, hide(heading(level: 1, numbering: none, outlined: true)[摘要]))
  align(center)[
    #par(first-line-indent: 0pt, leading: 0.9em)[
      #fakebold(font: sztu-fonts.中宋, size: 字号.二号)[#sztu-info.title.join(linebreak())]
    ]
  ]
  v(0.5cm)
  {
    set text(font: sztu-fonts.楷体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
    set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: false))
    [#text(font: sztu-fonts.楷体, size: 字号.小四)[【]#fakebold(font: sztu-fonts.楷体, size: 字号.四号)[摘要]#text(font: sztu-fonts.楷体, size: 字号.小四)[】]#h(0.25em)#body]
  }
  v(0.5cm)
  par(first-line-indent: 0pt, justify: false)[
    #text(font: sztu-fonts.楷体, size: 字号.小四)[【]#fakebold(font: sztu-fonts.楷体, size: 字号.四号)[关键词]#text(font: sztu-fonts.楷体, size: 字号.小四)[】]#h(0.25em)#text(font: sztu-fonts.楷体, size: 字号.小四)[#keywords.join("；")]
  ]
  [#metadata("abs-cn-end") <sztu-abs-cn-end>]
  context {
    let sp = query(<sztu-abs-cn-start>).first().location().page()
    let ep = query(<sztu-abs-cn-end>).first().location().page()
    if calc.rem(ep - sp + 1, 2) == 1 {
      sztu-blank-page()
      counter(page).update(n => n - 1)
    }
  }
}

#let sztu-abstract-en(keywords: (), body) = {
  pagebreak(weak: true)
  place(top + left)[#metadata("abs-en-start") <sztu-abs-en-start>]
  place(top + left, hide(heading(level: 1, numbering: none, outlined: true)[Abstract]))
  align(center)[
    #par(first-line-indent: 0pt, leading: 0.9em)[
      #text(font: sztu-fonts.宋体, size: 字号.二号, weight: "bold", lang: "en", hyphenate: false)[#sztu-info.title-en]
    ]
  ]
  v(0.5cm)
  {
    set text(font: sztu-fonts.宋体, size: 字号.小四, lang: "en", top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
    set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: false))
    [#text(font: sztu-fonts.宋体, size: 字号.小四)[【]#fakebold(font: sztu-fonts.宋体, size: 字号.四号)[Abstract]#text(font: sztu-fonts.宋体, size: 字号.小四)[】] #body]
  }
  v(0.5cm)
  par(first-line-indent: 0pt, justify: false)[
    #text(font: sztu-fonts.宋体, size: 字号.小四)[【]#fakebold(font: sztu-fonts.宋体, size: 字号.四号)[Key words]#text(font: sztu-fonts.宋体, size: 字号.小四)[】] #text(font: sztu-fonts.宋体, size: 字号.小四, lang: "en")[#keywords.join("; ")]
  ]
  [#metadata("abs-en-end") <sztu-abs-en-end>]
  context {
    let sp = query(<sztu-abs-en-start>).first().location().page()
    let ep = query(<sztu-abs-en-end>).first().location().page()
    if calc.rem(ep - sp + 1, 2) == 1 {
      sztu-blank-page()
      counter(page).update(n => n - 1)
    }
  }
}

#let sztu-mainmatter(body) = {
  pagebreak(weak: true)
  counter(page).update(1)
  counter(heading).update(0)
  sztu-in-appendix.update(false)
  set page(
    numbering: "1",
    header: sztu-header,
    footer: align(center)[
      #text(font: sztu-fonts.宋体, size: 字号.小五, top-edge: "ascender", bottom-edge: "descender")[
        #context [第 #counter(page).display("1") 页]
      ]
    ],
  )
  set text(font: sztu-fonts.宋体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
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
        #fakebold(font: sztu-fonts.黑体, size: 字号.小二)[
          #context if it.numbering != none {
            if sztu-in-appendix.get() [#counter(heading).display()#h(1em)] else [#counter(heading).display().#h(0.6em)]
          }#it.body
        ]
      ]
    ]
  }
  show heading.where(level: 2): it => block(above: 7.8pt, below: 7.8pt, width: 100%)[
    #fakebold(font: sztu-fonts.黑体, size: 字号.三号)[
      #if it.numbering != none [#counter(heading).display()#h(1em)]#it.body
    ]
  ]
  show heading.where(level: 3): it => block(above: 7.8pt, below: 7.8pt, width: 100%)[
    #fakebold(font: sztu-fonts.黑体, size: 字号.小三)[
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
    let app = sztu-in-appendix.get()
    let chs = counter(heading).get()
    let ch = if chs.len() > 0 { chs.first() } else { 0 }
    let prefix = if app { "附录" + str(ch) } else { str(ch) }
    prefix + "-" + str(n)
  })
  show figure.caption: it => context {
    let app = sztu-in-appendix.get()
    let chs = counter(heading).at(here())
    let ch = if chs.len() > 0 { chs.first() } else { 0 }
    let prefix = if app { "附录" + str(ch) } else { str(ch) }
    let num = it.counter.display("1")
    let lbl = if it.kind == table { "表" } else if it.kind == image { "图" } else { it.supplement }
    set text(font: sztu-fonts.宋体, size: 字号.五号, top-edge: "ascender", bottom-edge: "descender")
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
  show table: set text(font: sztu-fonts.宋体, size: 字号.五号, top-edge: "ascender", bottom-edge: "descender")
  show table: set par(first-line-indent: 0pt, leading: 0.75em, spacing: 0.5em)

  set math.equation(numbering: n => {
    let app = sztu-in-appendix.get()
    let chs = counter(heading).get()
    let ch = if chs.len() > 0 { chs.first() } else { 0 }
    let prefix = if app { "附录" + str(ch) } else { str(ch) }
    "(" + prefix + "-" + str(n) + ")"
  })
  show cite: set text(font: sztu-fonts.宋体, size: 字号.小四, fill: black)
  show cite: set super(typographic: false, size: 0.65em, baseline: -0.45em)
  show link: set text(fill: black)

  set list(indent: 1.5em, body-indent: 0.5em)
  set enum(indent: 1.5em, body-indent: 0.5em)
  show list: set par(first-line-indent: 0pt)
  show enum: set par(first-line-indent: 0pt)
  show quote: set par(first-line-indent: 0pt)

  body
}

#let sztu-bibliography() = {
  heading(level: 1, numbering: none, outlined: true)[参考文献]
  show link: set text(fill: black)
  set par(first-line-indent: 0pt, spacing: 0pt, leading: 5.25pt, justify: true)
  set text(font: sztu-fonts.楷体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
  bibliography("sources.bib", title: none, style: "gb-7714-2015-numeric")
}

#let sztu-manual-references(body) = {
  heading(level: 1, numbering: none, outlined: true)[参考文献]
  show link: set text(fill: black)
  set par(first-line-indent: 0pt, spacing: 0pt, leading: 5.25pt, justify: true)
  set text(font: sztu-fonts.楷体, size: 字号.五号, top-edge: 10.5pt * 0.85, bottom-edge: -10.5pt * 0.15)
  body
}

#let sztu-acknowledgement(body) = {
  heading(level: 1, numbering: none, outlined: true)[致谢]
  set text(font: sztu-fonts.宋体, size: 字号.小四, top-edge: 12pt * 0.85, bottom-edge: -12pt * 0.15)
  set par(justify: true, leading: 6pt, spacing: 7.8pt, first-line-indent: (amount: 2em, all: true))
  body
}

#let sztu-appendix(body) = {
  sztu-in-appendix.update(true)
  counter(heading).update(0)
  set heading(numbering: (..nums) => {
    let a = nums.pos()
    if a.len() == 1 { "附录" + str(a.first()) } else { "附录" + a.map(str).join(".") }
  })
  body
}
