"""Entry point shared by an embedded Windows Python and an ordinary virtualenv."""
import os, sys
from pathlib import Path
BASE=Path(__file__).resolve().parent
sys.path.insert(0,str(BASE))
if (BASE.parent/"runtime/site-packages").is_dir():
    sys.path.insert(0,str(BASE.parent/"runtime/site-packages"))
# Prefer the included Pandoc even when the user also has another version.
exe=BASE.parent/"runtime/site-packages/pypandoc/files/pandoc.exe"
if exe.exists(): os.environ["PYPANDOC_PANDOC"]=str(exe)
for stream in (sys.stdout,sys.stderr):
    if stream: stream.reconfigure(encoding="utf-8", errors="replace")
if __name__=="__main__":
    from server import main
    main()
