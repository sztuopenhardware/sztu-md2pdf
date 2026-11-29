"""Offline Markdown -> inspection / repair -> Pandoc AST -> Typst (modern-szu-thesis) -> audited PDF."""
import argparse, datetime, difflib, hashlib, json, re, shutil, subprocess, sys, time
from pathlib import Path
from urllib.parse import unquote, urlsplit
from checks import examine, section_name

BASE = Path(__file__).resolve().parent
PKG_PATH = BASE / "packages"
PROFILE = json.loads((BASE / "rules.json").read_text(encoding="utf8"))
NAMES = {r["id"]: r for r in PROFILE["rules"]}
SCHOOL_FONTS = {"Times New Roman", "Arial", "Courier New", "SimSun", "SimHei", "KaiTi", "FangSong"}
READING_FONTS = {"Noto Serif SC", "DejaVu Sans Mono", "New Computer Modern Math"}

jd = lambda x: json.dumps(x, ensure_ascii=False, indent=2)
ts = lambda x: json.dumps(x, ensure_ascii=False)

def write(path, data):
    path.write_text(data, encoding="utf8")

def typst_str(s):
    out = []
    for ch in str(s):
        o = ord(ch)
        if ch == "\\": out.append("\\\\")
        elif ch == '"': out.append('\\"')
        elif ch == "\n": out.append("\\n")
        elif ch == "\r": out.append("\\r")
        elif ch == "\t": out.append("\\t")
        elif o < 0x20: out.append(f"\\u{{{o:x}}}")
        else: out.append(ch)
    return '"' + "".join(out) + '"'

def typst_array(items):
    items = list(items)
    if not items: return "()"
    if len(items) == 1: return "(" + typst_str(items[0]) + ",)"
    return "(" + ", ".join(typst_str(x) for x in items) + ")"

def textof(x):
    if isinstance(x, list): return "".join(map(textof, x))
    if not isinstance(x, dict): return ""
    t = x.get("t"); c = x.get("c")
    if t in ("Space", "SoftBreak", "LineBreak"): return " "
    if t in ("Str", "MetaString"): return c
    if t in ("Code", "Math"): return c[1]
    return textof(c)

def nodes(x):
    if isinstance(x, list):
        for a in x: yield from nodes(a)
    elif isinstance(x, dict):
        if "t" in x: yield x
        for a in x.values(): yield from nodes(a)

def meta_str(meta, *keys, default=""):
    for k in keys:
        if k in meta:
            v = textof(meta[k]).strip()
            if v: return v
    return default

def meta_list(meta, *keys):
    for k in keys:
        v = meta.get(k)
        if not v: continue
        if isinstance(v, dict) and v.get("t") == "MetaList":
            items = [textof(item).strip() for item in v.get("c", [])]
            return [x for x in items if x]
        s = textof(v).strip()
        if s: return [s]
    return []

def meta_bool(meta, *keys, default=False):
    for k in keys:
        v = meta.get(k)
        if not isinstance(v, dict): continue
        if v.get("t") == "MetaBool": return bool(v.get("c"))
        s = textof(v).strip().lower()
        if s in ("true", "yes", "1"): return True
        if s in ("false", "no", "0"): return False
    return default

def parse_supervisor(meta, keys, title_key=None, default_pair=None):
    for k in keys:
        v = meta.get(k)
        if not v: continue
        if isinstance(v, dict) and v.get("t") == "MetaList":
            items = [textof(x).strip() for x in v.get("c", []) if textof(x).strip()]
            if items:
                sup_title = items[1] if len(items) > 1 else meta_str(meta, title_key) if title_key else ""
                return (items[0], sup_title)
        raw = textof(v).strip()
        if raw:
            if title_key and meta_str(meta, title_key):
                return (raw, meta_str(meta, title_key))
            parts = raw.split(None, 1)
            return (parts[0], parts[1] if len(parts) > 1 else "")
    return default_pair

def parse_date_expr(val):
    val = val.strip()
    if not val: return "datetime.today()"
    m = re.fullmatch(r"(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})", val)
    if m:
        y, mo, d = map(int, m.groups())
        try:
            datetime.date(y, mo, d)
            return f"datetime(year: {y}, month: {mo}, day: {d})"
        except ValueError:
            pass
    return typst_str(val)

