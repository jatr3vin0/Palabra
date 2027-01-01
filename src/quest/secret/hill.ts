// The palette, paths, bridge gaps and side paths use the same coordinates.
// The first two courtyards put the token before the person who needs it.
export const ascent = "WUARNQLPIKOD";
export const hillFriends = [
  "evangelista",
  "interprete",
  "discrecion",
  "vigilante",
];
export function hillPlan() {
  const rows = Array.from({ length: 26 }, () => Array<string>(21).fill("#"));
  const trail = (...p: number[]) => {
    for (let j = 2; j < p.length; j += 2) {
      const x = p[j - 2],
        z = p[j - 1],
        dx = p[j] - x,
        dz = p[j + 1] - z;
      for (let i = 0; i <= Math.max(Math.abs(dx), Math.abs(dz)); i++)
        rows[z + Math.sign(dz) * i][x + Math.sign(dx) * i] = ".";
    }
  };
  // Spring garden and two long ways back to the spillway.
  trail(10, 24, 10, 22, 16, 22, 16, 19, 9, 19, 9, 21, 3, 21, 3, 19);
  trail(10, 24, 5, 24, 5, 21);
  trail(5, 24, 2, 24, 2, 22);
  trail(16, 22, 18, 22, 18, 24, 12, 24, 12, 22);
  trail(13, 22, 13, 19);
  trail(16, 19, 19, 19, 19, 20);
  trail(3, 19, 7, 19, 7, 21);
  trail(9, 19, 10, 19, 10, 22);
  // The sails. The shortcut bypasses the northern switchback, never a lock.
  trail(3, 19, 3, 15, 7, 15, 7, 17, 12, 17, 12, 14, 15, 14, 15, 12, 17, 12);
  trail(3, 17, 1, 17, 1, 13, 5, 13, 5, 15);
  trail(7, 15, 7, 12, 11, 12, 11, 14, 12, 14);
  trail(8, 12, 8, 13);
  trail(10, 17, 10, 14);
  trail(12, 17, 18, 17, 18, 15, 15, 15, 15, 14);
  trail(18, 15, 19, 15, 19, 12);
  // The arbor. A windmill can cut through the center of the horseshoe.
  trail(17, 12, 17, 9, 14, 9, 14, 6, 10, 6, 10, 9, 6, 9, 6, 5);
  trail(17, 9, 19, 9, 19, 6, 16, 6, 16, 7, 14, 7);
  trail(14, 9, 10, 9);
  trail(12, 6, 12, 5);
  trail(10, 6, 8, 6, 8, 7);
  trail(6, 9, 2, 9, 2, 6, 4, 6, 4, 5, 6, 5);
  trail(2, 7, 1, 7, 1, 5);
  trail(4, 9, 4, 10);
  // The palace
  trail(6, 5, 6, 3, 14, 3, 14, 1, 10, 1);
  trail(9, 3, 9, 2);
  for (const [z, s] of [
    [24, "2Z 5J 8H 10S 12V 18Y"],
    [22, "2C 10W 13G 16U 18H"],
    [21, "4X 7V 10: 16B"],
    [20, "13H 19C"],
    [19, "3A 6G 11B 19V"],
    [18, "3="],
    [17, "1Y 6H 9G 14V 17J"],
    [16, "3M 12B 18H"],
    [15, "4X 7R 10: 19B"],
    [14, "1H 12N 14G 15V"],
    [13, "4C 8Z 19C"],
    [12, "9H 11M 17Q 19V"],
    [11, "17+"],
    [10, "4C 17G"],
    [9, "2B 6H 10X 12: 14L 19H"],
    [8, "6V 14H"],
    [7, "8Z 16J"],
    [6, "3P 10B 13V 18Y"],
    [5, "1H 6I 12C"],
    [4, "6~"],
    [3, "6K 8M 11G 12H 14O"],
    [2, "9V"],
    [1, "10D"],
  ] as const)
    for (const t of s.split(" ")) rows[z][+t.slice(0, -1)] = t.slice(-1);
  // Leave the walking lane free. Put heart supplies in shallow side bays.
  const bays: number[][] = [];
  for (let z = 1; z < 25; z++)
    for (let x = 1; x < 20; x++) {
      if (!"HV".includes(rows[z][x])) continue;
      const bay = [
        [x - 1, z],
        [x + 1, z],
        [x, z - 1],
        [x, z + 1],
      ].find(
        ([i, j]) =>
          i > 0 &&
          i < 20 &&
          j > 0 &&
          j < 25 &&
          ![18, 11, 4].includes(j) &&
          rows[j][i] === "#" &&
          !bays.some(([a, b]) => a === i && b === j),
      );
      if (!bay) continue;
      const [i, j] = bay;
      rows[j][i] = rows[z][x];
      rows[z][x] = ".";
      bays.push(bay);
    }
  return rows.map((r) => r.join(""));
}

// Four rotors. The pointer on a lit rotor directs the gust to the next.
// The flag catches only a stream that has gone through all four sails.
export const course = [2, 0, 1, 3];
export const headings = [1, 2, 0, 1];
export const vane = (mask: number, i: number) => (mask >> (i * 2)) & 3;
export const spin = (mask: number, i: number) =>
  mask ^ ((vane(mask, i) ^ ((vane(mask, i) + 1) % 4)) << (2 * i));
export const windHint = (mask: number) =>
  course.find((i) => vane(mask, i) !== headings[i]) ?? -1;
