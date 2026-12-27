export type Block={kind:'paragraph'|'heading'|'code'|'math'|'table'|'flow'|'diagram'|'chart'|'assignment'|'break';text:string;level?:number;rows?:string[][]}
const splitRow=(line:string)=>line.trim().replace(/^\|/,'').replace(/\|$/,'').split('|').map(s=>s.trim())
const isDivider=(line:string)=>/^\s*\|?\s*:?-{3,}:?\s*(\|\s*:?-{3,}:?\s*)+\|?\s*$/.test(line)
export function parseDocument(text:string):Block[]{
  const lines=text.replace(/\r\n?/g,'\n').split('\n');const out:Block[]=[]
  for(let i=0;i<lines.length;i++){
    const line=lines[i]
    if(/^\s*\[pagebreak\]\s*$/i.test(line)){out.push({kind:'break',text:''});continue}
    const fence=line.match(/^\s*```([\w-]*)\s*$/)
    if(fence){const buf:string[]=[];while(i+1<lines.length&&!/^\s*```\s*$/.test(lines[i+1]))buf.push(lines[++i]);if(i+1<lines.length)i++;const tag=fence[1].toLowerCase();out.push({kind:tag==='flow'?'flow':tag==='diagram'||tag==='tree'?'diagram':tag==='chart'?'chart':tag==='assignment'?'assignment':'code',text:buf.join('\n')});continue}
    if(line.trim()==='$$'){const buf:string[]=[];while(i+1<lines.length&&lines[i+1].trim()!=='$$')buf.push(lines[++i]);if(i+1<lines.length)i++;out.push({kind:'math',text:buf.join('\n')});continue}
    const oneline=line.trim().match(/^\$\$(.*?)\$\$$/)
    if(oneline){out.push({kind:'math',text:oneline[1]});continue}
    if(line.includes('|')&&i+1<lines.length&&isDivider(lines[i+1])){const rows=[splitRow(line)];i++;while(i+1<lines.length&&lines[i+1].includes('|')&&lines[i+1].trim())rows.push(splitRow(lines[++i]));out.push({kind:'table',text:'',rows});continue}
    const head=line.match(/^(#{1,3})\s+(.+)$/);if(head){out.push({kind:'heading',text:head[2],level:head[1].length});continue}
    out.push({kind:'paragraph',text:line.replace(/^\s*[-*]\s+/,(m)=>m.replace(/[-*]/,'•'))})
  }
  return out
}
export function mathText(t:string):string{
  const commands:Record<string,string>={alpha:'α',beta:'β',gamma:'γ',delta:'δ',theta:'θ',lambda:'λ',mu:'μ',pi:'π',sigma:'σ',phi:'φ',omega:'ω',times:'×',div:'÷',leq:'≤',geq:'≥',neq:'≠',infty:'∞',sum:'∑',prod:'∏',int:'∫',sqrt:'√',rightarrow:'→',pm:'±'}
  const sup:Record<string,string>={'0':'⁰','1':'¹','2':'²','3':'³','4':'⁴','5':'⁵','6':'⁶','7':'⁷','8':'⁸','9':'⁹','n':'ⁿ','i':'ⁱ','+':'⁺','-':'⁻'}
  const sub:Record<string,string>={'0':'₀','1':'₁','2':'₂','3':'₃','4':'₄','5':'₅','6':'₆','7':'₇','8':'₈','9':'₉','i':'ᵢ','n':'ₙ','+':'₊','-':'₋'}
  return t.replace(/\\([A-Za-z]+)/g,(all,k)=>commands[k]??all).replace(/([_^])(?:\{([^}]+)\}|([\w+-]))/g,(m,op,a,b)=>{const s=String(a??b),map=op==='^'?sup:sub;return Array.from(s).every(x=>map[x])?Array.from(s).map(x=>map[x]).join(''):m})
}
export function flowNodes(text:string){return text.split(/\s*(?:->|→|\n)\s*/).filter(Boolean).map(t=>t.trim())}
export function chartData(text:string){return text.split('\n').map(s=>{const m=s.match(/^(.+?):\s*(-?\d+(?:\.\d+)?)\s*$/);return m?{label:m[1].trim(),value:Number(m[2])}:null}).filter((x):x is {label:string;value:number}=>!!x&&Number.isFinite(x.value))}

export function diagramGraph(text:string){
 const nodes:string[]=[]; const edges:{from:string;to:string}[]=[]
 const add=(s:string)=>{if(!nodes.includes(s))nodes.push(s)}
 for(const line of text.split('\n')){const chain=flowNodes(line);chain.forEach(add);for(let i=1;i<chain.length;i++)edges.push({from:chain[i-1],to:chain[i]})}
 const levels=new Map(nodes.map(n=>[n,0]));let cyclic=false
 for(let i=0;i<nodes.length;i++){let changed=false;for(const e of edges){const lv=(levels.get(e.from)||0)+1;if((levels.get(e.to)||0)<lv){levels.set(e.to,lv);changed=true}}if(!changed)break;if(i===nodes.length-1)cyclic=true}
 const depth=cyclic?Math.max(1,Math.ceil(nodes.length/3)):Math.max(1,...Array.from(levels.values()))+1
 const rows=Array.from({length:depth},()=>[] as string[])
 nodes.forEach((n,i)=>rows[cyclic?i%depth:levels.get(n)||0].push(n))
 return {nodes,edges,rows:rows.filter(r=>r.length),cyclic}
}

export const assignmentFields=['Submitted to:','Submitted by:','Roll-Number:','Section:','Subject:','Context:'] as const
export type AssignmentField=typeof assignmentFields[number]
export function assignmentRows(text:string):{label:string;value:string}[]{
 const aliases:Record<string,string>={'submitted to':'Submitted to:','submitted by':'Submitted by:','by':'Submitted by:','roll number':'Roll-Number:','roll-number':'Roll-Number:','section':'Section:','subject':'Subject:','context':'Context:'}
 return text.split('\n').filter(s=>s.trim()).map(s=>{const i=s.indexOf(':');if(i<0)return{label:s.trim()+':',value:''};const k=s.slice(0,i).trim();return {label:aliases[k.toLowerCase()]||k+':',value:s.slice(i+1).trim()}})
}
export function assignmentBlock(values:Record<string,string>):string{
 const rows=assignmentFields.map(f=>f+' '+(values[f]||'').replace(/\r?\n/g,' ').trim())
 return '```assignment\n'+rows.join('\n')+'\n```'
}
