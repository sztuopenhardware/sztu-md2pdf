"""Generate gzip siblings for docs/; --check validates a checkout without changing it."""
import argparse
import gzip
import hashlib
import io
import os
from pathlib import Path
import shutil
import tempfile

DOCS = Path(__file__).resolve().parent / "docs"
TYPES = set(".wasm .js .mjs .css .html .json .svg .md .typ .bib .ttf .otf .txt".split())


def digest(path, opener=open):
    h = hashlib.sha256()
    with opener(path, "rb") as stream:
        for chunk in iter(lambda: stream.read(262144), b""):
            h.update(chunk)
    return h.digest()


def encode(src, dest):
    with src.open("rb") as inp, gzip.GzipFile(fileobj=dest, filename="", mode="wb",
                                              compresslevel=9, mtime=0) as gz:
        shutil.copyfileobj(inp, gz, 262144)


def run(check=False):
    if not (DOCS / "index.html").is_file():
        raise SystemExit("Missing built site: docs/index.html")
    files = sorted(DOCS.rglob("*"))
    if any(p.is_symlink() for p in files):
        raise SystemExit("Refusing symlinks in the published site")
    expected = set()
    fingerprint = hashlib.sha256()
    raw_size = sent_size = 0
    for src in sorted((p for p in files if p.is_file()), key=lambda p: p.relative_to(DOCS).as_posix()):
        size = src.stat().st_size
        if src.suffix.lower() not in TYPES or size < 512:
            continue
        side = src.with_name(src.name + ".gz")
        if check and side.is_file():
            if side.stat().st_size >= 0.95 * size or digest(side, gzip.open) != digest(src):
                raise SystemExit(f"Stale or invalid: {side}")
        else:
            with io.BytesIO() as buf:
                encode(src, buf)
                if buf.tell() >= 0.95 * size:
                    continue
                if check:
                    raise SystemExit(f"Missing: {side}")
                with tempfile.NamedTemporaryFile(dir=side.parent, delete=False) as tmp:
                    tmp.write(buf.getvalue())
                path = Path(tmp.name)
                try:
                    if digest(path, gzip.open) != digest(src):
                        raise SystemExit(f"Compression failed: {src}")
                    path.chmod(0o644)
                    st = src.stat()
                    os.utime(path, ns=(st.st_atime_ns, st.st_mtime_ns))
                    path.replace(side)
                finally:
                    path.unlink(missing_ok=True)
        expected.add(side)
        raw_size += size
        sent_size += side.stat().st_size
    for side in sorted(set(DOCS.rglob("*.gz")) - expected):
        if check or side.with_suffix("").suffix.lower() not in TYPES:
            raise SystemExit(f"Unexpected gzip file: {side}")
        side.unlink()  # Generated sibling of a removed or now-ineligible asset.
    for p in sorted(expected, key=lambda p: p.relative_to(DOCS).as_posix()):
        rel = p.relative_to(DOCS).as_posix()
        fingerprint.update(f"{digest(p).hex()}  ./{rel}\n".encode())
    print(f"{len(expected)} gzip files: {raw_size:,} -> {sent_size:,} bytes")
    print("gzip tree SHA-256:", fingerprint.hexdigest())


if __name__ == "__main__":
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--check", action="store_true", help="verify only")
    run(parser.parse_args().check)
