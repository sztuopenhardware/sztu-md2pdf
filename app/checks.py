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

def taskbook_section_name(s):
    key = re.sub(r"[\s：:（）()]", "", s).lower()
    key = re.sub(r"^(?:[一二三四五六]、|\d+[.、])", "", key)
    if any(k in key for k in ("基本内容", "内容与要求", "任务要求")):
        return "content"
    if any(k in key for k in ("进度安排", "时间安排", "日程")):
        return "schedule"
    if any(k in key for k in ("参考文献", "需收集的资料", "参考资料")):
        return "references"
    if "选题信息" in key:
        return "topic"
    if "领导意见" in key:
        return "opinion"
    return "other"

def proposal_section_name(s):
    key = re.sub(r"[\s：:（）()、，,]", "", s).lower()
    key = re.sub(r"^(?:[一二三四五六]、|\d+[.、])", "", key)
    if any(k in key for k in ("选题的意义", "国内外发展", "选题背景", "立题依据", "研究意义")):
        return "significance"
    if any(k in key for k in ("研究内容", "主要内容")):
        return "content"
    if any(k in key for k in ("研究方法", "手段及步骤", "技术路线", "实施步骤")):
        return "methods"
    if any(k in key for k in ("参考文献", "参考资料")):
        return "references"
    if any(k in key for k in ("指导教师意见", "导师意见")):
        return "supervisor_opinion"
    if any(k in key for k in ("学院领导意见", "领导意见", "学院意见")):
        return "college_opinion"
    return "other"

def _parse_frontmatter_bounds(lines):
    if lines and lines[0].strip() == "---":
        for i in range(1, len(lines)):
            if lines[i].strip() in ("---", "..."):
                return i + 1, True
        return 0, False
    return 0, True

def _build_masks_and_tokens(lines, start):
    masks = set(range(start))
    tokens = MarkdownIt("commonmark", {"html": True}).enable("table").parse("".join(lines[start:]))
    for t in tokens:
        if t.map and t.type in ("fence", "code_block", "html_block", "table_open", "blockquote_open", "bullet_list_open", "ordered_list_open"):
            masks.update(range(start + t.map[0], start + t.map[1]))
    delim = None
    for i in range(start, len(lines)):
        if i in masks:
            continue
        s = lines[i].strip()
        if delim:
            masks.add(i)
            if delim in s:
                delim = None
        elif "$$" in s or r"\[" in s or r"\begin{" in s:
            masks.add(i)
            if "$$" in s and s.count("$$") % 2:
                delim = "$$"
            elif r"\[" in s and r"\]" not in s:
                delim = r"\]"
            elif m := re.search(r"\\begin\{([^}]+)\}", s):
                end = r"\end{" + m[1] + "}"
                if end not in s:
                    delim = end
    return tokens, masks

def _fix_unit_line(line):
    def fix(m):
        unit = "μm" if m[3] in ("um", "µm", "μm") else m[3]
        return m[1] + " " + unit
    return MEASURE.sub(fix, line)

