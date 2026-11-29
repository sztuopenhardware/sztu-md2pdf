import json, tempfile, unittest, contextlib, io
from pathlib import Path
from checks import examine
from workflow import run, BASE, PKG_PATH, PROFILE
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
        s = "# 摘要\n\n【关键词】 传感; 测量\n\n# 结论\n\n# Abstract\n\n【Key words】 sensor；reading\n"
        self.assertIn("传感；测量", examine(s)[0])
        self.assertIn("sensor; reading", examine(s)[0])
        with_comma = s.replace("传感; 测量", "测量，估计; 反馈")
        self.assertIn("测量，估计; 反馈", examine(with_comma)[0])

    def test_missing_structure(self):
        for h in ["### 跳级", "## 起始", "# 1. 重复", "# 章\n\n## 节\n\n### 小节\n\n#### 条\n\n##### 五级超限", "# 摘要\n\n# 致谢\n\n# 正文"]:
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
            pages = [p.extract_text() or "" for p in PdfReader(out / "thesis.pdf").pages]
            self.assertEqual(len(pages), 9)
            self.assertEqual(len(rep["events"]), 7)
            full_text = "\n".join(pages)
            self.assertIn("本 科 毕 业 论 文", pages[0])
            self.assertIn("诚信声明", pages[1])
            self.assertIn("第一章", full_text)
            self.assertIn("附录 A", full_text)
            with self.assertRaises(ValueError):
                run(src, out)

    def test_reading_mode(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            out = Path(t) / "out"
            rep = run(BASE / "examples/thesis.md", out, reading=True)
            self.assertEqual(rep["font_mode"], "reading-not-for-submission")
            self.assertEqual(rep["typesetter_warnings"], [])
            self.assertEqual(len(PdfReader(out / "thesis.pdf").pages), 9)

    def test_front_override(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            tmp = Path(t)
            front_pdf = tmp / "front.pdf"
            front_pdf.write_bytes(typst.compile(b'#set page(paper: "a4")\nCUSTOM_FRONT_PAGE\n', package_path=str(PKG_PATH)))
            out = tmp / "out"
            rep = run(BASE / "examples/thesis.md", out, front=front_pdf, reading=True)
            self.assertFalse(rep["pdf"]["auto_front"])
            self.assertEqual(rep["pdf"]["front_pages"], 1)
            pages = [p.extract_text() or "" for p in PdfReader(out / "thesis.pdf").pages]
            self.assertEqual(len(pages), 8)
            self.assertIn("CUSTOM_FRONT_PAGE", pages[0])
            self.assertNotIn("诚信声明", "\n".join(pages))

    def test_bibliography(self):
        with tempfile.TemporaryDirectory() as t, contextlib.redirect_stdout(io.StringIO()):
            out = Path(t) / "out"
            rep = run(BASE / "examples/citation-test.md", out, bib=BASE / "examples/references.bib")
            self.assertEqual(rep["typesetter_warnings"], [])
            text = " ".join(p.extract_text() or "" for p in PdfReader(out / "thesis.pdf").pages)
            self.assertIn("displacement", text.lower())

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

if __name__ == "__main__":
    unittest.main()
