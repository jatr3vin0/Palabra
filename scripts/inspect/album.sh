# album.sh : all 55 games x 10 levels, both ways (550 x 2 photos in $S/lv), then contact sheets $S/alb_<o>_<level>.png
# S = an empty folder for the photos, QUEST_URL = where the built game is served
HERE=$(cd "$(dirname "$0")" && pwd); export S=${S:-/tmp/palabra-album} QUEST_URL=${QUEST_URL:-http://127.0.0.1:8150/} NODE_PATH=${NODE_PATH:-$(npm root -g)}; mkdir -p $S/lv; cd $S; export W=2600 N=10; rm -f $S/album.done $S/album.log
ids=$(python3 -c "import json;print(*[k for k in json.load(open('$HERE/../../src/quest/data/gameart.json'))])")
ids=${GAMES:-$ids}
echo $ids | wc -w
for o in l p; do printf '%s\n' $ids | xargs -P ${1:-3} -I{} timeout 170 node $HERE/level.cjs {} $o 1 2 3 4 5 6 7 8 9 10 >> $S/album.log 2>&1
python3 - $o "$ids" <<'P'
import sys,os
from PIL import Image,ImageDraw
o,ids=sys.argv[1:3];S=os.environ['S'];ids=ids.split();w,h,c=(296,129,7) if o=='l' else (157,300,14)
for l in range(1,11):
    im=Image.new('RGB',(w*c,h*((len(ids)+c-1)//c)))
    for i,x in enumerate(ids):
        p=f'{S}/lv/{x}_{o}_{l}.png'
        if os.path.exists(p): im.paste(Image.open(p).convert('RGB').resize((w,h),Image.LANCZOS),(i%c*w,i//c*h))
        ImageDraw.Draw(im).text((i%c*w+3,i//c*h+h-12),x,fill='white',stroke_width=2,stroke_fill='black')
    im.save(f'{S}/alb_{o}_{l}.png')
P
done; touch $S/album.done
