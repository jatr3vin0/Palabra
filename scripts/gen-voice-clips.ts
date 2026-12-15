/**
 * Pre-generated voice cast — PHASE 1 (owner directive 2026-11-12).
 *
 * The owner's device has NO usable Spanish speechSynthesis voice (device
 * capability limit — the boot pill fired correctly). But the owner HAS heard
 * kokoro-generated clips, so audio playback through the app works. This script
 * therefore generates the FIXED Spanish corpus server-side, once, and ships it
 * as mp3 files + a manifest the client plays through plain <audio> — no live
 * TTS, no device voice needed.
 *
 * Corpus = everything the game speaks through speakSpanish() with a cast key:
 *   - public/eldoria/src/dialogue_content.js — every NPC variant page + the
 *     signposts (voice per palabra_npc_config.js; signs read by the narrator)
 *   - scenes: IntroScene pages, VictoryScene lines, GameOverScene arrival +
 *     menu options, PauseScene strings, TitleScene lines
 *   - item-get banners (name + desc per items.js row), boss names
 *   - mission first-win gem lines (per PALABRA_MISSIONS reward)
 *   - the frame engine: every frame's greeting / howto / howtoSpoken / praise /
 *     gentle / farewell, round.say lines, the REWARD explanation, the
 *     scripture moment (incl. pack verse + spoken reference), achievement
 *     ¡Logro: …! lines, and the fixed session strings of the four mini-games
 *     (wave/tablero/ronda/cruce progress, heart-out line, pack word echoes,
 *     spelling chants, TPR cross commands + gentle miss lines)
 *
 * Clip naming: sha1(text + "\u0000" + voiceKey) → public/voice-clips/<voiceKey>/<hash>.mp3
 * Manifest  : public/voice-clips/manifest.json — { clips: { <voiceKey>: { <text>: "<voiceKey>/<hash>.mp3" } } }
 * (The client looks lines up by EXACT text under the cast key — no client-side
 * hashing, no drift room: a line the corpus does not carry is a device-voice
 * fallback, byte-for-byte the old path.)
 *
 * Voice: kokoro-js 1.2.1 (Apache-2.0) on onnx-community/Kokoro-82M-v1.0-ONNX
 * (fp32; quantized CPU weights produced clipped/static PCM), one .bin per cast
 * row's voiceId (ef_dora / em_alex / em_santa), speed =
 * the cast row's speed. Spanish G2P = the full system espeak-ng data/CLI
 * (GPL-3; the npm WASM bundle's partial Spanish data spells punctuation and
 * accented characters by name). MP3 via
 * @breezystack/lamejs (24 kHz mono, 96 kbps).
 *
 * Run: bun scripts/gen-voice-clips.ts   (resumable — existing files are kept)
 */

import { createHash } from "node:crypto";
import { execFileSync } from "node:child_process";
import { mkdir, stat, writeFile } from "node:fs/promises";
import { fileURLToPath } from "node:url";
import path from "node:path";
import { KokoroTTS } from "kokoro-js";
import lamejs from "@breezystack/lamejs";

// ── repo paths ───────────────────────────────────────────────────────────────
const ROOT = path.resolve(path.dirname(fileURLToPath(import.meta.url)), "..");
const OUT_DIR = path.join(ROOT, "public", "voice-clips");
const MODEL = "onnx-community/Kokoro-82M-v1.0-ONNX";
const MODEL_DTYPE = "fp32" as const;

// ── the cast (src/lib/voiceCast.ts is the ONE table) ────────────────────────
type VoiceKey = keyof typeof VOICE_CAST;
import { VOICE_CAST } from "../src/lib/voiceCast";
import { frames, GENESIS_1_1 } from "../src/lib/frames";
import { curve as sokobanCurve } from "../src/games/templates/sokoban-word/curve";
import { curve as breakoutCurve } from "../src/games/templates/breakout-word/curve";
import { composedCrossSay, gentleMissSay } from "../src/games/templates/road-cross-word/rounds";
import { BOUND_POOL, spellingFor, spellingForReplay, composedSpellSay } from "../src/content/packs/a0-u04-breakout";
import { poolEs as u05Words } from "../src/content/packs/a0-u05-sokoban";

// ── the eldoria world data (plain scripts that assign window globals) ───────
(globalThis as Record<string, unknown>).window = {};
(globalThis as Record<string, unknown>).DIALOGUE = {};
const W = (globalThis as Record<string, unknown>).window as Record<string, unknown>;
// @ts-ignore — eldoria world scripts are plain browser globals, not TS modules
await import("../public/eldoria/src/palabra_npc_config.js");
// @ts-ignore — eldoria world scripts are plain browser globals, not TS modules
await import("../public/eldoria/src/dialogue_content.js");
// @ts-ignore — eldoria world scripts are plain browser globals, not TS modules
await import("../public/eldoria/src/items.js");
try {
  // @ts-ignore — eldoria world scripts are plain browser globals, not TS modules
  await import("../public/eldoria/src/bosses.js");
} catch (err) {
  console.warn("bosses.js not importable (missing globals) — boss names skipped:", String((err as Error)?.message ?? err).slice(0, 100));
}
const PALABRA_NPCS = W.PALABRA_NPCS as Record<string, { name: string; voice: string }>;
const DIALOGUE = (globalThis as Record<string, unknown>).DIALOGUE as Record<string, Array<{ lines?: string[][] }>>;
const ITEMS = W.ITEMS as Record<string, { name: string; desc: string }>;
const MISSIONS = (W.PALABRA_MISSIONS ?? {}) as Record<string, { reward?: { gems?: number } }>;
const BOSSES = (W.BOSSES ?? {}) as Record<string, { name?: string; voice?: string }>;

