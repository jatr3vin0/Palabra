/** Types of the generated path bundle (`bash scripts/build-paths.sh`). Source: branch `path-doors`, road-game/camino/host.ts. */
export type PathWord = { id: string; es: string; en: string; emoji: string };
export type PortalOption = { right: boolean; ready?(): boolean; paint(c: CanvasRenderingContext2D, x: number, y: number, size: number): void };
export type PortalGate = { es: string; fresh: boolean; written: boolean; options: PortalOption[]; answer(right: boolean): void };
export type PathHost = {
  nextWords(n: number): PathWord[];
  report(id: string, outcome: boolean | null, assisted?: boolean): void;
  knows?(es: string): boolean;
  gate?(): PortalGate | null;
  firstGate?(): boolean;
  leave?(): void;
  speak(es: string): void;
  sfx(name: string): void;
};
export type PathConfig = {
  stretch: number; seed: number; difficulty: number; beginner?: boolean; fromEs: string; toEs: string; toLandscape: string; isBoss: boolean;
  help: { lives: number; shield: number; revive: number; hints: number; enemySlow: number; coinBonus: number };
  hero: { stage: number; gender: "boy" | "girl"; sprite?: HTMLImageElement | null };
  /** the page shows its own buttons over the bottom of the path */ pads?: boolean;
  host: PathHost;
};
export type PathResult = { win: boolean; stars: 0 | 1 | 2 | 3; coins: number; shards: number; deaths: number; seconds: number; wordsHeard: string[] };
export type PathState = {
  lives: number; maxLives: number; progress: number; coins: number; shards: number; task: number; tasks: number;
  /** Tasks at which a portal opens. */ portals: number[];
  portal: boolean; /** the path stands still until the player moves */ waiting: boolean; /** a word card is open */ cards: boolean; /** the path draws its own button row */ row: boolean;
};
export type PathRun = {
  start(): void; pause(): void; resume(): void; destroy(): void; setScale(cssPixelsPerLogical: number): void;
  input: { setLeft(v: boolean): void; setRight(v: boolean): void; setJump(v: boolean): void; setDown(v: boolean): void };
  state(): PathState; solvePortal(): number | null; /** test hook */ debug(): any;
};
export function createRoadGame(canvas: HTMLCanvasElement, cfg: PathConfig, onDone: (r: PathResult) => void): PathRun;
export function pathWords(n: number): string[];
export const STRINGS: string[];
