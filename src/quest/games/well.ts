import type { Word } from "../words";
import { T } from "../spoken";

export const cols = 8,
  depth = 14;
export type Shape = { kind: number; word: Word };
export type Brick = {
  kind: number;
  word?: Word;
  age: number;
  wall?: boolean;
  armor?: boolean;
  ice?: boolean;
  lock?: Word;
  coin?: boolean;
  treasure?: boolean;
  river?: boolean;
};
export type Row = (Brick | null)[];
export type Rule = "tower" | "dig" | "race" | "endless" | "duel";
type Offset = [number, number];
const base: Offset[][] = [
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [2, 0],
  ],
  [
    [0, 0],
    [1, 0],
    [0, 1],
    [1, 1],
  ],
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
  ],
  [
    [0, 0],
    [-1, 0],
    [0, -1],
    [1, -1],
  ],
  [
    [0, 0],
    [1, 0],
    [0, -1],
    [-1, -1],
  ],
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [1, -1],
  ],
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [-1, -1],
  ],
  [
    [0, 0],
    [-1, 0],
    [1, 0],
    [0, -1],
    [0, 1],
  ],
];
export const shapes = base.map((points) => {
  const sides = [points];
  for (let i = 1; i < 4; i++)
    sides.push(sides[i - 1].map(([x, y]): Offset => [-y, x]));
  return sides;
});
const kicks: Offset[] = [
  [0, 0],
  [-1, 0],
  [1, 0],
  [0, -1],
  [-2, 0],
  [2, 0],
  [0, -2],
  [0, 1],
  [0, 2],
  [-1, -1],
  [1, -1],
];
export const numbers = [
  T.blUno,
  T.blTwo,
  T.blThree,
  T.blFour,
  T.blFive,
  T.blSix,
  T.blSeven,
  T.blEight,
  T.blNine,
  T.blTen,
];
export const empty = (): Row => Array(cols).fill(null);
export const family = (w: Word) => w.cat || w.u || w.id;
export const names = [
  "la barra",
  "el cuadrado",
  "la te",
  "la ese",
  "la zeta",
  "la ele",
  "la jota",
  "la cruz",
];
export const techniques = [
  "Vuelta completa",
  "Encaje cuadrado",
  "Giro de la te",
  "Volteo de la ese",
  "Volteo de la zeta",
  "Gancho de la ele",
  "Gancho de la jota",
  "Giro de la cruz",
];
const spinCalls = [
  T.blFull,
  T.blShield,
  T.blSpin,
  T.blFlip,
  T.blFlip,
  T.blTurn,
  T.blTurn,
  T.blSpin,
];
export const terrain = [
  "Patio",
  "Muralla",
  "Corriente",
  "Mina",
  "Glaciar",
  "Apolión",
  "Eclipse",
  "Fragua",
  "Espejo",
  "Abismo",
];
// The opposing mason plays one piece per player lock. Compare horizontal
// and vertical landings, rewarding completed rows and penalizing buried air.
// Bricks are indexed from the floor; empty cells are zero.
export class Mason {
  readonly cells = new Uint8Array(60);
  readonly heights = new Uint8Array(10);
  turns = 0;
  lines = 0;
  x = 0;
  y = 0;
  width = 2;
  height = 1;
  shade = 1;
  reset() {
    this.cells.fill(0);
    this.heights.fill(0);
    this.turns = this.lines = 0;
    this.plan();
  }
  private plan() {
    const length = this.turns < 5 ? 2 : 2 + Number(this.turns % 3 === 1);
    let best = -Infinity;
    for (let rotation = 0; rotation < 2; rotation++) {
      const w = rotation ? 1 : length,
        h = rotation ? length : 1;
      for (let x = 0; x <= 10 - w; x++) {
        let y = 0;
        for (let j = x; j < x + w; j++) y = Math.max(y, this.heights[j]);
        if (y + h > 6) continue;
        let holes = 0,
          rough = 0,
          prev = 0,
          clears = 0;
        for (let col = 0; col < 10; col++) {
          const inPiece = col >= x && col < x + w;
          if (inPiece) holes += y - this.heights[col];
          const next = inPiece ? y + h : this.heights[col];
          if (col) rough += Math.abs(next - prev);
          prev = next;
        }
        for (let row = y; row < y + h; row++) {
          let count = w;
          for (let col = 0; col < 10; col++)
            if (this.cells[row * 10 + col]) count++;
          if (count === 10) clears++;
        }
        const score =
          clears * 60 - holes * 22 - (y + h) * 5 - rough * 2 - rotation;
        if (score > best) {
          best = score;
          this.x = x;
          this.y = y;
          this.width = w;
          this.height = h;
        }
      }
    }
    this.shade = 1 + ((this.turns * 3) % 6);
    return best > -Infinity;
  }
  private measure() {
    this.heights.fill(0);
    for (let i = 0; i < 60; i++)
      if (this.cells[i]) this.heights[i % 10] = 1 + Math.floor(i / 10);
  }
  strike(hits: number) {
    let remaining = hits * 2;
    for (let i = 59; i >= 0 && remaining > 0; i--)
      if (this.cells[i]) {
        this.cells[i] = 0;
        remaining--;
      }
    this.measure();
    this.plan();
  }
  lock() {
    const before = this.lines;
    for (let row = this.y; row < this.y + this.height; row++) {
      for (let col = this.x; col < this.x + this.width; col++)
        this.cells[row * 10 + col] = this.shade;
    }
    this.turns++;
    for (let row = 5; row >= 0; row--) {
      let n = 0;
      for (let i = 0; i < 10; i++) if (this.cells[row * 10 + i]) n++;
      if (n === 10) {
        this.cells.copyWithin(row * 10, row * 10 + 10);
        this.cells.fill(0, 50);
        this.lines++;
      }
    }
    this.measure();
    // A top-out collapses the rival's tower and gives the pilgrim a respite.
    if (!this.plan()) {
      this.cells.fill(0);
      this.heights.fill(0);
      this.plan();
    }
    return this.lines - before;
  }
}

