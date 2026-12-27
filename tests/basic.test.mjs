import test from 'node:test'
import assert from 'node:assert/strict'
import {parseDocument,mathText,flowNodes,chartData,diagramGraph} from '../src/document.ts'
import {validateProfile,countProfile,newProfile} from '../src/profile.ts'
test('mixed markup preserves code, math, table, diagram and page break',()=>{
 const blocks=parseDocument('# Title\nBody\n| A | B |\n| --- | --- |\n| 1 | 2 |\n```sql\n  SELECT x;\n```\n$$ x^2 $$\n```diagram\nRoot -> Left\nRoot -> Right\n```\n[pagebreak]')
 assert.deepEqual(blocks.map(x=>x.kind),['heading','paragraph','table','code','math','diagram','break'])
 assert.equal(blocks[3].text,'  SELECT x;')
 assert.deepEqual(blocks[2].rows,[['A','B'],['1','2']])
})
test('math symbols and unknown commands are preserved',()=>{
 assert.equal(mathText('x^2 + \\alpha_1'),'x² + α₁')
 assert.equal(mathText('\\unknown'),'\\unknown')
})
test('diagram topology supports branches and marks cycle',()=>{
 assert.deepEqual(flowNodes('A -> B -> C'),['A','B','C'])
 const g=diagramGraph('Root -> Left\nRoot -> Right\nLeft -> Leaf')
 assert.deepEqual(g.rows,[['Root'],['Left','Right'],['Leaf']])
 assert.equal(g.edges.length,3)
 assert.equal(diagramGraph('A -> B\nB -> A').cyclic,true)
})
test('chart numeric data and profile validation',()=>{
 assert.deepEqual(chartData('A: 3\nB: -1\ninvalid'),[{label:'A',value:3},{label:'B',value:-1}])
 assert.equal(countProfile(validateProfile(newProfile())).variants,0)
 assert.throws(()=>validateProfile({version:2}),/Unsupported/)
 assert.throws(()=>validateProfile({version:1,name:'test',glyphs:{body:{a:[{image:'https://evil.test'}]},heading:{}}}),/Invalid glyph/)
})

test('assignment header is parsed with editable private fields',async()=>{
 const {assignmentBlock,assignmentRows}=await import('../src/document.ts')
 const raw=assignmentBlock({'Submitted to:':'Teacher','Roll-Number:':'001','Subject:':'Database Systems','Context:':'Assignment # 1'})
 const block=parseDocument(raw)[0]
 assert.equal(block.kind,'assignment')
 assert.equal(assignmentRows(block.text).length,6)
 assert.deepEqual(assignmentRows(block.text)[0],{label:'Submitted to:',value:'Teacher'})
 assert.equal(assignmentRows(block.text)[2].value,'001')
 assert.equal(assignmentRows('Roll Number: A-12')[0].label,'Roll-Number:')
})
