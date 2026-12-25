#!/bin/bash
# Every painted sheet, in the order of scenes.txt, gives its good pictures to their words (a later sheet replaces an earlier picture of the same word). $1 = folder with the sheets.
cd "$(dirname "$0")/../.."; ok="leproso,médico,persona,muchas gracias,de nada,disculpe,barato,nos levantamos,llegó,la biblioteca,cara,cena,cuerpo,llegué,dolor"
for s in ${2:-$(grep -v "^#" scripts/pics/scenes.txt | cut -d"|" -f1 | awk "!a[\$0]++")}; do f=$1/$s.png; [ -f "$f" ] || continue; echo "$s $(python3 scripts/pics/cut_sheet.py "$f" "$s" --install --accept "$ok" | grep -v installed | tr '\n' ' ')"; done
