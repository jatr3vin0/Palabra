import type {PortalGate} from './portal.ts'
export type Word = { id: string; es: string; en: string; emoji: string };
export type Outcome = boolean | null;
export type PracticeHost = {
  nextWords(n: number): Word[];
  /** assisted: a hint was used, so the answer proves nothing. */
  report(id: string, outcome: Outcome, assisted?: boolean): void;
  /** Optional: the player already knows this word, so its teaching card is skipped. */
  knows?(es: string): boolean;
  /** Optional: one word of the host's own list for the portal at the end of a section. null = no portal this time. */
  gate?(): PortalGate | null;
  /** Optional: leave the path. Word cards then show a way out, because they cover the page's own button. */
  leave?(): void;
  /** Optional: true once, for the very first portal the player ever meets. */
  firstGate?(): boolean;
};
