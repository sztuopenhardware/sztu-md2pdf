"""Conservative Markdown edits. Returns a new string; never writes the source."""
import re
from markdown_it import MarkdownIt

# A restricted dictionary, not a global SI converter.
MEASURE = re.compile(r"(?<![A-Za-z0-9_./:+-])([-+]?\d+(?:\.\d+)?)([ \t]*)(μm|µm|um|mm|cm|nm|ms|mV|MHz|kHz|Hz)(?![A-Za-z0-9_/^²³-]|\.[A-Za-z0-9])")
LABEL = re.compile(r"^(【(?:关键词|Key words|Keywords|摘要|Abstract)[：:]?】[：:]?)( *)(.+)$", re.I)
MANUAL = {"摘要":"zh","中文摘要":"zh","abstract":"en","英文摘要":"en","参考文献":"ref","致谢":"ack"}

def section_name(s):
    key = re.sub(r"\s+", "", s).lower()
    if key in MANUAL:
        return MANUAL[key]
    if key == "附录" or key.startswith("附录"):
        return "appendix"
    return "body"

def examine(source):
    lines = source.splitlines(keepends=True)
    issues, levels, seen, keys = [], [], [], set()
    area = None
    def issue(rule, line, old, new=None, level="review"):
        issues.append(dict(rule=rule, line=line, before=old, after=new, level=level))
    start = 0
    if lines and lines[0].strip() == "---":
        for i in range(1, len(lines)):
            if lines[i].strip() in ("---","..."):
                start = i+1
                break
        else:
            issue("CHECK",1,"YAML 元数据没有结束标记",level="error")
            return source, issues
    for i in range(1, max(1, start - 1)):
        yaml_line = lines[i].strip()
        if re.match(r"^keywords\s*:\s*\S+", yaml_line, re.I):
            keys.add("zh")
        elif re.match(r"^keywords-en\s*:\s*\S+", yaml_line, re.I):
            keys.add("en")
    masks = {i for i in range(start)}
    tokens = MarkdownIt("commonmark", {"html":True}).enable("table").parse("".join(lines[start:]))
    # Mask non-prose before looking for multi-line math. Do not interpret delimiters in code.
    for t in tokens:
        if t.map and t.type in ("fence","code_block","html_block","table_open","blockquote_open","bullet_list_open","ordered_list_open"):
            masks.update(range(start+t.map[0], start+t.map[1]))
    delim = None
    for i in range(start,len(lines)):
        if i in masks: continue
        s = lines[i].strip()
        if delim:
            masks.add(i)
            if delim in s: delim = None
        elif "$$" in s or r"\[" in s or r"\begin{" in s:
            masks.add(i)
            if "$$" in s and s.count("$$")%2: delim="$$"
            elif r"\[" in s and r"\]" not in s: delim=r"\]"
            elif m:=re.search(r"\\begin\{([^}]+)\}",s):
                end=r"\end{"+m[1]+"}"
                if end not in s: delim=end
    for j,t in enumerate(tokens):
        if not t.map: continue
        i = start+t.map[0]
        if i in masks: continue
        if t.type == "heading_open":
            title=tokens[j+1].content.strip()
            n=int(t.tag[1:])
            if n>3 or n>(levels[-1] if levels else 0)+1:
                issue("HEAD",i+1,"请确认标题层级（SZTU 模板最多支持三级标题）："+title,level="error")
            levels.append(n)
            if n==1:
                area=section_name(title)
                if area in ("zh","en","ref","ack") and area in seen:
                    issue("CHECK",i+1,"重复分区："+title,level="error")
                seen.append(area)
            if re.match(r"^(?:第[一二三四五六七八九十\d]+[章节]|\d+(?:\.\d+)*[.、]?\s|附录\s*[A-Za-z0-9一二三四五六七八九十](?![a-z]))",title):
                issue("HEAD",i+1,"手工标题编号可能与自动编号重复："+title,level="error")
            continue
        if t.type!="inline" or tokens[j-1].type!="paragraph_open": continue
        if area=="ref" and re.search(r"https?://|\bdoi\s*:|\b10\.\d{4,9}/",t.content,re.I):
            issue("REF",i+1,"文后发现 DOI/网址；核对是否为文章类型，不删除原始记录。")
        if any(x.type not in ("text","softbreak") for x in (t.children or [])): continue
        if any(c in t.content for c in ("$", "\\", "`")): continue
        for k in range(i,start+t.map[1]):
            if k in masks: continue
            line=lines[k].rstrip("\r\n")
            # Escaped text, math, code, URLs, HTML, links, paths, citations, identifiers
            # and Pandoc attributes are never modified. Mixed paragraphs are conservative.
            if re.search(r'[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):',line): continue
            new=line
            m=LABEL.fullmatch(line)
            if m and area in ("zh","en"):
                label, space, value=m.groups()
                norm_label = re.sub(r"[【】:\s：]", "", label).lower()
                zh = norm_label in ("摘要", "关键词")
                if (area=="zh")!=zh: continue
                keyword = norm_label in ("关键词", "keywords")
                if keyword:
                    keys.add(area)
                    # Commas, parentheses, quotes may be part of a single technical term.
                    if re.search(r"""[,，、()（）"“”]""",value):
                        issue("KZH" if zh else "KEN",k+1,"分隔符有歧义，请确认："+value)
                        continue
                if space!=" ":
                    new=label+" "+value
                    issue("ABSLABEL",k+1,line,new,"fixed")
                if keyword and value.rstrip().endswith((";","；")):
                    issue("KZH" if zh else "KEN",k+1,"关键词列表以分号结尾，请确认是否缺词。")
                elif keyword:
                    rule="KZH" if zh else "KEN"
                    if re.search(r"[;；]\s*[;；]",value):
                        issue(rule,k+1,"有空关键词，请确认："+value)
                    else:
                        changed=label+" "+re.sub(r"[ \t]*[;；][ \t]*","；" if zh else "; ",value)
                        if changed!=new: issue(rule,k+1,new,changed,"fixed"); new=changed
            elif area in ("body","zh","ack","appendix") and not line.startswith((" ",":","!","【")):
                def fix(m):
                    unit="μm" if m[3] in ("um","µm","μm") else m[3]
                    return m[1]+" "+unit
                changed=MEASURE.sub(fix,line)
                if changed!=line: issue("UNIT",k+1,line,changed,"fixed"); new=changed
            lines[k]=new+lines[k][len(line):]
    if "body" not in seen: issue("CHECK",None,"缺少一级正文章标题。",level="error")
    for a,name in (("zh","摘要"),("en","Abstract"),("ack","致谢")):
        if a not in seen: issue("CHECK",None,"未发现独立一级标题："+name)
        elif a in ("zh","en") and a not in keys: issue("CHECK",None,name+"：未识别关键词标签，请人工确认。")
    sztu_rank={"zh":0,"en":1,"body":2,"ref":3,"ack":4,"appendix":5}
    alt_rank={"zh":0,"body":1,"ref":2,"ack":3,"en":4,"appendix":5}
    sztu_ok=list(map(sztu_rank.get,seen))==sorted(map(sztu_rank.get,seen))
    alt_ok=list(map(alt_rank.get,seen))==sorted(map(alt_rank.get,seen))
    if not (sztu_ok or alt_ok):
        issue("CHECK",None,"本模板需要按中文摘要、Abstract、正文章、参考文献、致谢、附录排列（也兼容后置 Abstract）。",level="error")
    elif alt_ok and not sztu_ok and "en" in seen:
        issue("CHECK",None,"检测到英文摘要位于致谢之后；导出深圳技术大学本科 PDF 时将按模板规范置于中文摘要之后、正文之前。")
    return "".join(lines), issues
