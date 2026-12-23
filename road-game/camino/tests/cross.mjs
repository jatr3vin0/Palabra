import {hillCross} from '../paths/12.ts';
import {check} from './check.ts';
check(hillCross,(s)=>{
 if(s.n===5&&s.phase&&s.y<2.8&&s.x<26)return [21,3];
 if(s.n===5&&s.phase&&!s.shards)return [30,5.2];
 if(s.n===10&&s.phase&&s.shards<2)return [27,7];
 if(s.n===24&&s.phase&&s.shards<3)return [115,0]
})
