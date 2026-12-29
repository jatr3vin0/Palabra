"""Compare matching diagnostic frames, then review both pictures by eye.
Arguments are the two temporary render paths produced by moments.cjs.
Use FIRST_MISS=1 PENALTY=1 for adivina and parejas in the penalty/ subdirectories.
Paint markers locate events in the recording. They aren't legibility tests.
"""
from pathlib import Path
import csv,json,statistics,shutil,sys
before,after=map(Path,sys.argv[1:3])
evidence=Path('docs/test-evidence-2')
markers={
'adivina':['#ffce84'],'buscaminas':['#ffe79a'],'misiles':['#91f5ff'],'defensor':['#5f9a3c'],
'bloques':['#75ffda'],'bombas':['#ffba63','#74ffd4'],'conecta':['#53ffe4'],
'justa':['#76ffcb','#ff794e','#ffdf88'],'simon':['#ffc865','#65f9ce'],'parejas':['#79f4e1']}
def values(root,game):
    return {r['frame']:r['counts'] for r in json.loads((root/(game+'.json')).read_text())}
def present(d,palette):
    return sum(d.get(k,0) for k in palette)
failed=[]
with (evidence/'focus.csv').open('w') as f:
    writer=csv.writer(f,lineterminator='\n')
    writer.writerow('game policy frames_before frames_after events_before events_after median_strokes_before median_strokes_after examples'.split())
    for game,colors in markers.items():
        path='penalty' if game in ('adivina','parejas') else 'late' if game in ('justa','bombas') else '.'
        if not all((r/path/(game+'.json')).exists() for r in [before,after]):
            print('Missing',game)
            failed.append(game)
            continue
        a,b=[values(r/path,game) for r in (before,after)]
        frames=sorted(a.keys()&b.keys())
        lines=lambda m:statistics.median(m[n]['lines'] for n in frames)
        def hits(m):
            return [n for n in frames if present(m[n],colors)>0]
        selected=[]
        parts=[[color] for color in colors] if game=='simon' else [colors]
        for palette in parts:
            diffs=[n for n in frames if present(b[n],palette)!=present(a[n],palette) and present(b[n],palette)]
            if not diffs:continue
            n=max(diffs,key=lambda n:abs(present(b[n],palette)-present(a[n],palette)))
            selected.append(n)
            for root,sub in [(before,'before'),(after,'after')]:
                name=f'{game}-{n}.jpg'
                shutil.copyfile(root/path/name,evidence/('focus-'+sub)/name)
        if len(selected)!=len(parts) or (game=='defensor' and lines(b)>=lines(a)):failed.append(game)
        row=[game,'error' if path=='penalty' else 'A10' if path=='late' else 'A',len(a),len(b),len(hits(a)),len(hits(b)),lines(a),lines(b),' '.join(map(str,selected))]
        print(*row)
        writer.writerow(row)
if failed:sys.exit('No supporting capture for '+str(failed))