export class Well {
  board = Array.from({ length: depth }, empty);
  coins = Array.from({ length: depth }, () => Array<boolean>(cols).fill(false));
  bag: number[] = [];
  queue: Shape[] = [];
  pockets: (Shape | null)[] = [null, null];
  active!: Shape;
  x = 3;
  y = 1;
  angle = 0;
  turns = 0;
  lastTurn = false;
  used = false;
  swap = -1;
  delay = 0;
  drops = 0;
  rows = 0;
  score = 0;
  combo = 0;
  back = false;
  fire = false;
  shield = false;
  rescue = false;
  spent = false;
  spins = 0;
  master = false;
  slow = 0;
  reverse = 0;
  noHold = 0;
  paint = 0;
  reveals = new WeakSet<Shape>();
  clock = 360;
  fall = 0;
  ground = 0;
  soft = 0;
  readonly mason = new Mason();
  sent = 0;
  incoming = 0;
  counter = 0;
  defeated = false;
  overflow = false;
  gold = 0;
  hardHits = 0;
  softHits = 0;
  rule: Rule = "tower";
  socket: { row: Row; x: number; word: Word } | null = null;
  treasureRow: Row | null = null;
  generated = 0;
  now = 0;
  warned = false;
  calls: string[] = [];
  flashes: number[] = [];
  constructor(
    public level: number,
    public rng = Math.random,
  ) {}
  generate(words: Word[]): Shape {
    if (!this.bag.length)
      for (let i = 0; i < 7; i++)
        this.bag.splice(Math.floor(this.rng() * (i + 1)), 0, i);
    const giant = ++this.generated % 14 === 9;
    return {
      kind: giant ? 7 : this.bag.pop()!,
      word: giant
        ? words.reduce((a, b) => (a.es.length >= b.es.length ? a : b))
        : words[Math.floor(this.rng() * words.length)],
    };
  }
  take(words: Word[]) {
    while (this.queue.length < 6) this.queue.push(this.generate(words));
    const next = this.queue.shift()!;
    if (this.generated === 6)
      for (let i = 0; i < 4; i++) this.reveals.add(this.queue[i]);
    return next;
  }
  wall(gaps: number[], word?: Word) {
    const row = empty();
    for (let x = 0; x < cols; x++)
      if (!gaps.includes(x)) row[x] = { kind: 8, wall: true, age: this.now };
    if (word) row[gaps[0]] = { kind: 9, lock: word, wall: true, age: this.now };
    return row;
  }
  push(row: Row) {
    if (this.board[0].some(Boolean)) {
      this.overflow = true;
      return;
    }
    this.board.shift();
    this.board.push(row);
  }
  seed(rule: Rule, w: Word) {
    this.rule = rule;
    this.mason.reset();
    this.board = Array.from({ length: depth }, empty);
    this.treasureRow = null;
    const L = this.level;
    if (rule === "dig") {
      for (let i = 0; i < 4 + Math.floor(L / 3); i++)
        this.push(
          this.wall(
            [(i * 3 + 1) % 8, (i * 3 + 2) % 8],
            i % 2 === 0 ? w : undefined,
          ),
        );
      // The first free excavation removes spoil below the treasure vein.
      this.buryTreasure(depth - 2);
    } else if (rule === "tower") {
      const patterns = [
        [[3, 4]],
        [
          [1, 2],
          [1, 2, 5, 6],
          [1, 2, 3, 4, 5, 6],
        ],
        [
          [0, 1],
          [4, 5],
        ],
        [[3], [1, 2, 3, 6, 7], [0, 1, 2, 3, 6, 7]],
        [
          [2, 3],
          [2, 3, 4, 5],
        ],
        [
          [4, 5],
          [0, 1, 4, 5],
        ],
        [
          [6, 7],
          [0, 1, 2, 6, 7],
        ],
        [
          [1, 2],
          [1, 2, 3, 6],
          [0, 1, 2, 3, 4, 5],
        ],
        [
          [4, 5],
          [1, 2, 4, 5],
          [1, 2, 3, 4, 5, 6],
        ],
        [
          [3, 4],
          [2, 3, 4, 5],
          [1, 2, 3, 4, 5, 6],
        ],
      ];
      for (const holes of patterns[L]) this.push(this.wall(holes));
      if (L === 2) for (const b of this.board[depth - 1]) if (b) b.river = true;
      if (L === 3) {
        if (this.rng() < 0.5) for (const row of this.board) row.reverse();
        this.buryTreasure();
      }
      if (L === 4 || L === 7)
        for (const b of this.board[depth - 1])
          if (b) {
            b.armor = true;
            b.ice = L === 4;
          }
      if (L === 8) this.reverse = 12;
    }
  }
  private buryTreasure(at = depth - 1) {
    const row = this.board[at];
    const slots = row.filter((brick) => brick?.wall && !brick.lock);
    const brick = slots[Math.floor(this.rng() * slots.length)];
    if (!brick) return;
    brick.treasure = true;
    this.treasureRow = row;
  }
  treasureColumn() {
    const row = this.treasureRow;
    if (!row) return -1;
    for (let x = 0; x < cols; x++) if (row[x]?.treasure) return x;
    return -1;
  }
  fits(x = this.x, y = this.y, a = this.angle, k = this.active.kind) {
    const points = shapes[k][a];
    for (let i = 0; i < points.length; i++) {
      const p = points[i],
        c = x + p[0],
        r = y + p[1];
      if (c < 0 || c >= cols || r < 0 || r >= depth || this.board[r][c])
        return false;
    }
    return true;
  }
  bottom(x = this.x, y = this.y, a = this.angle) {
    while (this.fits(x, y + 1, a)) y++;
    return y;
  }
  spawn(shape: Shape) {
    this.active = shape;
    this.x = 3;
    this.y = shape.kind === 0 || shape.kind === 1 ? 0 : 1;
    this.angle = this.turns = this.ground = this.fall = this.soft = 0;
    this.used = this.lastTurn = false;
    this.swap = -1;
    this.delay = 0;
    if (!this.fits()) this.overflow = true;
  }
  // At instant gravity a single stair should not trap the core before the first input.
  slideY(d: number) {
    if (this.fits(this.x + d)) return this.y;
    if (this.level !== 9 || this.fits(this.x, this.y + 1)) return -1;
    for (let dy = 1; dy <= 2; dy++) {
      if (!this.fits(this.x, this.y - dy)) break;
      if (this.fits(this.x + d, this.y - dy)) return this.y - dy;
    }
    return -1;
  }
  shift(d: number) {
    const y = this.slideY(d);
    if (y < 0) return false;
    this.y = y;
    this.x += d;
    this.lastTurn = false;
    this.turns = 0;
    return true;
  }
  rotate() {
    if (this.active.kind === 1) {
      // The square keeps its shape. Pivot its weight sideways from a
      // supported ledge into a supported recess under an existing block.
      if (this.y < 1 || this.fits(this.x, this.y + 1)) return false;
      for (const dx of [-1, 1]) {
        const x = this.x + dx;
        if (
          this.fits(x) &&
          !this.fits(x, this.y + 1) &&
          !this.fits(x, this.y - 1)
        ) {
          this.x = x;
          this.turns = 1;
          this.lastTurn = true;
          return true;
        }
      }
      return false;
    }
    const a = (this.angle + 1) % 4;
    for (const [dx, dy] of kicks)
      if (this.fits(this.x + dx, this.y + dy, a)) {
        this.x += dx;
        this.y += dy;
        this.angle = a;
        this.turns++;
        this.lastTurn = true;
        return true;
      }
    return false;
  }
  request(i: number) {
    if (
      this.used ||
      this.swap >= 0 ||
      this.fire ||
      this.noHold > 0 ||
      i < 0 ||
      i > 1
    )
      return false;
    this.swap = i;
    this.delay = 1;
    this.calls.push(i ? T.blBag : T.blChange);
    return true;
  }
  exchange(words: Word[]) {
    const i = this.swap;
    if (i < 0) return;
    this.swap = -1;
    const next = this.pockets[i] ?? this.queue[0];
    if (!next) return;
    for (const [dx, dy] of kicks)
      if (this.fits(this.x + dx, this.y + dy, 0, next.kind)) {
        this.pockets[i] = this.active;
        this.active = next === this.queue[0] ? this.take(words) : next;
        this.used = true;
        this.angle = this.turns = 0;
        this.lastTurn = false;
        this.x += dx;
        this.y += dy;
        this.soft = 0;
        if (i) this.calls.push(T.blChange);
        return;
      }
  }
  spin() {
    if (!this.lastTurn) return false;
    if (this.active.kind === 1)
      return (
        this.turns === 1 &&
        !this.fits(this.x, this.y - 1) &&
        !this.fits(this.x, this.y + 1)
      );
    if (this.active.kind === 0 && this.turns >= 4) return true;
    if (this.active.kind === 2) {
      let count = 0;
      for (const dx of [-1, 1])
        for (const dy of [-1, 1])
          if (
            this.x + dx < 0 ||
            this.x + dx >= cols ||
            this.y + dy >= depth ||
            this.y + dy < 0 ||
            this.board[this.y + dy][this.x + dx]
          )
            count++;
      return count >= 3;
    }
    return (
      !this.fits(this.x - 1) &&
      !this.fits(this.x + 1) &&
      !this.fits(this.x, this.y + 1)
    );
  }

