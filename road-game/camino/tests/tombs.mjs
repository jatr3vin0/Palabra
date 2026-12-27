import {tombs} from '../paths/33.ts'
import {check} from './check.ts'
check(tombs,(s)=>{
 if(!s.shards&&s.phase)return [16,0]
 if(s.shards<2&&s.n===7&&s.phase)return [61,9]
 if(s.shards<3&&s.n===13&&s.phase===2)return [60,9]
})
