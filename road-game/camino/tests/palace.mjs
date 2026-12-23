import {palace} from '../paths/18.ts'
import {check} from './check.ts'
check(palace,(s,g)=>{
 if(s.n===1&&s.phase===2&&s.shards<1)return [28,6]
 if(s.n===7&&s.shards<2)return [45,9]
 if(s.n===21&&s.shards<3)return [43,9]
 if(s.cart){if(s.rails.some(x=>x-s.x>0&&x-s.x<3)&&s.ground)g.jump();return [s.cart,s.fromY]}
 let [x,y,k,m,a]=g.goal()
 if(m==='toss')return [a,y,m]
 if(m==='paint'&&s.ground&&Math.abs(s.x-x)<1)g.jump()
})
