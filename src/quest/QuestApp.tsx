/** @jsxImportSource ~/quest/paint */
import { Fit } from "./Fit";
import { silenced } from "./heard";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DH, DW, Engine, Session, type Dir, type Hud, type Prompt, type Result } from "./engine";
import { TitleScene } from "./hub";
import { Card } from "./Card";
import { GLASS_CSS, fitGlass, fullView, uiView } from "./full";
import { MapScene } from "./map";
import { countWin, nextStep, shows, winsAt, type Next } from "./loop";
import { Guards } from "./Guards";
import { burden, paintHero, POSES } from "./hero";
import { WorldMap, Wins } from "./WorldMap";
import { LEVELS, STATION_VILLAGE, levelBoost, reviewOnly, stationGames, stationLevelKey } from "./kits";
import { STATIONS, STATION_COUNT, roadLevelFor, stationWords } from "./stations";
import { VillageScene } from "./village";
import { LEVELS_PER_WORLD, WORLDS, levelKey, levelName, sel } from "./games/platformer";
import { EXAMS, MISSIONS, OFFICIAL, missionLines, type Mission } from "./missions";
import { examInfo } from "./games/exam";
import { VILLAGES, VILLAGE_BY_ID, type VObj, type Village } from "./villageData";
import { GAMES, GAME_BY_ID } from "./games";
import { Art, Pic, Visitor } from "./PicView";
import { ALL_WORDS, BANDS, pictureOf, sentenceOf, wordsForVillage, type Word } from "./words";
const SHOOTERS = new Set(["invasores", "selva", "zona", "misiles", "escuadron", "meteoros", "neon", "aviones", "rayo", "campanas", "modulo", "capsulas", "defensor", "tunel", "ciempies"]);
import { T, chestLine, pieceLine, sayAs, touchLine, upgradeLine, winLine } from "./spoken";
import { canTravelOn, commit, metCount, currentUnit, ladder, markSeen, record, resetAll, route, S, setNoNew, stationProgress, teachSet, unlockedCount, weakWords, type Gear } from "./store";
import { HERO_STAGES, heroStageOf, stageLine } from "./herostage";
import { MATERIALS, MAX_TIER, PIECES, PIECE_BY_ID, check, costOf, gift, goalNeed, perks, setBonus, tierOf, upgradable, upgrade } from "./armor";
import { pilgrimLook, SKINS, } from "./draw";
import { hasClip, speakSpanish, stopSpeaking, setClipRate, warmVoice } from "~/lib/voice";
import { annotateSpeakable, sayTarget } from "./speakable";
import { AlbumPanel, ChestReveal, ExitHook, GoldenRibbon, Letter, LeaguePanel, ParentPanel, RestPanel, Toasts, VisitorPanel, limitReached, themedWords, useToasts } from "./EngageUI";
import { beginGame, finishGame, setGames, showGrant } from "./engage/bridge";
import { VIS } from "./engage/lines";
import { visit as dailyVisit } from "./engage/daily";
import { goldenActive, openGrantedChest, type Summary } from "./engage/director";
import { E as engageState, resetEngage, saveEngage } from "./engage/state";
import type { Grant } from "./engage/rewards";
import type { VisitorId } from "./engage/surprise";
import { LIVE_PATHS, loadPaths, pathId, pathOf } from "./paths/link";
import { PathGame } from "./paths/PathGame";

const FRIENDLY = ["parejas", "conecta", "carriles", "piedras", "bandejas"];
type Screen = "boot" | "title" | "hub" | "play" | "result" | "village";
const say = (t: string) => speakSpanish(t);
/** Several recordings, one after the other. */
const sayAll = ([t, ...rest]: string[]): void => speakSpanish(t, undefined, rest.length ? () => sayAll(rest) : undefined);
const Gloss = ({ en, className = "" }: { en?: string; className?: string }) =>
  en && S().immersion < 2 ? <div data-en className={`text-[20px] font-semibold text-slate-500 ${className}`}>{en}</div> : null;

const btn = "pointer-events-auto min-h-[88px] min-w-[88px] rounded-2xl px-6 py-3 text-[26px] font-extrabold shadow-[0_5px_0_rgba(0,0,0,.22)] active:translate-y-[3px] active:shadow-[0_2px_0_rgba(0,0,0,.22)] transition";
const BTN1 = `${btn} bg-emerald-500 text-white hover:bg-emerald-400`;
const BTN2 = `${btn} bg-white text-slate-700 hover:bg-slate-50`;

