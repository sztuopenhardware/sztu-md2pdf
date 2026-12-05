import MarkdownIt from "markdown-it";
import { defenseSectionName } from "./checks.js";
import {
  extractDocumentFigures,
  figureUriKey,
  isFullFigureDocType,
  normalizeFigureId,
} from "./figureLayout.js";
import {
  extractAdvisorReviewInfo,
  extractDefenseInfo,
  extractGradeInfo,
  extractGuidanceInfo,
  extractMidtermInfo,
  extractPracticeReportInfo,
  extractProposalInfo,
  extractReviewInfo,
  extractTaskbookInfo,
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

export function renderPreview(source, docType = "thesis", attachmentsMap = null) {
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

  return { html, title, images, taskbookMeta, proposalMeta, formMeta };
}
