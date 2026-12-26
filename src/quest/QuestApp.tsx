/** @jsxImportSource ~/quest/paint */
import { Ask, Fit } from "./Fit";
import { silenced } from "./heard";
import { useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DH, DW, Engine, Session, sfx, type Dir, type Hud, type Prompt, type Result } from "./engine";
import { artPic } from "./art";
import { TitleScene } from "./hub";
import { Card } from "./Card";
import { GLASS_CSS, fitGlass, fullView, uiView } from "./full";
import { MapScene, PALACE_STOP } from "./map";
import { countWin, nextLevel, nextStep, shows, winsAt, type Next } from "./loop";
import { Guards } from "./Guards";
import { paintHero, POSES, warmHero } from "./hero";
import { ResultPage, type Door } from "./ResultPage";
import { Aside, cityAct, crossAct, Go, Row, Says, StagePage, Tag, withAct } from "./StagePage";
import { landOf } from "./roadart";
import { WorldMap, Wins } from "./WorldMap";
import { LEVELS, STATION_VILLAGE, levelBoost, reviewOnly, stationGames, stationLevelKey } from "./kits";
import { STATIONS, STATION_COUNT, roadLevelFor, stationWords } from "./stations";
import { VillageScene } from "./village";
import { LEVELS_PER_WORLD, WORLDS, levelKey, sel } from "./games/platformer";
import { EXAMS, MISSIONS, OFFICIAL, missionLines, type Mission } from "./missions";
import { examInfo } from "./games/exam";
import { VILLAGES, VILLAGE_BY_ID, type VObj, type Village } from "./villageData";
import { GAMES, GAME_BY_ID } from "./games";
import { Armory } from "./Armory";
import { FOODS, inBag, justEaten, type Food } from "./bag";
import { PalaceScene, type Place } from "./palace";
import { Bakery } from "./Bakery";
import { Art, Pic, PieceIcon, Visitor } from "./PicView";
import { ALL_WORDS, BY_ID, BANDS, pictureOf, wordsForVillage, type Word } from "./words";
const SHOOTERS = new Set(["invasores", "selva", "zona", "misiles", "escuadron", "meteoros", "neon", "aviones", "rayo", "campanas", "modulo", "capsulas", "defensor", "tunel", "ciempies"]);
import { T, chestLine, sayAs, touchLine } from "./spoken";
import { Help } from "./Help";
import { armorWord, lessonFor, readyPhrases, type Lesson } from "./lesson";
import { PlayPicture } from "./JourneyPanel";
import { Meet } from "./Meet";
import { say, Told } from "./Told";
import { emoReady } from "./emo";
import { isNew } from "./srs";
import { pieces } from "./gloss";
import { canTravelOn, commit, flushMastery, cefrNow, metCount, currentUnit, ladder, markSeen, rec, record, resetAll, route, S, setNoNew, stageOf, stationProgress, unlockedCount, weakWords, type Gear } from "./store";
import { MATERIALS, MAX_TIER, PIECES, gift, tierOf, upgradable } from "./armor";
import { pilgrimLook, SKINS, platesNow } from "./draw";
import { sound, soundLog } from "./sound";
import { copyNow, stay } from "./keep";
import { HomeButton } from "./HomeApp";
import { music, musicOn, musicState, musicSwitch } from "./music";
import { captions } from "./games/caption";
import { hasClip, speakSpanish, stopSpeaking, setClipRate, warmVoice } from "~/lib/voice";
import { annotateSpeakable, sayTarget } from "./speakable";
import { AlbumPanel, CardBack, ChestReveal, EraseButton, GoldenRibbon, Letter, LeaguePanel, ParentPanel, RestPanel, Toasts, VisitorPanel, limitReached, themedWords, useToasts } from "./EngageUI";
import { beginGame, finishGame, setGames, showGrant, onAnswer } from "./engage/bridge";
import { VIS } from "./engage/lines";
import { visit as dailyVisit } from "./engage/daily";
import { goldenActive, openGrantedChest, type Summary } from "./engage/director";
import { E as engageState, resetEngage, saveEngage, flushEngage } from "./engage/state";
import type { Grant } from "./engage/rewards";
import type { VisitorId } from "./engage/surprise";
import { LIVE_PATHS, loadPaths, pathId, pathOf } from "./paths/link";
import { PathGame } from "./paths/PathGame";

