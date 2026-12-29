// Diagnostic alternate input strategy for games with no pick() call.
// Switch the contract's D (wrong-control) policy on during just the selected
// question, using the game's controls. Keep the recover assertions unchanged.
module.exports=function miss(play,last=false){
 const source=play.toString();
 const start='const blind = test === "C",',mark='const state = debug();';
 const pos=last?'c.goal - 1':'2';
 if(!source.includes(start)||!source.includes(mark))throw Error('Review contract');
 return eval('('+source.replace(start,'const blind = test === "C"; let ')
    .replace(mark,mark+'if(test==="recover")wrong=c.progress==='+pos+'&&!c.wrong;')+')');
};
