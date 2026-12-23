import { FORK, forkLane } from './hedges.js';
import { makeWordFork } from './word-fork.js';
import type { PracticeHost, Word } from './practice.js';
import type { makeTrail } from './trail.js';

type Trail = ReturnType<typeof makeTrail>;
type Hooks = {
  sign(word: Word): void;
  hideSign(): void;
  prize(): void;
  fallen(): void;
  bypass(): void;
};
export function attachGateFork(trail: Trail, word: Word, deck: Word[], seed: number, host: PracticeHost, hooks: Hooks) {
  let phase: 'ready' | 'prompt' | 'correct' | 'wrong' | 'bypass' | 'done' = 'ready';
  let resolvedLane = -1;
  const logic = makeWordFork(word,deck,seed,host,{
    speak: () => hooks.sign(word),
    grantShield: () => {},
    returnToLantern: () => {},
  });
  if (!logic) return null;
  const options = logic.options.map(option => option.emoji);
  function step() {
    const s = trail.state;
    if (phase === 'ready' && s.z >= FORK.sign) {
      phase = 'prompt';
      s.checkpoint = FORK.lamp;
      logic.show();
    }
    if (phase === 'prompt' && s.z >= FORK.choose && !s.falling) {
      resolvedLane = forkLane(s.x);
      phase = logic.cross(resolvedLane) === 'correct' ? 'correct' : 'wrong';
      hooks.hideSign();
    }
    if (phase === 'correct' || phase === 'wrong') {
      s.x = (resolvedLane-1)*2.2;
      s.vx = 0;
      if (s.z < FORK.end) return;
      if (phase === 'wrong') {
        phase = 'bypass';
        trail.loseAtLantern(FORK.lamp);
        if (!s.done) hooks.fallen();
      } else {
        phase = 'done';
        s.bubble = 1;
        hooks.prize();
      }
    } else if (phase === 'bypass' && s.z >= FORK.choose && !s.falling) {
      logic.cross(1,true);
      phase = 'done';
      hooks.bypass();
    }
  }
  function art() {
    return { options, bypass: phase === 'bypass', lostLane: phase === 'wrong' ? resolvedLane : -1 };
  }
  return { step, art };
}