def _examine_taskbook(source):
    lines = source.splitlines(keepends=True)
    issues = []
    def issue(rule, line, old, new=None, level="review"):
        issues.append(dict(rule=rule, line=line, before=old, after=new, level=level))

    start, closed = _parse_frontmatter_bounds(lines)
    if not closed:
        issue("TB-CHECK", 1, "YAML 元数据没有结束标记", level="error")
        return source, issues

    yaml_meta = {}
    for i in range(1, max(1, start - 1)):
        m_kv = re.match(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$", lines[i].strip())
        if m_kv:
            k, v = m_kv.group(1).lower(), m_kv.group(2).strip().strip("\"'")
            yaml_meta[k] = v

    meta_checks = [
        (("title",), "题目"),
        (("year", "cohort", "graduation-year", "grade"), "届次"),
        (("department", "college"), "学院"),
        (("major", "priormajor"), "专业"),
        (("class", "class-name", "class_name"), "班级"),
        (("student-id", "student_id"), "学号"),
        (("author", "student", "name"), "学生姓名"),
        (("supervisor",), "指导教师"),
    ]
    missing_fields = [label for keys, label in meta_checks if not any(yaml_meta.get(k) for k in keys)]
    if missing_fields:
        issue("TB-COVER", None, "封面元数据未填全（导出时将留空）：" + "、".join(missing_fields))

    nature = next((yaml_meta.get(k, "") for k in ("topic-nature", "nature") if yaml_meta.get(k)), "")
    if not nature:
        issue("TB-TOPIC", None, "未填写 topic-nature（毕业设计 / 毕业论文），第四栏将保持未勾选。")
    elif nature not in ("毕业设计", "毕业论文", "design", "thesis"):
        issue("TB-TOPIC", None, f"未能识别 topic-nature「{nature}」，请填「毕业设计」或「毕业论文」。")

    tsrc = next((yaml_meta.get(k, "") for k in ("topic-source", "source") if yaml_meta.get(k)), "")
    valid_sources = ("国家级", "省部级", "其他", "科研项目其他", "实践项目", "教师自拟", "学生自拟", "师生共拟")
    if not tsrc:
        issue("TB-TOPIC", None, "未填写 topic-source（国家级 / 省部级 / 其他 / 实践项目 / 教师自拟 / 学生自拟 / 师生共拟）。")
    elif tsrc not in valid_sources:
        issue("TB-TOPIC", None, f"未能识别 topic-source「{tsrc}」，请核对可选来源名称。")

    tokens, masks = _build_masks_and_tokens(lines, start)
    seen = set()
    area = "content"
    for j, t in enumerate(tokens):
        if not t.map:
            continue
        i = start + t.map[0]
        if t.type == "html_block":
            issue("TB-CHECK", i + 1, "含原生 HTML 块；为避免静默丢失，请改用语义 Markdown。", level="error")
            continue
        if i in masks:
            continue
        if t.type == "heading_open":
            title = tokens[j + 1].content.strip()
            n = int(t.tag[1:])
            if n == 1:
                sec = taskbook_section_name(title)
                if sec in ("content", "schedule", "references", "opinion") and sec in seen:
                    issue("TB-CHECK", i + 1, "重复的任务书分区：" + title, level="error")
                if sec != "other":
                    seen.add(sec)
                    area = sec
            continue
        if t.type != "inline" or j == 0 or tokens[j - 1].type != "paragraph_open":
            continue
        if any(x.type not in ("text", "softbreak") for x in (t.children or [])):
            continue
        if any(c in t.content for c in ("$", "\\", "`")):
            continue
        if area not in ("content", "schedule", "opinion"):
            continue
        for k in range(i, start + t.map[1]):
            if k in masks:
                continue
            line = lines[k].rstrip("\r\n")
            if re.search(r'[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):', line) or line.startswith((" ", ":", "!", "【")):
                continue
            changed = _fix_unit_line(line)
            if changed != line:
                issue("TB-CONTENT", k + 1, line, changed, "fixed")
                lines[k] = changed + lines[k][len(line):]

    for sec, label in (("content", "基本内容与要求"), ("schedule", "进度安排"), ("references", "需收集的资料和指导性参考文献")):
        if sec not in seen:
            issue("TB-CHECK", None, f"未发现一级标题「# {label}」，对应表格区域将留空。")

    return "".join(lines), issues

def _examine_proposal(source):
    lines = source.splitlines(keepends=True)
    issues = []
    def issue(rule, line, old, new=None, level="review"):
        issues.append(dict(rule=rule, line=line, before=old, after=new, level=level))

    start, closed = _parse_frontmatter_bounds(lines)
    if not closed:
        issue("PR-CHECK", 1, "YAML 元数据没有结束标记", level="error")
        return source, issues

    yaml_meta = {}
    for i in range(1, max(1, start - 1)):
        m_kv = re.match(r"^([A-Za-z0-9_-]+)\s*:\s*(.*)$", lines[i].strip())
        if m_kv:
            k, v = m_kv.group(1).lower(), m_kv.group(2).strip().strip("\"'")
            yaml_meta[k] = v

    meta_checks = [
        (("title",), "题目"),
        (("author", "student", "name"), "学生姓名"),
        (("student-id", "student_id"), "学号"),
        (("major", "priormajor"), "专业"),
        (("department", "college"), "学院"),
        (("supervisor",), "指导教师"),
    ]
    missing_fields = [label for keys, label in meta_checks if not any(yaml_meta.get(k) for k in keys)]
    if missing_fields:
        issue("PR-HEAD", None, "表头元数据未填全（导出时将留空）：" + "、".join(missing_fields))

    tokens, masks = _build_masks_and_tokens(lines, start)
    seen = set()
    area = "significance"
    for j, t in enumerate(tokens):
        if not t.map:
            continue
        i = start + t.map[0]
        if t.type == "html_block":
            issue("PR-CHECK", i + 1, "含原生 HTML 块；为避免静默丢失，请改用语义 Markdown。", level="error")
            continue
        if i in masks:
            continue
        if t.type == "heading_open":
            title = tokens[j + 1].content.strip()
            n = int(t.tag[1:])
            if n == 1:
                sec = proposal_section_name(title)
                if sec in ("significance", "content", "methods", "references", "supervisor_opinion", "college_opinion") and sec in seen:
                    issue("PR-CHECK", i + 1, "重复的开题报告分区：" + title, level="error")
                if sec != "other":
                    seen.add(sec)
                    area = sec
            continue
        if t.type != "inline" or j == 0 or tokens[j - 1].type != "paragraph_open":
            continue
        if any(x.type not in ("text", "softbreak") for x in (t.children or [])):
            continue
        if any(c in t.content for c in ("$", "\\", "`")):
            continue
        if area not in ("significance", "content", "methods", "supervisor_opinion", "college_opinion"):
            continue
        for k in range(i, start + t.map[1]):
            if k in masks:
                continue
            line = lines[k].rstrip("\r\n")
            if re.search(r'[\x60$\\<>{}\[\]|/#@_*=&~]|(?:https?|mailto):', line) or line.startswith((" ", ":", "!", "【")):
                continue
            changed = _fix_unit_line(line)
            if changed != line:
                issue("PR-BODY", k + 1, line, changed, "fixed")
                lines[k] = changed + lines[k][len(line):]

    for sec, label in (
        ("significance", "本选题的意义及国内外发展状况"),
        ("content", "研究内容"),
        ("methods", "研究方法、手段及步骤"),
        ("references", "参考文献"),
    ):
        if sec not in seen:
            issue("PR-CHECK", None, f"未发现一级标题「# {label}」，对应表格区域将留空。")

    return "".join(lines), issues

def examine(source, doc_type="thesis"):
    if doc_type == "taskbook":
        return _examine_taskbook(source)
    if doc_type == "proposal":
        return _examine_proposal(source)
    if doc_type != "thesis":
        raise ValueError("未知文档类型：" + str(doc_type))
    lines = source.splitlines(keepends=True)
    issues, levels, seen, keys = [], [], [], set()
    area = None
    def issue(rule, line, old, new=None, level="review"):
        issues.append(dict(rule=rule, line=line, before=old, after=new, level=level))
    start, closed = _parse_frontmatter_bounds(lines)
    if not closed:
        issue("CHECK",1,"YAML 元数据没有结束标记",level="error")
        return source, issues
    for i in range(1, max(1, start - 1)):
        yaml_line = lines[i].strip()
        if re.match(r"^keywords\s*:\s*\S+", yaml_line, re.I):
            keys.add("zh")
        elif re.match(r"^keywords-en\s*:\s*\S+", yaml_line, re.I):
            keys.add("en")
    tokens, masks = _build_masks_and_tokens(lines, start)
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
                changed=_fix_unit_line(line)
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
