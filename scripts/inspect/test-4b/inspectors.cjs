// No browser. Send deliberately misleading synthetic attempts to the actual results reader.
const {spawnSync}=require('node:child_process'),fs=require('node:fs'),assert=require('node:assert/strict')
const s=fs.mkdtempSync('/tmp/4binspect-')+'/rows.jsonl'
const reader='scripts/qa/touch-level-results.cjs'
const good={id:'bandejas',level:1,view:'p',browser:'chromium',done:true,win:true,goal:12,progress:12,correct:12,wrong:0,downs:12,frames:450,wall:15,seconds:15,hits:Array.from({length:12},(_,i)=>i+1),pass:true,p95:22,stalls:0}
const examples=[
 [{},'win'],[{win:false},'loss'],[{progress:11},'invalid'],[{correct:11},'invalid'],
 [{wrong:1},'wrong'],[{hits:[]},'invalid'],[{errors:['fixture']},'error'],[{done:false,reason:'timeout'},'timeout'],
 [{blocked:true},'blocked'],[{hits:Array(12).fill(1)},'clock'],[{pass:false},'invalid'],
 [{downs:1},'win'],[{browser:'webkit',stalls:50},'win']
]
const rows=[]
for(const [patch,want] of examples){
 const attempts=[{...good,win:false},{...good,...patch}]
 fs.writeFileSync(s,attempts.map(x=>JSON.stringify(x)).join('\n'))
 const r=spawnSync(process.execPath,[reader,s],{encoding:'utf8',maxBuffer:1e7})
 if(r.error)throw r.error
 const line=r.stdout.split('\n').find(x=>x.startsWith('bandejas,1,p,'))
 assert.ok(line,r.stderr)
 assert.equal(line.split(',')[4],want)
 assert.equal(r.status,1) // the rest of the roster is missing
 const history=line.split(',')[20];assert.equal(history,'loss '+want);rows.push([Object.keys(patch),want,history])
}
console.log(rows)
fs.writeFileSync('docs/test-evidence-4b/inspectors.json',JSON.stringify(rows))