// ── corpus assembly ──────────────────────────────────────────────────────────
type Line = { voice: VoiceKey; text: string; src: string };
const corpus: Line[] = [];
/** NO trim: the manifest key must be the EXACT call-site bytes (the runtime
 * looks lines up by exact text — a trimmed key would miss a raw call-site
 * string with outer whitespace). Only empty strings are skipped. */
const add = (voice: string, text: string, src: string) => {
  const t = String(text);
  if (!t.trim()) return;
  if (!(voice in VOICE_CAST)) throw new Error(`gen-voice-clips: unknown cast key "${voice}" for ${src}`);
  corpus.push({ voice: voice as VoiceKey, text: t, src });
};

// 1) world dialogue — every NPC variant page, joined exactly like
//    UIScene.speakPage() speaks it: d.pages[d.page].join(' ')
for (const [npcId, meta] of Object.entries(PALABRA_NPCS)) {
  const variants = DIALOGUE[npcId];
  if (!variants) continue;
  variants.forEach((v, vi) => {
    for (const page of v.lines ?? []) add(meta.voice, page.join(" "), `dialogue:${npcId}#${vi}`);
  });
}
// signposts — the whole sign array is ONE page (dialogue.js wraps it), read by
// the narrator (PALABRA_SIGN_VOICE)
for (const [signId, pages] of Object.entries(DIALOGUE.signs as unknown as Record<string, string[]>)) {
  add("narrator", pages.join(" "), `sign:${signId}`);
}

// ── 2) scenes — SINGLE SOURCE OF TRUTH: every string is EXTRACTED from the
//    scene file's bytes (the same bytes Phaser runs), never hand-copied. An
//    anchor that misses is a HARD ERROR — the corpus must never silently
//    drift from the call sites again (the owner's wrong-audio report). ────────
const readFile = (await import("node:fs/promises")).readFile;
const SC = path.join(ROOT, "public", "eldoria", "src");
/** Pull a literal from a world file and evaluate it — exact call-site bytes. */
async function literal(file: string, anchor: RegExp, what: string): Promise<unknown> {
  const src = await readFile(path.join(SC, file), "utf8");
  const m = src.match(anchor);
  if (!m) throw new Error(`gen-voice-clips: anchor for ${what} NOT FOUND in ${file} — corpus would drift`);
  return eval("(" + m[1] + ")");
}
/** Pull one single-quoted string literal that follows a fixed prefix. */
async function litStr(file: string, anchor: RegExp, what: string): Promise<string> {
  const src = await readFile(path.join(SC, file), "utf8");
  const m = src.match(anchor);
  if (!m) throw new Error(`gen-voice-clips: anchor for ${what} NOT FOUND in ${file} — corpus would drift`);
  return m[1];
}

