import json, math, re, tempfile, unittest, contextlib, io
from pathlib import Path
from checks import examine
from workflow import run, BASE, PROFILE
from pypdf import PdfReader
import typst

class Flow(unittest.TestCase):
    def test_safe_and_idempotent(self):
        text = "# 结果\n\n测得27.5um，延迟3ms。\n"
        fixed, items = examine(text)
        self.assertIn("27.5 μm，延迟3 ms", fixed)
        self.assertEqual(examine(fixed)[0], fixed)
        self.assertEqual(next(x["line"] for x in items if x["rule"] == "UNIT"), 3)

    def test_protect(self):
        samples = [
            "`a 27um`", "[27um](a2ms.md)", "仪器 $x=27um$", "https://a.test/27um",
            "ADC2ms 或 data27um.txt", "    脚本 7um", "~~~bash\n27um\n~~~", "$$\n27um\n$$",
            "> 27um", "<!-- 27um -->", "| 27um |\n|---|\n| 3ms |",
            r"\begin{equation}" + "\n27um\n" + r"\end{equation}",
        ]
        for sample in samples:
            with self.subTest(sample=sample):
                text = "# 方法\n\n" + sample + "\n"
                self.assertEqual(examine(text)[0], text)

    def test_keywords(self):
        s = "# 摘要\n\n【关键词】 传感; 测量\n\n# Abstract\n\n【Key words】 sensor；reading\n\n# 结论\n"
        self.assertIn("传感；测量", examine(s)[0])
        self.assertIn("sensor; reading", examine(s)[0])
        with_comma = s.replace("传感; 测量", "测量，估计; 反馈")
        self.assertIn("测量，估计; 反馈", examine(with_comma)[0])

    def test_missing_structure(self):
        for h in ["### 跳级", "## 起始", "# 1. 重复", "# 章\n\n## 节\n\n### 小节\n\n#### 四级超限", "# 摘要\n\n# 致谢\n\n# 正文"]:
            with self.subTest(h=h):
                self.assertTrue(any(x["level"] == "error" for x in examine(h + "\n")[1]))

    def test_ref_kept(self):
        s = "# 方法\n\n# 参考文献\n\n[1] https://doi.org/10.1111/example\n"
        fixed, issues = examine(s)
        self.assertEqual(fixed, s)
        self.assertIn("REF", [i["rule"] for i in issues])

    def test_pipeline(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            out = Path(t) / "out"
            src = BASE / "examples/thesis.md"
            data = src.read_bytes()
            rep = run(src, out)
            self.assertEqual(src.read_bytes(), data)
            self.assertEqual(rep["typesetter_warnings"], [])
            self.assertTrue(rep["pdf"]["auto_front"])
            reader = PdfReader(out / "thesis.pdf")
            pages = [p.extract_text() or "" for p in reader.pages]
            self.assertEqual(len(pages), 12)
            self.assertEqual(len(rep["events"]), 7)
            full_text = "\n".join(pages)
            self.assertIn("深圳技术大学", pages[0])
            self.assertIn("本科毕业论文（设计）", pages[0])
            self.assertIn("2026年5月20日", re.sub(r"\s+", "", pages[0]))
            self.assertEqual(pages[1].strip(), "")
            self.assertIn("深圳技术大学本科毕业论文（设计）诚信声明", pages[2])
            self.assertEqual(pages[3].strip(), "")
            self.assertIn("目", pages[4])
            self.assertIn("1.", pages[4])
            self.assertEqual(pages[5].strip(), "")
            self.assertIn("I", pages[6])
            self.assertIn("II", pages[7])
            self.assertIn("深圳技术大学本科毕业论文—微结构位移测量的重复性分析", pages[8])
            self.assertIn("第 1 页，共", pages[8])
            toc_targets = self._link_targets(reader, 4)
            self.assertIn(6, toc_targets)
            self.assertIn(7, toc_targets)
            self.assertIn(8, toc_targets)
            pitches = self._toc_line_pitches(reader.pages[4])
            self.assertTrue(len(pitches) >= 5)
            for dy in pitches:
                self.assertAlmostEqual(dy, 24.15, delta=0.25)
            self.assertIn("表 1", full_text)
            self.assertIn("(1.1)", full_text)
            self.assertIn("附录 1", full_text)
            with self.assertRaises(ValueError):
                run(src, out)

    def test_reading_mode(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            out = Path(t) / "out"
            rep = run(BASE / "examples/thesis.md", out, reading=True)
            self.assertEqual(rep["font_mode"], "reading-not-for-submission")
            self.assertEqual(rep["typesetter_warnings"], [])
            reader = PdfReader(out / "thesis.pdf")
            self.assertEqual(len(reader.pages), 12)
            pitches = self._toc_line_pitches(reader.pages[4])
            self.assertTrue(len(pitches) >= 5)
            for dy in pitches:
                self.assertAlmostEqual(dy, 24.15, delta=0.25)

    def test_front_override(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            tmp = Path(t)
            front_pdf = tmp / "front.pdf"
            front_pdf.write_bytes(typst.compile(b'#set page(paper: "a4")\nCUSTOM_FRONT_PAGE\n'))
            out = tmp / "out"
            rep = run(BASE / "examples/thesis.md", out, front=front_pdf, reading=True)
            self.assertFalse(rep["pdf"]["auto_front"])
            self.assertEqual(rep["pdf"]["front_pages"], 1)
            pages = [p.extract_text() or "" for p in PdfReader(out / "thesis.pdf").pages]
            self.assertEqual(len(pages), 9)
            self.assertIn("CUSTOM_FRONT_PAGE", pages[0])
            self.assertIn("目", pages[1])
            self.assertEqual(pages[2].strip(), "")
            self.assertIn("I", pages[3])
            self.assertNotIn("诚信声明", "\n".join(pages))

    def _toc_line_pitches(self, page):
        ys = []
        def visitor(text, cm, tm, font_dict, font_size):
            if text.strip():
                ys.append(cm[5] + tm[5])
        page.extract_text(visitor_text=visitor)
        ys.sort(reverse=True)
        rows = []
        for y in ys:
            if not rows or abs(rows[-1] - y) > 2.0:
                rows.append(y)
        return [round(rows[i] - rows[i + 1], 2) for i in range(1, len(rows) - 1)]

    def _link_targets(self, reader, page_idx):
        targets = []
        named = reader.named_destinations
        for a in reader.pages[page_idx].get("/Annots") or []:
            obj = a.get_object()
            if obj.get("/Subtype") != "/Link":
                continue
            dest = obj.get("/Dest") or (obj.get("/A") and obj["/A"].get_object().get("/D"))
            if hasattr(dest, "get_object"):
                dest = dest.get_object()
            if isinstance(dest, str) and dest in named and hasattr(named[dest], "page"):
                ref_obj = named[dest].page.get_object()
            elif isinstance(dest, list) and dest and hasattr(dest[0], "get_object"):
                ref_obj = dest[0].get_object()
            else:
                continue
            t_idx = next((i for i, pg in enumerate(reader.pages) if pg.get_object() == ref_obj), None)
            if t_idx is not None:
                targets.append(t_idx)
        return targets

    def test_bibliography(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            out = Path(t) / "out"
            rep = run(BASE / "examples/citation-test.md", out, bib=BASE / "examples/references.bib")
            self.assertEqual(rep["typesetter_warnings"], [])
            reader = PdfReader(out / "thesis.pdf")
            pages = [p.extract_text() or "" for p in reader.pages]
            self.assertIn("displacement", " ".join(pages).lower())
            body_idx = next(i for i, txt in enumerate(pages) if "以下是虚构" in txt)
            bib_idx = next(i for i, txt in enumerate(pages) if "Demonstration Data Only" in " ".join(txt.split()))
            self.assertIn(bib_idx, self._link_targets(reader, body_idx))

    def test_citation_links_and_legacy_abstract_order(self):
        md = (
            "---\n"
            "title: 手工引文跳转测试\n"
            "---\n\n"
            "# 摘要\n\n"
            "【摘要】测试摘要。\n\n"
            "【关键词】 引文; 跳转\n\n"
            "# 绪论\n\n"
            "单一引用^\\[1\\]^，多条引用^\\[1,2\\]^，范围引用^\\[2-3\\]^，未收录^\\[99\\]^，面积 m^2^。\n\n"
            "# 参考文献\n\n"
            "\\[1\\] 文献一。\n\n"
            "\\[2\\] 文献二。\n\n"
            "\\[3\\] 文献三。\n\n"
            "# 致谢\n\n"
            "感谢。\n\n"
            "# Abstract\n\n"
            "【Abstract】Test.\n\n"
            "【Key words】 citation; link\n"
        )
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            tmp = Path(t)
            src = tmp / "cit.md"
            src.write_text(md, encoding="utf8")
            out = tmp / "out"
            rep = run(src, out, reading=True)
            self.assertEqual(rep["typesetter_warnings"], [])
            reader = PdfReader(out / "thesis.pdf")
            pages = [p.extract_text() or "" for p in reader.pages]
            zh_idx = next(i for i, txt in enumerate(pages) if "测试摘要" in txt)
            en_idx = next(i for i, txt in enumerate(pages) if "citation; link" in txt)
            body_idx = next(i for i, txt in enumerate(pages) if "单一引用" in txt)
            ref_idx = next(i for i, txt in enumerate(pages) if "文献一" in txt)
            self.assertTrue(zh_idx < en_idx < body_idx < ref_idx)
            targets = self._link_targets(reader, body_idx)
            self.assertEqual(targets.count(ref_idx), 5)

    def test_long_single_line_cover_title(self):
        md = (
            "---\n"
            "title: 基于FPGA的信号发生与测量装置的设计与实现\n"
            "author: 陈尚耀\n"
            "department: 中德智能制造学院\n"
            "major: 电子科学与技术\n"
            'student-id: "202200102135"\n'
            "supervisor: [陈宇龙, 助理教授]\n"
            "submit-date: 2026-05-30\n"
            "---\n\n"
            "# 摘要\n\n"
            "【摘要】测试长题目封面折行与日期排版。\n\n"
            "【关键词】 封面; 版式\n\n"
            "# 绪论\n\n"
            "正文。\n"
        )
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            tmp = Path(t)
            src = tmp / "long_cover.md"
            src.write_text(md, encoding="utf8")
            out = tmp / "out"
            rep = run(src, out)
            self.assertEqual(rep["typesetter_warnings"], [])
            pages = [p.extract_text() or "" for p in PdfReader(out / "thesis.pdf").pages]
            self.assertEqual(len(pages), 8)
            p0 = re.sub(r"\s+", "", pages[0])
            self.assertIn("基于FPGA的信号发生与测量装置的设计与实现", p0)
            self.assertIn("2026年5月30日", p0)
            self.assertEqual(pages[1].strip(), "")
            self.assertIn("深圳技术大学本科毕业论文（设计）诚信声明", pages[2])
            self.assertEqual(pages[3].strip(), "")
            self.assertIn("目", pages[4])
            self.assertEqual(pages[5].strip(), "")
            self.assertIn("I", pages[6])

    def test_toc_even_pages_no_trailing_blank(self):
        parts = [
            "---",
            "title: 偶数页目录无补白测试",
            "---",
            "",
            "# 摘要",
            "",
            "【摘要】测试摘要。",
            "",
            "【关键词】 目录; 偶数页",
            "",
            "# Abstract",
            "",
            "【Abstract】Test.",
            "",
            "【Key words】 toc; even",
            "",
        ]
        chap_names = ["绪论", "相关理论基础", "系统硬件设计", "系统软件设计"]
        for ch, cname in enumerate(chap_names, 1):
            parts.append(f"# {cname}\n\n正文内容。\n")
            for sec in range(1, 4):
                parts.append(f"## 核心模块分析 {ch}-{sec}\n\n小节内容。\n")
                for sub in range(1, 3):
                    parts.append(f"### 实现细节 {ch}-{sec}-{sub}\n\n细节。\n")
        md = "\n".join(parts)
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            tmp = Path(t)
            src = tmp / "even_toc.md"
            src.write_text(md, encoding="utf8")
            out = tmp / "out"
            rep = run(src, out, reading=True)
            self.assertEqual(rep["typesetter_warnings"], [])
            reader = PdfReader(out / "thesis.pdf")
            pages = [p.extract_text() or "" for p in reader.pages]
            self.assertEqual(pages[1].strip(), "")
            self.assertIn("诚信声明", pages[2])
            self.assertEqual(pages[3].strip(), "")
            self.assertIn("目", pages[4])
            self.assertIn("绪论", pages[4])
            self.assertIn("4.3.2 实现细节 4-3-2", pages[5])
            self.assertIn("测试摘要", pages[6])
            self.assertIn("I", pages[6])
            self.assertTrue(len(self._link_targets(reader, 4)) > 0)
            self.assertTrue(len(self._link_targets(reader, 5)) > 0)

    def test_handled_failures(self):
        cases = [("# A\n\n### C", "行号"), ("# 引用\n\n如 [@no]。", "--bib"), ("# 图\n\n![遗失](img.png)", "本地图片")]
        for s, err in cases:
            with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                tmp = Path(t)
                src = tmp / "src.md"
                src.write_text(s, encoding="utf8")
                out = tmp / "out"
                with self.assertRaisesRegex(ValueError, err):
                    run(src, out)
                self.assertFalse((out / "thesis.pdf").exists())
                self.assertEqual(json.loads((out / "report.json").read_text(encoding="utf8"))["status"], "failed")

    def test_taskbook_sample_school_mode(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            out = Path(t) / "out"
            src = BASE / "examples/taskbook.md"
            rep = run(src, out, doc_type="taskbook")
            self.assertEqual(rep["doc_type"], "taskbook")
            self.assertEqual(rep["typesetter_warnings"], [])
            reader = PdfReader(out / "thesis.pdf")
            pages = [p.extract_text() or "" for p in reader.pages]
            self.assertGreaterEqual(len(pages), 4)
            p0 = re.sub(r"\s+", "", pages[0])
            for kw in ("深圳技术大学", "本科毕业论文(设计)任务书", "2027", "基于TIC2000的LLC电源设计与实现", "中德智能制造学院", "电子科学与技术", "电子2班", "202300102047", "陈柏熹", "陈宇龙"):
                self.assertIn(kw, p0)
            p1 = re.sub(r"\s+", "", pages[1])
            self.assertIn("本科生毕业论文（设计）须知", p1)
            self.assertIn("妥善保存《深圳技术大学本科毕业论文（设计）任务书》", p1)
            full_norm = re.sub(r"\s+", "", "\n".join(pages[2:]))
            for kw in ("题目名称", "一、毕业论文(设计)基本内容与要求", "二、进度安排", "三、需收集的资料和指导性参考文献", "四、选题信息", "学院领导意见", "[1]", "[10]"):
                self.assertIn(kw, full_norm)
            last_norm = re.sub(r"\s+", "", pages[-1])
            self.assertIn("四、选题信息", last_norm)
            self.assertIn("学院领导意见", last_norm)
            self.assertNotIn("三、需收集的资料", last_norm)
            self.assertNotIn("题目名称", last_norm)

    def test_taskbook_reading_mode(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            out = Path(t) / "out"
            rep = run(BASE / "examples/taskbook.md", out, reading=True, doc_type="taskbook")
            self.assertEqual(rep["font_mode"], "reading-not-for-submission")
            self.assertEqual(rep["typesetter_warnings"], [])
            reader = PdfReader(out / "thesis.pdf")
            self.assertGreaterEqual(len(reader.pages), 4)

    def test_taskbook_blank_and_research_fields(self):
        blank_md = "---\ntitle: 空白模板验证\n---\n"
        research_md = (
            "---\n"
            "title: 科研项目测试任务书\n"
            "year: 2026\n"
            "department: 集成电路与光电芯片学院\n"
            "major: 微电子科学与工程\n"
            "class: 微电子1班\n"
            "student-id: \"202300109999\"\n"
            "author: 李四\n"
            "supervisor: 王五\n"
            "topic-nature: 毕业设计\n"
            "topic-source: 国家级\n"
            "project-id: NSFC-2026-001\n"
            "opinion-date: 2026-12-01\n"
            "---\n\n"
            "# 基本内容与要求\n\n测试27.5um参数。\n\n"
            "# 进度安排\n\n1. 第一阶段。\n\n"
            "# 需收集的资料和指导性参考文献\n\n\\[1\\] 示例文献。\n"
        )
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            tmp = Path(t)
            for idx, md in enumerate((blank_md, research_md)):
                src = tmp / f"tb_{idx}.md"
                src.write_text(md, encoding="utf8")
                out = tmp / f"out_{idx}"
                rep = run(src, out, reading=True, doc_type="taskbook")
                self.assertEqual(rep["typesetter_warnings"], [])
                pages = [p.extract_text() or "" for p in PdfReader(out / "thesis.pdf").pages]
                self.assertGreaterEqual(len(pages), 4)
                last_norm = re.sub(r"\s+", "", pages[-1])
                self.assertIn("四、选题信息", last_norm)
                self.assertIn("学院领导意见", last_norm)
                self.assertNotIn("题目名称", last_norm)
                self.assertNotIn("三、需收集的资料", last_norm)
                if idx == 0:
                    self.assertEqual(len(pages), 4)
                if idx == 1:
                    full_norm = re.sub(r"\s+", "", "\n".join(pages))
                    self.assertIn("202300109999", full_norm)
                    self.assertIn("NSFC-2026-001", full_norm)
                    self.assertIn("2026年12月1日", full_norm)
                    self.assertIn("27.5μm", full_norm)

    def test_taskbook_checks(self):
        sample = (BASE / "examples/taskbook.md").read_text(encoding="utf8")
        fixed, issues = examine(sample, doc_type="taskbook")
        self.assertFalse(any(x["level"] == "error" for x in issues))
        self.assertEqual(examine(fixed, doc_type="taskbook")[0], fixed)
        self.assertFalse(any("摘要" in x["before"] or "致谢" in x["before"] for x in issues))

        _, dup_issues = examine("# 基本内容与要求\n\nA\n\n# 基本内容与要求\n\nB\n", doc_type="taskbook")
        self.assertTrue(any(x["level"] == "error" for x in dup_issues))

        _, unclosed_issues = examine("---\ntitle: 未闭合\n", doc_type="taskbook")
        self.assertTrue(any(x["level"] == "error" for x in unclosed_issues))

    def _extract_page_lines(self, page):
        h = float(page.mediabox.height)
        items = []
        def visitor(text, cm, tm, font_dict, font_size):
            if text.strip():
                top_y = h - (cm[5] + tm[5])
                x = cm[4] + tm[4]
                eff_sz = font_size * abs(tm[3]) if tm[3] else font_size
                items.append((top_y, x, eff_sz, text))
        page.extract_text(visitor_text=visitor)
        items.sort(key=lambda r: (r[0], r[1]))
        lines = []
        for it in items:
            if not lines or abs(lines[-1][0][0] - it[0]) > 1.5:
                lines.append([it])
            else:
                lines[-1].append(it)
        return lines

    def test_taskbook_front_pages_baseline_precision(self):
        expected_p1 = [92.66, 205.51, 252.31, 279.94, 374.28, 530.33, 592.73, 655.15]
        for reading in (False, True):
            with self.subTest(reading=reading), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                out = Path(t) / "out"
                rep = run(BASE / "examples/taskbook.md", out, doc_type="taskbook", reading=reading)
                self.assertEqual(rep["typesetter_warnings"], [])
                reader = PdfReader(out / "thesis.pdf")
                self.assertEqual(len(reader.pages), 5)

                p1_lines = self._extract_page_lines(reader.pages[0])
                self.assertEqual(len(p1_lines), len(expected_p1))
                for ln, exp_top in zip(p1_lines, expected_p1):
                    self.assertAlmostEqual(ln[0][0], exp_top, delta=0.5)
                row1_norm = re.sub(r"\s+", "", "".join(r[3] for r in p1_lines[0]))
                self.assertEqual(row1_norm, "编号(学号)：202300102047")
                for r in p1_lines[0]:
                    self.assertAlmostEqual(r[2], 14.0, delta=0.1)
                row7_norm = re.sub(r"\s+", "", "".join(r[3] for r in p1_lines[6]))
                self.assertIn("202300102047", row7_norm)
                dept_line = "".join(r[3] for r in p1_lines[5])
                self.assertIn("中德智能制造学院", re.sub(r"\s+", "", dept_line))
                for r in p1_lines[5]:
                    if any(ch in r[3] for ch in "中德智能制造学院"):
                        self.assertAlmostEqual(r[2], 16.0, delta=0.1)
                row8_norm = re.sub(r"\s+", "", "".join(r[3] for r in p1_lines[7]))
                self.assertIn("学生姓名：", row8_norm)
                self.assertIn("指导教师：", row8_norm)

                p2_lines = self._extract_page_lines(reader.pages[1])
                self.assertEqual(len(p2_lines), 9)
                self.assertAlmostEqual(p2_lines[0][0][0], 123.89, delta=0.5)
                self.assertAlmostEqual(p2_lines[1][0][0], 181.73, delta=0.5)
                for idx in range(2, len(p2_lines)):
                    dy = p2_lines[idx][0][0] - p2_lines[idx - 1][0][0]
                    self.assertAlmostEqual(dy, 23.40, delta=0.25)
                for cont_idx in (5, 7):
                    self.assertAlmostEqual(p2_lines[cont_idx][0][1], 110.16, delta=0.25)

    def test_taskbook_row4_precision(self):
        expected_dys = [18.00, 14.16, 13.68, 13.68, 13.44, 13.70, 13.68, 15.36]
        for reading in (False, True):
            with self.subTest(reading=reading), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                out = Path(t) / "out"
                rep = run(BASE / "examples/taskbook.md", out, doc_type="taskbook", reading=reading)
                self.assertEqual(rep["typesetter_warnings"], [])
                reader = PdfReader(out / "thesis.pdf")
                pg = next(p for p in reader.pages if "四、选题信息" in (p.extract_text() or ""))
                lines = self._extract_page_lines(pg)
                start_idx = next(i for i, ln in enumerate(lines) if "四、选题信息" in "".join(r[3] for r in ln))
                r4 = lines[start_idx:start_idx + 9]
                self.assertEqual(len(r4), 9)
                self.assertIn("指导教师签名", "".join(r[3] for r in r4[-1]))
                for idx in range(1, 9):
                    dy = r4[idx][0][0] - r4[idx - 1][0][0]
                    self.assertAlmostEqual(dy, expected_dys[idx - 1], delta=0.25)

                def find_x(line_idx, prefix):
                    for _, x, _, txt in r4[line_idx]:
                        if txt.strip().startswith(prefix):
                            return x
                    self.fail(f"Missing {prefix!r} on row4 line {line_idx}")

                xs_num = [find_x(2, "1."), find_x(4, "2."), find_x(5, "3.")]
                for x in xs_num[1:]:
                    self.assertAlmostEqual(x, xs_num[0], delta=0.25)

                xs_item = [
                    find_x(2, "科"),
                    find_x(3, "项"),
                    find_x(4, "实"),
                    find_x(5, "自"),
                    find_x(6, "教"),
                    find_x(7, "学"),
                    find_x(8, "师"),
                ]
                for x in xs_item[1:]:
                    self.assertAlmostEqual(x, xs_item[0], delta=0.25)

    def _extract_hlines_topdown(self, page):
        h = float(page.mediabox.height)
        raw = page.get_contents().get_data().decode("latin1", errors="ignore")
        stack = [(1.0, 0.0, 0.0, 1.0, 0.0, 0.0)]

        def mul(m1, m2):
            a1, b1, c1, d1, e1, f1 = m1
            a2, b2, c2, d2, e2, f2 = m2
            return (
                a1 * a2 + c1 * b2, b1 * a2 + d1 * b2,
                a1 * c2 + c1 * d2, b1 * c2 + d1 * d2,
                a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1,
            )

        def apply(m, x, y):
            a, b, c, d, e, f = m
            return a * x + c * y + e, b * x + d * y + f

        tokens = re.findall(r"[\d.\-]+|[a-zA-Z*']+|\S", raw)
        nums, pts, hlines = [], [], []
        for tok in tokens:
            if re.match(r"^-?\d+(?:\.\d+)?$", tok):
                nums.append(float(tok))
            else:
                if tok == "q":
                    stack.append(stack[-1])
                elif tok == "Q" and len(stack) > 1:
                    stack.pop()
                elif tok == "cm" and len(nums) >= 6:
                    stack[-1] = mul(stack[-1], tuple(nums[-6:]))
                elif tok == "m" and len(nums) >= 2:
                    pts = [apply(stack[-1], nums[-2], nums[-1])]
                elif tok == "l" and len(nums) >= 2 and pts:
                    p2 = apply(stack[-1], nums[-2], nums[-1])
                    p1 = pts[-1]
                    pts.append(p2)
                    if abs(p1[1] - p2[1]) < 0.2 and abs(p1[0] - p2[0]) > 200.0:
                        hlines.append(round(h - p1[1], 2))
                nums.clear()
        return sorted(set(hlines))

    def test_taskbook_rows123_pitch_and_bottom_alignment(self):
        for reading in (False, True):
            with self.subTest(reading=reading, case="filled"), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                out = Path(t) / "out"
                rep = run(BASE / "examples/taskbook.md", out, doc_type="taskbook", reading=reading)
                self.assertEqual(rep["typesetter_warnings"], [])
                reader = PdfReader(out / "thesis.pdf")
                self.assertEqual(len(reader.pages), 5)

                h3 = self._extract_hlines_topdown(reader.pages[2])
                h4 = self._extract_hlines_topdown(reader.pages[3])
                self.assertAlmostEqual(h3[-1], 769.89, delta=0.25)
                self.assertLessEqual(abs(h4[-1] - h3[-1]), 0.25)

                p3 = self._extract_page_lines(reader.pages[2])
                p4 = self._extract_page_lines(reader.pages[3])
                txt3 = ["".join(r[3] for r in ln) for ln in p3]
                txt4 = ["".join(r[3] for r in ln) for ln in p4]

                idx_r1 = next(i for i, s in enumerate(txt3) if "一、毕业论文" in s)
                self.assertAlmostEqual(p3[idx_r1 + 1][0][0] - p3[idx_r1][0][0], 18.60, delta=0.25)
                for i in range(idx_r1 + 1, len(p3) - 1):
                    dy = p3[i + 1][0][0] - p3[i][0][0]
                    self.assertTrue(
                        abs(dy - 15.60) <= 0.25 or abs(dy - 18.60) <= 0.25,
                        f"Unexpected P3 dy={dy:.2f} between {txt3[i]!r} and {txt3[i+1]!r}",
                    )
                self.assertTrue(any(abs((p3[i + 1][0][0] - p3[i][0][0]) - 15.60) <= 0.25 for i in range(idx_r1 + 1, len(p3) - 1)))

                idx_r2 = next(i for i, s in enumerate(txt4) if "二、进度安排" in s)
                idx_r3 = next(i for i, s in enumerate(txt4) if "三、需收集的资料" in s)
                for i in range(0, idx_r2 - 1):
                    dy = p4[i + 1][0][0] - p4[i][0][0]
                    self.assertAlmostEqual(dy, 15.60, delta=0.25)

                self.assertAlmostEqual(p4[idx_r2 + 1][0][0] - p4[idx_r2][0][0], 18.60, delta=0.25)
                for i in range(idx_r2 + 1, idx_r3 - 1):
                    dy = p4[i + 1][0][0] - p4[i][0][0]
                    self.assertAlmostEqual(dy, 15.60, delta=0.25)

                self.assertAlmostEqual(p4[idx_r3 + 1][0][0] - p4[idx_r3][0][0], 18.60, delta=0.25)
                for i in range(idx_r3 + 1, len(p4) - 1):
                    dy = p4[i + 1][0][0] - p4[i][0][0]
                    self.assertAlmostEqual(dy, 15.60, delta=0.25)

            with self.subTest(reading=reading, case="blank"), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                tmp = Path(t)
                src = tmp / "blank.md"
                src.write_text("---\ntitle: 空白模板验证\n---\n", encoding="utf8")
                out = tmp / "out"
                rep = run(src, out, doc_type="taskbook", reading=reading)
                self.assertEqual(rep["typesetter_warnings"], [])
                reader = PdfReader(out / "thesis.pdf")
                self.assertEqual(len(reader.pages), 4)
                h3 = self._extract_hlines_topdown(reader.pages[2])
                self.assertAlmostEqual(h3[-1], 769.89, delta=0.25)

    def _extract_horizontal_strokes(self, page, min_len=5.0):
        h = float(page.mediabox.height)
        raw = page.get_contents().get_data().decode("latin1", errors="ignore")
        stack = [(1.0, 0.0, 0.0, 1.0, 0.0, 0.0, 1.0)]

        def mul(m1, m2):
            a1, b1, c1, d1, e1, f1, lw = m1
            a2, b2, c2, d2, e2, f2 = m2
            return (
                a1 * a2 + c1 * b2, b1 * a2 + d1 * b2,
                a1 * c2 + c1 * d2, b1 * c2 + d1 * d2,
                a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1,
                lw,
            )

        def apply(m, x, y):
            a, b, c, d, e, f, _ = m
            return a * x + c * y + e, b * x + d * y + f

        tokens = re.findall(r"[\d.\-]+|[a-zA-Z*']+|\S", raw)
        nums, pts, cur_lines, cur_rects, out = [], [], [], [], []
        for tok in tokens:
            if re.match(r"^-?\d+(?:\.\d+)?$", tok):
                nums.append(float(tok))
            else:
                if tok == "q":
                    stack.append(stack[-1])
                elif tok == "Q" and len(stack) > 1:
                    stack.pop()
                elif tok == "cm" and len(nums) >= 6:
                    stack[-1] = mul(stack[-1], tuple(nums[-6:]))
                elif tok == "w" and len(nums) >= 1:
                    st = stack[-1]
                    stack[-1] = (st[0], st[1], st[2], st[3], st[4], st[5], nums[-1])
                elif tok == "m" and len(nums) >= 2:
                    pts = [apply(stack[-1], nums[-2], nums[-1])]
                elif tok == "l" and len(nums) >= 2 and pts:
                    p2 = apply(stack[-1], nums[-2], nums[-1])
                    cur_lines.append((pts[-1], p2))
                    pts.append(p2)
                elif tok == "re" and len(nums) >= 4:
                    x, y, w, hh = nums[-4:]
                    p1 = apply(stack[-1], x, y)
                    p2 = apply(stack[-1], x + w, y + hh)
                    cur_rects.append((min(p1[0], p2[0]), max(p1[0], p2[0]), min(h - p1[1], h - p2[1]), max(h - p1[1], h - p2[1])))
                elif tok in ("S", "s", "B", "B*", "b", "b*"):
                    st = stack[-1]
                    eff_lw = st[6] * math.hypot(st[1], st[3])
                    for p1, p2 in cur_lines:
                        if abs(p1[1] - p2[1]) < 0.2 and abs(p1[0] - p2[0]) >= min_len:
                            out.append((round(h - p1[1], 2), round(abs(p1[0] - p2[0]), 2), round(eff_lw, 3)))
                    for x1, x2, y1, y2 in cur_rects:
                        if (x2 - x1) >= min_len:
                            out.append((round(y1, 2), round(x2 - x1, 2), round(eff_lw, 3)))
                            out.append((round(y2, 2), round(x2 - x1, 2), round(eff_lw, 3)))
                    pts, cur_lines, cur_rects = [], [], []
                elif tok in ("f", "F", "f*", "n", "W", "W*"):
                    pts, cur_lines, cur_rects = [], [], []
                nums.clear()
        return out

    def test_taskbook_stroke_widths(self):
        for reading in (False, True):
            with self.subTest(reading=reading), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                out = Path(t) / "out"
                rep = run(BASE / "examples/taskbook.md", out, doc_type="taskbook", reading=reading)
                self.assertEqual(rep["typesetter_warnings"], [])
                reader = PdfReader(out / "thesis.pdf")
                self.assertEqual(len(reader.pages), 5)

                p1_strokes = self._extract_horizontal_strokes(reader.pages[0], min_len=100.0)
                self.assertEqual(len(p1_strokes), 8)
                for y, ln, lw in p1_strokes:
                    self.assertAlmostEqual(lw, 0.72, delta=0.02, msg=f"P1 stroke y={y} len={ln} lw={lw}")

                for p_idx in (2, 3, 4):
                    strokes = self._extract_horizontal_strokes(reader.pages[p_idx], min_len=5.0)
                    self.assertGreater(len(strokes), 0)
                    for y, ln, lw in strokes:
                        self.assertAlmostEqual(lw, 0.50, delta=0.02, msg=f"P{p_idx+1} stroke y={y} len={ln} lw={lw}")
                self.assertGreaterEqual(len(self._extract_horizontal_strokes(reader.pages[4], min_len=5.0)), 10)

    def _extract_hline_segments(self, page, min_len=15.0, max_len=100.0):
        h = float(page.mediabox.height)
        raw = page.get_contents().get_data().decode("latin1", errors="ignore")
        stack = [(1.0, 0.0, 0.0, 1.0, 0.0, 0.0)]

        def mul(m1, m2):
            a1, b1, c1, d1, e1, f1 = m1
            a2, b2, c2, d2, e2, f2 = m2
            return (
                a1 * a2 + c1 * b2, b1 * a2 + d1 * b2,
                a1 * c2 + c1 * d2, b1 * c2 + d1 * d2,
                a1 * e2 + c1 * f2 + e1, b1 * e2 + d1 * f2 + f1,
            )

        def apply(m, x, y):
            a, b, c, d, e, f = m
            return a * x + c * y + e, b * x + d * y + f

        tokens = re.findall(r"[\d.\-]+|[a-zA-Z*']+|\S", raw)
        nums, pts, segs = [], [], []
        for tok in tokens:
            if re.match(r"^-?\d+(?:\.\d+)?$", tok):
                nums.append(float(tok))
            else:
                if tok == "q":
                    stack.append(stack[-1])
                elif tok == "Q" and len(stack) > 1:
                    stack.pop()
                elif tok == "cm" and len(nums) >= 6:
                    stack[-1] = mul(stack[-1], tuple(nums[-6:]))
                elif tok == "m" and len(nums) >= 2:
                    pts = [apply(stack[-1], nums[-2], nums[-1])]
                elif tok == "l" and len(nums) >= 2 and pts:
                    p2 = apply(stack[-1], nums[-2], nums[-1])
                    p1 = pts[-1]
                    pts.append(p2)
                    if abs(p1[1] - p2[1]) < 0.2 and min_len <= abs(p1[0] - p2[0]) <= max_len:
                        x1, x2 = sorted([p1[0], p2[0]])
                        segs.append((round(h - p1[1], 2), round(x1, 2), round(x2, 2)))
                nums.clear()
        return segs

    def test_taskbook_row5_signature_and_date_alignment(self):
        filled_md = (
            "---\n"
            "title: 签字对齐验证任务书\n"
            "supervisor-sign: 张三\n"
            "college-sign: 李四\n"
            "opinion-date: 2026-12-01\n"
            "---\n\n"
            "# 基本内容与要求\n\n测试内容。\n\n"
            "# 进度安排\n\n1. 第一阶段。\n\n"
            "# 需收集的资料和指导性参考文献\n\n\\[1\\] 示例文献。\n"
        )

        def assert_last_page_alignment(pdf_path, expect_filled=False):
            reader = PdfReader(pdf_path)
            pg = next(p for p in reader.pages if "四、选题信息" in (p.extract_text() or ""))
            self.assertIn("学院领导意见", pg.extract_text() or "")
            if expect_filled:
                norm = re.sub(r"\s+", "", pg.extract_text() or "")
                for val in ("张三", "李四", "2026年12月1日"):
                    self.assertIn(val, norm)

            lines = self._extract_page_lines(pg)
            flat = [item for ln in lines for item in ln]

            def find_text_x(pred):
                for _, x, _, txt in flat:
                    if pred(txt.strip()):
                        return x
                self.fail("Expected text item not found on last page")

            x_sup_sign = find_text_x(lambda s: s.startswith("指导教师签名"))
            x_col_sign = find_text_x(lambda s: s == "签名：")
            x_ri = find_text_x(lambda s: s == "日")

            self.assertAlmostEqual(x_col_sign, x_sup_sign + 48.0, delta=0.25)

            segs = self._extract_hline_segments(pg, min_len=15.0, max_len=100.0)
            sig_lines = sorted(
                [s for s in segs if abs((s[2] - s[1]) - 85.04) < 0.5],
                key=lambda s: s[0],
            )
            self.assertEqual(len(sig_lines), 2, f"Expected 2 signature lines, got {sig_lines}")
            r4_line, r5_line = sig_lines
            self.assertAlmostEqual(r5_line[1], r4_line[1], delta=0.25)
            self.assertAlmostEqual(r5_line[2], r4_line[2], delta=0.25)

            date_lines = sorted(
                [s for s in segs if s[0] > r5_line[0] + 10.0],
                key=lambda s: s[1],
            )
            self.assertEqual(len(date_lines), 3, f"Expected 3 date underlines, got {date_lines}")
            year_line = date_lines[0]
            self.assertAlmostEqual(year_line[1], x_col_sign, delta=0.25)
            self.assertAlmostEqual(x_ri + 12.0, r4_line[2], delta=0.25)

        for reading in (False, True):
            with self.subTest(reading=reading, case="blank"), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                out = Path(t) / "out"
                rep = run(BASE / "examples/taskbook.md", out, doc_type="taskbook", reading=reading)
                self.assertEqual(rep["typesetter_warnings"], [])
                assert_last_page_alignment(out / "thesis.pdf", expect_filled=False)

            with self.subTest(reading=reading, case="filled"), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                tmp = Path(t)
                src = tmp / "filled.md"
                src.write_text(filled_md, encoding="utf8")
                out = tmp / "out"
                rep = run(src, out, doc_type="taskbook", reading=reading)
                self.assertEqual(rep["typesetter_warnings"], [])
                assert_last_page_alignment(out / "thesis.pdf", expect_filled=True)

    def _uri_targets(self, reader, page_idx):
        uris = []
        for a in reader.pages[page_idx].get("/Annots") or []:
            obj = a.get_object()
            if obj.get("/Subtype") != "/Link":
                continue
            act = obj.get("/A")
            if act and hasattr(act, "get_object"):
                act = act.get_object()
            if isinstance(act, dict) and act.get("/URI"):
                uris.append(str(act["/URI"]))
        return uris

    def test_proposal_sample_school_and_reading_modes(self):
        for reading in (False, True):
            with self.subTest(reading=reading), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                out = Path(t) / "out"
                src = BASE / "examples/proposal.md"
                rep = run(src, out, doc_type="proposal", reading=reading)
                self.assertEqual(rep["doc_type"], "proposal")
                self.assertEqual(rep["typesetter_warnings"], [])
                reader = PdfReader(out / "thesis.pdf")
                pages = [p.extract_text() or "" for p in reader.pages]
                self.assertGreaterEqual(len(pages), 2)
                p0 = re.sub(r"\s+", "", pages[0])
                for kw in (
                    "深圳技术大学本科毕业论文（设计）",
                    "开题报告",
                    "基于TIC2000的LLC电源设计与实现",
                    "陈柏熹",
                    "202300102047",
                    "电子科学与技术",
                    "中德智能制造学院",
                    "陈宇龙",
                    "本选题的意义及国内外发展状况",
                ):
                    self.assertIn(kw, p0)
                full_norm = re.sub(r"\s+", "", "\n".join(pages))
                for kw in (
                    "研究内容",
                    "研究方法、手段及步骤",
                    "参考文献",
                    "[1]",
                    "[12]",
                    "学生签名",
                    "指导教师意见",
                    "学院领导意见",
                ):
                    self.assertIn(kw, full_norm)

    def test_proposal_signature_page_isolation(self):
        for reading in (False, True):
            with self.subTest(reading=reading), tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
                out = Path(t) / "out"
                rep = run(BASE / "examples/proposal.md", out, doc_type="proposal", reading=reading)
                self.assertEqual(rep["typesetter_warnings"], [])
                pages = [p.extract_text() or "" for p in PdfReader(out / "thesis.pdf").pages]
                last_norm = re.sub(r"\s+", "", pages[-1])
                for kw in ("学生签名", "指导教师意见", "学院领导意见", "签名", "年", "月", "日"):
                    self.assertIn(kw, last_norm)
                for forbidden in ("参考文献", "研究内容", "本选题的意义", "YANG"):
                    self.assertNotIn(forbidden, last_norm)
                self.assertNotEqual(last_norm, "")

    def test_proposal_clickable_citations_and_urls(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            out = Path(t) / "out"
            rep = run(BASE / "examples/proposal.md", out, doc_type="proposal", reading=True)
            self.assertEqual(rep["typesetter_warnings"], [])
            reader = PdfReader(out / "thesis.pdf")
            pages = [p.extract_text() or "" for p in reader.pages]
            sig_idx = next(i for i, txt in enumerate(pages) if "本选题的意义及国内外发展状况" in txt)
            ref_idx = next(i for i, txt in enumerate(pages) if "[10]" in txt and "TMS320F280039C" in txt)
            targets = self._link_targets(reader, sig_idx)
            ref_start_idx = next(i for i, txt in enumerate(pages) if "参考文献" in txt)
            self.assertTrue(any(t_idx >= ref_start_idx for t_idx in targets))
            self.assertGreaterEqual(len(targets), 10)
            uris = self._uri_targets(reader, ref_idx)
            for expected_part in ("TMS320F280039C", "SPRUIW9", "C2000WARE-DIGITALPOWER-SDK"):
                self.assertTrue(any(expected_part in u for u in uris), f"Missing URI for {expected_part}: {uris}")

    def test_proposal_blank_and_prefilled_signatures(self):
        blank_md = "---\ndoc-type: proposal\ntitle: 空白开题报告验证\n---\n"
        prefilled_md = (
            "---\n"
            "doc-type: proposal\n"
            "title: 预填签字页验证\n"
            "author: 李四\n"
            "student-id: \"202300109999\"\n"
            "major: 电子科学与技术\n"
            "department: 中德智能制造学院\n"
            "supervisor: 王五\n"
            "student-sign: 李四\n"
            "student-date: 2026-12-01\n"
            "supervisor-sign: 王五\n"
            "college-sign: 赵六\n"
            "opinion-date: 2026-12-05\n"
            "---\n\n"
            "# 本选题的意义及国内外发展状况\n\n测试正文。\n\n"
            "# 研究内容\n\n内容。\n\n"
            "# 研究方法、手段及步骤\n\n步骤。\n\n"
            "# 参考文献\n\n\\[1\\] 示例文献。\n\n"
            "# 指导教师意见\n\n选题符合专业培养目标，同意开题。\n\n"
            "# 学院领导意见\n\n同意开题。\n"
        )
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            tmp = Path(t)
            for idx, md in enumerate((blank_md, prefilled_md)):
                src = tmp / f"pr_{idx}.md"
                src.write_text(md, encoding="utf8")
                out = tmp / f"out_{idx}"
                rep = run(src, out, reading=True, doc_type="proposal")
                self.assertEqual(rep["typesetter_warnings"], [])
                pages = [p.extract_text() or "" for p in PdfReader(out / "thesis.pdf").pages]
                self.assertEqual(len(pages), 2)
                last_norm = re.sub(r"\s+", "", pages[-1])
                for kw in ("学生签名", "指导教师意见", "学院领导意见"):
                    self.assertIn(kw, last_norm)
                for forbidden in ("参考文献", "研究内容", "本选题的意义"):
                    self.assertNotIn(forbidden, last_norm)
                if idx == 1:
                    for val in ("李四", "2026年12月1日", "选题符合专业培养目标", "王五", "同意开题", "赵六", "2026年12月5日"):
                        self.assertIn(val, last_norm)

    def test_proposal_checks(self):
        sample_path = BASE / "examples/proposal.md"
        folder_sample = BASE.parent / "开题报告/03-202300102047-陈柏熹-开题报告.md"
        self.assertEqual(sample_path.read_bytes(), folder_sample.read_bytes())

        sample = sample_path.read_text(encoding="utf8")
        fixed, issues = examine(sample, doc_type="proposal")
        self.assertFalse(any(x["level"] == "error" for x in issues))
        self.assertEqual(examine(fixed, doc_type="proposal")[0], fixed)

        unit_md = "---\ndoc-type: proposal\ntitle: 单位修复\n---\n\n# 研究内容\n\n精度27.5um。\n"
        unit_fixed, unit_issues = examine(unit_md, doc_type="proposal")
        self.assertIn("27.5 μm", unit_fixed)
        self.assertTrue(any(x["rule"] == "PR-BODY" and x["level"] == "fixed" for x in unit_issues))

        _, dup_issues = examine("# 研究内容\n\nA\n\n# 研究内容\n\nB\n", doc_type="proposal")
        self.assertTrue(any(x["level"] == "error" for x in dup_issues))

        _, unclosed_issues = examine("---\ntitle: 未闭合\n", doc_type="proposal")
        self.assertTrue(any(x["level"] == "error" for x in unclosed_issues))

if __name__ == "__main__":
    unittest.main()
