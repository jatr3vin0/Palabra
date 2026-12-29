// Read the displayed caption, then match the pixels against the published
// picture dictionary. No game session, save or hidden answer is an input.
const sharp=require('sharp'),fs=require('fs')
const sheets=require('../../../../src/quest/data/picture-checks.json')
const db=new Map()
for(const [s,data] of Object.entries(sheets))if(/^\d{4}$/.test(s)){
 for(const [i,text] of data.labels.entries())if(text&&!db.has(text))db.set(text,{s,i})
}
const refs=new Map()
async function match(buf,word,areas=[[90,373,21],[270,373,21],[180,503,108]]){
 const entry=db.get(word)
 if(!entry)return []
 if(!refs.has(word)){
 const {s,i}=entry,parts=[]
 for(const size of [48,52,56,58,62,64,68,70,76]){
 const ref=await sharp((process.env.BUILD||'dist-quest')+'/pictos/s'+s+'.webp').extract({left:i%3*192,top:Math.floor(i/3)*192,width:192,height:192}).resize(size,size).ensureAlpha().raw().toBuffer()
 const tile=[]
 for(let x=2;x<size-2;x+=3)for(let y=2;y<size-2;y+=3){
 const t=(x+size*y)*4
 if(ref[t+3]>=230)tile.push([(x-size/2+360*(y-size/2))*3,ref[t],ref[t+1],ref[t+2]])
 }
 if(tile.length>8)parts.push(tile)
 }
 refs.set(word,parts)
 }
 const pix=await sharp(buf).removeAlpha().raw().toBuffer()
 return areas.map(([cx,cy,r],index)=>{
 let best=[1000]
 for(const tile of refs.get(word))for(let x=cx-r;x<=cx+r;x+=2)for(let y=cy-6;y<=cy+6;y+=2){
 let loss=0
 const k=3*(y*360+x)
 for(const [d,r,g,b] of tile)loss+=Math.abs(r-pix[k+d])+Math.abs(g-pix[k+d+1])+Math.abs(b-pix[k+d+2])
 loss/=3*tile.length
 if(loss<best[0])best=[loss,x,y,index]
 }
 best[0]=Math.round(best[0]*10)/10;return best
 }).sort((a,b)=>a[0]-b[0])
}
async function read(p){
 for(let k=0;k<22;k++){
 await p.waitForTimeout(325)
 const word=(await p.locator('[data-ask]').allInnerTexts())[0]?.trim()
 if(!word||!db.has(word))continue
 const choices=await match(await p.screenshot(),word)
 if(choices[0][0]<38&&choices[1][0]-choices[0][0]>5)return [word,...choices[0],choices[1][0]]
 }
 throw Error('No reliable picture for visible prompt')
}
module.exports={read,match}
if(require.main===module)(async()=>{
 for(const [name,words] of [['askBefore',['derecha','izquierda','sol']],['firstHint',['comida','lleva','izquierda']]]){
 const frame=fs.readFileSync('docs/test-evidence-4b/second/'+name+'.webp')
 for(const w of words)console.log(w,await match(frame,w))
 }
})()
