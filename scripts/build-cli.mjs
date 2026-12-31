import fs from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { build } from "esbuild";

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const rootDir = path.resolve(__dirname, "..");
const entryPoint = path.join(rootDir, "src", "cli", "index.js");
const outFile = path.join(rootDir, "docs", "cli", "sztu-md2pdf.mjs");

fs.mkdirSync(path.dirname(outFile), { recursive: true });

await build({
  entryPoints: [entryPoint],
  outfile: outFile,
  bundle: true,
  platform: "node",
  format: "esm",
  target: "node18",
  minify: true,
  legalComments: "none",
  banner: {
    js: "#!/usr/bin/env node",
  },
  logLevel: "info",
});

const sizeKb = (fs.statSync(outFile).size / 1024).toFixed(1);
console.log(`Built ${path.relative(rootDir, outFile)} (${sizeKb} KB)`);
