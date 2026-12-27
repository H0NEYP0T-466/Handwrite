"""Offline OCR-assisted candidate collection; labels should be visually verified."""
import base64, io, json, re, subprocess, sys, tempfile, zipfile
from concurrent.futures import ThreadPoolExecutor
from pathlib import Path
import fitz
from PIL import Image, ImageDraw
import numpy as np
from scipy import ndimage
root=Path(sys.argv[2]); root.mkdir(parents=True,exist_ok=True)
z=zipfile.ZipFile(sys.argv[1])
pages=[]
for name in z.namelist():
 if not name.lower().endswith('.pdf'): continue
 d=fitz.open(stream=z.read(name), filetype='pdf')
 for p in range(min(len(d),4)):
  pix=d[p].get_pixmap(matrix=fitz.Matrix(2,2), alpha=False)
  im=Image.frombytes('RGB',(pix.width,pix.height),pix.samples)
  im.thumbnail((1150,1500)); pages.append((name,p,im))
allowed='abcdefghijklmnopqrstuvwxyzABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789.,:;!?()[]{}+-=*/<>#&_%@'
def scan(item):
 name,p,im=item
 with tempfile.NamedTemporaryFile(suffix='.png') as f:
  im.save(f.name); res=subprocess.run(['tesseract',f.name,'stdout','--psm','6','makebox'],capture_output=True,text=True)
 w,h=im.size; arr=np.array(im).astype(float); out=[]
 for line in res.stdout.splitlines():
  s=line.split()
  if len(s)!=6 or s[0] not in allowed: continue
  c=s[0]; x0,y0,x1,y1,_=map(int,s[1:]); y0,y1=h-y1,h-y0
  if p==0 and y0<h*.34: continue
  if not(3<=x1-x0<=75 and 3<=y1-y0<=85):continue
  crop=arr[y0:y1,x0:x1]
  if not crop.size:continue
  gray=crop.mean(2); bg=np.percentile(gray,88)
  a=np.clip((bg-gray-18)/max(45,bg-70),0,1)
  labels,count=ndimage.label(a>.30)
  if count:
   sizes=np.bincount(labels.ravel()); keep=np.where(sizes>=max(3,int(a.size*.005)))[0]; keep=keep[keep!=0]
   a*=ndimage.binary_dilation(np.isin(labels,keep),iterations=1)
  ys,xs=np.where(a>.20)
  if len(xs)<5:continue
  xlo,xhi,ylo,yhi=xs.min(),xs.max()+1,ys.min(),ys.max()+1
  a=a[ylo:yhi,xlo:xhi]; rgb=crop[ylo:yhi,xlo:xhi]
  hh,ww=a.shape
  if not(2<=ww<=70 and 3<=hh<=75):continue
  aspect=ww/hh; fill=(a>.3).mean()
  if fill<.035 or fill>.85:continue
  weight=np.sum(a)
  blue=((rgb[:,:,2]-rgb[:,:,0])>25)&(a>.3)
  style='heading' if blue.sum()>0.45*(a>.3).sum() else 'body'
  expected=.65 if c.isupper() else .6
  if c in 'ilI1|!:;.,':expected=.25
  if c in 'mwMW':expected=1.05
  if c in 'gjpqy':expected=.45
  score=abs(np.log(max(.05,aspect)/expected))+.4*abs(fill-.24)+.007*abs(hh-(27 if c.isalnum() else 16))
  mask=Image.fromarray(np.uint8(a*255)); img=Image.new('RGBA',mask.size,(0,0,0,0)); img.putalpha(mask); b=io.BytesIO();img.save(b,format='PNG')
  out.append(dict(char=c,style=style,score=score,width=ww,height=hh,image=base64.b64encode(b.getvalue()).decode(),source=Path(name).parent.name,page=p+1))
 return out
data=[]
with ThreadPoolExecutor(max_workers=5) as pool:
 for result in pool.map(scan,pages):data+=result
# prioritize candidates across multiple pages
chosen={}
for style in ['body','heading']:
 for c in allowed:
  opts=sorted([x for x in data if x['char']==c and x['style']==style],key=lambda x:x['score'])
  if not opts:continue
  selected=[]; counts={}
  for x in opts:
   k=(x['source'],x['page'])
   if counts.get(k,0)>=4:continue
   selected.append(x);counts[k]=counts.get(k,0)+1
   if len(selected)>=12:break
  chosen[f'{style}:{c}']=selected
(root/'candidates.json').write_text(json.dumps(chosen))
for st in ['body','heading']:
 chars=[c for c in allowed if f'{st}:{c}' in chosen]
 for g in range(0,len(chars),12):
  cs=chars[g:g+12]; im=Image.new('RGB',(12*63+65,len(cs)*66),'#fff'); draw=ImageDraw.Draw(im)
  for row,c in enumerate(cs):
   y=row*66;draw.text((7,y+21),repr(c),fill='black')
   for j,q in enumerate(chosen[f'{st}:{c}']):
    ink=Image.open(io.BytesIO(base64.b64decode(q['image']))); ink.thumbnail((48,45)); x=65+63*j
    im.paste(ink,(x+(50-ink.width)//2,y+1+(45-ink.height)//2),ink); draw.text((x+8,y+47),str(j),fill='#555')
   draw.line((0,y+65,im.width,y+65),fill='#ccc')
  im.save(root/f'{st}{g//12}.png')
print(len(pages),'pages OCR processed;',len(data),'candidates;',len(chosen),'label/style groups')
