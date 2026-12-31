import fs from "node:fs";
import os from "node:os";
import path from "node:path";
import vm from "node:vm";
import { fileURLToPath, pathToFileURL } from "node:url";

export const DEFAULT_BASE_URL = "https://sztuopenhardware.github.io/sztu-md2pdf/";

const BASE_OPEN_FONT_FILES = [
  "DejaVuSansMono.ttf",
  "NewCMMath-Regular.otf",
  "NewCMMath-Bold.otf",
];

const READING_FONT_FILES = ["NotoSerifSC.ttf", "NotoSerifSC-Bold.ttf"];
const POSTER_FONT_FILES = ["MiSans-Regular.ttf", "MiSans-Bold.ttf"];

let tex2typstLoaded = false;
let typstBundleLoaded = null;

export function getDefaultCacheDir() {
  if (process.platform === "win32") {
    const base = process.env.LOCALAPPDATA || path.join(os.homedir(), "AppData", "Local");
    return path.join(base, "sztu-md2pdf");
  }
  if (process.platform === "darwin") {
    return path.join(os.homedir(), "Library", "Caches", "sztu-md2pdf");
  }
  const base = process.env.XDG_CACHE_HOME || path.join(os.homedir(), ".cache");
  return path.join(base, "sztu-md2pdf");
}

export function detectLocalDocsDir(explicitDir) {
  if (explicitDir) {
    const resolved = path.resolve(explicitDir);
    if (!fs.existsSync(path.join(resolved, "assets", "version.json"))) {
      throw new Error(`指定的 --local-docs 目录无效（缺少 assets/version.json）：${resolved}`);
    }
    return resolved;
  }
  try {
    const scriptDir = path.dirname(fileURLToPath(import.meta.url));
    const candidate = path.resolve(scriptDir, "..");
    if (
      fs.existsSync(path.join(candidate, "assets", "version.json")) &&
      fs.existsSync(path.join(candidate, "vendor", "typst_ts_web_compiler_bg.wasm"))
    ) {
      return candidate;
    }
  } catch {
    // Ignore and fall back to remote cache mode
  }
  return null;
}

function ensureDir(dir) {
  fs.mkdirSync(dir, { recursive: true });
}

function ensureCachePackageJson(cacheDir) {
  ensureDir(cacheDir);
  const pkgPath = path.join(cacheDir, "package.json");
  if (!fs.existsSync(pkgPath)) {
    fs.writeFileSync(pkgPath, '{\n  "type": "module"\n}\n', "utf-8");
  }
}

function readJsonSafe(filePath, fallback = null) {
  try {
    if (!fs.existsSync(filePath)) return fallback;
    return JSON.parse(fs.readFileSync(filePath, "utf-8"));
  } catch {
    return fallback;
  }
}

function writeFileAtomic(dest, data) {
  ensureDir(path.dirname(dest));
  const tmp = `${dest}.${process.pid}.${Date.now()}.tmp`;
  fs.writeFileSync(tmp, data);
  fs.renameSync(tmp, dest);
}

function normalizeBaseUrl(url) {
  const s = String(url || DEFAULT_BASE_URL).trim();
  return s.endsWith("/") ? s : `${s}/`;
}

async function fetchUrlBytes(url, timeoutMs = 60000) {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  try {
    const res = await fetch(url, {
      signal: controller.signal,
      headers: { "User-Agent": "sztu-md2pdf-cli" },
    });
    if (!res.ok) {
      throw new Error(`HTTP ${res.status} (${url})`);
    }
    const ab = await res.arrayBuffer();
    return new Uint8Array(ab);
  } finally {
    clearTimeout(timer);
  }
}

export class AssetStore {
  constructor({ baseUrl = DEFAULT_BASE_URL, localDocsDir = null, cacheDir = getDefaultCacheDir(), offline = false, log = () => {} } = {}) {
    this.baseUrl = normalizeBaseUrl(baseUrl);
    this.localDocsDir = detectLocalDocsDir(localDocsDir);
    this.cacheDir = path.resolve(cacheDir);
    this.offline = Boolean(offline);
    this.log = log;
    this.manifest = null;
    this.statePath = path.join(this.cacheDir, "manifest-state.json");
    this.state = { assets: {} };
    if (!this.localDocsDir) {
      ensureCachePackageJson(this.cacheDir);
      this.state = readJsonSafe(this.statePath, { assets: {} }) || { assets: {} };
      if (!this.state.assets || typeof this.state.assets !== "object") {
        this.state.assets = {};
      }
    }
  }

