import {trellis} from '../paths/36.ts'
import {check} from './check.ts'
check(trellis,(s,g)=>{
 if(!s.shards&&s.phase===1)return [13,0]
 if(s.shards<2&&s.n===9&&s.phase===2)return [62,27]
 if(s.shards<3&&s.n===17&&s.phase===1)return [63,16]
 if(g.goal()[3]==='toss')return [35,15,'toss']
})
