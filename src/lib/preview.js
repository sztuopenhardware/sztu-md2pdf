import MarkdownIt from "markdown-it";
import { courseSyllabusSectionName, defenseSectionName, lecturePosterSectionName, zdSeminarPosterSectionName } from "./checks.js";
import {
  extractDocumentFigures,
  figureUriKey,
  isFullFigureDocType,
  normalizeFigureId,
} from "./figureLayout.js";
import {
  extractAdvisorReviewInfo,
  extractCourseSyllabusInfo,
  extractDefenseInfo,
  extractGradeInfo,
  extractGradeRegisterInfo,
  extractGuidanceInfo,
  extractHonorsApplicationInfo,
  extractLecturePosterInfo,
  extractMidtermInfo,
  extractPracticeReportInfo,
  extractProposalInfo,
  extractReviewInfo,
  extractTaskbookInfo,
  extractZdSeminarPosterInfo,
  inlineChildrenPlainText,
  isDefenseAnswerText,
  isDefenseQuestionText,
  parseFrontmatter,
  preprocessMarkdown,
  splitInlineAtAnswerBreak,
} from "./md2typst.js";

function escapeHtml(s) {
  return String(s).replace(/[&<>"']/g, (c) => ({
    "&": "&amp;",
    "<": "&lt;",
    ">": "&gt;",
    '"': "&quot;",
    "'": "&#39;",
  }[c]));
}

function renderGridTableHtml(tbl, caption) {
  const capHtml = caption ? `<caption>${escapeHtml(caption)}</caption>` : "";
  const thead = tbl.headerRows.length
    ? `<thead>${tbl.headerRows
        .map(
          (row) =>
            "<tr>" +
            row
              .map((c, idx) => {
                const align = tbl.aligns[idx] && tbl.aligns[idx] !== "auto" ? ` style="text-align:${tbl.aligns[idx]}"` : "";
                const rs = c.rowspan > 1 ? ` rowspan="${c.rowspan}"` : "";
                const cs = c.colspan > 1 ? ` colspan="${c.colspan}"` : "";
                return `<th${rs}${cs}${align}>${escapeHtml(c.text)}</th>`;
              })
              .join("") +
            "</tr>"
        )
        .join("")}</thead>`
    : "";
  const tbody = `<tbody>${tbl.bodyRows
    .map(
      (row) =>
        "<tr>" +
        row
          .map((c, idx) => {
            const align = tbl.aligns[idx] && tbl.aligns[idx] !== "auto" ? ` style="text-align:${tbl.aligns[idx]}"` : "";
            const rs = c.rowspan > 1 ? ` rowspan="${c.rowspan}"` : "";
            const cs = c.colspan > 1 ? ` colspan="${c.colspan}"` : "";
            return `<td${rs}${cs}${align}>${escapeHtml(c.text)}</td>`;
          })
          .join("") +
        "</tr>"
    )
    .join("")}</tbody>`;
  return `<table>${capHtml}${thead}${tbody}</table>`;
}

function renderKatex(tex, displayMode) {
  const k = globalThis.katex;
  if (k && typeof k.renderToString === "function") {
    try {
      return k.renderToString(String(tex || "").trim(), { displayMode, throwOnError: false });
    } catch {
      return `<code>${escapeHtml(tex)}</code>`;
    }
  }
  return `<code>${escapeHtml(tex)}</code>`;
}

function splitParagraphTriplet(TokenCtor, pOpen, inl, pClose) {
  const segs = splitInlineAtAnswerBreak(inl?.children);
  if (segs.length <= 1) return [pOpen, inl, pClose];
  const out = [];
  for (const seg of segs) {
    const po = Object.assign(new TokenCtor(pOpen.type, pOpen.tag, pOpen.nesting), pOpen, { hidden: false });
    const ni = Object.assign(new TokenCtor(inl.type, inl.tag, inl.nesting), inl, { children: seg });
    const pc = Object.assign(new TokenCtor(pClose.type, pClose.tag, pClose.nesting), pClose, { hidden: false });
    out.push(po, ni, pc);
  }
  return out;
}

function normalizeDefensePreviewTokens(md, tokens) {
  const TokenCtor = new md.core.State("", md, {}).Token;
  const qaBlocks = [];
  let area = "qa";

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open" && i + 2 < tokens.length) {
      if (t.tag === "h1") {
        const sec = defenseSectionName(tokens[i + 1]?.content || "");
        if (sec === "qa" || sec === "members") area = sec;
      }
      qaBlocks.push({ kind: "raw", tokens: [t, tokens[i + 1], tokens[i + 2]] });
      i += 2;
      continue;
    }
    if (area === "members") {
      qaBlocks.push({ kind: "raw", tokens: [t] });
      continue;
    }
    if (t.type === "ordered_list_open") {
      let olDepth = 1;
      let endIdx = i + 1;
      while (endIdx < tokens.length && olDepth > 0) {
        if (tokens[endIdx].type === "ordered_list_open") olDepth++;
        else if (tokens[endIdx].type === "ordered_list_close") olDepth--;
        if (olDepth === 0) break;
        endIdx++;
      }
      const startAttr = parseInt(t.attrGet("start") || "1", 10) || 1;
      let itemIdx = 0;
      let j = i + 1;
      while (j < endIdx) {
        if (tokens[j].type === "list_item_open") {
          let liDepth = 1;
          let liEnd = j + 1;
          while (liEnd < endIdx && liDepth > 0) {
            if (tokens[liEnd].type === "list_item_open") liDepth++;
            else if (tokens[liEnd].type === "list_item_close") liDepth--;
            if (liDepth === 0) break;
            liEnd++;
          }
          const liInner = [];
          let firstPlain = null;
          let innerListDepth = 0;
          for (let k = j + 1; k < liEnd; k++) {
            const ct = tokens[k];
            if (ct.type === "ordered_list_open" || ct.type === "bullet_list_open") innerListDepth++;
            else if (ct.type === "ordered_list_close" || ct.type === "bullet_list_close") innerListDepth = Math.max(0, innerListDepth - 1);
            if (innerListDepth === 0 && ct.type === "paragraph_open" && k + 2 < liEnd) {
              if (firstPlain === null) firstPlain = inlineChildrenPlainText(tokens[k + 1]?.children);
              liInner.push(...splitParagraphTriplet(TokenCtor, ct, tokens[k + 1], tokens[k + 2]));
              k += 2;
              continue;
            }
            liInner.push(ct);
          }
          const prev = qaBlocks[qaBlocks.length - 1];
          if (firstPlain !== null && isDefenseAnswerText(firstPlain) && prev && prev.kind === "qa_item") {
            prev.tokens.push(...liInner);
          } else {
            qaBlocks.push({
              kind: "qa_item",
              start: itemIdx === 0 ? startAttr : null,
              tokens: liInner,
            });
          }
          itemIdx++;
          j = liEnd + 1;
          continue;
        }
        j++;
      }
      i = endIdx;
      continue;
    }
    if (t.type === "paragraph_open" && i + 2 < tokens.length) {
      const pOpen = t;
      const inl = tokens[i + 1];
      const pClose = tokens[i + 2];
      i += 2;
      const plain = inlineChildrenPlainText(inl?.children);
      const splitToks = splitParagraphTriplet(TokenCtor, pOpen, inl, pClose);
      const prev = qaBlocks[qaBlocks.length - 1];
      if (isDefenseQuestionText(plain)) {
        qaBlocks.push({ kind: "qa_item", start: null, tokens: splitToks });
      } else if (isDefenseAnswerText(plain) && prev && prev.kind === "qa_item") {
        prev.tokens.push(...splitToks);
      } else {
        qaBlocks.push({ kind: "raw", tokens: splitToks });
      }
      continue;
    }
    if (t.nesting === 1) {
      let depth = 1;
      let endIdx = i + 1;
      while (endIdx < tokens.length && depth > 0) {
        depth += tokens[endIdx].nesting || 0;
        if (depth === 0) break;
        endIdx++;
      }
      qaBlocks.push({ kind: "raw", tokens: tokens.slice(i, endIdx + 1) });
      i = endIdx;
      continue;
    }
    qaBlocks.push({ kind: "raw", tokens: [t] });
  }

  const outTokens = [];
  let enumRun = [];
  let expectedNum = 1;
  const flushEnumRun = () => {
    if (!enumRun.length) return;
    const olOpen = new TokenCtor("ordered_list_open", "ol", 1);
    const firstStart = enumRun[0].start;
    if (firstStart !== null && firstStart > 1) {
      olOpen.attrSet("start", String(firstStart));
    }
    outTokens.push(olOpen);
    for (const item of enumRun) {
      outTokens.push(new TokenCtor("list_item_open", "li", 1));
      outTokens.push(...item.tokens);
      outTokens.push(new TokenCtor("list_item_close", "li", -1));
    }
    outTokens.push(new TokenCtor("ordered_list_close", "ol", -1));
    enumRun = [];
    expectedNum = 1;
  };
  for (const blk of qaBlocks) {
    if (blk.kind === "qa_item") {
      if (enumRun.length && blk.start !== null && blk.start !== expectedNum) {
        flushEnumRun();
      }
      if (!enumRun.length && blk.start !== null) {
        expectedNum = blk.start;
      }
      enumRun.push(blk);
      expectedNum += 1;
    } else {
      flushEnumRun();
      outTokens.push(...blk.tokens);
    }
  }
  flushEnumRun();
  return outTokens;
}

