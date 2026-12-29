import {ALL_WORDS as words,pictureOf,SPELLED} from '../../../src/quest/words'
import {layouts} from '../../../src/quest/pictureLayouts'
import {displayName} from '../../../src/quest/labels'
import {clash} from '../../../src/quest/clash'
import {pieces} from '../../../src/quest/gloss'
import {picAddresses,pictureLabel} from '../../../src/quest/pictos'
import roads from '../../link/road-lines.json'
import assert from 'node:assert/strict'
Object.assign(globalThis,{window:{}})
assert.equal(words.length,5000)
assert.equal(words.filter(w=>w.emoji).length,3938)
assert.equal(words.filter(w=>!w.emoji && w.es===w.en).length,0)
assert.equal(words.filter(w=>w.es!==displayName(w.es)).length,10)
assert.equal(SPELLED.get("carro")!.en,"car")
for(const w of words){
 const layout=w.emoji&&layouts[pictureLabel(w.emoji)]
 if(!layout)continue
 assert.equal(picAddresses(w.emoji).length,1+layout.sources.length)
 for(const src of layout.sources){
  assert.ok(pictureLabel(src))
  assert(!layouts[pictureLabel(src)])
  assert.notEqual(w.emoji.split(':')[1],src.split(':')[1])
  assert(clash(w,words.find(p=>p.emoji===src)!),w.es+' '+pictureLabel(src))
 }
}
const carts=Object.values(roads).flat().filter(t=>/\bcarro\b/i.test(t))
for(const s of carts)assert(pieces(s).some(p=>p.en.includes('cart')&&!p.pic),s)
for(const s of ["El carro no quiere arrancar.","Es ilegal parar el carro ahí.","Su carro resultó con graves daños."])
 assert(pieces(s).some(p=>/\bcar\b/.test(p.en)&&p.pic===pictureOf("carro")),s)
console.log("guards passed",carts.length,"road uses",Object.keys(layouts).length,"layouts")
