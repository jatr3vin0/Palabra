"""Add/update the best recorded visible-input result for each game and level.
Call live.py first. Keep all attempts in the index, including failed retries.
"""
import csv,re
from pathlib import Path
report=Path('docs/TEST-REPORT-2.md')
base=Path('docs/test-evidence-2/live')
ratings={'win':4,'defeat':3,'early loss':2,'check':1,'incomplete':0}
symbols={'win':'W','defeat':'L','early loss':'E','check':'?','incomplete':'T'}
chosen={}
for row in csv.DictReader((base/'index.csv').open()):
    key=row['game'],row['level']
    rank=ratings[row['outcome']]
    if key not in chosen or rank>=ratings[chosen[key]['outcome']]:chosen[key]=row
lines=report.read_text().splitlines()
start=next(i for i,s in enumerate(lines) if s.startswith('| Game | Visual |'))
lines[start]='| Game | Visual | 1 · 5 · 10 | Hook and finding across ten levels both ways |'
lines[start+1]='|---|---:|:---:|---|'
for i in range(start+2,start+57):
    game,visual,*prior,notes=(s.strip() for s in lines[i].strip('|').split('|'))
    cells=[]
    for level in '1','5','10':
        r=chosen[game,level]
        label=symbols[r['outcome']]
        if label!='W':label+=r['correct']
        cells.append('['+label+'](test-evidence-2/live/'+r['file']+')')
    lines[i]=f"| {game} | {visual} | {' · '.join(cells)} | {notes} |"
assert len(chosen)==165
report.write_text('\n'.join(lines)+'\n')
