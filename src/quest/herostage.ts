/** The hero's 10 visual stages: 1 rags → 2 white robe → 3..10 = armor tiers 1..8 (the average tier of the six pieces). Pure, no imports. */
export const HERO_STAGES = [
  { es: "Harapos y descalzo", en: "Rags & barefoot" },
  { es: "Túnica blanca de la fe", en: "White robe of faith" },
  { es: "Nivel de madera", en: "Wooden tier" },
  { es: "Defensor de bronce", en: "Bronze defender" },
  { es: "Vanguardia de hierro", en: "Iron vanguard" },
  { es: "Caballero de acero", en: "Steel knight" },
  { es: "Caballero de la Palabra", en: "Knight of the Word" },
  { es: "Campeón santo", en: "Holy champion" },
  { es: "Armadura de oro de Dios", en: "Golden Armor of God" },
  { es: "Armadura celestial divina", en: "Divine celestial armor" },
] as const;
const PIECES = ["belt", "shoes", "breastplate", "shield", "helmet", "sword"];
/** 1..10. `stage`: 0 rags, 1+ robe. Any armor jumps to at least stage 3 (wood); more tiers across the set climb to 10. */
export function heroStageOf(stage: number, gear: Record<string, number>): number {
  if (stage < 1) return 1;
  const sum = PIECES.reduce((a, k) => a + (gear[k] ?? 0), 0);
  if (sum <= 0) return 2;
  return 2 + Math.max(1, Math.min(8, Math.round(sum / 6)));
}
export const stageLine = (n: number): string => `Etapa ${n}: ${HERO_STAGES[n - 1].es}.`;
