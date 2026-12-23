import {sleepers} from '../paths/13.ts';
import {check} from './check.ts';
check(sleepers,(s)=>{
 if(s.n===12&&s.shards<2)return [42,6.4];
 if(s.n===16&&s.phase&&s.shards<3)return [46,6];
})
