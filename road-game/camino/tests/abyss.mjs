import {abyss} from '../paths/32.ts'
import {check} from './check.ts'
check(abyss,(s,g)=>{
 if(!s.shards&&s.phase)return [13,0]
 if(s.shards<2&&s.n===8)return [48,16]
 if(s.shards<3&&s.n===23&&s.phase===1)return [48,24]
 if(s.cart){if(s.rails.some(x=>x-s.x>0&&x-s.x<3)&&s.ground)g.jump();return [s.cart,s.fromY]}
 if(g.goal()[3]==='toss')return [34,12,'toss']
})
