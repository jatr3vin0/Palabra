import { BackpackDeck } from "~/quest/backpack";
import { Pack, rng, assert } from "../independent-b/model.mjs";
import { ALL_WORDS } from "~/quest/words";
import { clash } from "~/quest/clash";

for (const [a,b] of [["hola","ola"],["casa","caza"]]) {
  const form = es => ALL_WORDS.find(w=>w.es.replace(/^(el|la) /,"")===es);
  assert(clash(form(a),form(b)),a);
}
let decisions=0, runs=0, lag=0, hits=0;
for (let seed=1;seed<=120;seed++) {
  Math.random=rng(911*seed);
  for(let n=1;n<=24;n++) for(const mode of ["first","all","last","partial"]) {
    const words=ALL_WORDS.slice(0,n);
    const retry=mode==="partial"?new Set(words.filter((_,i)=>i%3===0).map(w=>w.es)):undefined;
    const pack=new Pack(n,words,[],[],retry);
    const d=new BackpackDeck(pack), left=new Set(pack.review), order=[];
    for(let i=0;i<d.line.length;i++) {
      const {seats,line,choices}=d, before=[...seats], target=line[i];
      assert(i<4*n && choices>0 && choices<=6);
      assert.equal(new Set(seats).size,Math.min(n,6));
      assert(left.has(target) && seats.includes(target));
      const slot=seats.indexOf(target);
      if(mode==="first" && i>=6 && i<n-3){lag++; hits+=+(order[i-6]===slot);}
      order.push(slot);
      if((mode==="all" && i<2*n) || (mode==="last" && i===n-1) ||
        (mode==="partial" && i<n && Math.random()<.6)) line.push(target);
      else left.delete(target);
      d.advance(i);
      assert(before.every((w,j)=>j===slot||w===seats[j]));
      decisions++;
    }
    assert(!left.size);
    runs++;
  }
}
assert(hits/lag<.24);
console.log({runs,decisions,lag,hits});
