"""Reviewer's baseline judgments. Ordering follows the contact sheets.
Visual grade copied from the original review to keep the two in sync.
"""
from pathlib import Path
import re,csv
# Fun, integration, controls, clarity, variety, fairness, payoff, ending, animation
raw="""carriles 13 12 9 9 9 8 4 4 4
invasores 12 12 8 8 8 8 4 4 4
simon 9 14 8 5 5 7 3 3 3
zona 12 12 7 7 8 6 4 4 4
aventura 13 14 6 7 9 6 4 5 4
bloques 10 9 7 6 6 6 4 3 4
columnas 11 10 8 7 7 7 4 3 4
pildoras 12 10 8 7 7 7 4 4 4
gemas 12 10 8 7 8 7 4 4 4
burbujas 13 12 9 8 8 8 5 4 4
vuelo 12 13 7 8 8 7 4 4 4
escalada 12 12 8 8 8 8 4 4 4
ahorcado 12 14 9 9 7 8 4 4 4
adivina 8 12 6 4 6 5 3 3 3
crucigrama 11 14 8 7 7 7 4 3 4
deletrea 11 14 9 8 7 8 4 4 4
parejas 10 14 8 5 6 6 3 3 3
conecta 10 12 7 6 6 7 3 3 3
bandejas 13 14 9 8 8 8 5 4 5
frases 13 15 9 8 8 8 5 4 5
carrera 13 12 9 9 8 8 4 4 4
barriles 12 12 7 7 8 7 4 4 4
tuberias 12 12 8 8 8 8 4 4 4
comando 13 12 8 7 8 7 4 5 4
piramide 11 12 7 6 8 7 4 4 4
justa 10 11 6 6 7 6 3 4 4
excava 12 12 8 7 9 8 4 4 4
hamburguesa 12 12 7 7 8 8 4 4 4
arcoiris 12 12 7 6 8 7 4 4 4
pompas 12 11 8 7 8 8 4 4 4
nieve 12 11 8 7 8 7 4 4 4
selva 12 12 6 7 8 6 4 4 3
empuja 13 12 8 6 9 7 4 4 4
piedras 14 15 10 10 9 9 5 4 5
honda 14 13 9 9 8 8 5 5 4
ladrillos 14 13 9 9 9 8 5 5 5
buscaminas 9 10 7 5 6 6 3 3 3
bombas 11 11 5 5 8 5 3 4 4
flipper 14 12 9 9 8 8 5 5 5
misiles 9 11 6 5 6 5 3 4 4
laberinto 12 12 8 8 9 8 4 4 4
calle 12 13 8 8 8 7 4 4 4
serpiente 13 13 7 8 8 7 4 4 4
comecocos 13 12 8 8 9 8 4 4 4
defensor 10 12 5 5 7 5 4 4 2
aviones 13 13 9 8 8 8 4 4 4
capsulas 12 13 7 7 8 6 4 4 4
modulo 12 12 7 7 8 7 4 4 4
campanas 12 13 8 7 8 8 4 4 4
rayo 11 12 8 7 7 7 4 4 4
tunel 13 12 8 7 9 8 4 4 4
ciempies 12 11 8 7 7 7 4 4 4
meteoros 13 12 8 7 8 8 4 4 4
neon 12 12 8 7 8 8 4 4 4
escuadron 13 12 8 8 8 8 4 5 4"""
visual=dict(re.findall(r'^\| (\w+) \| (\d+) \|',Path('docs/TEST-REPORT-2.md').read_text(),re.M))
out=[]
for line in raw.splitlines():
    game,*scores=line.split()
    values=list(map(int,scores))
    values.insert(3,int(visual[game]))
    assert len(values)==10 and all(0<=v<=limit for v,limit in zip(values,[15,15,10,10,10,10,10,5,5,5]))
    out.append([game,sum(values),*values])
assert len(out)==len(visual)==55
out.sort(key=lambda r:(r[1],r[0]))
with open('docs/test-evidence-2/grades.csv','w') as f:
    w=csv.writer(f,lineterminator='\n')
    w.writerow('game total enjoyment spanish control visual clarity variety fairness rewards ending sound_animation'.split())
    w.writerows(out)
for r in out[:12]+out[-6:]:print(*r[:2])
