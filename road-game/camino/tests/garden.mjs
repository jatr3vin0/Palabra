import {garden} from '../paths/28.ts'
import {check} from './check.ts'
check(garden,(s,g)=>{
 if(s.n===1&&!s.shards)return [21,0]
 if(s.loop){if(s.x>g.goal()[4]-2)g.jump();return [s.x,s.y]}
 if(g.goal()[3]==='toss')return [139,3,'toss']
})
