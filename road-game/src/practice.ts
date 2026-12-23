export type Word = { id: string; es: string; en: string; emoji: string };
export type Outcome = boolean | null;
export type PracticeHost = {
  nextWords(n: number): Word[];
  report(id: string, outcome: Outcome): void;
};
type Progress = Record<string, { heard: number; right: number; wrong: number; due: boolean }>;

export function makeDemoPractice(deck: Word[], read: () => Progress, save: (progress: Progress) => void) {
  const progress = read();
  const log: { id: string; outcome: Outcome }[] = [];
  const picked = new Set<string>();
  let exposures = 0;
  const host: PracticeHost = {
    nextWords(n) {
      const order = [
        ...deck.filter(word => progress[word.id]?.due && exposures % 2 === 0),
        ...deck.filter(word => !progress[word.id]?.heard),
        ...deck,
      ];
      const result: Word[] = [];
      for (const word of order) {
        if (result.length === n) break;
        if (picked.has(word.id)) continue;
        picked.add(word.id);
        result.push(word);
      }
      exposures += result.length;
      return result;
    },
    report(id, outcome) {
      if (!deck.some(word => word.id === id)) return;
      const row = progress[id] ??= { heard: 0, right: 0, wrong: 0, due: false };
      if (outcome === null) row.heard++;
      else if (outcome) { row.right++; row.due = false; }
      else { row.wrong++; row.due = true; }
      log.push({ id, outcome });
      save(progress);
    },
  };
  function begin(reserve: string[] = []) {
    picked.clear();
    for (const id of reserve) picked.add(id);
    exposures = 0;
  }
  return { host, begin, log, count: () => deck.filter(word => progress[word.id]?.heard).length };
}

export type Reward = 'coins' | 'shield' | 'magnet' | 'reveal' | 'speed' | 'wings';
export const SIGNS = [16, 216, 398, 616, 830] as const;
const questions: { at: number; reward: Reward }[] = [
  { at: 33, reward: 'coins' }, { at: 435, reward: 'shield' }, { at: 855, reward: 'magnet' },
];
export function spacedWordSigns(count:number, finish:number, reserved:readonly number[]=[]) {
  if(count<=0) return [];
  const positions=[16];
  const margin=Math.round((finish-95)/Math.max(1,count-1));
  for(let i=1;i<count;i++){
    const ideal=16+i*margin;
    const conflict=reserved.find(at=>Math.abs(at-ideal)<15);
    positions.push(conflict===undefined ? ideal : conflict+16);
  }
  return positions;
}
export function makeRoadPractice(host: PracticeHost, pictures: Word[], speak: (spanish: string) => void, firstReward: Reward = 'coins', signs: readonly number[] = SIGNS) {
  const heard: Word[] = [];
  let target: Word | undefined;
  let active: { word: Word; options: Word[]; reward: Reward } | undefined;
  let sign = 0;
  let requested = -1;
  let marker: { z: number; word: Word } | undefined;
  let question = 0;
  const asked = new Set<string>();

  function preview(z: number) {
    const at = signs[sign];
    if (requested === sign || at === undefined || z < at - 20) return marker;
    requested = sign;
    const word = host.nextWords(1)[0];
    if (word?.es && word.emoji) marker = { z: at, word };
    return marker;
  }
  function advance(z: number) {
    if (active) return null;
    preview(z);
    if (sign < signs.length && z >= signs[sign]) {
      sign++;
      const word = marker?.word;
      marker = undefined;
      if (!word || !word.es || !word.emoji) return null;
      target = word;
      heard.push(word);
      speak(word.es);
      host.report(word.id, null);
      return { kind: 'heard' as const, word };
    }
    const point = questions[question];
    if (point && z >= point.at) {
      question++;
      const word = target;
      if (!word || asked.has(word.id)) return null;
      const icons = new Set([word.emoji]);
      const alternatives: Word[] = [];
      const offset = (sign * 7 + question * 3) % Math.max(1, pictures.length);
      for (let j = 0; j < pictures.length && alternatives.length < 2; j++) {
        const other = pictures[(offset + j) % pictures.length];
        if (!other.emoji || icons.has(other.emoji) || other.es === word.es) continue;
        icons.add(other.emoji);
        alternatives.push(other);
      }
      if (!alternatives.length) return null;
      alternatives.splice((sign + question) % (alternatives.length + 1), 0, word);
      active = { word, options: alternatives, reward: question === 1 ? firstReward : point.reward };
      asked.add(word.id);
      speak(word.es);
      return { kind: 'choice' as const, ...active };
    }
    return null;
  }
  function answer(selected?: string) {
    if (!active) return null;
    const { word, options, reward } = active;
    if (selected !== undefined && !options.some(option => option.id === selected)) return null;
    active = undefined;
    if (selected === undefined) return { word, correct: null, reward: undefined };
    const correct = selected === word.id;
    host.report(word.id, correct);
    return { word, correct, reward: correct ? reward : undefined };
  }
  function replay() {
    if (active) speak(active.word.es);
    else if (target) speak(target.es);
  }
  return { advance, answer, replay, heard, marker: () => marker };
}
