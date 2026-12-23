import {cavern} from '../paths/21.ts'
import {check} from './check.ts'
check(cavern,(s,g)=>{
 if(s.n===1&&!s.shards)return [21,0]
 if(s.n===12&&s.shards<2)return [62,12]
 if(s.n===15&&s.phase===3&&s.shards<3)return [19,0]
 let [x,y,k,m,a]=g.goal()
 if(m==='toss')return [a,y,m]
 if(m==='throw')return [x-5,y,m]
})
