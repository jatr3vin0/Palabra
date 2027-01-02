import type { Game } from "./game";
import { BY_ID } from "../words";
import {
  flushMastery,
  introduceForm,
  introduced,
  rec,
  record,
  supported,
  S,
} from "../store";
import { GAP, recallGap } from "../srs";
import { type PictureRequest, validRequest } from "../pictureRequests";
import { lines } from "./directions";
import { fieldLines } from "./fieldPuzzles";
import { prompts } from "./prompts";
import { story } from "./stories";

export const couriers = [
  {
    face: "caridad",
    name: "Caridad",
    actor: "caridad",
    line: story.reinforce,
    icon: "shield",
    gift: "Protección contra un golpe",
  },
  {
    face: "mama",
    name: "Cristiana",
    actor: "cristiana",
    line: story.heart,
    icon: "heart",
    gift: "Un corazón",
  },
  {
    face: "paciencia",
    name: "Paciencia",
    actor: "paciencia",
    line: "¡Gracias!",
    icon: "blade",
    gift: "Tres golpes más fuertes",
  },
] as const;

// Save IDs and the attempt, never a voice path, definition or answer index.
// Keep the core run playable when restoring a bookmark from before errands.
export function restoreRequests(rows?: string[][]): PictureRequest[] {
  if (!Array.isArray(rows) || rows.length > 3) return [];
  const result: PictureRequest[] = [];
  for (const row of rows) {
    if (
      !Array.isArray(row) ||
      row.length !== 5 ||
      row.some((id) => typeof id !== "string")
    )
      return [];
    const [word, ...choices] = row.map((id) => BY_ID[id]);
    const board = { word, choices };
    if (!validRequest(board, () => true) || result.some((b) => b.word === word))
      return [];
    result.push(board);
  }
  return result;
}