const FRIENDLY = ["parejas", "conecta", "carriles", "piedras", "bandejas"];
type Screen = "boot" | "title" | "hub" | "play" | "result" | "village" | "palace";
/** Several recordings, one after the other. */
const sayAll = ([t, ...rest]: string[]): void => say(t, rest.length ? () => sayAll(rest) : undefined);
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
  const [shop, setShop] = useState<boolean | Gear>(false); // the armory page; a piece = opened with that piece tried on
  const [path, setPath] = useState(false);
  const [settings, setSettings] = useState(false);
  const [picker, setPicker] = useState(false);
  const [prompt, setPrompt] = useState<Prompt | null>(null);
  const [hud, setHud] = useState<Hud | null>(null);
  const [result, setResult] = useState<(Result & { gameId: string; first: boolean; chest?: { es: string; en: string }; said: string }) | null>(null);
  const [forge, setForge] = useState<{ piece: Gear; tier: number; chest?: boolean } | null>(null);
  const [curGame, setCurGame] = useState<string>("");
  const [dpadOn, setDpadOn] = useState(false);
  const [missionsOpen, setMissionsOpen] = useState(false);
  const [worldMap, setWorldMap] = useState(false);
  const [walking, setWalking] = useState(false);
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
  const missionRef = useRef<Mission | null>(null);
  const [vill, setVill] = useState<{ v: Village; last: VObj | null; found: number; total: number } | null>(null);
  const focusRef = useRef<Word[] | null>(null);
  const returnVillage = useRef<string | null>(null);
  const enterVillageRef = useRef<(id: string) => void>(() => {});
  const enterPalaceRef = useRef<(to?: Place) => void>(() => {});
  const toGames = useRef(false);
  const palace = useRef<PalaceScene | null>(null);
  const [bakery, setBakery] = useState(false), [inside, setInside] = useState(false); // inside the palace: he walks by himself up to its gate
  const [fed, setFed] = useState<Food[]>([]); // the food from the palace gives its strength: seen once as the play begins
  useEffect(() => { if (screen !== "play") return; const f = justEaten(); if (!f.length) return; setFed(f); sfx("good"); const t = window.setTimeout(() => setFed([]), 2200); return () => window.clearTimeout(t); }, [screen, pathRun]);

  // ---------------------------------------------------------------- engine
  /** The pilgrim has just reached station i: story beats of the journey. */
  const arrive = useCallback((i: number, announced = false) => {
    atRef.current = i;
    hub.current?.refresh();
    const st = STATIONS[i];
    if (st.id === "cruz" && S().stage < 1) { const sv = S(); sv.stage = Math.max(sv.stage, 1) as 1; commit(); setCross("story"); sayAll([T.cross, T.crossArmor]); re(); }
    else if (i === STATION_COUNT - 1) { setCeleste(true); say(T.celeste); }
    else if (!announced) say(st.es);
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
    setMeet(null);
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
        moving: setWalking,
        station: (i) => { h.setFrozen(true); setStation(i); atRef.current = i; say(STATIONS[i].es); },
        road: (k) => { h.setFrozen(true); setBarrier(k); say(canTravelOn(k) ? T.roadReady : T.roadClosed); if (LIVE_PATHS.has(k)) loadPaths().catch(() => {}); },
        locked: () => say(T.stationLocked),
        palace: () => enterPalaceRef.current(),
      },
      rt,
      pt ? pt.from : Math.min(atRef.current ?? rt, rt),
    );
    hub.current = h;
    e.setScene(fullView(h));
    if (pt) {
      h.centerOn(pt.from); h.setFrozen(true);
      const name = STATIONS[pt.to];
      const announce = name.id !== "cruz" && pt.to < STATION_COUNT - 1;
      let landed = false, heard = !announce, finished = false;
      const finish = () => {
        if (finished || !landed || !heard || h !== hub.current) return;
        finished = true;
        window.clearTimeout(fallback);
        setWalking(false); h.setFrozen(false); arrive(pt.to, announce);
      };
      const spoken = () => { heard = true; finish(); };
      const fallback = window.setTimeout(spoken, 8000); // allow progress even if the network hangs
      h.travelTo(pt.to, () => { landed = true; setWalking(true); finish(); });
      if (announce) say(name.es, spoken);
    } else { setWalking(false); h.centerOn(h.at); }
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
    lost.current = r.win ? null : id;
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
    const lvl = id === "aventura" ? sel.world * LEVELS_PER_WORLD + sel.level + 1 : (pathOf(id) ?? (lr?.level ?? 1) - 1) + 1;
    const fin = finishGame({ game: id, level: lvl, win: r.win, stars: r.stars, score: r.score, goal: r.goal, progress: r.progress });
    setSummary(fin.summary);
    const chests = fin.summary.rewards.filter((g): g is Extract<Grant, { type: "chest" }> => g.type === "chest");   // first-clear / personal-best / full camp bar (each opened with the cue-then-reveal screen)
    if (chests.length) {
      engageState().pendingChests = chests;
      flushEngage();
      setChestQ(chests);
    }
    commit();
    const m = missionRef.current, said = m?.official ? (r.win ? T.examPass : T.examFail) : (r.win ? "¡Excelente!" : "¡Casi!");
    setResult({ ...r, gameId: id, first, chest, said });
    setScreen("result");
    setPrompt(null);
    setDpadOn(false);
    if (m) {
      const ms = (s.mstars ??= {});
      ms[m.id] = Math.max(ms[m.id] ?? 0, r.stars);
      if (m.official) {
        if (r.win) { const ex = (s.exams ??= []); if (!ex.includes(m.exam!)) { ex.push(m.exam!); s.coins += 50; } } commit(); say(said);
        return;
      }
      commit();
    }
    say(chests.length ? T.chestFound : said);
  }, []);

  /** THE STANDARD MEETING before every game, level and road (lesson.ts, Meet.tsx): new words and orders first, each with its picture, then the play. */
  /** The "?" of the games (playHelp.ts): the game whose help page is open. */
  const [asking, setAsking] = useState<string | null>(null);
  useEffect(() => { const on = () => setAsking(document.body.dataset.palHelp ? (eng.current?.session?.def.id ?? null) : null); window.addEventListener("palabra:help", on); return () => window.removeEventListener("palabra:help", on); }, []);
  const [meet, setMeet] = useState<{ lesson: Lesson; go: () => void; exit?: () => void; game?: string } | null>(null);
  // The music follows the player: one piece for each kind of place (music.ts).
  const place = screen === "boot" || screen === "title" ? "map" : pathRun ? `road:${pathRun.k}` : cross ? "cross" : celeste ? "city" : worldMap ? "game:aventura" : meet?.game ? `game:${meet.game}` : screen === "play" || screen === "result" ? `game:${curGame}` : screen === "palace" || shop || forge ? "palace" : screen === "village" ? "village" : "map";
  useEffect(() => { music(place); }, [place]);
  useEffect(() => { if (screen === "result") stay(); }, [screen]); // there is something to lose now
  const lost = useRef<string | null>(null); // the game he has just lost: the words that beat him are shown once more
  const startGame = useCallback((id: string, focus?: Word[], mission?: Mission, level = 1, told = false) => {
    const e = eng.current, def = GAME_BY_ID[id];
    if (!e || !def) return;
    if (id === "frases") readyPhrases();
    const lesson = told || (id === "aventura" && !levelPicked.current) ? null : lessonFor(id, { focus: focus ?? focusRef.current, lost: lost.current === id });
    if (lesson) {
      setDialog(null); setPicker(false); setResult(null);
      if (lesson.how.length) { S().told = { ...S().told, [id]: (S().told?.[id] ?? 0) + 1 }; commit(); }
      setMeet({ lesson, game: id, go: () => startGame(id, focus, mission, level, true) });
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

  /** A game of a stop, at a level. */
  const playAt = useCallback((i: number, game: string, level: number) => {
    const st = STATIONS[i];
    stopSpeaking(); setStation(null); setBarrier(null); roadRef.current = null; missionRef.current = null; focusRef.current = null;
    levelRef.current = { station: i, game, level };
    setNoNew(reviewOnly(st));
    if (game === "aventura") { sel.world = Math.min(WORLDS.length - 1, Math.floor((level - 1) / LEVELS_PER_WORLD)); sel.level = (level - 1) % LEVELS_PER_WORLD; levelPicked.current = true; startGame(game, undefined, undefined, level); }
    else startGame(game, undefined, undefined, Math.min(LEVELS, level + levelBoost(st)));
  }, [startGame]);

  /** The road between two stations IS a level: a side-scrolling run through the pilgrim's platformer world. */
  const startPath = useCallback((k: number, met = false) => {
    const e = eng.current;
    if (!e) return;
    const lesson = met ? null : lessonFor(pathId(k), { road: k });
    if (lesson) {
      roadRef.current = k; setBarrier(null); setDialog(null); setPicker(false); setResult(null);
      loadPaths().catch(() => {});
      // The first lesson reserves the order slots for controls. After they're learned,
      // ask the engine once for the normal road lesson, just as on a return visit.
      setMeet({ lesson, go: () => startPath(k, !lesson.basics.length || !S().basics) });
      return;
    }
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
    if (i < 0 || i >= STATION_COUNT || i > route() + (run && canTravelOn(route()) ? 1 : 0)) return;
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
      touch: (o, first, found, total) => {
        setVill({ v, last: o, found, total });
        const done = first && found === total && !S().vdone?.includes(v.id);
        say(touchLine(o.es, o.say), () => { if (done && e.scene === sc) say(T.villageDone); });
      },
      complete: () => {
        const s = S();
        const done = (s.vdone ??= []);
        if (!done.includes(v.id)) { done.push(v.id); s.coins += 8; sc.fx.confetti(720); sc.fx.popup(360, 520, "+8 🪙", "#ffd93d"); commit(); re(); }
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

  /** THE PALACE BEAUTIFUL: the hero comes to the gate between the lions and walks through the hall; `to` = he goes straight to one place (the armory, when the armor page sent him). */
  const enterPalace = useCallback((to?: Place) => {
    const e = eng.current;
    if (!e) return;
    focusRef.current = null; missionRef.current = null; roadRef.current = null;
    e.session = null; e.swipe = false;
    const first = !S().palace;
    setInside(!first && !!to);
    const sc: PalaceScene = new PalaceScene({
      say, inside: () => {
        setInside(true);
        if (first) { S().palace = 1; commit(); if (to) sc.goTo(to); }
      },
      open: (id) => {
        if (id === "exit") { stopSpeaking(); goHub(); return; }
        if (id === "view") { say(T.viewP); return; }
        sc.setFrozen(true);
        if (id === "forge") { say(T.armorP); setShop(upgradable()[0] ?? true); } else if (id === "food") { say(T.supperP); setBakery(true); } else { say(T.studyP); setAlbum(true); }
      },
    }, first ? undefined : to, first);
    sc.held = (d: Dir) => e.held(d);
    palace.current = sc;
    e.setScene(fullView(sc));
    setScreen("palace");
    setStation(null); setBarrier(null); setWorld(false); setMeet(null); setDialog(null); setPrompt(null); setHud(null); setResult(null); setPicker(false); setPathRun(null);
    setDpadOn(true);
    say(T.palaceP);
  }, [goHub]);
  enterPalaceRef.current = enterPalace;

  useEffect(() => {
    setClipRate(S().slow ? 0.8 : 1);
    emoReady(); // our own small paintings in place of the phone's emoji: on their way before the first screen
    warmVoice(); // loads the pre-generated voice-clip manifest (and arms the device-voice fallback)
    const e = new Engine(cv.current!);
    eng.current = e;
    e.setScale(0.6);
    e.start();
    const pending = engageState().pendingChests;
    if (S().gender && Array.isArray(pending) && pending.length) {
      setChestQ(pending); setScreen("result");
    } else if (S().gender) goHub();
    else { e.setScene(fullView(new TitleScene())); setScreen("title"); }
    (window as unknown as { __quest: unknown }).__quest = {
      music: musicState, copyNow: () => { commit(); flushMastery(); return copyNow(); }, play: (id: string, focus?: Word[], mission?: Mission, level?: number) => startGame(id, focus, mission, level, true), launch: startGame, hub: goHub, engine: e,
      session: () => e.session, solve: () => (e.session?.scene ?? e.scene)?.solve?.(), save: S,
      scene: () => e.scene, games: GAMES.map((g) => g.id), silenced: () => [...silenced], captions, tell: say, gear: giveGear, fresh: (at: number) => { resetAll(); resetEngage(); Object.assign(S(), { gender: "boy", route: at, cross: true, basics: at ? 1 : 0 }); for (let i = 0; i < at; i++) for (const w of stationWords(i)) { record(w.id, true); record(w.id, true); } commit(); }, known: (id: string) => !isNew(rec(id)), met: (line: string) => pieces(line).map((p) => [p.es, p.word ? (isNew(rec(p.word.id)) ? 0 : 1) : 2]), plates: platesNow, sounds: soundLog, words: ALL_WORDS, ready: () => e.ready,
      arrive: (i: number) => arrive(i), learn: (i: number) => { for (const w of stationWords(i)) { record(w.id, true); record(w.id, true); } hub.current?.refresh(); }, villages: VILLAGES, stations: STATIONS, route: () => route(), openStation: (i: number) => { hub.current?.setFrozen(true); setStation(i); atRef.current = i; }, travel: (k: number) => { startRoad(k); },
      pickLevel: (w: number, n: number, focus?: Word[], told = true) => { sel.world = w; sel.level = n; levelPicked.current = true; setWorldMap(false); startGame("aventura", focus, undefined, w * LEVELS_PER_WORLD + n + 1, told); },
      unlockAll: () => { ALL_WORDS.forEach((w) => { for (let i = 0; i < 3; i++) record(w.id, true); }); S().route = 40; hub.current?.setRoute(40); },
      engage: (k: string, v?: string) => {   // QA hook (scripts/ui-audit.cjs): open each engagement screen
        if (k === "album") setAlbum(true); else if (k === "league") setLeague(true); else if (k === "parent") setParent(true); else if (k === "rest") setRest(true);
        else if (k === "village") enterVillage(v ?? VILLAGES[0].id); else if (k === "nochest") setChestQ([]); else if (k === "shop") setShop((v as Gear) ?? true); else if (k === "palace") { enterPalaceRef.current(v as Place); if (!v) palace.current?.skip(); } else if (k === "gate") { S().palace = undefined; enterPalaceRef.current(); } else if (k === "bakery") setBakery(true); else if (k === "camino") setPath(true); else if (k === "missions") setMissionsOpen(true); else if (k === "settings") setSettings(true); else if (k === "picker") setPicker(true);
        else if (k === "forge") setForge({ piece: PIECES[0].id, tier: 2 }); else if (k === "cross") setCross("story"); else if (k === "celeste") setCeleste(true); else if (k === "barrier") setBarrier(0);
        else if (k === "world") setWorld(true); else if (k === "teach") { const l = lessonFor("parejas"); if (l) setMeet({ lesson: l, go: () => {} }); }
        else if (k === "letter") setLetter(true); else if (k === "daily") setDaily({ days: 3, coins: 20, chest: true, rested: true, weeks: 3, weekReset: false });
        else if (k === "chest") { setScreen("result"); setChestQ([{ type: "chest", kind: v === "camp" ? "camp" : "milestone", reason: "qa" }]); }
        else if (k === "card") showGrant([{ type: "card", id: v ?? "casa", dup: false, rarity: "golden" } as never]);
        else if (k === "visitor") { setScreen("result"); setVisitor((v ?? "mercader") as VisitorId); setVisitorOpen(true); }
      },
      road: (k: number) => startRoad(k), path: (k: number, met = true) => startPath(k, met), closeAll: () => { setMeet(null); setSettings(false); setShop(false); setBakery(false); palace.current?.setFrozen(false); setPath(false); setMissionsOpen(false); setForge(null); setDaily(null); setBarrier(null); setCross(null); setCeleste(false); setDialog(null); setWorldMap(false); setResult(null); setPicker(false); setAlbum(false); setLeague(false); setParent(false); setRest(false); setChestQ([]); setVisitorOpen(false); setLetter(false); hub.current?.setFrozen(false); }, uiLines: () => (box.current ? [...new Set(annotateSpeakable(box.current))] : []), hasClip, lesson: (g: string) => startGame(g), setRoute: (r: number) => { S().route = r; hub.current?.setRoute(r); },
    };
    return () => { e.stop(); eng.current = null; };
  }, [goHub, startGame]);

  // Every button of the app's own screens clicks under the finger (games and roads have their own sounds).
  useEffect(() => {
    const click = (e: Event) => { const b = (e.target as Element | null)?.closest?.("button"); if (!b || screenRef.current === "play" || b.closest("[data-path],[data-meet]")) return; sound(b.matches("[data-close]") ? "close" : "tap", { vol: 0.5 }); };
    window.addEventListener("pointerdown", click, { capture: true, passive: true }); return () => window.removeEventListener("pointerdown", click, { capture: true });
  }, []);
  // EVERYTHING YOU CAN READ, YOU CAN HEAR: mark every visible Spanish text (tap = speak). See speakable.ts.
  useEffect(() => { if (box.current) annotateSpeakable(box.current); });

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
    if (s.stage >= 1 && can.length) { const p = can[Math.floor(Math.random() * can.length)], tier = gift(p.id); const give = () => { setMeet(null); setForge({ piece: p.id, tier, chest: true }); say(chestLine(p.es, MATERIALS[tier - 1].es)); }, w = armorWord(p.id);
      if (w && stageOf(w.id) === 0) setMeet({ lesson: { id: "forge", basics: [], items: [w], again: false, how: [] }, go: give, exit: give }); else give(); }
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
  useEffect(() => { if (picker) speakSpanish("¿Otro juego?"); }, [picker]);
  const suggestions = GAMES.filter((g) => g.id !== curGame)
    .sort((a, b) => (s.last[a.id] ?? 0) - (s.last[b.id] ?? 0))
    .slice(0, 4);
  const onPath = screen === "play" && pathRun;
  const showHubControls = screen === "hub" && !walking && station == null && barrier == null && !shop && !path && !missionsOpen &&
    !settings && !cross && !celeste && !meet && !daily && !world && !worldMap && !album && !parent && !league && !rest && !picker && !letter;
  // An early Play tap belongs to this page only, even if the player backs out mid-name.
  const naming = useRef<{ play?: () => void } | null>(null);
  const nameWorld = (text: string) => {
    if (naming.current) return;
    const cue: { play?: () => void } = {};
    naming.current = cue;
    say(text, () => {
      if (naming.current !== cue) return;
      naming.current = null;
      cue.play?.();
    });
  };
  const chooseLevel = (wi: number, ni: number) => {
    const play = () => {
      sel.world = wi; sel.level = ni; levelPicked.current = true;
      setWorldMap(false); setNoNew(false); stopSpeaking(); startGame("aventura");
    };
    if (naming.current) naming.current.play ??= play;
    else play();
  };
  const levelCount = WORLDS.length * LEVELS_PER_WORLD;
  let nextAdventureLevel = 0;
  while (worldMap && nextAdventureLevel < levelCount - 1 && (S().lv?.[levelKey(Math.floor(nextAdventureLevel / LEVELS_PER_WORLD), nextAdventureLevel % LEVELS_PER_WORLD)] ?? 0) > 0) nextAdventureLevel++;
  useLayoutEffect(() => {
    if (worldMap) box.current?.querySelector("[data-adventure] .pal-next")?.closest("section")?.scrollIntoView({ block: "center" });
  }, [worldMap, wide, nextAdventureLevel]);
  const journeyPlay = (close: () => void) => {
    const n = nextStep();
    return <PlayPicture image={<Art n={n.kind === "game" ? `icon-${n.game}` : n.kind === "end" ? "pbcastle" : "gateopen"} px={90} />}
      onGo={() => { close(); if (n.kind === "end") goHub(); else doNext(n); }} />;
  };
  const exitGame = () => { stopSpeaking(); goHub(); };

  return (
    <div ref={box} onClick={(e) => { const t = sayTarget(e.target); if (t) say(t); }} className="fixed inset-0 flex items-center justify-center overflow-hidden bg-gradient-to-b from-sky-900 via-indigo-900 to-slate-900 select-none touch-none">
      <style>{GLASS_CSS}</style>
      {/* a path fills the whole screen; the board above it only carries messages meanwhile */}
      {/* AVENTURA, choose a level: real pixels, so every button is thumb-size upright and sideways. A world says its name when touched. */}
      {worldMap && (
        <div data-page data-adventure className="absolute inset-0 z-40 flex flex-col bg-gradient-to-b from-sky-900 to-indigo-950">
            <div className="mx-auto flex w-full max-w-[704px] items-center gap-3 px-3 py-2">
              <button aria-label="Volver" className="h-[48px] w-[48px] shrink-0 rounded-2xl bg-white text-[22px] font-extrabold text-slate-800 shadow active:scale-95" onClick={() => { naming.current = null; stopSpeaking(); setWorldMap(false); hub.current?.setFrozen(false); if (screenRef.current === "result") goHub(); }}>✕</button>
              <button className="min-h-[48px] flex-1 text-left text-[22px] font-black leading-tight text-white" data-line="Aventura del Peregrino" onClick={() => nameWorld("Aventura del Peregrino")}>Aventura del Peregrino</button>
            </div>
            <div className="touch-pan-y overflow-y-auto px-3 pb-6">
            <div className="mx-auto grid max-w-[680px] gap-3 landscape:grid-cols-2">
              {WORLDS.map((w, wi) => {
                const prevDone = (wi === 0) || (S().lv?.[levelKey(wi - 1, LEVELS_PER_WORLD - 1)] ?? 0) > 0;
                return (
                  <section key={w.id} className={`relative isolate overflow-hidden rounded-3xl border border-white/25 bg-sky-800 p-3 shadow-lg ${prevDone ? "" : "opacity-75"}`}>
                    <img alt="" src={`${(window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/"}bg/${w.id}.webp`} className="absolute inset-0 -z-10 h-full w-full object-cover" />
                    <button className="mb-10 flex min-h-[44px] items-center gap-2 rounded-full bg-indigo-950/80 px-3 text-[19px] font-extrabold text-white active:scale-95" data-line={w.es} onClick={() => nameWorld(w.es)}><Art n="r-speaker" px={28} />{w.es}</button>
                    <div className="grid grid-cols-4 gap-2">
                      {Array.from({ length: LEVELS_PER_WORLD }).map((_, ni) => {
                        const st = S().lv?.[levelKey(wi, ni)] ?? 0;
                        const open = prevDone && (ni === 0 || (S().lv?.[levelKey(wi, ni - 1)] ?? 0) > 0);
                        const index = wi * LEVELS_PER_WORLD + ni, next = index === nextAdventureLevel;
                        return (
                          <button key={ni} data-adventure-level={index} disabled={!open} className={`flex min-h-[64px] flex-col items-center justify-center rounded-2xl font-black shadow active:scale-95 ${next ? "pal-next bg-emerald-700 text-white ring-4 ring-amber-200" : open ? "bg-white text-indigo-950" : "bg-indigo-950/75 text-sky-100"}`} onClick={() => chooseLevel(wi, ni)}>
                            <span className="text-[20px] leading-tight">{wi + 1}-{ni + 1}</span>
                            {!open ? <Art n="mdlock" px={24} /> : st ? <span className={`text-[16px] leading-tight ${next ? "text-amber-200" : "text-amber-700"}`}>{"★".repeat(st) + "☆".repeat(3 - st)}</span> : <span className="text-[20px] leading-tight text-amber-200">▶</span>}
                          </button>
                        );
                      })}
                    </div>
                  </section>
                );
              })}
            </div>
          </div>
        </div>
      )}
      {/* HOW TO PLAY, heard before the first plays: fills the whole phone, upright and sideways */}
      {meet && <Meet key={meet.lesson.id + meet.lesson.items.map((w) => w.id).join()} lesson={meet.lesson} onExit={() => { setMeet(null); (meet.exit ?? goHub)(); }}
        onMet={(w) => {
          if (stageOf(w.id) === 0) {
            markSeen(w.id);
            if (!/^ord-/.test(w.id) && !(/[ ]/.test(w.es) && /^ph-/.test(w.id))) onAnswer(w.id, true, { game: meet.lesson.id, meet: true });
          }
          commit();
        }}
        onDone={() => { setMeet(null); meet.go(); }} />}
      {asking && screen === "play" && <Help id={asking} onDone={() => { delete document.body.dataset.palHelp; setAsking(null); }} />}
      <Told key={shop || forge ? "gear" : "road"} quiet={screen === "play" || !!onPath || !!meet} />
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
            {screen === "title" && <Title onStart={() => { S().stage = 0; commit(); startRoad(0); }} />}

            {/* ------------------------------------------------ VILLAGE */}
            {screen === "village" && vill && (
              <>
                {S().pad !== "arrows" && <StickPad eng={eng} rep={false} />}
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                  <button aria-label="Salir de la aldea" className={`${BTN2} !px-4 !py-2 !text-[26px]`} onClick={() => { stopSpeaking(); say(T.villageLeave); goHub(vill.v.id); }}>🛤️ Salir</button>
                  <div className="hidden [[data-wide]_&]:block [[data-wide]_&]:flex-1" />
                  <Pill>🔍 {vill.found}/{vill.total}</Pill>
                  <Fit text={vill.v.title.es} max={26} min={18} className="min-w-0 flex-1 text-right font-extrabold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.7)]" />
                </div>
                <div className="pointer-events-auto absolute inset-x-3 top-[112px] rounded-[26px] bg-white/95 p-3 shadow-xl [[data-wide]_&]:left-auto [[data-wide]_&]:w-[400px]">
                  {vill.last ? (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="text-[56px] leading-none">{pictureOf(vill.last.es, vill.last.emoji) ? <Pic e={pictureOf(vill.last.es, vill.last.emoji)} px={64} /> : "✨"}</div>
                        <div className="min-w-0 flex-1"><Fit own text={vill.last.es} max={38} className="font-extrabold leading-tight text-slate-800" /><Gloss en={vill.last.en} /></div>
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
                    <button className={`${vill.found === vill.total ? BTN1 + " pal-next" : BTN2} !px-4 !py-2 !text-[22px]`} onClick={() => { setNoNew(false); const g = FRIENDLY[Math.floor(Math.random() * FRIENDLY.length)]; startGame(g, wordsForVillage(vill.v.id)); }}>🎮 Jugar con estas palabras</button>
                  </div>
                </div>
              </>
            )}

            {/* ------------------------------------------------ PALACE BEAUTIFUL */}
            {screen === "palace" && !shop && !bakery && !album && (
              <>
                {inside && S().pad !== "arrows" && <StickPad eng={eng} rep={false} />}
                <div className="absolute left-3 right-3 top-3 flex items-center gap-3">
                  <button aria-label="El mapa" className={`${BTN2} !rounded-full !p-2 !text-[40px] ring-4 ring-amber-300`} onClick={() => { stopSpeaking(); goHub(); }}>🗺️</button>
                  <Pill>🪙 {s.coins}</Pill>
                  <div className="flex-1" />
                  {(s.bag ?? []).length > 0 && <span className="flex items-center gap-1 rounded-full bg-white/90 px-3 py-1 text-[34px] shadow"><Art n="mkbasket" px={54} e="🧺" />{FOODS.filter((f) => inBag(f.id)).map((f) => <span key={f.id}>{f.icon}</span>)}</span>}
                  {inside && <button aria-label="Armadura" className={`${BTN2} relative !rounded-full grid place-items-center !p-1 ring-2 ring-amber-300`} onClick={() => { palace.current?.goTo("forge"); }}><HeroPic face className="h-[72px] w-[72px] rounded-full" /></button>}
                </div>
              </>
            )}

            {/* ------------------------------------------------ HUB HUD */}
            {showHubControls && (
              <Joystick size={132} className="bottom-[78px] left-3" onChange={(x, y) => hub.current?.setStick(wide ? -x : y)} />
            )}
            {showHubControls && (
              <>
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                  <Pill>🪙 {s.coins}</Pill>
                  <button aria-label="Mi camino" className="pointer-events-auto min-h-[88px] rounded-3xl bg-white/85 px-4 py-1 text-[26px] font-extrabold text-slate-700 shadow active:translate-y-[2px]" onClick={() => { setPath(true); hub.current?.setFrozen(true); say(T.path); }}>
                    🎓 {cefrNow().cefr} · 📚 {metCount()}
                  </button>
                  <div className="flex-1" />
                  {shows("missions") && <button aria-label="Misiones" className={`${BTN2} !px-4 !py-2 !text-[30px]`} onClick={() => { setMissionsOpen(true); hub.current?.setFrozen(true); say(T.missions); }}>🎯</button>}
                  <button aria-label="Armadura" className={`${BTN2} relative !rounded-full grid place-items-center !p-1 !text-[30px] ${upgradable().length ? "animate-pulse ring-4 ring-amber-300" : "ring-2 ring-amber-300"}`} onClick={() => { setShop(true); hub.current?.setFrozen(true); say(T.armor); }}><HeroPic face className="h-[72px] w-[72px] rounded-full" />{upgradable().length ? <span className="absolute -right-1 -top-2 rounded-full bg-amber-400 px-1.5 text-[16px] font-extrabold text-amber-950">⬆</span> : null}</button>
                  <button aria-label="Ajustes" className={`${BTN2} !px-4 !py-2 !text-[30px]`} onClick={() => { setSettings(true); speakSpanish("Ajustes"); hub.current?.setFrozen(true); }}>⚙️</button>
                </div>
                <div className="absolute right-3 top-[116px] flex flex-col gap-3 [[data-wide]_&]:right-[312px] [[data-wide]_&]:top-3 [[data-wide]_&]:flex-row-reverse [[data-wide]_&]:items-center">
                  {shows("map") && <button aria-label="El mapa" className={`${BTN2} !rounded-full !p-2 !text-[34px] ring-4 ring-amber-300`} onClick={() => { setWorld(true); hub.current?.setFrozen(true); }}>🗺️</button>}
                  {shows("album") && <button aria-label="Álbum" className={`${BTN2} !rounded-full !p-2 !text-[28px]`} onClick={() => { setAlbum(true); hub.current?.setFrozen(true); say(T.album); }}>📖</button>}
                  {shows("league") && engageState().parent.competition && <button aria-label="Liga" className={`${BTN2} !rounded-full !p-2 !text-[28px]`} onClick={() => { setLeague(true); hub.current?.setFrozen(true); }}>🏆</button>}
                  <div className="rounded-full bg-white/85 px-2 py-1 text-center text-[16px] font-extrabold text-amber-700 shadow" title="millas">🥾 {Math.round(engageState().miles)}</div>
                  {engageState().ws.n > 0 && <div className="rounded-full bg-white/85 px-2 py-1 text-center text-[16px] font-extrabold text-red-600 shadow" title="semanas">🔥 {engageState().ws.n}</div>}
                </div>
                <div className="absolute bottom-4 left-[170px] right-3 flex justify-end [[data-wide]_&]:justify-center"><NextButton go={doNext} /></div>
              </>
            )}

            {fed.length > 0 && <div data-fed className="pal-fed pointer-events-none absolute inset-x-0 top-[38%] z-40 flex justify-center gap-4">{fed.map((f) => <div key={f.id} className="flex items-center gap-2 rounded-[30px] bg-white/95 px-5 py-3 text-[64px] font-extrabold text-emerald-700 shadow-2xl ring-8 ring-amber-300">{f.icon}<span className="text-[44px]">+1</span><Art n={f.pic} px={72} /></div>)}</div>}

            {/* ------------------------------------------------ PLAY HUD */}
            {screen === "play" && !pathRun && (
              <>
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2 [[data-wide]_&]:gap-1.5">
                  <button aria-label="Salir" className={`${BTN2} !min-h-0 !min-w-[70px] shrink-0 !px-0 !py-1 !text-[28px]`} onClick={exitGame}>✕</button>
                  {hud && !curGame.startsWith("examen") && (
                    <div className="flex h-[52px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white/80 px-3 text-[26px] font-extrabold text-rose-600 [[data-wide]_&]:gap-0.5 [[data-wide]_&]:px-2 [[data-wide]_&]:text-[23px]">
                      {hud.maxLives > 3 ? <span>❤️{hud.lives}</span> : Array.from({ length: hud.maxLives }).map((_, i) => <span key={i} className={i < hud.lives ? "" : "opacity-25 grayscale"}>❤️</span>)}
                      <Guards key={curGame} shield={hud.shield} revive={hud.revive} className="text-sky-800" />
                    </div>
                  )}
                  {/* the coins, and behind them how far it is to the flag: the plate fills up with every right answer */}
                  <div data-goal className={`relative flex h-[52px] min-w-fit flex-1 items-center overflow-hidden whitespace-nowrap rounded-full px-3 text-[24px] font-extrabold [[data-wide]_&]:px-2 [[data-wide]_&]:text-[21px] ${featuredNow ? "bg-fuchsia-500 text-white" : "bg-white/80 text-amber-800"} ${goldenActive() ? "ring-4 ring-amber-300 shadow-[0_0_18px_#fcd34d]" : ""}`}><span className={`absolute inset-y-0 left-0 transition-all duration-500 ${featuredNow ? "bg-fuchsia-300/50" : "bg-gradient-to-r from-amber-300 to-emerald-300"}`} style={{ width: `${hud?.progress ? 8 + (hud.progress / hud.goal) * 92 : 0}%` }} /><span className="relative flex items-center">{goldenActive() ? "🌟" : "⭐"}{hud?.score ?? 0}{featuredNow && <span className="text-[18px]"> ×2</span>}</span><span className="relative ml-auto pl-2"><Art n="e-flag" px={34} e="🏁" /></span></div>
                </div>
                {prompt && (
                  <div className="pointer-events-auto absolute left-3 right-3 top-[76px] flex items-center gap-3 rounded-3xl bg-white/92 px-4 py-2 shadow-lg">
                    <button aria-label="Escuchar" className="h-[60px] w-[60px] shrink-0 rounded-full bg-teal-500 text-[30px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => { const scene = eng.current?.scene; if (scene?.replay) scene.replay(); else say(prompt.say); }}>🔊</button>
                    {prompt.emoji && <div className="text-[54px] leading-none"><Pic e={prompt.emoji} px={54} /></div>}
                    {(() => { // Spanish on top, its English under it; a sign (♫ ⚡ ◆) stands alone; nothing yet = "listen, then touch"
                      const { es, sub } = prompt, sign = sub && !/[\p{L}\d]/u.test(sub) ? sub : "", spanish = es ?? (sub && sub === prompt.say ? sub : undefined), asked = !sign && sub && sub !== spanish ? sub : undefined, help = S().immersion < 2 ? prompt.en : undefined;
                      if (spanish || asked) return <Ask es={spanish} en={asked ?? help} asked={!!asked} wide={wide} />;
                      if (sign) return <div data-ask className="min-w-0 flex-1 whitespace-nowrap text-[34px] font-extrabold leading-none text-orange-700">{sign}</div>;
                      return <div data-ask className={`min-w-0 flex-1 leading-tight ${wide ? "flex items-center gap-4 overflow-hidden whitespace-nowrap" : ""}`} /* sideways in one row: two rows covered the ✓ strip below */>{!prompt.emoji && <div role="img" aria-label={SHOOTERS.has((eng.current?.session as Session | null)?.def.id ?? "") ? T.shootWord : T.tapWord} className="text-[40px] leading-none">👂&nbsp;<span className="text-slate-400">▸</span>&nbsp;{SHOOTERS.has((eng.current?.session as Session | null)?.def.id ?? "") ? "🎯" : "👆"}</div>}<Gloss en={prompt.en} /></div>;
                    })()}
                    <button aria-label="Pista" disabled={!hud || hud.hints <= 0} className="h-[60px] shrink-0 rounded-2xl bg-amber-300 px-3 text-[26px] font-extrabold text-amber-900 shadow-[0_4px_0_#b7791f] active:translate-y-[2px] disabled:opacity-35" onClick={() => (eng.current?.session as Session | null)?.useHint()}>💡{hud ? hud.hints : 0}</button>
                  </div>
                )}
                {dpadOn && (S().pad === "arrows" ? (curGame === "aventura" ? <PlatformPad eng={eng} /> : <DPad eng={eng} rep={!!GAME_BY_ID[curGame]?.repeat} />) : curGame === "aventura" ? <PlatformStick eng={eng} /> : <StickPad eng={eng} rep={!!GAME_BY_ID[curGame]?.repeat} />)}
              </>
            )}

            {/* ------------------------------------------------ RESULT */}
            {screen === "play" && !onPath && <Toasts items={toasts} />}
            {screen === "play" && <GoldenRibbon />}
            {album && <AlbumPanel route={route()} say={say} onClose={() => { setAlbum(false); hub.current?.setFrozen(false); palace.current?.setFrozen(false); }} />}
            {league && <LeaguePanel wide={wide} hero={() => <HeroPic face className="h-full w-full rounded-full ring-4 ring-amber-300" />} play={journeyPlay(() => setLeague(false))} say={say} onClose={() => { setLeague(false); hub.current?.setFrozen(false); }} />}
            {parent && <ParentPanel onClose={() => { setParent(false); hub.current?.setFrozen(false); }} />}
            {rest && <RestPanel onParent={() => { setRest(false); setParent(true); }} onClose={() => setRest(false)} />}
            {screen === "result" && chestQ.length > 0 && !meet && !forge && (
              <ChestReveal key={chestQ.length} grant={chestQ[0]} revealed={engageState().revealed}
                onOpen={() => {
                  const state = engageState();
                  const contents = state.revealed = openGrantedChest(chestQ[0]);
                  flushEngage();
                  const card = contents.find((g) => g.type === "card");
                  const word = card && BY_ID[card.id];
                  if (word) speakSpanish(word.es);
                  else say(T.chestOpen);
                  return contents;
                }}
                onClose={(contents) => {
                  const state = engageState(), remaining = chestQ.slice(1);
                  delete state.revealed;
                  state.pendingChests = remaining;
                  setChestQ(remaining);
                  if (!remaining.length && !result) goHub();
                  if (contents.some((g) => g.type === "gear")) giveGear();
                  else if (remaining.length) say(T.chestFound);
                  else if (result) say(result.said);
                  flushEngage();
                }} />
            )}
            {screen === "result" && chestQ.length === 0 && visitorOpen && visitor && (
              <VisitorPanel id={visitor} say={say} onClose={() => setVisitorOpen(false)} onGo={() => visitorGo(visitor)} />
            )}
            {letter && <Letter onClose={() => setLetter(false)} />}
            {screen === "result" && result && !chestQ.length && !visitorOpen && !letter && !meet && !forge && !picker && !shop && (() => {
              const onRoad = roadRef.current != null, adv = result.gameId === "aventura" && !onRoad, again = () => { const k = pathOf(result.gameId); if (k != null) startPath(k); else startGame(result.gameId, undefined, undefined, eng.current?.session?.level ?? 1); };
              const next = result.win && !onRoad && !missionRef.current && !returnVillage.current && nextStep().kind !== "end", back = () => (returnVillage.current ? enterVillage(returnVillage.current) : goHub());
              const big = (es: string, art: string, e: string, go: () => void) => <button className={`${btn} pal-next flex items-center gap-3 !rounded-[30px] bg-emerald-500 !px-6 !py-2 text-white ring-4 ring-white`} onClick={go}><Art n={art} px={72} e={e} /><span className="text-[30px]">{es}</span><span className="text-[34px]">▶</span></button>;
              const doors: Door[] = [];
              if (adv && result.win && sel.level + 1 < LEVELS_PER_WORLD) doors.push({ es: "Siguiente nivel", art: "r-hillflag", e: "⏭", go: () => { sel.level++; startGame("aventura"); } });
              if (adv && result.win && sel.level + 1 >= LEVELS_PER_WORLD && sel.world + 1 < WORLDS.length) doors.push({ es: "Mundo siguiente", e: "🌍", go: () => { sel.world++; sel.level = 0; startGame("aventura"); } });
              const advance = !next && adv ? doors.shift() : undefined;
              const home = result.win && !onRoad && !next && !advance;
              if (adv) doors.push({ es: "Niveles", e: "🗺️", go: () => { levelPicked.current = false; setWorldMap(true); setResult(null); } });
              if (result.win) doors.push({ es: "Otra vez", art: "e-rewind", e: "🔁", go: again });
              if (!onRoad) doors.push({ es: "Otro juego", art: "e-gamepad", e: "🎮", go: () => setPicker(true) });
              if (!home && !(onRoad && result.win)) doors.push(returnVillage.current ? { es: "A la aldea", pic: pictureOf("la aldea"), e: "🏘️", go: back } : { es: "Al camino", pic: pictureOf("el camino"), e: "🛤️", go: back });
              return (
                <ResultPage wide={wide} key={`${result.gameId}${result.said}`} r={result} said={result.said} summary={summary} say={say} doors={doors}
                  main={next ? <NextButton go={doNext} /> : !result.win ? big("Otra vez", "e-rewind", "🔁", again) : onRoad ? big("¡Seguir el camino!", "gateopen", "🛤️", back)
                    : advance ? big(advance.es, advance.art ?? "gateopen", advance.e ?? "▶", advance.go)
                    : returnVillage.current ? big("A la aldea", `st${1 + STATIONS.findIndex((st) => STATION_VILLAGE[st.id] === returnVillage.current)}`, "🏘️", back) : big("Al camino", "gateopen", "🛤️", back)}
                  extra={<>
                    {!result.chest && upgradable().length > 0 && <button data-upgrade className="pointer-events-auto flex min-h-[88px] animate-pulse items-center gap-2 rounded-3xl bg-amber-300 px-4 text-[24px] font-extrabold text-amber-950 shadow-[0_5px_0_#b7791f]" onClick={() => route() >= PALACE_STOP ? enterPalace("forge") : setShop(true)}><Art n="mkhammer" px={62} e="🔨" />{upgradable().slice(0, 2).map((g) => <PieceIcon key={g} piece={g} tier={tierOf(g) + 1} size={58} />)}<Art n="pbcastle" px={72} e="🏰" /></button>}
                    {visitor && !visitorOpen && chestQ.length === 0 && <button aria-label={VIS[visitor].es} className="pointer-events-auto grid h-[92px] w-[92px] animate-bounce place-items-center rounded-full bg-indigo-500 shadow-[0_5px_0_rgba(0,0,0,.35)] ring-4 ring-white" onClick={() => setVisitorOpen(true)}><Visitor id={visitor} px={72} /></button>}
                  </>} />
              );
            })()}
            {picker && (
              <Card dark list>
                <div className="text-center text-[34px] font-extrabold text-white">¿Otro juego?</div>
                <Gloss en="Another game?" className="!text-center !text-slate-300" />
                <div className="mt-3 grid grid-cols-2 gap-3 [[data-wide]_&]:grid-cols-4">
                  {suggestions.map((g) => (
                    <button data-suggestion={g.id} key={g.id} className="pointer-events-auto flex min-w-0 flex-col items-center justify-center rounded-[34px] bg-gradient-to-b from-white to-sky-100 p-4 text-center shadow-lg active:scale-95" onClick={() => { stopSpeaking(); setNoNew(false); startGame(g.id); }}>
                      <div className="flex justify-center text-[56px]"><Art n={`icon-${g.id}`} px={174} e={g.icon} /></div>
                      <Fit text={g.name.es} max={30} min={20} className="mt-2 w-full font-extrabold leading-tight text-indigo-950" />
                      <Gloss en={g.name.en} />
                      {!!S().stars[g.id] && <div className="text-[26px] text-amber-500">{"★".repeat(S().stars[g.id])}</div>}
                    </button>
                  ))}
                </div>
                <div className="mt-4 text-center"><button className={BTN2} onClick={() => setPicker(false)}>Volver</button></div>
              </Card>
            )}

            {daily && (
              <StagePage name="daily" roomy bg={landOf(Math.min(39, route()))} rays party act={giftOfTheDay}>
                <Says t={T.daily} />
                <Row>
                  <Tag><Art n="e-calendar" px={50} e="📅" />{daily.days}</Tag>
                  <Tag><Art n="campfire" px={50} e="🔥" />{daily.weeks}</Tag>
                  <Tag><Art n="coin" px={50} e="🪙" />+{daily.coins}</Tag>
                  {daily.chest && <Tag><CardBack px={40} />+1</Tag>}
                </Row>
                {!wide && (daily.weekReset || daily.rested) && <Says t={daily.weekReset ? "Empezamos una racha nueva. ¡Tus cartas y millas siguen contigo!" : "Descansaste bien. ¡Bienvenido de vuelta!"} />}
                <Row><Go es="¡Gracias!" go={() => { setDaily(null); re(); }} /></Row>
              </StagePage>
            )}

            {/* ------------------------------------------------ THE ROAD ONWARD (a stretch between two stations) */}
            {barrier != null && screen === "hub" && (() => {
              const k = barrier, from = STATIONS[k], to = STATIONS[Math.min(k + 1, STATION_COUNT - 1)];
              const ready = canTravelOn(k), again = k < route();
              const close = () => { setBarrier(null); hub.current?.setFrozen(false); };
              return (
                <div data-lid className="absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 rounded-[28px] bg-white/97 p-4 shadow-2xl [[data-wide]_&]:inset-x-[12%] [[data-wide]_&]:flex-nowrap">
                  <div className="flex min-w-0 basis-full items-start justify-center gap-2 [[data-wide]_&]:flex-1 [[data-wide]_&]:basis-0">
                    {[{ st: from, n: k + 1 }, null, { st: to, n: k + 2 }].map((x) => x ? (
                      <button key={x.n} onClick={() => say(x.st.es)} className="pointer-events-auto flex w-[190px] flex-col items-center text-center"><Art n={`st${x.n}`} px={112} e={x.st.icon} /><span className="text-[23px] font-extrabold leading-[1.08] text-indigo-800">{x.st.es}</span></button>
                    ) : <span key="way" className="flex items-center gap-1 pt-7 text-[34px] font-black text-amber-500">▶<Art n="mdrun" px={72} e="👟" />▶</span>)}
                  </div>
                  {!again && k > 0 && !ready && <div className="flex items-center gap-3 text-[40px]"><Art n="e-gamepad" px={54} e="🎮" /><Wins n={winsAt(k)} size={40} /></div>}
                  <div className="flex items-center gap-3">
                    {ready ? <button className={`${btn} pal-next flex items-center gap-2 !rounded-[30px] bg-emerald-500 text-[30px] text-white ring-4 ring-white`} onClick={() => startRoad(k)}><Art n="gateopen" px={64} e="🏃" />¡Correr!<span className="text-[32px]">▶</span></button> : k === route() && <NextButton go={doNext} />}
                    <button aria-label="Escuchar" className="pointer-events-auto h-[88px] w-[88px] shrink-0 rounded-full bg-teal-500 text-[38px] text-white shadow-[0_4px_0_#0f766e]" onClick={() => say(ready ? T.roadReady : T.roadClosed)}>🔊</button>
                    <button aria-label="Volver" data-close className="pointer-events-auto h-[88px] w-[88px] shrink-0 rounded-full bg-white text-[34px] font-black text-slate-700 shadow-[0_4px_0_rgba(0,0,0,.22)] ring-2 ring-slate-200" onClick={close}>✕</button>
                  </div>
                </div>
              );
            })()}

            {/* ------------------------------------------------ STATION CARD: games with levels */}
            {station != null && screen === "hub" && (() => {
              const i = station, st = STATIONS[i], pr = stationProgress(i), games = stationGames(st), vil = STATION_VILLAGE[st.id];
              const close = () => { setStation(null); hub.current?.setFrozen(false); stopSpeaking(); };
              const go = (game: string, level: number) => playAt(i, game, level);
              const next = nextStep(), ready = canTravelOn(i);
              return (
                <div className="absolute inset-x-3 bottom-3 z-20 max-h-[96%] overflow-y-auto rounded-[28px] bg-white/97 p-4 shadow-2xl">
                  <div className="flex items-center gap-3">
                    <Art n={`st${i + 1}`} px={92} e={st.icon} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[17px] font-bold uppercase tracking-wide text-slate-400">Parada {i + 1} de {STATION_COUNT}</div>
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
                      const level = nextLevel(i, gid), active = next.kind === "game" && next.i === i && gid === next.game;
                      const stars = (lv: number) => S().cleared?.[stationLevelKey(st.id, gid, lv)] ?? 0;
                      const replay = Array.from({ length: LEVELS }, (_, k) => k + 1).filter((lv) => lv !== level && (lv === 1 || stars(lv - 1)));
                      return (
                        <div key={gid} className="min-w-0 rounded-3xl bg-indigo-50 p-2">
                          <button data-game={gid} data-level={level} className={`pointer-events-auto flex w-full items-center gap-3 rounded-3xl p-3 shadow-md active:scale-95 [[data-wide]_&]:flex-col ${active ? "pal-next bg-emerald-600 text-white" : "bg-white text-indigo-950"}`} onClick={() => go(gid, level)}>
                            <Art n={`icon-${gid}`} px={126} e={gd.icon} />
                            <span className="min-w-0 flex-1 [[data-wide]_&]:w-full">
                              <Fit text={gd.name.es} max={31} min={21} className="font-extrabold leading-tight" />
                              {S().immersion < 2 && <span data-en className="block"><Fit text={gd.name.en} max={21} min={16} className="font-semibold leading-tight" /></span>}
                            </span>
                            <span className={`rounded-full px-5 py-1 text-[26px] font-extrabold ${active ? "bg-amber-300 text-indigo-950" : "bg-indigo-100"}`}>{level}/{LEVELS} ▶</span>
                          </button>
                          {replay.length > 0 && (
                            <details className="pointer-events-auto mt-2">
                              <summary className="flex min-h-[88px] cursor-pointer items-center justify-center gap-3 rounded-2xl bg-white text-[24px] font-extrabold text-indigo-900" onClick={() => speakSpanish("Otra vez")}>
                                <Art n="e-rewind" px={52} /> Otra vez
                              </summary>
                              <div className="mt-2 grid grid-cols-5 gap-2 [[data-wide]_&]:grid-cols-4">
                                {replay.map((lv) => <button key={lv} aria-label={`Nivel ${lv}`} className="min-h-[88px] rounded-xl bg-white text-[28px] font-black text-indigo-950 shadow active:scale-95" onClick={() => go(gid, lv)}>
                                  {lv}<div className="text-[20px] leading-none text-amber-500">{"★".repeat(stars(lv))}</div>
                                </button>)}
                              </div>
                            </details>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex flex-wrap gap-2">
                    {vil && <button className={BTN2} onClick={() => { close(); enterVillage(vil); }}>🏘️ Explorar</button>}
                    {i < STATION_COUNT - 1 && <button className={ready ? BTN1 + " pal-next" : BTN2} onClick={() => { setStation(null); setBarrier(i); say(canTravelOn(i) ? T.roadReady : T.roadClosed); }}>{ready ? "🏃" : "🔒"} Camino</button>}
                    <button className={BTN2} onClick={close}>Volver</button>
                  </div>
                </div>
              );
            })()}

            {/* ------------------------------------------------ CROSS */}
            {cross === "story" && (
              <StagePage name="cross" bg="cross" aim={0.42} floor={0.9} room={0.62} light="none" roomy act={crossStory}>
                <Says t={T.cross} />
                <Row><Art n="coin" px={54} e="🪙" /><span className="text-[30px] font-black">▶</span>{(["belt", "breastplate", "shield", "sword"] as Gear[]).map((g) => <PieceIcon key={g} piece={g} tier={3} size={62} />)}</Row>
                <Row><Go es="Seguir el camino" art="gateopen" e="🛤️" go={() => { setCross(null); hub.current?.setFrozen(false); re(); }} /><Aside es="Armadura" art="mkhammer" e="🛡️" go={() => { setCross(null); setShop(true); say(T.armor); }} /></Row>
              </StagePage>
            )}
            {celeste && (
              <StagePage name="city" bg="city" floor={0.9} room={0.56} light="none" rays party roomy act={cityAct}>
                <Says t={T.celeste} />
                <Row><Go es="Seguir" art="pbcrown" e="👑" go={() => setCeleste(false)} /></Row>
              </StagePage>
            )}

            {/* ------------------------------------------------ SHOP */}
            {missionsOpen && (
              <Card list onClose={() => { setMissionsOpen(false); hub.current?.setFrozen(false); }} title={<><div className="text-[36px] font-extrabold text-slate-800">🎯 Misiones</div><Gloss en="Missions — the same games, different words" /></>}>
                <div>
                  <div className="mt-3 text-[24px] font-extrabold text-slate-700">🎓 Exámenes oficiales</div>
                  <div className="mt-1 grid grid-cols-1 gap-2 [[data-wide]_&]:grid-cols-3">
                    {OFFICIAL.map((m) => (
                      <button key={m.id} className={`rounded-2xl p-3 text-left shadow ${(S().exams ?? []).includes(m.exam!) ? "bg-emerald-100" : "bg-amber-100"}`} onClick={() => { setMissionsOpen(false); setNoNew(false); say(m.es); startGame(m.game, [], m); focusRef.current = null; missionRef.current = m; }}>
                        <div className="text-[28px] font-extrabold text-slate-800">{(S().exams ?? []).includes(m.exam!) ? "✅" : "🎓"} {m.es}</div>
                        <div className="text-[16px] font-semibold text-slate-600">{`${examInfo(m.exam!).n} preguntas · ${examInfo(m.exam!).pass} para aprobar`} · sin ayudas ni armadura</div>
                        <Gloss en={`${examInfo(m.exam!).n} questions, ${examInfo(m.exam!).pass} to pass, no help and no armor`} className="!text-[15px]" />
                      </button>
                    ))}
                  </div>
                  <div className="mt-4 text-[22px] font-extrabold text-slate-700">📝 Repasos <span className="text-[15px] font-bold text-slate-500">(práctica, no dan insignia)</span></div>
                  <div className="mt-1 grid grid-cols-2 gap-2 [[data-wide]_&]:grid-cols-4">
                    {EXAMS.map((m) => (
                      <button key={m.id} className="rounded-2xl bg-amber-50 p-3 text-left shadow" onClick={() => { setMissionsOpen(false); setNoNew(false); say(m.es); startGame(m.game, m.pack!.words, m); }}>
                        <div className="text-[26px] font-extrabold text-slate-800">📝 {m.es}</div>
                        <div className="text-[16px] font-semibold text-slate-500">{m.pack!.words.length} palabras · {S().mstars?.[m.id] ? "★".repeat(S().mstars![m.id]) : "sin jugar"}</div>
                        <Gloss en={`${m.pack!.words.length} words${S().mstars?.[m.id] ? "" : ", not played yet"}`} className="!text-[15px]" />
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
                          <div className="flex items-center gap-2"><Art n={`icon-${g.id}`} px={52} e={g.icon} /><span className="min-w-0 flex-1 text-[19px] font-extrabold leading-tight text-slate-800">{m.es}{m.en !== m.es && <Gloss en={m.en} className="!text-[15px]" />}</span></div>
                          <div className="text-[18px] text-amber-400">{"★".repeat(st)}<span className="text-slate-300">{"★".repeat(3 - st)}</span></div>
                        </button>
                      );
                    })}
                  </div>
                  <div className="mt-4 flex justify-center"><button className={BTN1} onClick={() => { setMissionsOpen(false); hub.current?.setFrozen(false); }}>Listo</button></div>
                </div>
              </Card>
            )}
            {world && screen === "hub" && <WorldMap at={hub.current?.at ?? route()} wide={wide} say={say} onGo={travel} onNext={() => { setWorld(false); doNext(nextStep()); }} onPalace={() => { setWorld(false); enterPalace(); }} onClose={() => { setWorld(false); hub.current?.setFrozen(false); }} hero={<HeroPic face className="h-full w-full rounded-full ring-4 ring-amber-300" />} />}
            {path && <Camino onClose={() => { setPath(false); hub.current?.setFrozen(false); }} say={say} />}
            {shop && <Armory key={shop === true ? "hall" : shop} smith={screen === "palace" || route() < PALACE_STOP} first={shop === true ? undefined : shop} wide={wide} say={say} onClose={() => { setShop(false); hub.current?.setFrozen(false); palace.current?.setFrozen(false); re(); }} onPalace={() => { if (route() >= PALACE_STOP) { setShop(false); enterPalace("forge"); } }} />}
            {bakery && <Bakery say={(t, then) => speakSpanish(t, undefined, then)} onClose={() => { setBakery(false); palace.current?.setFrozen(false); re(); }} />}
            {forge && <Armory gift={forge} wide={wide} say={say} onClose={() => { setForge(null); re(); }} onPalace={() => {}} />}
            {settings && (
              <Card>
                <div className="text-center text-[38px] font-extrabold text-slate-800">Ajustes ⚙️</div>
                <div className="mt-3 text-[24px] font-bold text-slate-600">Ayuda en inglés</div><Gloss en="English help" />
                <div className="mt-1 flex flex-wrap justify-center gap-2">
                  {["Mucho", "Algo", "Poco", "Nada"].map((l, i) => (
                    <button key={l} aria-pressed={S().immersion === i} className={`${btn} ${S().immersion === i ? "bg-emerald-500 text-white" : "bg-white text-slate-700"} !text-[22px]`} onClick={() => { S().immersion = i as 0 | 1 | 2 | 3; commit(); re(); speakSpanish(l); }}>{l}</button>
                  ))}
                </div>
                <div className="mt-4 grid grid-cols-2 gap-3">
                  <button aria-pressed={!S().muted} className={`${BTN2} ${S().muted ? "opacity-60 grayscale" : ""}`} onClick={() => { S().muted = !S().muted; commit(); re(); say(sayAs(S().muted ? "Sonidos: no" : "Sonidos: sí")); }}>{S().muted ? "🔊 Sonidos: no" : "🔊 Sonidos: sí"}</button>
                  <button aria-pressed={musicOn()} className={`${BTN2} ${musicOn() ? "" : "opacity-60 grayscale"}`} onClick={() => { const on = musicSwitch(); commit(); re(); say(sayAs(on ? "Música: sí" : "Música: no")); }}>{musicOn() ? "🎵 Música: sí" : "🎵 Música: no"}</button>
                  <button className={BTN2} onClick={() => { S().pad = S().pad === "arrows" ? "stick" : "arrows"; commit(); re(); say(sayAs(S().pad === "arrows" ? "Mando: flechas" : "Mando: palanca")); }}>{S().pad === "arrows" ? "⬆️ Mando: flechas" : "🎮 Mando: palanca"}</button>
                  <button data-voice-speed aria-pressed={!!S().slow} className={BTN2} onClick={() => { S().slow = !S().slow; setClipRate(S().slow ? 0.8 : 1); commit(); re(); speakSpanish(sayAs(S().slow ? "Voz lenta: sí" : "Voz lenta: no"), undefined, () => { if (document.querySelector("[data-voice-speed]")) speakSpanish("hola"); }); }}>{S().slow ? "🐢 Voz lenta: sí" : "🐇 Voz lenta: no"}</button>
                </div>
                <div data-en className="mt-4 text-center text-[14px] leading-tight text-slate-500">Music: Kevin MacLeod (incompetech.com), CC BY 4.0, shortened and evened out. Sounds: Kenney (CC0), VCSL (CC0), Oculus Audio Pack 1 by Oculus VR, LLC (CC BY 4.0)</div>
                <div className="mt-4 flex justify-center gap-3">
                  <HomeButton />
                  {!engageState().parent.pin && <EraseButton />}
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

/** The painted icon of one armor piece at a tier (falls back to the piece\'s emoji). */
/** The painted portrait of the hero at his current stage (falls back to the drawn hero while art is missing). */
/** The one big button that always knows what comes next: a game of this stop (with its three lamps) or the road onward. */
function NextButton({ go }: { go: (n: Next) => void }) {
  const n = nextStep();
  if (n.kind === "end") return null;
  const g = n.kind === "game" ? GAME_BY_ID[n.game] : null;
  return (
    <button data-next={n.kind} className={`${btn} flex items-center gap-3 !rounded-[30px] !px-6 !py-3 ring-4 ring-white pal-next ${g ? "bg-amber-400 text-amber-950" : "bg-emerald-500 text-white"}`} onClick={() => go(n)}>
      {g ? <Art n={`icon-${g.id}`} px={76} e={g.icon} /> : <Art n="gateopen" px={72} e="🏃" />}
      <span className="flex flex-col items-start gap-1 text-left text-[28px] leading-tight"><span>{g ? g.name.es : "¡Correr!"}{g && <Gloss en={g.name.en} className="!text-[19px] !text-amber-900" />}</span>{n.kind === "game" && <Wins n={winsAt(n.i)} size={26} />}</span>
      <span className="text-[34px]">▶</span>
    </button>
  );
}
/** The stop where the burden falls and the armor begins. */
/** The player's own hero, dressed exactly as on the road (hero.ts). `face` = the round portrait. */
const crossStory = crossAct(pictureOf("el saco")), giftOfTheDay = withAct({ pic: pictureOf("el regalo") });
function HeroPic({ className, face }: { className?: string; face?: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null), s = S(), look = JSON.stringify([s.gender, s.skin, s.stage, s.gear]);
  useEffect(() => {
    let raf = 0, last = 0;
    const draw = (now: number) => {
      raf = requestAnimationFrame(draw);
      if (now - last < 90) return;
      last = now;
      const c = ref.current, g = c?.getContext("2d");
      if (!c || !g) return;
      const W = c.width, H = c.height, L = pilgrimLook(s.gender, s.skin, s.stage, (s.gear ?? {}) as Record<string, number>), hl = { who: L.art!.who, skin: L.skin, stage: s.stage, gear: L.tiers ?? {} };
      g.setTransform(1, 0, 0, 1, 0, 0);
      const f = g.createRadialGradient(W / 2, H * 0.45, 8, W / 2, H * 0.5, H * 0.75); f.addColorStop(0, s.stage < 1 ? "#c9d3b0" : "#fff2c4"); f.addColorStop(1, s.stage < 1 ? "#5d7a6a" : "#4a78b8");
      g.fillStyle = f; g.fillRect(0, 0, W, H);
      if (!face) { g.save(); g.translate(W / 2, H * 0.45); g.fillStyle = "rgba(255,255,255,.13)"; for (let i = 0; i < 12; i++) { g.rotate(0.5236); g.beginPath(); g.moveTo(0, 0); g.lineTo(H, -H * 0.12); g.lineTo(H, H * 0.12); g.fill(); } g.restore(); g.fillStyle = "rgba(20,40,30,.28)"; g.beginPath(); g.ellipse(W / 2, H * 0.93, W * 0.27, H * 0.03, 0, 0, 6.283); g.fill(); }
      const k = face ? H / 62 : H / 178;
      g.translate(W / 2, face ? H * 0.5 + 126 * k : H * 0.93); g.scale(k, k);
      paintHero(g, POSES.idle, hl, now / 1000);
    };
    raf = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(raf);
  }, [look, face]);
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
  const now = cefrNow();
  const firstIdx = (id: string) => ALL_WORDS.findIndex((w) => w.u === id);
  return (
    <Card list onClose={onClose} title={<><div className="text-[36px] font-extrabold text-slate-800">🎓 Mi camino</div><Gloss en="My path — from first words to fluent" /></>}>
      <div>
        <div className="mt-3 grid grid-cols-5 gap-1.5">
          {BANDS.filter((b) => now.share(b) !== null).map((b) => {
            const pct = now.share(b);
            return (
              <div key={b} className={`rounded-2xl px-1 py-2 text-center ${b === now.cefr ? "bg-amber-200 ring-4 ring-amber-400" : pct !== null ? "bg-emerald-50" : "bg-slate-100 opacity-70"}`}>
                <div className="text-[26px] font-extrabold text-slate-800">{b}</div>
                <div className="text-[16px] font-bold text-slate-500">{pct !== null ? `${pct}%` : "pronto"}</div>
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
          {weak.length === 0 && <div className="text-[20px] text-slate-500">¡Ninguna todavía!</div>}
          {weak.map((w) => (
            <button data-own key={w.id} className="min-h-[88px] rounded-3xl bg-rose-100 px-5 py-1 text-[24px] font-bold text-rose-800" onClick={() => say(w.es)}>
              <Pic e={w.emoji} px={22} /> {w.es} <span data-en className="text-[16px] font-medium opacity-70">{w.en}</span>
            </button>
          ))}
        </div>
        <div className="mt-5 flex justify-center"><button className={BTN1} onClick={onClose}>Listo</button></div>
      </div>
    </Card>
  );
}

function PilgrimChoice({ who, skin, chosen }: { who: "boy" | "girl"; skin: number; chosen: boolean }) {
  const ref = useRef<HTMLCanvasElement>(null);
  useEffect(() => {
    const c = ref.current!, g = c.getContext("2d")!, start = performance.now();
    const look = { who, skin: pilgrimLook(who, skin, 0, {}).skin, stage: 0, gear: {} };
    warmHero(look, ["side", "act"]);
    let frame = 0;
    const draw = (now: number) => {
      const t = (now - start) / 1000, hop = chosen && t < 0.6 ? Math.sin(t * Math.PI / 0.6) : 0;
      const cycle = (t + (who === "girl" ? 2.6 : 0)) % 5.2;
      g.setTransform(1, 0, 0, 1, 0, 0); g.clearRect(0, 0, c.width, c.height);
      g.fillStyle = "rgba(5,19,43,.38)"; g.beginPath(); g.ellipse(110, 418, 87 - 24 * hop, 16, 0, 0, 7); g.fill();
      g.translate(110, 416 - 36 * hop + Math.sin(3 * cycle) * 3);
      g.scale(who === "girl" ? -2.24 : 2.24, 2.24);
      paintHero(g, chosen && t < 0.95 ? POSES.cheer : cycle < 0.8 ? POSES.wave : POSES.idle, look, t);
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [who, skin, chosen]);
  return <canvas ref={ref} width={220} height={440} className="min-h-0 w-full flex-1 object-contain object-bottom" />;
}

function Title({ onStart }: { onStart: () => void }) {
  const [who, choose] = useState<"boy" | "girl" | null>(null), [skin, tint] = useState(S().skin);
  useEffect(() => {
    for (const path of ["bg/g1", "bg/ter-meadow", "art/star", "art/chest", "art/chestopen", "art/coin"]) artPic(path);
  }, []);
  const starting = useRef(false);
  const begin = () => {
    if (!who || starting.current) return;
    starting.current = true;
    Object.assign(S(), { gender: who, skin }); onStart();
  };
  return (
    <div className="pal-title pointer-events-auto absolute inset-0 grid items-center text-center text-white">
      <div className="pal-logo">
        <div className="font-black leading-none" onClick={() => say("Palabra")}>Palabra</div>
        <div className="text-[35px] font-black leading-tight" onClick={() => say("El Camino del Peregrino")}>El Camino del Peregrino</div>
        <Gloss en="Learn Spanish by playing" className="!text-[23px] !text-cyan-100" />
        <HomeButton className="mt-3" />
      </div>
      <div className="pal-pair">
        {(["boy", "girl"] as const).map((g) => (
          <button key={g} data-pilgrim={g} aria-pressed={who === g} className="flex min-h-0 flex-col items-center justify-end transition active:scale-95"
            onClick={() => { choose(g); stopSpeaking(); say(g === "boy" ? T.boy : T.girl); }}>
            <PilgrimChoice who={g} skin={skin} chosen={who === g} />
            <span className="w-full rounded-[28px] bg-[#081939]/95 py-3 text-[31px] font-black leading-tight shadow-lg">
              {g === "boy" ? "Soy un niño" : "Soy una niña"}
              <Gloss en={g === "boy" ? "I am a boy" : "I am a girl"} className="!text-[23px] !text-cyan-100" />
            </span>
          </button>
        ))}
      </div>
      <div className="pal-start flex flex-col items-center justify-center gap-6">
        {who ? <>
          <div className="flex justify-center gap-4">
            {SKINS.map((c, i) => (
              <button key={c} aria-label={`Color ${i + 1}`} aria-pressed={skin === i} className={`h-[88px] w-[88px] rounded-full border-[6px] shadow-lg transition active:scale-90 ${skin === i ? "border-amber-300 ring-4 ring-white" : "border-white/75"}`} style={{ background: c }} onClick={() => tint(i)} />
            ))}
          </div>
          <button className={`${BTN1} pal-next flex items-center gap-5 !rounded-[36px] !px-10 !text-[34px] leading-tight ring-4 ring-white`} onClick={begin}>
            <Art n="gateopen" px={86} /><span>¡Empezar el camino!<Gloss en="Start the road!" className="!text-white" /></span><span>▶</span>
          </button>
        </> : <div className="rounded-[32px] bg-[#081939]/85 px-9 py-4 text-[38px] font-black leading-tight" onClick={() => say("¿Quién eres?")}>¿Quién eres?<Gloss en="Who are you?" className="!text-[26px] !text-cyan-100" /></div>}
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
    <div ref={base} data-lid aria-label="Palanca" role="slider" style={{ width: size, height: size, touchAction: "none" }}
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
