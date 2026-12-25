#!/bin/bash
# Every painted sheet, in the order of scenes.txt, gives its good pictures to their words (a later sheet replaces an earlier picture of the same word). $1 = folder with the sheets.
cd "$(dirname "$0")/../.."; ok="entrega,anuncio,nieto,papá,adulto,joven,esposa,esposo,agregar,pensar,quitar,raro,comparar,defensa,la dificultad,ladrón,sacerdote,boda,sufrir,empleo,tú,yo,él,creó,tío,otro,menor,estilo,éxito,serio,tener hambre,quieres,unidad,punto,claro,igual,dividir,seguro,real,leproso,médico,persona,muchas gracias,de nada,disculpe,barato,nos levantamos,llegó,la biblioteca,cara,cena,cuerpo,llegué,dolor"
for s in ${2:-$(grep -v "^#" scripts/pics/scenes.txt | cut -d"|" -f1 | awk "!a[\$0]++")}; do f=$1/$s.png; [ -f "$f" ] || continue; echo "$s $(python3 scripts/pics/cut_sheet.py "$f" "$s" --install --accept "$ok" | grep -v installed | tr '\n' ' ')"; done
# what is made by code wins over the sheets: body parts, the week; then one painting for every form of a word
python3 scripts/pics/body.py "$1" /tmp/body.png --install; python3 scripts/pics/week.py --install /tmp/week.png; python3 scripts/pics/alias.py > /tmp/alias.txt; tail -1 /tmp/alias.txt
