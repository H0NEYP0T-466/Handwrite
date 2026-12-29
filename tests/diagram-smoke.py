"""Check diagram pen rendering and repeatability in a browser against a served build."""
import os
import pathlib
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
output = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/handwrite-diagram')
output.mkdir(parents=True, exist_ok=True)
source = '''```flow
Start -> Process -> Finish
```
```diagram
Root -> Left
Root -> Right
```
```chart
Alpha: 2
Beta: 10
Zero: 0
```'''
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), headless=True, args=['--no-sandbox', '--disable-dev-shm-usage'])
    page = browser.new_page(viewport={'width': 1440, 'height': 960})
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    # Track actual curve drawing rather than merely testing the source string.
    page.add_init_script('''window.penCurves=0;const original=CanvasRenderingContext2D.prototype.quadraticCurveTo;CanvasRenderingContext2D.prototype.quadraticCurveTo=function(...args){window.penCurves++;return original.apply(this,args)}''')
    page.goto(url)
    page.wait_for_function("document.querySelector('.coverage strong') && !document.querySelector('.top-actions .primary').disabled")
    editor = page.locator('#editor')
    def render(text):
        previous = page.locator('.paper canvas').first.evaluate('(c)=>c.toDataURL()')
        page.evaluate('window.penCurves=0')
        editor.fill(text)
        page.wait_for_function("prev=>document.querySelector('.paper canvas')?.toDataURL()!==prev && !document.querySelector('.top-actions .primary').disabled", arg=previous)
        return page.locator('.paper canvas').first.evaluate('(c)=>c.toDataURL()')
    first = render(source)
    assert page.evaluate('window.penCurves') > 50
    page.locator('.paper canvas').first.screenshot(path=str(output / 'diagram.png'))
    render('Plain sample text')
    second = render(source)
    assert first == second, 'Identical document should render identical pen paths'
    assert not errors, errors
    browser.close()
    print('PASS: actual flow, branch and chart curve strokes; deterministic render')
