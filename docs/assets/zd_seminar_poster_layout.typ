// SZTU Sino-German College Invited Seminar Poster Layout (A3 portrait, pure vector)

#let zd-fonts = if zd-reading {
  (
    正文: "MiSans",
    等宽: ("DejaVu Sans Mono", "MiSans"),
  )
} else {
  (
    正文: if zd-has-yahei {
      ((name: "Microsoft YaHei", covers: "latin-in-cjk"), "Microsoft YaHei")
    } else {
      ((name: "Times New Roman", covers: "latin-in-cjk"), "SimHei")
    },
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let zd-fakebold(font: auto, size: auto, body) = {
  set text(font: font) if font != auto
  set text(size: size) if size != auto
  set text(weight: "bold")
  show regex("[\p{script=Han}！-･〇-〰—]+"): it => context text(
    weight: "regular",
    stroke: 0.026em + text.fill,
    it,
  )
  body
}

#let zd-blue = rgb("#0C5CA8")
#let zd-blue-line = rgb("#1565B0")
#let zd-teal-ring = rgb("#5EBCC4")
#let zd-ink-dark = rgb("#333333")
#let zd-ink-meta = rgb("#4A4F55")
#let zd-ink-muted = rgb("#8D949C")

// Pure-vector rounded badge with right border break and protruding arrow
#let zd-section-badge(label) = context {
  let inner = zd-fakebold(font: zd-fonts.正文, size: 17pt)[#text(fill: zd-blue)[#label]]
  let m = measure(inner)
  let pad-x = 5.2mm
  let pad-y = 2.6mm
  let bw = m.width + pad-x * 2
  let bh = m.height + pad-y * 2
  let r = 3.2pt
  let mid-y = bh / 2
  let arrow-len = 5.8mm

  box(width: bw + arrow-len, height: bh)[
    #place(top + left, rect(
      width: bw,
      height: bh,
      radius: r,
      fill: white,
      stroke: 1.15pt + zd-blue-line,
    ))
    // Small white break on right border for the protruding arrow
    #place(top + left, dx: bw - 0.8pt, dy: mid-y - 2.6mm, rect(
      width: 2.0pt,
      height: 5.2mm,
      fill: white,
      stroke: none,
    ))
    // Label centered inside badge
    #place(top + left, dx: pad-x, dy: pad-y, inner)
    // Protruding vector arrow
    #place(top + left, dx: bw - 1.6mm, dy: mid-y, line(
      length: arrow-len + 1.6mm,
      stroke: (paint: zd-blue-line, thickness: 1.15pt, cap: "round"),
    ))
    #place(top + left, dx: bw + arrow-len - 2.4mm, dy: mid-y - 1.5mm, polygon(
      fill: none,
      stroke: (paint: zd-blue-line, thickness: 1.15pt, join: "round", cap: "round"),
      (0mm, 0mm),
      (2.4mm, 1.5mm),
      (0mm, 3.0mm),
    ))
  ]
}

#let zd-avatar-circle(avatar-mode, avatar-path) = {
  let outer-d = 72mm
  let mid-d = 68.6mm
  let inner-d = 66.2mm
  box(width: outer-d, height: outer-d)[
    #place(center + horizon, circle(
      radius: outer-d / 2,
      fill: white,
      stroke: 2.4pt + zd-blue-line,
    ))
    #place(center + horizon, circle(
      radius: mid-d / 2,
      fill: white,
      stroke: 1.5pt + zd-teal-ring,
    ))
    #place(center + horizon, box(
      width: inner-d,
      height: inner-d,
      radius: inner-d / 2,
      clip: true,
      fill: rgb("#EBF3FA"),
    )[
      #if avatar-mode == "image" and avatar-path != "" {
        image(avatar-path, width: 100%, height: 100%, fit: "cover")
      } else {
        image("assets/poster-avatar-placeholder.svg", width: 100%, height: 100%, fit: "cover")
      }
    ])
  ]
}

#set page(
  width: 297mm,
  height: 420mm,
  margin: (top: 0mm, bottom: 46mm, left: 24mm, right: 24mm),
  header: none,
  footer: none,
  background: image("assets/poster-zd-bg.svg", width: 100%, height: 100%, fit: "stretch"),
)
#set text(font: zd-fonts.正文, size: zd-info.bio-size, fill: zd-ink-dark, lang: "zh", region: "cn")
#set par(justify: true, leading: 0.72em, spacing: 0.45em, first-line-indent: 0pt)
#show strong: it => zd-fakebold(it.body)
#show raw.where(block: false): set text(font: zd-fonts.等宽)