  remove(row: Row) {
    const i = this.board.indexOf(row);
    if (i < 0) return;
    if (this.socket?.row === row) this.socket = null;
    if (row.some((b) => b?.treasure)) {
      this.gold += 8;
      this.treasureRow = null;
      this.calls.push(T.blGold);
    }
    for (let x = 0; x < cols; x++)
      if (this.coins[i][x]) {
        this.gold++;
        this.coins[i][x] = false;
      }
    this.flashes.push(i);
    this.board.splice(i, 1);
    this.board.unshift(empty());
  }
  private rewardSpin(kind: number) {
    if (kind === 1) this.shield = true;
    else if (kind === 2) this.slow = Math.max(this.slow, 2.5);
    else if (kind === 7) this.gold += 2;
    else if (kind >= 3 && kind <= 6) {
      // Mirrors chip the obstacle at their outward edge. A maneuver can
      // weaken masonry while the Spanish lock retains its own delivery rule.
      const side = kind === 3 || kind === 6 ? -1 : 1;
      for (const [dx, dy] of shapes[kind][this.angle]) {
        const block = this.board[this.y + dy][this.x + dx + side];
        if (!block?.wall || block.lock || block.treasure) continue;
        if (kind <= 4 && block.armor) {
          block.armor = false;
          break;
        }
        if (kind >= 5 && block.ice) {
          block.ice = false;
          break;
        }
      }
    }
  }
  dig(n: number, wallsOnly = false) {
    for (let i = depth - 1; i >= 0 && n > 0;) {
      const r = this.board[i];
      if (r.some((b) => (wallsOnly ? b?.wall : b))) {
        this.remove(r);
        n--;
      } else i--;
    }
  }
  unlock(word: Word) {
    for (const row of this.board)
      for (let i = 0; i < cols; i++) {
        const key = row[i]?.lock;
        if (key && family(key) === family(word)) {
          row[i] = null;
          this.score += 120;
          if (key.id === word.id) {
            this.attack(2);
            this.counter++;
            this.calls.push(T.blStrike);
          }
        }
      }
  }
  get versus() {
    return this.rule === "duel" || (this.rule === "tower" && this.level === 5);
  }
  attack(n: number) {
    this.sent += n;
    if (!this.versus) {
      this.score += n * 100;
      return;
    }
    this.mason.strike(n);
    if (this.sent >= 10) this.defeated = true;
  }
  rival(word: Word) {
    if (!this.versus || this.defeated) return;
    const rows = this.mason.lock();
    for (let i = 0; i < rows; i++) this.sendWall(word);
  }
  private sendWall(word: Word) {
    if (this.shield) {
      this.shield = false;
      this.calls.push(T.blShield);
      return;
    }
    const x = Math.floor(this.rng() * cols);
    this.push(this.wall([x, (x + 1) % cols], word));
    this.incoming++;
    this.calls.unshift(word.es);
  }
  offer(word: Word, x: number) {
    if (this.socket && this.board.includes(this.socket.row)) return;
    if (this.board[5].some(Boolean)) return;
    const row = this.wall([x]);
    const first = this.board.findIndex((r) => r.some(Boolean));
    if (first >= 0 && first < 7) return;
    this.board[first < 0 ? depth - 1 : first - 1] = row;
    this.socket = { row, x, word };
  }
  celebrate(rows: number) {
    const old = this.rows;
    this.rows += rows;
    this.combo++;
    const four = rows >= 4;
    if (four) this.calls.unshift(T.blQuad);
    else this.calls.push(rows === 1 ? T.blOne : numbers[rows - 1]);
    if (this.combo > 1) this.calls.push(numbers[(this.combo - 1) % 10]);
    this.score +=
      rows *
      100 *
      this.combo *
      (this.master ? 3 : 1) *
      (four && this.back ? 4 : 1);
    for (const p of this.queue) this.reveals.add(p);
    if (four) {
      this.slow = Math.max(this.slow, 5);
      this.gold += this.back ? 8 : 4;
      for (let i = 0; i < 6; i++)
        this.coins[depth - 1 - (i % 3)][Math.floor(this.rng() * cols)] = true;
      if (this.back) {
        this.fire = true;
        this.calls.push(T.blAgain, T.blFire);
      }
    }

    if (!four) this.fire = false;
    this.back = four;
    if (this.combo % 10 === 0) {
      this.dig(2);
      this.calls.push(T.blRescue);
    }
    if (
      this.rule === "endless" &&
      Math.floor(old / 10) !== Math.floor(this.rows / 10)
    ) {
      const change = Math.floor(this.rows / 10) % 3;
      if (change === 1) {
        this.reverse = 30;
        this.calls.push(T.blReverse);
      } else if (change === 2) this.noHold = 30;
      else this.paint = 30;
    }
    if (this.rule === "race")
      for (let i = 1; i <= 4; i++)
        if (old < i * 10 && this.rows >= i * 10)
          this.calls.push([T.blTen, T.blTwenty, T.blThirty, T.blForty][i - 1]);
  }
  // A charged ram closes vertical cavities but leaves masonry and word locks in place.
  compact() {
    for (let x = 0; x < cols; x++) {
      let dest = depth - 1;
      for (let y = depth - 1; y >= 0; y--) {
        const b = this.board[y][x];
        if (!b) continue;
        if (b.wall) {
          dest = y - 1;
          continue;
        }
        this.board[y][x] = null;
        this.board[dest--][x] = b;
      }
    }
    const chain = this.combo;
    const cleared = this.resolve();
    if (!cleared) this.combo = chain;
    return cleared;
  }
  resolve() {
    // A plug can also be countered by bringing the exact word to its own row.
    for (const row of this.board) {
      const plug = row.find((b) => b?.lock);
      if (!plug?.lock || !row.every(Boolean)) continue;
      const target = plug.lock;
      if (row.some((b) => b?.word?.id === target.id)) {
        plug.lock = undefined;
        this.counter++;
        this.attack(2);
        this.calls.unshift(T.blStrike);
      }
    }
    const full = this.board.filter((r) => r.every((b) => b && !b.lock));
    const scorched = new Set<Row>();
    if (this.fire || (this.back && full.length >= 4))
      for (const row of full) {
        const at = this.board.indexOf(row);
        for (const i of [at - 1, at + 1]) {
          const near = this.board[i];
          if (near && !full.includes(near) && near.some((b) => b?.wall))
            scorched.add(near);
        }
      }
    let bonus = false;
    for (const r of full) {
      if (r.some((b) => b?.armor)) {
        for (const b of r)
          if (b) {
            b.armor = false;
            b.ice = false;
          }
        this.calls.push(T.blFreeze);
      }
      if (
        r === this.socket?.row &&
        r[this.socket.x]?.word?.id === this.socket.word.id
      )
        bonus = true;
      const groups = new Map<string, number>();
      for (const b of r)
        if (b?.word) {
          const f = family(b.word),
            count = (groups.get(f) ?? 0) + 1;
          groups.set(f, count);
          if (count === 1) this.unlock(b.word);
          if (count === 3) {
            this.gold++;
            this.score += 800;
            if (!this.spent) this.rescue = true;
            if (f === "comida") {
              this.shield = true;
              this.calls.push(T.blShield);
            } else if (f === "animales") this.attack(2);
            else if (f === "colores") {
              for (const line of this.board)
                for (const cell of line)
                  if (cell && !cell.wall) {
                    cell.kind = b.kind;
                    cell.word = b.word;
                  }
            } else this.slow = Math.max(this.slow, 3);
          }
        }
      this.remove(r);
    }
    for (const r of scorched) this.remove(r);
    if (bonus) {
      this.dig(2);
      this.gold += 3;
      this.calls.push(T.blGold);
    }
    if (full.length) {
      this.attack(full.length);
      this.celebrate(full.length);
      if (!this.board.some((r) => r.some(Boolean))) {
        this.gold += 5;
        this.score += 2500;
        this.attack(6);
        this.calls.push(T.blPerfect);
      }
    } else this.combo = 0;
    return full.length;
  }
  lock(distance: number, delivery?: Word) {
    const k = this.active.kind,
      word = this.active.word;
    const spin = this.spin();
    this.drops++;
    if (spin) {
      this.spins |= 1 << k;
      this.score += 500;
      this.calls.push(k === 0 && this.turns < 4 ? T.blTurn : spinCalls[k]);
      this.rewardSpin(k);
      if (
        !this.master &&
        this.spins.toString(2).replace(/0/g, "").length >= 3
      ) {
        this.master = true;
        this.calls.push(T.blMaster);
      }
    }
    if (distance >= 6) {
      this.hardHits++;
      this.score += distance * 10;
      this.calls.push(T.blImpact);
      for (const [dx, dy] of shapes[k][this.angle]) {
        const x = this.x + dx,
          y = this.y + dy;
        for (let j = -1; j <= 1; j++) {
          const b = this.board[y + 1]?.[x + j];
          if (b?.ice) this.board[y + 1][x + j] = null;
          else if (b?.armor) b.armor = false;
        }
      }
    } else if (this.soft >= 2) {
      this.softHits++;
      this.score += this.soft * 25;
      this.calls.push(T.blSoft);
    }
    for (const [dx, dy] of shapes[k][this.angle])
      this.board[this.y + dy][this.x + dx] = {
        kind: k,
        word:
          delivery &&
          ((!dx && !dy) ||
            (this.socket?.row === this.board[this.y + dy] &&
              this.socket.x === this.x + dx))
            ? delivery
            : word,
        age: this.now,
      };
    if (delivery) this.slow = Math.max(this.slow, 3);
    const cleared = this.resolve();
    if (spin && k === 0 && this.turns >= 4) this.dig(1, true);
    const river = this.board.find((r) => r.some((b) => b?.river));
    if (river) river.unshift(river.pop()!);
    if (this.board[3].some(Boolean) && !this.warned) {
      this.warned = true;
      this.calls.push(T.blCaution);
      if (this.rescue) {
        this.slow = 9;
        this.rescue = false;
        this.spent = true;
      }
    } else if (!this.board[3].some(Boolean)) this.warned = false;
    return { spin, cleared };
  }
  tick(dt: number, words: Word[]) {
    this.now += dt;
    this.delay -= dt;
    this.slow -= dt;
    this.reverse -= dt;
    this.noHold -= dt;
    this.paint -= dt;
    if (this.swap >= 0 && this.delay <= 0) this.exchange(words);
    if (this.rule === "race") {
      const t = Math.ceil(this.clock);
      this.clock -= dt;
      if (t > 1 && t <= 11 && Math.ceil(this.clock) < t)
        this.calls.push(numbers[t - 2]);
    }
    const rate =
      (1.05 +
        this.level * 0.085 +
        Math.min(this.rows * 0.025, 1) +
        Math.floor(this.rows / 10) * 0.23) *
      (this.slow > 0 ? 0.48 : 1);
    this.fall += dt * rate;
    if (this.level === 9 && this.slow <= 0) this.y = this.bottom();
    while (this.fall >= 1) {
      this.fall--;
      if (this.fits(this.x, this.y + 1)) {
        this.y++;
        this.lastTurn = false;
      }
    }
    if (!this.fits(this.x, this.y + 1)) this.ground += dt;
    return (
      this.ground >=
      (this.level === 9 ? 2.8 : 0.95) * (this.slow > 0 ? 1.55 : 1)
    );
  }

