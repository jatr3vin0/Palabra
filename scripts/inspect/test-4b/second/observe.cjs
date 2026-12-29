// Black-box observations. These take no fixture mode or planted defect names.
const sharp=require('sharp')
async function reach(p,selector){
 const l=p.locator(selector).first()
 if(!await l.isVisible())return false
 return l.evaluate(b=>{
 const r=b.getBoundingClientRect(),x=r.left+r.width/2,y=r.top+r.height/2
 return r.width>=28&&r.height>=28&&getComputedStyle(b).opacity!=='0'&&b.contains(document.elementFromPoint(x,y))
 })
}
async function touch(p,selector){
 const r=await p.locator(selector).first().boundingBox()
 if(!r)return false
 await p.touchscreen.tap(r.x+r.width/2,r.y+r.height/2)
 return true
}
async function inside(p,sel){
 return p.locator(sel).evaluate(b=>{
  const r=b.getBoundingClientRect(),a=b.parentElement.getBoundingClientRect()
  return r.left>=a.left&&r.right<=a.right&&r.top>=a.top&&r.bottom<=a.bottom&&b.contains(document.elementFromPoint(r.left+r.width/2,r.top+r.height/2))
 })
}
async function pixels(p,sel){
 const image=await p.locator(sel).screenshot({timeout:4500})
 return sharp(image).resize(12,12).removeAlpha().raw().toBuffer()
}
function distance(a,b){
 if(a.length!==b.length)return Infinity
 let d=0;for(let i=0;i<a.length;i++)d+=Math.abs(a[i]-b[i])
 return d/a.length
}
async function observe(p){
 await p.addInitScript(()=>{
 window.events4=[]
 for(const ev of ['playing','ended','pointerdown','click'])document.addEventListener(ev,e=>events4.push([ev,e.target.id,Math.round(performance.now())]),true)
 })
}
async function settle(p,selector,deadline){
 try{await p.locator(selector).waitFor({state:'visible',timeout:deadline});return 'observed'}
 catch{return 'timeout'}
}
module.exports={reach,touch,inside,pixels,distance,observe,settle}
