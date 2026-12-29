import {clash} from '../../../src/quest/clash'
import {BY_ID} from '../../../src/quest/words'
const a=await Bun.file('scripts/inspect/test-1/local/pairs.json').json()
const rows=a.map(([d,i,j,x,y])=>[d,i,j,x,y,+clash(BY_ID[x],BY_ID[y])])
console.log(rows.filter(r=>r[0]<1&&!r[5]).length,rows.filter(r=>!r[5]).slice(0,8))
await Bun.write('docs/test-evidence-1/pairs.tsv',['rms\tleft\tright\tleftID\trightID\tblockedByClash',...rows.map(r=>r.join('\t'))].join('\n')+'\n')
