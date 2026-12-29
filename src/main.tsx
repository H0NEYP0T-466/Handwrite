import React,{useEffect,useMemo,useRef,useState} from 'react'
import {createRoot} from 'react-dom/client'
import '@fontsource/caveat/400.css'
import '@fontsource/caveat/700.css'
import {validateProfile,loadProfile,countProfile,newProfile,cropGlyph,type Profile,type Style,type LoadedProfile} from './profile'
import {renderDocument,defaults,A4,type Settings,type Result} from './render'
import './styles.css'
import {assignmentFields,assignmentRows,assignmentBlock} from './document'

const example = `# Database Systems
## 1. Normalization
Normalization organizes information into related tables. It reduces repetition and improves data consistency.

- A primary key identifies a row.
- A foreign key connects related tables.

## 2. Example
| Student | Course | Score |
| --- | --- | --- |
| Alex | CS | 85 |
| Sam | Math | 92 |

\`\`\`sql
SELECT name, score
FROM Students
WHERE score >= 80;
\`\`\`

## 3. A simple calculation
$$ x^2 + y^2 = r^2 $$
$$
\\frac{sum}{count}
$$

[pagebreak]
# Process diagram
\`\`\`flow
Collect data -> Validate records -> Store results
\`\`\`
## Score comparison
\`\`\`chart
Alex: 85
Sam: 92
\`\`\`
`
const templates:Record<string,string>={
  Heading:'# Heading', List:'- First point\n- Second point', Table:'| Column A | Column B |\n| --- | --- |\n| Value | Value |', Code:'```python\nprint("Hello")\n```', Equation:'$$ x^2 + y^2 = r^2 $$', Fraction:'$$\n\\frac{a+b}{c}\n$$', Flow:'```flow\nStart -> Process -> Finish\n```', Diagram:'```diagram\nRoot -> Left\nRoot -> Right\nLeft -> Leaf\n```', Chart:'```chart\nCategory A: 15\nCategory B: 25\n```', Page:'[pagebreak]'
}
const KEY='handwrite.document.v1',PKEY='handwrite.profile.v1',MODEKEY='handwrite.mode.v1'
// Keep small previews as canvases for instant display; store later pages as
// compressed, lazily decoded images instead of retaining every raw bitmap.
const PREVIEW_CANVASES=8
type PreviewResult=Omit<Result,'pages'> & {pages:(HTMLCanvasElement|string)[]}
function readLocal<T>(key:string,fallback:T):T{try{const val=localStorage.getItem(key);return val?JSON.parse(val):fallback}catch{return fallback}}
function download(name:string,data:Blob){const url=URL.createObjectURL(data);const a=document.createElement('a');a.href=url;a.download=name;a.click();setTimeout(()=>URL.revokeObjectURL(url),2000)}
function safeName(s:string){return s.trim().replace(/[^a-zA-Z0-9_-]+/g,'-').slice(0,70)||'handwritten-document'}
function Calibration({profile,onSave,onClose}:{profile:Profile|null;onSave:(p:Profile)=>void;onClose:()=>void}){
 const [image,setImage]=useState<HTMLImageElement|null>(null),[url,setUrl]=useState(''),[char,setChar]=useState('a'),[style,setStyle]=useState<Style>('body'),[threshold,setThreshold]=useState(180),[baseline,setBaseline]=useState(.96),[selection,setSelection]=useState<{x:number;y:number;w:number;h:number}|null>(null),[message,setMessage]=useState('')
 const imgRef=useRef<HTMLImageElement>(null),start=useRef<{x:number;y:number}|null>(null)
 useEffect(()=>()=>{if(url)URL.revokeObjectURL(url)},[url])
 const point=(e:React.PointerEvent)=>{const box=imgRef.current!.getBoundingClientRect();return{x:Math.max(0,Math.min(1,(e.clientX-box.left)/box.width)),y:Math.max(0,Math.min(1,(e.clientY-box.top)/box.height))}}
 const file=async(f?:File)=>{if(!f)return;try{const u=URL.createObjectURL(f),i=new Image();i.src=u;await i.decode();setImage(i);setUrl(u);setSelection(null);setMessage('Drag a box around just one character.')}catch{setMessage('Could not open this image.')}}
 function save(){try{
   if(!image||!selection||selection.w<.003||selection.h<.003||Array.from(char).length!==1)throw Error('Choose one character and draw a crop.')
   const glyph=cropGlyph(image,{x:selection.x*image.naturalWidth,y:selection.y*image.naturalHeight,w:selection.w*image.naturalWidth,h:selection.h*image.naturalHeight},char,threshold,baseline)
   const p:Profile=structuredClone(profile||newProfile());const variants=p.glyphs[style][char]||[];p.glyphs[style][char]=[...variants.slice(-15),glyph];onSave(p);setMessage('Added '+JSON.stringify(char)+' to '+style+'. Select the next glyph.')
 }catch(e){setMessage((e as Error).message)}}
 return <div className="modal-backdrop" onClick={onClose}><section className="modal" role="dialog" aria-modal="true" aria-label="Add handwriting sample" onClick={e=>e.stopPropagation()}><div className="modal-header"><div><h2>Calibrate a character</h2><p>Import a photo and crop one character. Your image stays in this browser.</p></div><button onClick={onClose} aria-label="Close">×</button></div>
 <input type="file" accept="image/*" onChange={e=>void file(e.target.files?.[0])}/>
 {image&&<div className="crop-stage" onPointerDown={e=>{start.current=point(e);setSelection({x:start.current.x,y:start.current.y,w:0,h:0});e.currentTarget.setPointerCapture(e.pointerId)}} onPointerMove={e=>{if(!start.current)return;const p=point(e),a=start.current;setSelection({x:Math.min(a.x,p.x),y:Math.min(a.y,p.y),w:Math.abs(a.x-p.x),h:Math.abs(a.y-p.y)})}} onPointerUp={()=>{start.current=null}}><img ref={imgRef} src={url} alt="Sample for character selection" draggable={false}/>{selection&&<div className="selection" style={{left:selection.x*100+'%',top:selection.y*100+'%',width:selection.w*100+'%',height:selection.h*100+'%'}}/>}</div>}
 <div className="cal-controls"><label>Character<input maxLength={2} value={char} onChange={e=>{setChar(e.target.value);setBaseline(/[gjpqy]/.test(e.target.value)?.66:.96)}}/></label><label>Style<select value={style} onChange={e=>setStyle(e.target.value as Style)}><option value="body">Body</option><option value="heading">Heading</option></select></label><label>Ink cutoff<input type="range" min="70" max="235" value={threshold} onChange={e=>setThreshold(+e.target.value)}/></label><label>Baseline<input type="range" min=".15" max="1.2" step=".01" value={baseline} onChange={e=>setBaseline(+e.target.value)}/></label></div>
 <p className="status" role="status">{message}</p><button className="primary" onClick={save}>Add to profile</button></section></div>
}
function AssignmentDialog({source,onSave,onClose}:{source:string;onSave:(data:Record<string,string>)=>void;onClose:()=>void}){
 const existing=source.match(/(?:^|\n)```assignment\n([\s\S]*?)\n```/)
 const [values,setValues]=useState<Record<string,string>>(()=>Object.fromEntries(assignmentRows(existing?.[1]||'').map(r=>[r.label,r.value])))
 const placeholders:Record<string,string>={'Submitted to:':'Teacher / supervisor','Submitted by:':'Your name','Roll-Number:':'Roll number','Section:':'Class / section','Subject:':'Subject name','Context:':'Assignment # 1'}
 return <div className="modal-backdrop" onClick={onClose}><section className="modal assignment-dialog" role="dialog" aria-modal="true" aria-label="Assignment header" onClick={e=>e.stopPropagation()}>
 <div className="modal-header"><div><h2>Assignment header</h2><p>Classic assignment layout. Labels are in black marker and details use your selected handwriting.</p></div><button onClick={onClose} aria-label="Close">×</button></div>
 <div className="assignment-inputs">{assignmentFields.map(field=><label key={field}>{field}<input value={values[field]||''} placeholder={placeholders[field]} onChange={e=>setValues(v=>({...v,[field]:e.target.value}))}/></label>)}</div>
 <p className="muted small">Details remain in your browser. You can edit them in the document or reopen this template.</p>
 <button className="primary full" onClick={()=>onSave(values)}>{existing?'Update header':'Insert header at top'}</button></section></div>
}
function App(){
 const saved=useMemo(()=>readLocal<{text:string;title:string;settings:Settings}>(KEY,{text:example,title:'My document',settings:defaults}),[])
 const [text,setText]=useState(saved.text),[title,setTitle]=useState(saved.title),[settings,setSettings]=useState<Settings>({...defaults,...saved.settings,headingInk:saved.settings.headingInk==='#1c3876'?defaults.headingInk:saved.settings.headingInk??defaults.headingInk,lineHeight:saved.settings.lineHeight===1.58?defaults.lineHeight:saved.settings.lineHeight??defaults.lineHeight,inkStrength:saved.settings.inkStrength===1.8?defaults.inkStrength:saved.settings.inkStrength??defaults.inkStrength,penWeight:saved.settings.penWeight===.25?defaults.penWeight:saved.settings.penWeight??defaults.penWeight}),[customProfile,setCustomProfile]=useState<Profile|null>(()=>{try{const p=readLocal<unknown>(PKEY,null);return p?validateProfile(p):null}catch{return null}}),[loaded,setLoaded]=useState<LoadedProfile|null>(null),[result,setResult]=useState<PreviewResult|null>(null),[busy,setBusy]=useState(false),[error,setError]=useState(''),[notice,setNotice]=useState(''),[tab,setTab]=useState<'document'|'profile'|'settings'>('document'),[calibrate,setCalibrate]=useState(false),[assignmentOpen,setAssignmentOpen]=useState(false),[zoom,setZoom]=useState(85),[page,setPage]=useState(1),[fontReady,setFontReady]=useState(false)
 const [ownerProfile,setOwnerProfile]=useState<Profile|null>(null),[ownerReady,setOwnerReady]=useState(false)
 const [mode,setMode]=useState<'owner'|'custom'>(()=>{const m=readLocal<string>(MODEKEY,'');return m==='owner'||m==='custom'?m:readLocal<unknown>(PKEY,null)?'custom':'owner'})
 const [profileLoading,setProfileLoading]=useState(true)
 const profile=mode==='owner'?ownerProfile:customProfile
 const chooseMode=(next:'owner'|'custom')=>{if(next!==mode)setProfileLoading(true);setMode(next);try{localStorage.setItem(MODEKEY,JSON.stringify(next))}catch{}}
 const editor=useRef<HTMLTextAreaElement>(null),preview=useRef<HTMLDivElement>(null),importRef=useRef<HTMLInputElement>(null)
 useEffect(()=>{let live=true;void import('jspdf');Promise.all([document.fonts.load('400 30px Caveat'),document.fonts.load('700 30px Caveat')]).then(()=>{if(live)setFontReady(true)}).catch(()=>{if(live)setFontReady(true)});return()=>{live=false}},[])
 useEffect(()=>{let live=true;fetch(new URL('owner-profile.json',document.baseURI)).then(r=>{if(!r.ok)throw Error('Owner profile unavailable.');return r.json()}).then(raw=>{if(live)setOwnerProfile(validateProfile(raw))}).catch(()=>{if(live)setNotice('Could not load the owner preset. You can still import a local profile.')}).finally(()=>{if(live)setOwnerReady(true)});return()=>{live=false}},[])
 useEffect(()=>{if(mode==='owner'&&!ownerReady)return;let live=true;setProfileLoading(true);loadProfile(profile).then(p=>{if(live)setLoaded(p)}).catch(e=>{if(live){setNotice(String(e));setLoaded(null)}}).finally(()=>{if(live)setProfileLoading(false)});return()=>{live=false}},[profile,mode,ownerReady])
 useEffect(()=>{try{localStorage.setItem(KEY,JSON.stringify({text,title,settings}))}catch{setNotice('Local storage is full; export your document before closing.')}},[text,title,settings])
 useEffect(()=>{if(!fontReady||profileLoading)return;setBusy(true);const timer=setTimeout(()=>{
   try{
     const pages:PreviewResult['pages']=[]
     const info=renderDocument(text,loaded,settings,1.4,{retainPages:false,onPage:(canvas,index)=>{
       if(index<PREVIEW_CANVASES)pages.push(canvas)
       else{pages.push(canvas.toDataURL('image/png'));canvas.width=canvas.height=0}
     }})
     setResult({...info,pages});setError('')
   }catch(e){setError((e as Error).message);setResult(null)}finally{setBusy(false)}
 },160);return()=>clearTimeout(timer)},[text,loaded,settings,fontReady,profileLoading])
 useEffect(()=>{
   if(!preview.current)return
   const node=preview.current;node.replaceChildren()
   if(!result)return
   const fragment=document.createDocumentFragment()
   result.pages.forEach((content,i)=>{
     const wrap=document.createElement('div');wrap.className='paper';wrap.id='page-'+(i+1)
     const label='A4 page '+(i+1)
     if(typeof content==='string'){
       const img=document.createElement('img');img.alt=label;img.loading='lazy';img.decoding='async';img.width=A4.width;img.height=A4.height;img.src=content;wrap.append(img)
     }else{content.setAttribute('role','img');content.setAttribute('aria-label',label);wrap.append(content)}
     fragment.append(wrap)
   })
   node.append(fragment);setPage(p=>Math.min(p,result.pageCount))
 },[result])
 const stats=countProfile(profile)
 const updateProfile=(p:Profile|null)=>{setCustomProfile(p);chooseMode(p?'custom':'owner');try{if(p)localStorage.setItem(PKEY,JSON.stringify(p));else localStorage.removeItem(PKEY)}catch{setNotice('Profile loaded for this session only. Download a backup before closing.')}}
 const importProfile=async(f?:File)=>{if(!f)return;try{if(f.size>15e6)throw Error('Profile exceeds 15 MB.');const p=validateProfile(JSON.parse(await f.text()));await loadProfile(p);updateProfile(p);setNotice('Your handwriting profile is active.');setTab('profile')}catch(e){setNotice((e as Error).message)}finally{if(importRef.current)importRef.current.value=''}}
 function insert(s:string){const a=editor.current?.selectionStart??text.length,b=editor.current?.selectionEnd??text.length;setText(text.slice(0,a)+(a&&text[a-1]!=='\n'?'\n':'')+s+'\n'+text.slice(b));setTab('document')}
 function applyAssignment(values:Record<string,string>){const block=assignmentBlock(values);setText(old=>/(^|\n)```assignment\n[\s\S]*?\n```/.test(old)?old.replace(/(^|\n)```assignment\n[\s\S]*?\n```/,(_,prefix)=>prefix+block):block+'\n\n'+old);setAssignmentOpen(false);setTab('document');setNotice('Assignment header inserted.')}
 function cfg<K extends keyof Settings>(key:K,value:Settings[K]){setSettings(s=>({...s,[key]:value}))}
 const exportPdf=async()=>{try{setBusy(true);await new Promise(r=>setTimeout(r,30));const {jsPDF}=await import('jspdf');const pdf=new jsPDF({unit:'mm',format:'a4',orientation:'portrait',compress:true});pdf.setProperties({title,creator:'Handwrite',subject:'Digitally rendered handwriting document'});const full=renderDocument(text,loaded,settings,3.12,{retainPages:false,onPage:(c,i)=>{if(i)pdf.addPage('a4','portrait');pdf.addImage(c.toDataURL('image/png'),'PNG',0,0,210,297,undefined,'FAST');c.width=c.height=0}});pdf.save(safeName(title)+'.pdf');setNotice('PDF exported: '+full.pageCount+' A4 page(s).')}catch(e){setNotice((e as Error).message)}finally{setBusy(false)}}
 function exportImage(){try{let found=false;renderDocument(text,loaded,settings,3.12,{retainPages:false,onPage:(c,i)=>{if(i===page-1){found=true;c.toBlob(blob=>{if(blob)download(safeName(title)+'-page-'+page+'.png',blob);else setNotice('Could not export this page.');c.width=c.height=0},'image/png')}else c.width=c.height=0}});if(!found)throw Error('No page selected.')}catch(e){setNotice((e as Error).message)}}
 const jump=(p:number)=>{setPage(p);document.getElementById('page-'+p)?.scrollIntoView({behavior:'smooth',block:'start'})}
 const coverage=result?.glyphCount?Math.round(result.personalized/result.glyphCount*100):0
 return <div className="app"><header className="topbar"><div className="brand"><div className="brand-icon">H<span>✎</span></div><div><strong>Handwrite</strong><small>Personal handwriting studio</small></div></div><div className="privacy"><span className="dot"/> Local only · No uploads</div><div className="top-actions"><button className="secondary" onClick={exportImage} disabled={!result||busy||profileLoading}>PNG</button><button className="primary" onClick={()=>void exportPdf()} disabled={!result||busy||profileLoading}>{busy||profileLoading?'Working…':'Download PDF'}</button></div></header>
 <div className="workspace"><aside className="sidebar"><div className="doc-name"><label htmlFor="doc-title">DOCUMENT</label><input id="doc-title" value={title} onChange={e=>setTitle(e.target.value)} placeholder="Untitled document"/></div><nav aria-label="Workspace panels">{(['document','profile','settings'] as const).map(t=><button key={t} className={tab===t?'active':''} onClick={()=>setTab(t)}>{t==='document'?'Edit':t==='profile'?'Handwriting':'Page setup'}</button>)}</nav>
 <div className="profile-switch" role="group" aria-label="Handwriting source">
 <span className="eyebrow">HANDWRITING SOURCE</span>
 <div className="profile-switch-buttons"><button className={mode==='owner'?'source-active':''} aria-pressed={mode==='owner'} onClick={()=>{if(mode!=='owner')chooseMode('owner')}}>Owner's handwriting</button><button className={mode==='custom'?'source-active':''} aria-pressed={mode==='custom'} onClick={()=>{if(customProfile){if(mode!=='custom')chooseMode('custom')}else importRef.current?.click()}}>Your handwriting</button></div>
 <input type="file" ref={importRef} accept=".json,application/json" hidden onChange={e=>void importProfile(e.target.files?.[0])}/>
 <small>{profileLoading?'Loading handwriting…':mode==='owner'?"Using owner's captured character forms":customProfile?'Your private profile is active':'Import your own character profile'}</small></div>
 {tab==='document' &&<section className="panel editor-panel"><div className="section-title"><h2>Write your content</h2><button className="plain" onClick={()=>{setText(example);setNotice('Example loaded.')}}>Example</button></div><button className="template-button" onClick={()=>setAssignmentOpen(true)}>＋ Assignment header</button><div className="tools" aria-label="Insert content">{Object.entries(templates).map(([name,s])=><button key={name} onClick={()=>insert(s)}>{name}</button>)}</div><label className="sr-only" htmlFor="editor">Document source</label><textarea id="editor" ref={editor} value={text} spellCheck={false} onChange={e=>setText(e.target.value)} placeholder="Enter your document here…"/><div className="editor-foot"><span>{text.trim()?text.trim().split(/\s+/u).length:0} words</span><span>Markdown-style blocks</span></div><details className="help"><summary>Formatting guide</summary><p><code># Heading</code> or <code>## Subheading</code>, <code>- List item</code>; insert SQL/code, a table, math or a flow, branching diagram or chart using the buttons. Put <code>[pagebreak]</code> on its own line. The math renderer supports basic symbols, superscripts, subscripts and standalone fractions.</p></details></section>}
 {tab==='profile'&&<section className="panel"><h2>Your handwriting</h2><p className="muted">Choose the owner's handwriting preset or import your own private character profile. Missing characters use the identified fallback.</p><div className="profile-card"><span className="badge">{mode==='owner'?'OWNER PROFILE':profile?'PERSONAL PROFILE':'NO PROFILE'}</span><h3>{profile?.name||(profileLoading?'Loading profile…':'No handwriting profile')}</h3><p>{profile?profile.description||'Imported locally.':'Import your profile to render your handwriting.'}</p><div className="profile-stats"><div><strong>{stats.body}</strong><small>Body forms</small></div><div><strong>{stats.heading}</strong><small>Heading forms</small></div><div><strong>{stats.variants}</strong><small>Glyph samples</small></div></div></div><button className="primary full" onClick={()=>importRef.current?.click()}>Import your handwriting (.json)</button><button className="secondary full" onClick={()=>setCalibrate(true)}>Add a character from photo</button>{customProfile&&<><button className="secondary full" onClick={()=>download('my-handwriting.profile.json',new Blob([JSON.stringify(customProfile)],{type:'application/json'}))}>Download profile backup</button><button className="danger full" onClick={()=>{if(confirm('Remove the locally saved handwriting profile?'))updateProfile(null)}}>Remove local profile</button></>}<p className="muted small">The owner preset is public with the owner's permission. Imported profiles and your documents stay in your browser. Use your own handwriting or samples you have consent to use.</p></section>}
 {tab==='settings'&&<section className="panel"><h2>Page setup</h2><div className="setting"><span>Paper size</span><strong>A4 · 210 × 297 mm</strong></div><label>Paper<select value={settings.paper} onChange={e=>cfg('paper',e.target.value as Settings['paper'])}><option value="plain">Plain</option><option value="ruled">Ruled</option><option value="grid">Grid</option></select></label><label>Handwriting size <b>{settings.size}</b><input type="range" min="14" max="44" value={settings.size} onChange={e=>cfg('size',+e.target.value)}/></label><label>Line spacing <b>{settings.lineHeight.toFixed(2)}</b><input type="range" min="1.2" max="2.3" step=".05" value={settings.lineHeight} onChange={e=>cfg('lineHeight',+e.target.value)}/></label><label>Margins <b>{settings.margin}</b><input type="range" min="32" max="125" value={settings.margin} onChange={e=>cfg('margin',+e.target.value)}/></label><label>Body ink<input type="color" value={settings.ink} onChange={e=>cfg('ink',e.target.value)}/></label><label>Heading marker ink<input type="color" value={settings.headingInk} onChange={e=>cfg('headingInk',e.target.value)}/></label><label>Ink intensity <b>{settings.inkStrength.toFixed(2)}</b><input type="range" min=".8" max="3" step=".05" value={settings.inkStrength} onChange={e=>cfg('inkStrength',+e.target.value)}/></label><label>Pen thickness <b>{settings.penWeight.toFixed(2)}</b><input type="range" min="0" max="1" step=".05" value={settings.penWeight} onChange={e=>cfg('penWeight',+e.target.value)}/></label><label className="check"><input type="checkbox" checked={settings.pageNumbers} onChange={e=>cfg('pageNumbers',e.target.checked)}/> Page numbers</label><label className="check"><input type="checkbox" checked={settings.variation} onChange={e=>cfg('variation',e.target.checked)}/> Use alternate captured forms</label><button className="secondary full" onClick={()=>setSettings(defaults)}>Reset settings</button></section>}
 <footer>Handwrite <span>v0.1</span></footer></aside>
 <main className="main"><div className="preview-header"><div><div className="eyebrow">LIVE PREVIEW</div><h1>{title||'Untitled document'}</h1><p>{result?.pageCount||0} page{result?.pageCount!==1?'s':''} · A4 portrait{profileLoading?' · Loading handwriting…':mode==='owner'&&profile?" · Owner's handwriting":profile?' · Your handwriting':' · Demo fallback'}</p></div><div className="preview-actions"><button aria-label="Previous page" onClick={()=>jump(Math.max(1,page-1))} disabled={page<=1}>‹</button><label className="page-picker"><input key={page} type="number" min={1} max={result?.pageCount||1} defaultValue={page} aria-label="Page number" onFocus={e=>e.target.select()} onKeyDown={e=>{if(e.key==='Enter')e.currentTarget.blur()}} onBlur={e=>{const n=Math.max(1,Math.min(result?.pageCount||1,Math.round(Number(e.target.value)||page)));e.target.value=String(n);if(n!==page)jump(n)}}/><span>/{result?.pageCount||1}</span></label><button aria-label="Next page" onClick={()=>jump(Math.min(result?.pageCount||1,page+1))} disabled={page>=(result?.pageCount||1)}>›</button><label className="zoom">Zoom<select value={zoom} onChange={e=>setZoom(+e.target.value)}><option value="55">55%</option><option value="70">70%</option><option value="85">85%</option><option value="100">100%</option></select></label></div></div>
 {notice&&<div className="notice" role="status">{notice}<button onClick={()=>setNotice('')} aria-label="Dismiss notification">×</button></div>}
 {error&&<div className="error" role="alert">{error}</div>}
 {profile&&!profileLoading&&result&&<div className="coverage"><span><strong>{coverage}%</strong> personalized characters</span>{result.fallback.length>0&&<span>Fallback: {result.fallback.slice(0,25).join(' ')}{result.fallback.length>25?' …':''}</span>}</div>}
 {result?.warnings.map((w,i)=><div className="notice" key={i}>{w}</div>)}
 <div className="paper-stack" ref={preview} style={{'--page-width':Math.round(A4.width*zoom/100)+'px'} as React.CSSProperties}/></main></div>
 {assignmentOpen&&<AssignmentDialog source={text} onSave={applyAssignment} onClose={()=>setAssignmentOpen(false)}/>}
 {calibrate&&<Calibration profile={customProfile} onSave={updateProfile} onClose={()=>setCalibrate(false)}/>}</div>
}
createRoot(document.getElementById('root')!).render(<App/>)
