export type Power = 'shield' | 'magnet' | 'speed' | 'star' | 'wings';
export type PowerPickup = { x: number; y: number; kind: Power; taken: boolean };

export function makePowers() {
  let shields = 0;
  const time = { magnet: 0, speed: 0, star: 0, wings: 0 };
  function give(kind: Power) {
    if (kind === 'shield') shields = Math.max(1,shields);
    else time[kind] = kind === 'magnet' ? 12 : kind === 'speed' ? 4 : kind === 'wings' ? 8 : 6;
  }
  function tick(dt: number) {
    time.magnet = Math.max(0,time.magnet-dt);
    time.speed = Math.max(0,time.speed-dt);
    time.star = Math.max(0,time.star-dt);
    time.wings = Math.max(0,time.wings-dt);
  }
  function protectedHit() {
    if (time.star) return true;
    if (!shields) return false;
    shields--;
    return true;
  }
  function reset() {
    shields = 0;
    time.magnet = time.speed = time.star = time.wings = 0;
  }
  return { time, give, tick, protectedHit, reset, hasShield: () => shields > 0 };
}
