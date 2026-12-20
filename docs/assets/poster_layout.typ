// SZTU Lecture Poster Typst Layout (A3 portrait: 297mm x 420mm)
// All background glows, emblem lockup, calligraphy header, avatar placeholder, and QR codes are pure SVG.

#let poster-sans = if poster-reading {
  "MiSans"
} else if poster-has-yahei {
  ("Microsoft YaHei", "SimHei")
} else {
  ((name: "Arial", covers: "latin-in-cjk"), "SimHei")
}

#let poster-bold(size: auto, fill: white, body) = {
  set text(font: poster-sans, fill: fill)
  set text(size: size) if size != auto
  set text(weight: "bold")
  if (not poster-reading) and (not poster-has-yahei) {
    show regex("[\p{script=Han}！-･〇-〰—]+"): it => context text(
      weight: "regular",
      stroke: 0.025em + fill,
      it,
    )
    body
  } else {
    body
  }
}

#let poster-abs-overflow = state("poster-abs-overflow", false)

#let poster-page(bio-body: [], abstract-body: []) = {
  poster-abs-overflow.update(false)
  set page(
    paper: "a3",
    width: 297mm,
    height: 420mm,
    margin: 0pt,
    header: none,
    footer: none,
    background: image("assets/poster-bg.svg", width: 100%, height: 100%, fit: "stretch"),
  )
  set text(font: poster-sans, fill: rgb("#f0f5ff"), lang: "zh")
  set par(first-line-indent: 0pt, justify: false)

  // Top-left official white shield + wordmark SVG
  place(top + left, dx: 9.5mm, dy: 9.5mm)[
    #image("assets/sztu-logo-white.svg", width: 96mm)
  ]

  // Top-right series title: SVG calligraphy for "名师进中学", crisp text for custom names
  if poster-info.series == "名师进中学" {
    place(top + right, dx: -10mm, dy: 11mm)[
      #image("assets/poster-series-mingshi.svg", width: 92mm)
    ]
  } else if poster-info.series != "" {
    place(top + right, dx: -14mm, dy: 18mm)[
      #poster-bold(size: 38pt, fill: rgb("#2eeae8"))[#poster-info.series]
    ]
  }

  // Main content container
  let right-col-x = 22mm + 110mm + 17mm
  let qr-size = 35mm
  let qr-lbl-gap = 2.0mm
  let qr-lbl-text-h = 2.5mm
  let qr-label-h = qr-lbl-gap + qr-lbl-text-h
  let footer-bottom = 9mm
  let qr-bottom-from-bottom = footer-bottom + qr-label-h
  let qr-top-from-bottom = qr-bottom-from-bottom + qr-size
  let abs-visual-gap = 14.28mm
  let abs-bottom-y = if poster-info.show-footer {
    420mm - qr-top-from-bottom - abs-visual-gap
  } else {
    420mm - 18mm - abs-visual-gap
  }
  let abs-min-gap = 5mm
  let hard-abs-bottom-y = if poster-info.show-footer {
    420mm - qr-top-from-bottom - abs-min-gap
  } else {
    420mm - 18mm
  }

  pad(top: 59mm, left: 22mm, right: 20mm, bottom: qr-bottom-from-bottom)[
    // Lecture title block
    #if poster-info.title-label != "" [
      #poster-bold(size: 27pt, fill: rgb("#b8d4ff"))[#poster-info.title-label]
      #v(4.5mm)
    ]
    #par(leading: 0.45em)[
      #poster-bold(size: poster-info.title-size, fill: white)[#poster-info.title]
    ]

    #v(20mm)

    // Two-column layout matching 海报/2.jpg
    #grid(
      columns: (110mm, 1fr),
      column-gutter: 17mm,
      align: (top + left, top + left),
      [
        // Left column: schedule + venue
        #if poster-info.date != "" [
          #poster-bold(size: 26pt, fill: rgb("#e9f4ff"))[#poster-info.date]
          #v(3mm)
        ]
        #if poster-info.time != "" [
          #text(size: 17.5pt, fill: rgb("#dce8ff"))[#poster-info.time]
          #v(2.6mm)
        ]
        #if poster-info.venue != "" [
          #par(leading: 0.55em)[
            #text(size: 17pt, fill: rgb("#dce8ff"))[#poster-info.venue]
          ]
        ]

        // Circular speaker avatar (image / SVG placeholder / hidden)
        #if poster-info.avatar-mode == "image" [
          #v(13mm)
          #pad(left: 10mm)[
            #box(
              width: 56mm,
              height: 56mm,
              radius: 50%,
              clip: true,
              stroke: 1.5pt + rgb("#9cd6ff").transparentize(48%),
            )[
              #image(poster-info.avatar-path, width: 100%, height: 100%, fit: "cover")
            ]
          ]
        ] else if poster-info.avatar-mode == "placeholder" [
          #v(13mm)
          #pad(left: 10mm)[
            #box(
              width: 56mm,
              height: 56mm,
              radius: 50%,
              clip: true,
            )[
              #image("assets/poster-avatar-placeholder.svg", width: 100%, height: 100%, fit: "cover")
            ]
          ]
        ]

        #v(12mm)
        #line(length: 100%, stroke: 0.8pt + rgb("#8ca8eb").transparentize(30%))
        #v(5mm)

        // Speaker info block
        #text(size: 16pt, fill: rgb("#dce8ff"))[#poster-info.speaker-label]
        #v(3.5mm)
        #par(leading: 0.45em)[
          #poster-bold(size: 26pt, fill: white)[#poster-info.speaker]
        ]
        #if poster-info.speaker-title != "" [
          #v(3mm)
          #par(leading: 0.55em)[
            #text(size: 12.5pt, fill: rgb("#cddcf8"))[#poster-info.speaker-title]
          ]
        ]

        #v(5.5mm)
        #line(length: 100%, stroke: 0.8pt + rgb("#8ca8eb").transparentize(30%))
        #v(6mm)

        // Speaker biography
        #{
          set text(size: poster-info.bio-size, fill: rgb("#c2d4f8"))
          set par(justify: true, leading: poster-info.bio-leading, spacing: poster-info.bio-leading + 0.10em, first-line-indent: 0pt)
          bio-body
        }
      ],
      [
        // Right column: lecture abstract (supports all 4 auto/manual combinations for size & line-height)
        #block(above: 0pt, below: 0pt)[
          #poster-bold(size: 25pt, fill: white)[#poster-info.abstract-label]
        ]
        #v(abs-visual-gap)
        #block(above: 0pt, below: 0pt)[
        #layout(avail => context {
          let start-y = here().position().y
          let target-h = calc.max(50mm, abs-bottom-y - start-y)
          let hard-max-h = calc.max(target-h, hard-abs-bottom-y - start-y)
          let make-abs(sz, lead) = {
            set text(size: sz, fill: rgb("#eef4ff"))
            set par(justify: true, leading: lead, spacing: lead + 0.16em, first-line-indent: 0pt)
            abstract-body
          }
          let sz-auto = poster-info.abstract-size-auto
          let lead-auto = poster-info.abstract-leading-auto
          let min-sz = 12pt
          let max-sz = 24pt
          let base-lead = 1.12em

          if (not sz-auto) and (not lead-auto) {
            let content = make-abs(poster-info.abstract-size, poster-info.abstract-leading)
            if measure(width: avail.width, content).height > hard-max-h {
              poster-abs-overflow.update(true)
              content
            } else {
              content
            }
          } else if (not sz-auto) and lead-auto {
            // Manual font size + automatic line-height to keep equal top/bottom gaps
            let sz = poster-info.abstract-size
            let l-lo = 0.55em
            let l-hi = 1.80em
            if measure(width: avail.width, make-abs(sz, l-lo)).height > hard-max-h {
              poster-abs-overflow.update(true)
              make-abs(sz, l-lo)
            } else if measure(width: avail.width, make-abs(sz, l-hi)).height <= target-h {
              make-abs(sz, l-hi)
            } else {
              for _ in range(10) {
                let l-mid = (l-lo + l-hi) / 2
                if measure(width: avail.width, make-abs(sz, l-mid)).height <= target-h {
                  l-lo = l-mid
                } else {
                  l-hi = l-mid
                }
              }
              make-abs(sz, l-lo)
            }
          } else if sz-auto and (not lead-auto) {
            // Automatic font size + manual line-height
            let lead = poster-info.abstract-leading
            if measure(width: avail.width, make-abs(min-sz, lead)).height > hard-max-h {
              poster-abs-overflow.update(true)
              make-abs(min-sz, lead)
            } else if measure(width: avail.width, make-abs(max-sz, lead)).height <= target-h {
              make-abs(max-sz, lead)
            } else {
              let lo = min-sz
              let hi = max-sz
              for _ in range(12) {
                let mid = (lo + hi) / 2
                if measure(width: avail.width, make-abs(mid, lead)).height <= target-h {
                  lo = mid
                } else {
                  hi = mid
                }
              }
              make-abs(lo, lead)
            }
          } else {
            // Both auto: find best font size in [12pt, 24pt], then gently stretch line-height
            let h-min-tight = measure(width: avail.width, make-abs(min-sz, 0.96em)).height
            if h-min-tight > hard-max-h {
              poster-abs-overflow.update(true)
              make-abs(min-sz, 0.96em)
            } else {
              let h-max = measure(width: avail.width, make-abs(max-sz, base-lead)).height
              let best-sz = if h-max <= target-h {
                max-sz
              } else {
                let lo = min-sz
                let hi = max-sz
                for _ in range(12) {
                  let mid = (lo + hi) / 2
                  if measure(width: avail.width, make-abs(mid, base-lead)).height <= target-h {
                    lo = mid
                  } else {
                    hi = mid
                  }
                }
                lo
              }
              let best-lead = if best-sz >= 23.8pt {
                base-lead
              } else {
                let l-lo = base-lead
                let l-hi = 1.52em
                if measure(width: avail.width, make-abs(best-sz, l-hi)).height <= target-h {
                  l-hi
                } else {
                  for _ in range(8) {
                    let l-mid = (l-lo + l-hi) / 2
                    if measure(width: avail.width, make-abs(best-sz, l-mid)).height <= target-h {
                      l-lo = l-mid
                    } else {
                      l-hi = l-mid
                    }
                  }
                  l-lo
                }
              }
              make-abs(best-sz, best-lead)
            }
          }
        })
        ]
      ],
    )
  ]

  // Bottom footer: left-aligned with right-column abstract (x = 149mm), tight 2mm caption gap
  if poster-info.show-footer {
    let make-qr-item(img-path, lbl) = {
      let parts = (
        box(width: qr-size, height: qr-size, fill: white, inset: 1mm, radius: 1.2mm)[
          #image(img-path, width: 100%, height: 100%, fit: "contain")
        ],
      )
      if lbl != "" {
        parts.push(
          box(width: qr-size)[
            #align(center)[
              #text(size: 9.5pt, fill: rgb("#e6efff"))[#lbl]
            ]
          ]
        )
      }
      box(width: qr-size)[
        #stack(dir: ttb, spacing: qr-lbl-gap, ..parts)
      ]
    }

    let footer-items = ()
    if poster-info.qr1-path != "" {
      footer-items.push(make-qr-item(poster-info.qr1-path, poster-info.qr1-label))
    }
    if poster-info.qr2-path != "" {
      footer-items.push(make-qr-item(poster-info.qr2-path, poster-info.qr2-label))
    }

    let raw-addr = poster-info.contact-address
    let addr-parts = if raw-addr == "" {
      ()
    } else if raw-addr.contains("\n") {
      raw-addr.split("\n").map(s => s.trim()).filter(s => s != "")
    } else {
      let idx = raw-addr.position("兰田路")
      if idx != none and idx > 0 {
        (raw-addr.slice(0, idx).trim(), raw-addr.slice(idx).trim())
      } else {
        (raw-addr,)
      }
    }

    let contact-cells = ()
    if poster-info.contact-phone != "" {
      contact-cells.push([咨询热线：])
      contact-cells.push([#poster-info.contact-phone])
    }
    if poster-info.contact-email != "" {
      contact-cells.push([咨询邮箱：])
      contact-cells.push([#poster-info.contact-email])
    }
    if poster-info.contact-web != "" {
      contact-cells.push([学校网址：])
      contact-cells.push([#poster-info.contact-web])
    }
    if addr-parts.len() > 0 {
      contact-cells.push([学校地址：])
      contact-cells.push([#stack(dir: ttb, spacing: 0.68em, ..addr-parts.map(p => [#p]))])
    }

    if contact-cells.len() > 0 {
      footer-items.push(
        box(height: qr-size)[
          #align(bottom + left)[
            #set text(size: 9.2pt, fill: rgb("#e8f0ff"))
            #stack(
              dir: ttb,
              spacing: 0.68em,
              [联系我们：],
              grid(
                columns: (auto, auto),
                column-gutter: 0.55em,
                row-gutter: 0.68em,
                align: (top + left, top + left),
                ..contact-cells,
              ),
            )
          ]
        ]
      )
    }

    if footer-items.len() > 0 {
      place(bottom + left, dx: right-col-x, dy: -footer-bottom)[
        #stack(dir: ltr, spacing: 4.5mm, ..footer-items)
      ]
    }
  }

  context if poster-abs-overflow.get() {
    pagebreak()
  }
}