function lookupAttachmentDataUrl(attachmentsMap, rawName) {
  if (!rawName || !attachmentsMap) return null;
  const key = figureUriKey(rawName);
  if (attachmentsMap instanceof Map) {
    const hit = attachmentsMap.get(key);
    if (hit?.dataUrl) return hit.dataUrl;
    for (const [, f] of attachmentsMap.entries()) {
      if (figureUriKey(f?.name || "") === key && f?.dataUrl) return f.dataUrl;
    }
  }
  return null;
}

export function estimatePosterAbstractMetrics(info, absTextOrHtml) {
  const manualMatch = String(info["abstract-size"] || "").match(/^(\d+(?:\.\d+)?)\s*(pt|mm)?$/i);
  let manualPt = 17;
  if (manualMatch) {
    const n = parseFloat(manualMatch[1]);
    if (Number.isFinite(n) && n > 0) {
      manualPt = manualMatch[2]?.toLowerCase() === "mm" ? n * 2.83465 : n;
    }
  }
  const szAuto = Boolean(info["abstract-size-auto"]);
  const lhAuto = Boolean(info["abstract-line-height-auto"]);
  const manualLh = Number.isFinite(info["abstract-line-height"]) ? info["abstract-line-height"] : 2.12;

  if (!szAuto && !lhAuto) {
    return { sizePt: manualPt, lineHeight: manualLh };
  }

  const paras = String(absTextOrHtml || "")
    .replace(/<\/p>/gi, "\n\n")
    .replace(/<[^>]+>/g, "")
    .split(/\n{2,}/)
    .map((s) => s.replace(/\s+/g, " ").trim())
    .filter(Boolean);
  if (!paras.length) {
    return { sizePt: szAuto ? 17 : manualPt, lineHeight: lhAuto ? 2.12 : manualLh };
  }

  // Right column geometry on A3: width=128mm (362.83pt)
  const colW = 362.83;
  const titleText = String(info.title || "").trim();
  const titlePtMatch = String(info["title-size"] || "38pt").match(/^(\d+(?:\.\d+)?)\s*(pt|mm)?$/i);
  const titlePt = titlePtMatch
    ? (titlePtMatch[2]?.toLowerCase() === "mm" ? parseFloat(titlePtMatch[1]) * 2.83465 : parseFloat(titlePtMatch[1]))
    : 38;
  let titleUnits = 0;
  for (const ch of titleText) titleUnits += ch.charCodeAt(0) > 127 ? 1.0 : 0.56;
  const titleLines = Math.max(1, Math.ceil(titleUnits / Math.max(1, 722.8 / titlePt)));
  const extraTitleH = (titleLines - 1) * titlePt * 1.19;
  // start-y = 138.22mm (1-line title, aligned w/ left time top), abs-bottom-y = 357.22mm w/ footer or 387.72mm w/o
  const targetH = Math.max(142, (info["show-footer"] ? 620.8 : 707.2) - extraTitleH);
  const calcH = (sz, lh) => {
    const cpl = (colW / sz) * 0.985;
    let lines = 0;
    for (const p of paras) {
      let units = 0;
      for (const ch of p) units += ch.charCodeAt(0) > 127 ? 1.0 : 0.54;
      lines += Math.max(1, Math.ceil(units / Math.max(1, cpl)));
    }
    const lead = Math.max(0.15, lh - 1);
    const step = lead + 0.74;
    const textH = lines > 0 ? (0.74 + (lines - 1) * step) * sz : 0;
    const paraGaps = Math.max(0, paras.length - 1) * 0.16 * sz;
    return textH + paraGaps;
  };

  if (!szAuto && lhAuto) {
    // Locked font size + automatic line-height in [1.55, 2.80]
    let bestLh = 1.55;
    for (let lh = 1.55; lh <= 2.801; lh += 0.05) {
      if (calcH(manualPt, lh) <= targetH) bestLh = lh;
      else break;
    }
    return { sizePt: manualPt, lineHeight: Math.round(bestLh * 100) / 100 };
  }

  if (szAuto && !lhAuto) {
    // Auto font size in [12, 24] + locked line-height
    let bestSz = 12;
    for (let sz = 24; sz >= 12; sz -= 0.25) {
      if (calcH(sz, manualLh) <= targetH) {
        bestSz = sz;
        break;
      }
    }
    return { sizePt: Math.floor(bestSz * 2) / 2, lineHeight: manualLh };
  }

  // Both auto
  const baseLh = 2.12;
  let bestSz = 12;
  for (let sz = 24; sz >= 12; sz -= 0.25) {
    if (calcH(sz, baseLh) <= targetH) {
      bestSz = sz;
      break;
    }
  }
  bestSz = Math.floor(bestSz * 2) / 2;
  let bestLh = baseLh;
  if (bestSz < 23.8) {
    for (let lh = baseLh; lh <= 2.52; lh += 0.04) {
      if (calcH(bestSz, lh) <= targetH) bestLh = lh;
      else break;
    }
  }
  return { sizePt: bestSz, lineHeight: Math.round(bestLh * 100) / 100 };
}

