"""Build a portable profile from visually approved candidate indices.

Review OCR candidate contact sheets first. Never blindly use suggested labels.
This script reads an explicit reviewed JSON map; no private samples in the repo.
"""
import json,sys,base64,io
from PIL import Image
import numpy as np
from pathlib import Path
candidates=json.loads(Path(sys.argv[1]).read_text()); selections=json.loads(Path(sys.argv[2]).read_text())
out={'version':1,'name':'My handwriting','description':'Private glyph profile extracted from scanned handwriting. Character-level reproduction, not a neural writer model. Missing forms use the preview fallback.','glyphs':{'body':{},'heading':{}}}
for style,mapping in selections.items():
 for char,ids in mapping.items():
  opts=candidates.get(f'{style}:{char}',[])
  variants=[]
  for idx in ids:
   if idx>=len(opts): raise ValueError((style,char,idx,len(opts)))
   g=opts[idx]; aspect=g['width']/g['height']
   # Standardize ink contrast while retaining captured stroke contours.
   im=Image.open(io.BytesIO(base64.b64decode(g['image']))).convert('RGBA')
   alpha=np.asarray(im.getchannel('A'),dtype=float)
   nonzero=alpha[alpha>25]
   peak=max(40,np.percentile(nonzero,85)) if nonzero.size else 255
   alpha=np.clip((alpha-8)*230/max(42,peak-8),0,255).astype('uint8')
   im.putalpha(Image.fromarray(alpha)); buf=io.BytesIO(); im.save(buf,'PNG')
   encoded=base64.b64encode(buf.getvalue()).decode()
   if char in 'gjpqy': height, baseline=1.05,.65
   elif char in 'ABCDEFGHIJKLMNOPQRSTUVWXYZ0123456789bdfhklt':height,baseline=.97,.94
   elif char in 'i':height,baseline=.83,.82
   elif char in '.,':height,baseline=(.13,.12) if char=='.' else (.24,.15)
   elif char in ':;':height,baseline=.53,.51 if char==':' else .43
   elif char in '!?':height,baseline=.98,.95
   elif char in '()[]{}':height,baseline=1.10,.97
   elif char in '+-=*<>#&_%@/':height,baseline=(.14,.43) if char in '-_' else (.48,.70) if char in '+=' else (.75,.76)
   else:height,baseline=.65,.63
   width=max(.08,min(2.2,aspect*height))
   variants.append(dict(image='data:image/png;base64,'+encoded,width=round(width,4),height=round(height,4),advance=round(width+.045,4),baseline=baseline))
  if variants:out['glyphs'][style][char]=variants
Path(sys.argv[3]).write_text(json.dumps(out,separators=(',',':')))
print({s:(len(g),sum(map(len,g.values()))) for s,g in out['glyphs'].items()})
