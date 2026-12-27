from playwright.sync_api import sync_playwright
from pathlib import Path
import os,sys
out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/handwrite-assignment-test');out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
 browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':1440,'height':1000},accept_downloads=True);p=ctx.new_page();errors=[];p.on('pageerror',lambda e:errors.append(str(e)))
 p.goto(sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765');p.wait_for_selector('.paper canvas');p.wait_for_function("parseInt(document.querySelector('.coverage strong')?.textContent||'0',10)>80")
 p.locator('#editor').fill('## Question # 1:\nExplain the purpose of normalization.\nThe answer goes here.')
 p.get_by_role('button',name='Assignment header').click()
 fields={'Submitted to:':'Teacher Name','Submitted by:':'Student Name','Roll-Number:':'001','Section:':'A','Subject:':'Database Systems','Context:':'Assignment # 1'}
 for k,v in fields.items():p.get_by_label(k,exact=True).fill(v)
 p.get_by_role('button',name='Insert header at top').click()
 p.wait_for_timeout(500);p.wait_for_function("!document.querySelector('.top-actions .primary').disabled")
 assert p.locator('#editor').input_value().startswith('```assignment\nSubmitted to: Teacher Name')
 assert p.locator('.paper canvas').count()==1
 p.screenshot(path=str(out/'ui.png'))
 p.get_by_role('button',name='Assignment header').click();assert p.get_by_label('Subject:',exact=True).input_value()=='Database Systems';p.get_by_label('Subject:',exact=True).fill('Computer Networks');p.get_by_role('button',name='Update header').click();p.wait_for_timeout(500)
 assert p.locator('#editor').input_value().count('```assignment')==1
 assert 'Subject: Computer Networks' in p.locator('#editor').input_value()
 ctx.set_offline(True)
 with p.expect_download(timeout=90000) as dl:p.get_by_role('button',name='Download PDF').click()
 dl.value.save_as(str(out/'assignment.pdf'))
 assert not errors,errors;browser.close()
 print('PASS: template insertion/edition, single-page marker rendering and offline PDF export')
