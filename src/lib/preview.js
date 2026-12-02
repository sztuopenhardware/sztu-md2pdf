import MarkdownIt from "markdown-it";
import {
  extractDefenseInfo,
  extractGradeInfo,
  extractGuidanceInfo,
  extractMidtermInfo,
  extractPracticeReportInfo,
  extractProposalInfo,
  extractReviewInfo,
  extractTaskbookInfo,
  parseFrontmatter,
  preprocessMarkdown,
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

export function renderPreview(source, docType = "thesis") {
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
  const title = Array.isArray(meta.title) ? meta.title.join(" ") : String(meta.title || "").trim();
  const taskbookMeta = docType === "taskbook" ? extractTaskbookInfo(meta).info : null;
  const proposalMeta = docType === "proposal" ? extractProposalInfo(meta).info : null;
  const formMetaExtractors = {
    guidance: extractGuidanceInfo,
    midterm: extractMidtermInfo,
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

  // Override link & image rules for safe preview parity
  md.renderer.rules.link_open = () => "<span>";
  md.renderer.rules.link_close = () => "</span>";
  md.renderer.rules.image = (tokens, idx) => {
    const t = tokens[idx];
    const src = t.attrGet("src") || "";
    const alt = t.content || (t.children || []).map((c) => c.content || "").join("");
    const imgIdx = images.length;
    images.push(src);
    return `<figure><img src="cid:paperasset-${imgIdx}" alt="${escapeHtml(alt)}"><figcaption>${escapeHtml(alt)}</figcaption></figure>`;
  };

  let html = md.render(mdLines.join("\n"));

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
