import type { PracticeHost, Word } from './practice.js';

export type ForkResult = 'waiting' | 'correct' | 'wrong' | 'bypass';
export type ForkEffects = {
  speak(spanish: string): void;
  grantShield(): void;
  returnToLantern(): void;
};

export function makeWordFork(target: Word, pictures: Word[], seed: number, host: PracticeHost, effects: ForkEffects) {
  const icons = new Set([target.emoji]);
  const alternatives: Word[] = [];
  for (const picture of pictures) {
    if (!picture.emoji || picture.id === target.id || picture.es === target.es || icons.has(picture.emoji)) continue;
    icons.add(picture.emoji);
    alternatives.push(picture);
    if (alternatives.length === 2) break;
  }
  if (!target.es || !target.emoji || alternatives.length !== 2) return null;
  const correctLane = (seed >>> 0) % 3;
  const options = alternatives.slice();
  options.splice(correctLane,0,target);
  let revealed = false;
  let resolved: ForkResult = 'waiting';

  function show() {
    if (revealed) return;
    revealed = true;
    effects.speak(target.es);
    host.report(target.id,null);
  }
  function replay() {
    if (revealed) effects.speak(target.es);
  }
  function cross(lane: number, bypass = false): ForkResult {
    if (!revealed) return 'waiting';
    if (bypass && (resolved === 'wrong' || resolved === 'waiting')) {
      resolved = 'bypass';
      return resolved;
    }
    if (resolved !== 'waiting' || !Number.isInteger(lane) || lane < 0 || lane >= options.length) return resolved;
    const correct = lane === correctLane;
    resolved = correct ? 'correct' : 'wrong';
    host.report(target.id,correct);
    if (correct) effects.grantShield();
    else effects.returnToLantern();
    return resolved;
  }
  return { target, options, show, replay, cross };
}
