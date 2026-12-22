export function foldCode(s: string) {
  return s
    .toLocaleUpperCase("es")
    .replaceAll("Á", "A")
    .replaceAll("É", "E")
    .replaceAll("Í", "I")
    .replaceAll("Ó", "O")
    .replace(/[ÚÜ]/g, "U")
    .replace(/[^A-ZÑ]/g, "");
}
export function grade(secret: string, probe: string) {
  const match = new Array<number>(probe.length).fill(0);
  const unused = secret.split("");
  for (let i = 0; i < probe.length; i++)
    if (probe[i] === secret[i]) {
      match[i] = 2;
      unused[i] = "";
    }
  for (let i = 0; i < probe.length; i++)
    if (!match[i]) {
      const j = unused.indexOf(probe[i]);
      if (j >= 0) {
        match[i] = 1;
        unused[j] = "";
      }
    }
  return match;
}
