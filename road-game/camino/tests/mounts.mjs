import {mounts} from '../paths/31.ts'
import {check} from './check.ts'
check(mounts,(s,g)=>{
 if(!s.shards&&s.n===1)return [19,6]
 if(s.shards<2&&s.n===6&&s.phase)return [56,6]
 if(s.shards<3&&s.n===17)return [22,20]
 if(s.pair)return [37,20]
 if(g.goal()[3]==='toss')return [23,21,'toss']
})
