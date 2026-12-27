// The road-only inspectors start their clocks after the recap. Match its
// visible prompts, leaving all road controls, audio and scoring untouched.
// road-recap.cjs checks the opening separately, including real MP3 playback.
module.exports=async p=>p.addInitScript(()=>document.addEventListener('DOMContentLoaded',()=>{
 const play=HTMLMediaElement.prototype.play
 HTMLMediaElement.prototype.play=function(){
  if(!document.querySelector('[data-meet=recap]')||!this.src.includes('/voice-clips/'))return play.call(this)
  setTimeout(()=>{this.dispatchEvent(new Event('playing'));this.dispatchEvent(new Event('ended'))},20)
  return Promise.resolve()
 }
 const enter=()=>{
  const root=document.querySelector('[data-meet=recap]')
  if(!root?.dataset.now)return
  const es=root.querySelector('[data-replay] span span')?.textContent
  const card=[...root.querySelectorAll('[data-match]')].find(c=>c.dataset.match===es)
  if(card&&!card.disabled)card.click()
 }
 new MutationObserver(enter).observe(document,{subtree:true,childList:true,attributes:true,attributeFilter:['data-now']})
}))
