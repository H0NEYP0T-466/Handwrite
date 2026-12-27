"""Check marker headings, previous default migration and separate body ink."""
from playwright.sync_api import sync_playwright
from pathlib import Path
import sys,os,json
url=sys.argv[1] if len(sys.argv)>1 else 'http://127.0.0.1:8765'
out=Path(sys.argv[2] if len(sys.argv)>2 else '/tmp/handwrite-marker-test')
out.mkdir(parents=True,exist_ok=True)
with sync_playwright() as pw:
    browser=pw.chromium.launch(executable_path=os.environ.get('CHROMIUM_PATH'),headless=True,args=['--no-sandbox','--disable-dev-shm-usage'])
    p=browser.new_page(viewport={'width':1440,'height':1000})
    saved={"text":"# Heading one\n## Question # 1:\n### Third heading\nThis is a blue pen body sentence.","title":"Marker heading test","settings":{"headingInk":"#1c3876","ink":"#22385c","pageNumbers":False}}
    p.add_init_script("localStorage.setItem('handwrite.document.v1',"+json.dumps(json.dumps(saved))+")")
    p.goto(url)
    p.wait_for_function("document.querySelector('.coverage strong') && !document.querySelector('.top-actions .primary').disabled")
    p.get_by_role('button',name='Page setup',exact=True).click()
    assert p.get_by_label('Heading marker ink').input_value()=='#111111'
    assert p.get_by_label('Body ink').input_value()=='#22385c'
    p.get_by_role('button',name='Edit',exact=True).click()
    p.wait_for_function("!document.querySelector('.top-actions .primary').disabled")
    pixels=p.locator('.paper canvas').first.evaluate("""c=>{
       const d=c.getContext('2d').getImageData(0,0,c.width,c.height).data;
       let neutral=0,blue=0; for(let i=0;i<d.length;i+=4){
         const r=d[i],g=d[i+1],b=d[i+2];
         if(Math.max(r,g,b)<90 && Math.max(r,g,b)-Math.min(r,g,b)<5)neutral++;
         if(b-r>25 && r<125 && g-r>10)blue++;
       }return {neutral,blue};
    }""")
    assert pixels['neutral']>500 and pixels['blue']>500,pixels
    p.screenshot(path=str(out/'marker-headings.png'))
    browser.close()
    print('PASS: old default migrates to black marker, heading levels render, blue body ink preserved')
