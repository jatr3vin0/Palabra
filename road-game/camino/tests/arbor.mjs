import {arbor} from '../paths/15.ts'
import {check} from './check.ts'
check(arbor,(s,g)=>{
 if(!s.shards)return [16,2]
 if(s.n===11&&s.shards<2)return [23,7]
 if(s.n===17&&s.shards<3)return [98,3]
 if(g.goal()[3]==='toss')return [39,28,'toss']
 if(g.goal()[3]==='throw')return [24,15,'throw']
})
