                             
                                                
                              
                                                       
                
               
               
             
                      
  
                                                                                              
                                                                                          

const rounds           = ['wave','ember','sweep'];
const activeFor = [0.55,0.60,0.62];

export function makeEncounter(seed        , effect                                 ) {
  let stateSeed = seed >>> 0;
  function roll() {
    stateSeed = (Math.imul(stateSeed,1664525)+1013904223) >>> 0;
    return stateSeed / 4294967296;
  }
  const start = Math.floor(roll()*3);
  const state                 = {
    phase:'warning',round:0,time:0,move:rounds[0],lane:start        ,canCounter:false,
  };
  let armed = true;
  let counterHeld = false;
  let started = false;
  const warning = () => Math.max(.88,1.08-state.round*.08);
  function nextRound() {
    state.phase = 'warning';
    state.time = 0;
    state.canCounter = false;
    state.lane = ((start + state.round + Math.floor(roll()*2))%3)        ;
    state.move = rounds[state.round];
    armed = true;
    effect('warn');
  }
  function step(dt        , input                ) {
    if (state.phase === 'complete') return;
    if (!started) { started = true; effect('warn'); }
    const edge = input.counter && !counterHeld;
    counterHeld = input.counter;
    state.time += dt;
    if (state.phase === 'warning' && state.time >= warning()) {
      state.time -= warning();
      state.phase = 'attack';
      effect('attack');
    }
    if (state.phase === 'attack') {
      const endangered = state.move === 'wave' ? input.height < .52 :
        state.move === 'ember' ? input.lane === state.lane && input.height < .91 :
        input.lane !== state.lane && input.height < .6;
      if (endangered && armed && state.time < .36) {
        armed = false;
        effect(input.guard ? 'guard' : 'hit');
      }
      if (state.time >= activeFor[state.round]) {
        state.phase = 'opening';
        state.time = 0;
        state.canCounter = true;
      }
    } else if (state.phase === 'opening') {
      if (edge && input.lane === state.lane) {
        state.round++;
        state.canCounter = false;
        effect('counter');
        if (state.round === rounds.length) {
          state.phase = 'complete';
          effect('complete');
        } else nextRound();
      } else if (state.time > 1.55) {
        nextRound();
      }
    }
  }
  return { state, step };
}
