import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DH, DW, Engine, Session, type Dir, type Hud, type Prompt, type Result } from "./engine";
import { TitleScene } from "./hub";
import { MapScene } from "./map";
import { LEVELS, STATION_VILLAGE, levelBoost, reviewOnly, stationGames, stationLevelKey } from "./kits";
import { STATIONS, STATION_COUNT, roadLevelFor, stationWords } from "./stations";
import { VillageScene } from "./village";
import { LEVELS_PER_WORLD, WORLDS, levelKey, levelName, sel } from "./games/platformer";
import { EXAMS, MISSIONS, OFFICIAL, type Mission } from "./missions";
import { examInfo } from "./games/exam";
import { VILLAGES, VILLAGE_BY_ID, type VObj, type Village } from "./villageData";
import { GAMES, GAME_BY_ID } from "./games";
import { Pic } from "./PicView";
import { ALL_WORDS, BANDS, sentenceOf, wordsForVillage, type Word } from "./words";
const SHOOTERS = new Set(["invasores", "selva", "zona", "misiles", "escuadron", "meteoros", "neon", "aviones", "rayo", "campanas", "modulo", "capsulas", "defensor", "tunel", "ciempies"]);
import { T, chestLine, pieceLine, touchLine, upgradeLine, winLine } from "./spoken";
import { canTravelOn, commit, currentUnit, ladder, markSeen, masteredCount, record, resetAll, route, S, setNoNew, stationProgress, teachSet, unlockedCount, weakWords, type Gear } from "./store";
import { HERO_STAGES, heroStageOf, stageLine } from "./herostage";
import { MATERIALS, MAX_TIER, PIECES, PIECE_BY_ID, check, costOf, gift, goalNeed, perks, setBonus, tierOf, upgradable, upgrade } from "./armor";
import { person, pilgrimLook, SKINS, backdrop } from "./draw";
import { hasClip, speakSpanish, stopSpeaking, setClipRate, warmVoice } from "~/lib/voice";
import { annotateSpeakable, sayTarget } from "./speakable";
import { AlbumPanel, ChestReveal, ExitHook, GoldenRibbon, Letter, LeaguePanel, ParentPanel, RestPanel, Toasts, VisitorPanel, limitReached, themedWords, useToasts } from "./EngageUI";
import { beginGame, finishGame, setGames } from "./engage/bridge";
import { VIS } from "./engage/lines";
import { visit as dailyVisit } from "./engage/daily";
import { openGrantedChest, type Summary } from "./engage/director";
import { E as engageState, resetEngage, saveEngage } from "./engage/state";
import type { Grant } from "./engage/rewards";
import type { VisitorId } from "./engage/surprise";
import { LIVE_PATHS, loadPaths, pathId, pathOf } from "./paths/link";
import { PathGame } from "./paths/PathGame";

const FRIENDLY = ["parejas", "conecta", "carriles", "piedras", "bandejas"];
type Screen = "boot" | "title" | "hub" | "play" | "result" | "village";
const say = (t: string) => speakSpanish(t);
const Gloss = ({ en, className = "" }: { en?: string; className?: string }) =>
  en && S().immersion < 2 ? <div data-en className={`text-[20px] font-semibold text-slate-500 ${className}`}>{en}</div> : null;

