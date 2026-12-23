import {trial} from '../paths/24.ts'
import {check} from './check.ts'
check(trial,(s,g)=>{
 if(s.n===1&&!s.shards)return [22,6]
 if(s.n===6&&s.shards<2)return [44,7]
 if(s.n===19&&s.phase===2&&s.shards<3)return [176,9]
 if(s.cart){if(s.rails.some(x=>x-s.x>0&&x-s.x<3)&&s.ground)g.jump();return [s.cart,s.fromY]}
 if(g.goal()[3]==='gavel'&&s.ground&&s.shock>1.3)g.jump()
})
