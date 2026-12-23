import {readFileSync} from 'node:fs';
import assert from 'node:assert/strict';
const script=readFileSync(new URL('../Palabra-Aventura.html',import.meta.url),'utf8').split('<script type="module">')[1].split('</script>')[0];
const env={location:{hash:"",search:""},Option:class{},window:{},document:{querySelector:()=>({getContext:()=>({setTransform(){}})}),getElementById:()=>({add(){}})},innerWidth:900,innerHeight:450,devicePixelRatio:1,requestAnimationFrame(){}};
new Function(...Object.keys(env),'assert',script+`
const jumps={3:[480,708,947],5:[509,700,909],7:[512,942],8:[484,933],11:[725],13:[601],14:[510,874,1130],16:[551,977],17:[505,699,840,980],19:[655,763],21:[507,953],23:[566,765,963],24:[556],25:[592,901,1212],30:[695,978],31:[528],33:[467,703],35:[626,1024]};

const all=campaign.groups.flat();
assert.deepEqual(all.filter(e=>e.kind===6).map(e=>e.row[0]),['puente']);
for(const g of campaign.groups){
 assert.ok(new Set(g.map(e=>e.kind)).size>=10);
 for(let i=1;i<g.length;i++)assert.notEqual(g[i].kind,g[i-1].kind);
}
let count=0;
for(let k=-2;k<40;k++){
 routes.value=String(k);mode='intro';keys.clear();start();
 for(let j=0;j<total();j++){
  assert.equal(slot,j);
  const n=index;
  let route=[...(jumps[n]||[])],bug=false,jumped=false;
  keys.clear();keys.add('right');
  for(let t=0;t<2600&&slot===j&&active;t++){
   if(bonus){
    keys.clear();
    if(depth()){
     if(progress+1-z<.29&&air===0)press('jump');
     if(mark(progress).toLowerCase()==='f')keys.add('use');
    }else{
     const dx=stepX(progress+1)-lane-100;
     if(Math.abs(dx)>3)keys.add(dx>0?'right':'left');
     if(!air)press('jump');
    }
    update();continue;
   }
   const x=hero.x;
   keys.add('right');
   if(!picked){
     const dest=options[answer()];
     if(n===32){
      if(near()===0&&dial!==entry().number)use();
      if(near()===1)use();
     }else{
      if(aerial.has(n)&&!jumped&&x>dest-92){press('jump');jumped=true;}
      if(!aerial.has(n)&&Math.abs(x-dest)<35)use();
     }
   }else if(n===2&&carry&&x>490)use();
   if(n===8&&x>702&&x<923&&aboard)keys.delete('right');
   if(picked&&!solved){
    if(n===26&&x>705&&hero.floor)press('jump');
    if(n===27&&Math.abs(x-friends[task])<70&&!thrown)use();
    if(n===28&&x>642&&!thrown)use();
    if(n===29&&x>731)keys.delete('right');
    if(n===32){
     if(x>629&&lift<1.52)keys.delete('right');
     if(lift>1.52&&aboard)press('jump');
    }
    if(n===33&&x>887&&hero.floor)use();
    if(n===34&&x>723&&Math.abs(birdHeight(age-power)-310)<43)use();
    if(n===36&&x>478&&(age-power)%3>1.50)keys.delete('right');
    if(n===38&&x>733)keys.add('use');
    if(n===39&&Math.abs(x-friends[task])<72)use();
   }
   if(x>=route[0]){press('jump');route.shift()}
   if(beetles.includes(n)&&!bug&&hero.floor&&bugX()-x<113){press('jump');bug=true}
   update();if(lives!==3||mode==='lost')break;
  }
  if(slot===j&&mode!=='win'){throw Error('stuck '+[k,j,n,hero.x,hero.y,picked,solved,lives,bonus,progress,lane,rise,markSafe(),answer(),row()[0],task,charge,lift].join(' '));}
  if(k>=0)count++;
 }
 assert.equal(mode,'win');assert.equal(correct,total());assert.equal(lives,3);
 assert.equal(report.filter(r=>r.answer===true).length,total());
 assert.equal(report.filter(r=>r.answer===null).length,total());
 for(slot=0;slot<total();slot++){
   index=entry()?.kind??slot;lives=3;setup();choose(1-answer());
   assert.equal(picked,false);assert.equal(lives,index===22?2:3);
   assert.equal(report.at(-1).answer,false);choose(answer());assert.equal(picked,true);
 }
}
function markSafe(){return bonus?mark(progress):'-'}
assert.equal(count,976);console.log('40 decks + 2 samples, 976 correct routes and wrong choices, 200 interludes');
`)(...Object.values(env),assert);