function renderLecturePosterPreview(meta, body, attachmentsMap, extraAssets) {
  const { info } = extractLecturePosterInfo(meta);
  const assets = extraAssets || {};
  const md = new MarkdownIt("commonmark", { html: false }).enable("table").enable("strikethrough");
  const tokens = md.parse(body, {});

  const bioTokens = [];
  const absTokens = [];
  let area = "abstract";
  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.type === "heading_open" && t.tag === "h1") {
      const htext = (tokens[i + 1]?.content || "").trim();
      const mapped = lecturePosterSectionName(htext);
      if (mapped === "bio" || mapped === "abstract") area = mapped;
      i += 2;
      continue;
    }
    if (area === "bio") bioTokens.push(t);
    else absTokens.push(t);
  }

  const bioHtml = md.renderer.render(bioTokens, md.options, {});
  const absHtml = md.renderer.render(absTokens, md.options, {});

  const resolveImg = (rawName, defaultSvgKey) => {
    const cleaned = String(rawName || "").trim();
    if (!cleaned) return defaultSvgKey ? { mode: "default", src: assets[defaultSvgKey] || "" } : { mode: "none", src: "" };
    if (["none", "false", "null", "无"].includes(cleaned.toLowerCase())) return { mode: "none", src: "" };
    const uploaded = lookupAttachmentDataUrl(attachmentsMap, cleaned);
    if (uploaded) return { mode: "image", src: uploaded };
    if (defaultSvgKey) return { mode: "default", src: assets[defaultSvgKey] || "" };
    return { mode: "placeholder", src: assets["poster-avatar-placeholder.svg"] || "" };
  };

  const avatarRes = resolveImg(info.avatar, "");
  const qr1Res = resolveImg(info["qr1-image"], "poster-qr-official.svg");
  const qr2Res = resolveImg(info["qr2-image"], "poster-qr-admissions.svg");

  const ptToCqw = (sz, fbPt) => {
    const m = String(sz || "").match(/^(\d+(?:\.\d+)?)\s*(pt|mm)?$/i);
    let pt = fbPt;
    if (m) {
      const n = parseFloat(m[1]);
      if (Number.isFinite(n) && n > 0) pt = m[2]?.toLowerCase() === "mm" ? n * 2.83465 : n;
    }
    // A3 width = 297mm = 841.89pt => 1pt = 0.11878 cqw
    return (pt * 0.11878).toFixed(3);
  };

  const bgImg = assets["poster-bg.svg"]
    ? `<img class="pst-bg" src="${assets["poster-bg.svg"]}" alt="">`
    : "";
  const logoHtml = assets["sztu-logo-white.svg"]
    ? `<img class="pst-logo" src="${assets["sztu-logo-white.svg"]}" alt="深圳技术大学">`
    : "";
  const seriesHtml =
    info.series === "名师进中学" && assets["poster-series-mingshi.svg"]
      ? `<img class="pst-series-svg" src="${assets["poster-series-mingshi.svg"]}" alt="名师进中学">`
      : info.series
        ? `<div class="pst-series-txt">${escapeHtml(info.series)}</div>`
        : "";

  const avatarHtml =
    avatarRes.mode !== "none" && avatarRes.src
      ? `<div class="pst-avatar-wrap"><div class="pst-avatar-circle"><img src="${avatarRes.src}" alt="主讲人头像"></div>${
          avatarRes.mode === "placeholder"
            ? `<div class="pst-avatar-hint">待上传：${escapeHtml(info.avatar)}</div>`
            : ""
        }</div>`
      : "";

  const contactCells = [];
  if (info["contact-phone"]) {
    contactCells.push(`<div>咨询热线：</div><div>${escapeHtml(info["contact-phone"])}</div>`);
  }
  if (info["contact-email"]) {
    contactCells.push(`<div>咨询邮箱：</div><div>${escapeHtml(info["contact-email"])}</div>`);
  }
  if (info["contact-web"]) {
    contactCells.push(`<div>学校网址：</div><div>${escapeHtml(info["contact-web"])}</div>`);
  }
  if (info["contact-address"]) {
    const rawAddr = String(info["contact-address"]).trim();
    let addrParts;
    if (rawAddr.includes("\n")) {
      addrParts = rawAddr.split(/\r?\n/).map((s) => s.trim()).filter(Boolean);
    } else {
      const idx = rawAddr.indexOf("兰田路");
      addrParts = idx > 0 ? [rawAddr.slice(0, idx).trim(), rawAddr.slice(idx).trim()] : [rawAddr];
    }
    contactCells.push(
      `<div>学校地址：</div><div>${addrParts.map(escapeHtml).join("<br>")}</div>`
    );
  }

  const footerItems = [];
  if (info["show-footer"]) {
    if (qr1Res.src) {
      footerItems.push(
        `<div class="pst-qr-col"><div class="pst-qr-box"><img src="${qr1Res.src}" alt=""></div>${
          info["qr1-label"] ? `<div class="pst-qr-lbl">${escapeHtml(info["qr1-label"])}</div>` : ""
        }</div>`
      );
    }
    if (qr2Res.src) {
      footerItems.push(
        `<div class="pst-qr-col"><div class="pst-qr-box"><img src="${qr2Res.src}" alt=""></div>${
          info["qr2-label"] ? `<div class="pst-qr-lbl">${escapeHtml(info["qr2-label"])}</div>` : ""
        }</div>`
      );
    }
    if (contactCells.length) {
      footerItems.push(
        `<div class="pst-contact"><div>联系我们：</div><div class="pst-contact-grid">${contactCells.join("")}</div></div>`
      );
    }
  }

  const absTypo = estimatePosterAbstractMetrics(info, absHtml);
  const typstCssLh = (lh) => Math.max(0.15, lh - 1) + 0.74;
  const bioCssLh = typstCssLh(info["bio-line-height"]);
  const absCssLh = typstCssLh(absTypo.lineHeight);
  const bioTopPull = ((bioCssLh - 0.74) / 2).toFixed(3);
  const absTopPull = ((absCssLh - 0.74) / 2).toFixed(3);

  const posterCss = `
    .pst-stage{width:100%;display:flex;justify-content:center;padding:8px 0 18px}
    .pst-sheet{position:relative;width:min(100%,660px);aspect-ratio:297/420;border-radius:10px;overflow:hidden;box-shadow:0 16px 42px rgba(3,8,48,.34);background:#15128a;container-type:inline-size;font-family:"MiSans","Microsoft YaHei","PingFang SC","Noto Sans SC",system-ui,sans-serif;color:#f0f5ff}
    .pst-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none;user-select:none}
    .pst-logo{position:absolute;top:3.199cqw;left:3.199cqw;width:32.323cqw;height:auto;z-index:2}
    .pst-series-svg{position:absolute;top:3.704cqw;right:3.367cqw;width:30.976cqw;height:auto;z-index:2}
    .pst-series-txt{position:absolute;top:6.061cqw;right:4.714cqw;font-size:4.514cqw;font-weight:800;color:#2eeae8;letter-spacing:.04em;z-index:2}
    .pst-inner{position:relative;z-index:2;padding:19.865cqw 6.734cqw 5.051cqw 7.407cqw;box-sizing:border-box;height:100%;display:flex;flex-direction:column}
    .pst-title-label{font-size:3.207cqw;font-weight:700;color:#b8d4ff;line-height:1.0;margin-bottom:4.618cqw}
    .pst-title{font-size:${ptToCqw(info["title-size"], 38)}cqw;font-weight:800;color:#fff;line-height:1.19;margin-bottom:6.39cqw;word-break:break-word}
    .pst-cols{display:grid;grid-template-columns:37.037cqw 1fr;column-gap:5.724cqw;align-items:start}
    .pst-date{font-size:3.088cqw;font-weight:700;color:#e9f4ff;line-height:1.0;margin-bottom:2.65cqw}
    .pst-meta-ln{font-size:2.079cqw;color:#dce8ff;line-height:1.29;margin-bottom:1.85cqw}
    .pst-meta-ln:last-of-type{margin-bottom:0}
    .pst-avatar-wrap{margin:5.85cqw 0 0 3.367cqw}
    .pst-avatar-circle{width:18.855cqw;height:18.855cqw;border-radius:50%;overflow:hidden;border:1.5px solid rgba(156,214,255,.5);background:#162080}
    .pst-avatar-circle img{width:100%;height:100%;object-fit:cover;display:block}
    .pst-avatar-hint{margin-top:.6cqw;font-size:1.35cqw;color:#ffd08a}
    .pst-hr{height:1px;background:rgba(140,168,235,.68);margin:4.95cqw 0 2.55cqw;border:0}
    .pst-hr.tight{margin:2.85cqw 0 3.05cqw}
    .pst-spk-lbl{font-size:1.900cqw;color:#dce8ff;line-height:1.0;margin-bottom:2.50cqw}
    .pst-spk-name{font-size:3.088cqw;font-weight:800;color:#fff;line-height:1.19;margin-bottom:2.10cqw}
    .pst-spk-title{font-size:1.485cqw;color:#cddcf8;line-height:1.29}
    .pst-bio{font-size:${ptToCqw(info["bio-size"], 13.5)}cqw;color:#c2d4f8;line-height:${bioCssLh.toFixed(3)};margin-top:-${bioTopPull}em;text-align:justify}
    .pst-bio p{margin:0 0 0.10em}
    .pst-abs-head{font-size:2.970cqw;font-weight:800;color:#fff;line-height:1.0;margin-bottom:4.115cqw}
    .pst-abs{font-size:${(absTypo.sizePt * 0.11878).toFixed(3)}cqw;color:#eef4ff;line-height:${absCssLh.toFixed(3)};margin-top:-${absTopPull}em;text-align:justify}
    .pst-abs p{margin:0 0 0.16em}
    .pst-bio p:last-child,.pst-abs p:last-child{margin-bottom:0}
    .pst-footer{position:absolute;left:50.168cqw;right:auto;bottom:3.030cqw;z-index:3;display:flex;align-items:flex-start;gap:1.515cqw}
    .pst-qr-col{width:11.785cqw;display:flex;flex-direction:column;align-items:center}
    .pst-qr-box{width:11.785cqw;height:11.785cqw;background:#fff;padding:.337cqw;border-radius:.404cqw;box-sizing:border-box}
    .pst-qr-box img{width:100%;height:100%;object-fit:contain;display:block}
    .pst-qr-lbl{margin-top:.673cqw;font-size:1.128cqw;color:#e6efff;text-align:center;white-space:nowrap;line-height:1.0}
    .pst-contact{height:11.785cqw;display:flex;flex-direction:column;justify-content:flex-end;font-size:1.093cqw;line-height:1.42;color:#e8f0ff;white-space:nowrap}
    .pst-contact-grid{display:grid;grid-template-columns:auto auto;column-gap:0.55em;align-items:start}
  `;

  const html =
    `<style>${posterCss}</style>` +
    `<div class="pst-stage"><div class="pst-sheet">` +
    bgImg +
    logoHtml +
    seriesHtml +
    `<div class="pst-inner">` +
    (info["title-label"] ? `<div class="pst-title-label">${escapeHtml(info["title-label"])}</div>` : "") +
    `<div class="pst-title">${escapeHtml(info.title || "（请填写讲座主题）")}</div>` +
    `<div class="pst-cols">` +
    `<div class="pst-left">` +
    (info.date ? `<div class="pst-date">${escapeHtml(info.date)}</div>` : "") +
    (info.time ? `<div class="pst-meta-ln">${escapeHtml(info.time)}</div>` : "") +
    (info.venue ? `<div class="pst-meta-ln">${escapeHtml(info.venue)}</div>` : "") +
    avatarHtml +
    `<hr class="pst-hr">` +
    `<div class="pst-spk-lbl">${escapeHtml(info["speaker-label"])}</div>` +
    `<div class="pst-spk-name">${escapeHtml(info.speaker || "（请填写主讲人）")}</div>` +
    (info["speaker-title"] ? `<div class="pst-spk-title">${escapeHtml(info["speaker-title"])}</div>` : "") +
    `<hr class="pst-hr tight">` +
    `<div class="pst-bio">${bioHtml}</div>` +
    `</div>` +
    `<div class="pst-right">` +
    `<div class="pst-abs-head">${escapeHtml(info["abstract-label"])}</div>` +
    `<div class="pst-abs">${absHtml}</div>` +
    `</div>` +
    `</div></div>` +
    (footerItems.length ? `<div class="pst-footer">${footerItems.join("")}</div>` : "") +
    `</div></div>`;

  return {
    html,
    title: info.title,
    images: [],
    taskbookMeta: null,
    proposalMeta: null,
    formMeta: null,
    isPosterCanvas: true,
  };
}

