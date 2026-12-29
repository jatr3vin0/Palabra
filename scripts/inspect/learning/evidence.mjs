import { clock, day, epoch, Pack, reset, st, assert, session } from "../independent-b/model.mjs";
import { wx } from "~/quest/engage/mastery";
import { learned } from "~/quest/srs";
import { words } from "~/quest/lesson";

const bank=words("derecha, izquierda, salta, abre, casa, pan, rojo, manzana"), w=bank[0];
function start(){
  reset(53);
  bank.forEach(st.introduceForm);
}
function visit(i, mode) {
  clock(epoch+i*day);
  st.beginPractice(i%2?"aviones":"vuelo",false);
  const p=new Pack(8,bank,[]);
  for (const v of bank) {
    if (st.rec(v.id).refresh) st.introduceForm(v);
    if (mode==="eye") p.help(v);
    else p.practice(v,mode!=="miss",mode==="last"?1:6,mode==="action"?"action":"picture");
    if (mode==="miss") p.practice(v,true,6);
  }
  const {s}=session(i%2?"aviones":"vuelo",p);
  if(mode==="bag")return;
  while (!s.over){
    s.round(3,{mode:"w2p",speak:false});
    if(mode==="hint") s.assisted=true;
    s.answer(true,0,0);
    s.tick(10);
  }
}
for(const mode of ["eye","hint","bag","last","miss","game","copy"]){
  start();
  for(let i=1;i<=8;i++)visit(mode==="copy"?(i-1)*8+1:i,mode);
  const c=st.rec(w.id);
  assert.equal(st.learnedCount(),mode==="game"?8:0,mode);
  if(mode==="copy")assert(c.right===1 && !c.delayed && wx(w.id).ret===0);
  if(mode==="eye" || mode==="last")assert(!c.right && !c.challenge);
  if(mode==="miss")assert(c.wrong===8 && !c.right);
  if(mode==="hint" || mode==="bag")assert(c.right===8 && !c.applied);
  console.log("PASS",mode,c.right,c.wrong,st.learnedCount(),wx(w.id).pk);
}
start();
visit(1,"game");
visit(2,"action");
assert(st.rec(w.id).changedCue && st.rec(w.id).delayed);
assert(learned({box:5,right:10,wrong:0}));
console.log("PASS changed cue and historical card");
