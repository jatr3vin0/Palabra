export type Word = { id: string; es: string; en: string; emoji: string };
export type Outcome = boolean | null;
export type PracticeHost = {
  nextWords(n: number): Word[];
  report(id: string, outcome: Outcome): void;
};
