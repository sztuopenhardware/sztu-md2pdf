"""Optional developer test: system Python + Playwright + Chrome; not a user dependency."""
import argparse, base64, json, re
from pathlib import Path
from playwright.sync_api import sync_playwright
p=argparse.ArgumentParser();p.add_argument("url");p.add_argument("out",type=Path);p.add_argument("--chrome");args=p.parse_args()
out=args.out;out.mkdir(parents=True,exist_ok=True)
sample=(Path(__file__).resolve().parents[1]/"app/examples/thesis.md").read_text(encoding="utf8")
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=args.chrome,channel=None if args.chrome else "chrome",headless=True)
    page=browser.new_page(viewport={"width":1440,"height":980},accept_downloads=True)
    page.set_default_timeout(15000)
    errors=[];page.on("pageerror",lambda e:errors.append(str(e)))
    page.goto(args.url);page.wait_for_function("!document.querySelector('#source').disabled")
    def preview_text(s):page.frame_locator("#preview").get_by_text(s,exact=False).first.wait_for()
    page.locator("#mdfile").set_input_files({"name":"导入测试.md","mimeType":"text/markdown","buffer":sample.encode()});page.get_by_text("导入测试.md",exact=True).wait_for()
    sample=sample.replace("测量方法","测量方法与校准")
    page.locator("#source").fill(sample);preview_text("测量方法与校准")
    assert page.frame_locator("#preview").locator("math").count()>0
    page.locator("#check").click();page.get_by_text("修复前后",exact=True).wait_for();page.get_by_text("应用安全修复",exact=True).click()
    assert "27.5 μm" in page.locator("#source").input_value()
    with page.expect_download() as md:page.locator("#save").click()
    md.value.save_as(out/"saved.md")
    for mode in ["school","reading"]:
        if mode=="school" and page.locator("#mode option[value=school]").is_disabled(): continue
        page.locator("#mode").select_option(mode)
        with page.expect_download(timeout=45000) as dl:page.locator("#build").click()
        dl.value.save_as(out/(mode+".pdf"));assert (out/(mode+".pdf")).read_bytes().startswith(b"%PDF-")
        assert "12 页" in page.locator("#resultTitle").inner_text()
    page.screenshot(path=str(out/"desktop.png"),full_page=True)
    page.locator("#source").fill("# 绪论\n\n### 跳级\n")
    page.locator("#build").click();page.get_by_text("未生成 PDF",exact=True).wait_for()
    assert "第 3 行" in page.locator("#log").inner_text()
    assert page.locator("#downloads a").count()==0
    page.locator("#source").fill("# 插图测试\n\n![位图验证](figures/chart.png)\n")
    page.locator("#assetBtn").click()
    png=base64.b64decode("iVBORw0KGgoAAAANSUhEUgAAAAEAAAABCAIAAACQd1PeAAAADElEQVR4nGP4z8AAAAMBAQDJ/pLvAAAAAElFTkSuQmCC")
    page.locator("#assets").set_input_files({"name":"chart.png","mimeType":"image/png","buffer":png})
    page.get_by_text("chart.png ·",exact=False).wait_for();page.locator("#close").click()
    page.frame_locator("#preview").locator('img[src^="data:image/png"]').wait_for(state="attached")
    page.set_viewport_size({"width":390,"height":844});assert page.evaluate("document.documentElement.scrollWidth<=innerWidth")
    page.screenshot(path=str(out/"mobile.png"),full_page=True)
    browser.close();assert not errors,errors
print("PASS: import, edit, math preview, safe fixes, MD download, PDF, error lines, image preview, mobile width.")
