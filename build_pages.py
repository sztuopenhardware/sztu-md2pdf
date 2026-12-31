"""Verify and stamp self-hosted static assets inside docs/ for GitHub Pages deployment."""
import hashlib, json, shutil, time, urllib.request
from pathlib import Path

BASE = Path(__file__).resolve().parent
DOCS = BASE / "docs"

VENDOR_DOWNLOADS = {
    "typst-main.bundle.js": "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst.ts@0.7.0/dist/esm/main.bundle.js",
    "typst_ts_web_compiler_bg.wasm": "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-web-compiler@0.7.0/pkg/typst_ts_web_compiler_bg.wasm",
    "typst_ts_renderer_bg.wasm": "https://cdn.jsdelivr.net/npm/@myriaddreamin/typst-ts-renderer@0.7.0/pkg/typst_ts_renderer_bg.wasm",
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

MUTABLE_ASSETS = (
    "layout.typ",
    "taskbook_layout.typ",
    "proposal_layout.typ",
    "guidance_layout.typ",
    "midterm_layout.typ",
    "advisor_review_layout.typ",
    "review_layout.typ",
    "defense_layout.typ",
    "grade_layout.typ",
    "practice_report_layout.typ",
    "honors_application_layout.typ",
    "grade_register_layout.typ",
    "poster_layout.typ",
    "zd_seminar_poster_layout.typ",
    "course_syllabus_layout.typ",
    "poster-bg.svg",
    "poster-zd-bg.svg",
    "sztu-logo-white.svg",
    "poster-sg-logo-white.svg",
    "poster-series-mingshi.svg",
    "poster-avatar-placeholder.svg",
    "poster-qr-official.svg",
    "poster-qr-admissions.svg",
    "rules.json",
    "examples/thesis.md",
    "examples/taskbook.md",
    "examples/proposal.md",
    "examples/guidance.md",
    "examples/midterm.md",
    "examples/advisor_review.md",
    "examples/review.md",
    "examples/defense.md",
    "examples/grade.md",
    "examples/practice_report.md",
    "examples/honors_application.md",
    "examples/grade_register.md",
    "examples/lecture_poster.md",
    "examples/zd_seminar_poster.md",
    "examples/course_syllabus.md",
)


def download_file(url: str, dest: Path):
    if dest.is_file() and dest.stat().st_size > 0:
        return
    dest.parent.mkdir(parents=True, exist_ok=True)
    last_err = None
    for attempt in range(4):
        try:
            req = urllib.request.Request(url, headers={"User-Agent": "sztu-md2pdf-PagesBuilder"})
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


def sha256_short(data: bytes) -> str:
    return hashlib.sha256(data).hexdigest()[:8]


def stamp_docs_versions():
    assets_dir = DOCS / "assets"
    asset_hashes = {
        rel: sha256_short((assets_dir / rel).read_bytes())
        for rel in MUTABLE_ASSETS
    }

    bundle_dir = DOCS / "bundle"
    bundle_hasher = hashlib.sha256()
    if bundle_dir.is_dir():
        for p in sorted(bundle_dir.rglob("*")):
            if p.is_file() and p.suffix != ".gz":
                bundle_hasher.update(p.name.encode("utf-8"))
                bundle_hasher.update(p.read_bytes())
    bundle_ver = bundle_hasher.hexdigest()[:8]

    cli_path = DOCS / "cli" / "sztu-md2pdf.mjs"
    cli_ver = sha256_short(cli_path.read_bytes()) if cli_path.is_file() else ""

    build_payload = json.dumps(
        {"bundle": bundle_ver, "cli": cli_ver, "assets": asset_hashes},
        sort_keys=True,
    ).encode("utf-8")
    manifest = {
        "build": sha256_short(build_payload),
        "bundle": bundle_ver,
        "cli": cli_ver,
        "assets": asset_hashes,
    }
    manifest_text = json.dumps(manifest, indent=2, ensure_ascii=False) + "\n"
    manifest_path = assets_dir / "version.json"
    if not manifest_path.is_file() or manifest_path.read_text(encoding="utf-8") != manifest_text:
        manifest_path.write_text(manifest_text, encoding="utf-8")


def main():
    DOCS.mkdir(parents=True, exist_ok=True)
    (DOCS / ".nojekyll").write_text("", encoding="utf-8")

    # 1. Verify required templates, rules, banner, and examples in docs/assets/
    assets_dir = DOCS / "assets"
    required_assets = list(MUTABLE_ASSETS) + ["school_title.pdf", "sztu-emblem.svg"]
    for rel in required_assets:
        p = assets_dir / rel
        if not p.is_file() or p.stat().st_size == 0:
            raise FileNotFoundError(f"Missing required static asset: {p.relative_to(BASE)}")

    # 1b. Verify required CLI & AI documentation assets in docs/
    for rel in ("llms.txt", "cli/SKILL.md", "cli/sztu-md2pdf.mjs"):
        p = DOCS / rel
        if not p.is_file() or p.stat().st_size == 0:
            raise FileNotFoundError(f"Missing required CLI/AI asset: {p.relative_to(BASE)}")

    # 2. Verify bundled NotoSerifSC + download pinned open-source math/mono fonts if missing
    fonts_dir = DOCS / "fonts"
    fonts_dir.mkdir(parents=True, exist_ok=True)
    for fn in ("NotoSerifSC.ttf", "NotoSerifSC-Bold.ttf", "MiSans-Regular.ttf", "MiSans-Bold.ttf", "OFL.txt"):
        p = fonts_dir / fn
        if not p.is_file() or p.stat().st_size == 0:
            raise FileNotFoundError(f"Missing required bundled font asset: {p.relative_to(BASE)}")
    for fn, url in FONT_DOWNLOADS.items():
        download_file(url, fonts_dir / fn)

    # 3. Clean stale Typst packages directory if present (pure Typst needs zero packages)
    stale_pkg_out = DOCS / "packages"
    if stale_pkg_out.exists():
        shutil.rmtree(stale_pkg_out)

    # 4. Download pinned browser vendor files + KaTeX woff2 fonts if missing
    vendor_dir = DOCS / "vendor"
    for rel, url in VENDOR_DOWNLOADS.items():
        download_file(url, vendor_dir / rel)

    katex_fonts_dir = vendor_dir / "katex" / "fonts"
    if not katex_fonts_dir.is_dir() or not any(katex_fonts_dir.glob("*.woff2")):
        katex_meta_url = "https://data.jsdelivr.com/v1/packages/npm/katex@0.19.1?structure=flat"
        req = urllib.request.Request(katex_meta_url, headers={"User-Agent": "sztu-md2pdf-PagesBuilder"})
        katex_files = json.loads(urllib.request.urlopen(req, timeout=20).read().decode("utf-8"))["files"]
        for item in katex_files:
            name = item["name"]
            if name.startswith("/dist/fonts/") and name.endswith(".woff2"):
                fn = name.split("/")[-1]
                download_file(f"https://cdn.jsdelivr.net/npm/katex@0.19.1{name}", katex_fonts_dir / fn)

    stamp_docs_versions()
    from precompress import run as precompress_docs
    precompress_docs()
    print("build_pages.py completed successfully.")


if __name__ == "__main__":
    main()
