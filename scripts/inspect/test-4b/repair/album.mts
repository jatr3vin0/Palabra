import assert from 'node:assert/strict'
import { ALL_WORDS, PHRASES } from '../../../../src/quest/words'
import { E, resetEngage } from '../../../../src/quest/engage/state'
import { CFG } from '../../../../src/quest/engage/config'
import { stationWords } from '../../../../src/quest/stations'
import { seen, wx } from '../../../../src/quest/engage/mastery'
import { maybeDrop, setPoolProvider, setRng, collect, craft, openChest, reconcileAlbum } from '../../../../src/quest/engage/rewards'
for(const i of [0,1,2]){
 const ids=stationWords(i).map(w=>w.id)
 const target=ids.at(-1)!
 resetEngage()
 setRng(()=>.01)
 setPoolProvider(()=>[])
 const line=PHRASES[i].id
 assert.equal(maybeDrop(line),null)
 assert(!E().firstDone)
 assert.equal(maybeDrop(target)?.type,'card')
 assert(wx(target).col)
 resetEngage()
 for(const id of ids.slice(0,-1))collect(id,'fixture')
 seen(target)
 setPoolProvider(()=>[target])
 E().ink=CFG.ink.inkPerCard
 if(i===0)assert(craft(target))
 else openChest(i===1?'daily':'first')
 assert.equal(E().setsDone.length,1)
 assert.equal(E().milesTotal,30)
 assert(!craft(target))
 openChest('first')
 assert.equal(E().milesTotal,30)
 seen(line);E().words[line].col=1
 const previous=E().ink
 reconcileAlbum();reconcileAlbum()
 assert.equal(E().ink,previous+CFG.ink.inkPerCard)
 assert(!wx(line).col&&wx(line).pk===1&&wx(target).col)
 assert.equal(E().milesTotal,30)
 assert(ALL_WORDS.some(w=>w.id===target))
}
console.log('Three set sources, duplicate handling, pending first drops and legacy compensation')