  // Search legal shifts and kicks only. The hint and bot share the same landing constraints.
  plan(side: number, preferTurn = false) {
    const start = [this.x, this.y, this.angle, this.turns, +this.lastTurn];
    const visited = new Set<number>();
    let best = -Infinity,
      path = "",
      column = -1;
    const work = [{ x: this.x, y: this.y, a: this.angle, moves: "" }];
    const field = this.board.map((row) =>
      row.map((b) => (b?.lock ? 2 : b ? 1 : 0)),
    );
    while (work.length) {
      const { x, y, a, moves } = work.shift()!;
      const key = (y * cols + x) * 4 + a;
      if (visited.has(key)) continue;
      visited.add(key);
      this.x = x;
      this.y = y;
      this.angle = a;
      if (moves.length < 10) {
        for (const d of [-1, 1]) {
          const to = this.slideY(d);
          if (to >= 0)
            work.push({
              x: x + d,
              y: to,
              a,
              moves: moves + (d === 1 ? "R" : "L"),
            });
        }
        if (this.rotate())
          work.push({
            x: this.x,
            y: this.y,
            a: this.angle,
            moves: moves + "T",
          });
      }
      if (side >= 0 && Math.floor(x / 4) !== side) continue;
      const bottom = this.bottom(x, y, a);
      const blocks = shapes[this.active.kind][a];
      for (const [dx, dy] of blocks) field[bottom + dy][x + dx] = 1;
      const rest = field.filter((row) => !row.every((b) => b === 1));
      let holes = 0,
        total = 0,
        highest = 0,
        rough = 0,
        prev = 0;
      for (let j = 0; j < cols; j++) {
        let h = 0;
        for (let i = 0; i < rest.length; i++) {
          if (rest[i][j]) {
            if (!h) h = rest.length - i;
          } else if (h) holes++;
        }
        total += h;
        highest = Math.max(highest, h);
        if (j) rough += Math.abs(prev - h);
        prev = h;
      }
      const value =
        (depth - rest.length) * 14 -
        total * 1.4 -
        highest * 3 -
        rough * 1.6 -
        holes * 15 -
        moves.length * 0.05 +
        (preferTurn && (start[3] > 0 || moves.includes("T")) ? 42 : 0);
      if (value > best) {
        best = value;
        column = x;
        path = moves;
      }
      for (const [dx, dy] of blocks) field[bottom + dy][x + dx] = 0;
    }
    this.x = start[0];
    this.y = start[1];
    this.angle = start[2];
    this.turns = start[3];
    this.lastTurn = !!start[4];
    return { column, path };
  }
}
