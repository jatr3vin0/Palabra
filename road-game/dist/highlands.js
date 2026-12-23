import { random } from './level.js';
                                                  

                                              
const contours                              = {
  13:[[0,23,53,75,46,19,-7,-33,-16,0],[0,-21,13,45,66,41,9,-20,-42,-17],[0,34,61,34,7,-20,9,37,58,28]],
  14:[[0,-29,-53,-86,-114,-141,-168,-196,-223,-250],[-250,-285,-323,-357,-385,-412,-439,-468,-496,-524],[-524,-490,-455,-431,-397,-369,-345,-319,-345,-374]],
  15:[[0,-24,-51,-80,-115,-142,-174,-200,-231,-258],[-258,-258,-226,-201,-169,-142,-176,-213,-248,-284],[-284,-309,-337,-368,-397,-432,-450,-485,-500,-524]],
  16:[[0,21,45,23,-8,-35,-62,-38,-23,0],[0,-21,-49,-19,19,47,74,46,16,-14],[0,-19,-44,-70,-48,-24,-50,-71,-42,-16]],
  18:[[0,-26,-57,-31,0,-23,-59,-84,-55,-25],[0,19,-7,-34,-65,-88,-60,-34,-8,0],[0,-32,-53,-82,-52,-27,-49,-71,-42,-15]],
};
const vaults                            = {13:[10,35,61],14:[13,38,67],15:[12,36,65],16:[17,39,68],18:[12,31,69]};
export function makeHighland(stretch          , seed        )        {
  const choose=random(seed ^ (stretch*66361));
  const platforms                    =[];
  const coins                =[];
  const crates                 =[];
  const hazards                  =[];
  const lamps                =[];
  const lifts                             =[];
  const levers                              =[];
  const crumble                               =[];
  const powers                              =[];
  const isHigh=stretch===14 || stretch===15;
  let prior=0, lastY=709;
  for(let bank=0;bank<8;bank++){
    const shape=contours[stretch][bank%3];
    const baseline=isHigh ? prior - shape[0] : 0;
    for(let bay=0;bay<10;bay++){
      const index=bank*10+bay,x=index*690;
      const raw=baseline+shape[bay];
      const y=709+(bay===0&&!isHigh?0:raw);
      if(bay===0) lamps.push({x:x+106,y});
      if(bay===9){prior=raw;lastY=y;}
      const special=vaults[stretch].includes(index);
      const crank=(stretch===14||stretch===18) && bay===(bank%2===0?4:7);
      const enemy=stretch===13 && (bay===2||bay===7) ? 2 :
        stretch===14 && (bay===3 || bank>2&&bay===8) ? 3 :
        stretch===16 && (bay===3||bay===7) ? 2 : -1;
      const gap=enemy>=0 || bay===0 || bay===9 || bay%3===0 ? 0 : 63+Math.floor(choose()*33);
      platforms.push({x,end:x+690-gap,y,section:Math.min(6,bank),extra:false});
      for (let j=0;j<4;j++) coins.push({x:x+95+j*45,y:y-41-j%2*7,kind:0,taken:false});
      if(gap) for(let j=0;j<3;j++)coins.push({x:x+653-gap+j*(gap/2+31),y:y-(j===1?105:60),kind:0,taken:false});
      if(enemy>=0&&!special)hazards.push({x:x+376,y,type:enemy,phase:choose()*3.8,dead:false});
      if(special || crank || stretch===15&&bay===5 || stretch===13&&bay===4){
        const step         ={x:x+161,end:x+292,y:y-82,section:Math.min(6,bank),extra:true};
        const upper         ={x:x+316,end:x+529,y:y-167,section:Math.min(6,bank),extra:true};
        platforms.push(step,upper);
        if(stretch===15){
          upper.mechanism='crumble';
          crumble.push({platform:upper,clock:-1});
        } else if(crank) {
          step.mechanism='lift';
          lifts.push({platform:step,lower:y-36,travel:126,phase:choose()*.7});
          if(stretch===18){
            const paired         ={x:x+354,end:x+482,y:y-36,section:Math.min(6,bank),extra:true,mechanism:'lift'};
            platforms.push(paired);
            lifts.push({platform:paired,lower:y-36,travel:126,phase:lifts.at(-1) .phase+Math.PI});
          }
        }
        if(stretch===18 && crank && bank%2===1 || stretch===13 && bay===4 && bank%2===0) {
          const bridge         ={x:x+533,end:x+665,y:y-146,section:Math.min(6,bank),extra:true,enabled:false,mechanism:'bridge'};
          platforms.push(bridge);
          levers.push({x:x+437,y:y-167,bridge,on:false});
          coins.push({x:x+626,y:y-188,kind:0,taken:false});
        }
        if(special){
          crates.push({x:x+408,y:y-167,style:2,broken:false});
          coins.push({x:x+408,y:y-223,kind:1,taken:false});
        } else coins.push({x:x+449,y:y-209,kind:0,taken:false});
      } else if(bay===4){
        crates.push({x:x+469,y,style:1,broken:false});
      }
    }
  }
  if(stretch===16){
    const start=55200,y=lastY;
    platforms.push({x:start,end:start+4100,y,section:6,extra:false});
    lamps.push({x:start+326,y});
    return {platforms,coins,crates,hazards,lamps,lifts,levers,crumble,powers,finish:start+3740,
      arena:{from:start+521,to:start+1245,y,lanes:[start+618,start+826,start+1034]}};
  }
  return {platforms,coins,crates,hazards,lamps,lifts,levers,crumble,powers,finish:54880};
}
