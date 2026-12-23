import {prison} from '../paths/30.ts'
import {check} from './check.ts'
check(prison,(s,g)=>{
 if(!s.shards&&s.n===1)return [15,0]
 if(s.shards<2&&s.n===7&&s.phase===2)return [86,6]
 if(s.shards<3&&s.n===23&&s.phase===2)return [121,9]
 let [x,y,k,m,a]=g.goal()
 if(m==='quake'&&s.shock>1.28&&s.ground)g.jump()
 if(m==='throw')return [x-5,y,m]
 if(m==='toss')return [a,y,m]
})
