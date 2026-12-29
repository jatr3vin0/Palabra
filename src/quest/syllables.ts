// Real Spanish syllables: re-co-ge-dor, puer-ta, o-es-te, es-tor-nu-dar. Never cuts a word by counting letters.
const STRONG = "aeoáéóíú", WEAK = "iuü", TWO = /^(?:[pbtdcgf]r|[pbcgft]l|ch|ll|rr)$/; // a-tle-ta, as in Mexico
export function syllables(word: string): string[] {
  const w = word.toLowerCase(), v: { a: number; b: number }[] = [];
  const vowel = (i: number) => {
    const c = w[i];
    if (!c) return false;
    if (c === "y") return !(STRONG + WEAK).includes(w[i + 1] ?? "-") && i > 0; // hoy, muy, ferry; not ya, mayo
    if (c === "u" && "eiéí".includes(w[i + 1] ?? "-") && "qg".includes(w[i - 1] ?? "-")) return false; // que, guitarra: that u is silent
    return (STRONG + WEAK).includes(c);
  };
  for (let i = 0; i < w.length; i++) {
    if (!vowel(i)) continue;
    const last = v[v.length - 1], joined = last && last.b === i && !(STRONG.includes(w[i - 1]) && STRONG.includes(w[i]));
    if (joined) last.b = i + 1;
    else v.push({ a: i, b: i + 1 });
  }
  if (v.length < 2) return [word];
  const cuts: number[] = [];
  for (let k = 1; k < v.length; k++) {
    const from = v[k - 1].b, n = v[k].a - from, u = n && "qg".includes(w[v[k].a - 2] ?? "-") && w[v[k].a - 1] === "u" ? 1 : 0, c = n - u; // c = sounds between two vowels
    cuts.push(from + (c < 2 ? 0 : TWO.test(w.slice(from + c - 2, from + c)) && !u ? c - 2 : c - 1));
  }
  return [0, ...cuts].map((a, i) => word.slice(a, cuts[i] ?? word.length));
}
/** The same in at most `most` pieces: the shortest neighbours stay together (es·tor·nu·dar -> estor, nu, dar). */
export function pieceUp(word: string, most: number): string[] {
  const s = syllables(word);
  while (s.length > most) { let at = 0; for (let i = 1; i < s.length - 1; i++) if (s[i].length + s[i + 1].length < s[at].length + s[at + 1].length) at = i; s.splice(at, 2, s[at] + s[at + 1]); }
  return s;
}
