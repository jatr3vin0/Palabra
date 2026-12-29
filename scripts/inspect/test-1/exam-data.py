"""Reapply reviewed changes after regenerating the authored + upper-level bank."""
import json
from pathlib import Path
base=Path('src/quest/data')
def read(name):return json.loads((base/name).read_text())
bank=read('exams.json')
examples=read('sentences-best.json')
words={r['es']:r for r in read('vocab5000.json')}
clips=json.loads(Path('public/voice-clips/manifest.json').read_text())['clips']['narrator']
def question(b,i):return bank[b]['items'][i-1]
assert question("A0",27)["es"]=="plato" and "Recoge el plato." in clips
question("A0",27)["say"]="Recoge el plato."
bank['A1']['floors']['reading-item']=2
for i,choices in [(3,['por qué','dónde','cuándo']),(43,['oró','ora','orar']),(45,['se levantan','te levantas','se levanta']),(46,['cuestan','cuesta','cuestión'])]:
 t=question('A1',i)
 assert all(w in clips for w in choices) and t['es']==choices[0]
 t['choices' if 'choices' in t else 'options']=choices
for b,i in [('A2',28),('A2',29),('B1',6),('B2',21),('B2',28),('B2',30),('B2',31)]:
 t=question(b,i)
 s=examples[words[t['es']]['id']]
 assert s['es'] in clips
 t.update(say=s['es'],sentenceEn=s['en'])
 if b=="B2" and i==28:t["en"]="back (of an animal)"
# All three displayed alternatives are meanings. After the choice the key
# is paired with its Spanish form. The other mode retains Spanish spelling.
semantic={
'A2':'''3 factory|station|office
4 safe|narrow|old
5 size|price|age
6 health|hunger|sleep
7 hundreds|dozens|thousands
8 tools|rules|prizes
11 to reveal|to protect|to forget
12 to love|to fear|to miss
13 brand|price|style
15 to eat|to leave|to arrive
16 even|only|except
18 to check|to lose|to set
19 seat|job|coat
21 a call|a letter|a visit
23 knowledge|energy|wealth
25 weak|tall|strong
26 meat|rice|bread
27 tax|discount|limit
32 boy|teacher|dog
33 to grow up|to travel|to leave
35 screen|stage|door
37 laughter|music|sleep''',
'B1':'''2 runners|singers|dancers
4 rows|teams|pairs
5 brief|long|frequent
8 to have lunch|to work|to shop
9 a little bit|a lot|halfway
11 to guide|to invite|to follow
13 to grow|to sell|to cut
14 axis or axle|brake|belt
15 trick|joke|story
18 engine|wheel|brake
20 nonsense|excuses|lies
21 apple trees|pear trees|orange trees
22 a will|a loan|a deal
25 to swim|to row|to fish
26 a walk|a speech|a gift
27 stick|bench|sign
28 stage|balcony|screen
30 witness|client|lawyer
31 brakes|tires|lights
33 fist|elbow|forehead
34 to swallow|to cough|to breathe
36 cotton|silk|wool
38 leather|cloth|paper
40 newspapers|novels|letters''',
'B2':'''2 bracelet|necklace|ring
4 to fine|to warn|to arrest
5 mint|lemon|honey
6 to boil|to freeze|to cool
7 ants|flies|mice
8 to lose weight|to get rest|to quit smoking
9 coin purse|earring|key ring
12 skating|cycling|running
13 washing machine|dishwasher|oven
15 oak|pine|cedar
16 pantry|cellar|fridge
17 to rest|to read|to work
19 mailbox|bus stop|crosswalk
20 relief|sadness|fear
26 lock|handle|hinge
28 back|neck|tail
30 iron|blanket|stove
31 cliff|island|hill
35 to whisper|to sing|to shout
36 traffic lights|headlights|streetlights
37 windshield|mirror|dashboard
39 wire|wood|plastic
40 butter|cheese|yogurt'''
}
for b,rows in semantic.items():
 for row in rows.splitlines():
  n,values=row.split(' ',1)
  t=question(b,int(n))
  key,*others=values.split('|')
  assert len(set([key,*others]))==3 and t['type']=='hear-choose'
  t['meanings']=[key if v==t['es'] else others.pop(0) for v in t['options']]
(base/'exams.json').write_text(json.dumps(bank,ensure_ascii=False,indent=1))
