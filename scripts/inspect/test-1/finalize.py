"""Adjudicate the ledger after full-size and numeric follow-ups. Keep original blind transcription."""
import csv,collections
from pathlib import Path
E=Path('docs/test-evidence-1')
R=list(csv.DictReader(open(E/'pictures.tsv'),delimiter='\t'))
def grade(n,g,t=''):
 w=R[n-1];w.update(grade=g,concern_or_replacement=t or w['concern_or_replacement'])
grade(76,'B','Moon resolves the direction of the action only on close inspection')
grade(291,'B','Looks like peas when small. Show flat broad beans and specify fava bean')
grade(333,'B','Uniform and rope clear on enlargement. More boat context at small size')
grade(371,'C')
grade(1636,'C')
grade(1757,'C')
grade(1853,'C','Fifth girl behind four others, passing a finish line. Mark the order with positions rather than shirt numbers')
grade(2211,'C')
grade(1533,'D','Show clearly brown hair beside black and blond hair for castaño. Reserve this nut for castaña')
grade(2136,'D','Show exactly twelve separate eggs in two clearly visible rows of six')
grade(2680,'C','Move 100 below a fully visible ten by ten array. Do not cover any dots')
grade(1870,'C','Fifth boy behind four others crossing a finish line. Mark each position in sequence')
grade(3028,'B','Correct hand but writing is more salient than handedness')
grade(1499,'C','Two identical scoops next to one same-size scoop. Keep cone size constant')
grade(3402,'B','Looks like the total on a receipt. Make invoice heading salient')
grade(184,'B','Underline visible only at larger size')
grade(761,'B','Blind sequence erratum. Wrestling can also mean fighting')
grade(762,'B','Blind sequence erratum. Tooth is easier than molar')
grade(763,'B','Blind sequence erratum. One figure for person')
grade(764,'B','Blind sequence erratum. Sled competes with sliding')
grade(765,'B','Blind sequence erratum. Tug of war used for conflict')
pairs=list(csv.DictReader(open(E/'pairs.tsv'),delimiter='\t'))
groups={i:{i} for i in range(1,len(R)+1)}
for r in pairs:
 if float(r['rms'])>=1:continue
 g=groups[int(r['left'])]|groups[int(r['right'])]
 for i in g:groups[i]=g
for i,g in groups.items():
 R[i-1]['visualGroup']=min(g)
 R[i-1]['worstInGroup']=max(R[j-1]['grade'] for j in g)
with open(E/'pictures.tsv','w') as f:
 wr=csv.DictWriter(f,fieldnames=list(R[0]),delimiter='\t',lineterminator='\n');wr.writeheader();wr.writerows(R)
print(collections.Counter(r['grade'] for r in R),collections.Counter(r['worstInGroup'] for r in R if r['visualGroup']==int(r['tile'])),sum(len(g)>1 for i,g in groups.items() if i==min(g)))
