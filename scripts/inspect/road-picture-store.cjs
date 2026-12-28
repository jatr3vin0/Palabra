// Store-only Bun inspectors have no DOM. Simulate the checked-tile boundary,
// while checking the real inventory and URL. true-pictures tests the browser.
module.exports=function(){
 const {mock}=require('bun:test')
 const pics=require('../../src/quest/pictos')
 const ready=new Set(),urls=new Set()
 function load(e){
  if(!pics.isPic(e))return true
  if(!pics.pictureLabel(e))throw Error('No painting for '+e)
  const old=globalThis.window
  globalThis.window={}
  try{urls.add(pics.sheetUrl(e.split(':')[1]).split('?')[0])}
  finally{if(old)globalThis.window=old;else delete globalThis.window}
  ready.add(e);return true
 }
 mock.module('../../src/quest/pictos',()=>({...pics,picWanted:load,picHere:e=>ready.has(e),picReady:load,warmPics:list=>list.forEach(load)}))
 return urls
}
