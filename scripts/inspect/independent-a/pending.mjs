// A combined reward note can exceed the remaining local quota while a
// single follow-up edit still fits. Keep visibility backups out of the
// comparison and inspect both stores before reopening the phone.
export async function pendingEvents(fresh, writer, check) {
  const trials = {
    balance:[13,8], receipt:[15,10], restoredRoom:[0,11], refused:[13,8],
    localOnly:[0,11], localEdit:[13,8], supersededNote:[70,8],
    queued:[55,1], burst:[0,11], delayed:[13,8], erased:[null,null],
  };
  for (const [step,want] of Object.entries(trials)) {
    const ctx=await fresh();
    try {
      const p=await writer(ctx);
      const result=await p.evaluate(async step=>{
        window.addEventListener("visibilitychange",e=>e.stopImmediatePropagation(),true);
        const receipt=days=>({v:1,days,words:{}});
        const reward=(coins,days)=>keep.atomic(()=>{
          keep.put(key,raw(coins));keep.put(day,receipt(days));
        });
        window.room=true;
        keep.put(key,raw(70));keep.put(day,receipt(1));await box.settled();
        const write=Storage.prototype.setItem;
        let denied=0, writes=0, free=false;
        Storage.prototype.setItem=function(k,v) {
          if(!free && k==="familia.both1"){denied++;throw new DOMException("full","QuotaExceededError");}
          return write.call(this,k,v);
        };
        const send=IDBObjectStore.prototype.put;
        let failures=0;
        IDBObjectStore.prototype.put=function(value,k) {
          if(k==="over|"+day && (step==="queued" || step.startsWith("local") || (step==="refused" && failures<2))){
            failures++;
            throw new DOMException("receipt refused","QuotaExceededError");
          }
          if(k==="over|"+key){
            writes++;
            if(step==="supersededNote" && failures<2){
              failures++;
              throw new DOMException("spend refused","QuotaExceededError");
            }
          }
          return send.call(this,value,k);
        };
        if(step==="queued"){
          window.room=false;
          keep.put(key,raw(55)); // a real pending single-key move, not a simulated transaction
        }
        if(step==="supersededNote"){
          // A journaled spend still awaits the overflowing balance. A
          // refund brings the purse back to its exact previous value.
          free=true;window.room=false;reward(15,8);await box.settled();free=false;
          reward(70,8);
        }else reward(15,8);
        if(step==="refused" || step.startsWith("local"))await box.settled();
        if(step==="localEdit"){free=true;keep.put(key,raw(13));}
        if(step==="delayed")await Promise.resolve();
        if(["balance","refused","delayed"].includes(step))keep.put(key,raw(13));
        if(step==="receipt")keep.put(day,receipt(10));
        if(step==="restoredRoom" || step==="localOnly"){free=true;reward(0,11);}
        if(step==="burst"){reward(12,9);reward(7,10);reward(0,11);}
        if(step==="erased")await keep.erase(true);
        await box.settled();
        const durable=async k=>JSON.parse(localStorage.getItem(k)??await box.tx("readonly",o=>o.get("over|"+k))??"null");
        return {denied,writes,failures,primary:[(await durable(key))?.coins??null,(await durable(day))?.days??null]};
      },step);
      await p.close();
      const next=await writer(ctx);
      const saved=await next.evaluate(()=>[balance()??null,JSON.parse(box.look(day))?.days??null]);
      const same=values=>JSON.stringify(values)===JSON.stringify(want);
      check(result.denied>0 && same(result.primary) && same(saved) &&
        (!["refused","queued","supersededNote"].includes(step) || result.failures===2) &&
        (!step.startsWith("local") || result.failures>=2) && (step!=="burst" || result.writes===1), "no journal / "+step,{...result,saved});
    }finally{ await ctx.close(); }
  }
}
