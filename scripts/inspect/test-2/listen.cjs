// Optional digital listening for the speech cards. Reference pronunciations
// are existing narrator speech only. Never read the playing element's URL,
// application prompt, debug audio events or file identity. Keep no audio.
// Compare short energy and spectral profiles of actual playback via a tap
// on the browser's audio output. No rate, volume or timing adjustments.
module.exports=function listen(words){
 let ac,refs=[];
 const markers=new WeakSet();
 const features=(x,rate)=>{
  const rows=[],hop=Math.round(rate*.012);
  let peak=0;
  for(let i=0;i+hop<x.length;i+=hop){
   let power=0,z=0,high=0;
   for(let j=i+1;j<i+hop;j++){
    power+=x[j]*x[j];high+=(x[j]-x[j-1])**2;
    z+=Number(x[j]*x[j-1]<0);
   }
   peak=Math.max(peak,power);rows.push([power,z,high]);
  }
  if(!peak)return [];
  let start=rows.findIndex(r=>r[0]>peak*.0015),end=rows.length;
  while(end&&rows[end-1][0]<peak*.0015)end--;
  return rows.slice(start,end).map(([p,z,h])=>[Math.log(.0001+p/peak),Math.min(5,z/20),Math.log(.00025+h/peak)]);
 };
 function cost(a,b){
  if(a.length<6||b.length<6)return 1e4;
  let row=Array(b.length+1).fill(1e4);row[0]=0;
  for(const x of a){
   const next=[1e4];
   for(let j=0;j<b.length;j++){
    const y=b[j],f=x.reduce((s,k,i)=>s+Math.min(4,Math.abs(k-y[i])),0);
    next.push(f+Math.min(row[j],next[j]+.38,row[j+1]+.38));
   }
   row=next;
  }
  return row[b.length]/(a.length+b.length)+Math.abs(Math.log(a.length/b.length));
 }
 window.learningAudio=async()=>{
  ac=new AudioContext();
  const clips=(await (await fetch('/voice-clips/manifest.json')).json()).clips.narrator;
  for(let i=0;i<words.length;i+=5)await Promise.all(words.slice(i,i+5).map(async word=>{
   if(!clips[word])return;
   const buf=await ac.decodeAudioData(await (await fetch('/voice-clips/'+clips[word])).arrayBuffer());
   refs.push([word,features(buf.getChannelData(0),buf.sampleRate)]);
  }));
 };
 const play=HTMLMediaElement.prototype.play;
 HTMLMediaElement.prototype.play=function(...args){
  if(this instanceof HTMLAudioElement&&ac&&!markers.has(this)){
   markers.add(this);
   const el=this;
   let signal=[],listening=false;
   const node=ac.createScriptProcessor(1024,1,1);
   node.onaudioprocess=e=>{if(listening&&signal.length<ac.sampleRate*4)signal.push(...e.inputBuffer.getChannelData(0))};
   const src=ac.createMediaElementSource(el);
   src.connect(ac.destination);src.connect(node);node.connect(ac.destination);
   el.addEventListener('playing',()=>{signal=[];listening=true;window.heard=null});
   el.addEventListener('ended',()=>{
    listening=false;
    const p=features(signal,ac.sampleRate);signal=[];
    if(!p.length)return;
    const hits=refs.map(([word,f])=>({word,d:cost(p,f)})).sort((a,b)=>a.d-b.d);
    if(hits[0]?.d<1.3)window.heard={...hits[0],at:Date.now()};
   });
  }
  if(ac?.state==='suspended')ac.resume().catch(()=>{});
  return play.apply(this,args);
 };
}
