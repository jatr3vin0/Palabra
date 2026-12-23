import fs from 'node:fs'
import z from 'node:zlib'
const n=Number(process.argv[2])
globalThis.traces=[]
await import('../journeys/'+String(n).padStart(2,'0')+'.mjs')
const stage=traces[0],p='journeys/a1-logs/'+n+'.json.gz'
const r=JSON.parse(z.gunzipSync(fs.readFileSync(p)))
const a=JSON.parse(fs.readFileSync('journeys/controls.json'))
r.stage=stage;a[n-1]=stage
fs.writeFileSync(p,z.gzipSync(JSON.stringify(r)))
fs.writeFileSync('journeys/controls.json',JSON.stringify(a))
