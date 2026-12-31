import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import { SCHOOL_FONT_FAMILIES } from "../lib/compilerCore.js";

const FONT_EXT_RE = /\.(ttf|otf|ttc)$/i;

const CORE_FAMILY_ALIASES = new Map([
  ["SimSun", ["simsun", "宋体", "nsimsun", "新宋体"]],
  ["SimHei", ["simhei", "黑体"]],
  ["KaiTi", ["kaiti", "楷体", "kaiti_gb2312", "楷体_gb2312"]],
  ["FangSong", ["fangsong", "仿宋", "fangsong_gb2312", "仿宋_gb2312"]],
  ["Times New Roman", ["times new roman"]],
  ["Courier New", ["courier new"]],
]);

const OPTIONAL_FAMILY_ALIASES = new Map([
  ["STZhongsong", ["stzhongsong", "华文中宋"]],
  ["Calibri", ["calibri"]],
  ["STXingkai", ["stxingkai", "华文行楷"]],
  [
    "FZXiaoBiaoSong-B05S",
    ["fzxbs", "fzxbsjw", "fzxiaobiaosong-b05s", "fzxiaobiaosong", "方正小标宋简体", "方正小标宋"],
  ],
  ["Microsoft YaHei", ["microsoft yahei", "microsoft yahei ui", "微软雅黑"]],
]);

const ALIAS_TO_CANONICAL = new Map();
for (const [canon, aliases] of CORE_FAMILY_ALIASES.entries()) {
  ALIAS_TO_CANONICAL.set(canon.toLowerCase(), canon);
  for (const a of aliases) ALIAS_TO_CANONICAL.set(a.toLowerCase(), canon);
}
for (const [canon, aliases] of OPTIONAL_FAMILY_ALIASES.entries()) {
  ALIAS_TO_CANONICAL.set(canon.toLowerCase(), canon);
  for (const a of aliases) ALIAS_TO_CANONICAL.set(a.toLowerCase(), canon);
}

function normalizeName(s) {
  return String(s || "")
    .replace(/\0/g, "")
    .replace(/\s+/g, " ")
    .trim()
    .toLowerCase();
}

function decodeUtf16BE(buf) {
  const len = buf.length - (buf.length % 2);
  let out = "";
  for (let i = 0; i < len; i += 2) {
    out += String.fromCharCode((buf[i] << 8) | buf[i + 1]);
  }
  return out;
}

function readExact(fd, buffer, offset, length, position) {
  let total = 0;
  while (total < length) {
    const n = fs.readSync(fd, buffer, offset + total, length - total, position + total);
    if (n <= 0) break;
    total += n;
  }
  return total;
}

function readFaceFamilyNames(fd, faceOffset, fileSize) {
  const names = new Set();
  if (faceOffset + 12 > fileSize) return names;

  const header = Buffer.allocUnsafe(12);
  if (readExact(fd, header, 0, 12, faceOffset) < 12) return names;
  const numTables = header.readUInt16BE(4);
  if (numTables === 0 || numTables > 100) return names;

  const dirLen = numTables * 16;
  if (faceOffset + 12 + dirLen > fileSize) return names;
  const dir = Buffer.allocUnsafe(dirLen);
  if (readExact(fd, dir, 0, dirLen, faceOffset + 12) < dirLen) return names;

  let nameOffset = 0;
  let nameLength = 0;
  for (let i = 0; i < numTables; i++) {
    const base = i * 16;
    const tag = dir.toString("ascii", base, base + 4);
    if (tag === "name") {
      nameOffset = dir.readUInt32BE(base + 8);
      nameLength = dir.readUInt32BE(base + 12);
      break;
    }
  }
  if (!nameOffset || nameLength < 6 || nameOffset + 6 > fileSize) return names;

  const clampedLen = Math.min(nameLength, fileSize - nameOffset, 1024 * 1024);
  const nameBuf = Buffer.allocUnsafe(clampedLen);
  if (readExact(fd, nameBuf, 0, clampedLen, nameOffset) < 6) return names;

  const count = nameBuf.readUInt16BE(2);
  const stringOffset = nameBuf.readUInt16BE(4);
  if (6 + count * 12 > clampedLen) return names;

  for (let i = 0; i < count; i++) {
    const rec = 6 + i * 12;
    const platformID = nameBuf.readUInt16BE(rec);
    const encodingID = nameBuf.readUInt16BE(rec + 2);
    const nameID = nameBuf.readUInt16BE(rec + 6);
    if (nameID !== 1 && nameID !== 4 && nameID !== 16) continue;
    const length = nameBuf.readUInt16BE(rec + 8);
    const offset = nameBuf.readUInt16BE(rec + 10);
    const start = stringOffset + offset;
    const end = start + length;
    if (length === 0 || start < stringOffset || end > clampedLen) continue;

    let decoded = "";
    if (platformID === 3 || platformID === 0) {
      decoded = decodeUtf16BE(nameBuf.subarray(start, end));
    } else if (platformID === 1 && encodingID === 0) {
      decoded = nameBuf.subarray(start, end).toString("latin1");
    } else {
      continue;
    }
    const norm = normalizeName(decoded);
    if (norm) names.add({ nameID, value: norm });
  }
  return names;
}

