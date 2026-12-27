"""Run against a served build: python tests/smoke.py URL [private-profile] [output-dir]."""
import sys, pathlib, os
from playwright.sync_api import sync_playwright
url=sys.argv[1];profile=pathlib.Path(sys.argv[2]).resolve() if len(sys.argv)>2 else None
output=pathlib.Path(sys.argv[3] if len(sys.argv)>3 else "/tmp/handwrite-smoke");output.mkdir(parents=True,exist_ok=True)
with sync_playwright() as p:
 browser=p.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
 ctx=browser.new_context(viewport={'width':1440,'height':960},accept_downloads=True)
 page=ctx.new_page();errors=[];page.on('pageerror',lambda e:errors.append(str(e)))
 page.goto(url);page.wait_for_selector('.paper canvas')
 assert page.locator('.paper canvas').count()>=2
 page.wait_for_function("parseInt(document.querySelector('.coverage strong')?.textContent||'0',10)>85")
 assert page.get_by_role('button',name="Owner's handwriting",exact=True).get_attribute('aria-pressed')=='true'
 assert page.get_by_text("2 pages · A4 portrait · Owner's handwriting",exact=True).count()==1
 page.screenshot(path=str(output/'desktop-demo.png'))
 if profile:
  page.get_by_role('button',name='Handwriting',exact=True).click()
  page.locator('input[accept=".json,application/json"]').set_input_files(str(profile))
  page.get_by_text('PERSONAL PROFILE',exact=True).wait_for();page.wait_for_selector('.coverage');page.wait_for_function("parseInt(document.querySelector('.coverage strong')?.textContent||'0',10)>85")
  assert page.get_by_text('PERSONAL PROFILE',exact=True).count()==1
  assert page.get_by_role('button',name='Your handwriting',exact=True).get_attribute('aria-pressed')=='true'
  page.get_by_role('button',name="Owner's handwriting",exact=True).click()
  page.get_by_text('OWNER PROFILE',exact=True).wait_for()
  page.wait_for_function("parseInt(document.querySelector('.coverage strong')?.textContent||'0',10)>85")
  assert page.get_by_text('OWNER PROFILE',exact=True).count()==1
  page.get_by_role('button',name='Your handwriting',exact=True).click()
  page.get_by_text('PERSONAL PROFILE',exact=True).wait_for()
  page.wait_for_function("parseInt(document.querySelector('.coverage strong')?.textContent||'0',10)>85")
  assert page.get_by_text('PERSONAL PROFILE',exact=True).count()==1
  page.wait_for_function("!document.querySelector('.top-actions .primary').disabled")
  page.screenshot(path=str(output/'desktop-personal.png'))
  # capture rendered page PNG exactly at canvas resolution
  page.locator('.paper canvas').first.screenshot(path=str(output/'personal-page.png'))
 page.get_by_role('button',name='Edit',exact=True).click()
 page.locator('#editor').fill('# New document\nHello, this is a simple handwriting test.\n\n| Key | Value |\n| --- | --- |\n| A | 22 |\n\n```flow\nStart -> End\n```\n\n[pagebreak]\n## Code\n```sql\nSELECT * FROM Test;\n```\n$$ x^2 + y^2 = r^2 $$\n')
 page.wait_for_timeout(650)
 assert page.locator('.paper canvas').count()==2
 # No network after app is loaded.
 ctx.set_offline(True)
 with page.expect_download(timeout=90000) as dl:
  page.get_by_role('button',name='Download PDF').click()
 dl.value.save_as(str(output/'test.pdf'))
 with page.expect_download(timeout=90000) as dl:
  page.get_by_role('button',name='PNG',exact=True).click()
 dl.value.save_as(str(output/'test.png'))
 assert (output/'test.pdf').stat().st_size>10000
 ctx.set_offline(False)
 page.reload();page.wait_for_selector('.paper canvas')
 assert 'New document' in page.locator('#editor').input_value()
 assert not errors,errors
 mobile=browser.new_page(viewport={'width':390,'height':844},is_mobile=True,device_scale_factor=1)
 mobile.goto(url);mobile.wait_for_selector('.paper canvas')
 assert mobile.evaluate("document.documentElement.scrollWidth <= innerWidth")
 mobile.screenshot(path=str(output/'mobile.png'),full_page=True)
 browser.close()
 print('PASS: preview, profile import, mixed pagination, offline PDF and PNG export, persistence, mobile width')