  describeSource() {
    return this.localDocsDir ? `local:${this.localDocsDir}` : `cache:${this.cacheDir} (${this.baseUrl})`;
  }

  saveState() {
    if (this.localDocsDir) return;
    writeFileAtomic(this.statePath, JSON.stringify(this.state, null, 2) + "\n");
  }

  async getManifest() {
    if (this.manifest) return this.manifest;
    if (this.localDocsDir) {
      const p = path.join(this.localDocsDir, "assets", "version.json");
      this.manifest = readJsonSafe(p, { build: "", assets: {} }) || { build: "", assets: {} };
      return this.manifest;
    }

    const cachedPath = path.join(this.cacheDir, "assets", "version.json");
    if (this.offline) {
      const cached = readJsonSafe(cachedPath);
      if (!cached) {
        throw new Error(`离线模式下未找到缓存的 assets/version.json：${cachedPath}`);
      }
      this.manifest = cached;
      return this.manifest;
    }

    const url = `${this.baseUrl}assets/version.json`;
    try {
      const bytes = await fetchUrlBytes(url, 15000);
      const parsed = JSON.parse(new TextDecoder("utf-8").decode(bytes));
      writeFileAtomic(cachedPath, bytes);
      this.manifest = parsed;
      return this.manifest;
    } catch (err) {
      const cached = readJsonSafe(cachedPath);
      if (cached) {
        this.log(`警告：拉取 version.json 失败（${err.message}），回退使用本地缓存版本。`);
        this.manifest = cached;
        return this.manifest;
      }
      throw new Error(`无法拉取资源清单 ${url}：${err.message}`);
    }
  }

  async getBytes(relPath, { mutableAssetKey = null, label = relPath } = {}) {
    if (this.localDocsDir) {
      const full = path.join(this.localDocsDir, relPath);
      if (!fs.existsSync(full)) {
        throw new Error(`本地资源缺失：${full}`);
      }
      const buf = fs.readFileSync(full);
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }

    const cachedPath = path.join(this.cacheDir, relPath);
    const hasCached = fs.existsSync(cachedPath) && fs.statSync(cachedPath).size > 0;

    let remoteHash = null;
    if (mutableAssetKey) {
      const manifest = await this.getManifest();
      remoteHash = manifest?.assets?.[mutableAssetKey] || null;
      const localHash = this.state.assets?.[mutableAssetKey] || null;
      if (hasCached && (!remoteHash || localHash === remoteHash)) {
        const buf = fs.readFileSync(cachedPath);
        return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
      }
    } else if (hasCached) {
      const buf = fs.readFileSync(cachedPath);
      return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
    }

    if (this.offline) {
      if (hasCached) {
        const buf = fs.readFileSync(cachedPath);
        return new Uint8Array(buf.buffer, buf.byteOffset, buf.byteLength);
      }
      throw new Error(`离线模式下缺少缓存文件：${cachedPath}（请先联网运行一次以缓存资源）`);
    }

    const verQuery = remoteHash ? `?v=${encodeURIComponent(remoteHash)}` : "";
    const url = `${this.baseUrl}${relPath.replaceAll("\\", "/")}${verQuery}`;
    this.log(`下载资源：${label}`);
    const bytes = await fetchUrlBytes(url);
    writeFileAtomic(cachedPath, bytes);
    if (mutableAssetKey && remoteHash) {
      this.state.assets[mutableAssetKey] = remoteHash;
      this.saveState();
    }
    return bytes;
  }

  async getText(relPath, opts = {}) {
    const bytes = await this.getBytes(relPath, opts);
    return new TextDecoder("utf-8").decode(bytes);
  }

  async getAssetText(relAssetPath) {
    const manifest = await this.getManifest();
    const text = await this.getText(`assets/${relAssetPath}`, {
      mutableAssetKey: relAssetPath,
      label: `assets/${relAssetPath}`,
    });
    return { text, version: manifest?.assets?.[relAssetPath] || null };
  }

  async getAssetBytes(relAssetPath, { mutable = false } = {}) {
    return await this.getBytes(`assets/${relAssetPath}`, {
      mutableAssetKey: mutable ? relAssetPath : null,
      label: `assets/${relAssetPath}`,
    });
  }

