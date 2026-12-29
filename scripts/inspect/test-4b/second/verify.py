"""Independent acceptance checks. Recompute from observations and fail closed.
Exit 1 means the built game violated a contract. Exit 2 signals missing evidence.
See the report before interpreting a changed baseline or a missing prerequisite."""
from collections import Counter
import json,sys
from pathlib import Path
root=Path('docs/test-evidence-4b/second')
cases=[]
def read(name):
 return json.loads((root/(name+'.json')).read_text())
def check(label,rows,expected,predicate,gate=lambda r:True):
 rows=list(rows)
 known=[r for r in rows if gate(r)]
 failed=sum(not predicate(r) for r in known)
 missing=max(0,expected-len(known))
 status='FAIL' if failed else 'BLOCKED' if missing or not known else 'PASS'
 cases.append(dict(test=label,status=status,eligible=len(known),observed=len(rows),violations=failed,missing=missing))
def main():
 faults='intro clipped cover inert picture late defeat unfinished echo assistance identity reward'.split()
 probes=read('challenges')
 for e in [0,1]:
  for k in faults+['control','control2']:
   check('instrument '+str(e)+' '+k,[r for r in probes if r['name']==k and r['engine']==e],1,
         lambda r:r['issues']==([k] if k in faults else []))
 check('01 first free hint adds no retrieval or points',read('firstFix'),3,
       lambda r:all(r['start'][k]==r['reopen'][k] for k in ['rights','learn','points']),
       lambda r:len(r.get('steps',[]))==3 and r['steps'][-1][3]==3 and r['start']['play'][6]==1)
 light=read('light')+read('light2')
 for name,rows in [('simon',[r for r in light if r['game']=='simon']),('bandejas',[r for r in light if r['game']=='bandejas']),('conecta',read('wire'))]:
  check('01 '+name+' revealed win cannot give independent hits',rows,2,
        lambda r:r['start']['rights']==r.get('after',r.get('reopen'))['rights'],
        lambda r:r['end']['screen']=='result' and r['end']['stars'].get(name,0)>0 and r['end']['play'][2]==r['end']['play'][3] and r['end']['play'][5]==0)
 check('01 replay cold ledger matches preceding visible result',list(zip(read('lamps'),read('lamps')[1:])),3,
       lambda pair:all(pair[0]['game']['end'][k]==pair[1]['cold'][k] for k in ['rights','coins','stars','stops','plays']),
       lambda pair:'game' in pair[0] and pair[0]['game']['end']['screen']=='result')
 check('04 no promotion or points on miss, common entry points',
       [r for r in read('credit')['rows'] if r[2]=='miss'],300,lambda r:r[5]==r[7]==0)
 check('04 explicit assistance remains neutral',
       [r for r in read('credit')['rows'] if r[2]=='hint'],300,lambda r:not any(r[3:]))
 check('04 ordinary reviewed miss cannot pay', [r for r in read('recap') if r['plan'][1]=='miss'],3,
       lambda r:all(r['coldPage'][k]<=r['review'][k] for k in ['mastered','points']),
       lambda r:r.get('game',[0]*6)[5]==1)
 check('09 active and both same-day copies retain reviews after recovery panel',
       [r for r in read('rescue') if r['mode']=='panel'],3,
       lambda r:all(v[14:17]==r['saved']['primary'][14:17] for v in [r['restarted']['primary'],*r['restarted']['copies'].values()]),
       lambda r:len(r.get('restarted',{}).get('copies',{}))==2 and r['saved']['primary'][15]==130)
 for mode in ['normal','native','after','free','solo','synthetic','offline']:
  def legit(r):
   x=r['reopened']['primary']
   return x[0] in [60,70] and x[1:4]==[4,3,2] and x[5:17]==r['earned']['primary'][5:17]
  check('09 preserve earned state '+mode,[r for r in read('loss')['rows'] if r['mode']==mode],2,legit,
        lambda r:r['earned']['primary'][0]==70 and 'reopened' in r)
 for split in [False,True]:
  check('09 album across browser restart split='+str(split),[r for r in read('craft') if r['split']==split],4 if split else 2,
        lambda r:r['cold']['ink']==0 and r['cold']['col']==1,lambda r:r.get('paid',{}).get('col')==1)
  check('09 parent choices after process restart split='+str(split),[r for r in read('limits') if r['split']==split],3 if split else 1,
        lambda r:r['cold'][:3]==[20,False,False],lambda r:r.get('paid',[])[:3]==[20,False,False])
 check('10 no graded demotion at first retrieval before reintroduction',
       [r for r in read('month') if r['early']],3,lambda r:r['first']!='recap' or min(r['coldPage']['boxes'])>=4)
 for warm in [True,False]:
  check('11 one eligible card for controlled chest, warm='+str(warm),[r for r in read('order') if r['warm']==warm],5,
        lambda r:r['after'][0]==r['total'],lambda r:r['open'][6]==1 and r['before'][0]==r['total']-1)
 check('12 last card pays set bonus on crafting',[r for r in read('lastCard') if r['op']=='craft'],3,
       lambda r:r['reopen'][1]==1,lambda r:r['reopen'][0]==r['total'])
 check('13 exam-only entries get taught before ordinary grading',[r for r in read('placement') if r['mode']=='three'],3,
       lambda r:len(r['next']['oldFuture'])==0,lambda r:sum(r.get('graded',[]))==3 and 'next' in r)
 check('13 no exam answer creates no future review',[r for r in read('placement') if r['mode']!='three'],2,
       lambda r:not r['next']['oldFuture'] and not r['restart']['future'])
 for e in [0,1]:
  check('14 one town press leaves three choices open '+str(e),[r for r in read('through') if r['j'] in (0,2,3) and r['engine']==e],3,
        lambda r:len(r['tap'][2])==3,lambda r:r['tap'][0][0][1]=='CANVAS')
 check('14 single canvas press never activates a newly mounted button',read('townAll')[:81]+(read('townExtra') if (root/'townExtra.json').exists() else read('townAll')[81:]),95,
       lambda r:r['events'][-1][2]=='-',lambda r:len(r.get('events',[]))==3 and r['events'][0][1]=='CANVAS')
 check('15 all awarded IDs have a vocabulary slot',read('rail')+(read('railPixels') if (root/'railPixels.json').exists() else []),3,
       lambda r:not r['reopen']['hidden'],lambda r:r.get('end',{}).get('score')==1 and r['before']['cols']==[])
 check('release right on turn, delayed release, return and exit',read('axes'),42,
       lambda r:all(not any(r[t][:3]) for t in ['turn','released','returned','hub']) and 'error' not in r,
       lambda r:r.get('pressed',[[]])[0]==['right'] and 'returned' in r)
 def safe(r):
  m=r['mode']
  return (r['reopen']['players']==[[17,68+int(m!='switch'),int(m=='miss'),0,int(m!='switch')],[73,0,0,0,0]]
          and r['reopen']['active']==('2' if m=='switch' else '1') and not r['errors'])
 check('late corrections, touch counts and player isolation on reload',read('raceFixed'),10,safe,lambda r:'reopen' in r)
 check('mixed callback exercise has no uncaught page error',read('mixed'),2,
       lambda r:not r['errors'],lambda r:len(r['steps'])==r['cycles'] and not r['aborts'])
 if (root/'settle.json').exists():
  check('16 preserve decided win even on immediate exit',[r for r in read('settle') if r['mode']=='afterWin'],3,
        lambda r:r['cold']['stars'].get('bandejas',0)>0 and r['cold']['coins']>0,
        lambda r:'cold' in r and r['last'][3:5]==[True,True] and r['last'][5]>0)
 else:check('16 decided win after exit',[],3,bool)
try:main()
except (ValueError,KeyError,IndexError,TypeError,OSError) as error:
 print('Missing or malformed observation',error)
 cases.append(dict(test='complete evidence',status='BLOCKED',missing=1))
summary=Counter(r['status'] for r in cases)
print(summary)
for c in cases:
 if c['status']!='PASS':print(c['test'],c.get('violations'),c.get('eligible'),c['missing'])
(root/'results.json').write_text(json.dumps(dict(base='cb5114313fc8811db2dae185b7e0b58c53b890fd',
  initialReport='d1329b19c9e68902fc3b43b926038d1e614b9397',summary=summary,checks=cases),indent=1)+'\n')
sys.exit(2 if any(c['missing'] for c in cases) else int(bool(summary['FAIL'])))
