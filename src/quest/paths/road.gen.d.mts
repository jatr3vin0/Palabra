/** Types of the generated path bundle (`bash scripts/build-paths.sh`). Source: branch `path-doors`, road-game/camino/host.ts. */
export type PathWord = { id: string; es: string; en: string; emoji: string };
export type PortalOption = { label?: string; day?: boolean; right: boolean; ready?(): boolean; failed?(): boolean; paint(c: CanvasRenderingContext2D, x: number, y: number, size: number): void };
export type PortalGate = { id?: string; es: string; fresh: boolean; written: boolean; options: PortalOption[]; answer(right: boolean): void };
/** word: the Spanish word being played · task: what to do now · call: urgent, now · near: the name of a thing beside the hero */
export type Say = "word" | "task" | "call" | "near";
export type PathHost = {
  runs?: string[][];
  /** he has come to a campfire: true = he knows his words and may go on from here next time */ camp?(n: number, seconds: number): boolean;
  nextWords(n: number): PathWord[];
  report(id: string, outcome: boolean | null, assisted?: boolean): void;
  introduce?(es: string): void;
  stripChanged?(): void;
  practice?(id: string, correct: boolean, assisted: boolean): void;
  recall?(words: string[], weakest: boolean): PortalGate[];
  pair?(es: string, other: string, met: string[]): PortalOption[];
  knows?(es: string): boolean;
  gate?(): PortalGate | null;
  /** the whole portal: several gates in one flight. `met` = the road's words played since the last portal */ gates?(met: string[]): PortalGate[];
  firstGate?(): boolean;
  leave?(): void;
  speak(es: string, how?: Say, done?: () => void, current?: () => boolean): void;
  /** is there a recording of this exact line? only such lines are written on the screen */ voiced?(es: string): boolean;
  /** the page shows the instructions itself, piece by piece with pictures: the chapter cards leave their sentence to it */ strip?: boolean;
  sfx(name: string): void;
  heard?(kind: string, info?: { grip?: string; data?: unknown; side?: boolean }): void;
};
export type PathConfig = {
  stretch: number; seed: number; difficulty: number; beginner?: boolean; fromEs: string; toEs: string; toLandscape: string; isBoss: boolean;
  help: { lives: number; shield: number; revive: number; hints: number; enemySlow: number; coinBonus: number };
  hero: { stage: number; gender: "boy" | "girl"; sprite?: HTMLImageElement | null; /** the app's own hero painter */ paint?: (c: CanvasRenderingContext2D, p: { view: "side" | "act" | "rear" | "front"; f: number; wave?: number; stand?: boolean }, t: number) => boolean };
  /** the app's painter of the land, the ground and all things (roadart.ts) */ art?: import("../roadart").RoadPainter;
  /** full frame: the path fills a w x h screen; the page draws hearts, instruction and buttons over it */ view?: { w: number; h: number };
  /** he goes on from a campfire (task number) that he reached after so many seconds of play */ from?: { n: number; t: number };
  host: PathHost;
};
export type PathResult = { win: boolean; stars: 0 | 1 | 2 | 3; coins: number; shards: number; deaths: number; seconds: number; wordsHeard: string[] };
export type PathState = {
  /** where the hero stands (feet, screen points) and how big a drawing unit is */ heroX: number; heroY: number; heroK: number; /** how tall he is on the screen */ heroH: number; /** hits the shield can still take · falls the helmet can still undo */ shield: number; revive: number; lives: number; maxLives: number; progress: number; coins: number; shards: number; task: number; tasks: number;
  /** Tasks at which a portal opens. */ portals: number[]; /** the campfires of this road: task number, + when it burns for him ("10+ 15-") */ fires: string;
  picking: boolean; portal: boolean; twoLanes: boolean; /** the path stands still until the player moves */ waiting: boolean; /** a word card is open */ cards: boolean; /** the path draws its own button row */ row: boolean;
  word: string; /** the word has been found: its picture may be shown */ known: boolean; /** a word met for the first time: its picture leaps out while it is said */ fresh: boolean; /** the spoken instruction */ line: string; /** the sentence of the chapter card that is open, and how many pictures the card draws itself */ card: string; cardArt: number;
  /** buttons that do the job now: left right up down hold */ press: string; /** picture for the action button */ grip: string;
  /** a change of scene is playing */ busy: boolean; scene: string; /** walks while the thumb rests on the pad (path 1) */ steer: boolean;
  /** the bonus room can be entered or left */ secret: boolean; inside: boolean; hints: number;
};
export type PathRun = {
  start(): void; pause(): void; resume(): void; destroy(): void; setScale(cssPixelsPerLogical: number): void;
  input: { setLeft(v: boolean): void; setRight(v: boolean): void; setJump(v: boolean): void; setDown(v: boolean): void };
  secret(): void; hint(): void; again(): void; steer(lane: number | null): void; frame(w: number, h: number): void;
  state(): PathState; solvePortal(): number | null; /** test hook */ debug(): any;
};
export function createRoadGame(canvas: HTMLCanvasElement, cfg: PathConfig, onDone: (r: PathResult) => void): PathRun;
export function pathWords(n: number): string[];
export const STRINGS: string[];
