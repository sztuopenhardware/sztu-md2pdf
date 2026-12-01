"""Loopback-only writing desk. No accounts, CDN, persistent uploads or cloud calls."""
import argparse, base64, binascii, difflib, html, json, mimetypes, re, socket
import subprocess, sys, tempfile, threading, time, webbrowser
from pathlib import Path, PurePosixPath
from http.server import ThreadingHTTPServer, BaseHTTPRequestHandler
from urllib.parse import unquote, urlsplit
import pypandoc, typst
from workflow import BASE, PROFILE, SCHOOL_FONTS, extract_proposal_info, extract_taskbook_info, run, textof
from checks import examine

FONTSET=SCHOOL_FONTS
FONT_MISSING=sorted(FONTSET-set(typst.Fonts().families()))
LIMIT=32*1024**2
BUILD=threading.BoundedSemaphore(1)
PREVIEW=threading.BoundedSemaphore(3)
STATS={"requests":0}
ALLOWED={".png",".jpg",".jpeg",".webp",".bib",".pdf"}
FILES={"/":"index.html","/app.js":"app.js","/style.css":"style.css"}
def dump(obj): return json.dumps(obj,ensure_ascii=False,separators=(",",":")).encode("utf8")
def src_text(body):
    s=body.get("source")
    if not isinstance(s,str) or len(s.encode("utf8"))>1024**2: raise ValueError("Markdown 须为 UTF-8，大小不超过 1 MiB。")
    return s.lstrip("\ufeff")
def image_key(s):
    u=urlsplit(s);path=unquote(u.path).replace("\\","/")
    if u.scheme or u.netloc or u.query or u.fragment or path.startswith("/") or ".." in path.split("/"): return ""
    return PurePosixPath(path).name.casefold()
class AssetMap(dict):
    def __contains__(self,k): return super().__contains__(image_key(k))
    def __getitem__(self,k): return super().__getitem__(image_key(k))

def pandoc(s,*args):
    p=subprocess.run([pypandoc.get_pandoc_path(),"--sandbox",*args],input=s,encoding="utf8",capture_output=True,timeout=12)
    if p.returncode: raise ValueError(p.stderr[:1000] or "Markdown 解析失败。")
    return p.stdout
def preview(source,doc_type="thesis"):
    # Do not evaluate or include arbitrary source HTML, links, extensions or user attributes.
    doc=json.loads(pandoc(source,"-f","markdown","-t","json"))
    raw_meta=doc.get("meta",{});title=textof(raw_meta.get("title",{}))
    tb_meta=extract_taskbook_info(raw_meta)["info"] if doc_type=="taskbook" else None
    pr_meta=extract_proposal_info(raw_meta)["info"] if doc_type=="proposal" else None
    doc["meta"]={}; images=[]
    def clean(n):
        if isinstance(n,list):
            if len(n)==3 and isinstance(n[0],str) and isinstance(n[1],list) and isinstance(n[2],list):
                return ["",[],[]]
            return list(map(clean,n))
        if not isinstance(n,dict): return n
        t=n.get("t"); c=n.get("c")
        if t in ("RawBlock","RawInline"):
            return {"t":"CodeBlock" if t=="RawBlock" else "Code","c":[["",[],[]],c[1]]}
        if t=="Image":
            idx=len(images);images.append(c[2][0])
            return {"t":"Image","c":[["",[],[]],clean(c[1]),["cid:paperasset-"+str(idx),""]]}
        if t=="Link":return {"t":"Span","c":[["",[],[]],clean(c[1])]}
        return {k:clean(v) for k,v in n.items()}
    doc["blocks"]=clean(doc["blocks"])
    markup=pandoc(json.dumps(doc,ensure_ascii=False),"-f","json","-t","html5","--mathml","--wrap=none","--syntax-highlighting=none")
    res=dict(html=markup,title=title,images=images)
    if tb_meta is not None:res["taskbook_meta"]=tb_meta
    if pr_meta is not None:res["proposal_meta"]=pr_meta
    return res
