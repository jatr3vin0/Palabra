// CHANCE MUST NEVER WRITE A RUDE WORD (31 Dec 2026, F-78: the wheels of Adivina started, by pure chance, on a vulgar one, in a game for children).
// Every game that lays out loose letters asks here. Which words: vulgar in Mexico first, then Spanish in general, then English, because the family reads both.
const RUDE = ("PUTA PUTO CULO VERGA PENE CACA MIERDA TETA JOTO PEDO CAGO CAGA CAGUE MAMON MAMADA PITO COGE COGI COJO COJE COJA CHICHI NALGA PUÑETA PENDEJ CHINGA CABRON PINCHE ZORRA GOLFA POLLA COÑO JODE JODI ORTO CONCHA RAMERA MARICA IDIOTA ESTUPID IMBECIL PORNO SEXO SEXY ANAL VIOLA NAZI PIPI POPO MOCO " +
  "FUCK FUK SHIT CUNT DICK COCK TITS BITCH ASSH SEX PORN PISS SLUT WHORE RAPE FAG NIGG KKK DAMN CUM POOP BUTT CRAP").split(" ");
const fold = (s: string): string => s.toUpperCase().replace(/[ÁÉÍÓÚÜ]/g, (k) => "AEIOUU"["ÁÉÍÓÚÜ".indexOf(k)]);
/** Does this row of letters write one? `ring`: the letters stand in a circle and are read on past the end, both ways round. */
export function rude(row: string, ring = false): boolean {
  const a = fold(row), all = ring ? a + a + " " + [...a + a].reverse().join("") : a;
  return RUDE.some((b) => all.includes(b));
}
/** Deals again until the row is clean. (A word that has one inside, "disputa", is clean as soon as its letters stand in another order.) */
export function decent<T>(deal: () => T, read: (dealt: T) => string, ring = false): T {
  let best = deal(); for (let i = 0; i < 60 && rude(read(best), ring); i++) best = deal();
  return best;
}
/** Wheels side by side: whatever the player turns, they can never write one. Takes a letter out of a wheel (never the right one) and puts another in if there is a clean one in `more`; only what the asked word itself contains stays. */
export function decentWheels(wheels: string[][], secret: string, more: (right: string) => string = () => ""): string[][] {
  const found = (): [string, number] | undefined => { for (const b of RUDE) for (let at = 0; at + b.length <= wheels.length; at++) if (secret.slice(at, at + b.length) !== b && [...b].every((k, j) => wheels[at + j].includes(k))) return [b, at]; };
  const size = wheels.map((o) => o.length);
  for (let hit = found(); hit; hit = found()) {
    const [b, at] = hit, j = [...b].map((_, j) => j).filter((j) => b[j] !== secret[at + j]).sort((p, q) => wheels[at + q].length - wheels[at + p].length)[0];
    wheels[at + j].splice(wheels[at + j].indexOf(b[j]), 1);
  }
  wheels.forEach((o, i) => { for (const k of more(secret[i])) { if (o.length >= size[i]) break; if (o.includes(k)) continue; o.push(k); if (found()) o.pop(); } });
  return wheels;
}
/** The wrong letters among the tiles, one out of each other word. Always small: a capital among small letters gives itself away as wrong ("m m a á D i", 31 Dec 2026, F-79). Never the accented twin of a letter of the word ("á" beside "casa"): nobody can hear that one. */
export function strays(word: string[], others: string[], room: number): string[] {
  const own = new Set(word.map(fold)), out: string[] = [];
  for (const o of others) { if (out.length >= room) break; const ch = [...o.toLowerCase()].find((k) => /\p{L}/u.test(k) && !own.has(fold(k))); if (ch) out.push(ch); }
  return out;
}
