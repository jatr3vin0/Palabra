import {reset,session,st,epoch,day,clock,practice,tick,lessonFor,Pack,rng,assert} from "../independent-b/model.mjs";
import {GAMES} from "~/quest/games";
import {ALL_WORDS} from "~/quest/words";
import {readyPhrases,words} from "~/quest/lesson";
import {EXAMS,examForm} from "~/quest/examForm";
import {wx} from "~/quest/engage/mastery";
import {readFileSync} from "node:fs";
const clips=JSON.parse(readFileSync("public/voice-clips/manifest.json","utf8")).clips.narrator;
const bank=words("derecha, izquierda, salta, abre, casa, pan, rojo, manzana");
readyPhrases(s=>!!clips[s]);
// No-language policy. Copy only the demonstrated hand, never the sound-to-meaning pairing.
// Keep guessing randomly in the next independent slot. The game model stops after the recap.
function churn(fresh,policy){
  const asks=[];
  for(let i=1;i<=64;i++){
    reset(i*913);
    const pick=rng(331*i),pack=new Pack(8,bank,fresh?bank:[]);
    bank.forEach(st.introduceForm);
    let n=0;
    practice(pack,(phase,w,visible)=>{
      n++;
      const guess=policy==="corner"?visible[0]:visible[Math.floor(pick()*visible.length)];
      tick(2700);
      return {ok:guess===w};
    });
    asks.push(n);
  }
  asks.sort((a,b)=>a-b);
  return [Math.min(...asks),asks[32],asks[60],Math.max(...asks)];
}
// Return after one successful unrefreshed review. The copier can keep
// the presented pair for one session only. Stop at the first cold question.
function weekly(copier){
  reset(156);bank.forEach(st.introduceForm);
  let visits=0,supported=0,cold=0;
  for(let i=0;i<11;i++){
    clock(epoch+day+i*day*8);st.beginPractice(i%2?"aviones":"vuelo",false);
    const p=new Pack(8,bank,[]);
    for(const w of bank){
      if(st.rec(w.id).refresh){st.introduceForm(w);supported++}
      else if(copier&&i)return {visits,supported,cold,learned:st.learnedCount()};
      else cold++;
      p.practice(w,true,6);
    }
    const {s}=session("aviones",p);
    while(!s.over){
      s.round(3,{speak:false,mode:"w2p"});s.answer(true,20,20);s.tick(10);
    }
    visits++;
  }
  return {visits,supported,cold,learned:st.learnedCount(),strong:st.strongCount(),ret:bank.reduce((n,w)=>n+wx(w.id).ret,0)};
}
// Closed laptop, then rapid re-entry. Test the boundary relative to
// the latest correction, including an intervening unassisted success.
function afterError(ms){
  reset(37);
  bank.forEach(st.introduceForm);clock(epoch+day);
  const w=bank[0];
  const p=new Pack(8,bank,[]);
  p.practice(w,false,6);p.practice(w,true,6);tick(ms);
  const next=new Pack(8,bank,[]);
  next.practice(w,true,6);
  const c=st.rec(w.id);
  return [ms,c.right,c.wrong,+!!c.challenge,+!!c.delayed];
}
// Does menu variety or correct guessing on an assisted board buy transfer?
function hosts(){
  let leaks=0,withdrawals=0,rewarded=0,wrong=0;
  for (const [i,def] of GAMES.entries()){
    reset(5001+i);bank.forEach(st.introduceForm);clock(epoch+day);
    const p=new Pack(8,bank,[]);
    for (const w of bank)p.practice(w,true,6);
    const {s}=session(def.id,p);
    const r=s.round(3,{speak:false});
    assert(s.useHint());
    const c=()=>st.rec(r.target.id);
    const count=c().right;
    s.answer(true,0,0);
    if(c().right>count||c().applied)leaks++;
    if(s.progress)rewarded++;
    const r2=s.round(3,{speak:false});
    s.answer(false,10,10);
    wrong+=s.wrong;
    withdrawals+=st.rec(r2.target.id).wrong;
  }
  return {leaks,withdrawals,rewarded,wrong};
}
// A second profile watches a completed exam. Use an unordered visual
// set and the green feedback alone, guessing among ties or unknowns.
function sibling(band,mode){
  let mean=0;
  for(let seed=1;seed<=16;seed++){
    const seen=new Map();
    for(const copy of [true,false]){
      const attempt=copy?1:mode==="own"?2:mode==="third"?3:1;
      const form=examForm(band,attempt,seed*1223+(copy?0:947));
      for(const it of form){
        const raw=it.choices??it.options,labels=it.meanings??raw;
        const k=JSON.stringify([...labels].sort());
        const key=labels[raw.indexOf(it.es??it.answer)];
        if(copy){
          if(!seen.has(k))seen.set(k,new Set());
          seen.get(k).add(key);
        }else{
          const guess=seen.get(k);
          mean+=(guess?+guess.has(key)/guess.size:1/labels.length);
        }
      }
    }
  }
  return +(mean/16).toFixed(2);
}
function sentenceBanks(){
  const rows=[];
  for(const n of [0,12,25,50,75,100,200,500])for(const level of [1,5,10]){
    reset(10+n,30);
    for(const w of ALL_WORDS.slice(0,n))st.introduceForm(w);
    clock(epoch+day);
    const p=lessonFor("frases",{level}).pack, seq=[];
    const {s}=session("frases",p,level);
    while(!s.over){
      const r=s.round(3,{from:p.targets,speak:false});
      seq.push(r.target.es);s.answer(true,0,0);s.tick(10);
    }
    rows.push([n,level,p.sentences.length,new Set(seq).size,seq.length,seq[0]]);
  }
  return rows;
}
const result={random:churn(false,"random"),fresh:churn(true,"random"),weekly:weekly(false),copier:weekly(true),
  error:[0,59000,61000,601000].map(afterError),hosts:hosts(),trains:sentenceBanks(),
  exams:Object.fromEntries(Object.keys(EXAMS).map(b=>[b,["sibling","own","third"].map(m=>sibling(b,m))]))};
console.log(JSON.stringify(result));
if(process.env.CHECK){
  assert(!result.hosts.leaks && !result.hosts.withdrawals && result.hosts.rewarded===55);
  assert(!result.weekly.learned && !result.weekly.ret && !result.copier.learned);
  assert(result.random[3]<=16 && result.fresh[3]<=16);
  assert(!result.error[0][1] && !result.error[1][1]);
  assert(!result.trains.some(r=>r[3]<2));
  for(const [band,scores] of Object.entries(result.exams))assert(scores.every(n=>n<EXAMS[band].pass));
}
