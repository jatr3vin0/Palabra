from pathlib import Path as P
import sys
p=P('qa/%02d/profiles.mjs'%int(sys.argv[1]))
s=p.read_text()
a=s.index(" if(profile==='wrong')")
b=s.index(" if(profile==='armored')",a)
s=s[:a]+""" if(profile==='explorer'){
  const item=g.items[0].find(p=>p.art==='chest'||p.art==='coin')
  if(item){const initial=[s.x,s.y];s.x=item.x;s.y=item.y;if(item.art==='chest')g.down();else g.step(1/120,0);assert(item.taken);[s.x,s.y]=initial}
 }
 let testedWrong=false
"""+s[b:]
s=s.replace("  let [x,y,k,m,a]=g.goal();","""  if(profile==='wrong'&&!testedWrong&&s.phase===0){
   const bad=words[s.n][3].find(b=>b[3]==='wrong')
   if(bad){const saved=[s.x,s.y];s.x=bad[0];s.y=bad[1];g.down();assert.equal(s.reported.at(-1),false);[s.x,s.y]=saved;testedWrong=true}
  }
  let [x,y,k,m,a]=g.goal();""")
s=s.replace("  g.step(1/120,axis,m===","  if(profile==='speed'&&dist>1.5)axis=Math.sign(dx)\n  if(profile==='skilled'&&dist>1.5&&dy>0&&s.ground&&dist<4)g.jump()\n  g.step(1/120,axis,m===")
p.write_text(s)
