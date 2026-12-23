const key = 'palabra-camino-journey-v1';

export function clearedStages() {
  try {
    const saved          = JSON.parse(localStorage.getItem(key) ?? '[]');
    if (!Array.isArray(saved)) return new Set        ();
    return new Set        (saved.filter(value => Number.isInteger(value) && value >= 0 && value < 40));
  } catch { return new Set        (); }
}
export function rememberStage(stage        ) {
  if (!Number.isInteger(stage) || stage < 0 || stage >= 40) return;
  const cleared = clearedStages();
  cleared.add(stage);
  try { localStorage.setItem(key,JSON.stringify([...cleared])); }
  catch { /* Progress is optional in storage-restricted embeds. */ }
}
export function openStage(cleared             ) {
  let stage = 0;
  while (stage < 40 && cleared.has(stage)) stage++;
  return stage;
}
