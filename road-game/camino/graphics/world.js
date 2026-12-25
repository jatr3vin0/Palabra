import * as T from 'three'
import {RoundedBoxGeometry} from 'three/examples/jsm/geometries/RoundedBoxGeometry.js'

// All meshes of a given shape share vertex buffers and one instanced draw call.
function build(){
 const canvas=document.createElement('canvas')
 const gl=canvas.getContext('webgl2',{alpha:true,antialias:true,powerPreference:'low-power'})
 if(!gl)return null
 const renderer=new T.WebGLRenderer({canvas,context:gl,alpha:true,antialias:true})
 renderer.setClearColor(0,0)
 const scene=new T.Scene(),cam=new T.PerspectiveCamera(50,1,.12,145)
 scene.fog=new T.FogExp2(0xffda9a,.029)
 const sun=new T.DirectionalLight(0xffdfa1,2.2),rim=new T.DirectionalLight(0xffefa7,1.6)
 renderer.shadowMap.enabled=true;renderer.shadowMap.type=T.PCFShadowMap
 sun.castShadow=true;sun.shadow.mapSize.set(1024,1024)
 Object.assign(sun.shadow.camera,{left:-13,right:13,bottom:-15,top:15,near:.5,far:55})
 sun.shadow.camera.updateProjectionMatrix();sun.shadow.normalBias=.035;sun.shadow.bias=-.00032
 sun.position.set(13,18,-14);sun.target.position.set(0,0,-7);scene.add(sun.target)
 rim.position.set(-2,4,-7)
 scene.add(sun,rim,new T.HemisphereLight(0xf1f7ff,0x9974a2,1.64))
 let root=null;const temp=new T.Matrix4()
 let batches={}
 const node=new T.Object3D(),color=new T.Color(),point=new T.Vector3()
 function register(k,geometry,n=600,options={}){
  const material=new T.MeshStandardMaterial({roughness:.79,...options})
  const mesh=new T.InstancedMesh(geometry,material,n)
  mesh.receiveShadow=k!=='shade';mesh.castShadow=k!=='shade'
  mesh.frustumCulled=false;mesh.count=0
  mesh.instanceMatrix.setUsage(T.DynamicDrawUsage)
  batches[k]=mesh;scene.add(mesh)
 }
 register('b',new T.BoxGeometry(),3400)
 register('r',new RoundedBoxGeometry(1,1,1,1,.13),480)
 register('s',new T.SphereGeometry(.5,14,10),300)
 register('f',new T.DodecahedronGeometry(.5,0),850,{flatShading:true})
 register('p',new T.ConeGeometry(.5,1,7),500,{flatShading:true})
 register('c',new T.CylinderGeometry(.5,.5,1,14),400)
 register('h',new T.CylinderGeometry(.32,.5,1,12))
 register('gold',new T.CylinderGeometry(.5,.5,1,24),160,{metalness:.29,roughness:.29,emissive:0x582400})
 register('shade',new T.CircleGeometry(.5,18),280,{transparent:true,opacity:.31,depthWrite:false})
 // The shadow pass can upload instance buffers under the next renderer frame ID.
 // Keep independent GPU buffers for the subsequent orthographic draw.
 const landscape=batches,overlay={}
 for(const [k,src] of Object.entries(landscape)){
  const m=new T.InstancedMesh(src.geometry,src.material,src.instanceMatrix.count)
  m.count=0;m.frustumCulled=false;m.visible=false
  m.instanceMatrix.setUsage(T.DynamicDrawUsage)
  overlay[k]=m;scene.add(m)
 }
 function select(pool){
  if(pool===batches)return
  for(const m of Object.values(batches))m.visible=false
  batches=pool
  for(const m of Object.values(pool))m.visible=true
 }
 const cache=new Map()
 function mesh(type,col,x,y,z,a,b,d,rx=0,ry=0,rz=0){
  let group=batches[type]
  // A busy scene must not consume the slots for the last pickups or the hero.
  for(let n=1;group.count>=group.instanceMatrix.count;n++){
   const key=type+'_'+n
   if(!batches[key]){
    const extra=new T.InstancedMesh(group.geometry,group.material,group.instanceMatrix.count)
    extra.frustumCulled=false;extra.castShadow=group.castShadow;extra.receiveShadow=group.receiveShadow
    extra.instanceMatrix.setUsage(T.DynamicDrawUsage);extra.count=0
    scene.add(extra);batches[key]=extra
   }
   group=batches[key]
  }
  const i=group.count
  node.position.set(x,y,z);node.rotation.set(rx,ry,rz,'YXZ');node.scale.set(a,b,d);node.updateMatrix()
  group.setMatrixAt(i,root?temp.multiplyMatrices(root,node.matrix):node.matrix)
  if(!cache.has(col))cache.set(col,color.set(col).clone())
  group.setColorAt(i,cache.get(col));group.count++
 }
 const box=(...args)=>mesh('b',...args),soft=(...args)=>mesh('r',...args),ball=(...args)=>mesh('s',...args),rock=(...args)=>mesh('f',...args)
 const shadow=(x,z,a,b)=>mesh('shade',0x241636,x-.1,.026,z+.06,a,b,1,-Math.PI/2)
 const noise=n=>Math.abs(Math.sin(n*61.77+7.44)*451.213)%1
 function pine(x,z,h){
  mesh('c',0x544136,x,h*.2,z,h*.07,h*.44,h*.07)
  for(let i=0;i<4;i++){
   const a=h*(.49-.078*i)
   mesh('p',[0x103932,0x145444,0x24805d,0x5aa765][i],x,h*(.4+i*.155),z,a,h*.41,a,0,x+i*.27)
  }
 }
 function house(x,z,h,tile,castle=false){
  const a=h*.87
  box(castle?0x877889:0xeeb879,x,h*.5,z,a,h,a)
  for(let i of [-1,1]){
   box(0x684137,x+i*a*.45,h*.47,z+a*.51,a*.062,h*.94,a*.05)
   box(0x633844,x+i*a*.29,h*.61,z+a*.51,a*.18,h*.29,a*.048)
   box(0xffcb61,x+i*a*.29,h*.62,z+a*.54,a*.11,h*.18,a*.035)
   if(castle){
    mesh('c',0xaba2a3,x+i*a*.51,h*.66,z+a*.35,a*.38,h*1.32,a*.38)
    mesh('p',tile,x+i*a*.51,h*1.53,z+a*.35,a*.53,h*.64,a*.53)
   }
  }
  box(0x653732,x,h,z,a*1.16,h*.1,a*1.16)
  mesh('p',tile,x,h*1.31,z,a*1.65,h*.68,a*1.65,0,.33)
  box(0x824b39,x+a*.26,h*1.4,z-a*.23,h*.13,h*.45,h*.14)
  box(0xffdda7,x+a*.26,h*1.63,z-a*.23,h*.17,h*.07,h*.18)
  soft(0x392841,x,h*.24,z+a*.52,a*.26,h*.54,a*.07)
 }
 function crate(x,y,z){
  soft(0x793c20,x,y+.49,z,1,1,1)
  for(let i of [-1,1]){
   for(let a of [-1,1])ball(0xffdf8a,x+i*.39,y+.5+a*.39,z+.55,.07,.07,.05)
   box(0xeb9745,x+i*.42,y+.5,z+.49,.15,.98,.08)
   box(0xfaaa51,x,y+.5+i*.42,z+.49,.98,.15,.09)
   box(0xffbe61,x,y+.5,z+.51,1.04,.107,.06,0,0,i*.78)
   box(0xe18335,x+i*.42,y+.99,z,.15,.07,.96)
  }
 }
 function coin(x,y,z,t){
  const r=t*2+z*.27
  mesh('gold',0xffad19,x,y+.24,z,.48,.1,.48,1.571,r)
  for(let a of [-1,1]){
   mesh('gold',0xffe66c,x+a*.055*Math.sin(r),y+.24,z+a*.055*Math.cos(r),.36,.025,.36,1.571,r)
   box(0xe98400,x+a*.072*Math.sin(r),y+.24,z+a*.072*Math.cos(r),.08,.23,.02,0,r)
  }
 }
 function pilgrim(x,y,z,t,wet,s){
  const n=globalThis.__people;if(n)n.flat=(n.flat||0)+1
  const jump=s.y>.1,step=(wet&&!s.walk)||jump||s.rafting||s.walk&&!s.back&&!s.vx?0:Math.sin(t*14),crouch=s.slide>0?.58:1
  const cloth=wet?0xfff4d3:0x986045,skin=0xdc824d,spin=s.spin>0?s.spin*12:0
  const part=(type,col,a,b,d,sx,sy,sz,rx=0,rz=0)=>mesh(type,col,x+a*Math.cos(spin)+d*Math.sin(spin),y+crouch*b,z+d*Math.cos(spin)-a*Math.sin(spin),sx,sy*crouch,sz,rx,spin,rz)
  for(const i of [-1,1]){
   const swing=step*i
   part('c',0x593743,.135*i,.32,.12*swing,.177,.47,.177,.75*swing)
   part('r',skin,.143*i,.12+Math.max(0,swing*.16),swing*.28-.06,.2,.18,.32,.57*swing)
   part('h',cloth,.32*i,.835,-swing*.085,.23,.31,.235,-.63*swing,i*.38)
   part('s',skin,(jump?.57:.4)*i,jump?1:.68,-.23*swing,.19,.27,.207)
  }
  part('h',cloth,0,.69,0,.7,.71,.55)
  part('c',0x64362b,0,.66,0,.61,.082,.51)
  part('s',skin,0,1.24,-.06,.64,.58,.62)
  part('s',0x45232a,0,1.34,.048,.74,.61,.68)
  for(let j=0;j<11;j++){
   const ang=j*2.4
   part('f',j%2?0x6e3724:0x4f2724,Math.cos(ang)*.24,1.47+Math.sin(ang)*.089,.12+Math.sin(ang)*.18,.38,.36,.33,0,ang)
  }
  for(let j=-2;j<=2;j++)part('p',0x552923,.123*j,1.65-.028*j*j,.07,.24,.32,.26,.33,j*-.32+.44)
  for(const i of [-1,1]){
   part('s',0xffedcf,i*.139,1.24,-.327,.118,.145,.049)
   part('s',0x351f28,i*.14,1.243,-.352,.079,.11,.032)
   part('s',0xffffff,i*.14-.014,1.267,-.37,.026,.031,.015)
   part('r',0x492322,i*.142,1.341,-.31,.13,.031,.04,0,.12*i)
   part('s',skin,i*.307,1.214,-.04,.116,.172,.115)
   part('f',0x532422,i*.156,1.49,-.209,.33,.245,.26,0,i*.42)
  }
  part('s',0xfa995d,0,1.171,-.36,.083,.081,.084)
  part('s',0x7a352b,0,1.096,-.324,.106,.027,.03)
  if(s.hero?.gender==='girl')for(let j=0;j<7;j++)part('s',0x482129,.065*Math.sin(j+t*4),1.29-j*.083,.33+j*.015,.161,.167,.14)
  if(s.tier){
   const metal=[0,0x935133,0xcc7946,0x666879,0xadbacc,0x424c6c,0xc4d2e5,0xf3ad2a,0xffdc74][s.tier]
   part('s',metal,0,1.515,.03,.92,.717,.92)
   part('c',s.tier>=6?0xffba33:0x603e30,0,1.405,.02,.93,.083,.93)
   for(const i of [-1,1]){
    part('r',metal,.345*i,1.235,0,.128,.42,.36)
    if(s.tier>=5)for(let j=0;j<3;j++)part('r',s.tier===5?metal:0xfff0c2,(.43+j*.065)*i,1.52+j*.077,.13,.12,.4,.12,0,-.53*i)
   }
   if(s.tier===8)mesh('gold',0xffde64,x,y+1.98*crouch,z,.56,.03,.56)
  }
  if(!wet){
   part('r',0x593125,0,.852,.28,.5,.46,.24)
   part('r',0xae6237,0,.911,.32,.48,.25,.25)
   part('r',0xf6bc54,0,.84,.461,.102,.106,.04)
  }
  if(spin)mesh('gold',0xfff090,x,y+.78,z,1.55,.034,1.55,.21)
 }
 function finish(c,w,h,view=cam){
  for(const group of Object.values(batches)){
   group.instanceMatrix.needsUpdate=true
   if(group.instanceColor)group.instanceColor.needsUpdate=true
  }
  renderer.render(scene,view)
  c.drawImage(canvas,0,0,w,h)
 }
 function start(w,h,wet,pool=landscape){
  select(pool)
  for(const group of Object.values(batches))group.count=0
  const dpr=Math.min(devicePixelRatio||1,1.65,1120/Math.max(w,h))
  if(canvas.width!==Math.floor(w*dpr)||canvas.height!==Math.floor(h*dpr))renderer.setSize(w*dpr,h*dpr,false)
  scene.fog.color.set(wet?0x9ad6d6:0xffcb9d)
  scene.fog.density=wet?.033:.029
 }
 function road(c,w,h,g,act,tools){
  const {s}=g,wet=act?g.river:s.level===1,t=act?s.t:s.clock,z=s.z
  renderer.shadowMap.enabled=true
  start(w,h,wet)
  // Roll mist onto the hill ahead and let the lantern clear it.
  if(!act&&!s.level&&s.n===22){
   const density=s.phase?Math.max(0,(s.fx-0.5)):Math.min(1,(z-616)/5)
   scene.fog.density=.029+.043*Math.max(0,density)
   scene.fog.color.set(0xffcb9d).lerp(new T.Color(0xcfd9e6),Math.max(0,density))
  }
  const f=Math.max(h*.75,Math.min(w*1.03,h*1.26))
  const pitch=Math.atan(.405*h/f),D=Math.max(7.4,8*f/w),dy=.317*h/f
  cam.aspect=w/h;cam.fov=2*Math.atan(.5*h/f)*180/Math.PI;cam.updateProjectionMatrix()
  cam.position.set(.33*s.x,D*(Math.sin(pitch)+dy*Math.cos(pitch)),D*(Math.cos(pitch)-dy*Math.sin(pitch)))
  cam.rotation.set(-pitch,0,0);cam.updateMatrixWorld()
  const project=(x,y,depth)=>{
   point.set(x,y,depth).project(cam)
   return [(1+point.x)*.5*w,(1-point.y)*.5*h]
  }
  // A high jump: the camera rises with him, so his head stays below the hearts and the words (art.ts, safeTop).
  if(tools.top){
   const crown=s.y+(act&&wet?s.liftY:0)+(wet?.35:.03)+2
   for(let i=0;i<2;i++){
    const head=project(s.x,crown,0)[1],unit=project(s.x,crown-1,0)[1]-head
    if(head>=tools.top)break
    cam.position.y+=(tools.top-head)/Math.max(9,unit);cam.updateMatrixWorld()
   }
  }
  const [heroX,heroY]=project(s.x,s.y+.86,0)
  s.origin={u:heroX/w,v:heroY/h}
  // The rooftop challenge begins at the first 28-unit route boundary.
  const lane=(o)=>o.art==='raft'||o.art==='buoyShard'?tools.ferry(Math.floor(o.z/28),o.z%28,t):o.x
  const skips=j=>act&&g.objects.some(o=>o.k==='gap'&&j>=o.z&&j<o.z+4)
  for(let j=Math.floor(z)-6;j<z+52;j++){
   const row=j+(act?28:0)
   const roof=act?j>=3:row>=31&&row<49||row>=131&&row<241
   const a=z-j-.5
   if(!skips(j)){
    if(wet){
     box(j%2?0x087787:0x097e89,0,-.18,a,6.9,.36,1.02)
     for(let k=0;k<9;k++){
      const n=noise(19*j+k)
      box(k%5?0x47b8ac:0xa0e4cc,n*5.9-2.96,.009,a+.43*Math.cos(t*1.66+5*k+j),.19+.38*n,.011,.049,0,.14*Math.sin(k))
     }
     if(!act&&j%28<6&&j%7<5)box(0x997055,0,.027,a,4.6,.09,.91)
    }else{
     box(roof?0x683333:0xa06b53,0,-.27,a,6.68,.45,1.01)
     for(let k=0;k<7;k++){
      const hue=Math.floor(noise(19*row+k)*4)
      box((roof?[0xc34a2b,0xd66036,0xc65936,0xb34d33]:[0xd2a174,0xe4b979,0xd59b64,0xd7a268])[hue],
       (k-3)*.92+(j%2)*.19,-.136,a,.908,.27,.98)
      if(roof)box(0x913929,(k-3)*.92-.45+(j%2)*.19,.019,a,.065,.073,1)
     }
     if(!act&&roof&&row>=131)box(0x402333,0,.03,a,1,.04,1.04)
    }
    for(const i of [-1,1]){
     box(wet?0x36653f:0x91503c,i*3.41,-.17,a,.46,.53,1.02)
     box(wet?0x83a849:0xffcc7b,i*3.36,.102,a,.38,.105,.95)
    }
   }
   for(const i of [-1,1]){
    const n=noise(row+18*i)
    box(wet?0x23523c:0x587443,i*11,-.8,a,15,1,1.01)
    if(wet||!act&&row>255){
     rock(n>.48?0x376555:0x51717a,(4+n)*i,.03,a,1.4+n,.82+n,1.82)
     if(j%2===0)pine((5+n*3)*i,a,(3+n*5))
     for(let k=0;k<3;k++)mesh('p',k===1?0x91af42:0x508140,i*(3.45+k*.19),.3,a+n*.42,.25,.61+n,.23,.11,0,.35*k*i)
    }else if(row%5===0){
     house(i*(6.1+n),a-.83*i,2.55+n*2.2,[0xb44630,0x296877,0x8d3540][Math.floor(n*3)])
     pine(4.35*i,a+1.7-.83*i,1.96+n*1.3)
     mesh('c',0x613a33,3.31*i,.49,a,.14,.98,.14)
     ball(0xffcd67,3.31*i,1.04,a,.25,.25,.25)
    }
   }
  }
  const items=[],stickers=[],sheets=[]
  const wash=act&&!wet&&z>=82&&z<117.1
  const goalLine=wash&&g.objects.find(o=>!o.used&&o.k==='line'&&o.label==='rojo')
  if(act)for(const o of g.objects){
   if(o.used&&o.k==='shell'&&s.flipped>0){
     const p=1-s.flipped/.65
     ball(0x24764b,o.x,.36+Math.sin(p*Math.PI)*.48,z-o.z,1.32,.44,1.22,p*Math.PI)
     for(const i of [-1,1])ball(0xb1d53b,o.x+.42*i,.72,z-o.z,.26,.44,.26)
    }
    if(o.used&&o.k==='well'){
     items.push({x:o.x,d:o.z-z,y:0,k:'pit',art:'pool',label:''})
     continue
    }
    if(o.used||o.k==='gap')continue
   items.push({x:o.x,d:o.z-z,y:o.y,k:o.k,art:o.art,label:o.label})
  }
  else{
   const goal=g.goal()
   for(const p of g.pickups)if(!p.taken)items.push({x:lane(p),d:p.z-z,y:p.h,k:p.art,art:p.art==='buoyShard'?'shard':p.art})
   const permanent=['house','castle','gate','city','wave','woman','neighbor','linen','redDye','blueDye','bridge','tree','well','fire','tower','duck','pool','nest','king','guard','flag','fountain','door','apprentice','lock']
   for(let n=s.n;n<=s.n;n++)for(const b of g.courseWords[n]?.[3]||[]){
    if(s.level===0&&s.n===0&&n===1)continue
    const d=n*28+b.z-z
    if(d>36||d< -3.8)continue
    if(n===s.n&&(!goal||b.z<goal.z)&&!permanent.includes(b.art)&&b.move!=='miss')continue
    items.push({x:b.x,d,y:b.height||0,k:b.art,art:b.art,target:n===s.n&&b.z===goal?.z,move:b.move,objective:b===goal,label:b.art==='redDye'?'rojo':b.art==='blueDye'?'azul':b.art==='yellowDye'?'amarillo':''})
   }
   if(s.level===0&&s.n===0){
    const a=z-28
    for(const sign of [-1,1]){
     box(0x613429,sign*2.8,1.84,a,.18,3.7,.18)
     mesh('p',0xffc14f,sign*2.8,4,a,.52,.82,.52)
     for(let j=0;j<5;j++)box(j%2?0xffbb30:0xa72440,sign*(2.52-j*.54),3.42-j*.093,a,.51,.76,.07)
    }
    if(s.trace)for(let i=0;i<5;i++)for(const side of [-1,1])box(0xffecaa,-1.4+.29*i+side*.18,.055,a+8-1.42*i,.46,.06,.11,0,-side*.55)
   }
   s.marker=null
   if(goal&&s.trace){
    const d=s.n*28+goal.z-z
    const [x,y]=project(goal.x,.08,-d)
    s.marker={x,y}
    for(let i=1;i<d-.6;i+=1.35){
     const q=Math.min(1,i/Math.max(1,d-1.6)),u=s.x+(goal.x-s.x)*q
     for(const sign of [-1,1])box(0xffe692,u+.093*sign,.053,-i,.26,.048,.088,0,-sign*.58)
    }
   }
  }
  if(act&&wet){
   if(z>58&&z<82)for(let i=0;i<4;i++)rock(0x665660,1.8+i*.35,.44,z-81,.94,1.6,1.5)
   if(s.crumbFlight>0)for(let j=-1;j<=1;j++)ball(0xffda73,s.x*s.crumbFlight*2+j*.25,.4+1.6*Math.sin(s.crumbFlight*6.28),-5*(1-2*s.crumbFlight),.2,.22,.2)
  }
  if(act&&!wet){
   const roof=g.objects.find(o=>o.k==='roof')
   if(roof&&Math.abs(roof.z-z)<25){
    const deck=g.rooftop
    const depth=z-(deck.start+deck.end)/2
    const length=deck.end-deck.start
    const width=deck.halfWidth*2
    box(0x704344,0,deck.height-.16,depth,width,.32,length)
    for(let i=0;i<10;i++)box(i%2?0xc9633d:0xb65136,0,deck.height-.015,depth+(i-4.5)*length/10,width,.03,length/10-.02)
    for(const side of [-1,1])box(0x834b32,side*deck.halfWidth,deck.height-.32,depth,.12,.28,length)
   }
   if(s.deflect>0){const p=1-s.deflect/.62;rock(0x665971,4*p,1+4*p,-1-8*p,1.52,1.45,1.48,t*9)}
   if(z>125){
    const a=1.05+Math.min(.74,(z-s.cart)*.08)
    box(0x764030,0,.38,a,1.8,.45,1.2)
    for(const x of [-.91,.91]){mesh('c',0x342239,x,.42,a,.88,.18,.88,0,0,1.57);box(0xffda73,x,.42,a,.11,.68,.08,t*9)}
    for(const i of [-1,0,1])box(0xeab348,i*.53,.89,a,.5,.6,1.12)
   }
  }
  items.sort((a,b)=>b.d-a.d)
  for(const o of items){
   const {x,d,k,art}=o,y=o.y||0,a=-d
   if(d<(act?-.6:-3.8)||d>36)continue
   if(o.target)mesh('c',0xffde93,x,.038,a,1.56,.046,1.56)
   shadow(x,a,k==='coin'?.52:1.43,.72)
   if(k==='coin'||k==='shore'){coin(x,y,a,t);continue}
   if(!act&&(k==='redDye'||k==='blueDye'||k==='yellowDye')){
    const dye=k==='yellowDye'?0xffde00:k==='redDye'?0xff0020:0x005aff
    mesh('c',0x73351c,x,.35,a,1.45,.68,1.45)
    for(const level of [.1,.61])mesh('c',0xffba53,x,level,a,1.49,.09,1.49)
    mesh('c',dye,x,.71,a,1.37,.11,1.37)
    ball(dye,x,.415,a+.7,.45,.49,.09)
    for(let i=-1;i<=1;i++)ball(dye,x+.37*i,.94+.1*Math.sin(t*5+i*3),a,.17,.22,.17)
    if(o.target)sheets.push({...o,top:1.32})
   }else if(!act&&(k==='wave'||k==='woman'||k==='neighbor')){
    // Stand beside the middle jump mark so the player's head cannot hide the wave.
    const x=o.x-(k==='neighbor'?0:.78),lady=k==='woman'
    const lift=Math.sin(t*6)*.16
    for(const i of [-1,1]){
     soft(0x65352b,x+.17*i,.22,a,.2,.44,.2)
     soft(0x432432,x+.17*i,.08,a+.08,.27,.16,.38)
    }
    if(lady){ // long hair and a wide dress: "amiga" must not look like a man
     mesh('h',0xb8406b,x,.6,a,1.08,.98,.86)
     ball(0x48212a,x,1.2,a-.2,.98,1.12,.62)
     for(const i of [-1,1]){ball(0x5a2b35,x+i*.41,1.12,a+.05,.27,.78,.4);ball(0xffbb39,x+i*.42,1.4,a+.16,.13,.13,.13)}
    }else mesh('h',0x008375,x,.71,a,.86,.79,.72)
    mesh('c',0xffbb39,x,.68,a,.74,.09,.72)
    ball(0x48212a,x,1.44,a-.07,.99,1.06,.88)
    ball(0xffb375,x,1.4,a+.13,.84,.84,.76)
    for(const i of [-1,1]){
     ball(0x291727,x+i*.16,1.43,a+.49,.087,.118,.065)
     ball(0x542431,x+i*.19,1.73,a+.34,.47,.24,.23,0,0,-i*.33)
    }
    ball(0x9e303b,x,1.265,a+.484,.17,.086,.045)
    soft(0xffaa68,x-.46,.85,a,.17,.56,.2,0,0,-.48)
    soft(0xffaa68,x+.52,1.14,a,.18,.54,.2,0,0,-.84)
    soft(0xffaa68,x+.72+lift*.5,1.59,a,.16,.55,.17,0,0,-lift*2)
    ball(0xffbf7e,x+.72+lift,1.89,a,.29,.32,.18)
   }else if(act&&k==='line'||!act&&k==='linen'){
    if(!act)o.label='rojo'
    const red=o.label==='rojo',fabric=red?0xff0026:0x004dff
    const accent=red?0xbb0020:0x00239f,wide=act?1.24:1
    for(const i of [-1,1]){
     box(0x603328,x+i*1.05*wide,1.26,a,.096,2.52,.11)
     ball(0xfbd375,x+i*1.05*wide,2.54,a,.19,.19,.19)
     box(0xffdf91,x+i*.77*wide,2.4,a+.08,.105,.24,.14)
    }
    box(0xffdd91,x,2.42,a,2.27*wide,.067,.067)
    for(let i=-4;i<=4;i++){
     const sway=Math.sin(t*3+i*.85)*.047
     box(i%2?accent:fabric,x+i*.208*wide,1.86+sway,a+.012*Math.cos(i),.222*wide,1.10,.076)
     box(0xfff6ce,x+i*.208*wide,1.33+sway,a+.05,.217*wide,.046,.025)
    }
    box(accent,x,.06,a+.45,1.94*wide,.04,1.47)
    box(fabric,x,.09,a+.45,1.77*wide,.035,1.35)
    if(goalLine&&Math.abs(z+d-goalLine.z)<.1&&d<13&&s.dye)sheets.push(o)
   }else if(act&&k==='dye'){
    mesh('c',0xffebb1,x,.095,a,2.2,.14,2.2)
    mesh('c',0xff0018,x,.18,a,2.02,.07,2.02)
    for(let j=0;j<6;j++){
     const ang=j*1.047
     ball(0xff0321,x+.64*Math.cos(ang),.34+.14*Math.sin(t*6+j),a+.66*Math.sin(ang),.2,.32,.2)
    }
    ball(0xff0018,x,.89,a,.73,.75,.73)
    mesh('p',0xff0018,x,1.24,a,.702,.91,.702)
    ball(0xffeacd,x-.12,1,a+.28,.14,.17,.11)
   }else if(act&&k==='feather'){
    for(let j=-3;j<=3;j++){
     const r=.35-.021*j*j
     ball(j%2?0xffefd0:0xffffff,x+.075*j,y+.84+j*.142,a,r,.32,.125,0,0,-.74)
    }
    box(0xffbf2a,x,y+.75,a+.069,.056,1.52,.05,0,0,-.49)
   }else if(!act&&!s.level&&k==='lock'){
    const open=s.effect==='unlock'?Math.min(1,(1.5-s.fx)*4):0
    for(const side of [-1,1]){
     box(0x5a3324,x+side*1.46,1.38,a,.23,2.76,.26)
     ball(0xffc148,x+side*1.46,2.85,a,.31,.33,.31)
     for(let b=0;b<4;b++)box(0x99542d,x+side*(.17+b*.34+open*1.34),1.07,a,.24,2.14,.18)
     for(const y of [.36,1.81])box(0xe49d43,x+side*(.69+open*1.34),y,a+.1,1.37,.13,.14)
    }
    box(0x5e3221,x,2.6,a,3,.22,.24)
    if(!open){
     mesh('gold',0xffdd66,x,1.31,a+.25,.54,.54,.17,1.57)
     soft(0xffb218,x,1.04,a+.25,.73,.57,.25)
     ball(0x402426,x,1.09,a+.4,.17,.17,.06)
     box(0x402426,x,.97,a+.4,.08,.18,.06)
    }
   }else if(!act&&k==='stairs'){
    for(let j=0;j<6;j++)box(j%2?0xc3bca9:0xeee2be,x,(j+1)*.097,a+1.15-j*.46,1.86,(j+1)*.19,.47)
   }else if(!act&&k==='bell'){
    for(const side of [-1,1])box(0x66392b,x+.82*side,1.26,a,.14,2.52,.18)
    box(0x6e3826,x,2.55,a,1.98,.18,.22)
    box(0x49323a,x,2.31,a,.11,.55,.12)
    ball(0xffb719,x,1.77,a,.88,.95,.88)
    mesh('c',0xffc12e,x,1.51,a,.93,.41,.93)
    mesh('c',0xffdf65,x,1.28,a,1.24,.14,1.24)
    ball(0x9a4411,x,1.08,a,.32,.32,.32)
   }else if(!act&&k==='hill'){
    for(let b=0;b<4;b++)ball(b%2?0x86bd47:0x67933a,x,.15+b*.17,a-b*.58,2.5-b*.19,.67+b*.31,2)
    for(let b=0;b<6;b++)box(0xe9bd77,x,.47+b*.16,a+.8-b*.42,.72,.15,.54)
   }else if(!act&&k==='bridge'){
    const lift=s.effect==='bridge'?Math.max(0,(s.fx-1)*2):s.effect==='cross'?0:1
    for(let j=0;j<9;j++){
     box(j%2?0xac622a:0xca853c,x,.17+lift*j*.36,a+1.75-j*.44,2,.2,.4,.62*lift)
     for(const sign of [-1,1])box(0x603522,x+sign*.91,.35+lift*j*.36,a+1.75-j*.44,.09,.32,.12)
    }
   }else if(!act&&k==='dove'){
    const bird=1.22+Math.sin(t*4)*.14
    ball(0xfffcde,x,bird,a,.63,.47,.61)
    ball(0xffffff,x+.23,bird+.26,a+.13,.4,.4,.4)
    ball(0x372226,x+.27,bird+.32,a+.31,.076,.076,.076)
    mesh('p',0xff9e17,x+.45,bird+.24,a+.19,.19,.27,.15,0,0,-1.45)
    for(const side of [-1,1])ball(0xffffff,x+.42*side,bird+.15*Math.sin(t*8),a,.76,.135,.47,0,0,side*Math.sin(t*8)*.74)
   }else if(k==='launch'||k==='ramp'){
    box(0xc4803c,x,y+.25,a,1.92,.16,1.84,.34)
    for(let i=-1;i<=1;i++)box(0xffdc58,x,y+.36-i*.2,a+i*.59,1.7,.05,.13,.34)
   }else if(k==='pull'){
    for(let j=0;j<28;j++){
     const ang=t*3+j*.48,b=.13+j*.044
     ball(j%2?0xd5ffff:0x43d8ef,x+b*Math.cos(ang),.08,a+b*Math.sin(ang),.39,.085,.24)
    }
   }else if(!act&&(k==='house'||k==='castle')){
    const fort=k==='castle',wall=fort?0xa099ab:0xf6bf79,tile=fort?0x254cc5:0xde291a
    const opening=Math.max(0,Math.min(1,(4-d)/2))
    const fade=Math.min(1,Math.max(.01,(d+3.8)/2.4))
    for(const sign of [-1,1]){
     const col=x+sign*1.04
     box(wall,col,1.2*fade,a,.59,2.4*fade,1.22)
     box(0x743b2a,col,.22*fade,a,.71,.36*fade,1.32)
     box(0x522936,col,1.59*fade,a+.62,.35,.68*fade,.09)
     box(0xffcf53,col,1.59*fade,a+.69,.21,.47*fade,.06)
     if(fort)mesh('p',tile,col,2.98*fade,a,1.13,1.66*fade,1.2)
     const door=x+sign*(.37+opening*.78)
     box(0x723721,door,1.04*fade,a,.75,2.1*fade,.14)
     for(const y of [.36,1.7])box(0xc88035,door,y*fade,a+.1,.75,.12*fade,.12)
     ball(0xffda66,door-sign*.22,1.05*fade,a+.16,.14,.14,.14)
    }
    if(d>-.65){
     box(wall,x,2.32,a,2.5,.51,1.14)
     if(!fort)mesh('p',tile,x,3.02,a,3.96,1.16,2.34,0,.3)
     box(0xffde93,x,2.33,a+.61,.44,.44,.12,0,0,.785)
    }
   }else if(k==='save')house(x,a,1.72,k==='castle'?0x245596:0xce3722,k==='castle')
   else if(k==='wood'||k==='crate'||k==='iron'||k==='bank'||k==='bounce'){
    crate(x,y,a)
    if(k==='iron')for(const q of [-1,1])box(0x657187,x+q*.28,.53,a,.18,1.08,1.12)
    if(k==='bank'||k==='bounce')box(k==='bank'?0x16aa7b:0xe4402c,x,1.06,a,.93,.14,.9)
   }else if(k==='stack')crate(x,y,a)
   else if(act&&k==='well'){
    box(0x846459,x,.07,a,1.7,.14,1.8)
    for(let i=0;i<5;i++)box(0x351f29,x+(i%2)*.12,.15,a-.7+i*.34,.08,.03,.43,0,i%2?.65:-.65)
   }else if(act&&k==='pit')mesh('c',0x151021,x,.03,a,1.55,.06,1.65)
   else if(k==='bomb'){
    const ticking=s.fuse>0,pulse=ticking&&Math.sin(t*16)>0
    const [bx,by]=project(x,.8,a)
    s.blastAt={u:bx/w,v:by/h}
    mesh('c',pulse?0xff6345:0xa71c24,x,.045,a,2.38,.07,2.38)
    ball(pulse?0xaf2018:0x291e3a,x,.83,a,1.65,1.66,1.65)
    mesh('c',0xe7ad50,x,1.61,a,.58,.27,.58)
    for(let j=0;j<6;j++)ball(0xfeca62,x+j*.075,1.76+Math.sin(j*.47)*.23,a,.12,.14,.12)
    for(let j=0;j<9;j++){
     const v=j*2.4+t*3,r=.12+.26*((t*4+j*.13)%1)
     ball(j%2?0xff671c:0xffff94,x+.38+r*Math.cos(v),1.93+r*Math.sin(v),a,.09,.09,.09)
    }
    box(0xffda4b,x,.98,a+.82,.15,.46,.08)
    ball(0xffda4b,x,.56,a+.8,.16,.16,.14)
   }else if(k==='rock'){
    if(act&&d>1.15){
     const r=Math.min(1,(d-1.15)/7)
     rock(0x564860,x+2*r,.66+3*r,-d*1.3,1.67,1.56,1.6,t*5);continue
    }
    rock(0x564860,x,.66,a,1.67,1.56,1.6,t*.4)
    for(let j=0;j<8;j++)rock(j%2?0x827785:0x685665,x+.51*Math.sin(j*2.4),.96+.28*Math.sin(j),a+.44*Math.cos(j*2.4),.74,.66,.82)
   }else if(k==='duck'||art==='duck'){
    ball(0xffb328,x,.32,a,.91,.53,1.04);ball(0xffde49,x,.74,a+.27,.6,.62,.62)
    soft(0xff7416,x,.65,a+.57,.45,.122,.28)
    for(let q of [-1,1]){ball(0x202032,x+q*.13,.79,a+.54,.082,.087,.071);ball(0xffe69e,x+.36*q,.38,a-.1,.29,.39,.68)}
   }else if(act&&(k==='branch'||k==='ducklow'||k==='sink')){
    const bar=k==='ducklow'?1.39:k==='sink'&&s.logTime?Math.min(.31,s.logTime*.31):.31
    mesh('c',0x884225,x,bar,a,.58,z+d>=150?4:6.4,.58,0,0,1.571)
    for(const i of [-1,1])for(let j=0;j<3;j++)mesh('c',0xffc469,x+i*((z+d>=150?1.2:2)+j*.23),bar,a,.62,.1,.62,0,0,1.571)
     if(z+d>=150)for(let j=-2;j<=2;j++)ball(0xffe794,x+j*.78,bar+.28*Math.sin(t*6),a+.28*Math.cos(t*6),.15,.13,.13)
   }else if(act&&k==='lift'){
    const h=.8*(1+Math.sin(t*3))
    for(let j=-2;j<=2;j++){box(0x854729,x+j*.35,h,a,.33,.19,1.6);ball(0x93faff,x+j*.31,h*.45,a+.23*Math.cos(t*8+j),.3,h,.33)}
   }else if(act&&k==='time'){crate(x,0,a);stickers.push({...o,y:1.17,art:'clock'})}
   else if(k==='bread'){
    for(let i=-1;i<=1;i++)ball(0xe4983e,x+i*.28,.53,a,.38,.82,.49)
    mesh('c',0x904021,x,.26,a,1,.45,1)
   }else if(k==='gate'&&act||k==='bankSide'||k==='spin'){
    mesh('c',0x773723,x,.9,a,.11,1.8,.11)
    box(k==='spin'?0xf65a2c:0x00cf8a,x+.27,1.5,a,.82,.59,.075)
    box(0xffe885,x+.27,1.5,a+.05,.29,.29,.035,0,0,.785)
    ball(0xffca44,x,1.86,a,.15,.15,.15)
   }else if(k==='snap'){
    const open=Math.sin(t*4)>0
    ball(0x19674c,x,.31+.13*Math.sin(t*4),a-.22,1.54,.71,1.68);for(let i=-1;i<=1;i++)ball(0xb2973a,x+i*.4,.64+.13*Math.sin(t*4),a-.22,.47,.21,.86)
    for(const q of [-1,1]){
     ball(0x70ba36,x+q*.35,.69,a+.22,.35,.41,.39)
     ball(0x271624,x+q*.35,.72,a+.41,.13,.14,.12)
    }
    soft(0x458939,x,.19,a+.71,1.29,.25,1.12)
    soft(open?0xf84330:0xe7ec73,x,.34,a+.76,1.12,.09,1)
    soft(0x70a737,x,open?.91:.43,a+.71,1.27,.29,1.11)
    if(open)for(let j=-2;j<=2;j++)mesh('p',0xfff8dc,x+j*.22,.46,a+1.2,.16,.25,.18)
   }else if(k==='shell'){
    ball(0x308459,x,.27,a,1.29,.76,1.21)
    ball(0xb1d53b,x,.28,a+.62,.52,.45,.54)
    for(let i of [-1,1])ball(0x272431,x+.13*i,.33,a+.84,.085,.085,.085)
   }else{
    stickers.push({...o,art:({bomb:'sparkBomb',pull:'pool'})[k]||art})
   }
  }
  if(!act&&s.level===0){
   if(s.fx>0){
    const age=1.5-s.fx
    if(s.effect==='spin'){
     box(0x492b21,2,.95,-2,.1,1.9,.1)
     for(let i=0;i<4;i++){
      const angle=i*Math.PI/2+age*7
      box(i%2?0x43964b:0xffd643,2+.43*Math.cos(angle),1.93+.43*Math.sin(angle),-2,.85,.25,.14,0,0,angle)
     }
    }
    if(s.effect==='soup'||s.effect==='juice'){
     const soup=s.effect==='soup',cx=1
     const az=z-(soup?272:328)
     mesh('c',soup?0x3d3840:0x83472c,cx,.4,az,1.16,.77,1.16)
     mesh('c',soup?0xf98d27:0x922c91,cx,.82,az,1.04,.12,1.04)
     for(let i=0;i<6;i++)ball(soup?0xfff6be:0xb255bf,cx+.36*Math.sin(2*i),.95+((age+i*.2)%.75),az+.2*Math.cos(i),.14,.14,.14)
    }
   }
   if(s.carry==='crown')for(let i=-2;i<=2;i++)mesh('p',0xffca2e,s.x+i*.16,2.04+s.y,.14,.27,.39,.26)
   for(const [px,pz] of s.footprints)for(let i=0;i<4;i++)
    ball(0x542b17,px+(i%2?.16:-.16),.075,z-pz+.41*i,.17,.06,.34)
   if(s.carry==='yellow')soft(0xffdb13,s.x,s.y+.87,.49,.49,.44,.08)
   if(s.mask>0)for(let i=0;i<7;i++){
    const angle=t*3+i*6.283/7
    ball(0xffdd53,s.x+.73*Math.sin(angle),s.y+.85+.36*Math.sin(angle*2),.76*Math.cos(angle),.14,.14,.14)
   }
   if(s.effect==='mark'&&s.fx>0)box(0xffde03,-1,1,z-467,.99,.71,.16)
   if(s.effect==='splash'&&s.fx>0)for(let i=0;i<10;i++){
    const f=1.5-s.fx
    ball(0x00adff,1.55+Math.cos(i*2.4)*f,Math.max(.03,4*f-4*f*f)+.09*(i%3),z-496+Math.sin(i*2.4)*f,.125,.18,.125)
   }
  }
  if(wet&&!act){
   for(const [px,pz] of s.footprints)for(const q of [-1,1])ball(0x191324,px+.17*q,.092,z-pz+q*.17,.24,.095,.43)
   if(s.fx>0){
    const age=1.5-s.fx
    if(s.effect==='flock')for(let i=0;i<9;i++){
     const a=i*2.4
     ball(0xffcd70,.57*Math.cos(a),.16+.7*Math.max(0,1-age*2),z-21+.51*Math.sin(a),.15,.11,.15)
    }
    if(s.effect==='bloom')for(let i=0;i<5;i++){
     const scale=Math.min(1,age*2.8),a=6.283*i/5
     ball(0xff5287,s.x+Math.cos(a)*.33*scale,scale*(1.22+.33*Math.sin(a)),age*2,.38*scale,.38*scale,.22)
     mesh('c',0x538f30,s.x,scale*.56,age*2,.11,1.14*scale,.11)
    }
   }
  }
  shadow(s.x,0,1.38,.86)
  if(wet){
   for(let i=-2;i<=2;i++)mesh('c',i%2?0xbc6e36:0xa1512f,s.x+i*.29,.16+s.y+(act?s.liftY+s.lean*i*.29:0),0,.31,1.92,.31,1.571)
   for(const i of [-1,1])box(0xe7aa61,s.x,.29+s.y+(act?s.liftY:0),.62*i,1.61,.13,.13,0,0,act?s.lean:0)
  }
  // The app's own hero is painted over the finished scene (see below); otherwise the built figure stands here.
  const feet=s.y+(act&&wet?s.liftY:0)+(wet?.35:.025),painted=!!tools.hero
  if(!painted)pilgrim(s.x,feet,0,t,wet,s)
  if(!painted&&(wash&&s.dye||!act&&s.carry==='paint')){
   soft(0xff0033,s.x,s.y+(s.slide>0?.51:.88),.476,.48,s.slide>0?.22:.4,.075)
  }
  finish(c,w,h)
  for(const o of stickers){
   const [x,y]=project(o.x,o.y,-o.d),size=(project(o.x+1,o.y,-o.d)[0]-x)*.012
   if(!o.art||o.d>27)continue
   c.save()

   const small=o.target&&(wet||['star','crown','apple','fish','grape','nest','lever','wheat','pot','milk','hat','jug','butterfly'].includes(o.art))
   const scale=wet&&act&&o.label?Math.min(1,Math.max(.32,size*1.45)):small?Math.min(1.08,Math.max(.61,size*1.45)):o.target?Math.max(.38,size*1.2):size
   tools.at(x,y,scale,()=>tools.draw(o.art,t))
   c.restore()
  }
  flush(c)
  if(painted){
   const [hx,hy]=project(s.x,feet,0),unit=project(s.x+1,feet,0)[0]-hx
   tools.hero(hx,hy,unit,t,wet)
  }
  if(!act&&!s.level&&s.fx>0&&s.effect==='ring'){
   const [cx,cy]=project(-1.5,1.52,z-660)
   c.save();c.strokeStyle='#ffed8c';c.lineWidth=3;c.globalAlpha=s.fx/1.5
   for(let i=0;i<3;i++){c.beginPath();c.arc(cx,cy,(1.5-s.fx)*100+i*17,0,Math.PI*2);c.stroke()}
   c.restore()
  }
  if(!act&&s.trace&&g.goal()&&!s.well){
   const b=g.goal(),ahead=s.n*28+b.z-z
   if(ahead>2&&ahead<24&&!['redDye','blueDye','linen','house','castle'].includes(b.art)){
    const [x,y]=project(b.x,(b.height||0)+2.26,-ahead)
    const px=Math.max(14,Math.min(w-14,x)),py=Math.max(22,y-9+Math.sin(t*4)*2)
    if(py<h*.61){
     tools.poly('#37263a',px-11,py-11,px+11,py-11,px,py+3)
     tools.poly('#ffef93',px-8,py-10,px+8,py-10,px,py)
    }
   }
  }
  if(!act&&s.trace&&g.goal()){
   const b=g.goal(),[x,y]=project(b.x,b.height||0,z-s.n*28-b.z)
   const [a,r]=project(s.x,0,0)
   c.save();c.setLineDash([5,5]);tools.line('#fffa93',3,a,r,x,y);c.restore()
   tools.star(x,y,12,'#ffda44')
  }
  // under water: the blue closes over the picture and opens again, it does not flip
  tools.veil?.('#026aab',!act&&!!s.dive,.44)
  if(!act&&s.carry&&!['paint','yellow','guide','seed'].includes(s.carry))tools.at(w*.09,h*.87,Math.min(w,h)*.0013,()=>tools.draw(s.carry,t))
  if(!act&&wet&&s.boat){
   const bx=tools.ferry(s.n,z%28,t)
   const [x,y]=project(bx,0,0)
   tools.at(x,y,.38,()=>tools.draw('raft'))
  }
  if(!act&&wet&&s.shot&&s.carry==='bread'){
   const q=1-s.shot/1.4,reach=Math.min(6,Math.max(.45,(g.goal()?.z||0)-z%28))
   const [x,y]=project(s.aim,.8+Math.sin(q*Math.PI)*2,-q*reach)
   tools.at(x,y,.44,()=>tools.draw('bread'))
  }
  /** A small sign that belongs to the screen, not to the road. In the app it sits just under the hearts and the words, as wide as its picture. */
  const badge=(text,x,y,width,fill,size,color,middle)=>{
   const shown=tools.sign?tools.sign(text):text;if(!shown)return
   if(tools.sign){y=tools.top+6;size=18;width=Math.max(46,[...shown].length*11+22);x=middle?w*.5:8}
   const left=middle?x-width/2:x
   tools.box(left,y,width,tools.sign?30:26,fill,tools.sign?12:9);tools.text(shown,left+width/2,y+(tools.sign?21.5:18),size,color)
  }
  const kOccludes=k=>k==="spin"||k==="wood"
  for(const o of sheets){
   if(!s.trace)continue
   const [x,y]=project(o.x,o.top||2.66,-o.d)
   const red=o.label==='rojo',yellow=o.label==='amarillo',width=yellow?78:red?54:48
   tools.box(x-width/2,y-20,width,21,yellow?'#ffda32':red?'#cd0022':'#0647b9',6)
   tools.text(o.label,x,y-5,14,yellow?'#3e2607':'#ffffff')
  }
  const next=act&&!wash&&items.filter(o=>o.label&&(tools.sign?.(o.label)??o.label)&&o.d>0&&o.d<12&&(Math.abs(o.x-s.x)<1.5||['gate','bankSide','ducklow','branch'].includes(o.k))).pop()
  if(next){
   const [x,y]=project(next.x,next.y,-next.d)
   const px=x<w*.48?w*.17:w*.83,py=Math.max(29,Math.min(y-h*.091,h*.56))
   if(py>18&&!(next.d>7&&kOccludes(next.k))){
    tools.line('#ffecaa',1.4,px,py-3,x,y-h*.067)
    const width=next.label.length*8+20;tools.box(px-width/2,py-17,width,24,'#122239ec',10);tools.text(next.label,px,py,13,'#fff2bd')}
  }
  if(act&&wet){
   const label=s.logTime?'¡Tronco! '+s.logTime.toFixed(1)+' s':z<26?'Corriente · '+(Math.abs(s.x)<1.15?'rápida':'lenta'):z>96&&z<117?'Pan ×'+s.crumbs:s.freeze>0?'Pausa '+s.freeze.toFixed(1)+' s':s.elapsed<36?'Reliquia · '+(36-s.elapsed).toFixed(1)+' s':'Sin prisa'
   badge(label,5,5,155,'#15323ddd',14,'#ffe491')
  }
  if(act&&s.fuse>0){
   const xx=w*.5-83,yy=Math.max(tools.sign?tools.top+42:8,h*.21)
   tools.box(xx,yy,166,39,'#450f1b',9)
   tools.text('¡EXPLOTA!  '+s.fuse.toFixed(1)+' s',w*.5,yy+20,15,'#fff5ce')
   tools.box(xx+9,yy+27,148*Math.min(1,s.fuse/3),6,'#ff693a',3)
  }
  if(act&&!wet){
   const n=g.left(),label=s.dye&&s.z<118?'Rojo · '+Math.ceil(s.dyed)+' s':'Faltan '+(['cero','una','dos','tres','cuatro','cinco','seis','siete','ocho','nueve','diez'][n]??n)
   badge(label,6,h*.13,116,'#13253bdd',13,'#fff0ce')
  }
  if(act&&s.z>122&&!wet){
   const gap=Math.max(0,Math.round(s.z-s.cart))
   const far=(g.objects.some(o=>o.k==='gap'&&o.z>z&&o.z-z<6)?'¡Salta!':'¡Corre!')+' · '+gap+' m';badge(far,w*.5,8,140,'#152039dd',14,'#ffce75',true)
  }
  if(s.note||s.delay||s.ttl>0){
   const msg=act?s.flash:s.delay?g.task()[2]:s.notice
   // In the app the coach's panel already says it: no second line behind the hearts.
   if(msg&&!tools.sign){tools.box(w*.05,h*.045,w*.9,28,'#14263dea',10);tools.text(msg,w*.5,h*.045+19,Math.min(15,w*1.48/msg.length),'#ffeec7')}
  }
  return true
 }
 function backdrop(c,w,h,id,scroll,indoor,ground){
  renderer.shadowMap.enabled=false
  start(w,frame?.h||h,false)
  const mountains=[14,15,16,17,27,31,32,36].includes(id)
  const dark=[6,8,16,19,20,21,26,30,33,35].includes(id)
  const gold=id===39||id===18
  scene.fog.color.set(dark?0x493b65:gold?0xffe5be:mountains?0x9bc5da:0xffdda9)
  scene.fog.density=dark?.046:.033
  cam.aspect=w/h;cam.fov=46;cam.updateProjectionMatrix()
  cam.position.set(scroll*.16,5,14);cam.rotation.set(-.106,0,0)
  const n=Math.floor(scroll*.04)
  for(let i=n-10;i<=n+10;i++){
   const x=i*4,a=noise(i+id*.51)
   if(indoor){
    const stone=gold?0xc28e62:dark?0x393759:0x925449
    box(stone,x,4,-13,4.001,16,1)
    for(let j=0;j<10;j++)box(stone,x+(j%2)*2,j*1.14,-12.5,3.96,1.09,.44)
    mesh('c',gold?0xeac593:0x886258,x,4,-7,.87,12,.87)
    for(let j of [0,1,8,9])box(gold?0xffcb6e:0x684443,x,j,-7,1.23,.45,1.24)
    soft(0x292847,x+2,4.8,-11.7,2.48,6,.66)
    for(let j=-1;j<=1;j++)soft(gold?0xffdf83:dark?0x635892:0xed9953,x+2+j*.62,4.85,-11.27,.5,4.7-Math.abs(j)*.82,.19)
   }else{
    rock(mountains?0x52759a:0x587576,x,1,-24,10,13+14*a,8)
    if(!mountains&&i%3===0)house(x, -11,4+4*a,0xb44d33,id===11)
    else pine(x,-7,3+a*6)
    rock(dark?0x253647:0x295b53,x,0,-4,6,1+5*a,4)
   }
  }
  // Level-specific silhouettes behind the play plane.
  for(let j0=-3;j0<=4;j0++){
   const j=j0+Math.floor(scroll*.12/4.2),x=cam.position.x+j*4.2-scroll*.12 // every silhouette keeps its own number, so none ever swaps place
   if([6,8,10,26,32].includes(id)){
    const angle=scroll*.1+j
    mesh('c',0x724231,x,4,-5,2,.63,2,1.57)
    for(let i=0;i<10;i++){
     const a=angle+.6283*i
     box(0xbc7748,x+Math.cos(a),4+Math.sin(a),-5,.47,.31,.58,0,0,a)
    }
    mesh('gold',0xf5b35d,x,4,-4.64,.44,.14,.44,1.57)
   }else if([5,17,18,22,24,30,33,39].includes(id)){
    box(gold?0x226396:0x802139,x,6.55,-5,1.4,3.8,.13)
    box(0xfec451,x,8.44,-5,1.86,.14,.19)
    box(0xffcf72,x,6.6,-4.9,.57,.57,.1,0,0,.785)
   }else if([4,9,13,28,31,35,37].includes(id)){
    for(let i=0;i<5;i++)rock(i%2?0x36845c:0x6d953c,x+.62*i,1+noise(j+i),-3,1.6,2.6,1.4)
    for(let i=0;i<8;i++)ball(i%2?0xff9940:0xffc786,x+noise(j*8+i)*2.7,1.66+noise(i+j),-2.3,.28,.28,.28)
   }
  }
  box(dark?0x272442:0x61824c,cam.position.x,-.5,-7,90,1,32)
  if(ground){
   for(let i=n-6;i<=n+6;i++){
    soft(gold?0xe6bd70:dark?0x4d4358:mountains?0x5a6a83:0x8b633e,i*4,-1,2,3.98,2,5)
    soft(gold?0xffdc77:indoor?0xbb8964:0x73a642,i*4,0,2,3.98,.38,5)
   }
  }
  c.save();c.globalAlpha=ground?.94:.29;finish(c,w,h)
  c.globalAlpha=1
  if(ground){
   const wash=c.createLinearGradient(0,h*.25,0,h*.72)
   wash.addColorStop(0,'#22345908');wash.addColorStop(1,'#101d39b0')
   c.fillStyle=wash;c.fillRect(0,0,w,h)
  }
  c.restore()
 }
 // Match the projected position of each contact point, even on the curved paths.
 const key=new T.DirectionalLight(0xfff5e0,1.52)
 key.position.set(-4,7,6);key.visible=false;scene.add(key)
 function caption(c,paint){
  if(frame?.c!==c)return false
  const tr=c.getTransform()
  frame.labels.push(()=>{c.setTransform(tr);paint()})
 }
 const ortho=new T.OrthographicCamera(0,1,1,0,.1,12000)
 ortho.position.z=6000
 const basis=new T.Matrix4(),scale=new T.Vector3(),origin=new T.Vector3(),rotation=new T.Quaternion(),angles=new T.Euler()
 let frame=null
 function begin(c,w,h,id){
  frame={c,w,h,id,base:c.getTransform(),inv:c.getTransform().inverse(),list:[],layer:0,labels:[]}
 }
 // deep: how far the parts of a figure stand out. They lie 3 apart, so a giant as deep as he is tall swallowed his own eyes: a big figure is a relief, a small one is round.
 function place(m,z,unit,yaw=0,pitch=.15,deep=1e9){
  const flip=m.a*m.d-m.b*m.c<0?-1:1
  angles.set(pitch,yaw*flip,-Math.atan2(m.b*flip,m.a*flip),'ZXY')
  origin.set(m.e,frame.h-m.f,z)
  scale.set(unit*Math.hypot(m.a,m.b),unit*Math.hypot(m.c,m.d),Math.min(deep,unit*Math.hypot(m.a,m.b)))
  root=basis.compose(origin,rotation.setFromEuler(angles),scale)
 }
 function model(c,k,t,s){
  if(!frame||c!==frame.c)return false
  const m=frame.inv.multiply(c.getTransform()),unit=Math.hypot(m.a,m.b)
  if(m.e<-200*unit||m.e>frame.w+200*unit||m.f<-100*unit||m.f>frame.h+310*unit)return true
  if(c.globalAlpha<.5)return false
  const z=frame.layer=Math.min(4400,frame.layer+16)
  switch(k){
   case 'runner':case 'pilgrim':
    frame.list.push(()=>{
     place(m,s?5100:z,59,s?.front?Math.PI:s?.back?0:-2.06,.075)
     pilgrim(0,0,0,t,frame.id!==0,{...s,walk:true,y:s?.ground===false?1:s?.back?s.y:0})
    });return true
   case 'coin':frame.list.push(()=>{place(m,z,73);coin(0,-.17,0,t)});return true
   case 'crate':case 'stack':frame.list.push(()=>{place(m,z,62,-.22,.19);crate(0,0,0);if(k==='stack')for(const i of [-2,-1,1,2])crate(i*1.06,0,0)});return true
   case 'chest':frame.list.push(()=>{
    place(m,z,75,-.23,.22)
    soft(0x9e3922,0,.26,0,1,.48,.62)
    mesh('c',0xa55321,0,.49,0,.61,.98,.61,0,0,1.57)
    for(const i of [-1,1]){mesh('gold',0xffbe31,i*.355,.49,0,.65,.1,.65,0,0,1.57);box(0xf7a122,i*.355,.26,0,.1,.47,.66)}
    box(0xffbf34,0,.39,0,1.04,.07,.68);soft(0xffdf57,0,.36,.364,.22,.23,.1);ball(0x542138,0,.37,.42,.09,.11,.04)
   });return true
   case 'pine':frame.list.push(()=>{place(m,z,92);pine(0,0,2.1)});return true
   case 'support':frame.list.push(()=>{
    place(m,z,100,.075,.045)
    const dir=m.a<0?-1:1
    soft(0x713d2b,0,1.96,0,.58,4.05,.59)
    for(const y of [.23,3.24,3.85]){
     box(0x352c37,0,y,0,.64,.19,.66)
     for(const x of [-.18,.18])ball(0xebba68,x,y,.34,.063,.062,.07)
    }
    box(0xa66137,dir*1.79,3.86,0,4.2,.35,.53)
    box(0x99552b,dir*.65,2.91,-.14,.26,2.16,.33,0,0,-.805*dir)
   });return true
   case 'wagon':frame.list.push(()=>{
    place(m,frame.id===26?5230:z,98,.03,.18)
    soft(0x973f29,0,.31,0,1,.36,.61)
    soft(0xe79942,0,.49,0,1.08,.074,.66)
    for(const i of [-1,1]){
     mesh('c',0x302438,i*.344,.143,.27,.31,.19,.31,1.571)
     mesh('gold',0xe29a44,i*.344,.143,.38,.154,.039,.154,1.571)
     box(0xd88037,i*.437,.323,.308,.056,.28,.05)
    }
   });return true
   case 'barrel':case 'redDye':case 'blueDye':case 'yellowDye':case 'basket':case 'juice':case 'soup':case 'pot':frame.list.push(()=>{
    place(m,z,72,.18,.34)
    const liquid={redDye:0xff2111,blueDye:0x185fff,yellowDye:0xffe400,soup:0xdc4923,juice:0xab2481}[k]
    const wood=k==='soup'||k==='pot'?0x414457:0x974d22
    mesh('c',wood,0,.31,0,1,.62,1)
    for(const y of [.08,.46,.61])mesh('c',0xe6a250,0,y,0,1.035,.056,1.035)
    mesh('c',liquid||0x492a23,0,.64,0,.88,.017,.88)
    if(liquid)ball(liquid,0,.316,.505,.34,.366,.056)
    if(k==='basket')for(let i=0;i<11;i++)ball(wood,.42*Math.cos(.314*i),.65+.48*Math.sin(.314*i),0,.151,.18,.115)
   });return true
   case 'lamp':case 'darkLamp':frame.list.push(()=>{
    place(m,z,85,-.27,.15)
    soft(k==='lamp'?0xffc32b:0x483341,0,.43,0,.51,.65,.54)
    for(const i of [-1,1])for(const j of [-1,1])box(0x602b1b,i*.269,.45,j*.27,.075,.76,.075)
    box(0x693526,0,.11,0,.66,.12,.66)
    mesh('p',0x54323b,0,.892,0,1.04,.36,1.04,0,.785)
    ball(0xffcc61,0,1.07,0,.144,.14,.14)
   });return true
   case 'boulder':case 'crystal':frame.list.push(()=>{place(m,z,85,t*.9);rock(k==='crystal'?0x50dffa:0x865449,0,.49,0,1,1,1,t)});return true
   default:return false
  }
 }
 // Convert the vocabulary illustrations into layered solid parts. Keep lettering in screen space.
 function shape(c,type,col,v){
  if(!frame||frame.c!==c||c.globalAlpha<.5||!/^#[a-fA-F0-9]{6}$/.test(col))return false
  const m=frame.inv.multiply(c.getTransform()),z=frame.layer=Math.min(4600,frame.layer+3)
  const [x,y,a,b]=v
  if(type==='text'){
   const tr=c.getTransform(),font=c.font
   frame.labels.push(()=>{c.setTransform(tr);c.fillStyle=col;c.font=font;c.textAlign='center';c.fillText(a,x,y)})
   return true
  }
  const flip=m.a*m.d-m.b*m.c<0?-1:1
  frame.list.push(()=>{
   place(m,z,1,0,0,Math.hypot(m.a,m.b)>.9?.18:1e9)
   if(type==='oval')ball(col,x*flip,-y,0,a*2,b*2,Math.min(a,b)*.98)
   if(type==='box')soft(col,(x+a/2)*flip,-y-b/2,0,Math.abs(a),Math.abs(b),Math.min(Math.abs(a),Math.abs(b),28)*.7)
   if(type==='line'){
    for(let i=1;i+3<v.length;i+=2){
     const dx=(v[i+2]-v[i])*flip,dy=v[i+1]-v[i+3]
     soft(col,(v[i]+v[i+2])*flip/2,-(v[i+1]+v[i+3])/2,0,Math.hypot(dx,dy)+x*.6,x,x*.7,0,0,Math.atan2(dy,dx))
    }
   }
   if(type==='poly'){
    const pts=[]
    for(let i=0;i<v.length;i+=2)pts.push(new T.Vector2(flip*v[i],-v[i+1]))
    for(const [a,b,d] of T.ShapeUtils.triangulateShape(pts,[]))tri(pts[a],pts[b],pts[d],col,0)
    for(let i=0;i<pts.length;i++){
     const a=pts[i],b=pts[(i+1)%pts.length]
     tri(a,b,a,col,0,0,-8);tri(a,b,b,col,-8,0,-8)
    }
   }
  })
  return true
 }
 const geo=new T.BufferGeometry(),positions=new T.BufferAttribute(new Float32Array(150000),3),colors=new T.BufferAttribute(new Float32Array(150000),3)
 geo.setAttribute('position',positions);geo.setAttribute('color',colors)
 const faces=new T.Mesh(geo,new T.MeshBasicMaterial({side:T.DoubleSide,vertexColors:true}))
 faces.frustumCulled=false;faces.visible=false;scene.add(faces)
 let vertices=0
 function tri(a,b,d,col,za,zb=za,zd=za){
  if(vertices+3>positions.count)return
  color.set(col)
  for(const [p,z] of [[a,za],[b,zb],[d,zd]]){
   point.set(p.x,p.y,z)
   if(root)point.applyMatrix4(root)
   positions.setXYZ(vertices,point.x,point.y,point.z)
   colors.setXYZ(vertices++,color.r,color.g,color.b)
  }
 }
 function tile(c,j,k,p,q,col){
  if(!frame||c!==frame.c||col.length!==7)return false
  const at=(a,d)=>({x:a.x,y:frame.h-a.y-d})
  const a=at(j,.65),b=at(k,.65),e=at(p,0),f=at(q,0),z=-4700+vertices*.38
  const edge='#'+color.set(col).multiplyScalar(.83).getHexString()
  tri(a,b,f,col,z,z,z-3);tri(a,f,e,col,z,z-3,z-3)
  tri(a,b,{x:b.x,y:b.y-.8},edge,z,z,z);tri(a,{x:b.x,y:b.y-.8},{x:a.x,y:a.y-.8},edge,z)
  return true
 }
 function platform(c,x,y,w,h,u,col){
  if(!frame||frame.c!==c||w<=0||h<=0||u<=0||col.length!==7)return false
  const m=frame.inv.multiply(c.getTransform()).translate(x,y)
  const step=u*Math.hypot(m.a,m.b)
  if(step<2)return false
  const left=Math.max(0,Math.floor(-m.e/step)),right=Math.min(w/u,Math.ceil((frame.w-m.e)/step))
  if(left>=right||m.f>frame.h+step)return true
  frame.list.push(()=>{
   place(m,-2600,u,0,.18)
   const depth=Math.min(.48,h/u)
   const trim='#'+color.set(col).multiplyScalar(1.36).getHexString()
   for(let i=left;i<right;i++){
    const width=Math.min(1,right-i),x=i+width*.5
    soft(col,x,-depth*.5,0,width*.994,depth,.75)
    soft(trim,x,-.056,.03,width*.99,.115,.84)
    if(depth>.3)box(col,x,-.29,.39,width*.83,.064,.08)
   }
  })
  return true
 }
 function flush(c,keep=false){
  if(!frame||frame.c!==c)return false
  const {w,h,list,labels}=frame
  if(list.length||vertices){
   start(w,h,false,overlay)
   renderer.shadowMap.enabled=false
   const fog=scene.fog;scene.fog=null
   ortho.right=w;ortho.top=h;ortho.updateProjectionMatrix()
   for(const fn of list)fn()
   root=null
   geo.setDrawRange(0,vertices);faces.visible=vertices>0
   if(vertices)for(const buf of [positions,colors]){buf.clearUpdateRanges();buf.addUpdateRange(0,vertices*3);buf.needsUpdate=true}
   c.save();c.setTransform(frame.base);c.globalAlpha=1;c.globalCompositeOperation='source-over';c.shadowColor='transparent';key.visible=true;finish(c,w,h,ortho);key.visible=false;c.restore()
   faces.visible=false;vertices=0;scene.fog=fog
  }
  if(keep==='bodies'){frame.list=[];return}
  c.save();for(const label of labels)label();c.restore()
  if(keep){frame.list=[];frame.labels=[]}else frame=null
 }
 return {road,backdrop,gl,begin,flush,platform,shape,tile,model,caption}
}
let instance
export function draw(kind,...args){
 try{
  if(instance===undefined)instance=build()
  if(!instance||instance.gl.isContextLost())return false
  return instance[kind](...args)!==false
 }catch(e){console.warn('3D rendering unavailable',e);instance=null;return false}
}
