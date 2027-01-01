import crypto from "node:crypto";
import fs from "node:fs";
import path from "node:path";
import { defineConfig } from "vite";
import react from "@vitejs/plugin-react";

const DOCS_DIR = path.resolve(__dirname, "docs");
const BUNDLE_DIR = path.join(DOCS_DIR, "bundle");

const MIME_MAP = {
  ".html": "text/html; charset=utf-8",
  ".js": "text/javascript; charset=utf-8",
  ".mjs": "text/javascript; charset=utf-8",
  ".css": "text/css; charset=utf-8",
  ".json": "application/json; charset=utf-8",
  ".wasm": "application/wasm",
  ".pdf": "application/pdf",
  ".ttf": "font/ttf",
  ".otf": "font/otf",
  ".woff2": "font/woff2",
  ".typ": "text/plain; charset=utf-8",
  ".md": "text/markdown; charset=utf-8",
  ".bib": "text/plain; charset=utf-8",
  ".svg": "image/svg+xml; charset=utf-8",
  ".txt": "text/plain; charset=utf-8",
};

function docsStaticAndBuildPlugin() {
  let isBuild = false;
  return {
    name: "sztu-docs-static-and-build",
    configResolved(config) {
      isBuild = config.command === "build";
    },
    buildStart() {
      if (isBuild && fs.existsSync(BUNDLE_DIR)) {
        fs.rmSync(BUNDLE_DIR, { recursive: true, force: true });
      }
    },
    configureServer(server) {
      server.middlewares.use((req, res, next) => {
        const urlPath = (req.url || "/").split("?")[0];
        if (!/^\/(?:assets|fonts|vendor|cli)\/|^\/llms\.txt$/.test(urlPath)) {
          return next();
        }
        const safeRel = path.normalize(decodeURIComponent(urlPath)).replace(/^[/\\]+/, "");
        const fullPath = path.resolve(DOCS_DIR, safeRel);
        if (!fullPath.startsWith(DOCS_DIR + path.sep) || !fs.existsSync(fullPath) || !fs.statSync(fullPath).isFile()) {
          return next();
        }
        const ext = path.extname(fullPath).toLowerCase();
        res.setHeader("Content-Type", MIME_MAP[ext] || "application/octet-stream");
        res.setHeader("Cache-Control", "no-store");
        fs.createReadStream(fullPath).pipe(res);
      });
    },
    transformIndexHtml(html) {
      if (!isBuild) return html;
      const themeInitMatch = html.match(/<script id="theme-init">([\s\S]*?)<\/script>/);
      const scriptHash = themeInitMatch
        ? ` 'sha256-${crypto.createHash("sha256").update(themeInitMatch[1], "utf8").digest("base64")}'`
        : "";
      const csp =
        `<meta http-equiv="Content-Security-Policy" content="default-src 'none'; script-src 'self' 'wasm-unsafe-eval' 'unsafe-eval'${scriptHash}; style-src 'self' 'unsafe-inline'; font-src 'self' data:; img-src 'self' data: blob:; frame-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none';">`;
      return html.replace("<head>", `<head>\n  ${csp}`);
    },
  };
}

export default defineConfig({
  plugins: [react(), docsStaticAndBuildPlugin()],
  base: "./",
  publicDir: false,
  server: {
    host: "127.0.0.1",
    port: 5173,
    strictPort: true,
    watch: {
      ignored: ["**/项目报告/**", "**/海报/**", "**/*.docx", "**/*.doc"],
    },
  },
  build: {
    outDir: "docs",
    emptyOutDir: false,
    assetsDir: "bundle",
  },
});
