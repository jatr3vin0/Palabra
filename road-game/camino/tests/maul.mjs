import {maul} from '../paths/16.ts'
import {check} from './check.ts'
check(maul,(s,g)=>{
 if(!s.shards&&s.n===0&&s.phase===2)return [19,0]
 if(s.n===6&&s.shards<2)return [42,7]
 if(s.n===22&&s.shards<3)return [38,7]
 const [x,y,k,m,a]=g.goal()
 if(s.cart){if(s.rails.some(x=>x-s.x>0&&x-s.x<3)&&s.ground)g.jump();return [s.cart,s.fromY]}
 if(m==='toss')return [a,y,m]
 if(m==='waveJump'&&s.shock>s.x&&s.shock-s.x<2.5&&s.ground)g.jump()
 if(m==='bossLatch')return [x,y,'bounce']
})