function renderZdSeminarPosterPreview(meta, body, attachmentsMap, extraAssets) {
  const { info } = extractZdSeminarPosterInfo(meta);
  const bgUri = extraAssets?.["poster-zd-bg.svg"] || "";
  const sztuLogoUri = extraAssets?.["sztu-logo-white.svg"] || "";
  const sgLogoUri = extraAssets?.["poster-sg-logo-white.svg"] || "";
  const avatarPhUri = extraAssets?.["poster-avatar-placeholder.svg"] || "";

  const md = new MarkdownIt("commonmark", { html: false }).enable("strikethrough");
  const lines = String(body || "").split(/\r?\n/);
  const secLines = { bio: [], abstract: [] };
  let area = "bio";
  for (const ln of lines) {
    const h = ln.match(/^#\s+(.+)$/);
    if (h) {
      const mapped = zdSeminarPosterSectionName(h[1].trim());
      if (mapped === "bio" || mapped === "abstract") area = mapped;
      continue;
    }
    secLines[area].push(ln);
  }
  const bioHtml = md.render(secLines.bio.join("\n").trim());
  const absHtml = md.render(secLines.abstract.join("\n").trim());

  const findAttUrl = (name) => {
    const k = figureUriKey(name);
    if (!k || !attachmentsMap) return "";
    const direct = attachmentsMap.get(k);
    if (direct?.dataUrl) return direct.dataUrl;
    for (const [, v] of attachmentsMap.entries()) {
      if (String(v?.name || "").toLowerCase() === k && v?.dataUrl) return v.dataUrl;
    }
    return "";
  };
  const avatarCleaned = String(info.avatar || "").trim();
  const hideAvatar = !avatarCleaned || ["none", "false", "null", "无"].includes(avatarCleaned.toLowerCase());
  const avatarDataUrl = hideAvatar ? "" : findAttUrl(avatarCleaned);
  const avatarHtml = hideAvatar
    ? ""
    : `<div class="zd-avatar-ring"><div class="zd-avatar-inner"><img src="${avatarDataUrl || avatarPhUri}" alt="报告人头像"></div></div>`;

  const bgImg = bgUri ? `<img class="zd-bg" src="${bgUri}" alt="">` : "";
  const css = `
    .zd-stage{padding:16px 12px 24px;display:flex;justify-content:center}
    .zd-sheet{position:relative;width:100%;max-width:740px;aspect-ratio:297/420;container-type:inline-size;background:#fff;overflow:hidden;border-radius:6px;box-shadow:0 16px 42px rgba(0,20,60,.18);font-family:"Microsoft YaHei","PingFang SC",sans-serif;color:#333}
    .zd-bg{position:absolute;inset:0;width:100%;height:100%;object-fit:fill;pointer-events:none}
    .zd-logos{position:absolute;left:5.7%;top:2.26%;height:3.76%;display:flex;align-items:center;gap:3.03cqw;z-index:2}
    .zd-logos img{height:100%;width:auto;display:block}
    .zd-org{position:absolute;right:8.08%;top:9.05%;text-align:right;z-index:2}
    .zd-org-l1{font-size:1.83cqw;font-weight:700;color:#4a4f55;margin-bottom:.4cqw}
    .zd-org-zh{font-size:2.85cqw;font-weight:800;color:#0c5ca8;line-height:1.18}
    .zd-org-en{font-size:1.83cqw;font-weight:700;color:#8d949c;margin-top:.3cqw}
    .zd-inner{position:relative;z-index:2;padding:25.6cqw 8.08cqw 15.5cqw}
    .zd-hero{display:grid;grid-template-columns:${hideAvatar ? "1fr" : "1fr 25.6cqw"};gap:3.03cqw;align-items:start;margin-bottom:1.8cqw}
    .zd-hero-left{display:flex;flex-direction:column;justify-content:space-between;min-height:${hideAvatar ? "0" : "25.8cqw"};gap:2.0cqw}
    .zd-title{font-size:3.56cqw;font-weight:800;color:#0c5ca8;line-height:1.3;margin-bottom:2.5cqw;white-space:pre-line}
    .zd-meta{display:grid;grid-template-columns:auto 1fr;gap:1.78cqw .3cqw;font-size:1.82cqw;font-weight:700;color:#4a4f55;line-height:1.35}
    .zd-meta-lbl{display:inline-flex;align-items:baseline}
    .zd-meta-lbl-k{display:inline-flex;justify-content:space-between;width:3em}
    .zd-avatar-ring{width:25.6cqw;height:25.6cqw;border-radius:50%;border:.28cqw solid #1565b0;background:#fff;padding:.45cqw;box-sizing:border-box}
    .zd-avatar-inner{width:100%;height:100%;border-radius:50%;border:.18cqw solid #5ebcc4;overflow:hidden;box-sizing:border-box;background:#ebf3fa}
    .zd-avatar-inner img{width:100%;height:100%;object-fit:cover;display:block}
    .zd-badge{display:inline-flex;align-items:center;align-self:flex-start;border:.14cqw solid #1565b0;border-radius:.5cqw;padding:.6cqw 1.6cqw;background:#fff;color:#0c5ca8;font-size:2.02cqw;font-weight:800;margin:2.4cqw 0 1.6cqw}
    .zd-badge.tucked{margin:0}
    .zd-body p{margin:0 0 .5em;text-indent:2em;text-align:justify;line-height:1.7;font-size:1.62cqw}
  `;
  const firstSec = bioHtml ? "bio" : absHtml ? "abstract" : "";
  const tuckBadge = !hideAvatar && Boolean(firstSec);
  const tuckedBadgeHtml = tuckBadge
    ? `<div class="zd-badge tucked">${escapeHtml(firstSec === "bio" ? (info["bio-label"] || "报告人简介") : (info["abstract-label"] || "报告摘要"))} →</div>`
    : "";
  const html =
    `<style>${css}</style>` +
    `<div class="zd-stage"><div class="zd-sheet">${bgImg}` +
    `<div class="zd-logos">${sztuLogoUri ? `<img src="${sztuLogoUri}" alt="">` : ""}${sgLogoUri ? `<img src="${sgLogoUri}" alt="">` : ""}</div>` +
    `<div class="zd-org">` +
    (info["org-line1"] ? `<div class="zd-org-l1">${escapeHtml(info["org-line1"])}</div>` : "") +
    (info.department ? `<div class="zd-org-zh">${escapeHtml(info.department)}</div>` : "") +
    (info["series-zh"] ? `<div class="zd-org-zh">${escapeHtml(info["series-zh"])}</div>` : "") +
    (info["series-en"] ? `<div class="zd-org-en">${escapeHtml(info["series-en"])}</div>` : "") +
    `</div>` +
    `<div class="zd-inner"><div class="zd-hero"><div class="zd-hero-left"><div>` +
    `<div class="zd-title">${escapeHtml(info.title || "（请填写报告题目）")}</div>` +
    `<div class="zd-meta">` +
    (info.speaker ? `<div class="zd-meta-lbl"><span class="zd-meta-lbl-k"><span>报</span><span>告</span><span>人</span></span><span>：</span></div><div>${escapeHtml(info.speaker)}</div>` : "") +
    (info.time ? `<div class="zd-meta-lbl"><span class="zd-meta-lbl-k"><span>时</span><span>间</span></span><span>：</span></div><div>${escapeHtml(info.time)}</div>` : "") +
    (info.venue ? `<div class="zd-meta-lbl"><span class="zd-meta-lbl-k"><span>地</span><span>点</span></span><span>：</span></div><div>${escapeHtml(info.venue)}</div>` : "") +
    `</div></div>${tuckedBadgeHtml}</div>${avatarHtml}</div>` +
    (bioHtml ? `${tuckBadge && firstSec === "bio" ? "" : `<div class="zd-badge">${escapeHtml(info["bio-label"] || "报告人简介")} →</div>`}<div class="zd-body">${bioHtml}</div>` : "") +
    (absHtml ? `${tuckBadge && firstSec === "abstract" ? "" : `<div class="zd-badge">${escapeHtml(info["abstract-label"] || "报告摘要")} →</div>`}<div class="zd-body">${absHtml}</div>` : "") +
    `</div></div></div>`;

  return {
    html,
    title: info.title,
    images: [],
    taskbookMeta: null,
    proposalMeta: null,
    formMeta: null,
    isPosterCanvas: true,
  };
}

export function renderPreview(source, docType = "thesis", attachmentsMap = null, extraAssets = null) {
  let meta = {};
  let body = source;
  try {
    const parsed = parseFrontmatter(source);
    meta = parsed.meta;
    body = parsed.body;
  } catch {
    // Allow live preview even while user is still typing YAML closing ---
    body = source;
  }
  if (docType === "lecture_poster") {
    return renderLecturePosterPreview(meta, body, attachmentsMap, extraAssets);
  }
  if (docType === "zd_seminar_poster") {
    return renderZdSeminarPosterPreview(meta, body, attachmentsMap, extraAssets);
  }
  const fullFigureMode = isFullFigureDocType(docType);
  let figSummary = null;
  if (fullFigureMode) {
    try {
      figSummary = extractDocumentFigures(source, docType, attachmentsMap);
    } catch {
      figSummary = null;
    }
  }
  const title = Array.isArray(meta.title) ? meta.title.join(" ") : String(meta.title || "").trim();
  const taskbookMeta = docType === "taskbook" ? extractTaskbookInfo(meta).info : null;
  const proposalMeta = docType === "proposal" ? extractProposalInfo(meta).info : null;
  const formMetaExtractors = {
    guidance: extractGuidanceInfo,
    midterm: extractMidtermInfo,
    advisor_review: extractAdvisorReviewInfo,
    review: extractReviewInfo,
    defense: extractDefenseInfo,
    grade: extractGradeInfo,
    practice_report: extractPracticeReportInfo,
    honors_application: extractHonorsApplicationInfo,
    grade_register: extractGradeRegisterInfo,
    course_syllabus: extractCourseSyllabusInfo,
  };
  const formMeta = formMetaExtractors[docType] ? formMetaExtractors[docType](meta).info : null;

  const { text: preText, placeholders } = preprocessMarkdown(body, { protectPlaceholders: true });

  // Protect inline math $...$ and Pandoc superscripts ^...^ outside code spans
  const inlineMaths = new Map();
  const sups = new Map();
  let mathSeq = 0;
  let supSeq = 0;
  const mdLines = preText.split(/\r?\n/);
  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;
  for (let i = 0; i < mdLines.length; i++) {
    const ln = mdLines[i];
    const fm = ln.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fm) {
      const ch = fm[1][0];
      if (!inFence) { inFence = true; fenceChar = ch; fenceLen = fm[1].length; }
      else if (ch === fenceChar && fm[1].length >= fenceLen && /^\s*$/.test(ln.slice(fm[0].length))) inFence = false;
      continue;
    }
    if (inFence || /^(?:\t| {4})/.test(ln)) continue;
    let out = "";
    let j = 0;
    while (j < ln.length) {
      if (ln[j] === "`") {
        let end = j + 1;
        while (end < ln.length && ln[end] === "`") end++;
        const ticks = ln.slice(j, end);
        const close = ln.indexOf(ticks, end);
        if (close >= 0) {
          out += ln.slice(j, close + ticks.length);
          j = close + ticks.length;
          continue;
        }
      }
      if (ln[j] === "$" && ln[j + 1] !== "$" && !/^\s/.test(ln[j + 1] || "")) {
        let k = j + 1;
        let closed = -1;
        while (k < ln.length) {
          if (ln[k] === "\\" && k + 1 < ln.length) { k += 2; continue; }
          if (ln[k] === "$" && !/\s/.test(ln[k - 1] || "")) { closed = k; break; }
          k++;
        }
        if (closed > j + 1) {
          const tok = `SZUDISPLAYMATHINLINE${mathSeq++}TOK`;
          inlineMaths.set(tok, ln.slice(j + 1, closed));
          out += tok;
          j = closed + 1;
          continue;
        }
      }
      if (ln[j] === "^") {
        let k = j + 1;
        let closed = -1;
        while (k < ln.length) {
          if (ln[k] === "\\" && k + 1 < ln.length) { k += 2; continue; }
          if (ln[k] === "^") { closed = k; break; }
          k++;
        }
        if (closed > j + 1) {
          const tok = `SZUSUPERSCRIPTINLINE${supSeq++}TOK`;
          const inner = ln.slice(j + 1, closed).replace(/\\([\\`*_{}[\]()#+\-.!~])/g, "$1");
          sups.set(tok, inner);
          out += tok;
          j = closed + 1;
          continue;
        }
      }
      out += ln[j];
      j++;
    }
    mdLines[i] = out;
  }

  const md = new MarkdownIt("commonmark", { html: false }).enable("table").enable("strikethrough");
  const images = [];
  const previewOcc = new Map();
  const slotImgIdx = new Map();
  const FLOAT_LABELS = { auto: "智能浮动", none: "原地固定", top: "页顶", bottom: "页底" };
  let suppressLinkDepth = 0;
  let linkStack = [];

  md.renderer.rules.text = (tokens, idx) => {
    if (suppressLinkDepth > 0) return "";
    let txt = escapeHtml(tokens[idx].content);
    if (fullFigureMode && figSummary) {
      txt = txt.replace(/(^|[^A-Za-z0-9_.\[@\\])@(fig-[A-Za-z0-9_-]+)/gi, (m, pfx, rawId) => {
        const id = normalizeFigureId(rawId);
        const target = figSummary.refTargets?.get(id);
        return target
          ? `${pfx}<span class="fig-ref" data-ref-id="${escapeHtml(id)}" title="点击定位 ${escapeHtml(target.displayLabel)}">${escapeHtml(target.displayLabel)}</span>`
          : `${pfx}<span class="fig-ref fig-ref-broken" title="未找到图引用目标 ${escapeHtml(id)}">图 ?? (${escapeHtml(id)})</span>`;
      });
    }
    return txt;
  };

  // Override link & image rules for safe preview parity
  md.renderer.rules.link_open = (tokens, idx) => {
    const t = tokens[idx];
    const href = t.attrGet("href") || "";
    if (fullFigureMode && figSummary && /^#(fig-[A-Za-z0-9_-]+)$/i.test(href)) {
      let closeIdx = idx + 1;
      let linkText = "";
      while (closeIdx < tokens.length && tokens[closeIdx].type !== "link_close") {
        linkText += tokens[closeIdx].content || "";
        closeIdx++;
      }
      if (closeIdx < tokens.length && (!linkText.trim() || /^(?:图|fig\.?)$/i.test(linkText.trim()))) {
        const id = normalizeFigureId(href.slice(1));
        const target = figSummary.refTargets?.get(id);
        suppressLinkDepth++;
        linkStack.push("fig-ref");
        return target
          ? `<span class="fig-ref" data-ref-id="${escapeHtml(id)}" title="点击定位 ${escapeHtml(target.displayLabel)}">${escapeHtml(target.displayLabel)}</span>`
          : `<span class="fig-ref fig-ref-broken" title="未找到图引用目标 ${escapeHtml(id)}">图 ?? (${escapeHtml(id)})</span>`;
      }
    }
    linkStack.push("normal");
    return "<span>";
  };
  md.renderer.rules.link_close = () => {
    const kind = linkStack.pop();
    if (kind === "fig-ref") {
      suppressLinkDepth = Math.max(0, suppressLinkDepth - 1);
      return "";
    }
    return "</span>";
  };
  md.renderer.rules.image = (tokens, idx) => {
    const t = tokens[idx];
    const src = t.attrGet("src") || "";
    const alt = t.content || (t.children || []).map((c) => c.content || "").join("");
    const imgIdx = images.length;
    images.push(src);
    if (fullFigureMode && figSummary) {
      const baseKey = figureUriKey(src) || src.trim().toLowerCase();
      const occ = (previewOcc.get(baseKey) || 0) + 1;
      previewOcc.set(baseKey, occ);
      const figKey = occ === 1 ? baseKey : `${baseKey}#${occ}`;
      const fig = figSummary.byKey.get(figKey) || null;
      if (fig) {
        if (fig.groupKey && figSummary.groupByAnyKey?.has(fig.figKey)) {
          slotImgIdx.set(fig.figKey, imgIdx);
          return `<span class="szu-grp-slot" data-slot-key="${escapeHtml(fig.figKey)}"></span>`;
        }
        const wPct = fig.metrics.widthPct;
        const floatLbl = FLOAT_LABELS[fig.metrics.configuredFloat] || "智能浮动";
        const customCls = fig.isCustomized ? " fig-custom" : "";
        const idAttr = fig.id ? ` data-fig-id="${escapeHtml(fig.id)}"` : "";
        const capHtml = alt
          ? `<span class="fig-cap-text">${escapeHtml(alt)}</span>`
          : '<span class="fig-cap-text fig-cap-empty">（未填图题）</span>';
        return (
          `<figure class="fig-interactive fig-sized${customCls}" data-fig-key="${escapeHtml(fig.figKey)}"${idAttr} style="--fig-w:${wPct}%">` +
          `<img src="cid:paperasset-${imgIdx}" alt="${escapeHtml(alt)}">` +
          `<figcaption><span class="fig-num">${escapeHtml(fig.figNumber)}</span>${capHtml}</figcaption>` +
          `<span class="fig-meta fig-meta-${fig.health.level}">${Math.round(wPct)}% · ${floatLbl} · ${escapeHtml(fig.health.label)}</span>` +
          `</figure>`
        );
      }
    }
    return `<figure class="fig-sized" style="--fig-w:85%"><img src="cid:paperasset-${imgIdx}" alt="${escapeHtml(alt)}"><figcaption>${escapeHtml(alt)}</figcaption></figure>`;
  };

  let html = docType === "defense"
    ? md.renderer.render(normalizeDefensePreviewTokens(md, md.parse(mdLines.join("\n"), {})), md.options, {})
    : md.render(mdLines.join("\n"));

  if (fullFigureMode && figSummary?.groups?.length) {
    const escRe = (s) => s.replace(/[.*+?^${}()|[\]\\]/g, "\\$&");
    for (const grp of figSummary.groups) {
      const slotPattern = grp.keys
        .map((k) => `<p>\\s*<span class="szu-grp-slot" data-slot-key="${escRe(escapeHtml(k))}"><\\/span>\\s*<\\/p>`)
        .join("\\s*");
      const re = new RegExp(slotPattern);
      if (!re.test(html)) continue;

      const floatLbl = FLOAT_LABELS[grp.metrics.configuredFloat] || "智能浮动";
      const rowsHtml = [];
      let itemIdx = 0;
      for (const rowMetrics of grp.metrics.rows) {
        const cells = [];
        for (const rm of rowMetrics) {
          const it = grp.items[itemIdx];
          const letter = String.fromCharCode(97 + itemIdx);
          itemIdx++;
          const imgIdx = slotImgIdx.get(it.figKey);
          const idAttr = it.id ? ` data-fig-id="${escapeHtml(it.id)}"` : "";
          const capNode = grp.mode === "subfigure"
            ? `<div class="fig-subcap">(${letter}) ${escapeHtml(it.alt || "（未填子图题）")}</div>`
            : `<figcaption><span class="fig-num">${escapeHtml(it.figNumber)}</span><span class="fig-cap-text">${escapeHtml(it.alt || "（未填图题）")}</span></figcaption>`;
          cells.push(
            `<div class="fig-cell" style="--cell-w:${rm.widthPctOfRow}%"${idAttr}>` +
            `<img src="cid:paperasset-${imgIdx}" alt="${escapeHtml(it.alt)}">` +
            capNode +
            `</div>`
          );
        }
        rowsHtml.push(`<div class="fig-row">${cells.join("")}</div>`);
      }

      const parentIdAttr = grp.id ? ` data-fig-id="${escapeHtml(grp.id)}"` : "";
      const groupCapHtml = grp.mode === "subfigure"
        ? `<figcaption><span class="fig-num">${escapeHtml(grp.groupNumber)}</span><span class="fig-cap-text">${escapeHtml(grp.caption || grp.items.map((x) => x.alt).filter(Boolean).join("与") || "组合图")}</span></figcaption>`
        : "";
      const modeLbl = grp.mode === "subfigure" ? "子图组合" : "并排独立";
      const worstLevel = grp.items.some((x) => x.health.level === "error")
        ? "error"
        : grp.items.some((x) => x.health.level === "warn")
          ? "warn"
          : grp.items.every((x) => x.health.level === "ok")
            ? "ok"
            : "unknown";
      const grpHtml =
        `<figure class="fig-group fig-interactive fig-custom" data-fig-group="${escapeHtml(grp.groupKey)}" data-fig-key="${escapeHtml(grp.groupKey)}"${parentIdAttr} style="--grp-w:${grp.metrics.groupWidthPct}%">` +
        `<div class="fig-grid">${rowsHtml.join("")}</div>` +
        groupCapHtml +
        `<span class="fig-meta fig-meta-${worstLevel}">${modeLbl} · ${Math.round(grp.metrics.groupWidthPct)}% · ${floatLbl}${grp.metrics.alignHeight ? " · 等高" : ""}</span>` +
        `</figure>`;
      html = html.replace(re, grpHtml);
    }
  }

  // Replace grid table & display math placeholders
  html = html.replace(/<p>(SZUDESKPLACEHOLDER\d+TOKEN)<\/p>/g, (_, tok) => {
    const ph = placeholders.get(tok);
    if (!ph) return "";
    if (ph.kind === "gridtable") return renderGridTableHtml(ph.table, ph.caption);
    if (ph.kind === "displaymath") return `<div class="math-block">${renderKatex(ph.tex, true)}</div>`;
    return "";
  });

  // Replace inline math & superscript placeholders
  html = html.replace(/SZUDISPLAYMATHINLINE\d+TOK/g, (tok) => {
    const tex = inlineMaths.get(tok);
    return tex !== undefined ? renderKatex(tex, false) : tok;
  });
  html = html.replace(/SZUSUPERSCRIPTINLINE\d+TOK/g, (tok) => {
    const inner = sups.get(tok);
    return inner !== undefined ? `<sup>${escapeHtml(inner)}</sup>` : tok;
  });

  // Attach pipe table captions written as following ': 表题' paragraph
  html = html.replace(/<\/table>\s*<p>:\s*([^<]+)<\/p>/g, (_, cap) => `<caption>${cap.trim()}</caption></table>`);

  // Merge repeated/blank col-1 cells for Course Syllabus Section IV & VI tables in live preview
  if (docType === "course_syllabus") {
    let curSec = "other";
    html = html.replace(/(<h1[^>]*>([\s\S]*?)<\/h1>)|(<table>[\s\S]*?<\/table>)/gi, (match, h1Full, h1Text, tblFull) => {
      if (h1Full) {
        const plain = h1Text.replace(/<[^>]+>/g, "").trim();
        curSec = courseSyllabusSectionName(plain);
        return h1Full;
      }
      if (!tblFull) return match;
      if (curSec !== "objectives" && curSec !== "grading") {
        return tblFull.replace(/^<table>/, '<table class="syl-merged-table">');
      }
      const tbodyMatch = tblFull.match(/<tbody>([\s\S]*?)<\/tbody>/i);
      if (!tbodyMatch) return tblFull.replace(/^<table>/, '<table class="syl-merged-table">');
      const rowMatches = [...tbodyMatch[1].matchAll(/<tr[^>]*>([\s\S]*?)<\/tr>/gi)];
      if (!rowMatches.length) return tblFull.replace(/^<table>/, '<table class="syl-merged-table">');

      const parsed = rowMatches.map((rm) => {
        const cells = [...rm[1].matchAll(/<td([^>]*)>([\s\S]*?)<\/td>/gi)].map((cm) => ({
          attrs: cm[1] || "",
          inner: cm[2] || "",
          plain: (cm[2] || "").replace(/<[^>]+>/g, "").trim(),
        }));
        return cells;
      });

      const groups = [];
      for (const cells of parsed) {
        if (!cells.length) continue;
        const lbl = cells[0].plain;
        const prev = groups[groups.length - 1];
        if (prev && (lbl === "" || lbl === prev.label)) {
          prev.rows.push(cells);
        } else {
          groups.push({ label: lbl, rows: [cells] });
        }
      }

      const newRows = [];
      for (const g of groups) {
        const rs = g.rows.length;
        for (let ri = 0; ri < rs; ri++) {
          const cells = g.rows[ri];
          const tds = [];
          for (let ci = 0; ci < cells.length; ci++) {
            if (ci === 0) {
              if (ri === 0) {
                const rsAttr = rs > 1 ? ` rowspan="${rs}"` : "";
                tds.push(`<td${cells[0].attrs}${rsAttr}>${cells[0].inner}</td>`);
              }
            } else {
              tds.push(`<td${cells[ci].attrs}>${cells[ci].inner}</td>`);
            }
          }
          newRows.push(`<tr>${tds.join("")}</tr>`);
        }
      }
      const nextTbl = tblFull
        .replace(/^<table>/, '<table class="syl-merged-table">')
        .replace(/<tbody>[\s\S]*?<\/tbody>/i, `<tbody>${newRows.join("")}</tbody>`);
      return nextTbl;
    });

    // Center manual Section VII table caption lines in live HTML preview
    let capSec = "other";
    html = html.replace(/(<h1[^>]*>([\s\S]*?)<\/h1>)|(<(?:p|h[2-4])([^>]*)>([\s\S]*?)<\/(?:p|h[2-4])>)/gi, (match, h1Full, h1Text, blkFull, blkAttrs, blkInner) => {
      if (h1Full) {
        capSec = courseSyllabusSectionName(h1Text.replace(/<[^>]+>/g, "").trim());
        return h1Full;
      }
      if (capSec !== "graduation" || !blkFull) return match;
      const norm = blkInner.replace(/<[^>]+>/g, "").replace(/[\s：:。.,，()（）]/g, "").toLowerCase();
      const isCap =
        norm === "本课程支撑的毕业要求指标点及具体内涵" ||
        norm === "细化课程目标与毕业要求的支撑关系" ||
        norm.startsWith("thegraduationrequirementindicatorssupportedbythiscourse") ||
        norm.startsWith("therelationshipbetweencurriculumobjectivesandgraduationrequirements");
      if (!isCap) return match;
      const tagMatch = blkFull.match(/^<(p|h[2-4])\b/i);
      const tag = tagMatch ? tagMatch[1] : "p";
      return `<${tag}${blkAttrs || ""} style="text-align:center;text-indent:0;margin:0.4em 0">${blkInner}</${tag}>`;
    });
  }

  return { html, title, images, taskbookMeta, proposalMeta, formMeta };
}
