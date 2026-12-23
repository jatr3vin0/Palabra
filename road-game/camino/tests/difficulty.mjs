import {difficulty} from '../paths/14.ts'
import {check} from './check.ts'
check(difficulty,(s,g)=>{
 if(s.n===0&&!s.shards)return [18,0];
 if(s.n===12&&s.shards<2)return [22,16];
 if(s.n===19&&s.shards<3)return [16,24];
 if(s.pair)return [37,20]
 if(s.cart){if(s.rails.some(x=>x-s.x>0&&x-s.x<3)&&s.ground)g.jump();return [69,8]}
 if(g.goal()[3]==='toss')return [16,36,'toss'];
})
