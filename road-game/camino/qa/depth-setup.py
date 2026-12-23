from pathlib import Path as P
import sys
n,count=map(int,sys.argv[1:3])
name=sys.argv[3]
for f in ['profiles','timing','contacts','words']:
 s=P(f'qa/12/{f}.mjs').read_text().replace('rampart',name).replace('paths/11',f'paths/{n-1}').replace('logs/12',f'logs/{n}').replace('===24,',f'==={count},').replace('!==24)',f'!=={count})')
 P(f'qa/{n}/{f}.mjs').write_text(s)
