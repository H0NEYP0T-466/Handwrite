"""Regression: run with CHROMIUM_PATH set and a locally served build.

Usage: python tests/long-document-smoke.py URL [output-directory]
"""
import os
import pathlib
import re
import subprocess
import sys

from playwright.sync_api import sync_playwright

url = sys.argv[1]
output = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else "/tmp/handwrite-long-document")
output.mkdir(parents=True, exist_ok=True)
# The explicit page breaks exercise the former 70-page stop independently
# of automatic wrapping. The repeated prose exceeds the previous 30k limit.
parts = [
    f"Page {i + 1} of the synthetic practice document. "
    + ("This is sample text for the handwriting renderer. " * 10)
    + f" Final marker {i + 1}."
    for i in range(71)
]
source = "\n[pagebreak]\n".join(parts)
assert len(source) > 30_000

with sync_playwright() as p:
    browser = p.chromium.launch(
        executable_path=os.environ.get("CHROMIUM_PATH"),
        headless=True,
        args=["--no-sandbox", "--disable-dev-shm-usage"],
    )
    ctx = browser.new_context(viewport={"width": 1440, "height": 960}, accept_downloads=True)
    page = ctx.new_page()
    errors = []
    page.on("pageerror", lambda e: errors.append(str(e)))
    page.goto(url)
    page.wait_for_selector(".paper canvas")
    editor = page.locator("#editor")
    assert editor.get_attribute("maxlength") is None
    editor.fill(source)
    assert editor.input_value() == source
    page.wait_for_function(
        "document.querySelectorAll('.paper').length === 71 && !document.querySelector('.top-actions .primary').disabled",
        timeout=180_000,
    )
    assert page.locator(".paper").count() == 71
    # The preview must not retain a raw canvas for every page.
    assert 0 < page.locator(".paper canvas").count() < 71
    assert page.locator(".paper canvas, .paper img").count() == 71
    assert page.locator(".error").count() == 0
    print(f"PASS: {len(source)} source characters, 71 preview pages, bounded preview canvas count", flush=True)
    picker = page.get_by_role("spinbutton", name="Page number")
    picker.fill("71")
    picker.press("Enter")
    page.locator("#page-71 img").wait_for(state="visible", timeout=60_000)
    page.wait_for_function("document.querySelector('#page-71 img').complete && document.querySelector('#page-71 img').naturalWidth > 0")
    assert page.locator("#page-71 img").get_attribute("alt") == "A4 page 71"
    assert picker.input_value() == "71"
    # The selected distant page must remain exportable, not just a placeholder.
    with page.expect_download(timeout=240_000) as dl:
        page.get_by_role("button", name="PNG", exact=True).click()
    assert dl.value.suggested_filename.endswith("-page-71.png")
    dl.value.save_as(str(output / "last-page.png"))
    assert (output / "last-page.png").stat().st_size > 10_000
    print("PASS: direct navigation and PNG export of page 71", flush=True)
    with page.expect_download(timeout=240_000) as dl:
        page.get_by_role("button", name="Download PDF").click()
    dl.value.save_as(str(output / "full.pdf"))
    info = subprocess.check_output(["pdfinfo", str(output / "full.pdf")], text=True)
    assert re.search(r"^Pages:\s+71\s*$", info, re.MULTILINE), info
    print("PASS: complete 71-page PDF", flush=True)
    page.reload()
    page.wait_for_function("document.querySelectorAll('.paper').length === 71", timeout=180_000)
    assert editor.input_value() == source
    assert page.locator(".error").count() == 0
    # Also exercise automatic pagination rather than only explicit page breaks.
    natural = "A sample line of ordinary text for continuous wrapping. " * 650 + "Unique end marker."
    assert len(natural) > 30_000
    editor.fill(natural)
    assert editor.input_value() == natural
    page.wait_for_function("document.querySelectorAll('.paper').length > 1 && document.querySelectorAll('.paper').length !== 71 && !document.querySelector('.top-actions .primary').disabled", timeout=180_000)
    assert page.locator(".error").count() == 0
    print(f"PASS: {len(natural)} continuous characters automatically paginate to {page.locator('.paper').count()} pages", flush=True)
    assert not errors, errors
    browser.close()
