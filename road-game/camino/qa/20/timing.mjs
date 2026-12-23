import {run} from '../../route.ts'
import {valley} from '../../paths/19.ts'
import {gunzipSync} from 'node:zlib'
import fs from 'node:fs'
for(const engaged of [false,true]){
const g=run(valley,1,()=>{}),s=g.s;s.engaged=engaged
const ticks=[];let t=0
for(let [n,x,h] of JSON.parse(gunzipSync(fs.readFileSync('journeys/a1-logs/20.json.gz'))).path){
if(!n)g.jump();else if(n<0)g.down();else while(n-->0){let old=s.phase;g.step(1/120,x,!!h);if(s.phase>old)ticks.push(t);t++}}
if(!s.done||ticks.length!==g.courseWords.flatMap(w=>w[3].filter(m=>m.move!=='miss')).length||s.awarded!==24)throw Error(JSON.stringify([engaged,s.z,s.awarded,ticks.length]))
}