const btn = "pointer-events-auto rounded-2xl px-6 py-3 text-[26px] font-extrabold shadow-[0_5px_0_rgba(0,0,0,.22)] active:translate-y-[3px] active:shadow-[0_2px_0_rgba(0,0,0,.22)] transition";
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

  // ---------------------------------------------------------------- engine
  /** The pilgrim has just reached station i: story beats of the journey. */
  const arrive = useCallback((i: number) => {
    atRef.current = i;
    hub.current?.refresh();
    const st = STATIONS[i];
    if (st.id === "cruz" && S().stage < 1) { const sv = S(); sv.stage = Math.max(sv.stage, 1) as 1; commit(); setCross("story"); say(T.cross); re(); }
    else if (i === STATION_COUNT - 1) { setCeleste(true); say(T.celeste); }
    else say(st.es);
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
    e.setScene(h);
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
    if ((id === "aventura" || pathOf(id) != null) && roadRef.current != null && r.win) { const k = roadRef.current; if ((s.route ?? 0) <= k) { s.route = k + 1; s.coins += 25; pendingTravel.current = { from: k, to: k + 1 }; } }
    const lr = levelRef.current;
    if (lr && lr.game === id && roadRef.current == null && r.win) { const sid = STATIONS[lr.station].id, key = stationLevelKey(sid, lr.game, lr.level), cl = (s.cleared ??= {}); cl[key] = Math.max(cl[key] ?? 0, r.stars); cl[sid] = Math.max(cl[sid] ?? 0, r.stars); }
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

  const startGame = useCallback((id: string, focus?: Word[], mission?: Mission, level = 1) => {
    const e = eng.current, def = GAME_BY_ID[id];
    if (!e || !def) return;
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
    e.setScene(sc);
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
    else { e.setScene(new TitleScene()); setScreen("title"); }
    (window as unknown as { __quest: unknown }).__quest = {
      play: startGame, hub: goHub, engine: e,
      session: () => e.session, solve: () => (e.session?.scene ?? e.scene)?.solve?.(), save: S,
      scene: () => e.scene, games: GAMES.map((g) => g.id),
      arrive: (i: number) => arrive(i), learn: (i: number) => { for (const w of stationWords(i)) { record(w.id, true); record(w.id, true); } hub.current?.refresh(); }, villages: VILLAGES, stations: STATIONS, route: () => route(), openStation: (i: number) => { hub.current?.setFrozen(true); setStation(i); atRef.current = i; }, travel: (k: number) => { startRoad(k); },
      pickLevel: (w: number, n: number, focus?: Word[]) => { sel.world = w; sel.level = n; levelPicked.current = true; setWorldMap(false); startGame("aventura", focus, undefined, w * LEVELS_PER_WORLD + n + 1); },
      unlockAll: () => { ALL_WORDS.forEach((w) => { for (let i = 0; i < 3; i++) record(w.id, true); }); S().route = 40; hub.current?.setRoute(40); },
      engage: (k: string, v?: string) => {   // QA hook (scripts/ui-audit.cjs): open each engagement screen
        if (k === "album") setAlbum(true); else if (k === "league") setLeague(true); else if (k === "parent") setParent(true); else if (k === "rest") setRest(true);
        else if (k === "letter") setLetter(true); else if (k === "daily") setDaily({ days: 3, coins: 20, chest: true, rested: true, weeks: 3, weekReset: false });
        else if (k === "chest") { setScreen("result"); setChestQ([{ type: "chest", kind: v === "camp" ? "camp" : "milestone", reason: "qa" }]); }
        else if (k === "visitor") { setScreen("result"); setVisitor((v ?? "mercader") as VisitorId); setVisitorOpen(true); }
      },
      road: (k: number) => startRoad(k), path: (k: number) => startPath(k), closeAll: () => { setSettings(false); setShop(false); setPath(false); setMissionsOpen(false); setForge(null); setDaily(null); setTeach(null); setBarrier(null); setCross(null); setCeleste(false); setDialog(null); setWorldMap(false); setResult(null); setPicker(false); setAlbum(false); setLeague(false); setParent(false); setRest(false); setChestQ([]); setVisitorOpen(false); setLetter(false); hub.current?.setFrozen(false); }, uiLines: () => (box.current ? [...new Set(annotateSpeakable(box.current))] : []), hasClip, lesson: (g: string) => playWithLesson(g), setRoute: (r: number) => { S().route = r; hub.current?.setRoute(r); },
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
  const exitGame = () => { stopSpeaking(); goHub(); };

  return (
    <div ref={box} onClick={(e) => { const t = sayTarget(e.target); if (t) say(t); }} className="fixed inset-0 flex items-center justify-center overflow-hidden bg-gradient-to-b from-sky-900 via-indigo-900 to-slate-900 select-none touch-none">
      <div style={{ width: DW * scale, height: DH * scale }} className="relative">
        <div style={{ width: DW, height: DH, transform: `scale(${scale})`, transformOrigin: "0 0" }} className="absolute left-0 top-0 overflow-hidden rounded-[28px] bg-black shadow-2xl">
          <canvas ref={cv} style={{ width: DW, height: DH, display: "block", touchAction: "none" }} />
          <div className="pointer-events-none absolute inset-0 font-sans" style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
            {/* ------------------------------------------------ TITLE */}
            {screen === "title" && <Title onStart={() => { S().stage = 0; commit(); say(T.welcome); goHub(); }} re={re} />}

            {/* ------------------------------------------------ VILLAGE */}
            {screen === "village" && vill && (
              <>
                {S().pad !== "arrows" && <StickPad eng={eng} rep={false} />}
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                  <button aria-label="Salir de la aldea" className={`${BTN2} !px-4 !py-2 !text-[26px]`} onClick={() => { stopSpeaking(); say(T.villageLeave); goHub(vill.v.id); }}>🛤️ Salir</button>
                  <Pill>🔍 {vill.found}/{vill.total}</Pill>
                  <div className="min-w-0 flex-1 truncate text-right text-[26px] font-extrabold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.7)]">{vill.v.title.es}</div>
                </div>
                <div className="pointer-events-auto absolute inset-x-3 top-[84px] rounded-[26px] bg-white/95 p-3 shadow-xl">
                  {vill.last ? (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="text-[56px] leading-none">{vill.last.emoji || "✨"}</div>
                        <div className="min-w-0 flex-1"><div className="truncate text-[38px] font-extrabold leading-tight text-slate-800">{vill.last.es}</div><Gloss en={vill.last.en} /></div>
                        <button aria-label="Escuchar" className="h-[56px] w-[56px] shrink-0 rounded-full bg-teal-500 text-[28px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => say(touchLine(vill.last!.es, vill.last!.say))}>🔊</button>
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
            {screen === "hub" && station == null && barrier == null && !shop && !path && !missionsOpen && !settings && !cross && !celeste && !teach && !daily && (
              <Joystick size={132} className="bottom-[78px] left-3" onChange={(_x, y) => hub.current?.setStick(y)} />
            )}
            {screen === "hub" && (
              <>
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                  <Pill>🪙 {s.coins}</Pill>
                  <button aria-label="Mi camino" className="pointer-events-auto rounded-full bg-white/85 px-4 py-1 text-[26px] font-extrabold text-slate-700 shadow active:translate-y-[2px]" onClick={() => { setPath(true); hub.current?.setFrozen(true); say(T.path); }}>
                    🎓 {currentUnit().cefr} · 📚 {masteredCount()}/{unlockedCount()}
                  </button>
                  <div className="flex-1" />
                  <button aria-label="Misiones" className={`${BTN2} !px-4 !py-2 !text-[30px]`} onClick={() => { setMissionsOpen(true); hub.current?.setFrozen(true); say(T.missions); }}>🎯</button>
                  <button aria-label="Armadura" className={`${BTN2} relative !rounded-full !p-1 !text-[30px] ${upgradable().length ? "animate-pulse ring-4 ring-amber-300" : "ring-2 ring-amber-300"}`} onClick={() => { setShop(true); hub.current?.setFrozen(true); say(T.armor); }}><HeroPic face className="h-[48px] w-[48px] rounded-full" />{upgradable().length ? <span className="absolute -right-1 -top-2 rounded-full bg-amber-400 px-1.5 text-[16px] font-extrabold text-amber-950">⬆</span> : null}</button>
                  <button aria-label="Ajustes" className={`${BTN2} !px-4 !py-2 !text-[30px]`} onClick={() => { setSettings(true); hub.current?.setFrozen(true); }}>⚙️</button>
                </div>
                <div className="absolute right-3 top-[88px] flex flex-col gap-2">
                  <button aria-label="Álbum" className={`${BTN2} !rounded-full !p-2 !text-[28px]`} onClick={() => { setAlbum(true); hub.current?.setFrozen(true); say(T.album); }}>📖</button>
                  {engageState().parent.competition && <button aria-label="Liga" className={`${BTN2} !rounded-full !p-2 !text-[28px]`} onClick={() => { setLeague(true); hub.current?.setFrozen(true); say(T.league); }}>🏆</button>}
                  <div className="rounded-full bg-white/85 px-2 py-1 text-center text-[16px] font-extrabold text-amber-700 shadow" title="millas">🥾 {Math.round(engageState().miles)}</div>
                  {engageState().ws.n > 0 && <div className="rounded-full bg-white/85 px-2 py-1 text-center text-[16px] font-extrabold text-red-600 shadow" title="semanas">🔥 {engageState().ws.n}</div>}
                </div>
                {PIECES.some((d) => tierOf(d.id) > 0) && (
                  <div aria-label="Mi armadura" className="pointer-events-none absolute left-2 top-[88px] flex flex-col gap-1 rounded-2xl bg-slate-900/45 p-1">
                    {PIECES.map((d) => { const t = tierOf(d.id); return (
                      <div key={d.id} className="relative"><PieceIcon piece={d.id} tier={t || 1} size={38} dim={!t} /><span className="absolute -bottom-0.5 -right-0.5 rounded-full bg-amber-300 px-1 text-[13px] font-extrabold leading-tight text-amber-950">{t || "–"}</span></div>
                    ); })}
                  </div>
                )}
                {station == null && barrier == null && !shop && !path && !missionsOpen && !settings && !cross && !celeste && (
                  <div className="absolute bottom-4 left-0 right-0 text-center text-[22px] font-bold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.6)]">
                    {(() => {
                      const rt = route(), pr = stationProgress(rt);
                      return canTravelOn(rt) && rt < STATION_COUNT - 1 ? "🏃 ¡El camino te espera!" : `📍 ${STATIONS[rt].es}: ${pr.learned}/${Math.ceil(pr.total * 0.6)} 📚`;
                    })()}
                  </div>
                )}
              </>
            )}

            {/* ------------------------------------------------ PLAY HUD */}
            {screen === "play" && pathRun && (
              <PathGame key={pathRun.n} k={pathRun.k} eng={eng} scale={scale} onExit={exitGame}
                onDone={(r) => { setPathRun(null); settle(pathId(pathRun.k), r); }}
                onFail={() => startRoad(pathRun.k, true)} />
            )}
            {screen === "play" && !pathRun && (
              <>
                <div className="absolute left-3 right-3 top-3 flex items-center gap-3">
                  <button aria-label="Salir" className={`${BTN2} !px-4 !py-1 !text-[28px]`} onClick={exitGame}>✕</button>
                  <div className="flex gap-1 text-[30px]">
                    {hud && !curGame.startsWith("examen") && Array.from({ length: hud.maxLives }).map((_, i) => <span key={i} className={i < hud.lives ? "" : "opacity-25 grayscale"}>❤️</span>)}
                  </div>
                  <div className="relative h-5 flex-1 overflow-hidden rounded-full bg-white/60 shadow-inner">
                    <div className="h-full rounded-full bg-gradient-to-r from-amber-300 to-emerald-400 transition-all duration-300" style={{ width: `${hud ? (hud.progress / hud.goal) * 100 : 0}%` }} />
                  </div>
                  <div className={`whitespace-nowrap rounded-full px-4 py-1 text-[26px] font-extrabold ${featuredNow ? "bg-fuchsia-500 text-white" : "bg-white/80 text-amber-700"}`}>⭐ {hud?.score ?? 0}{featuredNow && <span className="text-[18px]"> ×2</span>}</div>
                </div>
                {prompt && (
                  <div className="pointer-events-auto absolute left-3 right-3 top-[76px] flex items-center gap-3 rounded-3xl bg-white/92 px-4 py-2 shadow-lg">
                    <button aria-label="Escuchar" className="h-[60px] w-[60px] shrink-0 rounded-full bg-teal-500 text-[30px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => { const scene = eng.current?.scene; if (scene?.replay) scene.replay(); else say(prompt.say); }}>🔊</button>
                    {prompt.emoji && <div className="text-[54px] leading-none"><Pic e={prompt.emoji} px={54} /></div>}
                    <div className="min-w-0 flex-1 leading-tight">
                      {prompt.es && <div className="truncate text-[38px] font-extrabold text-slate-800" style={eng.current?.scene?.replay ? { fontSize: Math.min(38, 540 / prompt.es.length) } : undefined}>{prompt.es}</div>}
                      {prompt.sub && <div className="truncate text-[34px] font-extrabold text-orange-700">{prompt.sub}</div>}
                      {!prompt.es && !prompt.sub && <div className="text-[26px] font-bold text-slate-500">{SHOOTERS.has((eng.current?.session as Session | null)?.def.id ?? "") ? T.shootWord : T.tapWord}</div>}
                      <Gloss en={prompt.en} />
                    </div>
                    <button aria-label="Pista" disabled={!hud || hud.hints <= 0} className="h-[60px] shrink-0 rounded-2xl bg-amber-300 px-3 text-[26px] font-extrabold text-amber-900 shadow-[0_4px_0_#b7791f] active:translate-y-[2px] disabled:opacity-35" onClick={() => (eng.current?.session as Session | null)?.useHint()}>💡{hud ? hud.hints : 0}</button>
                  </div>
                )}
                {dpadOn && (S().pad === "arrows" ? (curGame === "aventura" ? <PlatformPad eng={eng} /> : <DPad eng={eng} rep={!!GAME_BY_ID[curGame]?.repeat} />) : curGame === "aventura" ? <PlatformStick eng={eng} /> : <StickPad eng={eng} rep={!!GAME_BY_ID[curGame]?.repeat} />)}
              </>
            )}

            {/* ------------------------------------------------ RESULT */}
            {screen === "play" && <Toasts items={toasts} />}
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
              <Panel>
                <div className="text-center">
                  <div className="text-[64px]">{result.win ? "🎉" : "💪"}</div>
                  <div className="text-[44px] font-extrabold text-slate-800">{result.win ? "¡Misión cumplida!" : "¡Casi lo logras!"}</div>
                  <div className="my-2 text-[54px] tracking-widest text-amber-400 drop-shadow">{"★".repeat(result.stars)}<span className="text-slate-300">{"★".repeat(3 - result.stars)}</span></div>
                  <div className="mx-auto w-fit rounded-2xl bg-amber-100 px-6 py-2 text-[30px] font-extrabold text-amber-700">+{result.coins} 🪙 monedas</div>
                  {result.chest && <div className="mx-auto mt-2 w-fit rounded-2xl bg-fuchsia-100 px-4 py-2 text-[24px] font-extrabold text-fuchsia-700">🎁 {result.chest.es}</div>}
                  {!result.chest && upgradable().length > 0 && <div className="mx-auto mt-2 w-fit rounded-2xl bg-amber-100 px-4 py-1 text-[20px] font-extrabold text-amber-800">⬆ ¡Puedes mejorar tu {PIECE_BY_ID[upgradable()[0]].es}! 🛡️</div>}
                  <div className="mt-2 text-[22px] font-semibold text-slate-600">
                    {s.stage < 1 ? "Con las monedas comprarás armadura. Primero llega a la Cruz." : "Con las monedas compras armadura en 🛡️."}
                  </div>
                  {summary && <ExitHook summary={summary} />}
                  {visitor && !visitorOpen && chestQ.length === 0 && <button className={`${btn} mt-2 animate-bounce bg-indigo-500 text-white`} onClick={() => setVisitorOpen(true)}>{VIS[visitor].icon} {VIS[visitor].es}</button>}
                </div>
                <div className="mt-3 text-[22px] font-bold text-slate-500">Palabras que practicaste:</div>
                <div className="mt-1 flex max-h-[200px] flex-wrap justify-center gap-2 overflow-y-auto">
                  {result.practiced.map((w) => (
                    <button key={w.id} onClick={() => say(w.es)} className={`pointer-events-auto rounded-2xl px-3 py-1 text-[22px] font-bold shadow ${w.wrong ? "bg-orange-100 text-orange-800" : "bg-emerald-100 text-emerald-800"}`}>
                      <Pic e={w.emoji} px={22} /> {w.es}{S().immersion < 2 ? <span data-en className="ml-1 text-[16px] font-medium opacity-70">{w.en}</span> : null}
                    </button>
                  ))}
                </div>
                <div className="mt-4 flex flex-wrap justify-center gap-3">
                  {result.gameId === "aventura" && roadRef.current == null && result.win && sel.level + 1 < LEVELS_PER_WORLD && <button className={`${btn} bg-amber-400 text-amber-950`} onClick={() => { sel.level++; startGame("aventura"); }}>⏭ Siguiente nivel</button>}
                  {result.gameId === "aventura" && roadRef.current == null && result.win && sel.level + 1 >= LEVELS_PER_WORLD && sel.world + 1 < WORLDS.length && <button className={`${btn} bg-amber-400 text-amber-950`} onClick={() => { sel.world++; sel.level = 0; startGame("aventura"); }}>🌍 Mundo siguiente</button>}
                  {result.gameId === "aventura" && roadRef.current == null && <button className={BTN2} onClick={() => { levelPicked.current = false; setWorldMap(true); setResult(null); }}>🗺️ Niveles</button>}
                  <button className={BTN1} onClick={() => { const k = pathOf(result.gameId); if (k != null) startPath(k); else startGame(result.gameId, undefined, undefined, eng.current?.session?.level ?? 1); }}>▶ Otra vez</button>
                  {roadRef.current == null && <button className={`${btn} bg-sky-500 text-white`} onClick={() => setPicker(true)}>🎮 Otro juego</button>}
                  <button className={BTN2} onClick={() => (returnVillage.current ? enterVillage(returnVillage.current) : goHub())}>{returnVillage.current ? "🏘️ A la aldea" : roadRef.current != null && result.win ? "🛤️ ¡Seguir el camino!" : "🛤️ Al camino"}</button>
                </div>
              </Panel>
            )}
            {picker && (
              <Panel dark>
                <div className="text-center text-[34px] font-extrabold text-white">¿Otro juego?</div>
                <Gloss en="Another game?" className="!text-center !text-slate-300" />
                <div className="mt-3 grid grid-cols-2 gap-3">
                  {suggestions.map((g) => (
                    <button key={g.id} className="pointer-events-auto rounded-3xl bg-white p-4 text-center shadow-lg active:scale-95" onClick={() => { setNoNew(false); say(g.name.es); playWithLesson(g.id); }}>
                      <div className="text-[56px]">{g.icon}</div>
                      <div className="text-[24px] font-extrabold leading-tight text-slate-800">{g.name.es}</div>
                      <Gloss en={g.name.en} />
                      <div className="text-[22px] text-amber-400">{"★".repeat(S().stars[g.id] ?? 0) || "·"}</div>
                    </button>
                  ))}
                </div>
                <div className="mt-4 text-center"><button className={BTN2} onClick={() => setPicker(false)}>Volver</button></div>
              </Panel>
            )}

            {daily && (
              <Panel>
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
              </Panel>
            )}

            {/* ------------------------------------------------ NEW WORDS LESSON */}
            {teach && (
              <Panel>
                <div className="text-center">
                  <div className="text-[40px] font-extrabold text-indigo-700">🌟 Palabras nuevas</div>
                  <Gloss en="New words" />
                  <div className="mt-3 grid grid-cols-2 gap-3">
                    {teach.words.map((w, i) => {
                      const shown = i <= taught;
                      return (
                        <button key={w.id} className={`pointer-events-auto rounded-3xl p-3 shadow-lg transition active:scale-95 ${i === taught ? "bg-amber-100 ring-4 ring-amber-300" : "bg-white"}`} onClick={() => { setTaught((t) => Math.max(t, i)); say(w.es); }}>
                          <div className="flex h-[112px] items-center justify-center text-[88px] leading-none">{w.emoji ? <Pic e={w.emoji} px={104} /> : "🔤"}</div>
                          <div className={`mt-1 min-h-[64px] transition-opacity ${shown ? "opacity-100" : "opacity-0"}`}>
                            <div className="truncate text-[34px] font-extrabold text-slate-800">{w.es}</div>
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
                    <button className={BTN2} onClick={() => { stopSpeaking(); setTeach(null); hub.current?.setFrozen(false); }}>Después</button>
                  </div>
                </div>
              </Panel>
            )}

            {/* ------------------------------------------------ THE ROAD ONWARD (a stretch between two stations) */}
            {barrier != null && screen === "hub" && (() => {
              const k = barrier, from = STATIONS[k], to = STATIONS[Math.min(k + 1, STATION_COUNT - 1)], pr = stationProgress(k);
              const need = Math.ceil(pr.total * 0.6), ready = canTravelOn(k), again = k < route();
              const close = () => { setBarrier(null); hub.current?.setFrozen(false); };
              return (
                <div className="absolute inset-x-3 bottom-3 rounded-[28px] bg-white/97 p-5 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <div className="text-[52px]">🏃</div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[28px] font-extrabold leading-tight text-indigo-700">El camino sigue</div>
                      <Gloss en="The road goes on" />
                    </div>
                    <button aria-label="Escuchar" className="h-[56px] w-[56px] shrink-0 rounded-full bg-teal-500 text-[28px] text-white shadow-[0_4px_0_#0f766e]" onClick={() => say(ready ? T.roadReady : T.roadClosed)}>🔊</button>
                  </div>
                  <div className="mt-2 flex flex-wrap items-center gap-x-2 text-[24px] font-bold text-slate-700"><span>{from.icon} {from.es}</span><span>→</span><span className="text-indigo-700">{to.icon} {to.es}</span></div>
                  {!again && (
                    <div className="mt-2">
                      <div className="text-[22px] font-extrabold text-slate-800">1️⃣ Aprende las palabras de aquí</div>
                      <div className="mt-1 h-5 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-amber-400" style={{ width: `${Math.min(100, (pr.learned / Math.max(1, need)) * 100)}%` }} /></div>
                      <div className="text-[18px] font-bold text-slate-500">{Math.min(pr.learned, need)} / {need}</div>
                    </div>
                  )}
                  <div className={`mt-2 text-[24px] font-extrabold ${ready ? "text-emerald-700" : "text-slate-400"}`}>{again ? "" : "2️⃣ "}Corre el tramo {ready ? "🏃" : "🔒"}</div>
                  <div className="mt-3 flex flex-wrap gap-3">
                    <button disabled={!ready} className={`${btn} ${ready ? "bg-emerald-500 text-white" : "bg-slate-200 text-slate-400"}`} onClick={() => startRoad(k)}>🏃 ¡Correr!</button>
                    <button className={BTN2} onClick={close}>Volver</button>
                  </div>
                </div>
              );
            })()}

            {/* ------------------------------------------------ STATION CARD: games with levels */}
            {station != null && screen === "hub" && (() => {
              const i = station, st = STATIONS[i], pr = stationProgress(i), games = stationGames(st), vil = STATION_VILLAGE[st.id];
              const close = () => { setStation(null); hub.current?.setFrozen(false); stopSpeaking(); };
              const go = (game: string, level: number) => {
                stopSpeaking(); setStation(null); levelRef.current = { station: i, game, level };
                setNoNew(reviewOnly(st));
                if (game === "aventura") { sel.world = Math.min(WORLDS.length - 1, Math.floor((level - 1) / LEVELS_PER_WORLD)); sel.level = (level - 1) % LEVELS_PER_WORLD; levelPicked.current = true; startGame(game, undefined, undefined, level); }
                else if (level === 1) playWithLesson(game, Math.min(LEVELS, 1 + levelBoost(st))); else startGame(game, undefined, undefined, Math.min(LEVELS, level + levelBoost(st)));
              };
              return (
                <div className="absolute inset-x-3 bottom-3 max-h-[94%] overflow-y-auto rounded-[28px] bg-white/97 p-4 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <div className="text-[52px] leading-none">{st.icon}</div>
                    <div className="min-w-0 flex-1">
                      <div className="text-[17px] font-bold uppercase tracking-wide text-slate-400">Parada {i + 1} de {STATION_COUNT} · {st.band}</div>
                      <div className="text-[28px] font-extrabold leading-tight text-indigo-700">{st.es}</div>
                      <Gloss en={st.en} />
                    </div>
                    <button aria-label="Escuchar" className="h-[56px] w-[56px] shrink-0 rounded-full bg-teal-500 text-[28px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => say(st.es)}>🔊</button>
                  </div>
                  <div className="mt-2 flex items-center gap-2">
                    <span className="text-[20px] font-bold text-slate-600">📚</span>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${(pr.learned / Math.max(1, pr.total)) * 100}%` }} /></div>
                    <span className="text-[18px] font-bold text-slate-500">{pr.learned}/{pr.total}</span>
                  </div>
                  <div className="mt-2 grid gap-2">
                    {games.map((gid) => {
                      const gd = GAME_BY_ID[gid]; if (!gd) return null;
                      return (
                        <div key={gid} className="rounded-2xl bg-slate-50 p-2">
                          <div className="flex items-center gap-2 text-[22px] font-extrabold text-slate-800"><span className="text-[30px]">{gd.icon}</span><span className="truncate">{gd.name.es}</span></div>
                          <div className="mt-1 flex flex-wrap gap-1">
                            {Array.from({ length: LEVELS }).map((_, n) => {
                              const lv = n + 1, stars = S().cleared?.[stationLevelKey(st.id, gid, lv)] ?? 0, open = lv === 1 || (S().cleared?.[stationLevelKey(st.id, gid, lv - 1)] ?? 0) > 0;
                              return (
                                <button key={lv} disabled={!open} aria-label={`Nivel ${lv}`} className={`pointer-events-auto h-[52px] w-[52px] rounded-xl text-[20px] font-extrabold shadow ${open ? "bg-white text-slate-800 active:scale-95" : "bg-slate-200 text-slate-400"}`} onClick={() => go(gid, lv)}>
                                  {open ? lv : "🔒"}<div className="-mt-1 text-[12px] leading-none text-amber-400">{stars ? "★".repeat(stars) : ""}</div>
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
              <Panel>
                <div className="text-center">
                  <div className="text-[70px]">✝️</div>
                  <div className="text-[38px] font-extrabold text-slate-800">Al pie de la Cruz, tu carga cayó.</div>
                  <Gloss en="At the foot of the Cross, your burden fell away." />
                  <div className="mt-3 text-[30px] font-bold text-slate-700">Ahora llevas un manto blanco. 🤍</div>
                  <Gloss en="Now you wear a white robe." />
                  <div className="mt-3 text-[22px] font-semibold text-slate-600">Ahora puedes comprar armadura con tus monedas.</div>
                  <Gloss en="Now you can buy armor with your coins." />
                  <div className="mt-5 flex justify-center gap-3">
                    <button className={BTN1} onClick={() => { setCross(null); hub.current?.setFrozen(false); re(); }}>Seguir el camino ▶</button>
                    <button className={BTN2} onClick={() => { setCross(null); setShop(true); say(T.armor); }}>🛡️ Armadura</button>
                  </div>
                </div>
              </Panel>
            )}
            {celeste && (
              <Panel>
                <div className="text-center">
                  <div className="text-[70px]">🏰✨</div>
                  <div className="text-[38px] font-extrabold text-slate-800">¡Llegaste a la Ciudad Celestial!</div>
                  <Gloss en="You reached the Celestial City!" />
                  <div className="mt-3 text-[24px] font-semibold text-slate-600">Sigue jugando para aprender más palabras.</div>
                  <div className="mt-5"><button className={BTN1} onClick={() => setCeleste(false)}>Seguir ▶</button></div>
                </div>
              </Panel>
            )}

            {/* ------------------------------------------------ SHOP */}
            {worldMap && (
              <div className="pointer-events-auto absolute inset-0 overflow-y-auto bg-sky-900/70 p-4">
                <div className="mx-auto rounded-[32px] bg-white/97 p-5 shadow-2xl">
                  <div className="text-[34px] font-extrabold text-slate-800">🍄 Aventura del Peregrino</div>
                  <Gloss en="Choose a level. Reach the flag! Open every word gate with the right word." />
                  <div className="mt-3 flex flex-col gap-3">
                    {WORLDS.map((w, wi) => {
                      const prevDone = (wi === 0) || (S().lv?.[levelKey(wi - 1, LEVELS_PER_WORLD - 1)] ?? 0) > 0;
                      return (
                        <div key={w.id} className={`rounded-2xl p-3 ${prevDone ? "bg-slate-100" : "bg-slate-100 opacity-50"}`}>
                          <div className="flex items-center gap-2"><span className="text-[34px]">{w.icon}</span><div className="text-[24px] font-extrabold text-slate-800">Mundo {wi + 1}: {w.es}</div><div className="flex-1" />{!prevDone && <span className="text-[22px]">🔒</span>}</div>
                          <div className="mt-2 grid grid-cols-4 gap-2">
                            {Array.from({ length: LEVELS_PER_WORLD }).map((_, ni) => {
                              const st = S().lv?.[levelKey(wi, ni)] ?? 0;
                              const open = prevDone && (ni === 0 || (S().lv?.[levelKey(wi, ni - 1)] ?? 0) > 0);
                              return (
                                <button key={ni} disabled={!open} className={`rounded-2xl py-2 text-center shadow ${open ? "bg-white active:scale-95" : "bg-slate-200 opacity-60"}`} onClick={() => { sel.world = wi; sel.level = ni; levelPicked.current = true; setWorldMap(false); setNoNew(false); say(levelName(wi, ni)); startGame("aventura"); }}>
                                  <div className="text-[28px] font-extrabold text-slate-800">{wi + 1}-{ni + 1}</div>
                                  <div className="text-[18px] text-amber-400">{open ? "★".repeat(st) + "☆".repeat(3 - st) : "🔒"}</div>
                                </button>
                              );
                            })}
                          </div>
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex justify-center"><button className={BTN2} onClick={() => { setWorldMap(false); hub.current?.setFrozen(false); if (screenRef.current === "result") goHub(); }}>Volver</button></div>
                </div>
              </div>
            )}
            {missionsOpen && (
              <div className="pointer-events-auto absolute inset-0 overflow-y-auto bg-slate-900/55 p-4">
                <div className="mx-auto rounded-[32px] bg-white/97 p-5 shadow-2xl">
                  <div className="text-[36px] font-extrabold text-slate-800">🎯 Misiones</div>
                  <Gloss en="Missions — the same games, different words" />
                  <div className="mt-3 text-[24px] font-extrabold text-slate-700">🎓 Exámenes oficiales</div>
                  <div className="mt-1 grid grid-cols-1 gap-2">
                    {OFFICIAL.map((m) => (
                      <button key={m.id} className={`rounded-2xl p-3 text-left shadow ${(S().exams ?? []).includes(m.exam!) ? "bg-emerald-100" : "bg-amber-100"}`} onClick={() => { setMissionsOpen(false); setNoNew(false); say(m.es); startGame(m.game, [], m); focusRef.current = null; missionRef.current = m; }}>
                        <div className="text-[28px] font-extrabold text-slate-800">{(S().exams ?? []).includes(m.exam!) ? "✅" : "🎓"} {m.es}</div>
                        <div className="text-[16px] font-semibold text-slate-600">{`${examInfo(m.exam!).n} preguntas · ${examInfo(m.exam!).pass} para aprobar`} · sin ayudas ni armadura</div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 text-[22px] font-extrabold text-slate-700">📝 Repasos <span className="text-[15px] font-bold text-slate-500">(práctica, no dan insignia)</span></div>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    {EXAMS.map((m) => (
                      <button key={m.id} className="rounded-2xl bg-amber-50 p-3 text-left shadow" onClick={() => { setMissionsOpen(false); setNoNew(false); say(m.es); startGame(m.game, m.pack!.words, m); }}>
                        <div className="text-[26px] font-extrabold text-slate-800">📝 {m.es}</div>
                        <div className="text-[16px] font-semibold text-slate-500">{m.pack!.words.length} palabras · {S().mstars?.[m.id] ? "★".repeat(S().mstars![m.id]) : "sin jugar"}</div>
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 text-[24px] font-extrabold text-slate-700">🎮 {MISSIONS.length} misiones <span className="text-[16px] font-bold text-slate-500">(un juego + un tema)</span></div>
                  <div className="mt-1 grid grid-cols-2 gap-2">
                    {MISSIONS.map((m) => {
                      const g = GAME_BY_ID[m.game];
                      const st = S().mstars?.[m.id] ?? 0;
                      return (
                        <button key={m.id} className="rounded-2xl bg-slate-50 p-2 text-left shadow active:scale-95" onClick={() => { setMissionsOpen(false); setNoNew(false); say(m.es); startGame(m.game, m.pack?.words ?? [], m); if (!m.pack) focusRef.current = null; missionRef.current = m; }}>
                          <div className="flex items-center gap-2"><span className="text-[34px]">{g.icon}</span><span className="min-w-0 flex-1 text-[19px] font-extrabold leading-tight text-slate-800">{m.es}</span></div>
                          <div className="text-[18px] text-amber-400">{"★".repeat(st)}<span className="text-slate-300">{"★".repeat(3 - st)}</span></div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex justify-center"><button className={BTN1} onClick={() => { setMissionsOpen(false); hub.current?.setFrozen(false); }}>Listo</button></div>
                </div>
              </div>
            )}
            {path && <Camino onClose={() => { setPath(false); hub.current?.setFrozen(false); }} say={say} />}
            {shop && <Armory onClose={() => { setShop(false); hub.current?.setFrozen(false); re(); }} re={re} onForge={(piece, tier) => setForge({ piece, tier })} />}
            {forge && (
              <Panel dark>
                <div className="text-center">
                  <div className="text-[34px] font-extrabold text-amber-300">{forge.chest ? "🎁 ¡Cofre del tesoro!" : "⚒️ ¡Mejora!"}</div>
                  <Gloss en={forge.chest ? "Treasure chest! A free upgrade!" : "Upgrade!"} className="!text-center !text-slate-300" />
                  <div className="relative my-2 flex justify-center"><HeroPic className="w-[230px] rounded-2xl shadow-xl ring-4 ring-amber-300" /><div className="absolute -bottom-3 right-6 rounded-3xl bg-slate-900/80 p-2 ring-4 ring-amber-300"><PieceIcon piece={forge.piece} tier={forge.tier} size={96} /></div></div>
                  <div className="text-[20px] font-extrabold text-amber-200">Etapa {heroNow().n}/10 · {HERO_STAGES[heroNow().n - 1].es}</div>
                  <div className="text-[30px] font-extrabold text-white">{PIECE_BY_ID[forge.piece].emoji} {PIECE_BY_ID[forge.piece].es}</div>
                  <div className="text-[26px] font-extrabold text-amber-300">{MATERIALS[forge.tier - 1].emoji} {MATERIALS[forge.tier - 1].name} <span className="text-[18px] text-slate-300">({forge.tier}/{MAX_TIER})</span></div>
                  <div className="mt-1 text-[22px] font-bold text-emerald-300">{PIECE_BY_ID[forge.piece].perk(forge.tier).es}</div>
                  <Gloss en={PIECE_BY_ID[forge.piece].perk(forge.tier).en} className="!text-center !text-slate-300" />
                  <div className="mt-4"><button className={BTN1} onClick={() => setForge(null)}>¡Genial! ▶</button></div>
                </div>
              </Panel>
            )}
            {settings && (
              <Panel>
                <div className="text-center text-[38px] font-extrabold text-slate-800">Ajustes ⚙️</div>
                <div className="mt-3 text-[24px] font-bold text-slate-600">Ayuda en inglés</div><Gloss en="English help" />
                <div className="mt-1 flex flex-wrap justify-center gap-2">
                  {["Mucho", "Algo", "Poco", "Nada"].map((l, i) => (
                    <button key={l} className={`${btn} ${S().immersion === i ? "bg-emerald-500 text-white" : "bg-white text-slate-700"} !text-[22px]`} onClick={() => { S().immersion = i as 0 | 1 | 2 | 3; commit(); re(); }}>{l}</button>
                  ))}
                </div>
                <div className="mt-4 flex justify-center gap-3">
                  <button className={BTN2} onClick={() => { S().muted = !S().muted; commit(); re(); }}>{S().muted ? "🔇 Sonidos: no" : "🔊 Sonidos: sí"}</button>
                  <button className={BTN2} onClick={() => { S().pad = S().pad === "arrows" ? "stick" : "arrows"; commit(); re(); }}>{S().pad === "arrows" ? "⬆️ Mando: flechas" : "🕹️ Mando: palanca"}</button>
                  <button className={BTN2} onClick={() => { S().slow = !S().slow; setClipRate(S().slow ? 0.8 : 1); commit(); re(); say("Hola"); }}>{S().slow ? "🐢 Voz lenta: sí" : "🐇 Voz lenta: no"}</button>
                </div>
                <div className="mt-4 text-center text-[14px] leading-tight text-slate-500">Pictogramas: ARASAAC (arasaac.org), autor Sergio Palao, propiedad del Gobierno de Aragón — licencia CC BY-NC-SA 4.0. Uso no comercial.</div>
                <div className="mt-4 flex justify-center gap-3">
                  <button className={`${btn} bg-rose-100 text-rose-700 !text-[20px]`} onClick={() => { if (confirm("¿Borrar todo el progreso?")) { resetAll(); resetEngage(); setSettings(false); window.location.reload(); } }}>Borrar progreso</button>
                  <button className={`${BTN2} !text-[22px]`} onClick={() => { setSettings(false); setParent(true); }}>👪 Padres</button>
                  <button className={BTN1} onClick={() => { setSettings(false); hub.current?.setFrozen(false); }}>Listo</button>
                </div>
              </Panel>
            )}
          </div>
        </div>
      </div>
    </div>
  );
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
function HeroPic({ n, who, className, face }: { n?: number; who?: "boy" | "girl"; className?: string; face?: boolean }) {
  const cur = heroNow();
  const nn = n ?? cur.n, ww = who ?? cur.who;
  const [bad, setBad] = useState(false);
  if (bad) return face ? <span className="text-[34px]">🛡️</span> : <Preview size={230} />;
  const src = `${heroBase()}${ww === "girl" ? "girl/" : ""}stage-${nn}.webp`;
  if (face) return <span className={`block overflow-hidden ${className ?? ""}`}><img alt={HERO_STAGES[nn - 1].en} src={src} className="h-full w-full object-cover" style={{ transform: "scale(2.5)", transformOrigin: "50% 21%" }} onError={() => setBad(true)} /></span>;
  return <img alt={HERO_STAGES[nn - 1].en} className={className} src={src} onError={() => setBad(true)} />;
}

function Pill({ children }: { children: ReactNode }) {
  return <div className="rounded-full bg-white/85 px-4 py-1 text-[26px] font-extrabold text-slate-700 shadow">{children}</div>;
}
function Panel({ children, dark }: { children: ReactNode; dark?: boolean }) {
  return (
    <div className="pointer-events-auto absolute inset-0 flex items-center justify-center bg-slate-900/45 p-5">
      <div className={`w-full rounded-[32px] p-6 shadow-2xl ${dark ? "bg-indigo-900/95" : "bg-white/96"}`}>{children}</div>
    </div>
  );
}

function Camino({ onClose, say }: { onClose: () => void; say: (t: string) => void }) {
  const rows = ladder();
  const cur = currentUnit();
  const weak = weakWords(8);
  const unlocked = unlockedCount();
  const firstIdx = (id: string) => ALL_WORDS.findIndex((w) => w.u === id);
  return (
    <div className="pointer-events-auto absolute inset-0 overflow-y-auto bg-slate-900/55 p-4">
      <div className="mx-auto rounded-[32px] bg-white/97 p-5 shadow-2xl">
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
        <div className="mt-4 space-y-2">
          {rows.map(({ unit, done, total }) => {
            const open = firstIdx(unit.id) < unlocked;
            return (
              <div key={unit.id} className={`rounded-2xl p-3 ${unit.id === cur.id ? "bg-amber-50 ring-2 ring-amber-300" : "bg-slate-50"} ${open ? "" : "opacity-50"}`}>
                <div className="flex items-center gap-2">
                  <div className="rounded-lg bg-slate-700 px-2 text-[18px] font-extrabold text-white">{unit.cefr}</div>
                  <div className="min-w-0 flex-1 truncate text-[24px] font-bold text-slate-800">{open ? "" : "🔒 "}{unit.title}</div>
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
            <button key={w.id} className="rounded-full bg-rose-100 px-3 py-1 text-[22px] font-bold text-rose-800" onClick={() => say(w.es)}>
              <Pic e={w.emoji} px={22} /> {w.es} <span data-en className="text-[16px] font-medium opacity-70">{w.en}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 flex justify-center"><button className={BTN1} onClick={onClose}>Listo</button></div>
      </div>
    </div>
  );
}

function Title({ onStart, re }: { onStart: () => void; re: () => void }) {
  const s = S();
  return (
    <div className="pointer-events-auto absolute inset-0">
      <div className="mt-10 text-center">
        <div className="text-[84px] font-black leading-none text-white drop-shadow-[0_6px_0_rgba(30,50,120,.7)]">Palabra</div>
        <div className="mt-1 text-[34px] font-extrabold text-amber-200 drop-shadow-[0_3px_0_rgba(30,50,120,.7)]">El Camino del Peregrino</div>
        <div className="text-[22px] font-semibold text-white/90">Aprende español jugando</div>
      </div>
      <div className="absolute inset-x-0 bottom-6 px-6 text-center">
        <div className="mb-2 text-[26px] font-extrabold text-white drop-shadow">¿Quién eres?</div>
        <div className="flex justify-center gap-3">
          {(["boy", "girl"] as const).map((g) => (
            <button key={g} className={`${btn} ${s.gender === g ? "bg-emerald-500 text-white" : "bg-white text-slate-700"}`} onClick={() => { s.gender = g; commit(); re(); say(g === "boy" ? T.boy : T.girl); }}>
              {g === "boy" ? "🧒 Soy un niño" : "👧 Soy una niña"}
            </button>
          ))}
        </div>
        <div className="mt-4 flex justify-center gap-3">
          {SKINS.map((c, i) => (
            <button key={c} aria-label={`Color ${i + 1}`} className={`h-14 w-14 rounded-full border-4 shadow ${s.skin === i ? "border-emerald-400 scale-110" : "border-white"}`} style={{ background: c }} onClick={() => { s.skin = i; commit(); re(); }} />
          ))}
        </div>
        <div className="mt-5">
          <button disabled={!s.gender} className={`${BTN1} disabled:opacity-40`} onClick={onStart}>¡Empezar el camino! ▶</button>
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
      className={`pointer-events-auto absolute select-none rounded-full bg-white/25 ring-4 ring-white/60 backdrop-blur-[1px] ${className}`}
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

function Preview({ size = 280 }: { size?: number }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!;
    const g = c.getContext("2d")!;
    let raf = 0, t = 0;
    const loop = () => {
      t += 0.016;
      const s = S();
      g.setTransform(1, 0, 0, 1, 0, 0);
      g.clearRect(0, 0, c.width, c.height);
      g.scale(c.width / 300, c.height / 300);
      g.fillStyle = "#cfeaff";
      g.fillRect(0, 0, 300, 300);
      backdrop(g, 300, 300, "meadow", t);
      person(g, 150, 288, 1.78, pilgrimLook(s.gender, s.skin, s.stage, (s.gear ?? {}) as Record<string, number>), t, { glow: s.stage >= 1 });
      raf = requestAnimationFrame(loop);
    };
    loop();
    return () => cancelAnimationFrame(raf);
  }, []);
  return <canvas ref={ref} width={size} height={size} className="mx-auto rounded-3xl shadow-inner" style={{ width: size, height: size }} />;
}

function Armory({ onClose, re, onForge }: { onClose: () => void; re: () => void; onForge: (piece: Gear, tier: number) => void }) {
  const s = S();
  const p = perks();
  const set = setBonus();
  return (
    <div className="pointer-events-auto absolute inset-0 overflow-y-auto bg-slate-900/55 p-4">
      <div className="mx-auto rounded-[32px] bg-white/97 p-5 shadow-2xl">
        <div className="flex items-center gap-3">
          <div className="text-[34px] font-extrabold text-slate-800">🛡️ La Armadura de Dios</div>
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
        {s.stage < 1 && <div className="mt-2 rounded-2xl bg-amber-100 p-3 text-[22px] font-bold text-amber-800">Primero llega a la Cruz. 🧎 <Gloss en="First reach the Cross." /></div>}
        <div className="mt-3 flex flex-col gap-2">
          {PIECES.map((d) => {
            const tier = tierOf(d.id), c = check(d.id), next = tier + 1;
            const pct = c.need ? Math.min(100, Math.round((c.have / c.need) * 100)) : 100;
            return (
              <div key={d.id} className={`rounded-2xl p-3 ${c.ok ? "bg-amber-50 ring-4 ring-amber-300" : "bg-slate-100"}`}>
                <button className="flex w-full items-center gap-3 text-left" onClick={() => say(tier ? pieceLine(d.es, MATERIALS[tier - 1].es) : d.es)}>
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
    </div>
  );
}
