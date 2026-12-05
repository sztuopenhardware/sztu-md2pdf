import MarkdownIt from "markdown-it";
import { practiceReportSectionName, sectionName } from "./checks.js";

export const DEFAULT_FIGURE_CONFIG = {
  float: "auto",
  maxHeightMm: 95,
  wideWidthPct: 80,
  squareWidthPct: 65,
  portraitWidthPct: 55,
  alignHeight: true,
};

export const DOC_PAGE_METRICS = {
  thesis: { textWidthMm: 146.6, textHeightMm: 246.2, fullSupport: true },
  practice_report: { textWidthMm: 146.4, textHeightMm: 246.2, fullSupport: true },
};

const FORM_PAGE_METRICS = {
  textWidthMm: 138,
  textHeightMm: 220,
  fullSupport: false,
  defaultMaxHeightMm: 85,
  defaultWidthPct: 85,
};

export function isFullFigureDocType(docType) {
  return docType === "thesis" || docType === "practice_report";
}

export function getPageMetrics(docType) {
  return DOC_PAGE_METRICS[docType] || FORM_PAGE_METRICS;
}

export function figureUriKey(s) {
  try {
    const raw = String(s || "").trim();
    if (!raw || /^(?:[a-z]+:|\/|\\)/i.test(raw) || /[?#]/.test(raw)) return "";
    const parts = decodeURIComponent(raw).replaceAll("\\", "/").split("/");
    if (parts.includes("..")) return "";
    return (parts.pop() || "").toLowerCase();
  } catch {
    return "";
  }
}

export function normalizeFigureId(raw) {
  const s = String(raw || "")
    .trim()
    .replace(/^[#@]+/, "")
    .replace(/[^A-Za-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  if (!s) return "";
  return s.toLowerCase().startsWith("fig-") ? s : `fig-${s}`;
}

export function generateUniqueFigureId(baseHint, usedIds = new Set()) {
  const stem = String(baseHint || "")
    .replace(/\.[a-z0-9]+$/i, "")
    .replace(/#\d+$/, "")
    .trim();
  const ascii = stem
    .toLowerCase()
    .replace(/[^a-z0-9_-]+/g, "-")
    .replace(/-+/g, "-")
    .replace(/^-+|-+$/g, "");
  let base = ascii ? (ascii.startsWith("fig-") ? ascii : `fig-${ascii}`) : "fig-item";
  let cand = base;
  let n = 2;
  while (usedIds.has(cand)) {
    cand = `${base}-${n++}`;
  }
  usedIds.add(cand);
  return cand;
}

export function splitFigureKey(rawSrc) {
  const s = String(rawSrc || "").trim();
  const m = s.match(/^(.*?)#(\d+)$/);
  if (m && m[1]) {
    const occ = parseInt(m[2], 10);
    const base = figureUriKey(m[1]) || m[1].toLowerCase();
    return { baseKey: base, occ: occ > 0 ? occ : 1, figKey: occ > 1 ? `${base}#${occ}` : base };
  }
  const base = figureUriKey(s) || s.toLowerCase();
  return { baseKey: base, occ: 1, figKey: base };
}

function readU16BE(b, off) {
  return (b[off] << 8) | b[off + 1];
}

function readU16LE(b, off) {
  return b[off] | (b[off + 1] << 8);
}

function readU32BE(b, off) {
  return ((b[off] << 24) | (b[off + 1] << 16) | (b[off + 2] << 8) | b[off + 3]) >>> 0;
}

function readU32LE(b, off) {
  return (b[off] | (b[off + 1] << 8) | (b[off + 2] << 16) | (b[off + 3] << 24)) >>> 0;
}

function parseExifSwapAxes(b, start, len) {
  try {
    if (start + 14 > b.length || len < 14) return false;
    // "Exif\0\0"
    if (b[start] !== 0x45 || b[start + 1] !== 0x78 || b[start + 2] !== 0x69 || b[start + 3] !== 0x66 || b[start + 4] !== 0 || b[start + 5] !== 0) {
      return false;
    }
    const tiff = start + 6;
    const end = Math.min(b.length, start + len);
    if (tiff + 8 > end) return false;
    const le = b[tiff] === 0x49 && b[tiff + 1] === 0x49;
    const be = b[tiff] === 0x4d && b[tiff + 1] === 0x4d;
    if (!le && !be) return false;
    const u16 = (off) => (le ? readU16LE(b, off) : readU16BE(b, off));
    const u32 = (off) => (le ? readU32LE(b, off) : readU32BE(b, off));
    if (u16(tiff + 2) !== 42) return false;
    const ifdOff = u32(tiff + 4);
    const ifd = tiff + ifdOff;
    if (ifd + 2 > end) return false;
    const count = u16(ifd);
    for (let i = 0; i < count; i++) {
      const entry = ifd + 2 + i * 12;
      if (entry + 12 > end) break;
      if (u16(entry) === 0x0112) {
        const type = u16(entry + 2);
        const cnt = u32(entry + 4);
        if (type === 3 && cnt >= 1) {
          const orient = u16(entry + 8);
          return orient >= 5 && orient <= 8;
        }
        break;
      }
    }
  } catch {
    return false;
  }
  return false;
}

function parseSvgLengthPx(raw) {
  if (!raw) return null;
  const m = String(raw).trim().match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*(px|cm|mm|pt|in|pc)?$/i);
  if (!m) return null;
  const val = Number(m[1]);
  if (!Number.isFinite(val) || val <= 0) return null;
  const unit = (m[2] || "px").toLowerCase();
  if (unit === "px") return val;
  if (unit === "in") return val * 96;
  if (unit === "cm") return (val / 2.54) * 96;
  if (unit === "mm") return (val / 25.4) * 96;
  if (unit === "pt") return (val / 72) * 96;
  if (unit === "pc") return (val / 6) * 96;
  return null;
}

/**
 * Probe natural pixel dimensions and aspect ratio from raw image bytes without DOM dependencies.
 * @param {Uint8Array} bytes
 * @param {string} ext
 * @returns {{ widthPx: number, heightPx: number, aspectRatio: number, isVector: boolean } | null}
 */
export function probeImageDimensions(bytes, ext) {
  if (!(bytes instanceof Uint8Array) || !bytes.length) return null;
  const e = String(ext || "").toLowerCase();

  // PNG
  if (e === "png") {
    if (
      bytes.length >= 24 &&
      bytes[0] === 0x89 && bytes[1] === 0x50 && bytes[2] === 0x4e && bytes[3] === 0x47 &&
      bytes[4] === 0x0d && bytes[5] === 0x0a && bytes[6] === 0x1a && bytes[7] === 0x0a
    ) {
      const widthPx = readU32BE(bytes, 16);
      const heightPx = readU32BE(bytes, 20);
      if (widthPx > 0 && heightPx > 0) {
        return { widthPx, heightPx, aspectRatio: widthPx / heightPx, isVector: false };
      }
    }
    return null;
  }

  // JPEG
  if (e === "jpg" || e === "jpeg") {
    if (bytes.length < 4 || bytes[0] !== 0xff || bytes[1] !== 0xd8) return null;
    let pos = 2;
    let swapAxes = false;
    while (pos + 1 < bytes.length) {
      while (pos < bytes.length && bytes[pos] !== 0xff) pos++;
      while (pos < bytes.length && bytes[pos] === 0xff) pos++;
      if (pos >= bytes.length) break;
      const marker = bytes[pos++];
      if (marker === 0x00 || marker === 0x01 || (marker >= 0xd0 && marker <= 0xd9)) {
        if (marker === 0xd9 || marker === 0xda) break;
        continue;
      }
      if (pos + 2 > bytes.length) break;
      const segLen = readU16BE(bytes, pos);
      if (segLen < 2 || pos + segLen > bytes.length) break;

      if (marker === 0xe1) {
        if (parseExifSwapAxes(bytes, pos + 2, segLen - 2)) {
          swapAxes = true;
        }
      } else if (
        (marker >= 0xc0 && marker <= 0xc3) ||
        (marker >= 0xc5 && marker <= 0xc7) ||
        (marker >= 0xc9 && marker <= 0xcb) ||
        (marker >= 0xcd && marker <= 0xcf)
      ) {
        if (pos + 7 <= bytes.length) {
          const h = readU16BE(bytes, pos + 3);
          const w = readU16BE(bytes, pos + 5);
          if (w > 0 && h > 0) {
            const widthPx = swapAxes ? h : w;
            const heightPx = swapAxes ? w : h;
            return { widthPx, heightPx, aspectRatio: widthPx / heightPx, isVector: false };
          }
        }
        break;
      }
      pos += segLen;
    }
    return null;
  }

  // WebP
  if (e === "webp") {
    if (
      bytes.length < 25 ||
      bytes[0] !== 0x52 || bytes[1] !== 0x49 || bytes[2] !== 0x46 || bytes[3] !== 0x46 ||
      bytes[8] !== 0x57 || bytes[9] !== 0x45 || bytes[10] !== 0x42 || bytes[11] !== 0x50
    ) {
      return null;
    }
    const chunk = String.fromCharCode(bytes[12], bytes[13], bytes[14], bytes[15]);
    if (chunk === "VP8X" && bytes.length >= 30) {
      const widthPx = 1 + (bytes[24] | (bytes[25] << 8) | (bytes[26] << 16));
      const heightPx = 1 + (bytes[27] | (bytes[28] << 8) | (bytes[29] << 16));
      if (widthPx > 0 && heightPx > 0) {
        return { widthPx, heightPx, aspectRatio: widthPx / heightPx, isVector: false };
      }
    } else if (chunk === "VP8 " && bytes.length >= 30) {
      if (bytes[23] === 0x9d && bytes[24] === 0x01 && bytes[25] === 0x2a) {
        const widthPx = (bytes[26] | (bytes[27] << 8)) & 0x3fff;
        const heightPx = (bytes[28] | (bytes[29] << 8)) & 0x3fff;
        if (widthPx > 0 && heightPx > 0) {
          return { widthPx, heightPx, aspectRatio: widthPx / heightPx, isVector: false };
        }
      }
    } else if (chunk === "VP8L" && bytes.length >= 25) {
      if (bytes[20] === 0x2f) {
        const bits = readU32LE(bytes, 21);
        const widthPx = (bits & 0x3fff) + 1;
        const heightPx = ((bits >> 14) & 0x3fff) + 1;
        if (widthPx > 0 && heightPx > 0) {
          return { widthPx, heightPx, aspectRatio: widthPx / heightPx, isVector: false };
        }
      }
    }
    return null;
  }

  // SVG
  if (e === "svg") {
    try {
      const head = new TextDecoder("utf-8").decode(bytes.subarray(0, Math.min(bytes.length, 16384)));
      const svgMatch = head.match(/<svg\b([^>]*)>/i);
      if (!svgMatch) return null;
      const attrs = svgMatch[1];
      const vbMatch = attrs.match(/\bviewBox\s*=\s*["']([^"']+)["']/i);
      if (vbMatch) {
        const nums = vbMatch[1].trim().split(/[\s,]+/).map(Number);
        if (nums.length === 4 && Number.isFinite(nums[2]) && Number.isFinite(nums[3]) && nums[2] > 0 && nums[3] > 0) {
          return { widthPx: nums[2], heightPx: nums[3], aspectRatio: nums[2] / nums[3], isVector: true };
        }
      }
      const wAttr = attrs.match(/\bwidth\s*=\s*["']([^"']+)["']/i)?.[1];
      const hAttr = attrs.match(/\bheight\s*=\s*["']([^"']+)["']/i)?.[1];
      const wPx = parseSvgLengthPx(wAttr);
      const hPx = parseSvgLengthPx(hAttr);
      if (wPx && hPx) {
        return { widthPx: wPx, heightPx: hPx, aspectRatio: wPx / hPx, isVector: true };
      }
    } catch {
      return null;
    }
  }

  return null;
}

export function parseLengthToMm(val, refMm, defaultUnit = "cm") {
  if (val === undefined || val === null || val === "") return null;
  const s = String(val).trim();
  const m = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*(cm|mm|%|pt|in)?$/i);
  if (!m) return null;
  const num = Number(m[1]);
  if (!Number.isFinite(num) || num <= 0) return null;
  const unit = (m[2] || defaultUnit).toLowerCase();
  if (unit === "mm") return num;
  if (unit === "cm") return num * 10;
  if (unit === "pt") return (num / 72) * 25.4;
  if (unit === "in") return num * 25.4;
  if (unit === "%") return refMm ? (num / 100) * refMm : null;
  return null;
}

export function parseWidthPct(val, textWidthMm = 146.6) {
  if (val === undefined || val === null || val === "") return null;
  const s = String(val).trim();
  const mPct = s.match(/^([+-]?(?:\d+\.?\d*|\.\d+))\s*%$/);
  if (mPct) {
    const pct = Number(mPct[1]);
    return Number.isFinite(pct) && pct > 0 ? Math.min(100, Math.max(20, pct)) : null;
  }
  const mm = parseLengthToMm(s, textWidthMm, "%");
  if (!mm || !textWidthMm) return null;
  return Math.min(100, Math.max(20, (mm / textWidthMm) * 100));
}

export function formatCm(mm) {
  const cm = Math.round((Number(mm) / 10) * 100) / 100;
  return `${String(cm).replace(/\.0+$/, "")}cm`;
}

export function normalizeFloatMode(val) {
  const s = String(val || "").trim().toLowerCase();
  if (!s) return null;
  if (s === "auto" || s === "smart" || s === "智能" || s === "自动") return "auto";
  if (s === "none" || s === "inline" || s === "fixed" || s === "固定" || s === "原地" || s === "原地固定") return "none";
  if (s === "top" || s === "页顶") return "top";
  if (s === "bottom" || s === "页底") return "bottom";
  return null;
}

function unquoteYamlScalar(raw) {
  const s = String(raw || "").trim();
  if ((s.startsWith('"') && s.endsWith('"')) || (s.startsWith("'") && s.endsWith("'"))) {
    const inner = s.slice(1, -1);
    return s.startsWith('"')
      ? inner.replace(/\\"/g, '"').replace(/\\\\/g, "\\").replace(/\\n/g, "\n")
      : inner.replace(/''/g, "'");
  }
  if (s === "true") return true;
  if (s === "false") return false;
  return s;
}

function parseYamlValue(raw) {
  const s = String(raw || "").trim();
  if (s.startsWith("[") && s.endsWith("]")) {
    const inner = s.slice(1, -1).trim();
    if (!inner) return [];
    return inner.split(",").map((item) => unquoteYamlScalar(item));
  }
  return unquoteYamlScalar(s);
}

function parseFlowMapping(raw) {
  const inner = raw.slice(1, -1).trim();
  const obj = {};
  if (!inner) return obj;
  // Split top-level commas outside brackets or quotes
  const parts = [];
  let cur = "";
  let bracket = 0;
  let quote = "";
  for (let i = 0; i < inner.length; i++) {
    const ch = inner[i];
    if (quote) {
      cur += ch;
      if (ch === quote && inner[i - 1] !== "\\") quote = "";
      continue;
    }
    if (ch === '"' || ch === "'") {
      quote = ch;
      cur += ch;
    } else if (ch === "[") {
      bracket++;
      cur += ch;
    } else if (ch === "]") {
      bracket = Math.max(0, bracket - 1);
      cur += ch;
    } else if (ch === "," && bracket === 0) {
      parts.push(cur.trim());
      cur = "";
    } else {
      cur += ch;
    }
  }
  if (cur.trim()) parts.push(cur.trim());
  for (const p of parts) {
    const m = p.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
    if (m) obj[m[1]] = parseYamlValue(m[2]);
  }
  return obj;
}

function normalizeGroupMode(val) {
  const s = String(val || "").trim().toLowerCase();
  if (s === "side-by-side" || s === "side_by_side" || s === "parallel" || s === "并排") return "side-by-side";
  if (s === "subfigure" || s === "subfig" || s === "子图") return "subfigure";
  return "";
}

function normalizeParsedEntry(rawObj) {
  const rawGroup = Array.isArray(rawObj.group) ? rawObj.group.map((x) => String(x || "").trim()).filter(Boolean) : null;
  const rawSubIds = Array.isArray(rawObj["sub-ids"] ?? rawObj.sub_ids)
    ? (rawObj["sub-ids"] ?? rawObj.sub_ids).map((x) => String(x || "").trim())
    : undefined;
  const colsRaw = rawObj.cols !== undefined ? Number(rawObj.cols) : undefined;
  const alignRaw = rawObj["align-height"] ?? rawObj.align_height;
  const entry = {
    src: rawObj.src !== undefined ? String(rawObj.src).trim() : undefined,
    group: rawGroup && rawGroup.length ? rawGroup : undefined,
    mode: rawGroup ? (normalizeGroupMode(rawObj.mode) || "subfigure") : normalizeGroupMode(rawObj.mode) || undefined,
    cols: Number.isFinite(colsRaw) && (colsRaw === 2 || colsRaw === 3) ? colsRaw : undefined,
    caption: rawObj.caption !== undefined && String(rawObj.caption).trim() !== "" ? String(rawObj.caption).trim() : undefined,
    subIds: rawSubIds && rawSubIds.some(Boolean) ? rawSubIds : undefined,
    alignHeight: typeof alignRaw === "boolean" ? alignRaw : undefined,
    width: rawObj.width !== undefined && String(rawObj.width).trim() !== "" ? String(rawObj.width).trim() : undefined,
    maxHeight: undefined,
    float: undefined,
    id: rawObj.id !== undefined && String(rawObj.id).trim() !== "" ? String(rawObj.id).trim() : undefined,
    extra: {},
  };
  const mh = rawObj["max-height"] ?? rawObj.max_height;
  if (mh !== undefined && String(mh).trim() !== "") entry.maxHeight = String(mh).trim();
  const fl = normalizeFloatMode(rawObj.float);
  if (fl) entry.float = fl;

  const known = new Set([
    "src",
    "group",
    "mode",
    "cols",
    "caption",
    "sub-ids",
    "sub_ids",
    "align-height",
    "align_height",
    "width",
    "max-height",
    "max_height",
    "float",
    "id",
  ]);
  for (const [k, v] of Object.entries(rawObj)) {
    if (!known.has(k) && v !== undefined && v !== "") {
      entry.extra[k] = v;
    }
  }
  return entry;
}

function locateFrontmatter(source) {
  const clean = String(source || "");
  const bom = clean.startsWith("\ufeff") ? "\ufeff" : "";
  const bodySrc = bom ? clean.slice(1) : clean;
  const eol = bodySrc.includes("\r\n") ? "\r\n" : "\n";
  const lines = bodySrc.split(/\r?\n/);
  if (!lines.length || lines[0].trim() !== "---") {
    return { hasFrontmatter: false, bom, eol, fmLines: [], bodyText: bodySrc };
  }
  let end = -1;
  for (let i = 1; i < lines.length; i++) {
    const st = lines[i].trim();
    if (st === "---" || st === "...") {
      end = i;
      break;
    }
  }
  if (end < 0) {
    return { hasFrontmatter: false, bom, eol, fmLines: [], bodyText: bodySrc };
  }
  return {
    hasFrontmatter: true,
    bom,
    eol,
    endToken: lines[end].trim(),
    fmLines: lines.slice(1, end),
    bodyText: lines.slice(end + 1).join(eol),
    startLineCount: end + 1,
  };
}

/**
 * Parse `figure-defaults` and `figures` blocks from YAML frontmatter.
 */
export function parseFigureFrontmatter(source) {
  const defaults = { ...DEFAULT_FIGURE_CONFIG };
  const entries = [];
  let hasCustomDefaults = false;

  const loc = locateFrontmatter(source);
  if (!loc.hasFrontmatter) {
    return { defaults, hasCustomDefaults, entries };
  }

  const lines = loc.fmLines;
  let section = null;
  let currentRaw = null;
  let currentListKey = null;

  const flushCurrent = () => {
    if (currentRaw && Object.keys(currentRaw).length) {
      entries.push(normalizeParsedEntry(currentRaw));
    }
    currentRaw = null;
    currentListKey = null;
  };

  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const trimmed = ln.trim();
    if (!trimmed || trimmed.startsWith("#")) continue;

    // Top-level YAML key
    if (!/^\s/.test(ln)) {
      flushCurrent();
      const top = trimmed.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
      if (top && top[1] === "figure-defaults") {
        section = "defaults";
        continue;
      }
      if (top && top[1] === "figures") {
        section = "figures";
        continue;
      }
      section = null;
      continue;
    }

    if (section === "defaults") {
      const kv = trimmed.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
      if (!kv) continue;
      const key = kv[1];
      const val = parseYamlValue(kv[2]);
      if (key === "float") {
        const fl = normalizeFloatMode(val);
        if (fl) {
          defaults.float = fl;
          hasCustomDefaults = true;
        }
      } else if (key === "max-height" || key === "max_height") {
        const mm = parseLengthToMm(val, 246.2, "cm");
        if (mm) {
          defaults.maxHeightMm = Math.min(200, Math.max(40, Math.round(mm * 10) / 10));
          hasCustomDefaults = true;
        }
      } else if (key === "wide-width" || key === "wide_width") {
        const pct = parseWidthPct(val);
        if (pct) {
          defaults.wideWidthPct = Math.round(pct);
          hasCustomDefaults = true;
        }
      } else if (key === "square-width" || key === "square_width") {
        const pct = parseWidthPct(val);
        if (pct) {
          defaults.squareWidthPct = Math.round(pct);
          hasCustomDefaults = true;
        }
      } else if (key === "portrait-width" || key === "portrait_width") {
        const pct = parseWidthPct(val);
        if (pct) {
          defaults.portraitWidthPct = Math.round(pct);
          hasCustomDefaults = true;
        }
      } else if (key === "align-height" || key === "align_height") {
        if (typeof val === "boolean") {
          defaults.alignHeight = val;
          hasCustomDefaults = true;
        }
      }
    } else if (section === "figures") {
      const itemMatch = ln.match(/^\s+-\s*(.*)$/);
      if (itemMatch) {
        flushCurrent();
        const rest = itemMatch[1].trim();
        if (rest.startsWith("{") && rest.endsWith("}")) {
          currentRaw = parseFlowMapping(rest);
          flushCurrent();
        } else {
          currentRaw = {};
          const kv = rest.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
          if (kv) {
            const valRaw = kv[2].trim();
            if (!valRaw) {
              currentRaw[kv[1]] = [];
              currentListKey = kv[1];
            } else {
              currentRaw[kv[1]] = parseYamlValue(valRaw);
              currentListKey = null;
            }
          }
        }
        continue;
      }

      if (currentRaw) {
        const subListMatch = ln.match(/^\s{4,}-\s+(.*)$/);
        if (subListMatch && currentListKey) {
          if (!Array.isArray(currentRaw[currentListKey])) currentRaw[currentListKey] = [];
          currentRaw[currentListKey].push(unquoteYamlScalar(subListMatch[1]));
          continue;
        }
        const kv = trimmed.match(/^([A-Za-z0-9_-]+)\s*:\s*(.*)$/);
        if (kv) {
          const valRaw = kv[2].trim();
          if (!valRaw) {
            currentRaw[kv[1]] = [];
            currentListKey = kv[1];
          } else {
            currentRaw[kv[1]] = parseYamlValue(valRaw);
            currentListKey = null;
          }
        }
      }
    }
  }
  flushCurrent();

  return { defaults, hasCustomDefaults, entries };
}

function serializeYamlScalar(val) {
  if (typeof val === "boolean" || typeof val === "number") return String(val);
  const s = String(val);
  if (
    s === "" ||
    s === "true" ||
    s === "false" ||
    s === "null" ||
    /^\s|\s$/.test(s) ||
    /[:#\[\]{}&*!|>'"%@`]/.test(s)
  ) {
    return `"${s.replace(/\\/g, "\\\\").replace(/"/g, '\\"').replace(/\n/g, "\\n")}"`;
  }
  return s;
}

function serializeYamlValue(val) {
  if (Array.isArray(val)) {
    return `[${val.map(serializeYamlScalar).join(", ")}]`;
  }
  return serializeYamlScalar(val);
}

function isMeaningfulEntry(entry) {
  if (!entry) return false;
  if (Array.isArray(entry.group) && entry.group.length >= 2) return true;
  const hasExtra = entry.extra && Object.keys(entry.extra).length > 0;
  const hasSingleProps = Boolean(entry.width || entry.maxHeight || entry.float || entry.id);
  return hasExtra || (Boolean(entry.src) && hasSingleProps);
}

function buildFigureYamlLines(defaults, entries) {
  const mergedDefaults = { ...DEFAULT_FIGURE_CONFIG, ...(defaults || {}) };
  const defLines = [];
  if (mergedDefaults.float !== DEFAULT_FIGURE_CONFIG.float) {
    defLines.push(`  float: ${mergedDefaults.float}`);
  }
  if (Math.abs(mergedDefaults.maxHeightMm - DEFAULT_FIGURE_CONFIG.maxHeightMm) > 0.05) {
    defLines.push(`  max-height: ${formatCm(mergedDefaults.maxHeightMm)}`);
  }
  if (Math.round(mergedDefaults.wideWidthPct) !== DEFAULT_FIGURE_CONFIG.wideWidthPct) {
    defLines.push(`  wide-width: ${Math.round(mergedDefaults.wideWidthPct)}%`);
  }
  if (Math.round(mergedDefaults.squareWidthPct) !== DEFAULT_FIGURE_CONFIG.squareWidthPct) {
    defLines.push(`  square-width: ${Math.round(mergedDefaults.squareWidthPct)}%`);
  }
  if (Math.round(mergedDefaults.portraitWidthPct) !== DEFAULT_FIGURE_CONFIG.portraitWidthPct) {
    defLines.push(`  portrait-width: ${Math.round(mergedDefaults.portraitWidthPct)}%`);
  }
  if (mergedDefaults.alignHeight !== DEFAULT_FIGURE_CONFIG.alignHeight) {
    defLines.push(`  align-height: ${mergedDefaults.alignHeight ? "true" : "false"}`);
  }

  const out = [];
  if (defLines.length) {
    out.push("figure-defaults:", ...defLines);
  }

  const cleanEntries = (entries || []).filter(isMeaningfulEntry);
  if (cleanEntries.length) {
    out.push("figures:");
    for (const item of cleanEntries) {
      const pairs = [];
      if (Array.isArray(item.group) && item.group.length >= 2) {
        pairs.push(["group", item.group]);
        pairs.push(["mode", item.mode || "subfigure"]);
        if (item.cols === 2 || item.cols === 3) pairs.push(["cols", item.cols]);
        if (item.caption !== undefined && item.caption !== "") pairs.push(["caption", item.caption]);
        if (item.id !== undefined && item.id !== "") pairs.push(["id", item.id]);
        if (Array.isArray(item.subIds) && item.subIds.some(Boolean)) pairs.push(["sub-ids", item.subIds]);
        if (typeof item.alignHeight === "boolean") pairs.push(["align-height", item.alignHeight]);
      } else if (item.src !== undefined && item.src !== "") {
        pairs.push(["src", item.src]);
        if (item.id !== undefined && item.id !== "") pairs.push(["id", item.id]);
      }
      if (item.width !== undefined && item.width !== "") pairs.push(["width", item.width]);
      if (item.maxHeight !== undefined && item.maxHeight !== "") pairs.push(["max-height", item.maxHeight]);
      if (item.float !== undefined && item.float !== "") pairs.push(["float", item.float]);
      if (item.extra) {
        for (const [k, v] of Object.entries(item.extra)) {
          if (v !== undefined && v !== "") pairs.push([k, v]);
        }
      }
      if (!pairs.length) continue;
      out.push(`  - ${pairs[0][0]}: ${serializeYamlValue(pairs[0][1])}`);
      for (let i = 1; i < pairs.length; i++) {
        out.push(`    ${pairs[i][0]}: ${serializeYamlValue(pairs[i][1])}`);
      }
    }
  }
  return out;
}

/**
 * Losslessly update `figure-defaults` and `figures` inside YAML frontmatter while keeping body untouched.
 */
export function updateFigureFrontmatter(source, { defaults, entries }) {
  const loc = locateFrontmatter(source);
  const newFigLines = buildFigureYamlLines(defaults, entries);

  if (!loc.hasFrontmatter) {
    if (!newFigLines.length) return String(source || "");
    const block = ["---", ...newFigLines, "---"].join(loc.eol);
    const sep = loc.bodyText ? loc.eol + loc.eol : loc.eol;
    return `${loc.bom}${block}${sep}${loc.bodyText.replace(/^(?:\r?\n)+/, "")}`;
  }

  const keptLines = [];
  let skippingSection = false;
  for (let i = 0; i < loc.fmLines.length; i++) {
    const ln = loc.fmLines[i];
    const trimmed = ln.trim();
    if (!/^\s/.test(ln) && trimmed && !trimmed.startsWith("#")) {
      const top = trimmed.match(/^([A-Za-z0-9_-]+)\s*:/);
      if (top && (top[1] === "figure-defaults" || top[1] === "figures")) {
        skippingSection = true;
        continue;
      }
      skippingSection = false;
    }
    if (!skippingSection) keptLines.push(ln);
  }

  while (keptLines.length && keptLines[keptLines.length - 1].trim() === "") {
    keptLines.pop();
  }

  const finalFmLines = [...keptLines, ...newFigLines];
  if (!finalFmLines.length) {
    return `${loc.bom}${loc.bodyText.replace(/^(?:\r?\n)+/, "")}`;
  }
  const fmText = ["---", ...finalFmLines, loc.endToken || "---"].join(loc.eol);
  return `${loc.bom}${fmText}${loc.eol}${loc.bodyText}`;
}

/**
 * Compute adaptive print dimensions and deterministic placement for a single figure.
 */
export function computeFigureMetrics({
  docType = "thesis",
  dims = null,
  defaults = DEFAULT_FIGURE_CONFIG,
  override = null,
  charsSinceH1 = 9999,
  inContainer = false,
  isStandalone = true,
}) {
  const page = getPageMetrics(docType);
  const textW = page.textWidthMm;
  const effDefaults = { ...DEFAULT_FIGURE_CONFIG, ...(defaults || {}) };

  if (!page.fullSupport) {
    let widthMm = (page.defaultWidthPct / 100) * textW;
    let heightClamped = false;
    if (dims && dims.widthPx > 0 && dims.heightPx > 0) {
      if (!dims.isVector) {
        const natMm = (dims.widthPx / 96) * 25.4;
        if (natMm < widthMm) widthMm = Math.max(25, natMm);
      }
      if (widthMm / dims.aspectRatio > page.defaultMaxHeightMm) {
        widthMm = Math.max(25, page.defaultMaxHeightMm * dims.aspectRatio);
        heightClamped = true;
      }
    }
    const widthPct = Math.round((widthMm / textW) * 1000) / 10;
    const heightMm = dims ? Math.round((widthMm / dims.aspectRatio) * 10) / 10 : null;
    return {
      widthMm,
      widthPct,
      heightMm,
      typstWidth: `${widthMm.toFixed(2)}mm`,
      configuredFloat: "none",
      typstPlacement: "none",
      isAutoWidth: true,
      heightClamped,
      pageTextWidthMm: textW,
    };
  }

  let widthMm = null;
  let isAutoWidth = true;
  let heightClamped = false;

  if (override?.width) {
    const parsedMm = parseLengthToMm(override.width, textW, "%");
    if (parsedMm) {
      widthMm = Math.min(textW, Math.max(20, parsedMm));
      isAutoWidth = false;
    }
  }

  if (widthMm === null) {
    if (dims && dims.widthPx > 0 && dims.heightPx > 0) {
      const r = dims.aspectRatio;
      const basePct =
        r >= 1.25
          ? effDefaults.wideWidthPct
          : r >= 0.85
            ? effDefaults.squareWidthPct
            : effDefaults.portraitWidthPct;
      widthMm = (basePct / 100) * textW;
      if (!dims.isVector) {
        const natMm = (dims.widthPx / 96) * 25.4;
        if (natMm < widthMm) {
          widthMm = Math.max(28, natMm);
        }
      }
      const maxH = Math.min(210, Math.max(40, effDefaults.maxHeightMm));
      if (widthMm / r > maxH) {
        widthMm = Math.max(28, maxH * r);
        heightClamped = true;
      }
    } else {
      widthMm = (effDefaults.wideWidthPct / 100) * textW;
    }
  } else if (dims && dims.widthPx > 0 && dims.heightPx > 0) {
    const ovMaxH = override?.maxHeight ? parseLengthToMm(override.maxHeight, page.textHeightMm, "cm") : null;
    const safetyMaxH = ovMaxH ? Math.min(210, Math.max(30, ovMaxH)) : 210;
    if (widthMm / dims.aspectRatio > safetyMaxH) {
      widthMm = Math.max(20, safetyMaxH * dims.aspectRatio);
      heightClamped = true;
    }
  }

  widthMm = Math.min(textW, Math.max(20, widthMm));
  const widthPct = Math.round((widthMm / textW) * 1000) / 10;
  const heightMm = dims && dims.aspectRatio > 0 ? Math.round((widthMm / dims.aspectRatio) * 10) / 10 : null;
  const typstWidth = `${widthMm.toFixed(2)}mm`;

  const configuredFloat = normalizeFloatMode(override?.float) || normalizeFloatMode(effDefaults.float) || "auto";
  let typstPlacement = configuredFloat;
  if (inContainer || !isStandalone) {
    typstPlacement = "none";
  } else if ((configuredFloat === "auto" || configuredFloat === "top") && charsSinceH1 < 1100) {
    typstPlacement = "bottom";
  }

  return {
    widthMm,
    widthPct,
    heightMm,
    typstWidth,
    configuredFloat,
    typstPlacement,
    isAutoWidth,
    heightClamped,
    pageTextWidthMm: textW,
  };
}

/**
 * Evaluate equivalent print DPI and extreme aspect ratio health for a figure.
 */
export function evaluateFigureHealth(dims, widthMm) {
  if (!dims || !dims.widthPx || !dims.heightPx) {
    return { level: "unknown", dpi: null, isVector: false, label: "待关联附件", advice: null, aspectWarn: null };
  }
  if (dims.isVector) {
    return { level: "ok", dpi: null, isVector: true, label: "矢量清晰", advice: null, aspectWarn: null };
  }
  const dpi = Math.round(dims.widthPx / (Math.max(10, widthMm) / 25.4));
  let aspectWarn = null;
  if (dims.aspectRatio > 4.5) aspectWarn = "图片过宽扁，建议核对文字清晰度";
  else if (dims.aspectRatio < 0.3) aspectWarn = "图片过细长，建议裁剪或分段排版";

  if (dpi < 120) {
    return {
      level: "error",
      dpi,
      isVector: false,
      label: `${dpi} DPI · 偏糊`,
      advice: "等效打印分辨率低于 120 DPI，建议调小宽度或替换为更高清原图",
      aspectWarn,
    };
  }
  if (dpi < 200) {
    return {
      level: "warn",
      dpi,
      isVector: false,
      label: `${dpi} DPI · 偏低`,
      advice: "等效打印分辨率略低（推荐 ≥ 200 DPI），可适当缩小宽度或更换高清图",
      aspectWarn,
    };
  }
  return {
    level: aspectWarn ? "warn" : "ok",
    dpi,
    isVector: false,
    label: `${dpi} DPI · 清晰`,
    advice: aspectWarn,
    aspectWarn,
  };
}

function normalizeAttachmentsLookup(attachmentsMapOrList) {
  const map = new Map();
  if (!attachmentsMapOrList) return map;
  const entries = attachmentsMapOrList instanceof Map
    ? [...attachmentsMapOrList.entries()]
    : Array.isArray(attachmentsMapOrList)
      ? attachmentsMapOrList.map((a) => [String(a?.name || "").toLowerCase(), a])
      : [];

  for (const [k, att] of entries) {
    if (!att || (!att.mime && att.ext !== "svg")) continue;
    const key = String(k || att.name || "").toLowerCase();
    if (!key) continue;
    if (!att.dims && att.bytes) {
      att.dims = probeImageDimensions(att.bytes, att.ext);
    }
    map.set(key, att);
  }
  return map;
}

/**
 * Compute equal-height / column-grid dimensions for a multi-image group.
 */
export function computeGroupLayoutMetrics({
  docType = "thesis",
  items = [],
  groupEntry = {},
  defaults = DEFAULT_FIGURE_CONFIG,
  charsSinceH1 = 9999,
  inContainer = false,
}) {
  const page = getPageMetrics(docType);
  const textW = page.textWidthMm;
  const effDefaults = { ...DEFAULT_FIGURE_CONFIG, ...(defaults || {}) };
  const mode = groupEntry.mode === "side-by-side" ? "side-by-side" : "subfigure";
  const cols = groupEntry.cols === 3 ? 3 : groupEntry.cols === 2 ? 2 : (items.length === 3 ? 3 : 2);
  const gutterMm = 4;
  const defaultGroupWidthPct = cols >= 3 ? 100 : 96;

  let groupWidthMm = (defaultGroupWidthPct / 100) * textW;
  let isAutoWidth = true;
  if (groupEntry.width) {
    const parsedMm = parseLengthToMm(groupEntry.width, textW, "%");
    if (parsedMm) {
      groupWidthMm = Math.min(textW, Math.max(40, parsedMm));
      isAutoWidth = false;
    }
  }
  const groupWidthPct = Math.round((groupWidthMm / textW) * 1000) / 10;
  const alignHeight = groupEntry.alignHeight !== undefined ? Boolean(groupEntry.alignHeight) : Boolean(effDefaults.alignHeight);

  const rowChunks = [];
  for (let i = 0; i < items.length; i += cols) {
    rowChunks.push(items.slice(i, i + cols));
  }
  const rowMaxH = rowChunks.length > 1
    ? Math.min(Math.max(35, effDefaults.maxHeightMm), 78)
    : Math.min(200, Math.max(35, effDefaults.maxHeightMm));

  const rows = [];
  const itemMetrics = [];
  for (const row of rowChunks) {
    const k = row.length;
    const availImgW = Math.max(30, groupWidthMm - Math.max(0, k - 1) * gutterMm);
    const allHaveDims = row.every((it) => it?.dims && it.dims.aspectRatio > 0);
    const rowOut = [];

    if (alignHeight && allHaveDims) {
      const sumR = row.reduce((acc, it) => acc + it.dims.aspectRatio, 0);
      let rowH = availImgW / sumR;
      if (rowH > rowMaxH) rowH = rowMaxH;
      for (const it of row) {
        const wMm = Math.max(18, rowH * it.dims.aspectRatio);
        const hMm = rowH;
        const m = {
          widthMm: Math.round(wMm * 100) / 100,
          heightMm: Math.round(hMm * 10) / 10,
          widthPctOfRow: Math.round((wMm / groupWidthMm) * 1000) / 10,
          typstWidth: `${wMm.toFixed(2)}mm`,
          health: evaluateFigureHealth(it.dims, wMm),
        };
        rowOut.push(m);
        itemMetrics.push(m);
      }
    } else {
      const colW = Math.max(18, availImgW / Math.max(1, k));
      for (const it of row) {
        let wMm = colW;
        let hMm = null;
        if (it?.dims && it.dims.aspectRatio > 0) {
          hMm = wMm / it.dims.aspectRatio;
          if (hMm > rowMaxH) {
            hMm = rowMaxH;
            wMm = Math.max(18, hMm * it.dims.aspectRatio);
          }
          hMm = Math.round(hMm * 10) / 10;
        }
        const m = {
          widthMm: Math.round(wMm * 100) / 100,
          heightMm: hMm,
          widthPctOfRow: Math.round((wMm / groupWidthMm) * 1000) / 10,
          typstWidth: `${wMm.toFixed(2)}mm`,
          health: evaluateFigureHealth(it?.dims || null, wMm),
        };
        rowOut.push(m);
        itemMetrics.push(m);
      }
    }
    rows.push(rowOut);
  }

  const configuredFloat = normalizeFloatMode(groupEntry.float) || normalizeFloatMode(effDefaults.float) || "auto";
  let typstPlacement = configuredFloat;
  if (inContainer) {
    typstPlacement = "none";
  } else if ((configuredFloat === "auto" || configuredFloat === "top") && charsSinceH1 < 1100) {
    typstPlacement = "bottom";
  }

  return {
    mode,
    cols,
    gutterMm,
    groupWidthMm,
    groupWidthPct,
    isAutoWidth,
    alignHeight,
    configuredFloat,
    typstPlacement,
    rows,
    itemMetrics,
  };
}

/**
 * Extract all dynamic figure references (`[](#fig-xxx)` and `@fig-xxx`) from Markdown prose.
 */
export function extractFigureReferences(source) {
  const loc = locateFrontmatter(source);
  const body = loc.bodyText;
  const lineOffset = loc.hasFrontmatter ? loc.startLineCount : 0;
  const lines = body.split(/\r?\n/);
  const refs = [];

  let inFence = false;
  let fenceChar = "";
  let fenceLen = 0;

  for (let i = 0; i < lines.length; i++) {
    const ln = lines[i];
    const fm = ln.match(/^\s{0,3}(`{3,}|~{3,})/);
    if (fm) {
      const ch = fm[1][0];
      if (!inFence) {
        inFence = true; fenceChar = ch; fenceLen = fm[1].length;
      } else if (ch === fenceChar && fm[1].length >= fenceLen && /^\s*$/.test(ln.slice(fm[0].length))) {
        inFence = false;
      }
      continue;
    }
    if (inFence || /^(?:\t| {4})/.test(ln)) continue;

    // Strip inline code spans while preserving character positions isn't needed for line numbers, just strip code spans
    const cleaned = ln.replace(/`[^`]*`/g, " ");
    const lineNum = lineOffset + i + 1;

    const linkRe = /\[([^\]]*)\]\(#(fig-[A-Za-z0-9_-]+)\)/gi;
    let m;
    while ((m = linkRe.exec(cleaned)) !== null) {
      const linkText = m[1].trim();
      if (!linkText || /^(?:图|fig\.?)$/i.test(linkText)) {
        refs.push({ id: normalizeFigureId(m[2]), line: lineNum, raw: m[0] });
      }
    }

    const atRe = /(^|[^A-Za-z0-9_.\[@\\])@(fig-[A-Za-z0-9_-]+)/g;
    while ((m = atRe.exec(cleaned)) !== null) {
      refs.push({ id: normalizeFigureId(m[2]), line: lineNum, raw: `@${m[2]}` });
    }
  }

  return refs;
}

/**
 * Extract all figures, multi-image groups, dynamic reference targets, and DPI health from Markdown source.
 */
export function extractDocumentFigures(source, docType = "thesis", attachmentsMapOrList = null) {
  const loc = locateFrontmatter(source);
  const { defaults, hasCustomDefaults, entries } = parseFigureFrontmatter(source);
  const attLookup = normalizeAttachmentsLookup(attachmentsMapOrList);

  const overrideMap = new Map();
  const groupEntries = [];
  for (const entry of entries) {
    if (Array.isArray(entry.group) && entry.group.length >= 2) {
      groupEntries.push(entry);
      continue;
    }
    if (!entry.src) continue;
    const { figKey } = splitFigureKey(entry.src);
    if (figKey) overrideMap.set(figKey, entry);
  }

  const md = new MarkdownIt("commonmark", { html: true }).enable("table").enable("strikethrough");
  const tokens = md.parse(loc.bodyText, {});
  const lineOffset = loc.hasFrontmatter ? loc.startLineCount : 0;

  const fullSupport = isFullFigureDocType(docType);
  const figures = [];
  const byKey = new Map();
  const occCount = new Map();

  let area = fullSupport ? null : "body";
  let chapterNum = 0;
  let appendixNum = 0;
  let inAppendix = false;
  let chapterKey = "front";
  let chapterTitle = "正文前";
  let charsSinceH1 = 9999;
  let blockquoteDepth = 0;
  let listDepth = 0;
  let inTable = false;
  let currentParaLine = 1;
  let paraBlockIndex = 0;

  for (let i = 0; i < tokens.length; i++) {
    const t = tokens[i];
    if (t.map) currentParaLine = lineOffset + t.map[0] + 1;

    if (t.type === "blockquote_open") {
      if (blockquoteDepth === 0 && listDepth === 0 && !inTable) paraBlockIndex++;
      blockquoteDepth++;
      continue;
    }
    if (t.type === "blockquote_close") { blockquoteDepth = Math.max(0, blockquoteDepth - 1); continue; }
    if (t.type === "bullet_list_open" || t.type === "ordered_list_open") {
      if (blockquoteDepth === 0 && listDepth === 0 && !inTable) paraBlockIndex++;
      listDepth++;
      continue;
    }
    if (t.type === "bullet_list_close" || t.type === "ordered_list_close") { listDepth = Math.max(0, listDepth - 1); continue; }
    if (t.type === "table_open") { paraBlockIndex++; inTable = true; charsSinceH1 += 200; continue; }
    if (t.type === "table_close") { inTable = false; continue; }
    if (t.type === "fence" || t.type === "code_block" || t.type === "hr") {
      paraBlockIndex++;
      if (t.type !== "hr") charsSinceH1 += 200;
      continue;
    }

    if (t.type === "heading_open") {
      paraBlockIndex++;
      const lvl = parseInt(t.tag.slice(1), 10);
      const htext = (tokens[i + 1]?.content || "").trim();
      if (lvl === 1 && fullSupport) {
        area = docType === "practice_report" ? practiceReportSectionName(htext) : sectionName(htext);
        if (area === "appendix") {
          inAppendix = true;
          appendixNum++;
          charsSinceH1 = 0;
          const stripped = htext.replace(/^\s*附录(?:\s*[：:]\s*|\s+|$)/, "").trim();
          chapterKey = `appendix-${appendixNum}`;
          chapterTitle = `附录 ${appendixNum}${stripped ? " " + stripped : ""}`;
        } else if (area === "body") {
          chapterNum++;
          charsSinceH1 = 0;
          chapterKey = `ch-${chapterNum}`;
          chapterTitle = `第 ${chapterNum} 章 ${htext}`;
        } else {
          chapterKey = area;
          chapterTitle = htext || area;
        }
      }
      i += 2;
      continue;
    }

    if (t.type === "paragraph_open") {
      if (blockquoteDepth === 0 && listDepth === 0 && !inTable) {
        paraBlockIndex++;
      }
      continue;
    }

    if (t.type === "inline") {
      const children = t.children || [];
      const standalone =
        children.length === 1 &&
        children[0].type === "image" &&
        blockquoteDepth === 0 &&
        listDepth === 0 &&
        !inTable;

      let hasImage = false;
      for (const ch of children) {
        if (ch.type !== "image") continue;
        hasImage = true;
        const src = ch.attrGet("src") || "";
        const alt = (ch.content || (ch.children || []).map((c) => c.content || "").join("")).trim();
        const rawKey = figureUriKey(src) || src.trim().toLowerCase();
        const occ = (occCount.get(rawKey) || 0) + 1;
        occCount.set(rawKey, occ);
        const figKey = occ === 1 ? rawKey : `${rawKey}#${occ}`;

        const att = attLookup.get(figureUriKey(src)) || null;
        const dims = att?.dims || null;
        const override = overrideMap.get(figKey) || null;
        const inContainer = blockquoteDepth > 0 || listDepth > 0 || inTable;
        const metrics = computeFigureMetrics({
          docType,
          dims,
          defaults,
          override,
          charsSinceH1,
          inContainer,
          isStandalone: standalone,
        });
        const health = evaluateFigureHealth(dims, metrics.widthMm);
        const isCustomized = Boolean(override && (override.width || override.maxHeight || override.float || override.id));

        const item = {
          index: figures.length,
          figKey,
          baseKey: rawKey,
          occurrence: occ,
          src,
          alt,
          line: currentParaLine,
          paraBlockIndex,
          chapterKey,
          chapterTitle,
          chapterNum,
          appendixNum,
          inAppendix,
          charsSinceH1,
          figNumber: "",
          parentNumber: null,
          subLetter: null,
          groupKey: null,
          groupMode: null,
          isStandalone: standalone,
          inContainer,
          canGroupWithNext: false,
          nextFigKey: null,
          dims,
          override,
          id: override?.id ? normalizeFigureId(override.id) : "",
          isCustomized,
          metrics,
          health,
          linked: Boolean(att),
          dataUrl: att?.dataUrl || "",
        };
        figures.push(item);
        byKey.set(figKey, item);
      }

      if (!hasImage) {
        charsSinceH1 += (t.content || "").trim().length;
      }
    }
  }

  // Match contiguous standalone figure groups (only in thesis & practice_report)
  const groups = [];
  const groupByFirstKey = new Map();
  const groupByAnyKey = new Map();
  const detachedGroups = [];

  if (fullSupport && groupEntries.length) {
    for (const gEntry of groupEntries) {
      const targetKeys = gEntry.group.map((g) => splitFigureKey(g).figKey);
      let matchedStart = -1;
      for (let start = 0; start <= figures.length - targetKeys.length; start++) {
        let ok = true;
        for (let k = 0; k < targetKeys.length; k++) {
          const cand = figures[start + k];
          if (!cand || cand.groupKey || !cand.isStandalone || cand.figKey !== targetKeys[k]) {
            ok = false;
            break;
          }
          if (k > 0) {
            const prev = figures[start + k - 1];
            if (cand.paraBlockIndex !== prev.paraBlockIndex + 1 || cand.chapterKey !== prev.chapterKey) {
              ok = false;
              break;
            }
          }
        }
        if (ok) {
          matchedStart = start;
          break;
        }
      }

      if (matchedStart < 0) {
        detachedGroups.push(gEntry);
        continue;
      }

      const items = figures.slice(matchedStart, matchedStart + targetKeys.length);
      const groupKey = items[0].figKey;
      const gMetrics = computeGroupLayoutMetrics({
        docType,
        items,
        groupEntry: gEntry,
        defaults,
        charsSinceH1: items[0].charsSinceH1,
        inContainer: items[0].inContainer,
      });

      const subIds = Array.isArray(gEntry.subIds)
        ? gEntry.subIds.map((s) => (s ? normalizeFigureId(s) : ""))
        : [];
      const groupObj = {
        groupKey,
        entry: gEntry,
        items,
        keys: items.map((it) => it.figKey),
        mode: gMetrics.mode,
        cols: gMetrics.cols,
        caption: gEntry.caption || "",
        id: gEntry.id ? normalizeFigureId(gEntry.id) : "",
        subIds,
        metrics: gMetrics,
        chapterKey: items[0].chapterKey,
        chapterTitle: items[0].chapterTitle,
        line: items[0].line,
        groupNumber: "",
      };

      items.forEach((it, idx) => {
        it.groupKey = groupKey;
        it.groupMode = gMetrics.mode;
        it.subLetter = String.fromCharCode(97 + idx);
        it.groupItemMetrics = gMetrics.itemMetrics[idx];
        it.health = gMetrics.itemMetrics[idx].health;
        if (subIds[idx]) it.id = subIds[idx];
        groupByAnyKey.set(it.figKey, groupObj);
      });

      groups.push(groupObj);
      groupByFirstKey.set(groupKey, groupObj);
    }
  }

  // Assign chapter figure numbers & adjacency flags
  let curChapterKey = null;
  let figInChapter = 0;
  const refTargets = new Map();

  for (let i = 0; i < figures.length; i++) {
    const fig = figures[i];
    if (fig.chapterKey !== curChapterKey) {
      curChapterKey = fig.chapterKey;
      figInChapter = 0;
    }

    if (fig.groupKey) {
      const grp = groupByAnyKey.get(fig.figKey);
      if (grp.mode === "subfigure") {
        if (grp.items[0].figKey === fig.figKey) {
          figInChapter++;
          const numStr = fullSupport
            ? fig.inAppendix
              ? `图 附录${fig.appendixNum}-${figInChapter}`
              : `图 ${fig.chapterNum}-${figInChapter}`
            : `图 ${i + 1}`;
          grp.groupNumber = numStr;
          if (grp.id) {
            refTargets.set(grp.id, {
              id: grp.id,
              displayLabel: numStr,
              targetType: "subfigure-parent",
              figKey: grp.groupKey,
              line: grp.line,
            });
          }
          grp.items.forEach((member, idx) => {
            member.parentNumber = numStr;
            member.figNumber = `${numStr}(${member.subLetter})`;
            const sid = grp.subIds[idx];
            if (sid) {
              refTargets.set(sid, {
                id: sid,
                displayLabel: member.figNumber,
                targetType: "subfigure-child",
                figKey: member.figKey,
                line: member.line,
              });
            }
          });
        }
      } else {
        figInChapter++;
        const numStr = fullSupport
          ? fig.inAppendix
            ? `图 附录${fig.appendixNum}-${figInChapter}`
            : `图 ${fig.chapterNum}-${figInChapter}`
          : `图 ${i + 1}`;
        fig.figNumber = numStr;
        if (grp.items[0].figKey === fig.figKey) {
          grp.groupNumber = numStr;
        } else {
          grp.groupNumber = `${grp.items[0].figNumber}、${numStr}`;
        }
        if (fig.id) {
          refTargets.set(fig.id, {
            id: fig.id,
            displayLabel: numStr,
            targetType: "side-by-side-child",
            figKey: fig.figKey,
            line: fig.line,
          });
        }
      }
    } else {
      figInChapter++;
      const numStr = fullSupport
        ? fig.inAppendix
          ? `图 附录${fig.appendixNum}-${figInChapter}`
          : `图 ${fig.chapterNum}-${figInChapter}`
        : `图 ${i + 1}`;
      fig.figNumber = numStr;
      if (fig.id) {
        refTargets.set(fig.id, {
          id: fig.id,
          displayLabel: numStr,
          targetType: "single",
          figKey: fig.figKey,
          line: fig.line,
        });
      }
      const next = figures[i + 1];
      if (
        fullSupport &&
        fig.isStandalone &&
        next &&
        next.isStandalone &&
        !next.groupKey &&
        next.paraBlockIndex === fig.paraBlockIndex + 1 &&
        next.chapterKey === fig.chapterKey
      ) {
        fig.canGroupWithNext = true;
        fig.nextFigKey = next.figKey;
      }
    }
  }

  let linked = 0;
  let missing = 0;
  let customized = 0;
  let warnCount = 0;
  let errorCount = 0;
  for (const fig of figures) {
    if (fig.linked) linked++;
    else missing++;
    if (fig.isCustomized || fig.groupKey) customized++;
    if (fig.health.level === "warn") warnCount++;
    else if (fig.health.level === "error") errorCount++;
  }

  return {
    defaults,
    hasCustomDefaults,
    entries,
    figures,
    byKey,
    groups,
    groupByFirstKey,
    groupByAnyKey,
    detachedGroups,
    refTargets,
    stats: {
      total: figures.length,
      linked,
      missing,
      customized,
      groupCount: groups.length,
      warnCount,
      errorCount,
    },
  };
}
