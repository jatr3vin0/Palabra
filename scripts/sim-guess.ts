// Matched answer streams, independent of scheduling. Also run sim-scenarios.ts journey
// for the live picker. Ground truth never depends on what the engine called learned.
import * as st from "../src/quest/store";
import { ALL_WORDS } from "../src/quest/words";
import { curves, rng } from "./sim-srs";
import { learned } from "../src/quest/srs";

const deck = ALL_WORDS.filter(w => w.emoji).slice(0,100);
const hour = 3600000, trials = 50;
let now = 0;
Date.now = () => now;
const games = ["camino-1","simon","conecta","bandejas","piedras","simon","parejas","aviones","conecta","bandejas"];
const sizes = [2,4,4,5,3,4,6,3,4,5];
console.log("profile curve false/100 credited/100 first-credit mean-turn");
for (const profile of ["guess","half","honest","easyOnly","30h","7d","60d"]) {
  const gap = ({ "30h":30, "7d":168, "60d":1440 } as Record<string,number>)[profile] ?? 0;
  for (const [curve,recall] of Object.entries(curves)) {
    if (!gap && curve !== "exponential") continue;
    let falseCount = 0, credits = 0, first = 0, speed = 0;
    for (let seed=1; seed<=trials; seed++) {
      const answer = rng(seed), forget = rng(seed+997);
      now = Date.UTC(2026,0,1,17);
      st.resetAll();
      // Half knows 50 words and guesses every time on the other 50.
      const knows = deck.map((_,i) => profile !== "guess" && (profile !== "half" || i%2===0));
      const firstAt = new Map<string,number>();
      for (const w of deck) st.markSeen(w.id);
      const pass = (index: number, choices: number, game: string) => {
        st.beginPractice(game,game.startsWith("camino-"));
        for (const [i,w] of deck.entries()) {
          if (st.stageOf(w.id) === 0) st.markSeen(w.id); // unscored refresher before the probe
          const guess = answer() < 1/choices;
          st.record(w.id,knows[i] || guess,false,choices);
          if (!firstAt.has(w.id) && learned(st.rec(w.id))) firstAt.set(w.id,index);
        }
      };
      for (let t=0; t<sizes.length; t++) {
        if (t) now += (t===1 ? 1 : 24)*hour;
        pass(t+1,profile==="easyOnly" ? 2 : sizes[t],games[t]);
      }
      if (gap) {
        now += gap*hour;
        // A word survives or is forgotten. No automatic relearning even after
        // feedback. Four probes per word, exactly the same draws for both versions.
        for (let i=0;i<knows.length;i++) knows[i] = forget() < recall(gap/(24*60));
        for (const [j,n] of [2,4,3,5].entries()) {
          pass(11+j,n,games[j+1]); now += hour;
        }
      }
      for (const [i,w] of deck.entries()) {
        if (learned(st.rec(w.id))) { credits++; if (!knows[i]) falseCount++; }
        const t = firstAt.get(w.id);
        if (t) { first++; speed+=t; }
      }
    }
    console.log(profile,curve,falseCount/trials,credits/trials,first/trials,first ? (speed/first).toFixed(2) : "-");
  }
}