def extract_szu_info(meta):
    raw_title = meta_list(meta, "title")
    title_lines = []
    for item in raw_title:
        title_lines.extend([ln.strip() for ln in item.splitlines() if ln.strip()])
    if not title_lines:
        title_lines = ["深圳大学本科毕业论文"]
    elif len(title_lines) > 2:
        title_lines = [title_lines[0], " ".join(title_lines[1:])]
    title = " ".join(title_lines)

    sup = parse_supervisor(meta, ("supervisor",), title_key="supervisor-title", default_pair=("指导教师", ""))
    sup_ii = parse_supervisor(meta, ("supervisor-ii",), title_key="supervisor-ii-title", default_pair=())

    kw_zh = []
    for item in meta_list(meta, "keywords", "keywords-zh"):
        kw_zh.extend([k.strip() for k in re.split(r"[;；]", item) if k.strip()])
    kw_en = []
    for item in meta_list(meta, "keywords-en", "keywords_en"):
        kw_en.extend([k.strip() for k in re.split(r"[;；]", item) if k.strip()])

    fields = [
        f"title: {typst_array(title_lines)}",
        f"title-en: {typst_str(meta_str(meta, 'title-en', 'title_en', default='Shenzhen University Undergraduate Thesis'))}",
        f"author: {typst_str(meta_str(meta, 'author', default='姓名'))}",
        f"author-en: {typst_str(meta_str(meta, 'author-en', 'author_en', default='Author Name'))}",
        f"student-id: {typst_str(meta_str(meta, 'student-id', 'student_id', default='2022000000'))}",
        f"department: {typst_str(meta_str(meta, 'department', 'college', default='学院名称'))}",
        f"department-en: {typst_str(meta_str(meta, 'department-en', 'department_en', default='College Name'))}",
        f"major: {typst_str(meta_str(meta, 'major', default='专业名称'))}",
        f"major-en: {typst_str(meta_str(meta, 'major-en', 'major_en', default='Major Name'))}",
        f"supervisor: {typst_array(sup)}",
        f"supervisor-en: {typst_str(meta_str(meta, 'supervisor-en', 'supervisor_en', default='Supervisor Name'))}",
        f"supervisor-ii: {typst_array(sup_ii)}",
        f"supervisor-ii-en: {typst_str(meta_str(meta, 'supervisor-ii-en', 'supervisor_ii_en', default=''))}",
        f"submit-date: {parse_date_expr(meta_str(meta, 'submit-date', 'submit_date', 'date'))}",
    ]
    grade = meta_str(meta, "grade")
    if grade:
        fields.append(f"grade: {typst_str(grade)}")

    info_typ = "(\n  " + ",\n  ".join(fields) + ",\n)"
    return dict(
        title=title,
        info_typ=info_typ,
        twoside=meta_bool(meta, "twoside", default=False),
        anonymous=meta_bool(meta, "anonymous", default=False),
        keywords_zh=kw_zh,
        keywords_en=kw_en,
    )

def strip_inlines_prefix(inlines, n_chars):
    if n_chars <= 0:
        return list(inlines)
    rem = n_chars
    out = []
    for idx, n in enumerate(inlines):
        if rem <= 0:
            out.extend(inlines[idx:])
            break
        t = n.get("t"); c = n.get("c")
        if t in ("Space", "SoftBreak", "LineBreak"):
            rem -= 1
        elif t == "Str":
            if len(c) <= rem:
                rem -= len(c)
            else:
                out.append({"t": "Str", "c": c[rem:]})
                rem = 0
        else:
            s = textof(n)
            if len(s) <= rem:
                rem -= len(s)
            else:
                out.append(n)
                rem = 0
    while out and out[0].get("t") in ("Space", "SoftBreak", "LineBreak"):
        out.pop(0)
    return out

