import {markerLabels} from './assignment-labels.ts'
export type Style = 'body' | 'heading'
export type Glyph = {image:string; width:number; height:number; advance:number; baseline:number}
export type Layout = {space:number; pairs:Record<string,number>; lineHeight?:number}
export type Profile = {version:1; name:string; glyphs:Record<Style,Record<string,Glyph[]>>; description?:string; layout?:Layout}
export type LoadedGlyph = Glyph & {bitmap:HTMLImageElement; colors:Map<string,HTMLCanvasElement>}
export type LoadedLabel={bitmap:HTMLImageElement;width:number;height:number;baseline:number}
export type LoadedProfile = {name:string; glyphs:Record<Style,Record<string,LoadedGlyph[]>>; layout?:Layout; labels?:Record<string,LoadedLabel>}
const validNum=(n:unknown,min:number,max:number)=>typeof n==='number'&&Number.isFinite(n)&&n>=min&&n<=max
export function validateProfile(raw:unknown):Profile {
  if(!raw||typeof raw!=='object')throw Error('Invalid profile file.')
  const p=raw as Profile
  if(p.version!==1||typeof p.name!=='string'||!p.name.trim()||p.name.length>100||!p.glyphs)throw Error('Unsupported profile format.')
  const glyphs:Profile['glyphs']={body:{},heading:{}}
  let count=0
  for(const style of ['body','heading'] as const) {
    const entries=p.glyphs[style]
    if(!entries||typeof entries!=='object'||Array.isArray(entries))throw Error('Missing handwriting style.')
    for(const [key,variants] of Object.entries(entries)){
      if(Array.from(key).length!==1||!Array.isArray(variants)||variants.length>32)throw Error('Invalid glyph entry.')
      glyphs[style][key]=variants.map(v=>{
        if(!v||typeof v.image!=='string'||v.image.length>80000||!/^data:image\/png;base64,[A-Za-z0-9+/=]+$/.test(v.image)||!validNum(v.width,.02,4)||!validNum(v.height,.02,4)||!validNum(v.advance,.02,4.5)||!validNum(v.baseline,-2,4))throw Error('Invalid glyph data.')
        if(++count>4000)throw Error('Profile is too large.')
        return {image:v.image,width:v.width,height:v.height,advance:v.advance,baseline:v.baseline}
      })
    }
  }
  let layout:Layout|undefined
  if(p.layout!==undefined){
    if(!p.layout||typeof p.layout!=='object'||!validNum(p.layout.space,.15,1.4)||typeof p.layout.pairs!=='object'||!p.layout.pairs||Array.isArray(p.layout.pairs)||Object.keys(p.layout.pairs).length>10000)throw Error('Invalid profile layout.')
    const pairs:Record<string,number>={}
    for(const [pair,adjust] of Object.entries(p.layout.pairs)){
      if(Array.from(pair).length!==2||!validNum(adjust,-.30,.30))throw Error('Invalid spacing adjustment.')
      pairs[pair]=adjust
    }
    layout={space:p.layout.space,pairs,lineHeight:validNum(p.layout.lineHeight,1.2,2.3)?p.layout.lineHeight:undefined}
  }
  return {version:1,name:p.name.trim(),glyphs,description:typeof p.description==='string'?p.description.slice(0,2000):undefined,layout}
}
export async function loadProfile(p:Profile|null):Promise<LoadedProfile|null>{
  if(!p)return null
  const glyphs:LoadedProfile['glyphs']={body:{},heading:{}}
  await Promise.all((['body','heading'] as const).flatMap(style=>Object.entries(p.glyphs[style]).map(async([ch,variants])=>{
    glyphs[style][ch]=await Promise.all(variants.map(async g=>{
      const bitmap=new Image();bitmap.src=g.image;await bitmap.decode();
      if(bitmap.width>256||bitmap.height>256)throw Error('Glyph image too large.')
      return {...g,bitmap,colors:new Map<string,HTMLCanvasElement>()}
    }))
  })))
  const labels:Record<string,LoadedLabel>={}
  if(p.name==="Owner's handwriting"){
    await Promise.all(Object.entries(markerLabels).map(async([name,label])=>{const bitmap=new Image();bitmap.src=label.image;await bitmap.decode();labels[name]={bitmap,width:label.width,height:label.height,baseline:label.baseline}}))
  }
  return {name:p.name,glyphs,layout:p.layout,labels}
}
export function colored(g:LoadedGlyph,color:string,strength=1.8,weight=.25):HTMLCanvasElement{
  const key=color+'|'+strength+'|'+weight,existing=g.colors.get(key);if(existing)return existing
  const c=document.createElement('canvas');c.width=g.bitmap.width+2;c.height=g.bitmap.height+2
  const ctx=c.getContext('2d')!;ctx.drawImage(g.bitmap,1,1)
  const im=ctx.getImageData(0,0,c.width,c.height),src=new Uint8ClampedArray(im.data)
  const w=c.width,h=c.height
  // Darken scanned ink while rejecting faint background noise. A small optional
  // dilation increases the apparent pen width without replacing character shapes.
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    const i=(y*w+x)*4+3;let a=src[i],near=0
    for(let dy=-1;dy<=1;dy++)for(let dx=-1;dx<=1;dx++){
      if(x+dx<0||x+dx>=w||y+dy<0||y+dy>=h||(!dx&&!dy))continue
      near=Math.max(near,src[((y+dy)*w+x+dx)*4+3])
    }
    a=Math.max(a,near*Math.max(0,Math.min(1,weight)))
    a=a<13?0:Math.min(255,(a-12)*Math.max(.8,Math.min(3,strength)))
    im.data[i]=a
  }
  ctx.putImageData(im,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=color;ctx.fillRect(0,0,c.width,c.height)
  if(g.colors.size>=10)g.colors.clear()
  g.colors.set(key,c);return c
}
// The photographed marker labels have broad vertical strokes and finer
// cross-strokes. Form a small slanted chisel imprint from each captured
// character's alpha mask (maximum coverage, not layered opacity).
export function markerGlyph(g:LoadedGlyph,color:string,strength:number,weight:number){
  const pxPerEm=g.bitmap.width/g.width,pyPerEm=g.bitmap.height/g.height
  const radius=Math.max(1,Math.round(pxPerEm*(.027+weight*.018)))
  const padX=radius+1,padY=Math.max(2,Math.ceil(radius*.22*pyPerEm/pxPerEm)+1)
  const key='marker|'+color+'|'+strength+'|'+weight
  let c=g.colors.get(key)
  if(c)return {canvas:c,padX,padY}
  c=document.createElement('canvas');c.width=g.bitmap.width+2*padX;c.height=g.bitmap.height+2*padY
  const ctx=c.getContext('2d')!;ctx.drawImage(g.bitmap,padX,padY)
  const im=ctx.getImageData(0,0,c.width,c.height),src=new Uint8ClampedArray(im.data),w=c.width,h=c.height
  for(let y=0;y<h;y++)for(let x=0;x<w;x++){
    let a=0
    for(let dx=-radius;dx<=radius;dx++){
      const xx=x+dx,yy=y+Math.round(dx*.18*pyPerEm/pxPerEm)
      if(xx<0||xx>=w||yy<0||yy>=h)continue
      const coverage=1-.23*Math.abs(dx)/radius
      a=Math.max(a,src[(yy*w+xx)*4+3]*coverage)
    }
    im.data[(y*w+x)*4+3]=a<13?0:Math.min(255,(a-12)*Math.max(1.75,strength))
  }
  ctx.putImageData(im,0,0);ctx.globalCompositeOperation='source-in';ctx.fillStyle=color;ctx.fillRect(0,0,w,h)
  if(g.colors.size>=10)g.colors.clear()
  g.colors.set(key,c)
  return {canvas:c,padX,padY}
}
export function countProfile(p:Profile|null){return p?{body:Object.keys(p.glyphs.body).length,heading:Object.keys(p.glyphs.heading).length,variants:Object.values(p.glyphs).flatMap(Object.values).reduce((n,v)=>n+v.length,0)}:{body:0,heading:0,variants:0}}
export function newProfile():Profile{return {version:1,name:'My handwriting',glyphs:{body:{},heading:{}}}}
export function cropGlyph(source:HTMLImageElement,rect:{x:number;y:number;w:number;h:number},char:string,threshold:number,baseline:number):Glyph {
  const c=document.createElement('canvas');c.width=Math.max(1,Math.round(rect.w));c.height=Math.max(1,Math.round(rect.h))
  if(c.width>3000||c.height>3000)throw Error('Select a single character, not an entire page.')
  const ctx=c.getContext('2d')!;ctx.drawImage(source,rect.x,rect.y,rect.w,rect.h,0,0,c.width,c.height)
  const pixels=ctx.getImageData(0,0,c.width,c.height), a=pixels.data
  let l=c.width,r=-1,t=c.height,b=-1
  for(let i=0;i<a.length;i+=4){
    const v=(a[i]+a[i+1]+a[i+2])/3;const alpha=Math.max(0,Math.min(255,(threshold-v)*4))*a[i+3]/255
    a[i]=a[i+1]=a[i+2]=0;a[i+3]=alpha
    if(alpha>35){const x=i/4%c.width,y=Math.floor(i/4/c.width);l=Math.min(l,x);r=Math.max(r,x);t=Math.min(t,y);b=Math.max(b,y)}
  }
  if(r<l)throw Error('No ink detected; try a higher ink threshold.')
  ctx.putImageData(pixels,0,0)
  const w=r-l+1,h=b-t+1,target=document.createElement('canvas');const factor=Math.min(1,128/Math.max(w,h));target.width=Math.ceil(w*factor);target.height=Math.ceil(h*factor);target.getContext('2d')!.drawImage(c,l,t,w,h,0,0,target.width,target.height)
  const norm=/[A-Z0-9bdfhklt]/.test(char)?1.02:/[gjpqy]/.test(char)?1.13:/[.,:;]/.test(char)?.25:.72
  const height=norm,width=Math.max(.08,Math.min(3,w/h*norm))
  return {image:target.toDataURL('image/png'),height,width,advance:width+.08,baseline:height*baseline}
}
