"""Package only the known project contents, never a user's uploads or drafts."""
import argparse, hashlib, zipfile
from pathlib import Path
base=Path(__file__).resolve().parent
p=argparse.ArgumentParser();p.add_argument("zip",type=Path);p.add_argument("--source",action="store_true");args=p.parse_args()
files=[base/n for n in ("Start.cmd","README.md","package_project.py")]
files.extend(base/"app"/n for n in ("bootstrap.py","server.py","workflow.py","checks.py","layout.typ","rules.json","requirements.txt","test_flow.py"))
files.extend(base/"app/web"/n for n in ("index.html","style.css","app.js"))
files.extend(base/"app/fonts"/n for n in ("NotoSerifSC.ttf","OFL.txt"))
files.extend(base/"app/examples"/n for n in ("thesis.md","references.bib","citation-test.md"))
files.extend(f for f in (base/"app/packages").rglob("*") if f.is_file() and "__pycache__" not in f.parts and f.suffix!=".pyc")
files.append(base/"qa/browser_test.py")
if not args.source:
    assert (base/"runtime/python.exe").is_file()
    files.extend(f for f in (base/"runtime").rglob("*") if f.is_file() and "__pycache__" not in f.parts and f.suffix!=".pyc")
with zipfile.ZipFile(args.zip,"x",zipfile.ZIP_DEFLATED,compresslevel=5) as z:
    for f in sorted(files):z.write(f, "Thesis-Desk/"+f.relative_to(base).as_posix())
with zipfile.ZipFile(args.zip) as z:
    if z.testzip():raise ValueError("CRC check failed")
print(args.zip, args.zip.stat().st_size, hashlib.file_digest(args.zip.open("rb"),"sha256").hexdigest())
