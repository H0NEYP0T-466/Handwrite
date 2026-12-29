"""Check shared, natural grid strokes, deterministic output, and multipage tables."""
import os
import pathlib
import re
import subprocess
import sys
from playwright.sync_api import sync_playwright

url = sys.argv[1]
out = pathlib.Path(sys.argv[2] if len(sys.argv) > 2 else '/tmp/handwrite-table')
out.mkdir(parents=True, exist_ok=True)
short = '''| Description | Quantity | Amount |
| --- | --- | --- |
| Notebook | 4 | 240 |
| Blue pen | 12 | 360 |
| Total | 16 | 600 |'''
with sync_playwright() as p:
    browser = p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'), headless=True, args=['--no-sandbox','--disable-dev-shm-usage'])
    ctx = browser.new_context(viewport={'width': 1440, 'height': 960}, accept_downloads=True)
    page = ctx.new_page()
    errors = []
    page.on('pageerror', lambda e: errors.append(str(e)))
    # Count handwriting-page strokes, excluding offscreen glyph canvases.
    page.add_init_script('''window.gridCounts={strokes:0,curves:0,rects:0};
    for(const [method,key] of [['stroke','strokes'],['quadraticCurveTo','curves'],['strokeRect','rects']]){
      const original=CanvasRenderingContext2D.prototype[method];
      CanvasRenderingContext2D.prototype[method]=function(...args){
        if(this.canvas.width===1112)window.gridCounts[key]++;
        return original.apply(this,args);
      };
    }''')
    page.goto(url)
    page.wait_for_function("document.querySelector('.coverage strong') && !document.querySelector('.top-actions .primary').disabled")
    editor = page.locator('#editor')
    def render(source):
        old=page.locator('.paper canvas').first.evaluate('(c)=>c.toDataURL()')
        page.evaluate('window.gridCounts={strokes:0,curves:0,rects:0}')
        editor.fill(source)
        page.wait_for_function("prev=>document.querySelector('.paper canvas')?.toDataURL()!==prev && !document.querySelector('.top-actions .primary').disabled", arg=old,timeout=60000)
        return page.locator('.paper canvas').first.evaluate('(c)=>c.toDataURL()')
    first=render(short)
    counts=page.evaluate('window.gridCounts')
    assert counts['strokes']==21, counts # five shared horizontals + sixteen vertical segments.
    assert counts['rects']==0 and counts['curves']>40, counts
    page.locator('.paper canvas').first.screenshot(path=str(out/'table.png'))
    render('Plain text')
    assert render(short)==first
    long=short+'\n'+'\n'.join(f'| Item {i} | {i} | {i*10} |' for i in range(1,50))
    render(long)
    count=page.locator('.paper').count()
    assert count>1
    assert editor.input_value()==long
    with page.expect_download(timeout=90000) as dl:
        page.get_by_role('button',name='Download PDF').click()
    dl.value.save_as(str(out/'multipage-table.pdf'))
    info=subprocess.check_output(['pdfinfo',str(out/'multipage-table.pdf')],text=True)
    assert re.search(r'^Pages:\s+'+str(count)+r'\s*$',info,re.MULTILINE),info
    assert not errors,errors
    browser.close()
    print(f'PASS: 21 single shared grid strokes, deterministic curves, {count}-page table PDF')
