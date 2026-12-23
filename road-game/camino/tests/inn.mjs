import {inn} from '../paths/22.ts'
import {check} from './check.ts'
check(inn,(s,g)=>{
 if(s.n===5&&!s.shards)return [13,0]
 if(s.n===6&&s.shards<2)return [32,9]
 if(s.n===16&&s.shards<3)return [26,0]
 if(s.cart){if(s.rails.some(x=>x-s.x>0&&x-s.x<3)&&s.ground)g.jump();return [s.cart,s.fromY]}
 let [x,y,k,m,a]=g.goal()
 if(m==='toss')return [a,y,m]
 if(m==='throw')return [x-5,y,m]
})
