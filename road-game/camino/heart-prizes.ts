// These prizes belong to the run, so a checkpoint cannot award one twice.
type PrizeWallet={lives:number,done?:boolean,heartPrizes?:Set<string>}
type Announce=(kind:string,data?:any)=>void

export function awardHeartPrize(wallet:PrizeWallet,level:string,point:number,action:string,announce:Announce){
 if(wallet.done||!Number.isFinite(wallet.lives))return
 const key=level+'/'+point
 const claimed=wallet.heartPrizes??=new Set()
 if(claimed.has(key))return
 claimed.add(key)
 const before=wallet.lives
 wallet.lives++
 if(wallet.lives===before)return
 announce('heartPrize',{level,point,action})
}

// Keep the two discoveries apart. A room's early interaction can earn the
// first and a later interaction earns the second, even if the first was missed.
export function pathPrizePoints(wordCount:number){
 return [Math.floor((wordCount-1)/4),Math.ceil((wordCount-1)*.68)]
}
export function pathHeartPrize(wallet:PrizeWallet,section:number,index:number,count:number,action:string,announce:Announce){
 const point=pathPrizePoints(count).indexOf(index)
 if(point>=0)awardHeartPrize(wallet,'path/'+section,point,action,announce)
}