export function readFontFamiliesFromFile(filePath) {
  const matched = new Set();
  let fd = -1;
  try {
    const stat = fs.statSync(filePath);
    if (!stat.isFile() || stat.size < 16) return matched;
    fd = fs.openSync(filePath, "r");

    const magicBuf = Buffer.allocUnsafe(12);
    if (readExact(fd, magicBuf, 0, 12, 0) < 12) return matched;

    const magic = magicBuf.toString("ascii", 0, 4);
    const faceOffsets = [];
    if (magic === "ttcf") {
      const numFonts = magicBuf.readUInt32BE(8);
      if (numFonts === 0 || numFonts > 256) return matched;
      const offsetsBuf = Buffer.allocUnsafe(numFonts * 4);
      if (readExact(fd, offsetsBuf, 0, numFonts * 4, 12) < numFonts * 4) return matched;
      for (let i = 0; i < numFonts; i++) {
        faceOffsets.push(offsetsBuf.readUInt32BE(i * 4));
      }
    } else {
      faceOffsets.push(0);
    }

    for (const offset of faceOffsets) {
      const entries = readFaceFamilyNames(fd, offset, stat.size);
      for (const { nameID, value } of entries) {
        if (nameID === 1 || nameID === 16) {
          const canon = ALIAS_TO_CANONICAL.get(value);
          if (canon) matched.add(canon);
        } else if (nameID === 4) {
          const direct = ALIAS_TO_CANONICAL.get(value);
          if (direct) {
            matched.add(direct);
          } else {
            const stripped = value
              .replace(/\s+(regular|bold|italic|bold italic|oblique|medium|semibold|demibold|light|thin|black|normal)$/i, "")
              .trim();
            const canon = ALIAS_TO_CANONICAL.get(stripped);
            if (canon) matched.add(canon);
          }
        }
      }
    }
  } catch {
    return matched;
  } finally {
    if (fd >= 0) {
      try {
        fs.closeSync(fd);
      } catch {}
    }
  }
  return matched;
}

export function getDefaultSystemFontDirs() {
  const dirs = [];
  if (process.platform === "win32") {
    const winDir = process.env.WINDIR || process.env.SystemRoot || "C:\\Windows";
    dirs.push(path.join(winDir, "Fonts"));
    if (process.env.LOCALAPPDATA) {
      dirs.push(path.join(process.env.LOCALAPPDATA, "Microsoft", "Windows", "Fonts"));
    }
  } else if (process.platform === "darwin") {
    dirs.push(
      "/System/Library/Fonts",
      "/Library/Fonts",
      path.join(os.homedir(), "Library", "Fonts")
    );
  } else {
    dirs.push(
      "/usr/share/fonts",
      "/usr/local/share/fonts",
      path.join(os.homedir(), ".local", "share", "fonts"),
      path.join(os.homedir(), ".fonts")
    );
  }
  return dirs;
}

function collectFontFiles(dir, maxDepth, outSet, depth = 0) {
  if (depth > maxDepth) return;
  let entries;
  try {
    entries = fs.readdirSync(dir, { withFileTypes: true });
  } catch {
    return;
  }
  for (const ent of entries) {
    const full = path.join(dir, ent.name);
    if (ent.isDirectory()) {
      collectFontFiles(full, maxDepth, outSet, depth + 1);
    } else if (ent.isFile() && FONT_EXT_RE.test(ent.name)) {
      outSet.add(path.resolve(full));
    }
  }
}

export function scanSchoolFonts({
  useSystemFonts = true,
  extraFontDirs = [],
  includeOptional = true,
} = {}) {
  const rawDirs = [];
  if (useSystemFonts) rawDirs.push(...getDefaultSystemFontDirs());
  for (const d of extraFontDirs) {
    if (d) rawDirs.push(path.resolve(d));
  }

  const searchedDirs = [];
  const seenDirs = new Set();
  const candidateFiles = new Set();
  for (const dir of rawDirs) {
    const normDir = path.resolve(dir);
    const key = process.platform === "win32" ? normDir.toLowerCase() : normDir;
    if (seenDirs.has(key)) continue;
    seenDirs.add(key);
    if (!fs.existsSync(normDir)) continue;
    searchedDirs.push(normDir);
    collectFontFiles(normDir, 3, candidateFiles);
  }

  const foundFamilies = new Set();
  const loadedFiles = [];
  const buffers = [];

  for (const filePath of candidateFiles) {
    const families = readFontFamiliesFromFile(filePath);
    if (!families.size) continue;
    let shouldLoad = false;
    for (const fam of families) {
      if (CORE_FAMILY_ALIASES.has(fam) || (includeOptional && OPTIONAL_FAMILY_ALIASES.has(fam))) {
        shouldLoad = true;
        foundFamilies.add(fam);
      }
    }
    if (!shouldLoad) continue;
    const raw = fs.readFileSync(filePath);
    buffers.push(new Uint8Array(raw.buffer, raw.byteOffset, raw.byteLength));
    loadedFiles.push(filePath);
  }

  const missingFamilies = SCHOOL_FONT_FAMILIES.filter((f) => !foundFamilies.has(f));
  return {
    buffers,
    foundFamilies: [...foundFamilies].sort(),
    missingFamilies,
    loadedFiles,
    searchedDirs,
    hasZhongsong: foundFamilies.has("STZhongsong"),
    hasCalibri: foundFamilies.has("Calibri"),
    hasXingkai: foundFamilies.has("STXingkai"),
    hasFzxbs: foundFamilies.has("FZXiaoBiaoSong-B05S"),
    hasYahei: foundFamilies.has("Microsoft YaHei"),
  };
}
