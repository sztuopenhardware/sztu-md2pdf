"""Sync and bundle self-hosted static assets into docs/ for GitHub Pages WASM deployment."""
import json, shutil, tarfile, time, urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
APP = BASE / "app"
DOCS = BASE / "docs"

VENDOR_DOWNLOADS = {
    "typst-main.bundle.js": "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst.ts@0.7.0/dist/esm/main.bundle.js",
    "typst_ts_web_compiler_bg.wasm": "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/pkg/typst_ts_web_compiler_bg.wasm",
    "markdown-it.esm.min.mjs": "https://cdn.jsdelivr.net/npm/markdown-it@15.0.3/dist/browser/markdown-it.esm.min.mjs",
    "tex2typst.min.js": "https://cdn.jsdelivr.net/npm/tex2typst@0.6.2/dist/tex2typst.min.js",
    "pdf-lib.esm.min.js": "https://cdn.jsdelivr.net/npm/pdf-lib@1.17.1/dist/pdf-lib.esm.min.js",
    "katex/katex.min.js": "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.js",
    "katex/katex.min.css": "https://cdn.jsdelivr.net/npm/katex@0.19.1/dist/katex.min.css",
}

FONT_DOWNLOADS = {
    "DejaVuSansMono.ttf": "https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts/DejaVuSansMono.ttf",
    "NewCMMath-Regular.otf": "https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts/NewCMMath-Regular.otf",
    "NewCMMath-Bold.otf": "https://cdn.jsdelivr.net/gh/typst/typst-assets@v0.13.1/files/fonts/NewCMMath-Bold.otf",
}

def download_file(url: str, dest: Path):
    if dest.is_file() and dest.stat().st_size > 0:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    last_err = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "Thesis-Desk-PagesBuilder"})
            with urllib.request.urlopen(req, timeout=60) as resp:
                data = resp.read()
            dest.write_bytes(data)
            print(f"Downloaded {dest.relative_to(BASE)} ({len(data)} bytes)")
            return
        except Exception as e:
            last_err = e
            print(f"Retry {attempt + 1} for {url}: {e}")
            time.sleep(1.5)
    raise RuntimeError(f"Failed to download {url}: {last_err}")

def main():
    DOCS.mkdir(parents=True, exist_ok=True)
    (DOCS / ".nojekyll").write_text("", encoding="utf-8")

    # 1. Sync app assets -> docs/assets/
    assets_dir = DOCS / "assets"
    assets_dir.mkdir(parents=True, exist_ok=True)
    shutil.copy2(APP / "layout.typ", assets_dir / "layout.typ")
    shutil.copy2(APP / "rules.json", assets_dir / "rules.json")

    examples_out = assets_dir / "examples"
    examples_out.mkdir(parents=True, exist_ok=True)
    for fn in ("thesis.md", "citation-test.md", "references.bib"):
        shutil.copy2(APP / "examples" / fn, examples_out / fn)

    # 2. Sync open-source fonts -> docs/fonts/
    fonts_dir = DOCS / "fonts"
    fonts_dir.mkdir(parents=True, exist_ok=True)
    for fn in ("NotoSerifSC.ttf", "OFL.txt"):
        shutil.copy2(APP / "fonts" / fn, fonts_dir / fn)
    for fn, url in FONT_DOWNLOADS.items():
        download_file(url, fonts_dir / fn)

    # 3. Pack vendored Typst packages -> docs/packages/<name>-<version>.tar.gz
    pkg_out = DOCS / "packages"
    pkg_out.mkdir(parents=True, exist_ok=True)
    manifest = []
    preview_root = APP / "packages" / "preview"
    for pkg_dir in sorted(p for p in preview_root.iterdir() if p.is_dir()):
        for ver_dir in sorted(v for v in pkg_dir.iterdir() if v.is_dir()):
            key = f"{pkg_dir.name}-{ver_dir.name}"
            manifest.append(key)
            tgz = pkg_out / f"{key}.tar.gz"
            with tarfile.open(tgz, "w:gz") as tf:
                for f in sorted(ver_dir.rglob("*")):
                    if f.is_file() and "__pycache__" not in f.parts and f.suffix != ".pyc":
                        rel = f.relative_to(ver_dir).as_posix()
                        tf.add(f, arcname=rel)
            print(f"Packed {tgz.relative_to(BASE)} ({tgz.stat().st_size} bytes)")
    (pkg_out / "manifest.json").write_text(json.dumps(manifest, indent=2) + "\n", encoding="utf-8")

    # 4. Download pinned browser vendor files + KaTeX woff2 fonts
    vendor_dir = DOCS / "vendor"
    for rel, url in VENDOR_DOWNLOADS.items():
        download_file(url, vendor_dir / rel)

    katex_meta_url = "https://data.jsdelivr.com/v1/packages/npm/katex@0.19.1?structure=flat"
    req = urllib.request.Request(katex_meta_url, headers={"User-Agent": "Thesis-Desk-PagesBuilder"})
    katex_files = json.loads(urllib.request.urlopen(req, timeout=20).read().decode("utf-8"))["files"]
    for item in katex_files:
        name = item["name"]
        if name.startswith("/dist/fonts/") and name.endswith(".woff2"):
            fn = name.split("/")[-1]
            download_file(f"https://cdn.jsdelivr.net/npm/katex@0.19.1{name}", vendor_dir / "katex" / "fonts" / fn)

    print("build_pages.py completed successfully.")

if __name__ == "__main__":
    main()