export class Errands {
  index = 0;
  // One pouch of picture tokens per real find. No compulsory detours.
  finds = 0;
  assisted = false;
  tried = false;
  met = false;
  open = false;
  hinted = false;
  listening = false;
  page: "offer" | "choose" | "reward" = "offer";
  reward: (typeof couriers)[number] = couriers[0];
  wrong = -1;
  constructor(readonly deck: PictureRequest[]) {}
  get current(): PictureRequest | undefined {
    return this.deck[this.index];
  }
  host(g: Game) {
    return couriers[
      (g.level - 1 + this.index - Number(this.page === "reward")) %
        couriers.length
    ];
  }
  prize(g: Game) {
    const h = this.host(g);
    if (h.icon === "heart" && (g.bonus < 2 || g.hp < g.skills.lives + g.bonus))
      return h;
    return h.icon === "blade" || g.company.ward ? couriers[2] : couriers[0];
  }
  available(g: Game) {
    const v = g.vault;
    return (
      !!this.current &&
      !g.city?.below &&
      !this.open &&
      !g.suspended &&
      g.phase === "vault" &&
      !!v &&
      !v.foe &&
      !v.exitTime &&
      !v.asleep &&
      !g.company.open &&
      !g.field?.open &&
      !g.harbor?.device &&
      !g.harbor?.reveal &&
      !g.fair?.trial &&
      !g.fair?.flight &&
      !g.fair?.mechanism &&
      !g.ravine?.trade &&
      !g.ravine?.atFire &&
      !g.castle?.workshop &&
      !g.castle?.reunion &&
      !g.river?.rescue &&
      !g.river?.surge
    );
  }
  find(g: Game) {
    if (!this.current || this.finds >= this.deck.length - this.index) return;
    this.finds++;
    g.changed++;
    if (this.finds === 1) g.audio.fx("bell", 0.47, 2);
  }
  private commit(g: Game) {
    g.changed++;
    g.checkpoint?.();
  }
  meet(g: Game) {
    const b = this.current;
    if (!b || !this.available(g)) return;
    this.open = true;
    g.attacking = g.guard = g.aiming = g.walk = false;
    g.dx = g.dz = 0;
    const c = rec(b.word.id);
    const teach =
      (!this.met && !introduced(b.word)) ||
      c.refresh === "retry" ||
      c.refresh === "waiting";
    this.page = teach || !this.finds ? "offer" : "choose";
    if (this.page === "offer") this.assisted = true;
    if (teach) {
      introduceForm(b.word);
      flushMastery();
    }
    this.met = true;
    this.repeat(g);
    this.commit(g);
  }
  repeat(g: Game) {
    if (!this.open || g.suspended) return;
    if (this.page === "reward") {
      const h = this.host(g);
      if (h === this.reward) g.audio.sayAs?.(h.actor, h.line, false);
      else g.audio.sayAs?.(h.actor, "¡Gracias!", false);
    } else if (this.current) {
      // The guide gives one complete recorded instruction, then the
      // separate vocabulary token. No splicing articles or synthetic words.
      if (this.page === "offer")
        g.audio.say(
          prompts.bring,
          false,
          this.current.word.es,
          ...(this.finds ? [] : [fieldLines.box]),
        );
      else
        g.audio.sayAs(
          this.host(g).actor,
          lines.choose,
          false,
          this.current.word.es,
        );
      this.listening = !!g.audio.busy;
      g.changed++;
    }
  }
  next(g: Game) {
    if (!this.open || g.suspended || this.page !== "offer") return;
    if (!this.finds) {
      this.close(g);
      return;
    }
    this.page = "choose";
    this.repeat(g);
    g.changed++;
  }
  hint(g: Game) {
    if (!this.open || this.page !== "choose" || g.suspended) return;
    this.hinted = this.assisted = true;
    this.wrong = -1;
    this.page = "offer";
    this.repeat(g);
    this.commit(g);
  }
  pick(g: Game, i: number) {
    const b = this.current;
    if (
      !this.open ||
      g.suspended ||
      !b ||
      !this.finds ||
      this.page !== "choose" ||
      !Number.isInteger(i) ||
      !b.choices[i] ||
      this.listening ||
      g.audio.busy
    )
      return;
    const hit = b.choices[i] === b.word;
    const c = rec(b.word.id);
    // A miss belongs to the requested word. A hint, retry, silent round
    // or correct immediate echo is only practice, even after reopening.
    const helped =
      this.tried ||
      S().muted ||
      this.assisted ||
      (hit && recallGap(c, Date.now()) < GAP[0]);
    record(b.word.id, hit, helped, b.choices.length, true, false, "picture");
    if (hit && helped) supported(b.word.id);
    flushMastery();
    if (!hit) {
      this.wrong = i;
      this.tried = this.assisted = true;
      g.audio.fx("wrong", 0.65);
      this.page = "offer";
      this.repeat(g);
    } else {
      this.reward = this.prize(g);
      if (this.reward.icon === "blade") g.company.edge += 3;
      else if (this.reward.icon === "heart") g.heal();
      else g.company.ward = true;
      this.index++;
      this.finds--;
      this.hinted = this.met = this.assisted = this.tried = false;
      this.wrong = -1;
      this.page = "reward";
      g.audio.fx("sparkle");
      this.repeat(g);
    }
    this.commit(g);
  }
  close(g: Game) {
    if (!this.open || g.suspended) return;
    this.open = false;
    this.page = "offer";
    this.wrong = -1;
    g.audio.stop();
    this.commit(g);
  }
  save() {
    const { index, finds, met, assisted, tried } = this;
    return { index, finds, met, assisted, tried };
  }
  restore(q?: ReturnType<Errands["save"]>) {
    if (
      !q ||
      !Number.isInteger(q.index) ||
      q.index < 0 ||
      q.index > this.deck.length
    )
      return;
    this.index = q.index;
    if (
      Number.isInteger(q.finds) &&
      q.finds >= 0 &&
      q.finds <= this.deck.length - this.index
    )
      this.finds = q.finds;
    this.met = q.met === true;
    this.tried = q.tried === true;
    this.assisted = this.tried || q.assisted === true;
  }
}
