export const riverBeasts = (level: number) => level === 9 || level === 12;
export function enemyMotion(
  level: number,
  k: "G" | "M" | "B" | "X",
  state: string,
) {
  const attack = state === "strike" || state === "throw",
    run = state === "run";
  if (k === "M")
    return attack
      ? "Jump and Splat"
      : run || state === "patrol"
        ? "Hop"
        : "Wobble";
  if (state === "patrol")
    return riverBeasts(level)
      ? k === "B"
        ? "Hover"
        : "Walk"
      : k === "B"
        ? "Fly_Loop"
        : k === "G"
          ? "Walk"
          : k === "X"
            ? "Scuttle"
            : "Hop";
  if (riverBeasts(level) || k === "G")
    return k === "X"
      ? attack
        ? "Stomp"
        : run
          ? "Charge"
          : "Block"
      : k === "B"
        ? attack
          ? "Breathe Fire"
          : "Hover"
        : attack
          ? state === "throw"
            ? "Throw a Stone"
            : "Stab"
          : run
            ? "Run"
            : "Tease";
  return k === "X"
    ? attack
      ? "Leap"
      : run
        ? "Scuttle"
        : "Rear Up"
    : attack
      ? "Bite"
      : "Fly_Loop";
}
