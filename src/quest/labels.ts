// Keep the exact lookup, recording and saved form. Capitalize standalone
// proper names only at the point of display, never inside a quotation.
const names = new Set(["biblia","vaticano","moisés","buda","hércules","calvario","nochebuena","venus","napoleón","escocia"]);
export const displayName = (s: string) => names.has(s) ? s[0].toUpperCase() + s.slice(1) : s;

// Cue meaning even when the dictionary translations have identical spelling.
// The full dictionary sense remains available for comparisons.
export const cues: Record<string, string> = {
  carro:"car", castano:"brown hair", paga:"wages", biblia:"Bible",
  yacer:"to lie, to be situated",
  favor:"kind deed", embargo:"trade ban", personal:"private", popular:"well liked",
  natural:"not artificial", club:"members' group", normal:"usual", simple:"easy",
  crisis:"emergency", original:"new and creative", particular:"specific",
  honor:"respect", factor:"contributing cause", fundamental:"essential",
  ideal:"perfect", global:"worldwide", terrible:"awful", horrible:"dreadful",
  manual:"done by hand", cruel:"deliberately unkind", polo:"horseback ball game",
  favorable:"helpful", inspector:"official who checks", neutral:"taking no side",
  plural:"more than one", tutorial:"step-by-step lesson",
};
