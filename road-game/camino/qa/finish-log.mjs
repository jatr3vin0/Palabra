import {readFileSync,writeFileSync} from 'node:fs'
import {gzipSync,gunzipSync} from 'node:zlib'
import {entries} from '../courses.ts'
import {run} from '../route.ts'
import assert from 'node:assert/strict'
const n=+process.argv[2],game=entries[n-1],p='journeys/a1-logs/'+n+'.json.gz',r=JSON.parse(gunzipSync(readFileSync(p)))
const g=run(game,1,()=>{}),s=g.s;s.engaged=true
for(let [i,x,h] of r.path){if(!i)g.jump();else if(i<0)g.down();else while(i--)g.step(1/120,x,!!h)}
assert(!s.done&&s.awarded===game.words.length&&game.words.length*28-s.z<.1)
let extra=0
while(!s.done&&extra<8){g.step(1/120,0);extra++}
assert(s.done);r.path.push([extra,0,0]);writeFileSync(p,gzipSync(JSON.stringify(r)));console.log(extra)
