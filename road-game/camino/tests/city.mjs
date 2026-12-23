import {city} from '../paths/39.ts'
import {check} from './check.ts'
check(city,(s,g)=>{
 if(!s.shards&&s.n===2)return [69,6]
 if(s.shards<2&&s.n===7&&s.phase===1)return [75,9]
 if(s.shards<3&&s.n===21&&s.phase===2)return [78,9]
 let [x,y,k,m,a]=g.goal()
 if(m==='quake'&&s.shock>1.28&&s.ground)g.jump()
 if(m==='throw')return [x-5,y,m]
 if(m==='toss')return [a,y,m]
})