def process_abstract_blocks(blocks, zh=True, fallback_keywords=()):
    cleaned = []
    keywords = list(fallback_keywords)
    kw_re = re.compile(
        r"^(?:【\s*关键词\s*[：:]?\s*】[：:]?\s*|关键词\s*[：:]\s*)(.*)$"
        if zh else
        r"^(?:【\s*Key\s*words?\s*[：:]?\s*】[：:]?\s*|Key\s*words?\s*[：:]\s*)(.*)$",
        re.I,
    )
    abs_re = re.compile(
        r"^(?:【\s*摘要\s*[：:]?\s*】[：:]?\s*|摘要\s*[：:]\s*)"
        if zh else
        r"^(?:【\s*Abstract\s*[：:]?\s*】[：:]?\s*|Abstract\s*[：:]\s*)",
        re.I,
    )
    stripped_abs = False
    for b in blocks:
        if b.get("t") == "Para":
            txt = textof(b["c"]).strip()
            mk = kw_re.match(txt)
            if mk:
                parsed = [k.strip() for k in re.split(r"[;；]", mk.group(1)) if k.strip()]
                if parsed:
                    keywords = parsed
                continue
            if not stripped_abs:
                ma = abs_re.match(txt)
                if ma:
                    stripped_abs = True
                    lead_ws = len(textof(b["c"])) - len(textof(b["c"]).lstrip())
                    rest = strip_inlines_prefix(b["c"], lead_ws + ma.end())
                    if not rest:
                        continue
                    b = {"t": "Para", "c": rest}
        cleaned.append(b)
    return cleaned, keywords

def format_citation_superscript(text, ref_nums):
    if not ref_nums or not re.fullmatch(r"(?:\[\s*\d+(?:\s*[,，、\-–—~]\s*\d+)*\s*\])+", text):
        return None
    nums = [int(x) for x in re.findall(r"\d+", text)]
    if not any(n in ref_nums for n in nums):
        return None
    m_single = re.fullmatch(r"\[\s*(\d+)\s*\]", text)
    if m_single:
        n = int(m_single.group(1))
        if n in ref_nums:
            return f"#super[#link(<szu-ref-{n}>)[\\[{n}\\]]]"
    def repl_num(m):
        n = int(m.group(0))
        return f"#link(<szu-ref-{n}>)[{n}]" if n in ref_nums else str(n)
    body = text.replace("[", "\\[").replace("]", "\\]").replace("~", "\\~")
    body = re.sub(r"\d+", repl_num, body)
    return f"#super[{body}]"

def rewrite_citation_superscripts(x, ref_nums):
    if isinstance(x, list):
        return [rewrite_citation_superscripts(a, ref_nums) for a in x]
    if isinstance(x, dict):
        if x.get("t") == "Superscript":
            typ = format_citation_superscript(textof(x.get("c", [])).strip(), ref_nums)
            if typ is not None:
                return {"t": "RawInline", "c": ["typst", typ]}
        return {k: rewrite_citation_superscripts(v, ref_nums) for k, v in x.items()}
    return x

