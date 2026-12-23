import {roofs} from '../paths/25.ts'
import {check} from './check.ts'
check(roofs,(s,g)=>{
 if(!s.shards&&s.n===1)return [27,4]
 if(s.n===17&&s.shards<2)return [68,7]
 if(s.n===21&&s.shards<3)return [23,6]
 if(s.cart){if(s.rails.some(x=>x-s.x>0&&x-s.x<3)&&s.ground)g.jump();return [s.cart,s.fromY]}
})