  async getFontBuffers(mode, fontPack = "default") {
    const basePromise = Promise.all(
      BASE_OPEN_FONT_FILES.map((fn) => this.getBytes(`fonts/${fn}`, { label: `fonts/${fn}` }))
    );
    if (mode === "reading" && fontPack === "poster") {
      const [poster, base] = await Promise.all([
        Promise.all(POSTER_FONT_FILES.map((fn) => this.getBytes(`fonts/${fn}`, { label: `fonts/${fn}` }))),
        basePromise,
      ]);
      return [...poster, ...base];
    }
    if (mode === "reading") {
      const [reading, base] = await Promise.all([
        Promise.all(READING_FONT_FILES.map((fn) => this.getBytes(`fonts/${fn}`, { label: `fonts/${fn}` }))),
        basePromise,
      ]);
      return [...reading, ...base];
    }
    return await basePromise;
  }

  async ensureTex2Typst() {
    if (tex2typstLoaded && typeof globalThis.tex2typst === "function") return;
    const code = await this.getText("vendor/tex2typst.min.js", { label: "vendor/tex2typst.min.js" });
    globalThis.window = globalThis;
    vm.runInThisContext(code, { filename: "tex2typst.min.js" });
    if (typeof globalThis.tex2typst !== "function") {
      throw new Error("加载 tex2typst 失败：未导出全局 tex2typst 函数。");
    }
    tex2typstLoaded = true;
  }

  async ensureTypstCompileModule() {
    if (typstBundleLoaded) return typstBundleLoaded;
    globalThis.window = globalThis;

    let bundleMjsPath;
    if (this.localDocsDir) {
      const srcBundle = path.join(this.localDocsDir, "vendor", "typst-main.bundle.js");
      if (!fs.existsSync(srcBundle)) {
        throw new Error(`本地资源缺失：${srcBundle}`);
      }
      // Copy to an isolated .mjs cache file so Node always treats it as ESM regardless of parent package.json.
      ensureCachePackageJson(this.cacheDir);
      bundleMjsPath = path.join(this.cacheDir, "vendor", "typst-main.bundle.local.mjs");
      ensureDir(path.dirname(bundleMjsPath));
      const srcStat = fs.statSync(srcBundle);
      const needCopy =
        !fs.existsSync(bundleMjsPath) ||
        fs.statSync(bundleMjsPath).size !== srcStat.size ||
        fs.statSync(bundleMjsPath).mtimeMs < srcStat.mtimeMs;
      if (needCopy) {
        fs.copyFileSync(srcBundle, bundleMjsPath);
      }
    } else {
      ensureCachePackageJson(this.cacheDir);
      const cachedMjs = path.join(this.cacheDir, "vendor", "typst-main.bundle.mjs");
      if (!fs.existsSync(cachedMjs) || fs.statSync(cachedMjs).size === 0) {
        const bytes = await this.getBytes("vendor/typst-main.bundle.js", {
          label: "vendor/typst-main.bundle.js",
        });
        writeFileAtomic(cachedMjs, bytes);
      }
      bundleMjsPath = cachedMjs;
    }

    await import(pathToFileURL(bundleMjsPath).href);
    const compileMod = globalThis.TypstCompileModule;
    if (!compileMod?.createTypstCompiler) {
      throw new Error("加载 Typst WASM 引擎失败：未找到 TypstCompileModule。");
    }
    typstBundleLoaded = compileMod;
    return compileMod;
  }

  async createTypstCompilerInstance(fontBuffers) {
    const [compileMod, wasmBytes] = await Promise.all([
      this.ensureTypstCompileModule(),
      this.getBytes("vendor/typst_ts_web_compiler_bg.wasm", {
        label: "vendor/typst_ts_web_compiler_bg.wasm",
      }),
    ]);
    const wasmModule = await WebAssembly.compile(wasmBytes);
    const { createTypstCompiler, MemoryAccessModel, withAccessModel, loadFonts } = compileMod;
    const am = new MemoryAccessModel();
    am.isFile = (p) => am.mData.has(p);

    const compiler = createTypstCompiler();
    await compiler.init({
      getModule: () => wasmModule,
      beforeBuild: [
        loadFonts(fontBuffers, { assets: false }),
        withAccessModel(am),
      ],
    });
    return compiler;
  }
}
