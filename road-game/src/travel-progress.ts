const key = 'palabra-camino-journey-v1';

export function clearedStages() {
  try {
    const saved: unknown = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(saved)) return new Set<number>();
    return new Set<number>(saved.filter(value => Number.isInteger(value) && value >= 0 && value < 40));
  } catch { return new Set<number>(); }
}
export function rememberStage(stage: number) {
  if (!Number.isInteger(stage) || stage < 0 || stage >= 40) return;
  const cleared = clearedStages();
  cleared.add(stage);
  try { localStorage.setItem(key,JSON.stringify([...cleared])); }
  catch { /* Progress is optional in storage-restricted embeds. */ }
}
export function openStage(cleared: Set<number>) {
  let stage = 0;
  while (stage < 40 && cleared.has(stage)) stage++;
  return stage;
}
