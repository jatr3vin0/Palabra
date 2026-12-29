"""Save counts and reduced traces. Missing evidence aborts the report."""
import json,os,subprocess
from pathlib import Path
root=Path(os.environ['OUT'])/'docs/test-evidence-4b/second'
def read(stem):
 return json.loads((root/(stem+'.json')).read_text())
def keep(stem, fields):
 return [{k:r.get(k) for k in fields.split() if k in r} for r in read(stem)]
checks={}
for name in ['learning','catalog','input','rollback','finalRestore','end','chest','gear','rail','railCaption','cues','confirmCues']:
 p=subprocess.run(['node','scripts/inspect/test-4b/repair/check.cjs',name],capture_output=True,text=True)
 checks[name]={'status': 'PASS' if not p.returncode else 'FAIL','message':p.stdout.strip() or next((x for x in p.stderr.splitlines() if 'AssertionError [' in x),'Missing or invalid observations')}
 if name in ('rail','cues') and 'prerequisite missing' in p.stderr: checks[name]['status']='BLOCKED'
 if name!='gear' and checks[name]['status']!='BLOCKED': p.check_returncode()
assert len(read('returns'))==3
assert len(read('railPixels'))==3
def win(stem):
 for r in read(stem):
  yield {k:r[k] for k in ['seed','mode','last','error','halt'] if k in r}|dict(taps=len(r.get('steps',r.get('touch',[]))),
    before=r.get('start',{}).get('rights'),cold={k:v for k,v in r.get('cold',{}).items() if k in ['rights','stars','coins','plays','learn','misses']})
shared=subprocess.run(['bun','scripts/inspect/test-4b/repair/integration.mts'],capture_output=True,text=True)
gates=[s.split(' AssertionError')[0] for s in shared.stderr.splitlines() if ' AssertionError' in s]
assert len(gates)+shared.stdout.count('verified')==18
out=dict(baseline='5699ea27',production=subprocess.check_output(['git','log','-1','--format=%H','--','src/quest'],text=True).strip(),checks=checks,
 unmetReceiptChecks=gates,
 victories={s:list(win(s)) for s in ['settle','settleWide','end']},
 returned=keep('returns','age view seed words presented cold'),
 firstCard=read('lastCard'),sentences={s:keep(s,'seed taps end reopen error halt') for s in ['railPixels','railCaption']},
 hints={s:keep(s,'game l seed steps start end after reopen halt stopped') for s in ['light','wire','wireConfirmed']},
 combinedRestores=keep('finalRestore','i gap amount reopened error'),
 corrections=keep('correction','bad rotate late retry reopen'),
 map=[(r['engine'],r['j'],r['tap'][2]) for r in read('through')],official=read('placement'),
 catalog=read('catalog'))
dest=Path('docs/test-evidence-4b/repair/results.json')
dest.write_text(json.dumps(out,ensure_ascii=False,indent=1)+'\n')
print(checks)
