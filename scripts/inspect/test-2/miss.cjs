// Diagnostic alternate input strategy for games with no pick() call.
// Switch the contract's D (wrong-control) policy on during just the selected
// question, using the game's controls. Keep the recover assertions unchanged.
module.exports=function miss(play,last=false){
 let source=play.toString();
 const start='const blind = test === "C",',mark='const state = debug();';
 let pos=last?'c.goal - 1':'2';
 if(process.env.ALTERNATIVE){
  // With one pair left no mismatch is possible. Use a turn with two
  // remaining choices. Never ask for a cable already paid on this board.
  pos=last?'c.goal - 2':'1';
  const old='(request + 1) % route.length';
  if(!source.includes(old))throw Error('Review Conecta controls');
  source=source.replace(old,'paid.findIndex((p,i)=>!p&&i!==request)');
 }
 if(!source.includes(start)||!source.includes(mark))throw Error('Review contract');
 return eval('('+source.replace(start,'const blind = test === "C"; let ')
    .replace(mark,mark+'if(test==="recover")wrong=c.progress==='+pos+'&&!c.wrong;')+')');
};
