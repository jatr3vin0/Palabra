/**
 * Surprise visitors (spec E2): variable timing (a Poisson-like gap averaging one visitor per ~2.5 game sessions, never less than 1 session
 * apart). They are FOUND by playing, never by checking in at a time. A missed visitor simply reschedules; nothing is punished.
 */
import { CFG } from "./config";
import { E, dayKey, now, saveEngage, seeded, track } from "./state";

export type VisitorId = "mercader" | "tormenta" | "perdido" | "dorada" | "mensajero";
export const VISITORS: VisitorId[] = ["mercader", "tormenta", "perdido", "dorada", "mensajero"];
/** Themed word sets a visitor brings (English glosses matched against the live word list by the UI). */
export const THEME: Record<"tormenta" | "perdido", string[]> = {
  tormenta: ["jacket", "umbrella", "rain", "wind", "cloud", "storm", "cold", "wet", "run", "shelter", "lightning", "thunder"],
  perdido: ["left", "right", "straight", "near", "far", "up", "down", "forward", "back", "road", "turn", "stop"],
};
/** Called at the START of a game session. Returns the visitor to show, or null. */
export function maybeVisitor(t = now()): VisitorId | null {
  const e = E();
  e.nextSurprise--;
  if (e.nextSurprise > 0) { saveEngage(); return null; }
  const r = seeded(`visitor|${dayKey(t)}|${e.sessions}`);
  const id = VISITORS[Math.floor(r() * VISITORS.length)];
  // exponential gap with the configured mean, never below the minimum
  const gap = Math.max(CFG.surprise.minGapSessions, Math.round(-Math.log(1 - r()) * CFG.surprise.meanGapSessions));
  e.nextSurprise = gap;
  e.visitor = { id, seed: Math.floor(r() * 1e9), at: t };
  track("surprise", id, gap);
  saveEngage();
  return id;
}
export function dismissVisitor(): void { E().visitor = null; saveEngage(); }
