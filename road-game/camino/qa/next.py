from pathlib import Path as P
import json,re
def edit(f,*pairs):
 p=P(f);s=p.read_text()
 for a,b in pairs:
  assert a in s,a
  s=s.replace(a,b)
 p.write_text(s)
def apply(n,test,calls,buttons='',x=None):
 i=n-1
 edit('app.ts',(f'course.id<={i-1}',f'course.id<={i}'))
 edit('side.ts',(f',{i-1}].includes(course.id)',f',{i-1},{i}].includes(course.id)'))
 rows=[r.split('|') for r in calls.strip().splitlines()]
 data=json.dumps(rows,ensure_ascii=False).replace('], [','],\n [')
 f=P('feedback.ts');s=f.read_text()
 line=next(l for l in s.splitlines() if l.startswith(' const call=id==='))
 s=s.replace('export function pathCall',f'const game{n}Calls='+data+'\nexport function pathCall').replace(line,line[:-4]+f'id==={i}?game{n}Calls[s.n]?.[s.phase]:null')
 if buttons:
  line=next(l for l in s.splitlines() if 'const button=[' in l)
  s=s.replace(line,line.replace('].includes(op)',','+','.join(repr(b) for b in buttons.split())+'].includes(op)'))
 f.write_text(s)
 if test=='depth':return
 src=P('tests/'+test+'.mjs').read_text()
 if "check(" in src:
  name=re.search(r'check\((\w+),',src)[1]
  callback=src.split("check("+name+",")[1].strip().rstrip(';')[:-1]
  src=P('tests/check.ts').read_text().split(" g.reveal();")[1].rsplit('}',1)[0].replace("detour(s,g,seed)","("+callback+")(s,g,seed)")
  src=f"platform({name},seed) g.reveal();"+src
 pre=P('qa/10/profiles.mjs').read_text().split(' g.reveal()')[0]
 pre=pre.replace('baths',re.search(r'platform\((\w+),seed',src)[1]).replace('09.ts',f'{i:02}.ts')
 pre=pre.replace('s.x=10;s.y=0;',"""const wrong=words[0][3].find(b=>b[3]==='wrong');if(!wrong){for(let j=0;j<90;j++)g.step(1/120,-1);assert.equal(s.awarded,0)}else{s.x=wrong[0];s.y=wrong[1];""").replace('at(-1),false)}','at(-1),false)}}')
 b=src.split(' g.reveal();')[1].replace('if(seed<3)console.log(seed','console.log(profile').replace('t<50000','t<80000')
 b=b.replace("at=t;if(process.env.LOG)","at=t;if(profile==='beginner'||profile==='distracted'&&s.phase===0){for(let j=0;j<(profile==='beginner'?55:110);j++)g.step(1/120,0);continue}if(process.env.LOG)")
 P(f'qa/{n:02}/profiles.mjs').write_text(pre+' g.reveal();'+b)