#let zd-seminar-poster-page(bio-body: [], abstract-body: []) = {
  show link: set text(fill: zd-blue)

  // Top wave dual-logo bar (SZTU + Sino-German College, pure vector SVGs)
  place(top + left, dx: -7mm, dy: 9.5mm, box(height: 16mm)[
    #stack(
      dir: ltr,
      spacing: 9mm,
      align(horizon, image("assets/sztu-logo-white.svg", height: 15.2mm)),
      align(horizon, image("assets/poster-sg-logo-white.svg", height: 15.8mm)),
    )
  ])

  // Top-right institutional header (outside hero flow so lines never push logo)
  place(top + right, dx: 0mm, dy: 38mm, box(width: 240mm)[
    #set par(first-line-indent: 0pt, leading: 0.36em, spacing: 0.25em, justify: false)
    #align(right)[
      #if zd-info.org-line1 != "" [
        #zd-fakebold(font: zd-fonts.正文, size: 15.5pt)[#text(fill: zd-ink-meta)[#zd-info.org-line1]]\
      ]
      #if zd-info.department != "" [
        #v(1.2mm)
        #zd-fakebold(font: zd-fonts.正文, size: 24pt)[#text(fill: zd-blue)[#zd-info.department]]\
      ]
      #if zd-info.series-zh != "" [
        #v(1.0mm)
        #zd-fakebold(font: zd-fonts.正文, size: 24pt)[#text(fill: zd-blue)[#zd-info.series-zh]]\
      ]
      #if zd-info.series-en != "" [
        #v(0.8mm)
        #zd-fakebold(font: zd-fonts.正文, size: 15.5pt)[#text(fill: zd-ink-muted)[#zd-info.series-en]]
      ]
    ]
  ])

  // Hero block spacer clearing logo wave + top-right org header
  v(76mm)

  let meta-style(body) = zd-fakebold(size: 15pt)[#text(fill: zd-ink-meta, cjk-latin-spacing: none)[#body]]
  let meta-label-2(a, b) = context {
    let gap = measure(meta-style[报告人]).width - measure(meta-style[#a]).width - measure(meta-style[#b]).width
    meta-style[#a#h(calc.max(0pt, gap))#b：]
  }
  let meta-rows = ()
  if zd-info.speaker != "" {
    meta-rows.push(meta-style[报告人：])
    meta-rows.push(meta-style[#zd-info.speaker])
  }
  if zd-info.time != "" {
    meta-rows.push(meta-label-2("时", "间"))
    meta-rows.push(meta-style[#zd-info.time])
  }
  if zd-info.venue != "" {
    meta-rows.push(meta-label-2("地", "点"))
    meta-rows.push(meta-style[#zd-info.venue])
  }

  let title-and-meta = {
    set par(first-line-indent: 0pt, leading: 0.44em, spacing: 0pt, justify: false)
    let title-lines = zd-info.title.split("\n")
    block(above: 0pt, below: 8mm, width: 100%)[
      #zd-fakebold(font: zd-fonts.正文, size: 30pt)[
        #text(fill: zd-blue)[#title-lines.join(linebreak())]
      ]
    ]
    if meta-rows.len() > 0 {
      block(above: 0pt, below: 0pt, width: 100%)[
        #set par(leading: 0.50em)
        #grid(
          columns: (auto, 1fr),
          column-gutter: 2pt,
          row-gutter: 15pt,
          align: left + top,
          ..meta-rows,
        )
      ]
    }
  }

  let first-sec = if zd-info.has-bio {
    "bio"
  } else if zd-info.has-abstract {
    "abstract"
  } else {
    "none"
  }
  let tuck-badge = zd-info.avatar-mode != "none" and first-sec != "none"
  let left-col-w = 297mm - 24mm - 24mm - 72mm - 7mm
  let target-hero-h = 77.05mm

  if zd-info.avatar-mode != "none" {
    let left-col = if tuck-badge {
      let first-label = if first-sec == "bio" { zd-info.bio-label } else { zd-info.abstract-label }
      context {
        let meta-block = block(width: left-col-w, above: 0pt, below: 0pt)[#title-and-meta]
        let first-badge = block(above: 0pt, below: 0pt)[#zd-section-badge(first-label)]
        let meta-size = measure(meta-block)
        let badge-size = measure(first-badge)
        let gap-before-badge = calc.max(6mm, target-hero-h - meta-size.height - badge-size.height)
        stack(
          dir: ttb,
          spacing: gap-before-badge,
          meta-block,
          first-badge,
        )
      }
    } else {
      title-and-meta
    }
    block(width: 100%, above: 0pt, below: 0pt)[
      #grid(
        columns: (1fr, 72mm),
        column-gutter: 7mm,
        align: (left + top, right + top),
        [#left-col],
        [#zd-avatar-circle(zd-info.avatar-mode, zd-info.avatar-path)],
      )
    ]
  } else {
    block(width: 100%, above: 0pt, below: 0pt)[#title-and-meta]
  }

  // Body section 1: 报告人简介
  if zd-info.has-bio {
    if tuck-badge and first-sec == "bio" {
      v(5.5mm)
    } else {
      v(8.5mm)
      block(above: 0pt, below: 0pt)[#zd-section-badge(zd-info.bio-label)]
      v(5.5mm)
    }
    block(width: 100%, above: 0pt, below: 0pt)[
      #set text(font: zd-fonts.正文, size: zd-info.bio-size, fill: zd-ink-dark)
      #set par(
        justify: true,
        leading: zd-info.bio-leading,
        spacing: zd-info.bio-leading,
        first-line-indent: (amount: 2em, all: true),
      )
      #set list(indent: 1.5em, body-indent: 0.5em)
      #set enum(indent: 1.5em, body-indent: 0.5em)
      #show list: set par(first-line-indent: 0pt)
      #show enum: set par(first-line-indent: 0pt)
      #bio-body
    ]
  }

  // Body section 2: 报告摘要
  if zd-info.has-abstract {
    if tuck-badge and first-sec == "abstract" {
      v(5.5mm)
    } else {
      v(11.5mm)
      block(above: 0pt, below: 0pt)[#zd-section-badge(zd-info.abstract-label)]
      v(5.5mm)
    }
    block(width: 100%, above: 0pt, below: 0pt)[
      #set text(font: zd-fonts.正文, size: zd-info.abstract-size, fill: zd-ink-dark)
      #set par(
        justify: true,
        leading: zd-info.abstract-leading,
        spacing: zd-info.abstract-leading,
        first-line-indent: (amount: 2em, all: true),
      )
      #set list(indent: 1.5em, body-indent: 0.5em)
      #set enum(indent: 1.5em, body-indent: 0.5em)
      #show list: set par(first-line-indent: 0pt)
      #show enum: set par(first-line-indent: 0pt)
      #abstract-body
    ]
  }
}