def ingest(entries, folder):
    if not isinstance(entries,list) or len(entries)>99:raise ValueError("一次最多 99 个附件。")
    assets={}; extras={};total=0;names=set()
    for i,e in enumerate(entries):
        name=e["name"];ext=PurePosixPath(name).suffix.lower()
        if not isinstance(name,str) or not name or len(name)>240 or "/" in name or "\\" in name or ext not in ALLOWED:raise ValueError("不支持的附件类型或名称。")
        if name.casefold() in names:raise ValueError("附件重名："+name)
        names.add(name.casefold())
        raw=base64.b64decode(e["data"],validate=True)
        total+=len(raw)
        if len(raw)>12*1024**2 or total>22*1024**2:raise ValueError("单附件最多 12 MiB，合计最多 22 MiB。")
        key="file-"+str(i)+ext
        if ext in (".bib",".pdf"):
            if ext in extras:raise ValueError("仅支持一份文献库和一份前置 PDF。")
            if ext==".pdf" and not raw.startswith(b"%PDF-"):raise ValueError("前置页不是 PDF。")
            if ext==".bib": raw.decode("utf-8-sig")
            extras[ext]=key
        else:
            if not (ext==".png" and raw.startswith(b"\x89PNG\r\n\x1a\n") or ext in (".jpg",".jpeg") and raw.startswith(b"\xff\xd8") or ext==".webp" and raw.startswith(b"RIFF") and raw[8:12]==b"WEBP"):raise ValueError("图片文件与扩展名不符："+name)
            assets[name.casefold()]=key
        (folder/key).write_bytes(raw)
    return dict(assets=assets,extras=extras)

class Handler(BaseHTTPRequestHandler):
    def log_message(self,*args): pass
    def guards(self,post=False):
        port=self.server.server_address[1]; host=self.headers.get("Host","")
        if host not in (f"127.0.0.1:{port}",f"localhost:{port}"):raise ValueError("只允许本机访问。")
        if post and (self.headers.get("Origin") not in (None,"http://"+host) or self.headers.get("X-Desk")!="editor" or self.headers.get_content_type()!="application/json"):raise ValueError("请求来源无效，请从编辑器操作。")
    def head(self,status,t):
        self.send_response(status);self.send_header("Content-Type",t)
        self.send_header("Cache-Control","no-store");self.send_header("Referrer-Policy","no-referrer")
        self.send_header("X-Content-Type-Options","nosniff")
        self.send_header("Content-Security-Policy","default-src 'none'; script-src 'self'; style-src 'self' 'unsafe-inline'; img-src 'self' data: blob:; frame-src 'self' blob:; connect-src 'self'; base-uri 'none'; form-action 'none'; frame-ancestors 'none'")
    def send(self,obj,status=200,typ="application/json; charset=utf-8"):
        b=obj if isinstance(obj,bytes) else dump(obj)
        self.head(status,typ);self.send_header("Content-Length",str(len(b)));self.end_headers();self.wfile.write(b)
    def do_GET(self):
        try: self.guards()
        except ValueError as e: return self.send({"error":str(e)},403)
        if self.path in FILES:
            name=FILES[self.path];return self.send((BASE/"web"/name).read_bytes(),typ={".html":"text/html; charset=utf-8",".js":"text/javascript; charset=utf-8",".css":"text/css; charset=utf-8"}[Path(name).suffix])
        if self.path=="/api/init":
            ex_thesis=(BASE/"examples/thesis.md").read_text(encoding="utf8")
            ex_tb=(BASE/"examples/taskbook.md").read_text(encoding="utf8")
            ex_pr=(BASE/"examples/proposal.md").read_text(encoding="utf8")
            return self.send(dict(example=ex_thesis,examples={"thesis":ex_thesis,"taskbook":ex_tb,"proposal":ex_pr},missing=FONT_MISSING,rules=PROFILE["rules"],taskbook_rules=PROFILE.get("taskbook_rules",[]),proposal_rules=PROFILE.get("proposal_rules",[])))
        self.send({"error":"不存在"},404)
    def do_POST(self):
        try: self.guards(True)
        except ValueError as e:return self.send({"error":str(e)},403)
        try:
            size=int(self.headers.get("Content-Length","0"))
            if not 0<size<=LIMIT:return self.send({"error":"请求超出大小限制。"},413)
            data=json.loads(self.rfile.read(size))
            if not isinstance(data,dict):raise ValueError("需要 JSON 对象。")
            source=src_text(data)
            doc_type=data.get("doc_type","thesis")
            if doc_type not in ("thesis","taskbook","proposal"):raise ValueError("未知文档类型。")
            if self.path=="/api/preview":
                if not PREVIEW.acquire(timeout=2):return self.send({"error":"预览繁忙，请稍后重试。"},429)
                try:return self.send(preview(source,doc_type))
                finally:PREVIEW.release()
            if self.path=="/api/check":
                fixed,findings=examine(source,doc_type=doc_type)
                diff="".join(difflib.unified_diff(source.splitlines(True),fixed.splitlines(True),fromfile="原稿",tofile="修订稿"))
                return self.send(dict(fixed=fixed,issues=findings,diff=diff))
            if self.path!="/api/build":return self.send({"error":"不存在"},404)
            if not BUILD.acquire(False):return self.send({"error":"已有任务在排版，请稍后重试。"},429)
            try:self.build(data,source,doc_type)
            finally:BUILD.release()
        except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError): pass
        except Exception as e:self.send({"error":str(e)[:1800]},400)
    def build(self,data,source,doc_type="thesis"):
        mode=data.get("mode","school")
        if mode not in ("school","reading"):raise ValueError("未知字体模式。")
        if mode=="school" and FONT_MISSING:raise ValueError("缺少学校模板字体："+", ".join(FONT_MISSING)+"。可切换「阅读稿」。")
        if not source.strip():raise ValueError("稿件为空。")
        with tempfile.TemporaryDirectory(prefix="sztu-paper-") as temp:
            root=Path(temp);src=root/"input";src.mkdir()
            spec=ingest(data.get("attachments",[]),src);spec["reading"]=mode=="reading";spec["doc_type"]=doc_type
            (src/"draft.md").write_text(source,encoding="utf8");(root/"spec.json").write_bytes(dump(spec))
            self.head(200,"application/x-ndjson");self.end_headers()
            def stream(**row):
                self.wfile.write(dump(row)+b"\n");self.wfile.flush()
            proc=None;watch=None
            try:
                proc=subprocess.Popen([sys.executable,"-B",str(BASE/"bootstrap.py"),"--worker",str(root)],stdout=subprocess.PIPE,stderr=subprocess.STDOUT,encoding="utf8",errors="replace",cwd=str(BASE))
                watch=threading.Timer(120,proc.kill);watch.daemon=True;watch.start()
                for line in proc.stdout:
                    if line.strip():stream(kind="event",message=line.rstrip()[:1400])
                rc=proc.wait()
                path=root/"out/report.json"
                r=json.loads(path.read_text(encoding="utf8")) if path.is_file() else {}
                if rc:stream(kind="error",message=r.get("error","排版失败或超过 120 秒。"),issues=r.get("remaining",[]));return
                pdf=(root/"out/thesis.pdf").read_bytes()
                if len(pdf)>48*1024**2: raise ValueError("成品超过 48 MiB，请压缩图片。")
                stream(kind="done",pages=r["pdf"]["pages"],seconds=r["events"][-1]["elapsed_s"],pdf=base64.b64encode(pdf).decode(),report=r)
            except (BrokenPipeError,ConnectionResetError,ConnectionAbortedError):pass
            except Exception as e:stream(kind="error",message=str(e)[:1800])
            finally:
                if watch:watch.cancel()
                if proc and proc.poll() is None:proc.kill();proc.wait()
                if proc and proc.stdout:proc.stdout.close()