// IntroScene.js — pages spoken as `this.pages[page].filter(Boolean).join(' ')`
const introPages = (await literal("scenes/IntroScene.js", /this\.pages = (\[[\s\S]*?\]);/, "intro pages")) as string[][];
for (const page of introPages) add("narrator", page.filter(Boolean).join(" "), "scene:IntroScene");
// VictoryScene.js — `lines.map(l => l[0]).join(' ')`
const victoryLines = (await literal("scenes/VictoryScene.js", /const lines = (\[[\s\S]*?\]);/, "victory lines")) as Array<[string, number, string, number]>;
add("narrator", victoryLines.map((l) => l[0]).join(" "), "scene:VictoryScene");
// GameOverScene.js — arrival line + `this.opts` menu options
add("narrator", await litStr("scenes/GameOverScene.js", /Palabra\.speak\('([^']+)', 'narrator'\)/, "gameover arrival"), "scene:GameOverScene");
const goOpts = (await literal("scenes/GameOverScene.js", /this\.opts = (\[[\s\S]*?\]);/, "gameover opts")) as string[];
for (const o of goOpts) add("narrator", o, "scene:GameOverScene");
// PauseScene.js — title, save-result ternary, slider labels, music toggle
add("narrator", await litStr("scenes/PauseScene.js", /Palabra\.speak\('(PAUSA)', 'narrator'\)/, "pause title"), "scene:PauseScene");
{
  const src = await readFile(path.join(SC, "scenes/PauseScene.js"), "utf8");
  const save = src.match(/speak\(ok \? '([^']+)' : '([^']+)'/);
  if (!save) throw new Error("gen-voice-clips: anchor for pause save-result NOT FOUND");
  add("narrator", save[1], "scene:PauseScene");
  add("narrator", save[2], "scene:PauseScene");
  const music = src.match(/speak\('Música: ' \+ \(AUDIO\.musicMuted \? '([^']+)' : '([^']+)'\)/);
  if (!music) throw new Error("gen-voice-clips: anchor for pause music toggle NOT FOUND");
  add("narrator", "Música: " + music[2], "scene:PauseScene"); // unmuted → SÍ branch
  add("narrator", "Música: " + music[1], "scene:PauseScene"); // muted → NO branch
  for (const k of ["music", "voice", "sfx"]) {
    const lbl = src.match(new RegExp(`key: '${k}', label: '([^']+)'`));
    if (!lbl) throw new Error(`gen-voice-clips: anchor for pause label ${k} NOT FOUND`);
    add("narrator", lbl[1], "scene:PauseScene");
  }
}
// UIScene.js — the banner speech sanitizer (D1): evaluated VERBATIM from the
// scene bytes so corpus keys are always the runtime's sanitized text.
{
  const uisSrc = await readFile(path.join(SC, "scenes/UIScene.js"), "utf8");
  const mSan = uisSrc.match(/window\.PALABRA_BANNER_SAY = (function[\s\S]*?\});/);
  if (!mSan) throw new Error("gen-voice-clips: anchor for PALABRA_BANNER_SAY NOT FOUND in UIScene.js — corpus would drift");
  (globalThis as Record<string, unknown>).__bannerSay = eval("(" + mSan[1] + ")");
}
const bannerSay = (globalThis as Record<string, unknown>).__bannerSay as (s: unknown) => string;
// TitleScene.js — welcome, per-slot menu lines, erase warning
add("narrator", await litStr("scenes/TitleScene.js", /Palabra\.speak\('([^']+)', 'narrator'\)/, "title welcome"), "scene:TitleScene");
{
  const src = await readFile(path.join(SC, "scenes/TitleScene.js"), "utf8");
  const menu = src.match(/'Casilla ' \+ \(this\.sel \+ 1\) \+ '\. ' \+ \(s && s\.exists \? '([^']+)' : '([^']+)'\)/);
  if (!menu) throw new Error("gen-voice-clips: anchor for title menu template NOT FOUND");
  const slots = src.match(/for \(let i = 0; i < (\d+); i\+\+\) \{[\s\S]*?Casilla/);
  const nSlots = slots ? Number(slots[1]) : 3;
  for (let n = 1; n <= nSlots; n++) {
    add("narrator", `Casilla ${n}. ${menu[1]}`, "scene:TitleScene");
    add("narrator", `Casilla ${n}. ${menu[2]}`, "scene:TitleScene");
  }
  add("narrator", await litStr("scenes/TitleScene.js", /Palabra\.speak\('(¡Toca E[^']+)'/, "title erase"), "scene:TitleScene");
}
// palabra.js — the missionResult BANNER is the SINGLE mission-end voice (D1:
// the two redundant Palabra.speak lines are DELETED from palabra.js — they
// double-spoke every mission end and TTS read '+' as English "plus").
// UIScene.showBanner now speaks `info.name + '. ' + PALABRA_BANNER_SAY(
// info.desc || '')` — the composed desc runs through the SAME evaluated
// sanitizer bytes ('+'→más, '·'→',', 'XP'→puntos, '%'→' por ciento').
{
  const src = await readFile(path.join(SC, "palabra.js"), "utf8");
  const bannerName = src.match(/name:\s*'(¡Misión cumplida!)',/);
  const gemDesc = src.match(/desc:\s*'\+' \+ gems \+ '([^']+)'/);
  const noGemsDesc = src.match(/desc:\s*firstWin \? '([^']+)' : '([^']+)'/);
  const uis = await readFile(path.join(SC, "scenes/UIScene.js"), "utf8");
  const joiner = uis.match(/Palabra\.speak\(info\.name \+ '(\. )' \+ PALABRA_BANNER_SAY\(info\.desc \|\| ''\)/);
  if (!bannerName || !gemDesc || !noGemsDesc || !joiner)
    throw new Error("gen-voice-clips: anchor for mission banner NOT FOUND — corpus would drift");
  for (const [mid, m] of Object.entries(MISSIONS)) {
    const gems = m.reward?.gems;
    if (gems) add("narrator", `${bannerName[1]}${joiner[1]}${bannerSay(`+${gems}${gemDesc[1]}`)}`, `bridge:palabra.missionBanner:${mid}`);
  }
  add("narrator", `${bannerName[1]}${joiner[1]}${bannerSay(noGemsDesc[1])}`, "bridge:palabra.missionBanner:noGems");
  add("narrator", `${bannerName[1]}${joiner[1]}${bannerSay(noGemsDesc[2])}`, "bridge:palabra.missionBanner:replay");
}

// 3) item-get banners + boss names
// banner: byte-exact with UIScene `info.name + '. ' + PALABRA_BANNER_SAY(info.desc || '')`
for (const [id, it] of Object.entries(ITEMS)) {
  add("narrator", `${it.name}. ${bannerSay(it.desc || "")}`, `item:${id}`);
  // PauseScene menu voice speaks the BARE item name (nav + pause open)
  add("narrator", it.name, `item-name:${id}`);
}
for (const [id, def] of Object.entries(BOSSES)) {
  const rows = Array.isArray(def) ? def : [def];
  for (const r of rows) if (r?.name && r?.voice) add(r.voice, r.name, `boss:${id}`);
}

// 4) the frame engine — five frames
// REWARD_COPY.spoken.join(" ") (FrameGame.tsx) — the narrator reward line
add("narrator", "¡Muy bien! Puntos, gemas y monedas. Puntos de aprender. Gemas del mundo. Monedas de Palabra. Todo guardado.", "frame:REWARD_COPY");
// SCRIPTURE_MOMENT (FrameGame.tsx) — scripture voice
add("scripture", "Escucha la Palabra de Dios.", "frame:SCRIPTURE_MOMENT");
add("scripture", "Génesis, capítulo uno, versículo uno.", "frame:SCRIPTURE_MOMENT");
add("scripture", GENESIS_1_1, "frame:SCRIPTURE_MOMENT");
add("scripture", "Ahora tú. ¿Qué palabra falta?", "frame:SCRIPTURE_MOMENT");
add("scripture", "Escucha otra vez.", "frame:SCRIPTURE_MOMENT");
add("scripture", "Palabra de Dios. Amén.", "frame:SCRIPTURE_MOMENT");
// pack verses — the verse-driven moment when a pack binding is active
import { packs as A0_PACKS, packVerse } from "../src/content/packs/a0-packs";
for (const p of A0_PACKS) {
  if (!p.scripture) continue;
  const v = packVerse(p);
  add("scripture", v.refSay, `pack:${p.packId}`);
  add("scripture", v.verse, `pack:${p.packId}`);
  add("scripture", v.say, `pack:${p.packId}`);
}
// fixed session strings of the mini-game frames — EXTRACTED from the frame
// components' bytes (same single-source rule as the Phaser scenes: an anchor
// that misses is a hard error, never a silent drift)
{
  const fg = await readFile(path.join(ROOT, "src/components/FrameGame.tsx"), "utf8");
  const rc = await readFile(path.join(ROOT, "src/components/RoadCrossFrame.tsx"), "utf8");
  const bo = await readFile(path.join(ROOT, "src/components/BreakoutFrame.tsx"), "utf8");
  const pick = (src: string, re: RegExp, what: string): string => {
    const m = src.match(re);
    if (!m) throw new Error(`gen-voice-clips: anchor for ${what} NOT FOUND in frame component — corpus would drift`);
    return m[1];
  };
  add("villagerF", pick(fg, /say\("(¡Tablero listo!)"\)/, "sokoban wave-up"), "frame:sokoban");
  add("villagerM", pick(bo, /say\("(¡Ronda lista!)"\)/, "breakout round-up"), "frame:breakout");
  add("villagerM", pick(rc, /say\("(¡Cruce listo!)"\)/, "road-cross round-up"), "frame:road-cross");
  add("villagerM", pick(bo, /say\("(Sin corazones[^"]*)"\)/, "breakout out-of-hearts"), "frame:breakout+road-cross");
  const praises = [...fg.matchAll(/sayPraise\("([^"]+)"\)/g)].map((m) => m[1]);
  if (praises.length < 2) throw new Error("gen-voice-clips: casa praises NOT FOUND in FrameGame.tsx");
  for (const p of praises) add("villagerF", p, "frame:casa");
  const onda = fg.match(/say\(`(¡Onda superada! ¡Onda )\$\{next \+ 1\}(!)`\)/);
  if (!onda) throw new Error("gen-voice-clips: anchor for plaza wave-up NOT FOUND");
  for (let next = 1; next <= 4; next++) add("villagerM", `${onda[1]}${next + 1}${onda[2]}`, "frame:plaza");
}
// achievements — `¡Logro: <label without bangs>!`, narrator voice. FrameGame
// joins MULTIPLE achievements into ONE spoken line (`lines.join(" ")`), so the
// corpus carries every singleton AND every pair (a triple co-occurrence falls
// back to the device voice — a miss, never wrong audio).
const logro = (label: string) => `¡Logro: ${label.replace(/[¡!]/g, "")}!`;
const logroLines = (labels: string[]): string[] => labels.map(logro);
const joined = (ls: string[]) => ls.join(" ");
for (const [tag, curve] of [["sokoban", sokobanCurve], ["breakout", breakoutCurve]] as const) {
  const singles = logroLines(curve.achievements.map((a) => a.label));
  for (const s of singles) add("narrator", s, `achievement:${tag}`);
  for (let i = 0; i < singles.length; i++)
    for (let j = i + 1; j < singles.length; j++)
      add("narrator", joined([singles[i], singles[j]]), `achievement-pair:${tag}`);
}

for (const f of Object.values(frames)) {
  const v = f.voice ?? "narrator";
  add(v, f.greeting.es, `frame:${f.id}`);
  add(v, f.howto.es.join(" "), `frame:${f.id}`);
  if (f.howtoSpoken) add(v, f.howtoSpoken, `frame:${f.id}`);
  for (const p of f.praise) add(v, p, `frame:${f.id}`);
  for (const g of f.gentle) add(v, g, `frame:${f.id}`);
  add(v, f.farewell.es, `frame:${f.id}`);
  const rv = f.roundVoice ?? v;
  for (const r of f.rounds as Array<{ say?: string; word?: string; balloons?: string[]; label?: string }>) {
    if (r.say) add(rv, r.say, `frame:${f.id}:round`);
    if (r.word) add(v, r.word, `frame:${f.id}:word`);
    // scripture balloon-pop (FrameGame.tsx pop()): every balloon value is
    // spoken as a bare word under the ROUND voice — pop() speaks the data
    // value, and the adaptive replay slips missed words (incl. a round's own
    // answer) back in as wrong balloons, so the harvest carries ALL values.
    // label = display form of the answer balloon (readable ⇒ carried too).
    for (const b of r.balloons ?? []) add(rv, b, `frame:${f.id}:balloon`);
    if (r.label) add(rv, r.label, `frame:${f.id}:label`);
  }
}

// 5) pack word echoes + composed chants/commands
// breakout (villagerM): the word echo plus the spelling chants the session
// actually speaks — letters (R1–R3) and syllables (R4) exist only for their
// own round words, and the replay chant rides spellingForReplay (R5)
const trySpell = (es: string, mode: "letters" | "syllables"): string | null => {
  try {
    return composedSpellSay(es, spellingFor(es, mode));
  } catch {
    return null; // the word never plays this mode in a real session
  }
};
for (const es of BOUND_POOL) {
  add("villagerM", `¡${es}!`, "pack:a0-u04");
  for (const chant of [trySpell(es, "letters"), trySpell(es, "syllables")]) {
    if (chant) add("villagerM", chant, "pack:a0-u04");
  }
  add("villagerM", composedSpellSay(es, spellingForReplay(es).seq), "pack:a0-u04");
}
// sokoban (villagerF): the bare pair word spoken on every board entry
for (const es of u05Words) add("villagerF", es, "pack:a0-u05");
// road-cross (villagerM): the TPR command for every lane word, and the gentle
// miss naming BOTH lanes (wrong × target over the pack's words, plus the
// unlabeled-lane row)
for (const es of u05Words) {
  add("villagerM", composedCrossSay(es), "pack:a0-u05");
  add("villagerM", gentleMissSay(null, es), "pack:a0-u05");
  for (const wrong of u05Words) add("villagerM", gentleMissSay(wrong, es), "pack:a0-u05");
}

// ── dedupe (voiceKey, text) — the manifest key ───────────────────────────────
type Clip = { voice: VoiceKey; text: string; hash: string; file: string; srcs: string[] };
const byKey = new Map<string, Clip>();
// ── the /quest world: every word + fixed line (src/quest/corpus.ts is the one list) ──
import { questLines } from "../src/quest/corpus";
for (const t of questLines()) add("narrator", t, "quest");

for (const l of corpus) {
  const hash = createHash("sha1").update(l.text + "\u0000" + l.voice).digest("hex");
  const key = `${l.voice}\u0000${l.text}`;
  const hit = byKey.get(key);
  if (hit) {
    if (!hit.srcs.includes(l.src)) hit.srcs.push(l.src);
    continue;
  }
  byKey.set(key, { voice: l.voice, text: l.text, hash, file: `${l.voice}/${hash}.mp3`, srcs: [l.src] });
}
const clips = [...byKey.values()];
console.log(`corpus: ${corpus.length} spoken lines → ${clips.length} unique clips`);
const perVoice = new Map<string, number>();
for (const c of clips) perVoice.set(c.voice, (perVoice.get(c.voice) ?? 0) + 1);
for (const [v, n] of [...perVoice.entries()].sort()) console.log(`  ${v}: ${n} clips`);

// ── generation ───────────────────────────────────────────────────────────────
/** Full system espeak-ng G2P. The npm WASM build omits enough Spanish data that
 * it reads unknown punctuation/diacritics as character names. Never use it for
 * shipped clips. */
function phonemizeEs(text: string): string {
  let raw: string;
  try {
    raw = execFileSync("espeak-ng", ["-q", "--ipa=3", "-v", process.env.ESPEAK_VOICE ?? "es-419", text], {
      encoding: "utf8",
      maxBuffer: 1024 * 1024,
    });
  } catch (err) {
    throw new Error(`full system espeak-ng is required: ${String((err as Error)?.message ?? err)}`);
  }
  return raw.split("\n").filter((l) => l.trim().length > 0).join(" ").trim();
}

/** Reject the exact family of character-name fallbacks emitted by the partial
 * WASM voice. Stress marks vary, so compare a stress-free form. A standalone
 * letter name is only legitimate when the source itself contains that isolated
 * letter (the spelling mini-game does). */
function assertPhonemeSanity(text: string, phonemes: string): void {
  const p = phonemes.toLocaleLowerCase("es").replace(/[ˈˌ']/gu, "");
  const junk: Array<[string, RegExp]> = [
    ["tilde character name", /atildə|tildə/u],
    ["acute character name", /a?akute|aɣuðo/u],
    ["circumflex character name", /a?θiɾkumflexo|θiɾkunflexo/u],
    ["cedilla character name", /a?θeði(?:ʎ|j)a/u],
    ["breve character name", /a?bɾeβe/u],
    ["plus character name", /(?:^|\s)plus(?:\s|$)/u],
    ["minus character name", /(?:^|\s)minus(?:\s|$)/u],
    ["copyright character name", /kopiɾa(?:it|jt)|kopiɾajt/u],
  ];
  for (const [label, re] of junk) {
    // a line that really contains the word ("breve", "agudo", "tilde"…) legitimately sounds like the character name
    const realWord: Record<string, RegExp> = { "breve character name": /breve/i, "acute character name": /agudo/i, "tilde character name": /tilde/i, "cedilla character name": /cedilla/i, "circumflex character name": /circunflejo/i };
    if (re.test(p) && !realWord[label]?.test(text)) throw new Error(`phoneme sanity: ${label} in ${JSON.stringify(phonemes)}`);
  }
  if (/(?:^|\s)ɛne(?:\s|$)/u.test(p) && !/(?:^|[^\p{L}])n(?:$|[^\p{L}])/iu.test(text)) {
    throw new Error(`phoneme sanity: unexpected Latin letter-name "ene" in ${JSON.stringify(phonemes)}`);
  }
}

/** Guard the raw Kokoro PCM before lossy encoding. This rejects silence,
 * non-finite/static output, sustained clipping, and implausible duration for
 * the amount of spoken text. */
function assertPcmSanity(text: string, audio: Float32Array, sampleRate: number): void {
  if (!Number.isFinite(sampleRate) || sampleRate < 8_000 || !audio.length) throw new Error("PCM sanity: empty/invalid PCM");
  let peak = 0;
  let sumSquares = 0;
  let clipped = 0;
  for (const sample of audio) {
    if (!Number.isFinite(sample)) throw new Error("PCM sanity: non-finite sample/static");
    const a = Math.abs(sample);
    peak = Math.max(peak, a);
    sumSquares += sample * sample;
    if (a >= 0.999) clipped++;
  }
  const rms = Math.sqrt(sumSquares / audio.length);
  const clippedRatio = clipped / audio.length;
  const duration = audio.length / sampleRate;
  const words = Math.max(1, text.match(/[\p{L}\p{N}]+/gu)?.length ?? 0);
  const minDuration = Math.max(0.16, words * 0.06);
  const maxDuration = 2.5 + words * 2.2;
  if (peak < 0.005 || rms < 0.0015) throw new Error(`PCM sanity: near-silent peak=${peak.toFixed(4)} rms=${rms.toFixed(4)}`);
  if (peak > 1.05 || clippedRatio > 0.01) throw new Error(`PCM sanity: clipping/static peak=${peak.toFixed(4)} clipped=${(clippedRatio * 100).toFixed(2)}%`);
  if (duration < minDuration || duration > maxDuration) {
    throw new Error(`PCM sanity: duration ${duration.toFixed(2)}s outside ${minDuration.toFixed(2)}–${maxDuration.toFixed(2)}s for ${words} words`);
  }
}

function encodeMp3(audio: Float32Array, sampleRate: number): Uint8Array {
  const i16 = new Int16Array(audio.length);
  for (let i = 0; i < audio.length; i++) i16[i] = Math.max(-1, Math.min(1, audio[i])) * 32767;
  const enc = new lamejs.Mp3Encoder(1, sampleRate, 96);
  const chunks: Buffer[] = [];
  const SZ = 1152;
  for (let i = 0; i < i16.length; i += SZ) {
    const part = enc.encodeBuffer(i16.subarray(i, i + SZ));
    if (part.length) chunks.push(Buffer.from(part));
  }
  const tail = enc.flush();
  if (tail.length) chunks.push(Buffer.from(tail));
  return new Uint8Array(Buffer.concat(chunks));
}

// CLIPS_DRY=1: assemble + write the manifest only (no model, no audio) —
// used to diff the corpus against the shipped manifest before regenerating.
if (process.env.CLIPS_DRY) {
  const dry: { version: number; generatedAt: string; model: string; clips: Record<string, Record<string, string>> } = {
    version: 1,
    generatedAt: new Date().toISOString(),
    model: MODEL,
    clips: {},
  };
  for (const c of clips) (dry.clips[c.voice] ??= {})[c.text] = c.file;
  await writeFile(path.join(OUT_DIR, "manifest.json"), JSON.stringify(dry, null, 1));
  console.log(`DRY: ${clips.length} unique keys → manifest written, no audio touched`);
  process.exit(0);
}

// Phonemize and validate the WHOLE corpus before loading the model. One bad
// character-name fallback aborts the run before any clip can be replaced.
console.log("phonemizing full corpus with system espeak-ng…");
const phonemesByHash = new Map<string, string>();
for (const c of clips) {
  const phonemes = phonemizeEs(c.text);
  if (!phonemes) throw new Error(`espeak-ng produced no phonemes for ${JSON.stringify(c.text)}`);
  assertPhonemeSanity(c.text, phonemes);
  phonemesByHash.set(c.hash, phonemes);
}
for (const probe of ["Ciudad de Destrucción", "te espera. ¡Ve, peregrino!"]) {
  const ipa = phonemizeEs(probe);
  assertPhonemeSanity(probe, ipa);
  console.log(`  G2P ${JSON.stringify(probe)} → ${ipa}`);
}
console.log(`phoneme sanity: ${clips.length} clips passed`);

console.log("loading kokoro model…");
const tts = await KokoroTTS.from_pretrained(MODEL, { dtype: MODEL_DTYPE, device: "cpu" });
console.log("model ready");

await mkdir(OUT_DIR, { recursive: true });
let generated = 0;
let skipped = 0;
let failed = 0;
let pcmFallbacks = 0;
const failedClips: Clip[] = [];
const t0 = Date.now();
for (let i = 0; i < clips.length; i++) {
  const c = clips[i];
  const outPath = path.join(OUT_DIR, c.file);
  try {
    const st = await stat(outPath);
    if (st.size > 0) {
      skipped++;
      continue;
    }
  } catch {
    // not generated yet
  }
  try {
    const phonemes = phonemesByHash.get(c.hash);
    if (!phonemes) throw new Error("validated phonemes missing from preflight");
    const { input_ids } = tts.tokenizer(phonemes, { truncation: true });
    const primaryVoice = VOICE_CAST[c.voice].voiceId;
    const candidates = [...new Set([primaryVoice, "em_alex", "em_santa"])] as string[];
    let out: { audio: Float32Array; sampling_rate: number } | undefined;
    const pcmErrors: string[] = [];
    for (const voiceId of candidates) {
      try {
        const candidate = await tts.generate_from_ids(input_ids, {
          voice: voiceId,
          speed: VOICE_CAST[c.voice].speed,
        } as unknown as never);
        assertPcmSanity(c.text, candidate.audio, candidate.sampling_rate);
        out = candidate;
        if (voiceId !== primaryVoice) {
          pcmFallbacks++;
          console.warn(`  PCM fallback [${c.voice}] ${primaryVoice} → ${voiceId}: ${JSON.stringify(c.text.slice(0, 55))}`);
        }
        break;
      } catch (err) {
        pcmErrors.push(`${voiceId}: ${String((err as Error)?.message ?? err)}`);
      }
    }
    if (!out) throw new Error(`all voice PCM candidates failed: ${pcmErrors.join(" | ")}`);
    await mkdir(path.dirname(outPath), { recursive: true });
    await writeFile(outPath, encodeMp3(out.audio, out.sampling_rate));
    generated++;
  } catch (err) {
    failed++;
    failedClips.push(c);
    console.warn(`  FAIL [${c.voice}] "${c.text.slice(0, 60)}": ${String((err as Error)?.message ?? err).slice(0, 120)}`);
  }
  if ((generated + failed) % 25 === 0) {
    const mins = ((Date.now() - t0) / 60000).toFixed(1);
    console.log(`  …${generated + failed}/${clips.length} done in ${mins} min`);
  }
}

// ── manifest ─────────────────────────────────────────────────────────────────
const manifest: {
  version: number;
  generatedAt: string;
  model: string;
  clips: Record<string, Record<string, string>>;
} = { version: 1, generatedAt: new Date().toISOString(), model: MODEL, clips: {} };
for (const c of clips) {
  const bucket = (manifest.clips[c.voice] ??= {});
  bucket[c.text] = c.file;
}
await writeFile(path.join(OUT_DIR, "manifest.json"), JSON.stringify(manifest, null, 1));

console.log(`done: ${generated} generated, ${skipped} already on disk, ${failed} failed, ${pcmFallbacks} safe PCM fallbacks`);
for (const c of failedClips) console.warn(`  missing: [${c.voice}] ${c.text.slice(0, 70)}`);
console.log(`manifest: ${clips.length - failed} entries → public/voice-clips/manifest.json`);
if (failed > 0) process.exit(1);

// ── FINAL INTEGRITY ASSERTION (verbatim round-trip) ───────────────────────────
// Every manifest entry must hash back to its own file name, the file must
// exist with audio-worthy size, and no orphan may remain on disk (an orphan
// is a stale generation the resumable run kept — it can never be looked up,
// but leaving it invites drift). Failure exits 1 so CI/steps catch it.
import { readdir, unlink } from "node:fs/promises";
let rtBad = 0;
let rtMissing = 0;
const finalManifest = JSON.parse(await readFile(path.join(OUT_DIR, "manifest.json"), "utf8")) as {
  clips: Record<string, Record<string, string>>;
};
for (const [voice, bucket] of Object.entries(finalManifest.clips)) {
  for (const [text, file] of Object.entries(bucket)) {
    const want = createHash("sha1").update(text + "\u0000" + voice).digest("hex");
    if (!file.startsWith(voice + "/") || path.basename(file, ".mp3") !== want) {
      rtBad++;
      console.error(`  ROUND-TRIP FAIL: [${voice}] ${JSON.stringify(text.slice(0, 50))} → ${file}`);
      continue;
    }
    const sz = (await stat(path.join(OUT_DIR, file)).catch(() => null))?.size ?? 0;
    if (sz < 1200) {
      rtMissing++;
      console.error(`  FILE FAIL: ${file} (${sz}B) for ${JSON.stringify(text.slice(0, 50))}`);
    }
  }
}
// orphans: any mp3 on disk the manifest no longer references
const referenced = new Set<string>();
for (const bucket of Object.values(finalManifest.clips)) for (const f of Object.values(bucket)) referenced.add(f);
let orphaned = 0;
for (const voiceDir of await readdir(OUT_DIR, { withFileTypes: true })) {
  if (!voiceDir.isDirectory()) continue;
  for (const f of await readdir(path.join(OUT_DIR, voiceDir.name))) {
    if (!f.endsWith(".mp3")) continue;
    const rel = `${voiceDir.name}/${f}`;
    if (!referenced.has(rel)) {
      await unlink(path.join(OUT_DIR, rel));
      orphaned++;
    }
  }
}
console.log(`integrity: entries=${Object.values(finalManifest.clips).reduce((n, b) => n + Object.keys(b).length, 0)} roundTripBad=${rtBad} fileBad=${rtMissing} orphansRemoved=${orphaned}`);
if (rtBad > 0 || rtMissing > 0) process.exit(1);

// ── COVERAGE GATE (D3): every dialogue/sign/scene/item/boss/banner page the
// RUNTIME can speak must resolve in the FRESH manifest — on the owner's
// TTS-dead device a manifest miss is total silence for that line. The
// lookups are re-derived here INDEPENDENTLY of the corpus array (fresh
// extraction from the world data + scene bytes, incl. the sanitizer join);
// generation FAILS (exit 1) on any miss.
{
  const gateMisses: string[] = [];
  const has = (voice: string, text: string) => Boolean(finalManifest.clips[voice]?.[text]);
  const gate = (voice: string, text: string, src: string) => {
    if (text && text.trim() && !has(voice, text)) gateMisses.push(`${src} [${voice}] ${text.slice(0, 70)}`);
  };
  for (const [npcId, meta] of Object.entries(PALABRA_NPCS)) {
    const variants = DIALOGUE[npcId];
    if (!variants) continue;
    variants.forEach((v, vi) => { for (const page of v.lines ?? []) gate(meta.voice, page.join(" "), `dialogue:${npcId}#${vi}`); });
  }
  for (const [signId, pages] of Object.entries(DIALOGUE.signs as unknown as Record<string, string[]>)) gate("narrator", pages.join(" "), `sign:${signId}`);
  for (const page of introPages) gate("narrator", page.filter(Boolean).join(" "), "scene:IntroScene");
  gate("narrator", victoryLines.map((l) => l[0]).join(" "), "scene:VictoryScene");
  const goSrc = await readFile(path.join(SC, "scenes/GameOverScene.js"), "utf8");
  const goArr = goSrc.match(/Palabra\.speak\('([^']+)', 'narrator'\)/);
  if (goArr) gate("narrator", goArr[1], "scene:GameOverScene");
  for (const o of goOpts) gate("narrator", o, "scene:GameOverScene");
  for (const [id, it] of Object.entries(ITEMS)) {
    gate("narrator", `${it.name}. ${bannerSay(it.desc || "")}`, `item:${id}`);
    gate("narrator", it.name, `item-name:${id}`);
  }
  for (const [id, def] of Object.entries(BOSSES)) {
    const rows = Array.isArray(def) ? def : [def];
    for (const r of rows) if (r?.name && r?.voice) gate(r.voice, r.name, `boss:${id}`);
  }
  {
    const src = await readFile(path.join(SC, "palabra.js"), "utf8");
    const bn = src.match(/name:\s*'(¡Misión cumplida!)',/);
    const gd = src.match(/desc:\s*'\+' \+ gems \+ '([^']+)'/);
    const ng = src.match(/desc:\s*firstWin \? '([^']+)' : '([^']+)'/);
    const uis2 = await readFile(path.join(SC, "scenes/UIScene.js"), "utf8");
    const jo = uis2.match(/Palabra\.speak\(info\.name \+ '(\. )' \+ PALABRA_BANNER_SAY\(info\.desc \|\| ''\)/);
    if (bn && gd && ng && jo) {
      for (const [mid, m] of Object.entries(MISSIONS)) {
        const gems = m.reward?.gems;
        if (gems) gate("narrator", `${bn[1]}${jo[1]}${bannerSay(`+${gems}${gd[1]}`)}`, `gate:missionBanner:${mid}`);
      }
      gate("narrator", `${bn[1]}${jo[1]}${bannerSay(ng[1])}`, "gate:missionBanner:noGems");
      gate("narrator", `${bn[1]}${jo[1]}${bannerSay(ng[2])}`, "gate:missionBanner:replay");
    } else gateMisses.push("gate:mission-banner anchors NOT FOUND");
  }
  if (gateMisses.length) {
    console.error(`COVERAGE GATE FAILED: ${gateMisses.length} runtime lookups unresolved in the fresh manifest`);
    gateMisses.slice(0, 40).forEach((m) => console.error(`  GATE MISS ${m}`));
    process.exit(1);
  }
  console.log(`coverage gate: dialogue/sign/scene/item/boss/banner lookups all resolve in the fresh manifest`);
}