export function QuestApp(): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const eng = useRef<Engine | null>(null);
  const hub = useRef<MapScene | null>(null);
  const atRef = useRef<number | null>(null); // station the pilgrim last stood at
  const pendingTravel = useRef<{ from: number; to: number } | null>(null); // a stretch was just won: walk to the next station
  const levelRef = useRef<{ station: number; game: string; level: number } | null>(null);
  const [scale, setScale] = useState(0.6);
  const [wide, setWide] = useState(false); // sideways: every screen of the app lies down
  const shell = useRef<HTMLDivElement>(null);
  const [screen, setScreen] = useState<Screen>("boot");
  useLayoutEffect(() => { document.body.dataset.screen = screen; }, [screen]); // lets floating game controls hide as soon as play stops
  const screenRef = useRef<Screen>("boot");
  screenRef.current = screen;
  const [, bump] = useState(0);
  const re = () => bump((n) => n + 1);
  const setDialog = (_: null) => {}; // (the old NPC dialog is gone: stations have cards now)
  const [station, setStation] = useState<number | null>(null);
  const [cross, setCross] = useState<"fall" | "story" | null>(null);
  const [celeste, setCeleste] = useState(false);
  const [shop, setShop] = useState(false);
  const [path, setPath] = useState(false);
  const [settings, setSettings] = useState(false);
  const [picker, setPicker] = useState(false);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [result, setResult] = useState<(Result & { gameId: string; first: boolean; chest?: { es: string; en: string } }) | null>(null);
  const [forge, setForge] = useState<{ piece: Gear; tier: number; chest?: boolean } | null>(null);
  const [curGame, setCurGame] = useState<string>("");
  const [dpadOn, setDpadOn] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [worldMap, setWorldMap] = useState(false);
  const [world, setWorld] = useState(false); // the map of the whole journey
  const levelPicked = useRef(false);
  const roadRef = useRef<number | null>(null);
  const [barrier, setBarrier] = useState<number | null>(null);
  const [pathRun, setPathRun] = useState<{ k: number; n: number } | null>(null); // an El Camino path is being played (src/quest/paths)
  const [daily, setDaily] = useState<{ days: number; coins: number; chest: boolean; rested: boolean; weeks: number; weekReset: boolean } | null>(null);
  // engagement layer (docs/DESIGN-ENGAGEMENT.md)
  const [chestQ, setChestQ] = useState<Extract<Grant, { type: "chest" }>[]>([]);
  const [summary, setSummary] = useState<Summary | null>(null);
  const [album, setAlbum] = useState(false);
  const [league, setLeague] = useState(false);
  const [parent, setParent] = useState(false);
  const [rest, setRest] = useState(false);
  const [visitor, setVisitor] = useState<VisitorId | null>(null);
  const [visitorOpen, setVisitorOpen] = useState(false);
  const [letter, setLetter] = useState(false);
  const [featuredNow, setFeaturedNow] = useState(false);
  const toasts = useToasts();
  const dailyChecked = useRef(false);
  const [teach, setTeach] = useState<{ words: Word[]; game: string; level?: number } | null>(null);
  const [taught, setTaught] = useState<number>(-1); // how many of the lesson cards have been revealed so far
  const missionRef = useRef<Mission | null>(null);
  const [vill, setVill] = useState<{ v: Village; last: VObj | null; found: number; total: number } | null>(null);
  const focusRef = useRef<Word[] | null>(null);
  const returnVillage = useRef<string | null>(null);
  const enterVillageRef = useRef<(id: string) => void>(() => {});
  const toGames = useRef(false);

  // ---------------------------------------------------------------- engine
  /** The pilgrim has just reached station i: story beats of the journey. */
  const arrive = useCallback((i: number) => {
    atRef.current = i;
    hub.current?.refresh();
    const st = STATIONS[i];
    if (st.id === "cruz" && S().stage < 1) { const sv = S(); sv.stage = Math.max(sv.stage, 1) as 1; commit(); setCross("story"); speakSpanish(T.cross, undefined, () => say(T.crossArmor)); re(); }
    else if (i === STATION_COUNT - 1) { setCeleste(true); say(T.celeste); }
    else say(st.es);
    if (toGames.current) { toGames.current = false; hub.current?.setFrozen(true); setStation(i); } // a trip taken for the games there: they open on arrival
  }, []);

  const goHub = useCallback((_atVillage?: string) => {
    const e = eng.current;
    if (!e) return;
    focusRef.current = null;
    missionRef.current = null;
    levelPicked.current = false;
    roadRef.current = null;
    setBarrier(null);
    setTeach(null);
    if (!dailyChecked.current) { dailyChecked.current = true; const d = dailyVisit(); if (d) { S().coins += d.coins; commit(); setDaily({ days: d.days, coins: d.coins, chest: d.chest.length > 0, rested: d.returned, weeks: d.weeks, weekReset: d.weekReset }); window.setTimeout(() => say(T.daily), 400); } if (limitReached()) setRest(true); }
    returnVillage.current = null;
    setVill(null);
    setPathRun(null);
    setMissionsOpen(false);
    setWorldMap(false);
    e.session = null;
    e.swipe = false;
    const rt = route();
    const pt = pendingTravel.current; pendingTravel.current = null;
    const h: MapScene = new MapScene(
      {
        station: (i) => { h.setFrozen(true); setStation(i); atRef.current = i; say(STATIONS[i].es); },
        road: (k) => { h.setFrozen(true); setBarrier(k); say(canTravelOn(k) ? T.roadReady : T.roadClosed); if (LIVE_PATHS.has(k)) loadPaths().catch(() => {}); },
        locked: () => say(T.stationLocked),
      },
      rt,
      pt ? pt.from : Math.min(atRef.current ?? rt, rt),
    );
    hub.current = h;
    e.setScene(fullView(h));
    if (pt) { h.centerOn(pt.from); h.setFrozen(true); window.setTimeout(() => h.travelTo(pt.to, () => { h.setFrozen(false); arrive(pt.to); }), 700); }
    else h.centerOn(h.at);
    setScreen("hub");
    setPrompt(null);
    setHud(null);
    setResult(null);
    setDpadOn(false);
    setDialog(null);
    setPicker(false);
  }, []);

  /** Every game and every path opens the same way: golden hour, featured game, surprise visitor, warm-up window (engagement layer). */
  const openSession = useCallback((id: string, exam: boolean) => {
    setGames(GAMES.map((g) => g.id));
    const info = beginGame(id, exam);                // engagement layer: golden hour, featured game, surprise visitor, warm-up window
    setFeaturedNow(info.featured); setSummary(null); setChestQ([]); setVisitor(info.visitor); setVisitorOpen(false);
    if (info.golden) window.setTimeout(() => say(T.goldenHour), 500);
  }, []);
  /** Every game and every path ends the same way: coins, stars, the road onward, chests and the result card. */
  const settle = useCallback((id: string, r: Result) => {
    const s = S();
    const first = !(s.plays[id] > 0);
    s.coins += r.coins;
    s.stars[id] = Math.max(s.stars[id] ?? 0, r.stars);
    s.plays[id] = (s.plays[id] ?? 0) + 1;
    s.last[id] = Date.now();
    if ((id === "aventura" || pathOf(id) != null) && roadRef.current != null && r.win) { const k = roadRef.current; if ((s.route ?? 0) <= k) { s.route = k + 1; s.coins += 25; } pendingTravel.current = { from: k, to: k + 1 }; toGames.current = (s.route ?? 0) > k + 1; } // a road always ends where it leads, also when it is run again
    const lr = levelRef.current;
    if (lr && lr.game === id && roadRef.current == null && r.win) { const sid = STATIONS[lr.station].id, key = stationLevelKey(sid, lr.game, lr.level), cl = (s.cleared ??= {}); cl[key] = Math.max(cl[key] ?? 0, r.stars); cl[sid] = Math.max(cl[sid] ?? 0, r.stars); }
    if (r.win && roadRef.current == null && pathOf(id) == null && !missionRef.current) countWin(lr?.station ?? route());
    if (id === "aventura" && r.win) { const lk = levelKey(sel.world, sel.level), lv = (s.lv ??= {}); lv[lk] = Math.max(lv[lk] ?? 0, Math.max(1, r.stars)); }
    // 🎁 the engagement layer decides every reward: miles, the first-clear / personal-best chest, the exit hook (docs/DESIGN-ENGAGEMENT.md)
    let chest: { es: string; en: string } | undefined;
    let pendingSay = "";
    const lvl = id === "aventura" ? sel.world * LEVELS_PER_WORLD + sel.level + 1 : (pathOf(id) ?? (lr?.level ?? 1) - 1) + 1;
    const fin = finishGame({ game: id, level: lvl, win: r.win, stars: r.stars, score: r.score, goal: r.goal, progress: r.progress });
    setSummary(fin.summary);
    const chests = fin.summary.rewards.filter((g): g is Extract<Grant, { type: "chest" }> => g.type === "chest");   // first-clear / personal-best / full camp bar (each opened with the cue-then-reveal screen)
    if (chests.length) { setChestQ(chests); pendingSay = T.chestFound; }
    commit();
    setResult({ ...r, gameId: id, first, chest });
    setScreen("result");
    setPrompt(null);
    setDpadOn(false);
    const m = missionRef.current;
    if (m) {
      const ms = (s.mstars ??= {});
      ms[m.id] = Math.max(ms[m.id] ?? 0, r.stars);
      if (m.official) {
        if (r.win) { const ex = (s.exams ??= []); if (!ex.includes(m.exam!)) { ex.push(m.exam!); s.coins += 50; } commit(); say(T.examPass); } else { commit(); say(T.examFail); }
        return;
      }
      commit();
    }
    say(pendingSay || (r.win ? winLine(r.coins) : T.lose));
  }, []);

  /** What to do is HEARD before the first two plays of a game: big picture, spoken sentence, then it starts by itself (or on a tap). Nobody has to read. */
  const [intro, setIntro] = useState<{ id: string; go: () => void } | null>(null);
  const introRef = useRef<object | null>(null); // closing the screen also cancels the start that waits for the voice
  const startGame = useCallback((id: string, focus?: Word[], mission?: Mission, level = 1, told = false) => {
    const e = eng.current, def = GAME_BY_ID[id];
    if (!e || !def) return;
    if (!told && !def.exam && (S().told?.[id] ?? 0) < 2 && hasClip(def.howto.es) && !(id === "aventura" && !levelPicked.current)) {
      setDialog(null); setPicker(false); setResult(null);
      S().told = { ...S().told, [id]: (S().told?.[id] ?? 0) + 1 };
      commit();
      const mine = (introRef.current = {});
      const go = () => { if (introRef.current !== mine) return; introRef.current = null; setIntro(null); stopSpeaking(); startGame(id, focus, mission, level, true); };
      setIntro({ id, go });
      speakSpanish(def.howto.es, undefined, () => window.setTimeout(go, 350));
      return;
    }
    if (focus) { focusRef.current = focus; missionRef.current = mission ?? null; }
    if (id === "aventura" && !levelPicked.current) { setDialog(null); setPicker(false); setResult(null); setWorldMap(true); return; } // the platformer starts from its world map
    commit();
    setDialog(null);
    setPicker(false);
    setResult(null);
    setCurGame(id);
    setDpadOn(!!def.dpad);
    setScreen("play");
    setHud(null);
    setPathRun(null);
    openSession(id, !!def.exam);
    new Session(e, def, {
      prompt: (p) => setPrompt(p),
      hud: (h) => setHud(h),
      finish: (r) => settle(id, r),
    }, focusRef.current, level);
  }, [openSession, settle]);

  /** Before a destination game: meet the next few new words as picture + sound, then the written word. */
  const playWithLesson = useCallback((game: string, level = 1) => {
    const ws = teachSet(4);
    if (ws.length >= 2) { setDialog(null); setPicker(false); setResult(null); setTeach({ words: ws, game, level }); setTaught(-1); return; }
    startGame(game, undefined, undefined, level);
  }, [startGame]);

  /** A game of a stop, at a level. */
  const playAt = useCallback((i: number, game: string, level: number) => {
    const st = STATIONS[i];
    stopSpeaking(); setStation(null); setBarrier(null); roadRef.current = null; missionRef.current = null; focusRef.current = null;
    levelRef.current = { station: i, game, level };
    setNoNew(reviewOnly(st));
    if (game === "aventura") { sel.world = Math.min(WORLDS.length - 1, Math.floor((level - 1) / LEVELS_PER_WORLD)); sel.level = (level - 1) % LEVELS_PER_WORLD; levelPicked.current = true; startGame(game, undefined, undefined, level); }
    else if (level === 1) playWithLesson(game, Math.min(LEVELS, 1 + levelBoost(st))); else startGame(game, undefined, undefined, Math.min(LEVELS, level + levelBoost(st)));
  }, [startGame, playWithLesson]);

  /** The road between two stations IS a level: a side-scrolling run through the pilgrim's platformer world. */
  const startPath = useCallback((k: number) => {
    const e = eng.current;
    if (!e) return;
    commit();
    focusRef.current = null; missionRef.current = null; levelRef.current = null; roadRef.current = k;
    setNoNew(false);
    setBarrier(null); setDialog(null); setPicker(false); setResult(null); setPrompt(null); setHud(null); setDpadOn(false);
    e.session = null; e.swipe = false; e.setScene(null);
    setCurGame(pathId(k));
    setScreen("play");
    openSession(pathId(k), false);
    setPathRun((o) => ({ k, n: (o?.n ?? 0) + 1 }));
  }, [openSession]);
  const startRoad = useCallback((k: number, plain = false) => {
    if (LIVE_PATHS.has(k) && !plain) { startPath(k); return; }
    const { world, level } = roadLevelFor(k);
    sel.world = world; sel.level = level;
    levelPicked.current = true;
    roadRef.current = k;
    setNoNew(false);
    setBarrier(null);
    startGame("aventura");
  }, [startGame, startPath]);

  /** THE NEXT THING TO DO, from wherever it is offered. */
  const doNext = useCallback((n: Next) => {
    if (n.kind === "road") { setStation(null); startRoad(n.k); }
    else if (n.kind === "game") playAt(n.i, n.game, n.level);
  }, [startRoad, playAt]);
  /** The map of the whole journey: walk to any reached place, or run the road that leads there. */
  const travel = useCallback((i: number, run: boolean) => {
    const h = hub.current;
    setWorld(false);
    if (!h) return;
    h.setFrozen(true);
    if (run && i > 0) { const go = () => { atRef.current = i - 1; startRoad(i - 1); }; if (h.at === i - 1) go(); else h.travelTo(i - 1, go); }
    else { toGames.current = true; if (h.at === i) arrive(i); else h.travelTo(i, () => arrive(i)); }
  }, [startRoad, arrive]);

  const enterVillage = useCallback((id: string) => {
    const e = eng.current, v = VILLAGE_BY_ID[id];
    if (!e || !v) return;
    returnVillage.current = id;
    focusRef.current = null;
    e.session = null;
    e.swipe = false;
    const sc: VillageScene = new VillageScene(v, {
      touch: (o, _first, found, total) => { setVill({ v, last: o, found, total }); say(touchLine(o.es, o.say)); },
      complete: () => {
        const s = S();
        const done = (s.vdone ??= []);
        if (!done.includes(v.id)) { done.push(v.id); s.coins += 8; sc.fx.confetti(720); sc.fx.popup(360, 520, "+8 🪙", "#ffd93d"); commit(); say(T.villageDone); re(); }
      },
    });
    sc.held = (d: Dir) => e.held(d);
    e.setScene(fullView(sc));
    setScreen("village");
    setVill({ v, last: null, found: sc.found, total: sc.total });
    setDialog(null); setPrompt(null); setHud(null); setResult(null); setPicker(false);
    setDpadOn(true);
    say(v.intro.es);
  }, []);
  enterVillageRef.current = enterVillage;

  useEffect(() => {
    setClipRate(S().slow ? 0.8 : 1);
    warmVoice(); // loads the pre-generated voice-clip manifest (and arms the device-voice fallback)
    const e = new Engine(cv.current!);
    eng.current = e;
    e.setScale(0.6);
    e.start();
    if (S().gender) goHub();
    else { e.setScene(fullView(new TitleScene())); setScreen("title"); }
    (window as unknown as { __quest: unknown }).__quest = {
      play: (id: string, focus?: Word[], mission?: Mission, level?: number) => startGame(id, focus, mission, level, true), launch: startGame, hub: goHub, engine: e,
      session: () => e.session, solve: () => (e.session?.scene ?? e.scene)?.solve?.(), save: S,
      scene: () => e.scene, games: GAMES.map((g) => g.id), silenced: () => [...silenced], ready: () => e.ready,
      arrive: (i: number) => arrive(i), learn: (i: number) => { for (const w of stationWords(i)) { record(w.id, true); record(w.id, true); } hub.current?.refresh(); }, villages: VILLAGES, stations: STATIONS, route: () => route(), openStation: (i: number) => { hub.current?.setFrozen(true); setStation(i); atRef.current = i; }, travel: (k: number) => { startRoad(k); },
      pickLevel: (w: number, n: number, focus?: Word[], told = true) => { sel.world = w; sel.level = n; levelPicked.current = true; setWorldMap(false); startGame("aventura", focus, undefined, w * LEVELS_PER_WORLD + n + 1, told); },
      unlockAll: () => { ALL_WORDS.forEach((w) => { for (let i = 0; i < 3; i++) record(w.id, true); }); S().route = 40; hub.current?.setRoute(40); },
      engage: (k: string, v?: string) => {   // QA hook (scripts/ui-audit.cjs): open each engagement screen
        if (k === "album") setAlbum(true); else if (k === "league") setLeague(true); else if (k === "parent") setParent(true); else if (k === "rest") setRest(true);
        else if (k === "village") enterVillage(VILLAGES[0].id); else if (k === "nochest") setChestQ([]); else if (k === "shop") setShop(true); else if (k === "camino") setPath(true); else if (k === "missions") setMissionsOpen(true); else if (k === "settings") setSettings(true); else if (k === "picker") setPicker(true);
        else if (k === "forge") setForge({ piece: PIECES[0].id, tier: 2 }); else if (k === "cross") setCross("story"); else if (k === "celeste") setCeleste(true); else if (k === "barrier") setBarrier(0);
        else if (k === "world") setWorld(true); else if (k === "teach") setTeach({ words: stationWords(0).slice(0, 4), game: "parejas" });
        else if (k === "letter") setLetter(true); else if (k === "daily") setDaily({ days: 3, coins: 20, chest: true, rested: true, weeks: 3, weekReset: false });
        else if (k === "chest") { setScreen("result"); setChestQ([{ type: "chest", kind: v === "camp" ? "camp" : "milestone", reason: "qa" }]); }
        else if (k === "card") showGrant([{ type: "card", id: v ?? "casa", dup: false, rarity: "golden" } as never]);
        else if (k === "visitor") { setScreen("result"); setVisitor((v ?? "mercader") as VisitorId); setVisitorOpen(true); }
      },
      road: (k: number) => startRoad(k), path: (k: number) => startPath(k), closeAll: () => { introRef.current = null; setIntro(null); setSettings(false); setShop(false); setPath(false); setMissionsOpen(false); setForge(null); setDaily(null); setTeach(null); setBarrier(null); setCross(null); setCeleste(false); setDialog(null); setWorldMap(false); setResult(null); setPicker(false); setAlbum(false); setLeague(false); setParent(false); setRest(false); setChestQ([]); setVisitorOpen(false); setLetter(false); hub.current?.setFrozen(false); }, uiLines: () => (box.current ? [...new Set(annotateSpeakable(box.current))] : []), hasClip, lesson: (g: string) => playWithLesson(g), setRoute: (r: number) => { S().route = r; hub.current?.setRoute(r); },
    };
    return () => { e.stop(); eng.current = null; };
  }, [goHub, startGame]);

  // EVERYTHING YOU CAN READ, YOU CAN HEAR: mark every visible Spanish text (tap = speak). See speakable.ts.
  useEffect(() => { if (box.current) annotateSpeakable(box.current); });

  // The lesson card plays itself: each word is shown as a picture first, then spoken and written, one after the other.
  useEffect(() => {
    if (!teach) return;
    const ids: number[] = [];
    teach.words.forEach((w, i) => {
      ids.push(window.setTimeout(() => { setTaught(i); say(w.es); }, 900 + i * 2200));
    });
    return () => ids.forEach((t) => window.clearTimeout(t));
  }, [teach]);

  useLayoutEffect(() => {
    const noZoom = (e: Event) => e.preventDefault(); // iOS pinch / double-tap zoom would magnify and crop the whole game
    document.addEventListener("gesturestart", noZoom as EventListener);
    document.addEventListener("gesturechange", noZoom as EventListener);
    const fit = () => {
      const b = box.current;
      if (!b) return;
      const vv = window.visualViewport;
      if (vv && vv.scale > 1.01) window.scrollTo(0, 0);
      const s = Math.min(b.clientWidth / DW, b.clientHeight / DH);
      setScale(s);
      const v = uiView(b.clientWidth, b.clientHeight);
      setWide(v.wide);
      if (shell.current) fitGlass(shell.current, b.clientWidth, b.clientHeight, s);
      eng.current?.setScale(s);
    };
    fit();
    const ro = new ResizeObserver(fit);
    ro.observe(box.current!);
    window.visualViewport?.addEventListener("resize", fit);
    return () => { ro.disconnect(); window.visualViewport?.removeEventListener("resize", fit); document.removeEventListener("gesturestart", noZoom as EventListener); document.removeEventListener("gesturechange", noZoom as EventListener); };
  }, []);

  // ---------------------------------------------------------------- helpers
  const s = S();
  /** A chest's armor piece goes through the existing forge (armor only helps PLAY, never learning). */
  const giveGear = () => {
    const s = S(), can = PIECES.filter((p) => tierOf(p.id) < MAX_TIER);
    s.chests = (s.chests ?? 0) + 1;
    if (s.stage >= 1 && can.length) { const p = can[Math.floor(Math.random() * can.length)], tier = gift(p.id); setForge({ piece: p.id, tier, chest: true }); say(chestLine(p.es, MATERIALS[tier - 1].es)); }
    else { s.coins += 15; say(T.chestCoins); }
    commit();
  };
  /** A visitor's button: themed visitors start a gentle game with their word set; the others open their screen. */
  const visitorGo = (id: VisitorId) => {
    setVisitorOpen(false);
    if (id === "mercader") { setVisitor(null); goHub(); window.setTimeout(() => setAlbum(true), 300); return; }
    if (id === "mensajero") { setVisitor(null); setLetter(true); return; }
    if (id === "dorada") { setVisitor(null); setPicker(true); return; }
    const ids = themedWords(id, ALL_WORDS);
    const ws = ALL_WORDS.filter((w) => ids.includes(w.id));
    engageState().flags[id === "tormenta" ? "storm" : "lost"] = 1; saveEngage();
    setVisitor(null);
    startGame(FRIENDLY[Math.floor(Math.random() * FRIENDLY.length)], ws.length >= 4 ? ws : undefined);
  };
  const suggestions = GAMES.filter((g) => g.id !== curGame)
    .sort((a, b) => (s.last[a.id] ?? 0) - (s.last[b.id] ?? 0))
    .slice(0, 4);
  const onPath = screen === "play" && pathRun;
  const exitGame = () => { stopSpeaking(); goHub(); };

  return (
    <div ref={box} onClick={(e) => { const t = sayTarget(e.target); if (t) say(t); }} className="fixed inset-0 flex items-center justify-center overflow-hidden bg-gradient-to-b from-sky-900 via-indigo-900 to-slate-900 select-none touch-none">
      <style>{GLASS_CSS}</style>
      {/* a path fills the whole screen; the board above it only carries messages meanwhile */}
      {/* AVENTURA, choose a level: real pixels, so every button is thumb-size upright and sideways. A world says its name when touched. */}
      {worldMap && (
        <div data-page className="absolute inset-0 z-40 overflow-y-auto bg-[radial-gradient(circle_at_50%_0%,#1d3f8f,#070d2b)] px-3 pb-6 pt-3">
          <div className="mx-auto max-w-[680px]">
            <div className="flex items-center gap-3">
              <button aria-label="Volver" className="h-[48px] w-[48px] shrink-0 rounded-2xl bg-white text-[22px] font-extrabold text-slate-800 shadow active:scale-95" onClick={() => { setWorldMap(false); hub.current?.setFrozen(false); if (screenRef.current === "result") goHub(); }}>✕</button>
              <button className="min-h-[48px] flex-1 text-left text-[22px] font-black leading-tight text-white" onClick={() => say("Aventura del Peregrino")}>🍄 Aventura del Peregrino</button>
            </div>
            <div className="mt-3 grid gap-3 landscape:grid-cols-2">
              {WORLDS.map((w, wi) => {
                const prevDone = (wi === 0) || (S().lv?.[levelKey(wi - 1, LEVELS_PER_WORLD - 1)] ?? 0) > 0;
                return (
                  <div key={w.id} className={`rounded-3xl border border-white/15 bg-white/10 p-3 ${prevDone ? "" : "opacity-55"}`}>
                    <button className="flex min-h-[44px] w-full items-center gap-2 text-left text-[19px] font-extrabold text-white" onClick={() => say(w.es)}><span className="text-[28px]">{w.icon}</span><span className="flex-1">{w.es}</span><span>{prevDone ? "🔊" : "🔒"}</span></button>
                    <div className="mt-1 grid grid-cols-4 gap-2">
                      {Array.from({ length: LEVELS_PER_WORLD }).map((_, ni) => {
                        const st = S().lv?.[levelKey(wi, ni)] ?? 0;
                        const open = prevDone && (ni === 0 || (S().lv?.[levelKey(wi, ni - 1)] ?? 0) > 0);
                        return (
                          <button key={ni} disabled={!open} className={`min-h-[60px] rounded-2xl text-center shadow ${open ? "bg-white active:scale-95" : "bg-slate-300/70"}`} onClick={() => { sel.world = wi; sel.level = ni; levelPicked.current = true; setWorldMap(false); setNoNew(false); say(levelName(wi, ni)); startGame("aventura"); }}>
                            <div className="text-[20px] font-extrabold leading-tight text-slate-800">{wi + 1}-{ni + 1}</div>
                            <div className="text-[13px] leading-tight text-amber-500">{open ? "★".repeat(st) + "☆".repeat(3 - st) : "🔒"}</div>
                          </button>
                        );
                      })}
                    </div>
                  </div>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* HOW TO PLAY, heard before the first plays: fills the whole phone, upright and sideways */}
      {intro && (
        <button aria-label="Jugar" className="absolute inset-0 z-50 flex flex-col items-center justify-center gap-[4vmin] bg-[radial-gradient(circle_at_50%_38%,#16307a,#070d2b)] px-[7vw] text-center landscape:flex-row landscape:text-left" onClick={intro.go}>
          <div className="text-[34vmin] leading-none drop-shadow-[0_0_36px_rgba(80,220,255,.65)]"><Art n={`icon-${intro.id}`} px="36vmin" e={GAME_BY_ID[intro.id].icon} /></div>
          <div className="max-w-[620px] text-[clamp(22px,6.6vmin,38px)] font-black leading-tight text-white">{GAME_BY_ID[intro.id].howto.es}</div>
          <div className="flex h-[clamp(84px,24vmin,130px)] w-[clamp(84px,24vmin,130px)] shrink-0 items-center justify-center rounded-[34%] border-4 border-emerald-100 bg-emerald-500 text-[clamp(38px,11vmin,60px)] text-white shadow-[0_0_44px_rgba(16,201,138,.7)]">▶</div>
        </button>
      )}
      {onPath && (
        <PathGame key={pathRun.n} k={pathRun.k} eng={eng} onExit={exitGame}
          onDone={(r) => { setPathRun(null); settle(pathId(pathRun.k), r); }}
          onFail={() => startRoad(pathRun.k, true)} />
      )}
      <div style={{ width: DW * scale, height: DH * scale }} className={`relative ${onPath ? "pointer-events-none" : ""}`}>
        <div style={{ width: DW, height: DH, transform: `scale(${scale})`, transformOrigin: "0 0" }} ref={shell} data-wide={wide || undefined} className={`pal-shell absolute left-0 top-0 overflow-hidden rounded-[28px] ${onPath ? "" : "bg-black shadow-2xl"}`}>
          <canvas ref={cv} style={{ width: DW, height: DH, display: "block", touchAction: "none", visibility: onPath ? "hidden" : undefined }} />
          <div className="pointer-events-none absolute inset-0 font-sans" style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
            {/* ------------------------------------------------ TITLE */}
            {screen === "title" && <Title onStart={() => { S().stage = 0; commit(); say(T.welcome); startRoad(0); }} re={re} />}

            {/* ------------------------------------------------ VILLAGE */}
            {screen === "village" && vill && (
              <>
                {S().pad !== "arrows" && <StickPad eng={eng} rep={false} />}
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                  <button aria-label="Salir de la aldea" className={`${BTN2} !px-4 !py-2 !text-[26px]`} onClick={() => { stopSpeaking(); say(T.villageLeave); goHub(vill.v.id); }}>🛤️ Salir</button>
                  <Pill>🔍 {vill.found}/{vill.total}</Pill>
                  <Fit text={vill.v.title.es} max={26} min={18} className="min-w-0 flex-1 text-right font-extrabold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.7)]" />
                </div>
                <div className="pointer-events-auto absolute inset-x-3 top-[112px] rounded-[26px] bg-white/95 p-3 shadow-xl [[data-wide]_&]:left-auto [[data-wide]_&]:w-[400px]">
                  {vill.last ? (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="text-[56px] leading-none">{pictureOf(vill.last.es, vill.last.emoji) ? <Pic e={pictureOf(vill.last.es, vill.last.emoji)} px={64} /> : "✨"}</div>
                        <div className="min-w-0 flex-1"><Fit text={vill.last.es} max={38} className="font-extrabold leading-tight text-slate-800" /><Gloss en={vill.last.en} /></div>
                        <button aria-label="Escuchar" className="pointer-events-auto h-[88px] w-[88px] shrink-0 rounded-full bg-teal-500 text-[38px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => say(touchLine(vill.last!.es, vill.last!.say))}>🔊</button>
                      </div>
                      <div className="mt-1 text-[24px] font-bold leading-snug text-teal-800">{vill.last.say}</div>
                      <Gloss en={vill.last.sayEn} />
                    </>
                  ) : (
                    <>
                      <div className="text-[26px] font-bold leading-snug text-slate-800">{vill.v.intro.es}</div>
                      <Gloss en={vill.v.intro.en} />
                    </>
                  )}
                  <div className="mt-2 flex justify-end">
                    <button className={`${BTN1} !px-4 !py-2 !text-[22px]`} onClick={() => { setNoNew(false); const g = FRIENDLY[Math.floor(Math.random() * FRIENDLY.length)]; startGame(g, wordsForVillage(vill.v.id)); }}>🎮 Jugar con estas palabras</button>
                  </div>
                </div>
              </>
            )}

            {/* ------------------------------------------------ HUB HUD */}
            {screen === "hub" && station == null && barrier == null && !shop && !path && !missionsOpen && !settings && !cross && !celeste && !teach && !daily && !world && (
              <Joystick size={132} className="bottom-[78px] left-3" onChange={(x, y) => hub.current?.setStick(wide ? -x : y)} />
            )}
            {screen === "hub" && (
              <>
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                  <Pill>🪙 {s.coins}</Pill>
                  <button aria-label="Mi camino" className="pointer-events-auto min-h-[88px] rounded-3xl bg-white/85 px-4 py-1 text-[26px] font-extrabold text-slate-700 shadow active:translate-y-[2px]" onClick={() => { setPath(true); hub.current?.setFrozen(true); say(T.path); }}>
                    🎓 {currentUnit().cefr} · 📚 {metCount()}
                  </button>
                  <div className="flex-1" />
                  {shows("missions") && <button aria-label="Misiones" className={`${BTN2} !px-4 !py-2 !text-[30px]`} onClick={() => { setMissionsOpen(true); hub.current?.setFrozen(true); say(T.missions); }}>🎯</button>}
                  <button aria-label="Armadura" className={`${BTN2} relative !rounded-full grid place-items-center !p-1 !text-[30px] ${upgradable().length ? "animate-pulse ring-4 ring-amber-300" : "ring-2 ring-amber-300"}`} onClick={() => { setShop(true); hub.current?.setFrozen(true); say(T.armor); }}><HeroPic face className="h-[72px] w-[72px] rounded-full" />{upgradable().length ? <span className="absolute -right-1 -top-2 rounded-full bg-amber-400 px-1.5 text-[16px] font-extrabold text-amber-950">⬆</span> : null}</button>
                  <button aria-label="Ajustes" className={`${BTN2} !px-4 !py-2 !text-[30px]`} onClick={() => { setSettings(true); hub.current?.setFrozen(true); }}>⚙️</button>
                </div>
                <div className="absolute right-3 top-[116px] flex flex-col gap-3 [[data-wide]_&]:right-[312px] [[data-wide]_&]:top-3 [[data-wide]_&]:flex-row-reverse [[data-wide]_&]:items-center">
                  {shows("map") && <button aria-label="El mapa" className={`${BTN2} !rounded-full !p-2 !text-[34px] ring-4 ring-amber-300`} onClick={() => { setWorld(true); hub.current?.setFrozen(true); }}>🗺️</button>}
                  {shows("album") && <button aria-label="Álbum" className={`${BTN2} !rounded-full !p-2 !text-[28px]`} onClick={() => { setAlbum(true); hub.current?.setFrozen(true); say(T.album); }}>📖</button>}
                  {shows("league") && engageState().parent.competition && <button aria-label="Liga" className={`${BTN2} !rounded-full !p-2 !text-[28px]`} onClick={() => { setLeague(true); hub.current?.setFrozen(true); say(T.league); }}>🏆</button>}
                  <div className="rounded-full bg-white/85 px-2 py-1 text-center text-[16px] font-extrabold text-amber-700 shadow" title="millas">🥾 {Math.round(engageState().miles)}</div>
                  {engageState().ws.n > 0 && <div className="rounded-full bg-white/85 px-2 py-1 text-center text-[16px] font-extrabold text-red-600 shadow" title="semanas">🔥 {engageState().ws.n}</div>}
                </div>
                {station == null && barrier == null && !shop && !path && !missionsOpen && !settings && !cross && !celeste && !world && (
                  <div className="absolute bottom-4 left-[170px] right-3 flex justify-end [[data-wide]_&]:justify-center"><NextButton go={doNext} /></div>
                )}
              </>
            )}

            {/* ------------------------------------------------ PLAY HUD */}
            {screen === "play" && !pathRun && (
              <>
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2 [[data-wide]_&]:gap-1.5">
                  {/* how far it is to the goal: a thin line on top, as on the roads */}
                  <div data-goal className="absolute -top-[10px] left-1 right-1 h-[9px] overflow-hidden rounded-full bg-white/60 shadow-inner">
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-400 transition-all duration-300" style={{ width: `${hud ? (hud.progress / hud.goal) * 100 : 0}%` }} />
                  </div>
                  <button aria-label="Salir" className={`${BTN2} !min-h-0 !min-w-[70px] shrink-0 !px-0 !py-1 !text-[28px]`} onClick={exitGame}>✕</button>
                  {hud && !curGame.startsWith("examen") && (
                    <div className="flex h-[52px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white/80 px-3 text-[26px] font-extrabold text-rose-600 [[data-wide]_&]:gap-0.5 [[data-wide]_&]:px-2 [[data-wide]_&]:text-[23px]">
                      {hud.maxLives > 3 ? <span>❤️{hud.lives}</span> : Array.from({ length: hud.maxLives }).map((_, i) => <span key={i} className={i < hud.lives ? "" : "opacity-25 grayscale"}>❤️</span>)}
                      <Guards key={curGame} shield={hud.shield} revive={hud.revive} className="text-sky-800" />
                    </div>
                  )}
                  <div className={`ml-auto flex h-[52px] shrink-0 items-center whitespace-nowrap rounded-full px-3 text-[24px] font-extrabold [[data-wide]_&]:px-2 [[data-wide]_&]:text-[21px] ${featuredNow ? "bg-fuchsia-500 text-white" : "bg-white/80 text-amber-700"} ${goldenActive() ? "ring-4 ring-amber-300 shadow-[0_0_18px_#fcd34d]" : ""}`}>{goldenActive() ? "🌟" : "⭐"}{hud?.score ?? 0}{featuredNow && <span className="text-[18px]"> ×2</span>}</div>
                </div>
                {prompt && (
                  <div className="pointer-events-auto absolute left-3 right-3 top-[76px] flex items-center gap-3 rounded-3xl bg-white/92 px-4 py-2 shadow-lg">
                    <button aria-label="Escuchar" className="h-[60px] w-[60px] shrink-0 rounded-full bg-teal-500 text-[30px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => { const scene = eng.current?.scene; if (scene?.replay) scene.replay(); else say(prompt.say); }}>🔊</button>
                    {prompt.emoji && <div className="text-[54px] leading-none"><Pic e={prompt.emoji} px={54} /></div>}
                    <div className="min-w-0 flex-1 leading-tight">
                      {prompt.es && <Fit text={prompt.es} max={38} className="font-extrabold text-slate-800" />}
                      {prompt.sub && <Fit text={prompt.sub} max={34} className="font-extrabold text-orange-700" />}
                      {!prompt.es && !prompt.sub && !prompt.emoji && <div role="img" aria-label={SHOOTERS.has((eng.current?.session as Session | null)?.def.id ?? "") ? T.shootWord : T.tapWord} className="text-[40px] leading-none">👂&nbsp;<span className="text-slate-400">▸</span>&nbsp;{SHOOTERS.has((eng.current?.session as Session | null)?.def.id ?? "") ? "🎯" : "👆"}</div>}
                      <Gloss en={prompt.en} />
                    </div>
                    <button aria-label="Pista" disabled={!hud || hud.hints <= 0} className="h-[60px] shrink-0 rounded-2xl bg-amber-300 px-3 text-[26px] font-extrabold text-amber-900 shadow-[0_4px_0_#b7791f] active:translate-y-[2px] disabled:opacity-35" onClick={() => (eng.current?.session as Session | null)?.useHint()}>💡{hud ? hud.hints : 0}</button>
                  </div>
                )}
                {dpadOn && (S().pad === "arrows" ? (curGame === "aventura" ? <PlatformPad eng={eng} /> : <DPad eng={eng} rep={!!GAME_BY_ID[curGame]?.repeat} />) : curGame === "aventura" ? <PlatformStick eng={eng} /> : <StickPad eng={eng} rep={!!GAME_BY_ID[curGame]?.repeat} />)}
              </>
            )}

            {/* ------------------------------------------------ RESULT */}
            {screen === "play" && !onPath && <Toasts items={toasts} />}
            {screen === "play" && <GoldenRibbon />}
            {album && <AlbumPanel route={route()} say={say} onClose={() => { setAlbum(false); hub.current?.setFrozen(false); }} />}
            {league && <LeaguePanel say={say} onClose={() => { setLeague(false); hub.current?.setFrozen(false); }} />}
            {parent && <ParentPanel onClose={() => { setParent(false); hub.current?.setFrozen(false); }} />}
            {rest && <RestPanel onParent={() => { setRest(false); setParent(true); }} onClose={() => setRest(false)} />}
            {screen === "result" && chestQ.length > 0 && (
              <ChestReveal key={chestQ.length} grant={chestQ[0]} onOpen={() => { const c = openGrantedChest(chestQ[0]); say(T.chestOpen); return c; }}
                onClose={(contents) => { if (contents.some((g) => g.type === "gear")) giveGear(); setChestQ((q) => q.slice(1)); }} />
            )}
            {screen === "result" && chestQ.length === 0 && visitorOpen && visitor && (
              <VisitorPanel id={visitor} say={say} onClose={() => setVisitorOpen(false)} onGo={() => visitorGo(visitor)} />
            )}
            {letter && <Letter onClose={() => setLetter(false)} />}
            {screen === "result" && result && (
              <Card>
                <div className="text-center">
                  <div className="text-[64px]">{result.win ? "🎉" : "💪"}</div>
                  <div className="text-[44px] font-extrabold text-slate-800">{result.win ? "¡Misión cumplida!" : "¡Casi lo logras!"}</div>
                  <div className="my-2 text-[54px] tracking-widest text-amber-400 drop-shadow">{"★".repeat(result.stars)}<span className="text-slate-300">{"★".repeat(3 - result.stars)}</span></div>
                  <div className="mx-auto w-fit rounded-2xl bg-amber-100 px-6 py-2 text-[30px] font-extrabold text-amber-700">+{result.coins} 🪙 {result.coins === 1 ? "moneda" : "monedas"}</div>
                  {result.chest && <div className="mx-auto mt-2 w-fit rounded-2xl bg-fuchsia-100 px-4 py-2 text-[24px] font-extrabold text-fuchsia-700">🎁 {result.chest.es}</div>}
                  {!result.chest && upgradable().length > 0 && <div className="mx-auto mt-2 w-fit rounded-2xl bg-amber-100 px-4 py-1 text-[20px] font-extrabold text-amber-800">⬆ ¡Puedes mejorar tu {PIECE_BY_ID[upgradable()[0]].es}! 🛡️</div>}
                  <div className="mt-2 text-[22px] font-semibold text-slate-600">
                    {s.stage < 1 ? "Con las monedas comprarás armadura. Primero llega a la Cruz." : "Con las monedas compras armadura en 🛡️."}
                  </div>
                  {summary && <ExitHook summary={summary} />}
                  {visitor && !visitorOpen && chestQ.length === 0 && <button className={`${btn} mt-2 animate-bounce bg-indigo-500 text-white`} onClick={() => setVisitorOpen(true)}><span className="inline-flex items-center gap-2"><Visitor id={visitor} px={54} /> {VIS[visitor].es}</span></button>}
                </div>
                {result.practiced.length > 0 && <div className="mt-3 text-[22px] font-bold text-slate-500">Palabras que practicaste:</div>}
                <div className="mt-1 flex max-h-[290px] flex-wrap justify-center gap-2 overflow-y-auto pb-1">
                  {result.practiced.map((w) => (
                    <button key={w.id} onClick={() => say(w.es)} className={`pointer-events-auto min-h-[88px] rounded-2xl px-4 py-1 text-[26px] font-bold shadow ${w.wrong ? "bg-orange-100 text-orange-800" : "bg-emerald-100 text-emerald-800"}`}>
                      <Pic e={w.emoji} px={22} /> {w.es}{S().immersion < 2 ? <span data-en className="ml-1 text-[16px] font-medium opacity-70">{w.en}</span> : null}
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  {result.win && roadRef.current == null && !missionRef.current && !returnVillage.current && <div className="flex w-full justify-center"><NextButton go={doNext} /></div>}
                  {result.gameId === "aventura" && roadRef.current == null && result.win && sel.level + 1 < LEVELS_PER_WORLD && <button className={`${btn} bg-amber-400 text-amber-950`} onClick={() => { sel.level++; startGame("aventura"); }}>⏭ Siguiente nivel</button>}
                  {result.gameId === "aventura" && roadRef.current == null && result.win && sel.level + 1 >= LEVELS_PER_WORLD && sel.world + 1 < WORLDS.length && <button className={`${btn} bg-amber-400 text-amber-950`} onClick={() => { sel.world++; sel.level = 0; startGame("aventura"); }}>🌍 Mundo siguiente</button>}
                  {result.gameId === "aventura" && roadRef.current == null && <button className={BTN2} onClick={() => { levelPicked.current = false; setWorldMap(true); setResult(null); }}>🗺️ Niveles</button>}
                  <button className={result.win ? BTN2 : BTN1} onClick={() => { const k = pathOf(result.gameId); if (k != null) startPath(k); else startGame(result.gameId, undefined, undefined, eng.current?.session?.level ?? 1); }}>▶ Otra vez</button>
                  {roadRef.current == null && <button className={BTN2} onClick={() => setPicker(true)}>🎮 Otro juego</button>}
                  <button className={roadRef.current != null && result.win ? BTN1 : BTN2} onClick={() => (returnVillage.current ? enterVillage(returnVillage.current) : goHub())}>{returnVillage.current ? "🏘️ A la aldea" : roadRef.current != null && result.win ? "🛤️ ¡Seguir el camino!" : "🛤️ Al camino"}</button>
                </div>
              </Card>
            )}
            {picker && (
              <Card dark>
                <div className="text-center text-[34px] font-extrabold text-white">¿Otro juego?</div>
                <Gloss en="Another game?" className="!text-center !text-slate-300" />
                <div className="mt-3 grid grid-cols-2 gap-3 [[data-wide]_&]:grid-cols-4">
                  {suggestions.map((g) => (
                    <button key={g.id} className="pointer-events-auto rounded-3xl bg-white p-4 text-center shadow-lg active:scale-95" onClick={() => { setNoNew(false); say(g.name.es); playWithLesson(g.id); }}>
                      <div className="flex justify-center text-[56px]"><Art n={`icon-${g.id}`} px={96} e={g.icon} /></div>
                      <div className="text-[24px] font-extrabold leading-tight text-slate-800">{g.name.es}</div>
                      <Gloss en={g.name.en} />
                      <div className="text-[22px] text-amber-400">{"★".repeat(S().stars[g.id] ?? 0) || "·"}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-4 text-center"><button className={BTN2} onClick={() => setPicker(false)}>Volver</button></div>
              </Card>
            )}

            {daily && (
              <Card>
                <div className="text-center">
                  <div className="text-[76px]">🎁</div>
                  <div className="text-[40px] font-extrabold text-slate-800">¡Regalo del día!</div>
                  <Gloss en="Daily gift!" />
                  <div className="mt-2 text-[34px] font-extrabold text-orange-600">📅 Día <span className="tabular-nums">{daily.days}</span></div>
                  <div className="text-[30px] font-extrabold text-red-600">🔥 <span className="tabular-nums">{daily.weeks}</span> {daily.weeks === 1 ? "semana seguida" : "semanas seguidas"}<Gloss en={daily.weeks === 1 ? "week in a row" : "weeks in a row"} /></div>
                  {daily.weekReset && <div className="text-[20px] font-semibold text-slate-500">Empezamos una racha nueva. ¡Tus cartas y millas siguen contigo!<Gloss en="A new streak starts. Your cards and miles stay with you!" /></div>}
                  {daily.rested && <div className="text-[24px] font-bold text-indigo-700">🏕️ Descansaste bien. ¡Bienvenido de vuelta!<Gloss en="You rested well. Welcome back!" /></div>}
                  <div className="mx-auto mt-2 w-fit rounded-2xl bg-amber-100 px-6 py-2 text-[32px] font-extrabold text-amber-700">+{daily.coins} 🪙</div>
                  {daily.chest && <div className="mx-auto mt-2 w-fit rounded-2xl bg-fuchsia-100 px-4 py-2 text-[24px] font-extrabold text-fuchsia-700">🎁 ¡Una carta nueva en tu álbum!<Gloss en="A new card in your album!" /></div>}
                  <div className="mt-2 text-[20px] font-semibold text-slate-500">Cada día que vienes suma. Nunca se pierde nada.<Gloss en="Every day you come adds up. Nothing is ever lost." /></div>
                  <div className="mt-4"><button className={BTN1} onClick={() => { setDaily(null); re(); }}>¡Gracias! ▶</button></div>
                </div>
              </Card>
            )}

            {/* ------------------------------------------------ NEW WORDS LESSON */}
            {teach && (
              <Card>
                <div className="text-center">
                  <div className="text-[40px] font-extrabold text-indigo-700">🌟 Palabras nuevas</div>
                  <Gloss en="New words" />
                  <div className="mt-3 grid grid-cols-2 gap-3 [[data-wide]_&]:grid-cols-4">
                    {teach.words.map((w, i) => {
                      const shown = i <= taught;
                      return (
                        <button key={w.id} className={`pointer-events-auto rounded-3xl p-3 shadow-lg transition active:scale-95 ${i === taught ? "bg-amber-100 ring-4 ring-amber-300" : "bg-white"}`} onClick={() => { setTaught((t) => Math.max(t, i)); say(w.es); }}>
                          <div className="flex h-[112px] items-center justify-center text-[88px] leading-none">{w.emoji ? <Pic e={w.emoji} px={104} /> : "🔤"}</div>
                          <div className={`mt-1 min-h-[64px] transition-opacity ${shown ? "opacity-100" : "opacity-0"}`}>
                            <Fit text={w.es} max={34} className="font-extrabold text-slate-800" />
                            {S().immersion < 2 && <div data-en className="text-[19px] font-semibold text-slate-500">{w.en}</div>}
                          </div>
                        </button>
                      );
                    })}
                  </div>
                  {(() => { const cw = teach.words[Math.min(taught, teach.words.length - 1)]; const sx = cw && sentenceOf(cw.id); return sx ? (
                    <button className="pointer-events-auto mt-3 w-full rounded-2xl bg-sky-50 px-4 py-2 text-left shadow active:scale-[0.98]" onClick={() => say(sx.es)}>
                      <div className="text-[26px] font-bold text-slate-800">🔊 {sx.es}</div>
                      {S().immersion < 2 && <div data-en className="text-[17px] font-semibold text-slate-500">{sx.en}</div>}
                    </button>) : null; })()}
                  <div className="mt-3 text-[20px] font-semibold text-slate-500">Toca cada dibujo para oír la palabra.</div>
                  <div className="mt-3 flex justify-center gap-3">
                    <button className={BTN1} onClick={() => { stopSpeaking(); teach.words.forEach((w) => markSeen(w.id)); const g = teach.game; setTeach(null); startGame(g, undefined, undefined, teach.level ?? 1); }}>¡A jugar! ▶</button>
                    <button className={BTN2} onClick={() => { stopSpeaking(); goHub(); }}>Después</button>
                  </div>
                </div>
              </Card>
            )}

            {/* ------------------------------------------------ THE ROAD ONWARD (a stretch between two stations) */}
            {barrier != null && screen === "hub" && (() => {
              const k = barrier, from = STATIONS[k], to = STATIONS[Math.min(k + 1, STATION_COUNT - 1)];
              const ready = canTravelOn(k), again = k < route();
              const close = () => { setBarrier(null); hub.current?.setFrozen(false); };
              return (
                <div className="absolute inset-x-3 bottom-3 z-20 rounded-[28px] bg-white/97 p-5 shadow-2xl [[data-wide]_&]:inset-x-[18%]">
                  <div className="flex items-center gap-3">
                    <div className="text-[52px]">🏃</div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[28px] font-extrabold leading-tight text-indigo-700">El camino sigue</div>
                      <Gloss en="The road goes on" />
                    </div>
                    <button aria-label="Escuchar" className="pointer-events-auto h-[88px] w-[88px] shrink-0 rounded-full bg-teal-500 text-[38px] text-white shadow-[0_4px_0_#0f766e]" onClick={() => say(ready ? T.roadReady : T.roadClosed)}>🔊</button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 text-[24px] font-bold text-slate-700"><span className="flex items-center gap-1"><Art n={`st${k + 1}`} px={56} e={from.icon} /> {from.es}</span><span>→</span><span className="flex items-center gap-1 text-indigo-700"><Art n={`st${k + 2}`} px={56} e={to.icon} /> {to.es}</span></div>
                  {!again && k > 0 && <div className="mt-3 flex items-center gap-4 text-[44px]">🎮 <Wins n={winsAt(k)} size={44} /></div>}
                  <div className="mt-3 flex flex-wrap gap-3">
                    {ready ? <button className={`${btn} bg-emerald-500 text-white`} onClick={() => startRoad(k)}>🏃 ¡Correr!</button> : k === route() && <NextButton go={doNext} />}
                    <button className={BTN2} onClick={close}>Volver</button>
                  </div>
                </div>
              );
            })()}

            {/* ------------------------------------------------ STATION CARD: games with levels */}
            {station != null && screen === "hub" && (() => {
              const i = station, st = STATIONS[i], pr = stationProgress(i), games = stationGames(st), vil = STATION_VILLAGE[st.id];
              const close = () => { setStation(null); hub.current?.setFrozen(false); stopSpeaking(); };
              const go = (game: string, level: number) => playAt(i, game, level);
              return (
                <div className="absolute inset-x-3 bottom-3 z-20 max-h-[96%] overflow-y-auto rounded-[28px] bg-white/97 p-4 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <Art n={`st${i + 1}`} px={92} e={st.icon} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[17px] font-bold uppercase tracking-wide text-slate-400">Parada {i + 1} de {STATION_COUNT} · {st.band}</div>
                      <div className="text-[28px] font-extrabold leading-tight text-indigo-700">{st.es}</div>
                      <Gloss en={st.en} />
                    </div>
                    <button aria-label="Escuchar" className="pointer-events-auto h-[88px] w-[88px] shrink-0 rounded-full bg-teal-500 text-[38px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => say(st.es)}>🔊</button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    {i > 0 && i < STATION_COUNT - 1 && <Wins n={winsAt(i)} size={34} />}
                    <span className="text-[20px] font-bold text-slate-600">📚</span>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${(pr.learned / Math.max(1, pr.total)) * 100}%` }} /></div>
                    <span className="text-[18px] font-bold text-slate-500">{pr.learned}/{pr.total}</span>
                  </div>
                  <div className="mt-2 grid gap-2 [[data-wide]_&]:grid-flow-col [[data-wide]_&]:auto-cols-fr">
                    {games.map((gid) => {
                      const gd = GAME_BY_ID[gid]; if (!gd) return null;
                      return (
                        <div key={gid} className="rounded-2xl bg-slate-50 p-2">
                          <div className="flex items-center gap-2 text-[22px] font-extrabold text-slate-800"><Art n={`icon-${gid}`} px={48} e={gd.icon} /><span className="truncate">{gd.name.es}</span></div>
                          <div className="mt-1 grid grid-cols-5 gap-1.5">
                            {Array.from({ length: LEVELS }).map((_, n) => {
                              const lv = n + 1, stars = S().cleared?.[stationLevelKey(st.id, gid, lv)] ?? 0, open = lv === 1 || (S().cleared?.[stationLevelKey(st.id, gid, lv - 1)] ?? 0) > 0;
                              return (
                                <button key={lv} disabled={!open} aria-label={`Nivel ${lv}`} className={`pointer-events-auto h-[88px] rounded-xl text-[30px] font-extrabold shadow ${open ? "bg-white text-slate-800 active:scale-95" : "bg-slate-200 text-slate-400"}`} onClick={() => go(gid, lv)}>
                                  {open ? lv : "🔒"}<div className="-mt-1 text-[18px] leading-none text-amber-400">{stars ? "★".repeat(stars) : ""}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {vil && <button className={BTN2} onClick={() => { close(); enterVillage(vil); }}>🏘️ Explorar</button>}
                    {i < STATION_COUNT - 1 && <button className={`${btn} bg-emerald-500 text-white`} onClick={() => { setStation(null); setBarrier(i); say(canTravelOn(i) ? T.roadReady : T.roadClosed); }}>🏃 Camino</button>}
                    <button className={BTN2} onClick={close}>Volver</button>
                  </div>
                </div>
              );
            })()}

            {/* ------------------------------------------------ CROSS */}
            {cross === "story" && (
              <Card>
                <div className="text-center">
                  <HeroPic scene="cross" className="[[data-wide]_&]:w-[170px] mx-auto mb-2 block w-[250px] rounded-2xl shadow-xl ring-4 ring-amber-300" />
                  <div className="text-[36px] font-extrabold leading-tight text-slate-800">Al pie de la Cruz, tu carga cayó.</div>
                  <Gloss en="At the foot of the Cross, your burden fell away." />
                  <div className="mt-2 text-[28px] font-bold leading-tight text-slate-700">Ahora llevas un manto blanco. 🤍</div>
                  <Gloss en="Now you wear a white robe." />
                  <div className="mt-2 text-[22px] font-semibold leading-tight text-slate-600">Ahora puedes comprar armadura con tus monedas.</div>
                  <Gloss en="Now you can buy armor with your coins." />
                  <div className="mt-5 flex justify-center gap-3">
                    <button className={BTN1} onClick={() => { setCross(null); hub.current?.setFrozen(false); re(); }}>Seguir el camino ▶</button>
                    <button className={BTN2} onClick={() => { setCross(null); setShop(true); say(T.armor); }}>🛡️ Armadura</button>
                  </div>
                </div>
              </Card>
            )}
            {celeste && (
              <Card>
                <div className="text-center">
                  <HeroPic scene="city" className="[[data-wide]_&]:w-[170px] mx-auto mb-2 block w-[250px] rounded-2xl shadow-xl ring-4 ring-amber-300" />
                  <div className="text-[38px] font-extrabold text-slate-800">¡Llegaste a la Ciudad Celestial!</div>
                  <Gloss en="You reached the Celestial City!" />
                  <div className="mt-3 text-[28px] font-bold text-slate-700">Muy bien, peregrino. 👑</div>
                  <Gloss en="Well done, pilgrim." />
                  <div className="mt-5"><button className={BTN1} onClick={() => setCeleste(false)}>Seguir ▶</button></div>
                </div>
              </Card>
            )}

            {/* ------------------------------------------------ SHOP */}
            {missionsOpen && (
              <Card list onClose={() => { setMissionsOpen(false); hub.current?.setFrozen(false); }}>
                <div>
                  <div className="text-[36px] font-extrabold text-slate-800">🎯 Misiones</div>
                  <Gloss en="Missions — the same games, different words" />
                  <div className="mt-3 text-[24px] font-extrabold text-slate-700">🎓 Exámenes oficiales</div>
                  <div className="mt-1 grid grid-cols-1 gap-2 [[data-wide]_&]:grid-cols-3">
                    {OFFICIAL.map((m) => (
                      <button key={m.id} className={`rounded-2xl p-3 text-left shadow ${(S().exams ?? []).includes(m.exam!) ? "bg-emerald-100" : "bg-amber-100"}`} onClick={() => { setMissionsOpen(false); setNoNew(false); say(m.es); startGame(m.game, [], m); focusRef.current = null; missionRef.current = m; }}>
                        <div className="text-[28px] font-extrabold text-slate-800">{(S().exams ?? []).includes(m.exam!) ? "✅" : "🎓"} {m.es}</div>
                        <div className="text-[16px] font-semibold text-slate-600">{`${examInfo(m.exam!).n} preguntas · ${examInfo(m.exam!).pass} para aprobar`} · sin ayudas ni armadura</div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 text-[22px] font-extrabold text-slate-700">📝 Repasos <span className="text-[15px] font-bold text-slate-500">(práctica, no dan insignia)</span></div>
                  <div className="mt-1 grid grid-cols-2 gap-2 [[data-wide]_&]:grid-cols-4">
                    {EXAMS.map((m) => (
                      <button key={m.id} className="rounded-2xl bg-amber-50 p-3 text-left shadow" onClick={() => { setMissionsOpen(false); setNoNew(false); say(m.es); startGame(m.game, m.pack!.words, m); }}>
                        <div className="text-[26px] font-extrabold text-slate-800">📝 {m.es}</div>
                        <div className="text-[16px] font-semibold text-slate-500">{m.pack!.words.length} palabras · {S().mstars?.[m.id] ? "★".repeat(S().mstars![m.id]) : "sin jugar"}</div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 text-[24px] font-extrabold text-slate-700">🎮 {MISSIONS.length} misiones <span className="text-[16px] font-bold text-slate-500">(un juego + un tema)</span></div>
                  <div className="mt-1 grid grid-cols-2 gap-2 [[data-wide]_&]:grid-cols-4">
                    {MISSIONS.map((m) => {
                      const g = GAME_BY_ID[m.game];
                      const st = S().mstars?.[m.id] ?? 0;
                      return (
                        <button key={m.id} className="rounded-2xl bg-slate-50 p-2 text-left shadow active:scale-95" onClick={() => { setMissionsOpen(false); setNoNew(false); sayAll(missionLines(m)); startGame(m.game, m.pack?.words ?? [], m); if (!m.pack) focusRef.current = null; missionRef.current = m; }}>
                          <div className="flex items-center gap-2"><Art n={`icon-${g.id}`} px={52} e={g.icon} /><span className="min-w-0 flex-1 text-[19px] font-extrabold leading-tight text-slate-800">{m.es}</span></div>
                          <div className="text-[18px] text-amber-400">{"★".repeat(st)}<span className="text-slate-300">{"★".repeat(3 - st)}</span></div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex justify-center"><button className={BTN1} onClick={() => { setMissionsOpen(false); hub.current?.setFrozen(false); }}>Listo</button></div>
                </div>
              </Card>
            )}
            {world && screen === "hub" && <WorldMap at={hub.current?.at ?? route()} wide={wide} say={say} onGo={travel} onClose={() => { setWorld(false); hub.current?.setFrozen(false); }} hero={<HeroPic face className="h-full w-full rounded-full ring-4 ring-amber-300" />} />}
            {path && <Camino onClose={() => { setPath(false); hub.current?.setFrozen(false); }} say={say} />}
            {shop && <Armory onClose={() => { setShop(false); hub.current?.setFrozen(false); re(); }} re={re} onForge={(piece, tier) => setForge({ piece, tier })} />}
            {forge && (
              <Card dark>
                <div className="text-center">
                  <div className="text-[34px] font-extrabold text-amber-300">{forge.chest ? "🎁 ¡Cofre del tesoro!" : "⚒️ ¡Mejora!"}</div>
                  <Gloss en={forge.chest ? "Treasure chest! A free upgrade!" : "Upgrade!"} className="!text-center !text-slate-300" />
                  <div className="relative my-2 flex justify-center pb-5"><HeroPic className="[[data-wide]_&]:w-[190px] w-[230px] rounded-2xl shadow-xl ring-4 ring-amber-300" /><div className="absolute bottom-2 right-6 rounded-3xl bg-slate-900/80 p-2 ring-4 ring-amber-300"><PieceIcon piece={forge.piece} tier={forge.tier} size={96} /></div></div>
                  <div className="text-[20px] font-extrabold text-amber-200">Etapa {heroNow().n}/10 · {HERO_STAGES[heroNow().n - 1].es}</div>
                  <div className="text-[30px] font-extrabold text-white">{PIECE_BY_ID[forge.piece].emoji} {PIECE_BY_ID[forge.piece].es}</div>
                  <div className="text-[26px] font-extrabold text-amber-300">{MATERIALS[forge.tier - 1].emoji} {MATERIALS[forge.tier - 1].name} <span className="text-[18px] text-slate-300">({forge.tier}/{MAX_TIER})</span></div>
                  <div className="mt-1 text-[22px] font-bold text-emerald-300">{PIECE_BY_ID[forge.piece].perk(forge.tier).es}</div>
                  <Gloss en={PIECE_BY_ID[forge.piece].perk(forge.tier).en} className="!text-center !text-slate-300" />
                  <div className="mt-4"><button className={BTN1} onClick={() => setForge(null)}>¡Genial! ▶</button></div>
                </div>
              </Card>
            )}
            {settings && (
              <Card>
                <div className="text-center text-[38px] font-extrabold text-slate-800">Ajustes ⚙️</div>
                <div className="mt-3 text-[24px] font-bold text-slate-600">Ayuda en inglés</div><Gloss en="English help" />
                <div className="mt-1 flex flex-wrap justify-center gap-2">
                  {["Mucho", "Algo", "Poco", "Nada"].map((l, i) => (
                    <button key={l} className={`${btn} ${S().immersion === i ? "bg-emerald-500 text-white" : "bg-white text-slate-700"} !text-[22px]`} onClick={() => { S().immersion = i as 0 | 1 | 2 | 3; commit(); re(); }}>{l}</button>
                  ))}
                </div>
                <div className="mt-4 flex justify-center gap-3">
                  <button className={BTN2} onClick={() => { S().muted = !S().muted; commit(); re(); say(sayAs(S().muted ? "Sonidos: no" : "Sonidos: sí")); }}>{S().muted ? "🔇 Sonidos: no" : "🔊 Sonidos: sí"}</button>
                  <button className={BTN2} onClick={() => { S().pad = S().pad === "arrows" ? "stick" : "arrows"; commit(); re(); say(sayAs(S().pad === "arrows" ? "Mando: flechas" : "Mando: palanca")); }}>{S().pad === "arrows" ? "⬆️ Mando: flechas" : "🕹️ Mando: palanca"}</button>
                  <button className={BTN2} onClick={() => { S().slow = !S().slow; setClipRate(S().slow ? 0.8 : 1); commit(); re(); say("Hola"); }}>{S().slow ? "🐢 Voz lenta: sí" : "🐇 Voz lenta: no"}</button>
                </div>
                <div className="mt-4 text-center text-[14px] leading-tight text-slate-500">Pictogramas: ARASAAC (arasaac.org), autor Sergio Palao, propiedad del Gobierno de Aragón — licencia CC BY-NC-SA 4.0. Uso no comercial.</div>
                <div className="mt-4 flex justify-center gap-3">
                  <EraseButton />
                  <button className={`${BTN2} !text-[22px]`} onClick={() => { setSettings(false); setParent(true); }}>👪 Padres</button>
                  <button className={BTN1} onClick={() => { setSettings(false); hub.current?.setFrozen(false); }}>Listo</button>
                </div>
              </Card>
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

/** "Erase everything": the first tap asks (written and spoken), the second one within six seconds does it. The browser's own question box is blocked inside some viewers. */
function EraseButton() {
  const [sure, setSure] = useState(false);
  useEffect(() => { if (!sure) return; const h = window.setTimeout(() => setSure(false), 6000); return () => window.clearTimeout(h); }, [sure]);
  return <button className={`${btn} !text-[20px] ${sure ? "bg-rose-600 text-white" : "bg-rose-100 text-rose-700"}`} onClick={() => { if (!sure) { setSure(true); say("¿Borrar todo el progreso?"); return; } resetAll(); resetEngage(); window.location.reload(); }}>{sure ? "¿Borrar todo el progreso?" : "Borrar progreso"}</button>;
}
const heroBase = (): string => (typeof window !== "undefined" && (window as unknown as { __HERO_BASE?: string }).__HERO_BASE) || "/hero/";
const heroNow = () => ({ n: heroStageOf(S().stage, (S().gear ?? {}) as Record<string, number>), who: S().gender === "girl" ? "girl" : "boy" });
/** The painted icon of one armor piece at a tier (falls back to the piece\'s emoji). */
function PieceIcon({ piece, tier, size = 64, dim = false }: { piece: Gear; tier: number; size?: number; dim?: boolean }) {
  const [bad, setBad] = useState(false);
  if (bad) return <span style={{ fontSize: size * 0.7, lineHeight: 1 }}>{PIECE_BY_ID[piece].emoji}</span>;
  const glow = tier >= 8 ? "drop-shadow(0 0 9px rgba(255,214,90,.95))" : tier >= 7 ? "drop-shadow(0 0 4px rgba(255,214,90,.6))" : "none";
  return <img alt="" width={size} height={size} src={`${heroBase()}items/${piece}-${Math.max(1, tier)}.webp`} style={{ width: size, height: size, objectFit: "contain", filter: dim ? "grayscale(1) brightness(.55) opacity(.7)" : glow }} onError={() => setBad(true)} />;
}
/** The painted portrait of the hero at his current stage (falls back to the drawn hero while art is missing). */
/** The one big button that always knows what comes next: a game of this stop (with its three lamps) or the road onward. */
function NextButton({ go }: { go: (n: Next) => void }) {
  const n = nextStep();
  if (n.kind === "end") return null;
  const g = n.kind === "game" ? GAME_BY_ID[n.game] : null;
  return (
    <button data-next={n.kind} className={`${btn} flex items-center gap-3 !rounded-[30px] !px-6 !py-3 ring-4 ring-white pal-next ${g ? "bg-amber-400 text-amber-950" : "bg-emerald-500 text-white"}`} onClick={() => go(n)}>
      {g ? <Art n={`icon-${g.id}`} px={76} e={g.icon} /> : <Art n="gateopen" px={72} e="🏃" />}
      <span className="flex flex-col items-start gap-1 text-left text-[28px] leading-tight"><span>{g ? g.name.es : "¡Correr!"}</span>{n.kind === "game" && <Wins n={winsAt(n.i)} size={26} />}</span>
      <span className="text-[34px]">▶</span>
    </button>
  );
}
/** The stop where the burden falls and the armor begins. */
const CROSS = STATIONS.findIndex((x) => x.id === "cruz");
/** The player's own hero, dressed exactly as on the road (hero.ts). `face` = the round portrait. */
/** The two great moments of the story are a picture first: the pilgrim as he is now, before the Cross (his burden falls and rolls down the hill) or before the City. */
function moment(g: CanvasRenderingContext2D, W: number, H: number, scene: "cross" | "city", t: number, hero: () => void): void {
  const box = (x: number, y: number, w: number, h: number, f: string, r = 6) => { g.fillStyle = f; g.beginPath(); g.roundRect(x, y, w, h, r); g.fill(); };
  const cx = scene === "cross" ? W * 0.3 : W * 0.34, cy = H * 0.34, glow = g.createRadialGradient(cx, cy, 10, cx, cy, H * 0.55);
  glow.addColorStop(0, "#fffbe6"); glow.addColorStop(0.5, "#ffe9a688"); glow.addColorStop(1, "#ffe9a600"); g.fillStyle = glow; g.fillRect(0, 0, W, H);
  if (scene === "city") for (const [x, w, h, f] of [[0.04, 0.15, 0.4, "#e9b949"], [0.5, 0.15, 0.42, "#e9b949"], [0.17, 0.13, 0.55, "#f5cd62"], [0.4, 0.13, 0.52, "#f5cd62"], [0.27, 0.16, 0.68, "#ffe08a"]] as [number, number, number, string][]) {
    const X = x * W, Y = H * 0.86 - h * H, B = w * W; box(X, Y, B, H * 0.3 + h * H, f, 8);
    g.fillStyle = "#fff6cf"; g.beginPath(); g.moveTo(X - 6, Y + 4); g.quadraticCurveTo(X + B / 2, Y - 20, X + B / 2, Y - 62); g.quadraticCurveTo(X + B / 2, Y - 20, X + B + 6, Y + 4); g.fill();
    for (let i = 0; i < 3; i++) box(X + B / 2 - 7, Y + 28 + i * 52, 14, 26, "#a8701f", 7);
  }
  g.fillStyle = scene === "cross" ? "#5c9a55" : "#cfa74a"; g.beginPath(); g.ellipse(W * 0.36, H * 1.12, W * 0.95, H * 0.33, 0, 0, 7); g.fill();
  g.fillStyle = scene === "cross" ? "#78b868" : "#f0cf78"; g.beginPath(); g.ellipse(W * 0.36, H * 1.145, W * 0.92, H * 0.33, 0, 0, 7); g.fill();
  if (scene === "cross") {
    box(cx - 17, H * 0.13, 34, H * 0.7, "#6d4122"); box(cx - 17, H * 0.13, 12, H * 0.7, "#8d5a31"); box(cx - 104, H * 0.27, 208, 32, "#6d4122"); box(cx - 104, H * 0.27, 208, 12, "#8d5a31");
  } else { box(W * 0.29, H * 0.7, W * 0.12, H * 0.16, "#fffbe6", 30); }
  const k = H / 250; g.save(); g.translate(W * 0.68, H * 0.88); g.fillStyle = "rgba(20,30,20,.28)"; g.beginPath(); g.ellipse(0, 2, 58, 10, 0, 0, 7); g.fill();
  g.scale(scene === "cross" ? -k : k, k); hero(); g.restore();
  if (scene === "cross") { // it slips off his back, drops, and rolls away out of the picture
    const a = Math.max(0, t - 1.1), f = Math.min(1, a / 0.45), r = Math.max(0, a - 0.55);
    g.save(); g.translate(W * 0.79 + r * r * 90, H * (0.56 + 0.27 * f * f) + r * r * 26); g.scale(k * 0.95, k * 0.95); g.rotate(r * r * 3.2); burden(g, 0, 0, 0); g.restore();
  }
}
function HeroPic({ className, face, scene }: { className?: string; face?: boolean; scene?: "cross" | "city" }) {
  const ref = useRef<HTMLCanvasElement>(null), s = S(), look = JSON.stringify([s.gender, s.skin, s.stage, s.gear]);
  useEffect(() => {
    let raf = 0, last = 0, from = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      from ||= now;
      if (now - last < (scene ? 30 : 90)) return;
      last = now;
      const c = ref.current, g = c?.getContext("2d");
      if (!c || !g) return;
      const W = c.width, H = c.height, L = pilgrimLook(s.gender, s.skin, s.stage, (s.gear ?? {}) as Record<string, number>), hl = { who: L.art!.who, skin: L.skin, stage: s.stage, gear: L.tiers ?? {} };
      g.setTransform(1, 0, 0, 1, 0, 0);
      const f = g.createRadialGradient(W / 2, H * 0.45, 8, W / 2, H * 0.5, H * 0.75); f.addColorStop(0, s.stage < 1 ? "#c9d3b0" : "#fff2c4"); f.addColorStop(1, s.stage < 1 ? "#5d7a6a" : "#4a78b8");
      g.fillStyle = f; g.fillRect(0, 0, W, H);
      if (!face) { g.save(); g.translate(W / 2, H * 0.45); g.fillStyle = "rgba(255,255,255,.13)"; for (let i = 0; i < 12; i++) { g.rotate(0.5236); g.beginPath(); g.moveTo(0, 0); g.lineTo(H, -H * 0.12); g.lineTo(H, H * 0.12); g.fill(); } g.restore(); g.fillStyle = "rgba(20,40,30,.28)"; g.beginPath(); g.ellipse(W / 2, H * 0.93, W * 0.27, H * 0.03, 0, 0, 6.283); g.fill(); }
      if (scene) { moment(g, W, H, scene, (now - from) / 1000, () => { paintHero(g, POSES.idle, hl, now / 1000); }); return; }
      const k = face ? H / 62 : H / 178;
      g.translate(W / 2, face ? H * 0.5 + 126 * k : H * 0.93); g.scale(k, k);
      paintHero(g, POSES.idle, hl, now / 1000);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [look, face, scene]);
  return <canvas ref={ref} width={face ? 180 : 480} height={face ? 180 : 600} aria-label="Mi peregrino" className={className} />;
}

function Pill({ children }: { children: ReactNode }) {
  return <div className="whitespace-nowrap rounded-full bg-white/85 px-4 py-1 text-[26px] font-extrabold text-slate-700 shadow">{children}</div>;
}
function Camino({ onClose, say }: { onClose: () => void; say: (t: string) => void }) {
  const rows = ladder();
  const cur = currentUnit();
  const weak = weakWords(8);
  const unlocked = unlockedCount();
  const firstIdx = (id: string) => ALL_WORDS.findIndex((w) => w.u === id);
  return (
    <Card list onClose={onClose}>
      <div>
        <div className="text-[36px] font-extrabold text-slate-800">🎓 Mi camino</div>
        <Gloss en="My path — from first words to fluent" />
        <div className="mt-3 grid grid-cols-7 gap-1.5">
          {BANDS.map((b) => {
            const us = rows.filter((r) => r.cefr === b);
            const tot = us.reduce((a, r) => a + r.total, 0);
            const done = us.reduce((a, r) => a + r.done, 0);
            const pct = tot ? Math.round((done / tot) * 100) : 0;
            return (
              <div key={b} className={`rounded-2xl px-1 py-2 text-center ${b === cur.cefr ? "bg-amber-200 ring-4 ring-amber-400" : tot ? "bg-emerald-50" : "bg-slate-100 opacity-70"}`}>
                <div className="text-[26px] font-extrabold text-slate-800">{b}</div>
                <div className="text-[16px] font-bold text-slate-500">{tot ? `${pct}%` : "pronto"}</div>
              </div>
            );
          })}
        </div>
        {(S().exams ?? []).length > 0 && <div className="mt-2 text-[20px] font-extrabold text-emerald-700">{(S().exams ?? []).map((b) => `🎓 ${b} aprobado`).join("   ")}</div>}
        <div className="mt-4 grid grid-cols-1 gap-2 [[data-wide]_&]:grid-cols-2">
          {rows.map(({ unit, done, total }) => {
            const open = firstIdx(unit.id) < unlocked;
            return (
              <div key={unit.id} className={`rounded-2xl p-3 ${unit.id === cur.id ? "bg-amber-50 ring-2 ring-amber-300" : "bg-slate-50"} ${open ? "" : "opacity-50"}`}>
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-slate-700 px-2 text-[18px] font-extrabold text-white">{unit.cefr}</div>
                  <Fit text={(open ? "" : "🔒 ") + unit.title} max={24} min={18} className="min-w-0 flex-1 font-bold text-slate-800" />
                  <div className="text-[20px] font-bold text-slate-500">{done}/{total}</div>
                </div>
                <div className="mt-1 h-3 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${total ? (done / total) * 100 : 0}%` }} /></div>
                {unit.id === cur.id && unit.verse && (
                  <button className="mt-2 w-full rounded-xl bg-white p-2 text-left text-[20px] italic text-slate-700" onClick={() => say(unit.verse!.text)}>
                    🔊 «{unit.verse.text.length > 150 ? unit.verse.text.slice(0, 150) + "…" : unit.verse.text}» <span className="not-italic font-bold text-slate-500">— {unit.verse.ref}</span>
                  </button>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-4 text-[26px] font-extrabold text-slate-800">💪 Palabras difíciles <span className="text-[18px] font-bold text-slate-500">(las repetimos en todos los juegos)</span></div>
        <div className="mt-2 flex flex-wrap gap-2">
          {weak.length === 0 && <div className="text-[20px] text-slate-500">¡Ninguna todavía!<Gloss en="None yet" /></div>}
          {weak.map((w) => (
            <button key={w.id} className="min-h-[88px] rounded-3xl bg-rose-100 px-5 py-1 text-[24px] font-bold text-rose-800" onClick={() => say(w.es)}>
              <Pic e={w.emoji} px={22} /> {w.es} <span data-en className="text-[16px] font-medium opacity-70">{w.en}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 flex justify-center"><button className={BTN1} onClick={onClose}>Listo</button></div>
      </div>
    </Card>
  );
}

function Title({ onStart, re }: { onStart: () => void; re: () => void }) {
  const s = S();
  return (
    <div className="pal-title pointer-events-auto absolute inset-0 flex flex-col items-center justify-between px-6 pb-8 pt-12 text-center">
      <div>
        <div className="text-[96px] font-black leading-none text-white drop-shadow-[0_6px_0_rgba(30,50,120,.7)]">Palabra</div>
        <div className="mt-1 text-[36px] font-extrabold text-white drop-shadow-[0_3px_0_rgba(30,50,120,.85)]">El Camino del Peregrino</div>
        <div className="text-[26px] font-extrabold text-white drop-shadow-[0_2px_3px_rgba(20,40,110,.9)]">Aprende español jugando</div>
      </div>
      <div>
        <div className="mb-3 text-[30px] font-extrabold text-white drop-shadow-[0_2px_4px_rgba(0,40,20,.7)]">¿Quién eres?</div>
        <div className="flex justify-center gap-4">
          {(["boy", "girl"] as const).map((g) => (
            <button key={g} className={`${btn} !text-[28px] ${s.gender === g ? "bg-emerald-500 text-white" : "bg-white text-slate-700"}`} onClick={() => { s.gender = g; commit(); re(); say(g === "boy" ? T.boy : T.girl); }}>
              {g === "boy" ? "🧒 Soy un niño" : "👧 Soy una niña"}
            </button>
          ))}
        </div>
        <div className="mt-5 flex justify-center gap-4">
          {SKINS.map((c, i) => (
            <button key={c} aria-label={`Color ${i + 1}`} className={`h-[84px] w-[84px] rounded-full border-[6px] shadow ${s.skin === i ? "scale-110 border-emerald-400" : "border-white"}`} style={{ background: c }} onClick={() => { s.skin = i; commit(); re(); }} />
          ))}
        </div>
        <div className="mt-6">
          <button disabled={!s.gender} className={`${BTN1} !px-10 !text-[32px] disabled:opacity-40`} onClick={onStart}>¡Empezar el camino! ▶</button>
        </div>
      </div>
    </div>
  );
}

/** An analog on-screen joystick: drag the knob anywhere around the ring. Reports x, y in -1..1 (0,0 when released). */
function Joystick({ onChange, size = 156, className = "" }: { onChange: (x: number, y: number) => void; size?: number; className?: string }) {
  const base = useRef<HTMLDivElement>(null);
  const id = useRef<number | null>(null);
  const [k, setK] = useState({ x: 0, y: 0 });
  const move = (e: React.PointerEvent) => {
    const r = base.current?.getBoundingClientRect(); if (!r) return;
    let dx = (e.clientX - (r.left + r.width / 2)) / (r.width / 2), dy = (e.clientY - (r.top + r.height / 2)) / (r.height / 2);
    const m = Math.hypot(dx, dy); if (m > 1) { dx /= m; dy /= m; }
    setK({ x: dx, y: dy }); onChange(dx, dy);
  };
  const end = () => { id.current = null; setK({ x: 0, y: 0 }); onChange(0, 0); };
  return (
    <div ref={base} aria-label="Palanca" role="slider" style={{ width: size, height: size, touchAction: "none" }}
      className={`pointer-events-auto absolute select-none rounded-full bg-white/25 ring-4 ring-white/60 ${className}`}
      onPointerDown={(e) => { e.preventDefault(); id.current = e.pointerId; (e.currentTarget as HTMLElement).setPointerCapture(e.pointerId); move(e); }}
      onPointerMove={(e) => { if (id.current === e.pointerId) move(e); }} onPointerUp={end} onPointerCancel={end}>
      <div className="pointer-events-none absolute left-1/2 top-1/2 rounded-full bg-white/90 shadow-[0_4px_0_rgba(0,0,0,.25)]" style={{ width: size * 0.42, height: size * 0.42, marginLeft: -size * 0.21, marginTop: -size * 0.21, transform: `translate(${k.x * size * 0.29}px, ${k.y * size * 0.29}px)` }} />
    </div>
  );
}

/** Turns a joystick into the engine's held directions (8-way); grid games get a step every time a direction is entered, and repeat while held. */
function useStick(eng: React.RefObject<Engine | null>, rep: boolean, horizontalOnly = false) {
  const timer = useRef<number>(0);
  useEffect(() => () => { window.clearInterval(timer.current); eng.current?.dpadHeld.clear(); }, [eng]);
  return (x: number, y: number) => {
    const e = eng.current; if (!e) return;
    const T = 0.38, want = new Set<Dir>();
    if (x < -T) want.add("left"); if (x > T) want.add("right");
    if (!horizontalOnly) { if (y < -T) want.add("up"); if (y > T) want.add("down"); }
    for (const d of ["left", "right", "up", "down"] as Dir[]) {
      if (want.has(d) && !e.dpadHeld.has(d)) { e.dpadHeld.add(d); e.scene?.dir?.(d); }
      else if (!want.has(d) && e.dpadHeld.has(d)) e.dpadHeld.delete(d);
    }
    window.clearInterval(timer.current);
    if (rep && want.size) timer.current = window.setInterval(() => { for (const d of want) e.scene?.dir?.(d); }, 170);
  };
}

function StickPad({ eng, rep }: { eng: React.RefObject<Engine | null>; rep: boolean }) {
  const onChange = useStick(eng, rep);
  return <Joystick onChange={onChange} className="bottom-4 right-4" />;
}

function PlatformStick({ eng }: { eng: React.RefObject<Engine | null> }) {
  const onChange = useStick(eng, false, true);
  const press = () => { const e = eng.current; if (!e) return; e.dpadHeld.add("up"); e.scene?.dir?.("up"); };
  const release = () => { eng.current?.dpadHeld.delete("up"); };
  return (
    <>
      <Joystick onChange={onChange} className="bottom-4 left-4" />
      <button aria-label="SALTO" className="pointer-events-auto absolute bottom-4 right-3 h-[128px] w-[128px] select-none rounded-full bg-amber-300/90 text-[24px] font-black text-slate-700 shadow-[0_5px_0_rgba(0,0,0,.25)] active:translate-y-[3px]"
        onPointerDown={(e) => { e.preventDefault(); press(); }} onPointerUp={release} onPointerLeave={release} onPointerCancel={release}>SALTO</button>
    </>
  );
}

function DPad({ eng, rep }: { eng: React.RefObject<Engine | null>; rep: boolean }) {
  const timer = useRef<number>(0);
  const press = (d: Dir) => {
    const e = eng.current;
    if (!e) return;
    e.dpadHeld.add(d);
    e.scene?.dir?.(d);
    if (rep) { window.clearInterval(timer.current); timer.current = window.setInterval(() => e.scene?.dir?.(d), 170); }
  };
  const release = (d: Dir) => { eng.current?.dpadHeld.delete(d); window.clearInterval(timer.current); };
  const B = ({ d, c, label }: { d: Dir; c: string; label: string }) => (
    <button aria-label={label} className={`pointer-events-auto h-[70px] w-[70px] rounded-3xl bg-white/80 text-[34px] font-black text-slate-700 shadow-[0_5px_0_rgba(0,0,0,.25)] active:translate-y-[3px] active:bg-white ${c}`}
      onPointerDown={(e) => { e.preventDefault(); press(d); }} onPointerUp={() => release(d)} onPointerLeave={() => release(d)} onPointerCancel={() => release(d)}>{label}</button>
  );
  return (
    <div className="absolute bottom-3 right-3 grid grid-cols-3 gap-1">
      <div /><B d="up" c="" label="▲" /><div />
      <B d="left" c="" label="◀" /><div /><B d="right" c="" label="▶" />
      <div /><B d="down" c="" label="▼" /><div />
    </div>
  );
}

function PlatformPad({ eng }: { eng: React.RefObject<Engine | null> }) {
  const press = (d: Dir) => { const e = eng.current; if (!e) return; e.dpadHeld.add(d); if (d === "up") e.scene?.dir?.("up"); };
  const release = (d: Dir) => { eng.current?.dpadHeld.delete(d); };
  const B = ({ d, label, c }: { d: Dir; label: string; c: string }) => (
    <button aria-label={label} className={`pointer-events-auto select-none rounded-full bg-white/80 font-black text-slate-700 shadow-[0_5px_0_rgba(0,0,0,.25)] active:translate-y-[3px] active:bg-white ${c}`}
      onPointerDown={(e) => { e.preventDefault(); press(d); }} onPointerUp={() => release(d)} onPointerLeave={() => release(d)} onPointerCancel={() => release(d)}>{label}</button>
  );
  return (
    <>
      <div className="absolute bottom-4 left-3 flex gap-3"><B d="left" label="◀" c="h-[88px] w-[88px] text-[40px]" /><B d="right" label="▶" c="h-[88px] w-[88px] text-[40px]" /></div>
      <div className="absolute bottom-4 right-3"><B d="up" label="SALTO" c="h-[112px] w-[112px] bg-amber-300/90 text-[22px]" /></div>
    </>
  );
}

function Armory({ onClose, re, onForge }: { onClose: () => void; re: () => void; onForge: (piece: Gear, tier: number) => void }) {
  const s = S();
  const p = perks();
  const set = setBonus();
  return (
    <Card list onClose={onClose}>
      <div>
        <div className="flex items-center gap-3">
          <div className="text-[30px] font-extrabold leading-tight text-slate-800">🛡️ La Armadura de Dios</div>
          <div className="flex-1" />
          <Pill>🪙 {s.coins}</Pill>
        </div>
        <Gloss en="The Armor of God — Ephesians 6. Upgrade every piece from wood to glorious gold!" />
        <div className="mt-2 flex items-center gap-4">
          <button className="w-[168px] shrink-0 text-center" onClick={() => say(stageLine(heroNow().n))}>
            <HeroPic className="w-full rounded-2xl shadow-lg ring-4 ring-amber-300" />
            <div className="mt-1 text-[16px] font-extrabold leading-tight text-slate-800">Etapa {heroNow().n}/10</div>
            <div className="text-[15px] font-bold leading-tight text-amber-700">{HERO_STAGES[heroNow().n - 1].es}</div>
          </button>
          <div className="text-[21px] font-bold text-slate-700">
            <div>❤️ Vidas: {p.lives}</div>
            <div>💡 Pistas: {p.hints}</div>
            <div>🔰 Errores perdonados: {p.shield}</div>
            <div>⛑️ Segundas oportunidades: {p.revive}</div>
            <div>🪙 Monedas: ×{p.coinBonus.toFixed(2).replace(/0$/, "")}</div>
            <div className="mt-1 text-[16px] font-medium text-slate-500">La armadura ayuda a jugar. Nunca cambia lo que aprendes ni los exámenes.</div>
          </div>
        </div>
        {set > 0 && <div className="mt-1 rounded-2xl bg-amber-100 p-2 text-center text-[20px] font-extrabold text-amber-800">✨ ¡Armadura completa! Nivel mínimo {set}: {MATERIALS[set - 1].name} ✨</div>}
        {s.stage < 1 && <div className="mt-2 rounded-2xl bg-amber-100 p-3 text-[22px] font-bold text-amber-800">Primero llega a la Cruz. 🧎 <Gloss en="First reach the Cross." /><div className="mt-2 flex items-center gap-2">🏙️<div className="h-4 flex-1 overflow-hidden rounded-full bg-amber-200"><div className="h-full rounded-full bg-amber-500" style={{ width: `${Math.min(100, (100 * (s.route ?? 0)) / CROSS)}%` }} /></div>✝️ {Math.min(CROSS, s.route ?? 0)}/{CROSS}</div></div>}
        <div className="mt-3 grid grid-cols-1 gap-2 [[data-wide]_&]:grid-cols-2">
          {PIECES.map((d) => {
            const tier = tierOf(d.id), c = check(d.id), next = tier + 1;
            const pct = c.need ? Math.min(100, Math.round((c.have / c.need) * 100)) : 100;
            return (
              <div key={d.id} className={`rounded-2xl p-3 ${c.ok ? "bg-amber-50 ring-4 ring-amber-300" : "bg-slate-100"}`}>
                <button className="flex min-h-[88px] w-full items-center gap-3 text-left" onClick={() => say(tier ? pieceLine(d.es, MATERIALS[tier - 1].es) : d.es)}>
                  <PieceIcon piece={d.id} tier={tier || 1} size={62} dim={!tier} />
                  <div className="min-w-0 flex-1 leading-tight">
                    <div className="text-[23px] font-extrabold text-slate-800">{d.es}</div>
                    <div className="text-[18px] font-bold text-teal-700">{tier ? `${MATERIALS[tier - 1].emoji} ${MATERIALS[tier - 1].name} · ${d.perk(tier).es}` : "Todavía no la tienes"}</div>
                    {s.immersion < 2 && <div data-en className="text-[14px] text-slate-500">{d.en} · {tier ? d.perk(tier).en : "not yet yours"} · {d.verse}</div>}
                  </div>
                </button>
                <div className="mt-1 flex gap-1">{Array.from({ length: MAX_TIER }).map((_, k) => <div key={k} className={`h-2.5 flex-1 rounded-full ${k < tier ? (k === MAX_TIER - 1 ? "bg-amber-400" : "bg-emerald-400") : "bg-slate-300"}`} />)}</div>
                {c.reason === "max" ? (
                  <div className="mt-2 text-center text-[20px] font-extrabold text-amber-600">👑 ¡Nivel máximo! Armadura gloriosa.</div>
                ) : (
                  <div className="mt-2">
                    <div className="flex items-center gap-2 text-[17px] font-bold text-slate-700"><PieceIcon piece={d.id} tier={next} size={44} /><span>Siguiente: {MATERIALS[next - 1].emoji} {MATERIALS[next - 1].name} → <span className="text-teal-700">{d.perk(next).es}</span></span></div>
                    <div className="mt-1 flex items-center gap-2 text-[16px] font-semibold text-slate-600">
                      <span>{d.goal.icon} {d.goal.es}: {Math.min(c.have, c.need)}/{goalNeed(d.id, next)}</span>
                      <div className="h-2.5 flex-1 overflow-hidden rounded-full bg-slate-300"><div className="h-full rounded-full bg-sky-400" style={{ width: `${pct}%` }} /></div>
                    </div>
                    <div className="mt-2 flex items-center gap-2">
                      <button disabled={!c.ok} className={`${btn} !px-4 !py-2 !text-[20px] ${c.ok ? "bg-amber-400 text-amber-950" : "bg-slate-300 text-slate-500"} disabled:opacity-70`} onClick={() => { const t = upgrade(d.id); if (t) { say(upgradeLine(d.es, MATERIALS[t - 1].es)); onForge(d.id, t); re(); } }}>⬆ Mejorar 🪙 {costOf(d.id, next)}</button>
                      <div className="text-[15px] font-semibold text-slate-500">{c.reason === "cross" ? "Primero llega a la Cruz" : c.reason === "goal" ? "Cumple la meta ⭐" : c.reason === "coins" ? `Te faltan ${c.cost - s.coins} monedas` : "¡Lista para mejorar!"}</div>
                    </div>
                  </div>
                )}
              </div>
            );
          })}
        </div>
        <div className="mt-4 text-center"><button className={BTN1} onClick={onClose}>Listo</button></div>
      </div>
    </Card>
  );
}