def main():
    if len(sys.argv)>1 and sys.argv[1]=="--worker":
        root=Path(sys.argv[2]);spec=json.loads((root/"spec.json").read_text(encoding="utf8"));src=root/"input"
        opt={k:src/v for k,v in spec["extras"].items()}
        try:run(src/"draft.md",root/"out",assets=AssetMap(spec["assets"]),bib=opt.get(".bib"),front=opt.get(".pdf"),reading=spec["reading"],doc_type=spec.get("doc_type","thesis"))
        except Exception as e:print(str(e),flush=True);sys.exit(2)
        return
    p=argparse.ArgumentParser();p.add_argument("--port",type=int,default=18746);p.add_argument("--no-browser",action="store_true");a=p.parse_args()
    try:srv=ThreadingHTTPServer(("127.0.0.1",a.port),Handler)
    except OSError:srv=ThreadingHTTPServer(("127.0.0.1",0),Handler)
    url=f"http://127.0.0.1:{srv.server_port}/";print("论文工作台："+url+"\n关闭此窗口或按 Ctrl+C 可停止。",flush=True)
    if not a.no_browser:threading.Timer(.45,lambda:webbrowser.open(url)).start()
    try:srv.serve_forever()
    except KeyboardInterrupt:pass
    finally:srv.server_close()
