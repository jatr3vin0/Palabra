from pathlib import Path as P
import sys
num,count=int(sys.argv[1]),int(sys.argv[2])
d=P('qa/%02d'%num)
d.mkdir(exist_ok=True)
(d/'full.mjs').write_text(P('qa/02/full.mjs').read_text().replace('slice(1,2)',f'slice({num-1},{num})').replace('count,25','count,'+str(count)))
(d/'audio-review.py').write_text(P('qa/05/audio-review.py').read_text().replace('g5-',f'g{num}-').replace('g5.wav',f'g{num}.wav').replace('Game-5-',f'Game-{num}-').replace('GAME 05','GAME %02d'%num).replace('len(data)<25',f'len(data)<{count}').replace('len(data)==25',f'len(data)=={count}'))
(d/'passage.mjs').write_text(P('qa/03/passage.mjs').read_text().replace('level of [2]',f'level of [{num-1}]').replace('Game 3 passage',f'Game {num} passage').replace('trails[2].steps',f'trails[{num-1}].steps'))
