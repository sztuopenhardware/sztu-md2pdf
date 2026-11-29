#import "@preview/modern-szu-thesis:0.4.0": documentclass, indent, 字号, fakebold

#let horizontalrule = line(length: 100%, stroke: 0.5pt)

#let szu-fonts = if szu-reading {
  (
    宋体: "Noto Serif SC",
    黑体: "Noto Serif SC",
    楷体: "Noto Serif SC",
    仿宋: "Noto Serif SC",
    等宽: ("DejaVu Sans Mono", "Noto Serif SC"),
  )
} else {
  (
    宋体: ((name: "Times New Roman", covers: "latin-in-cjk"), "SimSun"),
    黑体: ((name: "Arial", covers: "latin-in-cjk"), "SimHei"),
    楷体: ((name: "Times New Roman", covers: "latin-in-cjk"), "KaiTi"),
    仿宋: ((name: "Times New Roman", covers: "latin-in-cjk"), "FangSong"),
    等宽: ((name: "Courier New", covers: "latin-in-cjk"), "SimHei"),
  )
}

#let (
  twoside, doc, preface, mainmatter, appendix,
  cover, decl-page, abstract, abstract-en, bilingual-bibliography,
  outline-page, acknowledgement,
) = documentclass(
  doctype: "bachelor",
  twoside: szu-twoside,
  anonymous: szu-anonymous,
  fonts: szu-fonts,
  info: szu-info,
  bibliography: if szu-has-bib { bibliography.with("sources.bib") } else { none },
)

#let szu-mainmatter = mainmatter.with(
  heading-font: (
    szu-fonts.黑体,
    szu-fonts.黑体,
    szu-fonts.宋体,
    szu-fonts.宋体,
    szu-fonts.宋体,
    szu-fonts.宋体,
    szu-fonts.宋体,
  ),
)

#let szu-manual-references(body) = [
  #pagebreak()
  #hide(heading(level: 1, outlined: true, "参考文献", numbering: none))
  #v(-3em)
  #set par(first-line-indent: 0pt)
  #fakebold(font: szu-fonts.楷体, size: 字号.五号)[参考文献]
  #set par(spacing: 1em, leading: 1em)
  #set text(lang: "zh", font: szu-fonts.楷体, size: 字号.小五)
  #body
]

#show: doc
#set text(font: szu-fonts.宋体)
