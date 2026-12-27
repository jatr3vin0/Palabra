import {platform as playSide} from '../side.ts';
import {run as playDepth} from '../route.ts';
const armor=process.env.TEST_ARMOR==='full'?{crossStoryComplete:true,help:{lives:7,hints:8,shield:5,revive:3,enemySlow:.7,coinBonus:2}}:{};
export const standaloneSide=(a,b,c)=>playSide(a,b,c,armor);
export const platform=(a,b,c)=>record(standaloneSide(a,b,c),b);
export const run=(a,b,c)=>record(playDepth(a,b,c,armor),b);
export {length,clamp} from '../route.ts';
import {writeFileSync,existsSync} from 'node:fs'
import {gzipSync} from 'node:zlib'
function record(g,seed){
 // The old standalone demo still restarts these rooms after a rock hit.
 // RECORD_PAIRED=1 targets the in-app rules and keeps those tapes separate.
 if(process.env.RECORD_PAIRED)g.s.engaged=g.s.paired=true
 const file=(process.env.RECORD_PAIRED?'replays/paired/':'replays/')+g.s.level+'.gz'
 if(!process.env.RECORD||seed!==1||existsSync(file))return g
 const frames=[]
 for(const k of ['step','down','jump']){
  const doIt=g[k]
  g[k]=(...args)=>{
   if(k==='step'){
    const last=frames.at(-1)
    if(last&&last[0]>0&&last[1]===args[1]&&last[2]===+!!args[2])last[0]++;
    else frames.push([1,args[1],+!!args[2]])
   }else frames.push([k==='jump'?0:-1])
   doIt(...args)
   if(g.s.done&&g.s.lives>0)writeFileSync(file,gzipSync(JSON.stringify(frames)))
  }
 }
 return g
}
