"""Build a replay list from the index, without providing the player with any
of the earlier trace, route, internal state, timing or answer metadata."""
import json,csv,sys
from pathlib import Path
base=Path('docs/test-evidence-2/live')
done=set()
attempted={}
for r in csv.DictReader((base/'index.csv').open()):
    key=(r['game'],int(r['level']))
    if r['outcome'] in ('win','defeat'):done.add(key)
    attempted[key]=int(r['width'])
jobs=[]
for (game,level),width in attempted.items():
    if (game,level) in done:continue
    if sys.argv[1:] and game not in sys.argv[1:]:continue
    jobs.append(dict(id=game,l=level,size=0 if width==741 else 1))
print(json.dumps(jobs))