def segment(doc, base, dest, bib, assets=None):
    meta = doc["meta"]
    if "chapters" in meta: raise ValueError("检测到 Harness 的章节清单；请先合成单篇 MD，不能只转换 main.md。")
    if "bibliography" in meta and not bib: raise ValueError("请用 --bib 指定本地文献库。")
    if any(k in meta for k in ("include-before", "include-after", "header-includes", "abstract", "csl")):
        raise ValueError("不执行元数据中的插入内容或隐式样式；摘要请写为一级标题，参考文献使用 --bib。")

    szu_meta = extract_szu_info(meta)
    issues = []
    cited = False
    seen_ids = set()
    sections = {"zh": [], "en": [], "body": [], "ref": [], "ack": [], "appendix": []}
    present = set()
    area = None

    for block in doc["blocks"]:
        for n in nodes(block):
            t = n["t"]
            if t in ("RawInline", "RawBlock"):
                raise ValueError("含原生 HTML/TeX/Typst 块；为避免静默丢失，先转换为语义 Markdown。")
            if t == "Cite":
                cited = True
            if t == "Image":
                url = n["c"][2][0]; parsed = urlsplit(url)
                ref = unquote(parsed.path).replace("\\", "/")
                if assets is not None:
                    if url not in assets:
                        raise ValueError("未导入图片：" + url + "；请在「附件」中选择对应文件。")
                    path = (base / assets[url]).resolve()
                else:
                    path = (base / ref).resolve()
                if parsed.scheme or parsed.netloc or not path.is_relative_to(base) or not path.is_file():
                    raise ValueError("只接受稿件目录内存在的本地图片：" + url)
                if path.suffix.lower() not in (".png", ".jpg", ".jpeg", ".svg", ".webp"):
                    raise ValueError("图片格式不支持：" + url)
                asset = dest / "assets" / (hashlib.sha256(path.read_bytes()).hexdigest()[:20] + path.suffix.lower())
                asset.parent.mkdir(exist_ok=True); shutil.copyfile(path, asset)
                n["c"][2][0] = "assets/" + asset.name
                if not textof(n["c"][1]).strip():
                    issues.append(("FIG", "图片缺少说明：" + url))
            if t == "Table" and not textof(n["c"][1]).strip():
                issues.append(("TAB", "有表格缺少表题；在表格后加空行及「: 表题」。"))
            if t == "Link":
                link = n["c"][2][0]
                if link.startswith(("#", "https://", "http://", "mailto:")): pass
                elif link: issues.append(("CHECK", "相对文件链接在 PDF 中未必可携带：" + link))
            if t == "Header":
                attr = n["c"][1]
                hid = attr[0] or "sec"
                cand = hid; idx = 2
                while cand in seen_ids:
                    cand = f"{hid}-{idx}"; idx += 1
                seen_ids.add(cand)
                attr[0] = cand

        if block.get("t") == "Header" and block["c"][0] == 1:
            htext = textof(block["c"][2]).strip()
            area = section_name(htext)
            present.add(area)
            if area == "ref" and bib:
                raise ValueError("使用 --bib 时请移除手工「参考文献」章，自动文献表将由模板统一生成。")
            if area in ("zh", "en", "ref", "ack"):
                continue
            if area == "appendix":
                m_app = re.match(r"^\s*附录(?:\s*[：:]\s*|\s+|$)", htext)
                if m_app:
                    rest = strip_inlines_prefix(block["c"][2], m_app.end())
                    if rest:
                        block = {"t": "Header", "c": [1, block["c"][1], rest]}
                    else:
                        block = {"t": "RawBlock", "c": ["typst", "#heading(level: 1)[]"]}
        if area is None:
            area = "body"
            present.add("body")
        sections[area].append(block)

    if cited and not bib:
        raise ValueError("检测到 [@key] 引用，缺少 --bib 本地文件。")
    if bib:
        if not bib.is_file() or bib.suffix.lower() != ".bib":
            raise ValueError("--bib 需要存在的 .bib 文件。")
        shutil.copyfile(bib, dest / "sources.bib")
    else:
        ref_nums = set()
        for block in sections["ref"]:
            if block.get("t") == "Para":
                m_ref = re.match(r"^\s*\[(\d+)\]", textof(block["c"]))
                if m_ref:
                    n = int(m_ref.group(1))
                    if n not in ref_nums:
                        ref_nums.add(n)
                        block["c"].insert(0, {"t": "RawInline", "c": ["typst", f"#box[]<szu-ref-{n}>"]})
        if ref_nums:
            for sec in ("zh", "en", "body", "ack", "appendix"):
                sections[sec] = rewrite_citation_superscripts(sections[sec], ref_nums)

    zh_blocks, kw_zh = process_abstract_blocks(sections["zh"], zh=True, fallback_keywords=szu_meta["keywords_zh"])
    en_blocks, kw_en = process_abstract_blocks(sections["en"], zh=False, fallback_keywords=szu_meta["keywords_en"])
    sections["zh"] = zh_blocks
    sections["en"] = en_blocks
    szu_meta["keywords_zh"] = kw_zh
    szu_meta["keywords_en"] = kw_en
    return szu_meta, sections, present, issues

