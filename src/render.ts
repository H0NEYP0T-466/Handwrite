import {parseDocument,mathText,flowNodes,chartData,diagramGraph,assignmentRows} from './document'
import {colored,markerGlyph,type LoadedProfile,type Style,type LoadedGlyph} from './profile'
export const A4={width:794,height:1123}
export type Settings={size:number;lineHeight:number;margin:number;paper:'plain'|'ruled'|'grid';ink:string;headingInk:string;inkStrength:number;penWeight:number;pageNumbers:boolean;variation:boolean}
export const defaults:Settings={size:26,lineHeight:1.94,margin:65,paper:'plain',ink:'#22385c',headingInk:'#111111',inkStrength:1.35,penWeight:.07,pageNumbers:true,variation:true}
export interface Result{pages:HTMLCanvasElement[];pageCount:number;fallback:string[];glyphCount:number;personalized:number;warnings:string[]}
const range=(n:number,min:number,max:number)=>Math.max(min,Math.min(max,n))
const hash=(s:string)=>{let n=2166136261;for(let i=0;i<s.length;i++)n=Math.imul(n^s.charCodeAt(i),16777619);return n>>>0}
const replaceInline=(s:string)=>s.replace(/\$([^$]+)\$/g,(_,m)=>mathText(m))
export function renderDocument(text:string,profile:LoadedProfile|null,settings:Settings,scale=1.4,options?:{onPage?:(canvas:HTMLCanvasElement,pageIndex:number)=>void;retainPages?:boolean}):Result{
 const cfg={...settings,size:range(settings.size,14,44),lineHeight:range(settings.lineHeight,1.2,2.3),margin:range(settings.margin,32,125)}, W=A4.width,H=A4.height,R=W-cfg.margin,B=H-cfg.margin-20
 const pages:HTMLCanvasElement[]=[];let pageCount=0,currentCanvas:HTMLCanvasElement;let ctx:CanvasRenderingContext2D;let y=0,markerBottom=0;const fallback=new Set<string>(),warnings:string[]=[];let glyphCount=0,personalized=0,serial=0,tableSerial=0
 function font(size:number,style:Style){return `${style==='heading'?700:400} ${size*1.13}px Caveat, cursive`}
 function variants(ch:string,style:Style):LoadedGlyph[]|undefined{return profile?.glyphs[style]?.[ch]?.length?profile.glyphs[style][ch]:profile?.glyphs.body[ch]}
 function layoutString(s:string,size:number,style:Style){
   const chars=Array.from(s);return chars.map((ch,i)=>{
     const before=chars[i-1]||'',after=chars[i+1]||'',gs=variants(ch,style)
     let glyph:LoadedGlyph|undefined,advance:number
     if(ch===' '||ch==='\t')advance=(style==='heading'?Math.min(profile?.layout?.space??.42,.62):(profile?.layout?.space??.34))*size*(ch==='\t'?4:1)
     else if(gs?.length){
       // Deterministic contextual alternate selection: measurement and rendering
       // use the exact same captured form and its own advance.
       const index=cfg.variation?hash(before+':'+ch+':'+after+':'+i)%gs.length:0
       glyph=gs[index];advance=glyph.advance*size
       if(profile?.layout&&after&&variants(after,style)?.length){
         const adjust=profile.layout.pairs[ch+after]||0
         advance=Math.max(glyph.width*.70*size,advance+adjust*size)
       }
       // Reserve room for the marker's wider stroke instead of changing body spacing.
       if(style==='heading')advance+=size*.035
     }else{ctx.font=font(size,style);advance=ctx.measureText(ch).width}
     return {ch,glyph,advance}
   })
 }
 function measure(s:string,size:number,style:Style):number{return layoutString(s,size,style).reduce((a,c)=>a+c.advance,0)}
 function textAt(s:string,x:number,baseline:number,size:number,style:Style,ink:string,max?:number){
   const measured=measure(s,size,style);if(max&&measured>max&&measured>0)size*=max/measured
   for(const {ch,glyph:g,advance} of layoutString(s,size,style)){
     if(ch===' '||ch==='\t'){x+=advance;continue}
     glyphCount++
     if(g){
       const h=g.height*size,w=g.width*size
       if(style==='heading'){
         const m=markerGlyph(g,ink,cfg.inkStrength,cfg.penWeight)
         const sx=w/g.bitmap.width,sy=h/g.bitmap.height
         ctx.drawImage(m.canvas,x-m.padX*sx,baseline-g.baseline*size-m.padY*sy,m.canvas.width*sx,m.canvas.height*sy)
       }else{
         const image=colored(g,ink,cfg.inkStrength,cfg.penWeight)
         const left=x-w/g.bitmap.width,top=baseline-g.baseline*size-h/g.bitmap.height
         ctx.drawImage(image,left,top,w*(g.bitmap.width+2)/g.bitmap.width,h*(g.bitmap.height+2)/g.bitmap.height)
       }
       personalized++
     }else{
       fallback.add(ch);ctx.font=font(size,style);ctx.fillStyle=ink;ctx.textBaseline='alphabetic';if(style==='heading'){ctx.strokeStyle=ink;ctx.lineJoin='round';ctx.lineWidth=size*.026;ctx.strokeText(ch,x,baseline)}ctx.fillText(ch,x,baseline)
     }
     serial++;x+=advance
   }
 }
 function wrap(s:string,size:number,style:Style,width:number,preserve=false):string[]{
   if(!s)return [''];const words=s.match(/\s+|[^\s]+/gu)||[];const out:string[]=[];let line=''
   for(const word of words){
     if(measure(line+word,size,style)<=width){line+=word;continue}
     if(line&&line.trim()){out.push(preserve?line:line.trimEnd());line=''}
     if(!preserve&&/^\s+$/.test(word))continue
     if(measure(word,size,style)<=width){line=word;continue}
     for(const ch of Array.from(word)){if(line&&measure(line+ch,size,style)>width){out.push(line);line=''}line+=ch}
   }
   if(line||!out.length)out.push(preserve?line:line.trimEnd())
   return out
 }
 function finish(){
   if(cfg.pageNumbers){ctx.fillStyle='#6e756c';ctx.font='13px system-ui';ctx.textAlign='center';ctx.fillText(String(pageCount),W/2,H-30);ctx.textAlign='left'}
   options?.onPage?.(currentCanvas,pageCount-1)
 }
 function page(){
   if(pageCount)finish()
   const c=document.createElement('canvas');c.width=Math.round(W*scale);c.height=Math.round(H*scale);ctx=c.getContext('2d')!;ctx.scale(c.width/W,c.height/H);ctx.fillStyle='#fffefb';ctx.fillRect(0,0,W,H)
   if(cfg.paper!=='plain'){
     ctx.strokeStyle='#dae2e6';ctx.lineWidth=.65
     const step=cfg.paper==='grid'?22:cfg.size*cfg.lineHeight
     for(let yy=cfg.margin+cfg.size;yy<H-cfg.margin;yy+=step){ctx.beginPath();ctx.moveTo(22,yy);ctx.lineTo(W-22,yy);ctx.stroke()}
     if(cfg.paper==='grid'){for(let xx=cfg.margin;xx<W-22;xx+=22){ctx.beginPath();ctx.moveTo(xx,22);ctx.lineTo(xx,H-22);ctx.stroke()}}
     else{ctx.strokeStyle='#e8c0c0';ctx.beginPath();ctx.moveTo(cfg.margin-13,15);ctx.lineTo(cfg.margin-13,H-15);ctx.stroke()}
   }
   currentCanvas=c;pageCount++;if(options?.retainPages!==false)pages.push(c);y=cfg.margin+cfg.size;markerBottom=0
 }
 const ensure=(height:number)=>{if(y+height>B)page()}
 function line(s:string,size=cfg.size,style:Style='body',indent=0,ink=style==='heading'?cfg.headingInk:cfg.ink,preserve=false){
   const lh=size*(style==='heading'?Math.min(1.45,cfg.lineHeight):cfg.lineHeight)
   for(const t of wrap(s,size,style,R-cfg.margin-indent,preserve)){
     const marker=style==='heading'
     // Some captured letters have very long descenders. Keep their complete
     // ink silhouette clear of the next heading or body line.
     const extents=marker||markerBottom>0?layoutString(t,size,style):[]
     const asc=extents.reduce((h,x)=>Math.max(h,x.glyph?.baseline??.90),.90)*size
     const desc=extents.reduce((h,x)=>Math.max(h,x.glyph?x.glyph.height-x.glyph.baseline:.20),.15)*size
     if(markerBottom>0)y=Math.max(y,markerBottom+asc+cfg.size*.12)
     ensure(marker?Math.max(size*.95,desc+size*.12):size*.95)
     if(marker)y=Math.max(y,cfg.margin+asc)
     textAt(t,cfg.margin+indent,y,size,style,ink)
     markerBottom=marker?y+desc:0
     y+=marker?Math.max(lh,desc+cfg.size*1.13):lh
   }
 }
 function assignment(t:string){
   const markerSize=cfg.size*1.65, valueSize=cfg.size*.98, rowHeight=markerSize*1.36
   const rows=assignmentRows(t)
   // Keep the original style: the black marker labels start at the margin,
   // the normal pen-written value follows the label, and a rule ends the block.
   for(const {label,value} of rows){
     const marker=profile?.labels?.[label];const fallbackSize=cfg.size*1.16
     const labelW=marker?marker.width*markerSize:measure(label,fallbackSize,'heading')
     const maxLabelW=(R-cfg.margin)*.50, labelScale=Math.min(1,maxLabelW/labelW),lw=labelW*labelScale
     const xx=cfg.margin+lw+Math.max(8,cfg.size*.33),available=R-xx
     const parts=wrap(value,valueSize,'body',available)
     const extra=Math.max(0,parts.length-1)*valueSize*cfg.lineHeight
     ensure(rowHeight+extra)
     if(marker){const z=markerSize*labelScale;ctx.drawImage(marker.bitmap,cfg.margin,y-marker.baseline*z,marker.width*z,marker.height*z);const chars=Array.from(label.replace(/\s/g,''));glyphCount+=chars.length;personalized+=chars.length}
     else{
       textAt(label,cfg.margin,y,fallbackSize,'heading','#111111',maxLabelW)
     }
     parts.forEach((v,i)=>textAt(v,xx,y+i*valueSize*cfg.lineHeight,valueSize,'body',cfg.ink,available))
     y+=rowHeight+extra
   }
   ensure(cfg.size*1.3);ctx.strokeStyle='#171717';ctx.lineWidth=1.7;ctx.beginPath();ctx.moveTo(cfg.margin,y-cfg.size*.38);ctx.lineTo(R,y-cfg.size*.38);ctx.stroke()
   y+=cfg.size*.8
 }
 // Draw every shared table boundary once, with connected pen strokes.
 // Cell text retains its original rectangular layout and padding.
 function table(rows:string[][]){
   if(!rows.length)return
   const cols=Math.max(...rows.map(r=>r.length));if(cols>12){warnings.push('Table has more than 12 columns; printed as labeled rows.');rows.forEach(r=>line(r.join(' | '),cfg.size*.82));return}
   const size=cfg.size*.8, cw=(R-cfg.margin)/cols, lh=size*1.35, pad=8
   const tableSeed='table:'+tableSerial++
   let gridRow=0
   let shared:{page:number;bottom:number;points:[number,number][]}|undefined
   function boundary(height:number,seed:string):[number,number][]{
     const jitter=(key:string,amount:number)=>((hash(seed+key)%1001)/500-1)*amount
     return Array.from({length:cols+1},(_,col)=>[
       cfg.margin+col*cw+jitter(':x'+col,Math.min(1.65,cw*.08)),
       height+jitter(':y'+col,1.45)
     ])
   }
   function gridStroke(points:[number,number][],seed:string){
     ctx.save();penStyle(seed,1.2);ctx.beginPath();penPath(points,seed);ctx.stroke();ctx.restore()
   }
   function drawGrid(top:number,height:number){
     const seed=tableSeed+':'+gridRow++
     const joins=shared?.page===pageCount&&Math.abs(shared.bottom-top)<.01
     const upper=joins&&shared?shared.points:boundary(top,seed+':top')
     const lower=boundary(top+height,seed+':bottom')
     if(!joins)gridStroke(upper,seed+':top-edge')
     for(let col=0;col<=cols;col++)gridStroke([upper[col],lower[col]],seed+':column:'+col)
     gridStroke(lower,seed+':bottom-edge')
     shared={page:pageCount,bottom:top+height,points:lower}
   }
   const drawRow=(row:string[],header:boolean)=>{
     const style:Style=header?'heading':'body';const ink=header?cfg.headingInk:cfg.ink
     const cells=Array.from({length:cols},(_,i)=>wrap(row[i]||'',size,style,cw-2*pad))
     const rn=Math.max(...cells.map(x=>x.length))
     // Split exceptionally tall rows into page-safe chunks.
     let offset=0
     while(offset<rn){
       if(y+lh*2>B)page()
       const take=Math.max(1,Math.min(rn-offset,Math.floor((B-y-pad*2)/lh)))
       const height=take*lh+pad*2, top=y-size*.75
       drawGrid(top,height)
       cells.forEach((lines,col)=>lines.slice(offset,offset+take).forEach((s,j)=>textAt(s,cfg.margin+col*cw+pad,top+pad+size*.8+j*lh,size,style,ink,cw-2*pad)))
       y+=height;offset+=take
     }
   }
   rows.forEach((row,i)=>drawRow(row,i===0));y+=cfg.size*.45
 }
 // Pen strokes use page-space coordinates, not device pixels. A stable
 // seed makes previews, rerenders and high-resolution exports agree, without
 // affecting glyph selection, layout, or the geometry of the paper.
 function penPath(points:readonly (readonly [number,number])[],seed:string){
   if(!points.length)return
   ctx.moveTo(...points[0])
   for(let i=1;i<points.length;i++){
     const [x1,y1]=points[i-1], [x2,y2]=points[i]
     const dx=x2-x1,dy=y2-y1,length=Math.hypot(dx,dy)
     if(length<.01)continue
     const nx=-dy/length,ny=dx/length
     // A slow drift and smaller irregular movements resemble a pen guided
     // by hand, rather than a jagged line. Tiny arrowheads and bars stay tidy.
     const count=Math.max(2,Math.ceil(length/34))
     const amplitude=Math.min(3.3,length*.075,.85+length*.016)
     const sign=(hash(seed+':'+i)&1)?1:-1
     for(let j=1;j<=count;j++){
       const t=j/count
       const drift=(sign*.59+((hash(seed+':'+i+':'+j)>>>8)/16777215-.5)*1.1)*amplitude
       const mid=(j-.5)/count
       const bend=Math.sin(Math.PI*mid)*drift
       // All stroke joins, and especially connector endpoints, remain exact.
       const end=j===count?0:Math.sin(Math.PI*t)*drift*.68
       ctx.quadraticCurveTo(x1+dx*mid+nx*bend,y1+dy*mid+ny*bend,x1+dx*t+nx*end,y1+dy*t+ny*end)
     }
   }
 }
 function penStyle(seed:string,width:number){
   ctx.strokeStyle=cfg.ink
   ctx.lineCap='round';ctx.lineJoin='round'
   ctx.lineWidth=width*(.88+(hash(seed)%100)/400)+cfg.penWeight*.5
 }
 function penBox(x:number,top:number,w:number,h:number,seed:string,fill?:string){
   if(w<=0||h<=0)return
   ctx.save();penStyle(seed,1.35)
   // Keep the center of each horizontal edge anchored for arrow joins, while
   // the four corners can drift a little like a manually drawn rectangle.
   // Clamp drift in small chart bars to preserve their relative lengths.
   const corner=Math.min(2.3,w*.12,h*.08)
   const jitter=(i:number)=>((hash(seed+':corner:'+i)%1001)/500-1)*corner
   const tl:[number,number]=[x+jitter(0),top+jitter(1)]
   const tr:[number,number]=[x+w+jitter(2),top+jitter(3)]
   const br:[number,number]=[x+w+jitter(4),top+h+jitter(5)]
   const bl:[number,number]=[x+jitter(6),top+h+jitter(7)]
   ctx.beginPath();penPath([tl,[x+w/2,top],tr,br,[x+w/2,top+h],bl,tl],seed)
   ctx.closePath()
   if(fill){ctx.fillStyle=fill;ctx.fill()}
   ctx.stroke();ctx.restore()
 }
 function penArrow(points:[number,number][],seed:string,headW=5,headH=7){
   const [x,y2]=points[points.length-1]
   ctx.save();penStyle(seed,1.45);ctx.beginPath();penPath(points,seed)
   penPath([[x-headW,y2-headH],[x,y2],[x+headW,y2-headH]],seed+':head')
   ctx.stroke();ctx.restore()
 }
 function arrow(x:number,y1:number,y2:number,seed:string){penArrow([[x,y1],[x,y2]],seed)}
 function flow(t:string){
   const nodes=flowNodes(t);if(!nodes.length)return
   const boxWidth=Math.min(R-cfg.margin,430),bx=(W-boxWidth)/2,size=cfg.size*.85
   for(let i=0;i<nodes.length;i++){
     const lines=wrap(nodes[i],size,'body',boxWidth-24),h=Math.max(45,lines.length*size*1.3+18)
     if(h>B-cfg.margin-20){line(nodes[i],size);warnings.push('One flow node was too tall and is shown as text.');continue}
     ensure(h+30);const top=y-size*.75
     penBox(bx,top,boxWidth,h,'flow:'+i+':'+nodes[i])
     lines.forEach((s,j)=>textAt(s,W/2-measure(s,size,'body')/2,top+size+8+j*size*1.3,size,'body',cfg.ink,boxWidth-24))
     if(i<nodes.length-1)arrow(W/2,top+h,top+h+20,'flow-arrow:'+i+':'+nodes[i])
     y+=h+28
   }
 }
 function diagram(t:string){
   const g=diagramGraph(t)
   if(!g.nodes.length)return
   if(g.nodes.length>20||g.rows.length>8){warnings.push('Diagram exceeds the single-page layout limit; showing source text.');t.split('\n').forEach(s=>line(s));return}
   const size=cfg.size*.77,rowH=90,boxH=46,height=g.rows.length*rowH
   if(height>B-cfg.margin-20){warnings.push('Diagram too tall; showing source text.');t.split('\n').forEach(s=>line(s));return}
   ensure(height);const top=y-size*.75;const positions=new Map<string,{x:number;y:number;w:number}>()
   g.rows.forEach((row,i)=>{const slot=(R-cfg.margin)/row.length;row.forEach((name,j)=>{const w=Math.min(200,slot-12);positions.set(name,{x:cfg.margin+slot*(j+.5),y:top+i*rowH,w})})})
   for(const e of g.edges){const a=positions.get(e.from)!,b=positions.get(e.to)!;if(a===b)continue;const x1=a.x,y1=a.y+boxH,x2=b.x,y2=b.y,mid=(y1+y2)/2;penArrow([[x1,y1],[x1,mid],[x2,mid],[x2,y2]],'edge:'+e.from+':'+e.to,4,6)}
   for(const [name,p] of positions){penBox(p.x-p.w/2,p.y,p.w,boxH,'node:'+name,'#fffefb');textAt(name,p.x-Math.min(measure(name,size,'body'),p.w-12)/2,p.y+boxH*.65,size,'body',cfg.ink,p.w-12)}
   if(g.cyclic)warnings.push('Cyclic graph uses a compact layout; verify overlapping connections.')
   y+=height
 }
 function chart(t:string){
   const data=chartData(t);if(!data.length){line(t);warnings.push('Chart needs one Label: number per line.');return}
   if(data.some(d=>d.value<0)){warnings.push('Negative chart values are shown as text.');data.forEach(d=>line(d.label+': '+d.value));return}
   const max=Math.max(1,...data.map(d=>d.value)), labelW=Math.min(180,(R-cfg.margin)*.3),size=cfg.size*.75,h=size*1.75,barW=R-cfg.margin-labelW-70
   for(const d of data){ensure(h);textAt(d.label,cfg.margin,y,size,'body',cfg.ink,labelW-8);penBox(cfg.margin+labelW,y-size*.75,barW*d.value/max,size,'bar:'+d.label,'#e7eef3');textAt(String(d.value),cfg.margin+labelW+barW+8,y,size,'body',cfg.ink,60);y+=h}
   y+=cfg.size*.4
 }
 function formula(raw:string){
   const m=raw.trim().match(/^\\frac\{([^{}]+)\}\{([^{}]+)\}$/)
   if(m){const a=mathText(m[1]),b=mathText(m[2]),size=cfg.size*.9,w=Math.min(R-cfg.margin,Math.max(measure(a,size,'body'),measure(b,size,'body'))+22)
     ensure(size*2.5);textAt(a,W/2-measure(a,size,'body')/2,y,size,'body',cfg.ink,w);ctx.strokeStyle=cfg.ink;ctx.beginPath();ctx.moveTo(W/2-w/2,y+8);ctx.lineTo(W/2+w/2,y+8);ctx.stroke();textAt(b,W/2-measure(b,size,'body')/2,y+size+17,size,'body',cfg.ink,w);y+=size*2.7
   }else raw.split('\n').forEach(s=>line(mathText(s),cfg.size,'body',cfg.size*.4))
 }
 page()
 for(const block of parseDocument(text)){
   if(block.kind==='break'){if(y>cfg.margin+cfg.size+1)page();continue}
   if(block.kind==='heading'){const sz=cfg.size*(block.level===1?1.64:block.level===2?1.48:1.22);ensure(sz*2.1);y=Math.max(y+cfg.size*.18,cfg.margin+sz*1.02);line(replaceInline(block.text),sz,'heading');y+=cfg.size*.15}
   else if(block.kind==='paragraph'){if(!block.text.trim())y+=cfg.size*.55;else line(replaceInline(block.text))}
   else if(block.kind==='code'){y+=cfg.size*.22;block.text.split('\n').forEach(s=>line(s,cfg.size*.86,'body',16,cfg.ink,true));y+=cfg.size*.28}
   else if(block.kind==='assignment')assignment(block.text)
   else if(block.kind==='math')formula(block.text)
   else if(block.kind==='table')table(block.rows||[])
   else if(block.kind==='flow')flow(block.text)
   else if(block.kind==='diagram')diagram(block.text)
   else if(block.kind==='chart')chart(block.text)
 }
 finish()
 return {pages,pageCount,fallback:Array.from(fallback).sort(),glyphCount,personalized,warnings}
}
