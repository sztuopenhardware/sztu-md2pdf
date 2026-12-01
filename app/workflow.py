"""Offline Markdown -> inspection / repair -> Pandoc AST -> Typst (SZTU-Thesis-Latex-Template port) -> audited PDF."""
import argparse, datetime, difflib, hashlib, json, re, shutil, subprocess, sys, time
from pathlib import Path
from urllib.parse import unquote, urlsplit
from checks import examine, proposal_section_name, section_name, taskbook_section_name

BASE = Path(__file__).resolve().parent
ASSETS_DIR = BASE / "assets"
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

def parse_supervisor(meta, keys, title_key=None, default_pair=("指导教师", "")):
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
    if title_key and meta_str(meta, title_key):
        return (default_pair[0], meta_str(meta, title_key))
    return default_pair

def format_sztu_date(val):
    val = val.strip()
    if not val:
        today = datetime.date.today()
        return f"{today.year}年{today.month}月{today.day}日"
    m = re.fullmatch(r"(\d{4})[-/.](\d{1,2})[-/.](\d{1,2})", val)
    if m:
        y, mo, d = map(int, m.groups())
        try:
            datetime.date(y, mo, d)
            return f"{y}年{mo}月{d}日"
        except ValueError:
            pass
    return val

def extract_sztu_info(meta):
    raw_title = meta_list(meta, "title")
    title_lines = []
    for item in raw_title:
        for part in item.replace("\\\\", "\n").splitlines():
            p = part.strip()
            if p:
                title_lines.append(p)
    if not title_lines:
        title_lines = ["深圳技术大学本科毕业论文"]
    elif len(title_lines) > 2:
        title_lines = [title_lines[0], "".join(title_lines[1:])]
    title_single = "".join(title_lines)

    sup_name, sup_title = parse_supervisor(meta, ("supervisor",), title_key="supervisor-title")

    kw_zh = []
    for item in meta_list(meta, "keywords", "keywords-zh"):
        kw_zh.extend([k.strip() for k in re.split(r"[;；]", item) if k.strip()])
    kw_en = []
    for item in meta_list(meta, "keywords-en", "keywords_en"):
        kw_en.extend([k.strip() for k in re.split(r"[;；]", item) if k.strip()])

    fields = [
        f"title: {typst_array(title_lines)}",
        f"title-single: {typst_str(title_single)}",
        f"title-en: {typst_str(meta_str(meta, 'title-en', 'title_en', default='Shenzhen Technology University Undergraduate Thesis'))}",
        f"author: {typst_str(meta_str(meta, 'author', default='姓名'))}",
        f"student-id: {typst_str(meta_str(meta, 'student-id', 'student_id', default='2022000000'))}",
        f"department: {typst_str(meta_str(meta, 'department', 'college', default='学院名称'))}",
        f"major: {typst_str(meta_str(meta, 'major', 'priormajor', default='专业名称'))}",
        f"supervisor: {typst_str(sup_name)}",
        f"supervisor-title: {typst_str(sup_title)}",
        f"submit-date: {typst_str(format_sztu_date(meta_str(meta, 'submit-date', 'submit_date', 'date')))}",
    ]

    info_typ = "(\n  " + ",\n  ".join(fields) + ",\n)"
    return dict(
        title=title_single,
        info_typ=info_typ,
        anonymous=meta_bool(meta, "anonymous", "blind-review", default=False),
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
            return f"#super[#link(<sztu-ref-{n}>)[\\[{n}\\]]]"
    def repl_num(m):
        n = int(m.group(0))
        return f"#link(<sztu-ref-{n}>)[{n}]" if n in ref_nums else str(n)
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

def normalize_topic_nature(val):
    s = re.sub(r"\s+", "", str(val or "")).lower()
    if s in ("毕业设计", "design"):
        return "毕业设计"
    if s in ("毕业论文", "thesis"):
        return "毕业论文"
    return ""

def normalize_topic_source(val):
    s = re.sub(r"\s+", "", str(val or ""))
    mapping = {
        "国家级": "国家级",
        "省部级": "省部级",
        "其他": "其他",
        "科研项目其他": "其他",
        "实践项目": "实践项目",
        "教师自拟": "教师自拟",
        "学生自拟": "学生自拟",
        "师生共拟": "师生共拟",
    }
    return mapping.get(s, "")

def parse_opinion_date(val):
    s = str(val or "").strip()
    if not s:
        return ("", "", "")
    m = re.fullmatch(r"(\d{4})[-/.年](\d{1,2})[-/.月](\d{1,2})日?", s)
    if m:
        y, mo, d = m.groups()
        return (y, str(int(mo)), str(int(d)))
    return ("", "", "")

def extract_taskbook_info(meta):
    raw_title = meta_list(meta, "title")
    title_lines = []
    for item in raw_title:
        for part in item.replace("\\\\", "\n").splitlines():
            p = part.strip()
            if p:
                title_lines.append(p)
    if len(title_lines) > 2:
        title_lines = [title_lines[0], "".join(title_lines[1:])]
    title_single = "".join(title_lines)

    sup_raw = meta_list(meta, "supervisor")
    sup_name = sup_raw[0] if sup_raw else ""
    op_y, op_m, op_d = parse_opinion_date(meta_str(meta, "opinion-date", "opinion_date"))

    info = {
        "title": title_lines,
        "title-single": title_single,
        "year": meta_str(meta, "year", "cohort", "graduation-year", "grade"),
        "department": meta_str(meta, "department", "college"),
        "major": meta_str(meta, "major", "priormajor"),
        "class-name": meta_str(meta, "class", "class-name", "class_name"),
        "student-id": meta_str(meta, "student-id", "student_id"),
        "author": meta_str(meta, "author", "student", "name"),
        "supervisor": sup_name,
        "topic-nature": normalize_topic_nature(meta_str(meta, "topic-nature", "nature")),
        "topic-source": normalize_topic_source(meta_str(meta, "topic-source", "source")),
        "research-other": meta_str(meta, "research-other", "source-other"),
        "project-id": meta_str(meta, "project-id", "project_id"),
        "supervisor-sign": meta_str(meta, "supervisor-sign", "supervisor_sign"),
        "college-opinion": meta_str(meta, "college-opinion", "college_opinion"),
        "college-sign": meta_str(meta, "college-sign", "college_sign"),
        "opinion-year": op_y,
        "opinion-month": op_m,
        "opinion-day": op_d,
    }
    fields = []
    for k, v in info.items():
        if k == "title":
            fields.append(f"title: {typst_array(v)}")
        else:
            fields.append(f"{k}: {typst_str(v)}")
    info_typ = "(\n  " + ",\n  ".join(fields) + ",\n)"
    return dict(info=info, info_typ=info_typ)

def extract_proposal_info(meta):
    raw_title = meta_list(meta, "title")
    title_lines = []
    for item in raw_title:
        for part in item.replace("\\\\", "\n").splitlines():
            p = part.strip()
            if p:
                title_lines.append(p)
    if len(title_lines) > 2:
        title_lines = [title_lines[0], "".join(title_lines[1:])]
    title_single = "".join(title_lines)

    sup_raw = meta_list(meta, "supervisor")
    sup_name = sup_raw[0] if sup_raw else ""
    st_y, st_m, st_d = parse_opinion_date(meta_str(meta, "student-date", "student_date"))
    op_y, op_m, op_d = parse_opinion_date(meta_str(meta, "opinion-date", "opinion_date"))

    info = {
        "title": title_lines,
        "title-single": title_single,
        "author": meta_str(meta, "author", "student", "name"),
        "student-id": meta_str(meta, "student-id", "student_id"),
        "major": meta_str(meta, "major", "priormajor"),
        "department": meta_str(meta, "department", "college"),
        "supervisor": sup_name,
        "student-sign": meta_str(meta, "student-sign", "student_sign"),
        "student-year": st_y,
        "student-month": st_m,
        "student-day": st_d,
        "supervisor-opinion": meta_str(meta, "supervisor-opinion", "supervisor_opinion"),
        "supervisor-sign": meta_str(meta, "supervisor-sign", "supervisor_sign"),
        "college-opinion": meta_str(meta, "college-opinion", "college_opinion"),
        "college-sign": meta_str(meta, "college-sign", "college_sign"),
        "opinion-year": op_y,
        "opinion-month": op_m,
        "opinion-day": op_d,
    }
    fields = []
    for k, v in info.items():
        if k == "title":
            fields.append(f"title: {typst_array(v)}")
        else:
            fields.append(f"{k}: {typst_str(v)}")
    info_typ = "(\n  " + ",\n  ".join(fields) + ",\n)"
    return dict(info=info, info_typ=info_typ)

def _prepare_block_nodes(block, base, dest, assets, seen_ids, issues, check_media_captions=True):
    cited = False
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
            if check_media_captions and not textof(n["c"][1]).strip():
                issues.append(("FIG", "图片缺少说明：" + url))
        if check_media_captions and t == "Table" and not textof(n["c"][1]).strip():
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
    return cited

def segment_taskbook(doc, base, dest, assets=None):
    meta = doc["meta"]
    tb_meta = extract_taskbook_info(meta)
    issues = []
    seen_ids = set()
    sections = {"content": [], "schedule": [], "references": [], "opinion": []}
    area = "content"
    for block in doc["blocks"]:
        cited = _prepare_block_nodes(block, base, dest, assets, seen_ids, issues, check_media_captions=False)
        if cited:
            raise ValueError("任务书模式不支持 [@key] 自动文献引用，请直接填写参考文献条目。")
        if block.get("t") == "Header":
            lvl = block["c"][0]
            htext = textof(block["c"][2]).strip()
            if lvl == 1:
                sec = taskbook_section_name(htext)
                if sec in ("content", "schedule", "references", "opinion"):
                    area = sec
                    continue
                if sec == "topic":
                    area = "topic"
                    continue
            if area == "topic":
                continue
            block = {"t": "Para", "c": [{"t": "Strong", "c": block["c"][2]}]}
        if area == "topic":
            continue
        sections[area].append(block)
    return tb_meta, sections, issues

def segment_proposal(doc, base, dest, assets=None):
    meta = doc["meta"]
    pr_meta = extract_proposal_info(meta)
    issues = []
    seen_ids = set()
    sections = {
        "significance": [],
        "content": [],
        "methods": [],
        "references": [],
        "supervisor_opinion": [],
        "college_opinion": [],
    }
    area = "significance"
    for block in doc["blocks"]:
        cited = _prepare_block_nodes(block, base, dest, assets, seen_ids, issues, check_media_captions=False)
        if cited:
            raise ValueError("开题报告模式不支持 [@key] 自动文献引用，请直接填写参考文献条目。")
        if block.get("t") == "Header":
            lvl = block["c"][0]
            htext = textof(block["c"][2]).strip()
            if lvl == 1:
                sec = proposal_section_name(htext)
                if sec in sections:
                    area = sec
                    continue
                block = {"t": "Header", "c": [2, block["c"][1], block["c"][2]]}
        sections[area].append(block)

    ref_nums = set()
    for block in sections["references"]:
        if block.get("t") == "Para":
            m_ref = re.match(r"^\s*\[(\d+)\]", textof(block["c"]))
            if m_ref:
                n = int(m_ref.group(1))
                if n not in ref_nums:
                    ref_nums.add(n)
                    block["c"].insert(0, {"t": "RawInline", "c": ["typst", f"#box[]<sztu-ref-{n}>"]})
    if ref_nums:
        for sec in ("significance", "content", "methods", "supervisor_opinion", "college_opinion"):
            sections[sec] = rewrite_citation_superscripts(sections[sec], ref_nums)

    return pr_meta, sections, issues

def segment(doc, base, dest, bib, assets=None):
    meta = doc["meta"]
    if "chapters" in meta: raise ValueError("检测到 Harness 的章节清单；请先合成单篇 MD，不能只转换 main.md。")
    if "bibliography" in meta and not bib: raise ValueError("请用 --bib 指定本地文献库。")
    if any(k in meta for k in ("include-before", "include-after", "header-includes", "abstract", "csl")):
        raise ValueError("不执行元数据中的插入内容或隐式样式；摘要请写为一级标题，参考文献使用 --bib。")

    sztu_meta = extract_sztu_info(meta)
    issues = []
    cited = False
    seen_ids = set()
    sections = {"zh": [], "en": [], "body": [], "ref": [], "ack": [], "appendix": []}
    present = set()
    area = None

    for block in doc["blocks"]:
        if _prepare_block_nodes(block, base, dest, assets, seen_ids, issues, check_media_captions=True):
            cited = True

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
                        block["c"].insert(0, {"t": "RawInline", "c": ["typst", f"#box[]<sztu-ref-{n}>"]})
        if ref_nums:
            for sec in ("zh", "en", "body", "ack", "appendix"):
                sections[sec] = rewrite_citation_superscripts(sections[sec], ref_nums)

    zh_blocks, kw_zh = process_abstract_blocks(sections["zh"], zh=True, fallback_keywords=sztu_meta["keywords_zh"])
    en_blocks, kw_en = process_abstract_blocks(sections["en"], zh=False, fallback_keywords=sztu_meta["keywords_en"])
    sections["zh"] = zh_blocks
    sections["en"] = en_blocks
    sztu_meta["keywords_zh"] = kw_zh
    sztu_meta["keywords_en"] = kw_en
    return sztu_meta, sections, present, issues

def run(src, out, *, bib=None, front=None, font_dir=None, check_only=False, assets=None, reading=False, doc_type="thesis"):
    if doc_type not in ("thesis", "taskbook", "proposal"):
        raise ValueError("未知文档类型：" + str(doc_type))
    start = time.perf_counter(); src = Path(src).resolve(); out = Path(out).resolve()
    if not src.is_file(): raise ValueError("输入文件不存在。")
    if out.exists() and any(out.iterdir()): raise ValueError("输出目录非空；请选择新的目录。原结果不会被覆盖。")
    out.mkdir(parents=True, exist_ok=True)
    if doc_type == "taskbook":
        active_rules = PROFILE["taskbook_rules"]
        profile_name = "深圳技术大学（SZTU）· 本科毕业论文（设计）任务书模板"
    elif doc_type == "proposal":
        active_rules = PROFILE["proposal_rules"]
        profile_name = "深圳技术大学（SZTU）· 本科毕业论文（设计）开题报告模板"
    else:
        active_rules = PROFILE["rules"]
        profile_name = PROFILE["version"]
    report = {
        "input": src.name,
        "doc_type": doc_type,
        "profile": profile_name,
        "status": "running",
        "events": [],
        "manual": [r for r in active_rules if any(s in r["mode"] for s in ("人工", "复核", "排版"))],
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
        fixed, found = examine(source, doc_type=doc_type); report["findings_before"] = found
        event("3/6", "保存修订副本和差异；重新检查")
        (out / "fixed.md").write_bytes(fixed.encode("utf8"))
        patch = "".join(difflib.unified_diff(source.splitlines(True), fixed.splitlines(True), fromfile=src.name, tofile="fixed.md"))
        (out / "changes.diff").write_bytes(patch.encode("utf8"))
        again, remaining = examine(fixed, doc_type=doc_type)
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

        event("4/6", "Pandoc 解析全文、核对本地资源、按深技大本科模板组装排版源")
        doc = json.loads(convert(fixed, "-f", "markdown-smart", "-t", "json"))
        api_ver = doc.get("pandoc-api-version", [1, 23, 1])
        def sec_to_typst(blocks):
            if not blocks: return ""
            sub_doc = {"pandoc-api-version": api_ver, "meta": {}, "blocks": blocks}
            return convert(jd(sub_doc), "-f", "json", "-t", "typst", "--syntax-highlighting=none", "--wrap=none").strip()

        paths = ([str(Path(font_dir).resolve())] if font_dir else []) + ([str(BASE / "fonts")] if reading else [])
        families = set(typst.Fonts(include_system_fonts=not reading, font_paths=paths).families())
        required = READING_FONTS if reading else SCHOOL_FONTS
        missing = sorted(required - families)
        if missing: raise ValueError("缺少字体（可用 --font-dir）：" + ", ".join(missing))
        report["font_mode"] = "reading-not-for-submission" if reading else "school"

        bib_path = Path(bib).resolve() if (bib and doc_type == "thesis") else None
        if doc_type == "taskbook":
            tb_meta, sections, extra = segment_taskbook(doc, src.parent, out, assets)
            for r, msg in extra:
                remaining.append(dict(rule=r, line=None, before=msg, after=None, level="review"))
            c_typ = sec_to_typst(sections["content"])
            s_typ = sec_to_typst(sections["schedule"])
            r_typ = sec_to_typst(sections["references"])
            o_typ = sec_to_typst(sections["opinion"])
            has_xingkai = (not reading) and ("STXingkai" in families)
            template = (BASE / "taskbook_layout.typ").read_text(encoding="utf8")
            preamble = "\n".join([
                f"#let sztu-reading = {'true' if reading else 'false'}",
                f"#let sztu-has-xingkai = {'true' if has_xingkai else 'false'}",
                f"#let tb-info = {tb_meta['info_typ']}",
                "",
            ])
            table_call = "\n".join([
                "#sztu-taskbook-cover()",
                "#sztu-taskbook-notice()",
                "#sztu-taskbook-table(",
                f"  has-content: {'true' if bool(c_typ) else 'false'},",
                f"  has-schedule: {'true' if bool(s_typ) else 'false'},",
                f"  has-references: {'true' if bool(r_typ) else 'false'},",
                f"  has-opinion: {'true' if bool(o_typ) else 'false'},",
                f"  content: [{c_typ}],",
                f"  schedule: [{s_typ}],",
                f"  references: [{r_typ}],",
                f"  opinion: [{o_typ}],",
                ")",
                "",
            ])
            write(out / "layout.generated.typ", "\n".join([preamble, template, table_call]))
            front = None
        elif doc_type == "proposal":
            pr_meta, sections, extra = segment_proposal(doc, src.parent, out, assets)
            for r, msg in extra:
                remaining.append(dict(rule=r, line=None, before=msg, after=None, level="review"))
            sig_typ = sec_to_typst(sections["significance"])
            cnt_typ = sec_to_typst(sections["content"])
            mth_typ = sec_to_typst(sections["methods"])
            ref_typ = sec_to_typst(sections["references"])
            sup_op_typ = sec_to_typst(sections["supervisor_opinion"])
            col_op_typ = sec_to_typst(sections["college_opinion"])
            template = (BASE / "proposal_layout.typ").read_text(encoding="utf8")
            preamble = "\n".join([
                f"#let sztu-reading = {'true' if reading else 'false'}",
                f"#let pr-info = {pr_meta['info_typ']}",
                "",
            ])
            proposal_call = "\n".join([
                "#sztu-proposal(",
                f"  has-significance: {'true' if bool(sig_typ) else 'false'},",
                f"  has-content: {'true' if bool(cnt_typ) else 'false'},",
                f"  has-methods: {'true' if bool(mth_typ) else 'false'},",
                f"  has-references: {'true' if bool(ref_typ) else 'false'},",
                f"  has-supervisor-opinion: {'true' if bool(sup_op_typ) else 'false'},",
                f"  has-college-opinion: {'true' if bool(col_op_typ) else 'false'},",
                f"  significance: [\n{sig_typ}\n  ],",
                f"  content: [\n{cnt_typ}\n  ],",
                f"  methods: [\n{mth_typ}\n  ],",
                f"  references: [\n{ref_typ}\n  ],",
                f"  supervisor-opinion: [\n{sup_op_typ}\n  ],",
                f"  college-opinion: [\n{col_op_typ}\n  ],",
                ")",
                "",
            ])
            write(out / "layout.generated.typ", "\n".join([preamble, template, proposal_call]))
            front = None
        else:
            sztu_meta, sections, present, extra = segment(doc, src.parent, out, bib_path, assets)
            for r, msg in extra:
                remaining.append(dict(rule=r, line=None, before=msg, after=None, level="review"))

            zh_typ = sec_to_typst(sections["zh"])
            en_typ = sec_to_typst(sections["en"])
            body_typ = sec_to_typst(sections["body"])
            ref_typ = sec_to_typst(sections["ref"])
            ack_typ = sec_to_typst(sections["ack"])
            app_typ = sec_to_typst(sections["appendix"])

            has_zhongsong = (not reading) and ("STZhongsong" in families)
            has_calibri = (not reading) and ("Calibri" in families)

            if not front:
                banner = ASSETS_DIR / "school_title.pdf"
                if not banner.is_file():
                    raise ValueError("缺少学校封面横幅资源：app/assets/school_title.pdf")
                (out / "assets").mkdir(exist_ok=True)
                shutil.copyfile(banner, out / "assets" / "school_title.pdf")

            template = (BASE / "layout.typ").read_text(encoding="utf8")
            preamble = "\n".join([
                f"#let sztu-reading = {'true' if reading else 'false'}",
                f"#let sztu-has-zhongsong = {'true' if has_zhongsong else 'false'}",
                f"#let sztu-has-calibri = {'true' if has_calibri else 'false'}",
                f"#let sztu-anonymous = {'true' if sztu_meta['anonymous'] else 'false'}",
                f"#let sztu-has-bib = {'true' if bib_path else 'false'}",
                f"#let sztu-info = {sztu_meta['info_typ']}",
                "",
            ])

            parts = [preamble, template]
            if not front:
                parts.append("#sztu-cover()\n#sztu-declaration()\n")
            parts.append("#sztu-toc()\n")
            if "zh" in present or "en" in present:
                parts.append("#{\n  show: sztu-abstract-pages")
                if "zh" in present:
                    parts.append(f"  sztu-abstract-cn(keywords: {typst_array(sztu_meta['keywords_zh'])})[\n{zh_typ}\n  ]")
                if "en" in present:
                    parts.append(f"  sztu-abstract-en(keywords: {typst_array(sztu_meta['keywords_en'])})[\n{en_typ}\n  ]")
                parts.append("}\n")
            parts.append(f"#show: sztu-mainmatter\n{body_typ}\n")
            if bib_path:
                parts.append("#sztu-bibliography()\n")
            elif "ref" in present:
                parts.append(f"#sztu-manual-references[\n{ref_typ}\n]\n")
            if "ack" in present:
                parts.append(f"#sztu-acknowledgement[\n{ack_typ}\n]\n")
            if "appendix" in present:
                parts.append(f"#show: sztu-appendix\n{app_typ}\n")

            write(out / "layout.generated.typ", "\n".join(parts))

        event("5/6", "Typst 按 SZTU 本科模板排版 PDF；检查必需字体")
        data, warnings = typst.compile_with_warnings(
            str(out / "layout.generated.typ"),
            root=str(out),
            font_paths=paths,
            ignore_system_fonts=reading,
        )
        report["typesetter_warnings"] = [str(w) for w in warnings]
        if warnings: raise ValueError("排版器警告，未发布：" + "; ".join(report["typesetter_warnings"]))

        event("6/6", "校验 PDF 页尺寸、版式结构与可提取文字")
        from io import BytesIO
        reader = PdfReader(BytesIO(data))
        pages = [p.extract_text() or "" for p in reader.pages]
        if doc_type == "taskbook":
            if len(pages) < 4:
                raise ValueError("任务书 PDF 页数异常（少于 4 页）。")
            joined = re.sub(r"\s+", "", "\n".join(pages))
            for marker in ("深圳技术大学", "本科毕业论文(设计)任务书", "本科生毕业论文（设计）须知", "题目名称", "一、毕业论文(设计)基本内容与要求", "四、选题信息", "学院领导意见"):
                if marker not in joined:
                    raise ValueError(f"任务书 PDF 缺少关键内容：{marker}")
        elif doc_type == "proposal":
            if len(pages) < 2:
                raise ValueError("开题报告 PDF 页数异常（少于 2 页）。")
            joined = re.sub(r"\s+", "", "\n".join(pages))
            for marker in (
                "深圳技术大学本科毕业论文（设计）",
                "开题报告",
                "本选题的意义及国内外发展状况",
                "研究内容",
                "研究方法、手段及步骤",
                "参考文献",
                "学生签名",
                "指导教师意见",
                "学院领导意见",
            ):
                if marker not in joined:
                    raise ValueError(f"开题报告 PDF 缺少关键内容：{marker}")
            last_norm = re.sub(r"\s+", "", pages[-1])
            for marker in ("学生签名", "指导教师意见", "学院领导意见"):
                if marker not in last_norm:
                    raise ValueError(f"开题报告独立签字末页缺少关键内容：{marker}")
            for forbidden in ("参考文献", "研究内容", "本选题的意义"):
                if forbidden in last_norm:
                    raise ValueError(f"开题报告独立签字末页混入了前文内容：{forbidden}")
        else:
            if not any(re.search(r"第\s*1\s*页\s*[，,]\s*共\s*\d+\s*页", p) for p in pages):
                raise ValueError("找不到正文「第 1 页，共 N 页」页码。")
            if bib_path:
                in_refs = False; refpages = []
                for page in pages:
                    lines = [re.sub(r"\s+", "", s) for s in page.splitlines()]
                    if "参考文献" in lines: in_refs = True
                    if "致谢" in lines or any(ln.startswith("附录") for ln in lines): in_refs = False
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
        if doc_type == "thesis" and not front:
            remaining.append(dict(rule="COVER", line=None, before="已由模板自动生成深圳技术大学封面与诚信声明；提交前请核对封面元数据，答辩后按要求手签扫描替换声明页。", after=None, level="review"))
        elif doc_type == "taskbook":
            remaining.append(dict(rule="TB-COVER", line=None, before="已按深圳技术大学任务书模板生成封面、须知页与任务书主表；打印提交前请核对学院、学号、选题勾选及签字栏。", after=None, level="review"))
        elif doc_type == "proposal":
            remaining.append(dict(rule="PR-HEAD", line=None, before="已按深圳技术大学开题报告模板生成表头、四大正文栏及独立签字末页；打印提交前请核对表头信息与签字栏。", after=None, level="review"))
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
    p.add_argument("--doc-type", choices=("thesis", "taskbook", "proposal"), default="thesis")
    a = p.parse_args()
    try: run(a.input, a.out, bib=a.bib, front=a.front, font_dir=a.font_dir, check_only=a.check_only, reading=a.reading, doc_type=a.doc_type)
    except Exception as e: print("停止：" + str(e), file=sys.stderr); sys.exit(2)