def run(src, out, *, bib=None, front=None, font_dir=None, check_only=False, assets=None, reading=False):
    start = time.perf_counter(); src = Path(src).resolve(); out = Path(out).resolve()
    if not src.is_file(): raise ValueError("输入文件不存在。")
    if out.exists() and any(out.iterdir()): raise ValueError("输出目录非空；请选择新的目录。原结果不会被覆盖。")
    out.mkdir(parents=True, exist_ok=True)
    report = {
        "input": src.name,
        "profile": PROFILE["version"],
        "status": "running",
        "events": [],
        "manual": [r for r in PROFILE["rules"] if any(s in r["mode"] for s in ("人工", "复核", "排版"))],
    }
    def save(): write(out / "report.json", jd(report))
    def event(p, msg):
        row = dict(stage=p, message=msg, elapsed_s=round(time.perf_counter() - start, 3))
        report["events"].append(row)
        with (out / "events.jsonl").open("a", encoding="utf8") as f:
            f.write(json.dumps(row, ensure_ascii=False) + "\n")
        print(f"[{p}] +{row['elapsed_s']:.2f}s  {msg}", flush=True)
    try:
        event("1/6", "读取 UTF-8 Markdown 和规则")
        orig = src.read_bytes(); source = orig.decode("utf-8-sig")
        report["source_sha256"] = hashlib.sha256(orig).hexdigest()
        event("2/6", "解析段落、检查规则和行号")
        fixed, found = examine(source); report["findings_before"] = found
        event("3/6", "保存修订副本和差异；重新检查")
        (out / "fixed.md").write_bytes(fixed.encode("utf8"))
        patch = "".join(difflib.unified_diff(source.splitlines(True), fixed.splitlines(True), fromfile=src.name, tofile="fixed.md"))
        (out / "changes.diff").write_bytes(patch.encode("utf8"))
        again, remaining = examine(fixed)
        if again != fixed: raise ValueError("修复幂等性检查失败。")
        report["remaining"] = remaining; save()
        if any(x["level"] == "error" for x in remaining):
            raise ValueError("存在阻断性结构错误，见 report.json 中的行号。")
        if check_only:
            report["status"] = "checked-md-only"; event("done", "仅检查 MD：未执行排版或 PDF 验收"); save(); return report

        import pypandoc, typst
        from pypdf import PdfReader, PdfWriter
        from importlib.metadata import version
        pandoc = pypandoc.get_pandoc_path()
        report["versions"] = {k: version(k) for k in ("pypandoc_binary", "typst", "markdown-it-py", "pypdf")}
        report["versions"]["pandoc"] = str(pypandoc.get_pandoc_version())

        def convert(data, *args):
            c = subprocess.run([pandoc, "--sandbox", *args], input=data, encoding="utf8", capture_output=True, timeout=90)
            if c.returncode or c.stderr.strip(): raise ValueError("Pandoc: " + c.stderr.strip())
            return c.stdout

        event("4/6", "Pandoc 解析全文、核对本地资源、按深大本科模板组装排版源")
        doc = json.loads(convert(fixed, "-f", "markdown-smart", "-t", "json"))
        bib_path = Path(bib).resolve() if bib else None
        szu_meta, sections, present, extra = segment(doc, src.parent, out, bib_path, assets)
        for r, msg in extra:
            remaining.append(dict(rule=r, line=None, before=msg, after=None, level="review"))

        api_ver = doc.get("pandoc-api-version", [1, 23, 1])
        def sec_to_typst(blocks):
            if not blocks: return ""
            sub_doc = {"pandoc-api-version": api_ver, "meta": {}, "blocks": blocks}
            return convert(jd(sub_doc), "-f", "json", "-t", "typst", "--syntax-highlighting=none", "--wrap=none").strip()

        zh_typ = sec_to_typst(sections["zh"])
        body_typ = sec_to_typst(sections["body"])
        ref_typ = sec_to_typst(sections["ref"])
        ack_typ = sec_to_typst(sections["ack"])
        en_typ = sec_to_typst(sections["en"])
        app_typ = sec_to_typst(sections["appendix"])

        template = (BASE / "layout.typ").read_text(encoding="utf8")
        preamble = "\n".join([
            f"#let szu-reading = {'true' if reading else 'false'}",
            f"#let szu-twoside = {'true' if szu_meta['twoside'] else 'false'}",
            f"#let szu-anonymous = {'true' if szu_meta['anonymous'] else 'false'}",
            f"#let szu-has-bib = {'true' if bib_path else 'false'}",
            f"#let szu-info = {szu_meta['info_typ']}",
            "",
        ])
        report["font_mode"] = "reading-not-for-submission" if reading else "school"

        parts = [preamble, template]
        if not front:
            parts.append("#cover()\n#decl-page()\n")
        parts.append("#show: preface\n#outline-page()\n")
        if "zh" in present:
            parts.append(f"#abstract(keywords: {typst_array(szu_meta['keywords_zh'])})[\n{zh_typ}\n]\n")
        parts.append(
            "#show: szu-mainmatter\n"
            "#set table(stroke: none, inset: (x: 7pt, y: 2.5pt))\n"
            "#show table: it => block(stroke: (top: 0.8pt, bottom: 0.8pt), it)\n"
            f"{body_typ}\n"
        )
        if bib_path:
            parts.append("#bilingual-bibliography(full: false)\n")
        elif "ref" in present:
            parts.append(f"#szu-manual-references[\n{ref_typ}\n]\n")
        if "ack" in present:
            parts.append(f"#acknowledgement[\n{ack_typ}\n]\n")
        if "en" in present:
            parts.append(f"#abstract-en(keywords: {typst_array(szu_meta['keywords_en'])})[\n{en_typ}\n]\n")
        if "appendix" in present:
            parts.append(f"#show: appendix\n{app_typ}\n")

        write(out / "layout.generated.typ", "\n".join(parts))

        event("5/6", "Typst 按 modern-szu-thesis 排版 PDF；检查必需字体")
        paths = ([str(Path(font_dir).resolve())] if font_dir else []) + ([str(BASE / "fonts")] if reading else [])
        families = set(typst.Fonts(include_system_fonts=not reading, font_paths=paths).families())
        required = READING_FONTS if reading else SCHOOL_FONTS
        missing = sorted(required - families)
        if missing: raise ValueError("缺少字体（可用 --font-dir）：" + ", ".join(missing))
        data, warnings = typst.compile_with_warnings(
            str(out / "layout.generated.typ"),
            root=str(out),
            font_paths=paths,
            ignore_system_fonts=reading,
            package_path=str(PKG_PATH),
        )
        report["typesetter_warnings"] = [str(w) for w in warnings]
        if warnings: raise ValueError("排版器警告，未发布：" + "; ".join(report["typesetter_warnings"]))

        event("6/6", "校验 PDF 页尺寸、正文页码和可提取文字")
        from io import BytesIO
        reader = PdfReader(BytesIO(data))
        pages = [p.extract_text() or "" for p in reader.pages]
        if not any(re.search(r"(?:^|\n)\s*1\s*(?:\n|$)", p) for p in pages):
            raise ValueError("找不到正文第 1 页页码。")
        if bib_path:
            in_refs = False; refpages = []
            for page in pages:
                lines = [re.sub(r"\s+", "", s) for s in page.splitlines()]
                if "参考文献" in lines: in_refs = True
                if "致谢" in lines or "ABSTRACT" in lines or any(ln.startswith("附录") for ln in lines): in_refs = False
                if in_refs: refpages.append(page)
            if not refpages or re.search(r"https?://|\b10\.\d{4,9}/", "\n".join(refpages), re.I):
                remaining.append(dict(rule="REF", level="review", line=None, before="请核查文后 DOI/网址（命中或未能定位文后区域）；.bib 未修改。", after=None))

        front_count = 0
        if front:
            front_path = Path(front).resolve()
            if not front_path.is_file(): raise ValueError("--front 指定的 PDF 不存在。")
            w = PdfWriter(); f = PdfReader(front_path); front_count = len(f.pages)
            w.append(f); w.append(reader); stream = BytesIO(); w.write(stream); data = stream.getvalue()

        final = PdfReader(BytesIO(data))
        for i, p in enumerate(final.pages, 1):
            if abs(float(p.mediabox.width) - 595.28) > 2 or abs(float(p.mediabox.height) - 841.89) > 2:
                raise ValueError(f"第 {i} 页不是纵向 A4。")
        report["pdf"] = {
            "pages": len(final.pages),
            "front_pages": front_count,
            "auto_front": front is None,
            "sha256": hashlib.sha256(data).hexdigest(),
        }
        if not front:
            remaining.append(dict(rule="COVER", line=None, before="已由模板自动生成深圳大学封面与诚信声明；提交前请核对封面元数据，答辩后按要求手签扫描替换声明页。", after=None, level="review"))
        report["status"] = "built-needs-review"
        (out / "thesis.pdf").write_bytes(data)
        event("done", f"已输出 {len(final.pages)} 页；保留人工复核清单")
        save(); return report
    except Exception as e:
        report.update(status="failed", error=str(e)); event("failed", str(e)); save(); raise

if __name__ == "__main__":
    p = argparse.ArgumentParser(description=__doc__)
    p.add_argument("input"); p.add_argument("--out", required=True)
    p.add_argument("--bib"); p.add_argument("--front"); p.add_argument("--font-dir")
    p.add_argument("--check-only", action="store_true")
    p.add_argument("--reading", action="store_true")
    a = p.parse_args()
    try: run(a.input, a.out, bib=a.bib, front=a.front, font_dir=a.font_dir, check_only=a.check_only, reading=a.reading)
    except Exception as e: print("停止：" + str(e), file=sys.stderr); sys.exit(2)
