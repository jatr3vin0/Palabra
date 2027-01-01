import { journeyWorld, maps as campaigns, nextMission, type Launch, type Id as WorldId } from "./worlds/chart";
import { Pack } from "./pack";
/** @jsxImportSource ~/quest/paint */
import { drawAt } from "./speed";
import { STEPS, englishOn, menuEn, wordEn } from "./english";
import { observeSize } from "./observeSize";
import { createPortal } from "react-dom";
import { Ask, Fit } from "./Fit";
import { silenced } from "./heard";
import { lazy, Suspense, useCallback, useEffect, useLayoutEffect, useRef, useState, type ReactNode } from "react";
import { DH, DW, Engine, Session, sfx, type Dir, type Hud, type Solution, type Prompt, type Result } from "./engine";
import { artPic } from "./art";
import { TitleScene } from "./hub";
import { Card } from "./Card";
import { GLASS_CSS, fitGlass, fullView, uiView, GLASS_ROOM } from "./full";
import { MapScene, PALACE_STOP } from "./map";
import { countWin, gameOpen, lamps as lampsLeft, nextLevel, nextStep, shows, winsAt, type Next } from "./loop";
import { Guards } from "./Guards";
import { paintHero, POSES, warmHero } from "./hero";
import { ResultPage, type Door } from "./ResultPage";
import { Aside, cityAct, crossAct, Go, Row, Says, StagePage, Tag, withAct } from "./StagePage";
import { landOf, warmRoad } from "./roadart";
import { WorldMap, Wins } from "./WorldMap";
import { LEVELS, STATION_VILLAGE, levelBoost, reviewOnly, stationGames, stationLevelKey } from "./kits";
import { STATIONS, STATION_COUNT, roadLevelFor, stationWords } from "./stations";
import { VillageScene } from "./village";
import { LEVELS_PER_WORLD, WORLDS, levelKey, sel } from "./games/platformer";
import type { Mission } from "./missions";
import { ProgressPanel } from "./ProgressPanel";
import { MissionsPanel } from "./MissionsPanel";
import { VILLAGES, VILLAGE_BY_ID, type VObj, type Village } from "./villageData";
import { GAMES, GAME_BY_ID } from "./games";
import { Armory } from "./Armory";
import { comeback, helping, FOODS, inBag, justEaten, type Food } from "./bag";
import { PalaceScene, type Place } from "./palace";
import { Bakery } from "./Bakery";
import { Art, Pic, PieceIcon, Visitor } from "./PicView";
import { ALL_WORDS, BY_ID, pictureOf, wordsForVillage, type Word } from "./words";
const SHOOTERS = new Set(["invasores", "selva", "zona", "misiles", "escuadron", "meteoros", "neon", "aviones", "rayo", "campanas", "modulo", "capsulas", "defensor", "tunel", "ciempies"]);
import { T, chestLine, resultLine, touchLine } from "./spoken";
import { Help } from "./Help";
import { armorWord, distinct, lessonFor, readyPhrases, type Lesson } from "./lesson";
import { uiEn } from "./ui-en";
import { JourneyPanel, PlayPicture } from "./JourneyPanel";
import { Meet, SentenceCard } from "./Meet";
import { checkedLesson } from "./roundPictures";
import { releasePictures, warmPics, preparePics, picHere } from "./pictos";
import { Line, say, Told } from "./Told";
import { emoReady } from "./emo";
import { isNew } from "./srs";
import { pieces } from "./gloss";
import { atFirstAnswer, beginPractice, canTravelOn, commit, flushMastery, cefrNow, metCount, introduceForm, roadResults, startRoadBank, rec, record, resetAll, route, S, setNoNew, stageOf, stationProgress, type Gear } from "./store";
import { armorComes, CHEST_COINS, MATERIALS, MAX_TIER, PIECES, gift, tierOf, upgradable } from "./armor";
import { pilgrimLook, SKINS, platesNow } from "./draw";
import { sound, soundLog } from "./sound";
import { firstLook, lookAhead } from "./ahead";
import { useFitRow } from "./fitRow";
import { onFull } from "./box";
import { played } from "./heal";
import { atomic, copyNow, stay } from "./keep";
import { HomeButton } from "./HomeApp";
import { music, musicOn, musicState, musicSwitch } from "./music";
import { captions } from "./games/caption";
import { hasClip, speakSpanish, stopSpeaking, setClipRate, warmVoice } from "~/lib/voice";
import { annotateSpeakable, sayTarget } from "./speakable";
import { AlbumPanel, CardBack, ChestReveal, GoldenRibbon, Letter, LeaguePanel, ParentPanel, RestPanel, Toasts, VisitorPanel, limitReached, themedWords, useToasts } from "./EngageUI";
import { engageInit, beginGame, finishGame, setGames, showGrant, onAnswer } from "./engage/bridge";
import { VIS } from "./engage/lines";
import { visit as dailyVisit } from "./engage/daily";
import { goldenActive, leaveSession, openGrantedChest, playing, type Summary } from "./engage/director";
import { dayKey, E as engageState, resetEngage, rules, saveEngage, flushEngage } from "./engage/state";
import { PlayersPage, playAs } from "./WhoPlays";
import { nameOf, players, signOf, who, confirmSign } from "./players";
import type { Grant } from "./engage/rewards";
import type { VisitorId } from "./engage/surprise";
import { LIVE_PATHS, loadPaths, pathId, pathOf } from "./paths/link";
import { PathGame } from "./paths/PathGame";
import { Waiting } from "./Wait";
import { trimArt } from "./art";

// Album indices are zero-based. Later stars in an old save never bridge a missing win.
const adventureCount = WORLDS.length * LEVELS_PER_WORLD;
function firstOpenAdventure(): number {
  const won = S().lv;
  for (let i = 0; i < adventureCount - 1; i++) {
    if (!((won?.[levelKey(Math.floor(i / LEVELS_PER_WORLD), i % LEVELS_PER_WORLD)] ?? 0) > 0)) return i;
  }
  return adventureCount - 1;
}

const FRIENDLY = ["parejas", "conecta", "carriles", "piedras", "bandejas"];
type Screen = "boot" | "title" | "hub" | "play" | "result" | "village" | "palace";
/** Several recordings, one after the other. */
const sayAll = ([t, ...rest]: string[]): void => say(t, rest.length ? () => sayAll(rest) : undefined);
/** English of the app's own texts; `word`: of something he is learning. */
const Gloss = ({ en, word, className = "" }: { en?: string; word?: boolean; className?: string }) =>
  en && (word ? wordEn() : menuEn()) ? <div data-en className={`text-[20px] font-semibold text-slate-500 ${className}`}>{en}</div> : null;

const btn = "pointer-events-auto min-h-[88px] min-w-[88px] rounded-2xl px-6 py-3 text-[26px] font-extrabold shadow-[0_5px_0_rgba(0,0,0,.22)] active:translate-y-[3px] active:shadow-[0_2px_0_rgba(0,0,0,.22)] transition";
const BTN1 = `${btn} bg-emerald-500 text-white hover:bg-emerald-400`;
const BTN2 = `${btn} bg-white text-slate-700 hover:bg-slate-50`;

function CheckedMeet({ focus, ...props }: Parameters<typeof Meet>[0] & { focus?: Word[] | null }) {
  const [prepared, setPrepared] = useState<{ source: Lesson; value: Lesson }>();
  useEffect(() => {
    let live = true;
    void checkedLesson(props.lesson, focus).then(value => { if (live) setPrepared({ source: props.lesson, value }); });
    return () => { live = false; };
  }, [props.lesson, focus]);
  return prepared?.source === props.lesson ? <Meet {...props} lesson={prepared.value} /> : <Waiting leave={props.onExit} />;
}

const JourneyWorld = lazy(() => import("./worlds/Worlds"));
type Journey = NonNullable<ReturnType<typeof journeyWorld>> & { book: string; pack: Pack };

export function QuestApp({ onChosen, onWorld, returnTo }: { onChosen?: () => void; onWorld?: (v: Launch) => void; returnTo?: number } = {}): ReactNode {
  const box = useRef<HTMLDivElement>(null);
  const cv = useRef<HTMLCanvasElement>(null);
  const eng = useRef<Engine | null>(null);
  const journeyEngine = useRef<Engine | null>(null);
  const [journey, setJourney] = useState<Journey | null>(null);
  const lastLevel = useRef(1);
  const hub = useRef<MapScene | null>(null);
  const pendingLight = useRef<number | null>(null);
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
  const [correction, setCorrection] = useState<Solution | null>(null);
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
  const currentPack = useRef<Pack|undefined>(undefined);
  const [pathRun, setPathRun] = useState<{ k: number; n: number; pack:Pack; fromStart: boolean } | null>(null); // an El Camino path is being played (src/quest/paths)
  const [daily, showDaily] = useState<{ days: number; coins: number; chest: boolean; rested: boolean; weeks: number; weekReset: boolean } | null>(null);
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
  const dailyChecked = useRef("");
  // Cancel synchronously. A transition can keep React busy past the
  // announcement deadline before passive-effect cleanup has run.
  const dailyTimer = useRef(0), goldenTimer = useRef(0);
  const setDaily = useCallback((gift: typeof daily) => {
    window.clearTimeout(dailyTimer.current);
    showDaily(gift);
    if (gift) dailyTimer.current = window.setTimeout(() => say(T.daily), 400);
  }, []);
  useEffect(() => () => {
    window.clearTimeout(dailyTimer.current);
    window.clearTimeout(goldenTimer.current);
  }, []);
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
    hub.current?.refresh();
    const st = STATIONS[i];
    if (st.id === "cruz" && S().stage < 1) { const sv = S(); sv.stage = Math.max(sv.stage, 1) as 1; commit(); setCross("story"); sayAll([T.cross, T.crossArmor]); re(); }
    else if (i === STATION_COUNT - 1) { setCeleste(true); say(T.celeste); }
    else if (!announced) sayAll(toGames.current ? cardOf(i) : [st.es]);
    if (toGames.current) { toGames.current = false; hub.current?.setFrozen(true); setStation(i); } // a trip taken for the games there: they open on arrival
  }, []);

  /** The coins of the daily gift: what the reward layer owes and what has reached the save (engage/state.ts). The day is written before the coins; whichever moment the phone dies in, they come once. */
  const takeCoins = () => {
    const e = engageState(), s = S(), due = e.coinsDue ?? 0, got = s.coinsGot ?? 0;
    if ((s.gearGot ?? 0) > (e.gearDue ?? 0)) s.gearGot = e.gearDue ?? 0; // an older copy came back: count on from there
    if (due === got) return;
    atomic(() => { flushEngage(); if (due > got) s.coins += due - got; s.coinsGot = due; commit(); });
  };
  const goHub = useCallback((_atVillage?: string) => {
    const e = eng.current;
    if (!e) return;
    focusRef.current = null;
    missionRef.current = null;
    levelPicked.current = false;
    roadRef.current = null;
    levelRef.current = null;
    setStation(null);
    setBarrier(null);
    setMeet(null);
    if (dailyChecked.current !== dayKey()) { dailyChecked.current = dayKey(); const d = dailyVisit(); if (d) { setDaily({ days: d.days, coins: d.coins, chest: d.chest.length > 0, rested: d.returned, weeks: d.weeks, weekReset: d.weekReset }); } }
    window.clearTimeout(goldenTimer.current);
    leaveSession(); atFirstAnswer(null); takeCoins(); trimArt();
    if (limitReached()) setRest(true); // every time he comes back to the map, not only when the app is opened (a child who never closed it never saw it)
    returnVillage.current = null;
    setVill(null);
    setPathRun(null);
    setJourney(null);
    setMissionsOpen(false);
    setWorldMap(false);
    e.session = null;
    e.swipe = false;
    const rt = route();
    const light = pendingLight.current; pendingLight.current = null;
    const pt = pendingTravel.current; pendingTravel.current = null;
    const h: MapScene = new MapScene(
      {
        moving: setWalking,
        station: (i) => { h.setFrozen(true); setStation(i); sayAll(cardOf(i)); },
        road: (k) => { h.setFrozen(true); setBarrier(k); say(canTravelOn(k) ? T.roadReady : T.roadClosed); if (LIVE_PATHS.has(k)) loadPaths().catch(() => {}); },
        locked: () => say(T.stationLocked),
        palace: () => enterPalaceRef.current(),
      },
      rt,
      pt ? pt.from : rt,
    );
    hub.current = h;
    e.setScene(fullView(h));
    if (pt) {
      h.centerOn(pt.from); h.setFrozen(true);
      const name = STATIONS[pt.to];
      const announce = name.id !== "cruz" && pt.to < STATION_COUNT - 1;
      sound("stepgrass", { vol: .55 });
      h.travelTo(pt.to, () => {
        h.setFrozen(false);
        arrive(pt.to, announce);
      });
      if (announce) speakSpanish(name.es);
    } else {
      h.centerOn(rt);
      if (light === rt && rt > 0 && rt < STATION_COUNT - 1) {
        h.play(nextStep().kind === "road" ? "unlock" : "light", () => {});
      } else setWalking(false);
    }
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
    pendingLight.current = null;
    pendingTravel.current = null;
    toGames.current = false;
    setGames(GAMES.map((g) => g.id));
    const info = beginGame(id, exam);                // engagement layer: golden hour, featured game, surprise visitor, warm-up window
    setFeaturedNow(info.featured); setSummary(null); setChestQ([]); setVisitor(info.visitor); setVisitorOpen(false);
    window.clearTimeout(goldenTimer.current);
    if (info.golden) goldenTimer.current = window.setTimeout(() => say(T.goldenHour), 500);
  }, []);
  /** Every game and every path ends the same way: coins, stars, the road onward, chests and the result card. */
  const settle = useCallback((id: string, r: Result) => { flushMastery(); atomic(() => {   // the words of the last moment first (they are saved up to 0.6 s later): a phone that dies on the result must not keep the coins and forget the words
    window.clearTimeout(goldenTimer.current);
    const s = S();
    releasePictures(); // The result keeps only the pictures it actually uses.
    const first = !(s.plays[id] > 0);
    lost.current = r.win ? null : id;
    if (!GAME_BY_ID[id]?.exam) comeback(id, r.win); // an exam lends no hearts
    s.coins += r.coins;
    s.stars[id] = Math.max(s.stars[id] ?? 0, r.stars);
    s.plays[id] = (s.plays[id] ?? 0) + 1;
    s.last[id] = Date.now();
    if ((id === "aventura" || pathOf(id) != null) && roadRef.current != null && r.win) { const k = roadRef.current; if ((s.route ?? 0) <= k) { s.route = k + 1; s.coins += 25; } pendingTravel.current = { from: k, to: k + 1 }; toGames.current = (s.route ?? 0) > k + 1; } // a road always ends where it leads, also when it is run again
    const lr = levelRef.current;
    if (lr && lr.game === id && roadRef.current == null && r.win) { const sid = STATIONS[lr.station].id, key = stationLevelKey(sid, lr.game, lr.level), cl = (s.cleared ??= {}); cl[key] = Math.max(cl[key] ?? 0, r.stars); cl[sid] = Math.max(cl[sid] ?? 0, r.stars); }
    if (r.win && roadRef.current == null && pathOf(id) == null && !missionRef.current) {
      const stop = lr?.station ?? route(), before = winsAt(stop);
      countWin(stop);
      if (winsAt(stop) > before) pendingLight.current = stop;
    }
    if (id === "aventura" && r.win) { const lk = levelKey(sel.world, sel.level), lv = (s.lv ??= {}); lv[lk] = Math.max(lv[lk] ?? 0, Math.max(1, r.stars)); }
    // 🎁 the engagement layer decides every reward: miles, the first-clear / personal-best chest, the exit hook (docs/DESIGN-ENGAGEMENT.md)
    let chest: { es: string; en: string } | undefined;
    const lvl = id === "aventura" ? sel.world * LEVELS_PER_WORLD + sel.level + 1 : (pathOf(id) ?? (lr?.level ?? 1) - 1) + 1;
    const fin = finishGame({ game: id, level: lvl, win: r.win, stars: r.stars, score: r.score, goal: r.goal, progress: r.progress });
    setSummary(fin.summary);
    const chests = [...(engageState().pendingChests ?? [])];   // first-clear / personal-best / full camp bar, and any still owed from before (each opened with the cue-then-reveal screen)
    flushEngage();
    if (chests.length) setChestQ(chests);
    commit();
    const m = missionRef.current, said = m?.official ? (r.win ? T.examPass : T.examFail) : resultLine(r.win, r.stars);
    const practiced = pathOf(id) == null ? r.practiced : roadResults(r.practiced);
    setResult({ ...r, practiced, gameId: id, first, chest, said });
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
  }); }, []);

  /** THE STANDARD MEETING before every game, level and road (lesson.ts, Meet.tsx): new words and orders first, each with its picture, then the play. */
  /** The "?" of the games (playHelp.ts): the game whose help page is open. */
  const [asking, setAsking] = useState<string | null>(null);
  useEffect(() => { const on = () => setAsking(document.body.dataset.palHelp ? (eng.current?.session?.def.id ?? null) : null); window.addEventListener("palabra:help", on); return () => window.removeEventListener("palabra:help", on); }, []);
  const [meet, setMeet] = useState<{ lesson: Lesson; go: () => void; exit?: () => void; game?: string; focus?: Word[] | null } | null>(null);
  const inRound = !!meet || screen === "play" || screen === "result";
  useEffect(() => {
    if (inRound) return () => releasePictures();
  }, [inRound]);
  // On the map the phone fetches what the next stops need (ahead.ts), and says so if it is too full to remember anything (box.ts).
  const onMap = screen === "hub" && !inRound && !pathRun, here = S().route ?? 0;
  useEffect(() => { if (screen !== "boot") void firstLook(S().route ?? 0); }, [screen]); // the pictures of the next little lesson, at once
  useEffect(() => (onMap ? lookAhead(here) : undefined), [onMap, here]);
  useEffect(() => { if (!onMap) return; onFull(() => say(T.noRoom)); return () => onFull(null); }, [onMap]);
  // The music follows the player: one piece for each kind of place (music.ts).
  const place = screen === "boot" || screen === "title" ? "map" : pathRun ? `road:${pathRun.k}` : cross ? "cross" : celeste ? "city" : worldMap ? "game:aventura" : meet?.game ? `game:${meet.game}` : screen === "play" || screen === "result" ? `game:${curGame}` : screen === "palace" || shop || forge ? "palace" : screen === "village" ? "village" : "map";
  useEffect(() => { music(place); }, [place]);
  useEffect(() => { if (screen === "result") stay(); }, [screen]); // there is something to lose now
  const lost = useRef<string | null>(null); // the game he has just lost: the words that beat him are shown once more
  const startGame = useCallback((id: string, focus?: Word[], mission?: Mission, level = 1, told = false, _fixture = false, opening?:Pack, replay?:Pack, entry?:Journey) => {
    const e = eng.current, def = GAME_BY_ID[id];
    if (!e || !def) return;
    if (_fixture) beginPractice(id, false); // the checks' own way in: it has no lesson, which is what ends the road that was played before
    if (id === "frases" && _fixture) readyPhrases();
    const lesson = told || (id === "aventura" && !levelPicked.current) ? null : lessonFor(id, { level, replay, focus: focus ?? focusRef.current, lost: lost.current === id });
    if (lesson) {
      setDialog(null); setPicker(false); setResult(null);
      if (lesson.how.length) { S().told = { ...S().told, [id]: (S().told?.[id] ?? 0) + 1 }; commit(); }
      currentPack.current=lesson.pack;
      // Keep the route's word pack, level credit and rewards around the 3D round.
      // A road's emergency platformer is still part of the road.
      const lr = levelRef.current?.game === id ? levelRef.current : null;
      const number = id === "aventura" ? sel.world * LEVELS_PER_WORLD + sel.level + 1 : lr?.level ?? level;
      const course = roadRef.current == null && journeyWorld(id, number);
      const source = mission?.id ?? missionRef.current?.id ?? returnVillage.current ?? lr?.station ?? "free";
      const round = course && lesson.pack ? { ...course, pack: lesson.pack,
        book: ["journey", source, id, number].join("|") } : undefined;
      const go = () => startGame(id,focus,mission,level,true,false,lesson.pack,undefined,round);
      if (!lesson.pack?.review.length) go();
      else setMeet({ lesson, focus: focus ?? focusRef.current, game: id, go });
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
    setPrompt(null); // a game that starts straight from another one never shows the question of the last one (seen in Safari's pictures, 28 Dec)
    setPathRun(null);
    openSession(id, !!def.exam);
    setCorrection(null);
    currentPack.current=opening;
    setJourney(entry ?? null);
    lastLevel.current = level;
    if (entry) {
      e.session = null;
      e.swipe = false;
      e.setScene(null);
      setDpadOn(false);
      return;
    }
    new Session(e, def, {
      correction: setCorrection,
      prompt: (p) => setPrompt(p),
      hud: (h) => setHud(h),
      finish: (r) => settle(id, r),
    }, focusRef.current, level, opening?.targets, opening);
  }, [openSession, settle]);

  /** A game of a stop, at a level. */
  const playAt = useCallback((i: number, game: string, level: number) => {
    const st = STATIONS[i];
    if (!st || i > route() || !gameOpen(i, game) || !stationGames(st).includes(game) ||
        !Number.isInteger(level) || level < 1 || level > nextLevel(i, game)) return;
    stopSpeaking(); setStation(null); setBarrier(null); roadRef.current = null; missionRef.current = null; focusRef.current = null;
    levelRef.current = { station: i, game, level };
    setNoNew(reviewOnly(st));
    if (game === "aventura") { sel.world = Math.min(WORLDS.length - 1, Math.floor((level - 1) / LEVELS_PER_WORLD)); sel.level = (level - 1) % LEVELS_PER_WORLD; levelPicked.current = true; startGame(game, undefined, undefined, level); }
    else startGame(game, undefined, undefined, Math.min(LEVELS, level + levelBoost(st)));
  }, [startGame]);

  /** The road between two stations IS a level: a side-scrolling run through the pilgrim's platformer world. */
  const startPath = useCallback((k: number, met = false, opening?:Pack, replay?:Pack, fromStart = false) => {
    const e = eng.current;
    if (!e) return;
    setNoNew(false);
    const lesson = opening ? null : lessonFor(pathId(k), { road: k, replay, boundary:met });
    const pack=opening ?? lesson!.pack!;
    currentPack.current=pack;
    if (lesson && !met && pack.review.length) {
      roadRef.current = k; setBarrier(null); setDialog(null); setPicker(false); setResult(null);
      loadPaths().catch(() => {});
      setMeet({ lesson, go: () => startPath(k, true, pack, undefined, fromStart) });
      return;
    }
    commit(); setMeet(null); // never a road behind a lesson that is still open
    focusRef.current = null; missionRef.current = null; levelRef.current = null; roadRef.current = k;
    setNoNew(false);
    setBarrier(null); setDialog(null); setPicker(false); setResult(null); setPrompt(null); setHud(null); setDpadOn(false);
    e.session = null; e.swipe = false; e.setScene(null);
    setCurGame(pathId(k));
    setScreen("play");
    startRoadBank(pack.words);
    openSession(pathId(k), false);
    setPathRun((o) => ({ k, pack, fromStart, n: (o?.n ?? 0) + 1 }));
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
    const h = hub.current;
    if (n.kind === "road" && (n.k < 0 || n.k >= STATION_COUNT - 1 || n.k > route() || !canTravelOn(n.k))) return;
    const start = () => n.kind === "road" ? startRoad(n.k) : playAt(n.i, n.game, n.level);
    stopSpeaking();
    setStation(null); setBarrier(null);
    if (!h || (screenRef.current !== "hub" && screenRef.current !== "title")) { start(); return; }
    if (h.motion) return;
    const i = n.kind === "road" ? n.k : n.i;
    // Use the walk and the lesson to fetch this road's first paintings.
    if (n.kind === "road" && LIVE_PATHS.has(n.k)) {
      void Promise.all([loadPaths(), warmRoad(n.k)]).catch(() => {}); // PathGame owns retry and fallback
    }
    const launch = () => n.kind === "road" ? h.play("launch", start) : h.play("game", start, "icon-" + n.game);
    if (h.at !== i) { h.setFrozen(true); h.travelTo(i, launch); }
    else launch();
  }, [startRoad, playAt]);
  /** The map of the whole journey: walk to any reached place, or run the road that leads there. */
  const travel = useCallback((i: number, run: boolean) => {
    const h = hub.current;
    if (i < 0 || i >= STATION_COUNT || i > route() + (run && canTravelOn(route()) ? 1 : 0)) return;
    setWorld(false);
    if (!h) return;
    h.setFrozen(true);
    if (run && i > 0) doNext({ kind: "road", k: i - 1 });
    else { toGames.current = true; if (h.at === i) arrive(i); else h.travelTo(i, () => arrive(i)); }
  }, [doNext, arrive]);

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
        if (id === "forge") { say(T.armorP); setShop(upgradable()[0] ?? true); } else if (id === "food") { setBakery(true); } else { setAlbum(true); }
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
    warmPics(["derecha", "izquierda", "salta", "abre"].map(es => pictureOf(es)));
    emoReady(); // our own small paintings in place of the phone's emoji: on their way before the first screen
    warmVoice(); // loads the pre-generated voice-clip manifest (and arms the device-voice fallback)
    const e = new Engine(cv.current!);
    eng.current = e;
    e.setScale(0.6);
    e.start();
    engageInit(); // daily and saved chests can be opened before any game
    const pending = engageState().pendingChests;
    if (S().gender && Array.isArray(pending) && pending.length) {
      setChestQ(pending); setScreen("result");
    } else if (S().gender) {
      goHub();
      if (returnTo !== undefined && returnTo <= route()) { hub.current?.setFrozen(true); setStation(returnTo); }
    }
    else { e.setScene(fullView(new TitleScene())); setScreen("title"); }
    (window as unknown as { __quest: unknown }).__quest = {
      music: musicState, copyNow: () => { commit(); flushMastery(); return copyNow(); }, play: (id: string, focus?: Word[], mission?: Mission, level?: number) => startGame(id, focus, mission, level, true, true), launch: startGame, pack:()=>currentPack.current, card:rec,
      study:(id:string)=>record(id,true), lostPictures: async (list: string[]) => { await preparePics(list); const lost = list.filter((e) => !picHere(e)); releasePictures(); return lost; }, hub: goHub, engine: e,
      session: () => (journeyEngine.current ?? e).session, solve: () => ((journeyEngine.current ?? e).session?.scene ?? e.scene)?.solve?.(), save: S,
      scene: () => e.scene, backpack: (words: Word[], room = 12) => new Pack(room, words, []), games: GAMES.map((g) => g.id), silenced: () => [...silenced], captions, tell: say, gear: giveGear, fresh: (at: number) => { resetAll(); resetEngage(); Object.assign(S(), { gender: "boy", route: at, cross: true, basics: at ? 1 : 0 }); for (let i = 0; i < at; i++) for (const w of stationWords(i)) { record(w.id, true); record(w.id, true); } commit(); }, known: (id: string) => !isNew(rec(id)), met: (line: string) => pieces(line).map((p) => [p.es, p.word ? (isNew(rec(p.word.id)) ? 0 : 1) : 2]), plates: platesNow, sounds: soundLog, words: ALL_WORDS, ready: () => (journeyEngine.current ?? e).ready,
      arrive: (i: number) => arrive(i), learn: (i: number) => { for (const w of stationWords(i)) { record(w.id, true); record(w.id, true); } hub.current?.refresh(); }, villages: VILLAGES, stations: STATIONS, route: () => route(), openStation: (i: number) => { hub.current?.setFrozen(true); setStation(i); }, travel: (k: number) => { startRoad(k); },
      pickLevel: (w: number, n: number, focus?: Word[], told = true) => { sel.world = w; sel.level = n; levelPicked.current = true; setWorldMap(false); startGame("aventura", focus, undefined, w * LEVELS_PER_WORLD + n + 1, told, told); },
      unlockAll: () => { ALL_WORDS.forEach((w) => { for (let i = 0; i < 3; i++) record(w.id, true); }); S().route = 40; hub.current?.setRoute(40); },
      engage: (k: string, v?: string) => {   // QA hook (scripts/ui-audit.cjs): open each engagement screen
        if (k === "album") setAlbum(true); else if (k === "league") setLeague(true); else if (k === "parent") setParent(true); else if (k === "rest") setRest(true);
        else if (k === "village") enterVillage(v ?? VILLAGES[0].id); else if (k === "nochest") setChestQ([]); else if (k === "shop") setShop((v as Gear) ?? true); else if (k === "palace") { enterPalaceRef.current(v as Place); if (!v) palace.current?.skip(); } else if (k === "gate") { S().palace = undefined; enterPalaceRef.current(); } else if (k === "bakery") setBakery(true); else if (k === "camino") setPath(true); else if (k === "missions") setMissionsOpen(true); else if (k === "settings") setSettings(true); else if (k === "picker") setPicker(true);
        else if (k === "forge") setForge({ piece: PIECES[0].id, tier: 2 }); else if (k === "cross") setCross("story"); else if (k === "celeste") setCeleste(true); else if (k === "barrier") setBarrier(0);
        else if (k === "practice") {
          const items = distinct(ALL_WORDS, 7);
          introduceForm(items.pop()!);
          setMeet({lesson: {id: "practice", basics: [], items: items.slice(0, Number(v)), again: false, how: []}, go: () => {}});
        }
        else if (k === "world") setWorld(true); else if (k === "teach") { const l = lessonFor("parejas"); if (l) setMeet({ lesson: l, go: () => {} }); }
        else if (k === "letter") setLetter(true); else if (k === "daily") setDaily({ days: 3, coins: 20, chest: true, rested: true, weeks: 3, weekReset: false });
        else if (k === "chest") { setScreen("result"); setChestQ([{ type: "chest", kind: v === "camp" ? "camp" : "milestone", reason: "qa" }]); }
        else if (k === "card") showGrant([{ type: "card", id: v ?? "casa", dup: false, rarity: "golden" } as never]);
        else if (k === "visitor") { setScreen("result"); setVisitor((v ?? "mercader") as VisitorId); setVisitorOpen(true); }
      },
      sharpness: drawAt, road: (k: number) => startRoad(k), path: (k: number, met = true) => startPath(k, met), closeAll: () => { setJourney(null); setMeet(null); setWorld(false); setStation(null); setSettings(false); setShop(false); setBakery(false); palace.current?.setFrozen(false); setPath(false); setMissionsOpen(false); setForge(null); setDaily(null); setBarrier(null); setCross(null); setCeleste(false); setDialog(null); setWorldMap(false); setResult(null); setPicker(false); setAlbum(false); setLeague(false); setParent(false); setRest(false); setChestQ([]); setVisitorOpen(false); setLetter(false); hub.current?.setFrozen(false); }, uiLines: () => (box.current ? [...new Set(annotateSpeakable(box.current))] : []), hasClip, lesson: (g: string) => startGame(g), setRoute: (r: number) => { S().route = r; hub.current?.setRoute(r); },
    };
    return () => { e.stop(); eng.current = null; };
  }, [goHub, startGame]);

  // Every button of the app's own screens clicks under the finger (games and roads have their own sounds).
  useEffect(() => {
    const click = (e: Event) => { const b = (e.target as Element | null)?.closest?.("button"); if (!b || screenRef.current === "play" || b.closest("[data-path],[data-meet]")) return; sound(b.matches("[data-close]") ? "close" : "tap", { vol: 0.5 }); };
    window.addEventListener("pointerdown", click, { capture: true, passive: true }); return () => window.removeEventListener("pointerdown", click, { capture: true });
  }, []);
  // EVERYTHING YOU CAN READ, YOU CAN HEAR: mark every visible Spanish text (tap = speak). See speakable.ts.
  useEffect(() => { englishOn(); if (box.current) annotateSpeakable(box.current); });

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
    const unwatch = observeSize(box.current!, fit);
    window.visualViewport?.addEventListener("resize", fit);
    return () => { unwatch(); window.visualViewport?.removeEventListener("resize", fit); document.removeEventListener("gesturestart", noZoom as EventListener); document.removeEventListener("gesturechange", noZoom as EventListener); };
  }, []);

  // ---------------------------------------------------------------- helpers
  const hudRow = useFitRow();
  const s = S();
  /** A chest's armor piece goes through the existing forge (armor only helps PLAY, never learning). */
  const giveGear = () => {
    const s = S(), can = PIECES.filter((p) => tierOf(p.id) < MAX_TIER);
    if ((s.gearGot ?? 0) >= (engageState().gearDue ?? 0)) return;
    atomic(() => { // the piece, and the note that it was handed over
    s.gearGot = (s.gearGot ?? 0) + 1;
    s.chests = (s.chests ?? 0) + 1;
    if (armorComes()) { const p = can[Math.floor(Math.random() * can.length)], tier = gift(p.id); const give = () => { setMeet(null); setForge({ piece: p.id, tier, chest: true }); say(chestLine(p.es, MATERIALS[tier - 1].es)); }, w = armorWord(p.id);
      if (w && stageOf(w.id) === 0) setMeet({ lesson: { id: "forge", basics: [], items: [w], again: false, how: [] }, go: give, exit: give }); else give(); }
    else { s.coins += CHEST_COINS; say(T.chestCoins); }
    commit();
    });
  };
  // Armor he earned but was not given yet: from the chest in the day's gift, for the completed cards of a stop, or because the phone died first. It comes on the map, in a quiet moment.
  const owedGear = (engageState().gearDue ?? 0) > (s.gearGot ?? 0);
  useEffect(() => { if (!owedGear || !showHubControls || people || chestQ.length || forge) return; const h = window.setTimeout(giveGear, 900); return () => window.clearTimeout(h); });
  useEffect(() => { if (!inRound) return; const h = window.setInterval(() => { if (document.visibilityState === "visible") playing(); }, 20e3); return () => window.clearInterval(h); }, [inRound]); // the minutes of today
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
  const showingResult = screen === "result" && result && !chestQ.length && !visitorOpen && !letter && !meet && !forge && !picker && !shop;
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
      // The spoken name can delay this callback. Recheck the active save at launch.
      if (wi * LEVELS_PER_WORLD + ni > firstOpenAdventure()) return;
      levelRef.current = null;
      sel.world = wi; sel.level = ni; levelPicked.current = true;
      setWorldMap(false); setNoNew(false); stopSpeaking(); startGame("aventura");
    };
    if (naming.current) naming.current.play ??= play;
    else play();
  };
  const nextAdventureLevel = worldMap ? firstOpenAdventure() : 0;
  useLayoutEffect(() => {
    if (worldMap) box.current?.querySelector("[data-adventure] .pal-next")?.closest("section")?.scrollIntoView({ block: "center" });
  }, [worldMap, wide, nextAdventureLevel]);
  const journeyPlay = (close: () => void) => {
    const n = nextStep();
    return <PlayPicture image={<Art n={n.kind === "game" ? `icon-${n.game}` : "gateopen"} px={90} />}
      onGo={() => { close(); doNext(n); }} />;
  };
  const exitGame = () => {
    journeyEngine.current?.session?.flushWin();
    setJourney(null);
    eng.current?.session?.flushWin(); // a win that was already decided is paid before he goes
    window.clearTimeout(goldenTimer.current);
    stopSpeaking(); leaveSession(); flushEngage(); const owed = engageState().pendingChests;
    if (!owed?.length) return goHub();
    const e = eng.current!; e.session = null; e.swipe = false; e.setScene(fullView(new TitleScene())); // the bar of miles was full: he leaves the game, not his chest
    setPathRun(null); setMeet(null); setResult(null); setPrompt(null); setDpadOn(false); setChestQ([...owed]); setScreen("result"); say(T.chestFound);
  };
  // A phone is put down and somebody else picks it up. The page is still the old one, perhaps from yesterday: ask who plays, and greet the new day.
  const [people, setPeople] = useState(false), back = useRef<{ left: number; ask: boolean }>({ left: 0, ask: false });
  const calm = useRef(false); calm.current = showHubControls && !people && !chestQ.length;
  const welcome = useCallback(() => {
    if (!calm.current) return;
    if (back.current.ask) { back.current.ask = false; hub.current?.setFrozen(true); setPeople(true); }
    else if (dailyChecked.current !== dayKey()) goHub();
  }, [goHub]);
  useEffect(() => {
    const seen = () => {
      if (document.visibilityState === "hidden") { back.current.left = Date.now(); return; }
      if (back.current.left && Math.abs(Date.now() - back.current.left) > 10 * 60e3 && players().length > 1) back.current.ask = true;
      welcome();
    };
    document.addEventListener("visibilitychange", seen); return () => document.removeEventListener("visibilitychange", seen);
  }, [welcome]);
  useEffect(() => { if (showHubControls) welcome(); }, [showHubControls, welcome]);

  return (
    <div ref={box} onClick={(e) => { const t = sayTarget(e.target); if (t) say(t); }} data-glass style={GLASS_ROOM} className="fixed flex items-center justify-center overflow-hidden bg-linear-to-b from-sky-900 via-indigo-900 to-slate-900 select-none touch-none">
      <style>{GLASS_CSS}</style>
      {screen === "hub" && walking && <span data-beat={hub.current?.motion} />}
      {screen !== "boot" && screen !== "title" &&
        <div key={meet ? "lesson" : chestQ.length ? "chest" : screen} aria-hidden className="pal-pass" />}
      {/* a path fills the whole screen; the board above it only carries messages meanwhile */}
      {/* AVENTURA, choose a level: real pixels, so every button is thumb-size upright and sideways. A world says its name when touched. */}
      {worldMap && (
        <div data-page data-adventure className="absolute inset-0 z-40 flex flex-col bg-linear-to-b from-sky-900 to-indigo-950">
            <div className="mx-auto flex w-full max-w-[704px] items-center gap-3 px-3 py-2">
              <button aria-label="Volver" className="h-[48px] w-[48px] shrink-0 rounded-2xl bg-white text-[22px] font-extrabold text-slate-800 shadow active:scale-95" onClick={() => { naming.current = null; stopSpeaking(); setWorldMap(false); hub.current?.setFrozen(false); if (screenRef.current === "result") goHub(); }}>✕</button>
              <button className="min-h-[48px] flex-1 text-left text-[22px] font-black leading-tight text-white" data-line="Aventura del Peregrino" onClick={() => nameWorld("Aventura del Peregrino")}>Aventura del Peregrino</button>
            </div>
            <div className="touch-pan-y overflow-y-auto px-3 pb-6">
            <div className="mx-auto grid max-w-[680px] gap-3 landscape:grid-cols-2">
              {WORLDS.map((w, wi) => {
                const prevDone = wi * LEVELS_PER_WORLD <= nextAdventureLevel;
                return (
                  <section key={w.id} className={`relative isolate overflow-hidden rounded-3xl border border-white/25 bg-sky-800 p-3 shadow-lg ${prevDone ? "" : "opacity-75"}`}>
                    <img alt="" src={`${(window as unknown as { __HERO_BASE?: string }).__HERO_BASE || "/hero/"}bg/${w.id}.webp`} className="absolute inset-0 -z-10 h-full w-full object-cover" />
                    <button className="mb-10 flex min-h-[44px] items-center gap-2 rounded-full bg-indigo-950/80 px-3 text-[19px] font-extrabold text-white active:scale-95" data-line={w.es} onClick={() => nameWorld(w.es)}><Art flat n="r-speaker" px={28} />{w.es}</button>
                    <div className="grid grid-cols-4 gap-2">
                      {Array.from({ length: LEVELS_PER_WORLD }).map((_, ni) => {
                        const st = S().lv?.[levelKey(wi, ni)] ?? 0;
                        const index = wi * LEVELS_PER_WORLD + ni, next = index === nextAdventureLevel, open = index <= nextAdventureLevel;
                        return (
                          <button key={ni} data-adventure-level={index} disabled={!open} className={`flex min-h-[64px] flex-col items-center justify-center rounded-2xl font-black shadow active:scale-95 ${next ? "pal-next bg-emerald-700 text-white ring-4 ring-amber-200" : open ? "bg-white text-indigo-950" : "bg-indigo-950/75 text-sky-100"}`} onClick={() => chooseLevel(wi, ni)}>
                            <span className="text-[20px] leading-tight">{wi + 1}-{ni + 1}</span>
                            {!open ? <Art flat n="mdlock" px={24} /> : st ? <span className={`text-[16px] leading-tight ${next ? "text-amber-200" : "text-amber-700"}`}>{"★".repeat(st) + "☆".repeat(3 - st)}</span> : <span className="text-[20px] leading-tight text-amber-200">▶</span>}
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
      {meet && <CheckedMeet focus={meet.focus} key={meet.lesson.id + meet.lesson.items.map((w) => w.id).join()} lesson={meet.lesson} onExit={() => { setMeet(null); (meet.exit ?? goHub)(); }}
        onMet={(w) => {
          const first = stageOf(w.id) === 0;
          introduceForm(w);
          if (first) {
            if (!/^ord-/.test(w.id) && !(/[ ]/.test(w.es) && /^ph-/.test(w.id))) onAnswer(w.id, true, { game: meet.lesson.id, meet: true });
          }
          commit();
        }}
        onDone={() => { setMeet(null); meet.go(); }} />}
      {correction && screen === "play" && !onPath && createPortal(
        <div data-solution={correction.es} className="fixed inset-0 z-[1450] flex touch-none items-center justify-center bg-[#061636]/65" onPointerDown={e => e.preventDefault()}>
          <style>{`@keyframes revealAnswer{0%{transform:translateY(9px) scale(.94)}70%{transform:scale(1.045)}}
            @media(prefers-reduced-motion:no-preference){[data-solution]>div{animation:revealAnswer .32s ease-out}}`}</style>
          <div className={`relative flex items-center justify-center gap-4 rounded-[36px] border-[6px] border-emerald-300 bg-white p-5 text-center text-slate-900 shadow-[0_0_65px_#32f9ba90] ${wide ? "w-[74vw]" : "w-[78vw] flex-col"}`}>
            <svg viewBox="0 0 52 52" aria-hidden className="absolute -right-3 -top-4 h-14 w-14"><circle cx="26" cy="26" r="24" fill="#008860" stroke="white" strokeWidth="3"/><path d="m14 26 8 8 16-17" stroke="white" strokeWidth="6" fill="none" strokeLinecap="round" strokeLinejoin="round"/></svg>
            {correction.emoji && <Pic e={correction.emoji} px={Math.floor(Math.min(innerWidth, innerHeight) * (wide ? .51 : .54))} />}
            <div className={`min-w-0 font-black leading-tight ${wide ? "flex-1" : "w-full"}`}>
              <Fit own text={correction.es} min={16} max={44} />
              {!correction.emoji && <Fit own text={correction.en} min={14} max={25} className="text-slate-600"/>}
            </div>
          </div>
        </div>, document.body)}
      {asking && screen === "play" && <Help id={asking} onDone={() => { delete document.body.dataset.palHelp; setAsking(null); }} />}
      {screen === "play" && curGame === "frases" && !currentPack.current && prompt?.en && prompt.say.includes(" ") && hasClip(prompt.say) &&
        <SentenceCard key={prompt.say} line={prompt.say} />}
      <Told key={shop || forge ? "gear" : "road"} quiet={screen === "play" || !!onPath || !!meet || !!showingResult} />
      {screen === "play" && journey && createPortal(
        <Suspense fallback={<Waiting leave={exitGame} />}>
          <JourneyWorld key={journey.book} launch={{ id: journey.id, level: journey.level, stop: -1 }} onBack={exitGame}
            regular={{ ...journey, engine: journeyEngine, resume: (pack) => { currentPack.current = pack; }, finish: (r, pack) => {
              currentPack.current = pack;
              setJourney(null);
              settle(journey.id, r);
            } }} />
        </Suspense>, document.body)}
      {onPath && (
        <PathGame pack={pathRun.pack} fromStart={pathRun.fromStart} key={pathRun.n} k={pathRun.k} eng={eng} onExit={exitGame}
          onDone={(r) => { setPathRun(null); settle(pathId(pathRun.k), r); }}
          onFail={() => startRoad(pathRun.k, true)} />
      )}
      <div style={{ width: DW * scale, height: DH * scale }} className={`relative ${onPath ? "pointer-events-none" : ""}`}>
        <div style={{ width: DW, height: DH, transform: `scale(${scale})`, transformOrigin: "0 0" }} ref={shell} data-wide={wide || undefined} className={`pal-shell absolute left-0 top-0 overflow-hidden rounded-[28px] ${onPath ? "" : "bg-black shadow-2xl"}`}>
          <canvas ref={cv} style={{ width: DW, height: DH, display: "block", touchAction: "none", visibility: onPath || journey ? "hidden" : undefined }} />
          <div className="pointer-events-none absolute inset-0 font-sans" style={{ fontFamily: '"Baloo 2","Nunito","Trebuchet MS",system-ui,sans-serif' }}>
            {/* ------------------------------------------------ TITLE */}
            {screen === "title" && <Title onPeople={players().length ? () => setPeople(true) : undefined} onStart={() => { if (!played(S())) S().stage = 0; confirmSign(); commit(); if (onChosen) { onChosen(); return; } goHub(); doNext(nextStep()); }} />}

            {/* ------------------------------------------------ VILLAGE */}
            {screen === "village" && vill && (
              <>
                {S().pad !== "arrows" && <StickPad eng={eng} rep={false} />}
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                  <button aria-label="Salir de la aldea" className={`${BTN2} !px-4 !py-2 !text-[26px]`} onClick={() => { stopSpeaking(); say(T.villageLeave); goHub(vill.v.id); }}>🛤️ Salir</button>
                  {/* sideways the counter stands under the way out: beside it it lay on the first thing of every village */}
                  <div className="[[data-wide]_&]:absolute [[data-wide]_&]:left-0 [[data-wide]_&]:top-[106px]"><Pill>🔍 {vill.found}/{vill.total}</Pill></div>
                  <Fit text={vill.v.title.es} max={26} min={18} className="min-w-0 flex-1 text-right font-extrabold text-white drop-shadow-[0_2px_4px_rgba(0,0,0,.7)]" />
                </div>
                <div data-dots="left" className="pointer-events-auto absolute inset-x-3 top-[112px] rounded-[26px] bg-white/95 p-3 shadow-xl [[data-wide]_&]:left-auto [[data-wide]_&]:w-[400px]">
                  {vill.last ? (
                    <>
                      <div className="flex items-center gap-3">
                        <div className="text-[56px] leading-none">{pictureOf(vill.last.es, vill.last.emoji) ? <Pic e={pictureOf(vill.last.es, vill.last.emoji)} px={64} /> : "✨"}</div>
                        <div className="min-w-0 flex-1"><Fit own text={vill.last.es} max={38} className="font-extrabold leading-tight text-slate-800" /><Gloss word en={vill.last.en} /></div>
                        <button aria-label="Escuchar" className="pointer-events-auto h-[88px] w-[88px] shrink-0 rounded-full bg-teal-500 text-[38px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => say(touchLine(vill.last!.es, vill.last!.say))}>🔊</button>
                      </div>
                      <div className="mt-1 text-[24px] font-bold leading-snug text-teal-800">{vill.last.say}</div>
                      <Gloss word en={vill.last.sayEn} />
                    </>
                  ) : (
                    <>
                      <button aria-label="Escuchar" className="float-right ml-2 grid h-[94px] w-[94px] place-items-center rounded-full bg-teal-700 text-[38px] text-white" onClick={() => say(vill.v.intro.es)}>🔊</button>
                      <div className="text-[26px] font-bold leading-snug text-slate-800">{vill.v.intro.es}</div>
                      <Gloss word en={vill.v.intro.en} />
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

            {people && createPortal(<PlayersPage onGo={(id) => { if (id === who()) { setPeople(false); hub.current?.setFrozen(false); if (dailyChecked.current !== dayKey()) goHub(); } else { stopSpeaking(); playAs(id); } }}
              onClose={() => { setPeople(false); hub.current?.setFrozen(false); }} />, document.body)}

            {/* ------------------------------------------------ HUB HUD */}
            {showHubControls && (
              <Joystick size={132} className="bottom-[78px] left-3" onChange={(x, y) => hub.current?.setStick(wide ? -x : y)} />
            )}
            {showHubControls && (
              <>
                <div className="absolute left-3 right-3 top-3 flex items-center gap-2">
                  <Pill>🪙 {s.coins}</Pill>
                  <button aria-label="Mi camino" className="pointer-events-auto min-h-[88px] rounded-3xl bg-white/85 px-4 py-1 text-[26px] font-extrabold text-slate-700 shadow active:translate-y-[2px]" onClick={() => { setPath(true); hub.current?.setFrozen(true); }}>
                    🎮 {cefrNow().cefr} · 📚 {metCount()}
                  </button>
                  <div className="flex-1" />
                  {shows("missions") && <button aria-label="Misiones" className={`${BTN2} !px-4 !py-2 !text-[30px]`} onClick={() => { setMissionsOpen(true); hub.current?.setFrozen(true); }}>🎯</button>}
                  <button aria-label="Armadura" className={`${BTN2} relative !rounded-full grid place-items-center !p-1 !text-[30px] ${upgradable().length ? "animate-pulse ring-4 ring-amber-300" : "ring-2 ring-amber-300"}`} onClick={() => { setShop(true); hub.current?.setFrozen(true); say(T.armor); }}><HeroPic face className="h-[72px] w-[72px] rounded-full" />{upgradable().length ? <span className="absolute -right-1 -top-2 rounded-full bg-amber-400 px-1.5 text-[16px] font-extrabold text-amber-950">⬆</span> : null}</button>
                  <button aria-label="Ajustes" className={`${BTN2} !px-4 !py-2 !text-[30px]`} onClick={() => { setSettings(true); hub.current?.setFrozen(true); }}>⚙️</button>
                </div>
                <div className="absolute right-3 top-[116px] flex flex-col gap-3 [[data-wide]_&]:right-[312px] [[data-wide]_&]:top-3 [[data-wide]_&]:flex-row-reverse [[data-wide]_&]:items-center">
                  {shows("map") && <button aria-label="El mapa" className={`${BTN2} !rounded-full !p-2 !text-[34px] ring-4 ring-amber-300`} onClick={() => { setWorld(true); hub.current?.setFrozen(true); }}>🗺️</button>}
                  {shows("album") && <button aria-label="Álbum" className={`${BTN2} !rounded-full !p-2 !text-[28px]`} onClick={() => { setAlbum(true); hub.current?.setFrozen(true); }}>📖</button>}
                  {shows("league") && rules().competition && <button aria-label="Liga" className={`${BTN2} !rounded-full !p-2 !text-[28px]`} onClick={() => { setLeague(true); hub.current?.setFrozen(true); }}>🏆</button>}
                  <div className="rounded-full bg-white/85 px-2 py-1 text-center text-[16px] font-extrabold text-amber-700 shadow" title="millas">🥾 {Math.round(engageState().miles)}</div>
                  {engageState().ws.n > 0 && <div className="rounded-full bg-white/85 px-2 py-1 text-center text-[16px] font-extrabold text-red-600 shadow" title="semanas">🔥 {engageState().ws.n}</div>}
                </div>
                {(players().length > 1 || nameOf(who())) && <button aria-label="¿Quién juega?" data-who className="pointer-events-auto absolute left-3 top-[116px] grid h-[88px] w-[88px] place-items-center rounded-full bg-white/90 shadow-[0_5px_0_rgba(0,0,0,.25)] ring-4 ring-amber-300 active:translate-y-[2px]" onClick={() => { setPeople(true); hub.current?.setFrozen(true); }}><Pic e={pictureOf(signOf(who()))} px={66} />{nameOf(who()) && <span data-own className="absolute -bottom-3 left-1/2 max-w-[132px] -translate-x-1/2 truncate rounded-full bg-[#081939] px-2.5 text-[18px] font-extrabold leading-[26px] text-white">{nameOf(who())}</span>}</button>}
                <div className="absolute bottom-5 left-[152px] right-4 flex justify-end [[data-wide]_&]:left-[36%] [[data-wide]_&]:justify-center"><NextButton go={doNext} /></div>
              </>
            )}

            {fed.length > 0 && <div data-fed className="pal-fed pointer-events-none absolute inset-x-0 top-[38%] z-40 flex justify-center gap-4">{fed.map((f) => <div key={f.id} className="flex items-center gap-2 rounded-[30px] bg-white/95 px-5 py-3 text-[64px] font-extrabold text-emerald-700 shadow-2xl ring-8 ring-amber-300">{f.icon}<span className="text-[44px]">+1</span><Art n={f.pic} px={72} /></div>)}</div>}

            {/* ------------------------------------------------ PLAY HUD */}
            {screen === "play" && !pathRun && !journey && (
              <>
                <div ref={hudRow} className="absolute left-3 right-3 top-3 flex items-center gap-2 [[data-wide]_&]:gap-1.5">
                  <button aria-label="Salir" className={`${BTN2} !min-h-0 !min-w-[70px] shrink-0 !px-0 !py-1 !text-[28px]`} onClick={exitGame}>✕</button>
                  {hud && !curGame.startsWith("examen") && (
                    <div className="flex h-[52px] shrink-0 items-center gap-1 whitespace-nowrap rounded-full bg-white/80 px-3 text-[26px] font-extrabold text-rose-600 [[data-wide]_&]:gap-0.5 [[data-wide]_&]:px-2 [[data-wide]_&]:text-[23px]">
                      {hud.maxLives > 3 ? <span>❤️{hud.lives}</span> : Array.from({ length: hud.maxLives }).map((_, i) => <span key={i} className={i < hud.lives ? "" : "opacity-25 grayscale"}>❤️</span>)}
                      <Guards arcade key={curGame} shield={hud.shield} revive={hud.revive} className="text-sky-800" />
                    </div>
                  )}
                  <div data-arcade-notices className="pointer-events-none flex shrink-0 items-center gap-1 empty:hidden" />
                  {/* the coins, and behind them how far it is to the flag: the plate fills up with every right answer */}
                  <div data-goal className={`relative flex h-[52px] min-w-fit flex-1 items-center overflow-hidden whitespace-nowrap rounded-full px-3 text-[24px] font-extrabold [[data-wide]_&]:px-2 [[data-wide]_&]:text-[21px] ${featuredNow ? "bg-fuchsia-500 text-white" : "bg-white/80 text-amber-800"} ${goldenActive() ? "ring-4 ring-amber-300 shadow-[0_0_18px_#fcd34d]" : ""}`}><span className={`absolute inset-y-0 left-0 transition-all duration-500 ${featuredNow ? "bg-fuchsia-300/50" : "bg-linear-to-r from-amber-300 to-emerald-300"}`} style={{ width: `${hud?.progress ? 8 + (hud.progress / hud.goal) * 92 : 0}%` }} /><span className="relative flex items-center">{goldenActive() ? "🌟" : "⭐"}{hud?.score ?? 0}{featuredNow && <span className="text-[18px]"> ×2</span>}</span><span className="relative ml-auto flex items-center pl-1 text-[clamp(14px,4vw,19px)] tabular-nums">{hud && <>{hud.progress}/{hud.goal}</>}<Art n="e-flag" px={25} e="🏁" /></span></div>
                </div>
                {prompt && (
                  <div data-done={prompt.done ? "" : undefined} className={`pointer-events-auto absolute left-3 right-3 top-[76px] flex items-center gap-3 rounded-3xl bg-white/92 px-4 py-2 shadow-lg ${correction ? "invisible" /* the next question waits until the right answer has been seen and heard */ : ""} ${prompt.done ? "ring-4 ring-emerald-400" : ""}`}>
                    <button aria-label="Escuchar" className="h-[60px] w-[60px] shrink-0 rounded-full bg-teal-500 text-[30px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => { const scene = eng.current?.scene; if (scene?.replay) scene.replay(); else say(prompt.say); }}>🔊</button>
                    {prompt.emoji && <div className="text-[54px] leading-none"><Pic e={prompt.emoji} px={54} /></div>}
                    {(() => { // Spanish on top, its English under it; a sign (♫ ⚡ ◆) stands alone; nothing yet = "listen, then touch"
                      const { es, sub } = prompt, sign = sub && !/[\p{L}\d]/u.test(sub) ? sub : "", spanish = es ?? (sub && sub === prompt.say ? sub : undefined), asked = !sign && sub && sub !== spanish ? sub : undefined, help = wordEn() ? prompt.en : undefined;
                      if (spanish || asked) return <Ask es={spanish} en={asked ?? help} asked={!!asked} wide={wide} />;
                      if (sign) return <div data-ask className="min-w-0 flex-1 whitespace-nowrap text-[34px] font-extrabold leading-none text-orange-700">{sign}</div>;
                      return <div data-ask className={`min-w-0 flex-1 leading-tight ${wide ? "flex items-center gap-4 overflow-hidden whitespace-nowrap" : ""}`} /* sideways in one row: two rows covered the ✓ strip below */>{!prompt.emoji && <div role="img" aria-label={SHOOTERS.has((eng.current?.session as Session | null)?.def.id ?? "") ? T.shootWord : T.tapWord} className="text-[40px] leading-none">👂&nbsp;<span className="text-slate-400">▸</span>&nbsp;{SHOOTERS.has((eng.current?.session as Session | null)?.def.id ?? "") ? "🎯" : "👆"}</div>}<Gloss word en={prompt.en} /></div>;
                    })()}
                    <button aria-label="Pista" disabled={!hud || hud.hints <= 0} className="h-[60px] shrink-0 rounded-2xl bg-amber-300 px-3 text-[26px] font-extrabold text-amber-900 shadow-[0_4px_0_#b7791f] active:translate-y-[2px] disabled:opacity-35" onClick={() => (eng.current?.session as Session | null)?.useHint()}>💡{hud ? hud.hints : 0}</button>
                  </div>
                )}
                {dpadOn && (S().pad === "arrows" ? (curGame === "aventura" ? <PlatformPad eng={eng} /> : <DPad eng={eng} rep={!!GAME_BY_ID[curGame]?.repeat} />) : curGame === "aventura" ? <PlatformStick eng={eng} /> : <StickPad eng={eng} rep={!!GAME_BY_ID[curGame]?.repeat} />)}
              </>
            )}

            {/* ------------------------------------------------ RESULT */}
            {screen === "play" && !onPath && <Toasts items={toasts} />}
            {screen === "play" && !onPath && <GoldenRibbon />}
            {album && <AlbumPanel wide={wide} play={journeyPlay(() => { setAlbum(false); palace.current?.setFrozen(false); })} route={route()} say={say} onClose={() => { setAlbum(false); hub.current?.setFrozen(false); palace.current?.setFrozen(false); }} />}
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
                  const state = engageState(), remaining = (state.pendingChests ?? chestQ).slice(1); // a card from this chest may have filled the bar for the next one
                  delete state.revealed;
                  state.pendingChests = remaining;
                  setChestQ(remaining);
                  flushEngage();
                  if (!remaining.length && !result) goHub();
                  if (contents.some((g) => g.type === "gear")) giveGear();
                  else if (remaining.length) say(T.chestFound);
                  else if (result) say(result.said);
                }} />
            )}
            {screen === "result" && chestQ.length === 0 && visitorOpen && visitor && (
              <VisitorPanel id={visitor} say={say} onClose={() => setVisitorOpen(false)} onGo={() => visitorGo(visitor)} />
            )}
            {letter && <Letter onClose={() => setLetter(false)} />}
            {showingResult && result && (() => {
              const onRoad = roadRef.current != null, adv = result.gameId === "aventura" && !onRoad, again = () => { const retry = result.win ? undefined : currentPack.current, k = pathOf(result.gameId); if (k != null) startPath(k,false,undefined,retry); else { if(adv) levelPicked.current=true; startGame(result.gameId, undefined, undefined, eng.current?.session?.level ?? lastLevel.current,false,false,undefined,retry); } };
              const next = result.win && !onRoad && !missionRef.current && !returnVillage.current, back = () => (returnVillage.current ? enterVillage(returnVillage.current) : goHub());
              const big = (es: string, art: string, e: string, go: () => void) => <button className={`${btn} pal-next flex items-center gap-3 !rounded-[30px] bg-emerald-500 !px-6 !py-2 text-white ring-4 ring-white`} onClick={go}><Art n={art} px={72} e={e} /><span className="text-[30px]">{es}</span><span className="text-[34px]">▶</span></button>;
              const doors: Door[] = [];
              const road = pathOf(result.gameId);
              if (road != null && !result.win && S().camp?.k === road && S().camp!.left > 0) {
                doors.push({ es: "Desde el principio", art: "e-rewind", go: () => startPath(road,false,undefined,currentPack.current,true) });
              }
              if (adv && result.win) {
                const ahead = sel.world * LEVELS_PER_WORLD + sel.level + 1;
                const lr = levelRef.current;
                // Continue a station within its own ten scores. Only the album can continue past them.
                const station = lr?.game === "aventura" && lr.level < LEVELS ? lr : null;
                if (station || ahead <= firstOpenAdventure()) {
                  const go = () => station ? playAt(station.station, station.game, station.level + 1)
                    : chooseLevel(Math.floor(ahead / LEVELS_PER_WORLD), ahead % LEVELS_PER_WORLD);
                  doors.push(ahead % LEVELS_PER_WORLD ? { es: "Siguiente nivel", art: "r-hillflag", e: "⏭", go }
                    : { es: "Mundo siguiente", e: "🌍", go });
                }
              }
              const advance = !next && adv ? doors.shift() : undefined;
              const home = result.win && !onRoad && !next && !advance;
              if (adv) doors.push({ es: "Niveles", e: "🗺️", go: () => { levelPicked.current = false; setWorldMap(true); setResult(null); } });
              if (result.win) doors.push({ es: "Otra vez", art: "e-rewind", e: "🔁", go: again });
              if (!onRoad) doors.push({ es: "Otro juego", art: "e-gamepad", e: "🎮", go: () => setPicker(true) });
              if (!home && !next && !(onRoad && result.win)) doors.push(returnVillage.current ? { es: "A la aldea", pic: pictureOf("la aldea"), e: "🏘️", go: back } : { es: "Al camino", pic: pictureOf("el camino"), e: "🛤️", go: back });
              return (
                <ResultPage wide={wide} key={`${result.gameId}${result.said}`} r={result} said={result.said} summary={summary} say={say} doors={doors}
                  main={next ? <JourneyButton kind="light" i={levelRef.current?.station ?? route()} go={back} />
                    : !result.win ? <JourneyButton kind="retry" i={roadRef.current ?? levelRef.current?.station ?? route()} game={onRoad ? undefined : result.gameId} go={again} />
                    : onRoad ? <JourneyButton kind="arrival" i={roadRef.current! + 1} go={back} />
                    : advance ? big(advance.es, advance.art ?? "gateopen", advance.e ?? "▶", advance.go)
                    : returnVillage.current ? big("A la aldea", `st${1 + STATIONS.findIndex((st) => STATION_VILLAGE[st.id] === returnVillage.current)}`, "🏘️", back) : big("Al camino", "gateopen", "🛤️", back)}
                  extra={<>
                    {!result.chest && upgradable().length > 0 && <button data-upgrade className="pointer-events-auto flex min-h-[88px] animate-pulse items-center gap-2 rounded-3xl bg-amber-300 px-4 text-[24px] font-extrabold text-amber-950 shadow-[0_5px_0_#b7791f]" onClick={() => route() >= PALACE_STOP ? enterPalace("forge") : setShop(true)}><Art n="mkhammer" px={62} e="🔨" />{upgradable().slice(0, 2).map((g) => <PieceIcon key={g} piece={g} tier={tierOf(g) + 1} size={58} />)}<Art n="pbcastle" px={72} e="🏰" /></button>}
                    {visitor && !visitorOpen && chestQ.length === 0 && <button aria-label={VIS[visitor].es} className="pointer-events-auto grid h-[92px] w-[92px] place-items-center rounded-full bg-indigo-500 shadow-[0_5px_0_rgba(0,0,0,.35)] ring-4 ring-white" onClick={() => setVisitorOpen(true)}><Visitor id={visitor} px={72} /></button>}
                  </>} />
              );
            })()}
            {picker && (
              <Card dark list>
                <div className="text-center text-[34px] font-extrabold text-white">¿Otro juego?</div>
                <Gloss en="Another game?" className="!text-center !text-slate-300" />
                <div className="mt-3 grid grid-cols-2 gap-3 [[data-wide]_&]:grid-cols-4">
                  {suggestions.map((g) => (
                    <button data-suggestion={g.id} key={g.id} className="pointer-events-auto flex min-w-0 flex-col items-center justify-center rounded-[34px] bg-linear-to-b from-white to-sky-100 p-4 text-center shadow-lg active:scale-95" onClick={() => { stopSpeaking(); levelRef.current = null; levelPicked.current = false; setNoNew(false); startGame(g.id); }}>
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
                <div data-lid className="absolute inset-x-3 bottom-3 z-20 flex flex-wrap items-center justify-center gap-x-5 gap-y-3 rounded-[28px] bg-white/97 p-4 shadow-2xl [[data-wide]_&]:inset-x-3 [[data-wide]_&]:mx-auto [[data-wide]_&]:w-fit [[data-wide]_&]:max-w-[calc(100%-24px)] [[data-wide]_&]:flex-nowrap">
                  <div className="flex min-w-0 basis-full items-start justify-center gap-2 [[data-wide]_&]:shrink [[data-wide]_&]:basis-auto">
                    {[{ st: from, n: k + 1 }, null, { st: to, n: k + 2 }].map((x) => x ? (
                      <button key={x.n} onClick={() => say(x.st.es)} className="pointer-events-auto flex w-[190px] min-w-0 shrink flex-col items-center text-center"><Art n={`st${x.n}`} px={112} e={x.st.icon} /><span className="text-[23px] font-extrabold leading-[1.08] text-indigo-800">{x.st.es}</span></button>
                    ) : <span key="way" className="flex shrink-0 items-center gap-1 pt-7 text-[34px] font-black text-amber-500">▶<Art n="mdrun" px={72} e="👟" />▶</span>)}
                  </div>
                  {!again && !ready && <div className="flex items-center gap-3 text-[40px]"><Art n="e-gamepad" px={54} e="🎮" /><Wins n={winsAt(k)} size={40} /></div>}
                  <div className="flex shrink-0 items-center gap-3">
                    {ready ? <JourneyButton kind="road" i={k} go={() => doNext({ kind: "road", k })} /> : k === route() && <NextButton go={doNext} />}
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
              const go = (game: string, level: number) => doNext({ kind: "game", i, game, level });
              const next = nextStep(), ready = canTravelOn(i);
              const why = i === route() && i < STATION_COUNT - 1 && !ready && <div className={wide ? "shrink-0" : "mt-2 shrink-0"}><Line t={T.threeGames} wide={wide} /></div>; // what the three games are for; sideways beside the name, so that the games keep their room
              return (
                <div data-station-id={st.id} className="absolute inset-x-3 bottom-3 z-20 flex max-h-[96%] flex-col rounded-[28px] bg-white/97 p-4 shadow-2xl">
                  <div className="flex shrink-0 items-center gap-3">
                    <Art n={`st${i + 1}`} px={92} e={st.icon} />
                    <div className="min-w-0 flex-1">
                      <div className="text-[17px] font-bold uppercase tracking-wide text-slate-400">Parada {i + 1} de {STATION_COUNT}</div>
                      <div className="text-[28px] font-extrabold leading-tight text-indigo-700">{st.es}</div>
                      <Gloss en={st.en} />
                    </div>
                    {wide && why}
                    <button aria-label="Escuchar" className="pointer-events-auto h-[94px] w-[94px] shrink-0 rounded-full bg-teal-500 text-[38px] text-white shadow-[0_4px_0_#0f766e] active:translate-y-[2px]" onClick={() => sayAll(cardOf(i))}>🔊</button>
                  </div>
                  <div className="mt-2 flex shrink-0 items-center gap-2">
                    {i < STATION_COUNT - 1 && <Wins n={winsAt(i)} size={34} />}
                    <span className="text-[20px] font-bold text-slate-600">📚</span>
                    <div className="h-4 flex-1 overflow-hidden rounded-full bg-slate-200"><div className="h-full rounded-full bg-emerald-400" style={{ width: `${(pr.learned / Math.max(1, pr.total)) * 100}%` }} /></div>
                    <span className="text-[18px] font-bold text-slate-500">{pr.learned}/{pr.total}</span>
                  </div>
                  {!wide && why}
                  {/* only the games move: the way out stays where a small thumb can find it, on every phone */}
                  <div className="pointer-events-auto mt-2 grid min-h-0 gap-2 overflow-y-auto overscroll-contain [[data-wide]_&]:grid-flow-col [[data-wide]_&]:auto-cols-fr">
                    {games.map((gid) => {
                      const gd = GAME_BY_ID[gid]; if (!gd) return null;
                      const level = nextLevel(i, gid), active = next.kind === "game" && next.i === i && gid === next.game, shut = !gameOpen(i, gid);
                      const stars = (lv: number) => S().cleared?.[stationLevelKey(st.id, gid, lv)] ?? 0;
                      const campaign = !shut && !!onWorld && Object.hasOwnProperty.call(campaigns, gid);
                      const mission = campaign ? nextMission(gid as WorldId, S().cleared) : level;
                      const replay = Array.from({ length: shut ? 0 : level - 1 }, (_, k) => k + 1);
                      return (
                        <div key={gid} className="relative min-w-0 rounded-3xl bg-indigo-50 p-2">
                          <button data-game={gid} data-level={level} data-shut={shut ? "" : undefined} aria-disabled={shut || undefined} className={`pointer-events-auto flex w-full items-center gap-3 rounded-3xl p-3 [[data-wide]_&]:flex-col ${shut ? "bg-slate-300 text-slate-600 grayscale" : `shadow-md active:scale-95 ${active ? "pal-next bg-emerald-600 text-white" : "bg-white text-indigo-950"}`}`} onClick={() => shut ? say(T.greenFirst) : go(gid, level)}>
                            <span style={campaign && wide ? {paddingRight: 138} : undefined}><Art n={`icon-${gid}`} px={wide ? 104 : 126} e={gd.icon} /></span>
                            <span className="min-w-0 flex-1 [[data-wide]_&]:w-full">
                              <Fit text={gd.name.es} max={31} min={21} className="font-extrabold leading-tight" />
                              {menuEn() && <span data-en className="block"><Fit text={gd.name.en} max={21} min={16} className="font-semibold leading-tight" /></span>}
                            </span>
                            {shut ? <Art n="mdlock" px={64} e="🔒" /> : <span className={`rounded-full px-5 py-1 text-[26px] font-extrabold ${active ? "bg-amber-300 text-indigo-950" : "bg-indigo-100"}`}>Nivel {level}/{LEVELS} ▶</span>}
                          </button>
                          {campaign && <button data-campaign={gid} className={`pointer-events-auto rounded-2xl bg-indigo-900 text-[30px] font-bold leading-none text-white shadow-md active:scale-95 ${wide ? "absolute right-5 top-5 h-[104px] w-[144px]" : "mt-2 min-h-[94px] w-full"}`} onClick={() => { stopSpeaking(); onWorld?.({id: gid as WorldId, level: mission, stop: i}); }}>
                            3D ▶{wide ? <br /> : "　"}{mission}/15
                          </button>}
                          {replay.length > 0 && (
                            <details className="pointer-events-auto mt-2">
                              <summary className="flex min-h-[94px] cursor-pointer items-center justify-center gap-3 rounded-2xl bg-white text-[24px] font-extrabold text-indigo-900" onClick={() => speakSpanish("Otra vez")}>
                                <Art n="e-rewind" px={52} /> Otra vez
                              </summary>
                              <div className="mt-2 grid grid-cols-5 gap-2 [[data-wide]_&]:grid-cols-4">
                                {replay.map((lv) => <button key={lv} aria-label={`Nivel ${lv}`} className="min-h-[94px] rounded-xl bg-white text-[28px] font-black text-indigo-950 shadow active:scale-95" onClick={() => go(gid, lv)}>
                                  {lv}<div className="text-[20px] leading-none text-amber-500">{"★".repeat(stars(lv))}</div>
                                </button>)}
                              </div>
                            </details>
                          )}
                        </div>
                      );
                    })}
                  </div>
                  <div className="mt-3 flex shrink-0 flex-wrap gap-2 [&_button]:min-h-[94px]">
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
                <Row><NextButton go={n => { setCeleste(false); doNext(n); }} /><Go es="Seguir" art="pbcrown" e="👑" go={() => setCeleste(false)} /></Row>
              </StagePage>
            )}

            {/* ------------------------------------------------ SHOP */}
            {missionsOpen && <MissionsPanel wide={wide} onClose={() => { setMissionsOpen(false); hub.current?.setFrozen(false); }}
              onGo={m => {
                setMissionsOpen(false); setNoNew(false);
                startGame(m.game, m.pack?.words ?? [], m);
                if (!m.pack) focusRef.current = null;
                missionRef.current = m;
              }} />}
            {world && screen === "hub" && <WorldMap at={hub.current?.at ?? route()} wide={wide} say={say} onGo={travel} onNext={() => { setWorld(false); doNext(nextStep()); }} onPalace={() => { setWorld(false); enterPalace(); }} onClose={() => { setWorld(false); hub.current?.setFrozen(false); }} hero={<HeroPic face className="h-full w-full rounded-full ring-4 ring-amber-300" />} />}
            {path && <ProgressPanel wide={wide} hero={<HeroPic face className="h-full w-full rounded-full" />} play={journeyPlay(() => setPath(false))} onClose={() => { setPath(false); hub.current?.setFrozen(false); }} />}
            {shop && <Armory key={shop === true ? "hall" : shop} smith={screen === "palace" || route() < PALACE_STOP} first={shop === true ? undefined : shop} wide={wide} say={say} onClose={() => { setShop(false); hub.current?.setFrozen(false); palace.current?.setFrozen(false); re(); }} onPalace={() => { if (route() >= PALACE_STOP) { setShop(false); enterPalace("forge"); } }} />}
            {bakery && <Bakery wide={wide} say={(t, then) => speakSpanish(t, undefined, then)} onClose={() => { setBakery(false); palace.current?.setFrozen(false); re(); }} />}
            {forge && <Armory gift={forge} wide={wide} say={say} onClose={() => { setForge(null); re(); }} onPalace={() => {}} />}
            {settings && (
              <SettingsPanel wide={wide} refresh={re} onPeople={() => { setSettings(false); setPeople(true); }} onParents={() => { setSettings(false); setParent(true); }}
                onClose={() => { setSettings(false); hub.current?.setFrozen(false); }} />
            )}
          </div>
        </div>
      </div>
    </div>
  );
}

function SettingsPanel({ wide, refresh, onParents, onPeople, onClose }: { wide: boolean; refresh: () => void; onPeople: () => void; onParents: () => void; onClose: () => void }) {
  const s = S();
  const [credits, showCredits] = useState(false);
  /** upright on a short phone (or with the bars of the browser): everything a little closer, so that the four big switches keep their room */
  const low = !wide && innerHeight / innerWidth < 1.75, tight = wide || low;
  const change = (line: string, sample = false) => {
    commit(); refresh();
    speakSpanish(line, undefined, sample ? () => { if (document.querySelector("[data-voice-speed]")) speakSpanish("hola"); } : undefined);
  };
  const switches = [
    { id: "effects", icon: "🔊", help: s.muted ? "Sonidos: no" : "Sonidos: sí", on: !s.muted, line: s.muted ? "Sonidos apagados" : "Sonidos activados",
      tap: () => { s.muted = !s.muted; change(s.muted ? "Sonidos apagados" : "Sonidos activados"); } },
    { id: "music", icon: "🎵", help: musicOn() ? "Música: sí" : "Música: no", on: musicOn(), line: "Música",
      tap: () => change(musicSwitch() ? "Música: SÍ" : "Música: NO") },
    { id: "pad", help: s.pad === "arrows" ? "Mando: flechas" : "Mando: palanca", icon: s.pad === "arrows" ? "⬆️" : "🎮", line: s.pad === "arrows" ? "Juegos · Flechas" : "Juegos · Palanca",
      tap: () => { s.pad = s.pad === "arrows" ? "stick" : "arrows"; change(s.pad === "arrows" ? "Mando con flechas" : "Mando de palanca"); } },
    { id: "speed", help: s.slow ? "Voz lenta: sí" : "Voz lenta: no", icon: s.slow ? "🐢" : "🐇", on: !!s.slow, line: "Voz lenta",
      tap: () => { s.slow = !s.slow; setClipRate(s.slow ? 0.8 : 1); change(s.slow ? "Voz lenta" : "Voz normal", true); } }
  ];
  const done = <button onClick={onClose} className={`pal-next flex items-center gap-5 rounded-full border-4 border-emerald-100 bg-emerald-600 px-14 text-[39px] shadow-[0_8px_0_#064e3b] active:scale-95 ${low ? "min-h-[92px] leading-none" : "min-h-[110px]"}`}><Art n="e-check" px={66} />Listo</button>;
  return <div className="pal-card contents">
    <JourneyPanel page="settings" scene="camp" line="Ajustes" emblem={<Pic e="⚙️" px={70} />} onClose={onClose}
      tools={<><button aria-expanded={credits} className="ml-auto h-[90px] w-[90px] rounded-full bg-indigo-950/90 text-[44px] active:scale-95" onClick={()=>showCredits(!credits)}>ⓘ</button>{wide && <><HomeButton />{done}</>}</>}
      action={wide ? undefined : done}>
      <div className={`grid h-full grid-rows-[auto_minmax(0,1fr)_auto] [[data-wide]_&]:grid-cols-[.93fr_1.07fr] [[data-wide]_&]:grid-rows-[minmax(0,1fr)_auto] ${tight ? "gap-3" : "gap-6"}`}>
        <div className={`flex min-h-0 flex-col justify-center rounded-[44px] bg-indigo-950/85 shadow-xl ${tight ? "gap-2 px-4 py-2" : "gap-4 p-5"}`}>
          {credits ? (
            <div data-en="always" className="text-center text-[23px] font-semibold leading-tight">Music: Kevin MacLeod (incompetech.com), CC BY 4.0, shortened and evened out. Sounds: Kenney (CC0), VCSL (CC0), Oculus Audio Pack 1 by Oculus VR, LLC (CC BY 4.0). Example sentences: many from Tatoeba (tatoeba.org), CC BY 2.0 FR, some changed. Word list: wordfreq by Robyn Speer (CC BY-SA 4.0). Voice made with: F5-Spanish by jpgallegoar (CC BY-NC 4.0)</div>
          ) : <>
            <button onClick={()=>speakSpanish("Ayuda en inglés")} className="flex min-h-[86px] items-center justify-center gap-4 text-[34px] leading-tight active:scale-95"><Art n="bookpile" px={70} /><span data-own>Ayuda en inglés<span data-en="always" className="block text-[20px] font-semibold text-sky-100">English help</span></span><Art n="e-sound" px={50} /></button>
            <div className="grid grid-cols-4 gap-3">
              {STEPS.map((step,i)=>
                <button key={step.es} data-english-step={i} aria-pressed={s.immersion===i} className={`flex flex-col items-center justify-center rounded-3xl text-[28px] leading-tight shadow-lg ${tight?"gap-0 py-1.5":"gap-1 py-3"} active:scale-95 ${s.immersion===i?"bg-amber-300 text-indigo-950 ring-4 ring-amber-100":"bg-indigo-800 text-white"}`}
                  onClick={()=>{ s.immersion=i as 0|1|2|3; commit(); refresh(); speakSpanish(step.es, undefined, () => { if (S().immersion===i && document.querySelector("[data-english-why]")) speakSpanish(step.why); }); }}>
                  <span className={`flex items-end gap-2 ${tight?"h-[36px]":"h-[50px]"}`}>{[0,1,2].map(n=><span key={n} className={`w-[20px] rounded-md bg-current transition-opacity ${n<3-i?"":"opacity-20"}`} style={{height:(tight?16:22)+(tight?10:14)*n}} />)}</span>
                  <span data-own>{step.es}</span><span data-en="always" className="text-[19px] font-semibold opacity-80">{step.en}</span>
                </button>)}
            </div>
            {/* What the chosen step means: written, said, and in English with every step (the owner, 30 Dec 2026) */}
            <button data-english-why={s.immersion} onClick={()=>speakSpanish(STEPS[s.immersion].why)} className={`flex flex-col items-center justify-center rounded-3xl bg-white/10 px-4 text-center active:scale-95 ${tight ? "min-h-[82px] py-1" : "min-h-[88px] py-2"}`}>
              <span data-own className="text-[27px] font-extrabold leading-tight text-amber-200">{STEPS[s.immersion].why}</span>
              <span data-en="always" className="text-[21px] font-semibold leading-tight text-sky-100">{STEPS[s.immersion].whyEn}</span>
            </button>
          </>}
        </div>
        <div className={`grid min-h-0 grid-cols-2 grid-rows-2 [[data-wide]_&]:row-span-2 ${low ? "gap-3" : "gap-4"}`}>
          {switches.map(item=><button key={item.id} data-option={item.id} data-voice-speed={item.id==="speed"||undefined} aria-pressed={item.on}
            className={`flex min-h-0 flex-col items-center justify-center rounded-[42px] border-4 border-white bg-sky-50/95 p-1 text-indigo-950 shadow-xl active:scale-95 ${low ? "gap-0" : wide ? "gap-2" : "gap-1"}`} onClick={item.tap}>
            <span className="flex items-center gap-6">
              <span key={item.icon} className={`[animation:palabra-pop_.35s_ease-out] ${item.on===false && item.id!=="speed"?"grayscale":""}`}><Pic e={item.icon} px={wide?100:Math.min(130, Math.max(60, 180 * (innerHeight / innerWidth - 1.15)))} /></span>
              {item.on===undefined ? <span className="text-[48px]">⇄</span> :
                <span className={`flex h-[62px] w-[112px] items-center rounded-full p-2 shadow-inner ${item.on?"bg-emerald-600":"bg-slate-500"}`}>
                  <span className={`grid h-[46px] w-[46px] place-items-center rounded-full bg-white text-[32px] leading-none shadow transition-transform ${item.on?"translate-x-[50px] text-emerald-700":"text-slate-500"}`}>{item.on?"✓":"✕"}</span>
                </span>}
            </span>
            <span className="w-full leading-tight"><Fit text={item.line} max={wide ? 31 : 28} min={22} className="w-full leading-tight" /><Gloss en={uiEn(item.help)} /></span>
          </button>)}
        </div>
        <div className={`flex flex-wrap items-center justify-center gap-3 rounded-[36px] bg-indigo-950/85 ${tight ? "p-2" : "p-3"}`}>
          <button className={`${BTN2} flex items-center gap-2 !p-3 ${tight ? "!py-2" : ""}`} onClick={onParents}><Pic e="👪" px={64} />Padres</button>
          {!wide && <HomeButton className="!px-3" />}
          <button data-people className={`${BTN2} flex items-center gap-2 !p-3 ${tight ? "!py-2" : ""}`} onClick={onPeople}><HeroPic face className="h-[64px] w-[64px] rounded-full" />¿Quién juega?</button>
        </div>
      </div>
    </JourneyPanel>
  </div>;
}

/** The painted icon of one armor piece at a tier (falls back to the piece\'s emoji). */
/** The painted portrait of the hero at his current stage (falls back to the drawn hero while art is missing). */
/** What the card of a stop says when it opens: its name, and as long as the road is closed what the three games are for. */
const cardOf = (i: number): string[] => i === route() && i < STATION_COUNT - 1 && !canTravelOn(i) ? [STATIONS[i].es, T.threeGames] : [STATIONS[i].es];
/** The one big button that always knows what comes next: a game of this stop (with its three lamps) or the road onward. */
function NextButton({ go }: { go: (n: Next) => void }) {
  const n = nextStep();
  return <JourneyButton kind={n.kind} i={n.kind === "game" ? n.i : n.k} game={n.kind === "game" ? n.game : undefined} go={() => go(n)} />;
}

function JourneyButton({ kind, i, game, go }: { kind: "game" | "road" | "arrival" | "light" | "retry"; i: number; game?: string; go: () => void }) {
  const g = game && GAME_BY_ID[game];
  const label = kind === "retry" ? "Otra vez" : kind === "arrival" ? "¡Seguir el camino!" : kind === "light" ? "Al camino" : g ? g.name.es : "¡Correr!";
  const lamps = kind === "game" && lampsLeft() || kind === "light" || (kind === "retry" && game && !canTravelOn(i));
  const last = useRef(-9e3), once = () => { const n = performance.now(); if (n - last.current < 700) return; last.current = n; go(); }; // a child taps twice: one start is enough
  const fire = !game && kind !== "arrival" && kind !== "light" && S().camp?.k === i && S().camp!.left > 0; // he goes on from his campfire: with the hearts of a new road
  const hand = fire || kind === "arrival" || kind === "light" ? 0 : helping(game ?? pathId(i)); // the extra hearts he gets after a loss (bag.ts), shown as hearts on the button
  const gate = i >= STATION_COUNT - 1 ? `st${STATION_COUNT}` : !canTravelOn(i) ? "gate" : kind === "light" && i === route() ? "e-sparkles" : "gateopen";
  return (
    <button aria-label={fire ? `Desde la fogata · ${S().camp!.left} · máximo dos estrellas` : label} data-next={kind} className={`${btn} pal-next relative flex items-center justify-center gap-2 !rounded-full border-4 border-amber-100 bg-linear-to-b from-emerald-400 to-teal-800 !px-5 !py-2 text-white`} onClick={once}>
      {hand > 0 && <span data-hand={hand} className="pointer-events-none absolute -top-3 left-6 flex rounded-full border-2 border-rose-600 bg-white px-1.5">{Array.from({ length: hand }, (_, x) => <Art key={x} n="pwheart" px={30} />)}</span>}
      <Art n={fire ? "campfire" : kind === "retry" ? "e-rewind" : kind === "light" ? `st${i + 1}` : g ? `icon-${g.id}` : "mdrun"} px={86} />
      {fire && <span data-fire-left={S().camp!.left} className="text-[25px] leading-tight">×{S().camp!.left}<br/>≤ ⭐⭐</span>}
      {lamps ? <><Wins n={winsAt(i)} size={56} /><Art n={gate} px={80} /></>
        : kind === "game" ? <Art n={`st${i + 1}`} px={98} />
        : <><Art n={kind === "retry" && g ? `icon-${g.id}` : "gateopen"} px={86} /><Art n={`st${Math.min(STATION_COUNT, i + (kind === "arrival" ? 1 : 2))}`} px={98} /></>}
      <span className="mr-2 text-[44px]">▶</span>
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
      if (!paintHero(g, chosen && t < 0.95 ? POSES.cheer : cycle < 0.8 ? POSES.wave : POSES.idle, look, t)) {
        g.setTransform(1, 0, 0, 1, 0, 0);
        g.font = "100px system-ui"; g.textAlign = "center";
        g.fillText(who === "girl" ? "👧" : "👦", 110, 255);
      }
      frame = requestAnimationFrame(draw);
    };
    frame = requestAnimationFrame(draw);
    return () => cancelAnimationFrame(frame);
  }, [who, skin, chosen]);
  return <canvas ref={ref} width={220} height={440} className="min-h-0 w-full flex-1 object-contain object-bottom" />;
}

function Title({ onStart, onPeople }: { onStart: () => void; /** others play on this phone already: the way back to them */ onPeople?: () => void }) {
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
      {onPeople && <button aria-label="Volver" data-close className="absolute left-4 top-4 z-10 h-[88px] w-[88px] rounded-full bg-white text-[36px] font-black text-slate-800 shadow-[0_5px_0_rgba(0,0,0,.25)] active:translate-y-[2px]" onClick={onPeople}>◀</button>}
      <div className="pal-logo">
        <div className="font-black leading-none" onClick={() => say("Palabra")}>Palabra</div>
        <div className="pal-subtitle">
        <div className="text-[35px] font-black leading-tight" onClick={() => say("El Camino del Peregrino")}>El Camino del Peregrino</div>
        <Gloss en="Learn Spanish by playing" className="!text-[23px] !text-cyan-100" />
        </div>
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
              <button key={c} aria-label={`Color ${i + 1}`} aria-pressed={skin === i} className={`pal-tint relative h-[88px] w-[88px] rounded-full border-[6px] shadow-lg transition active:scale-90 ${skin === i ? "border-amber-300 ring-4 ring-white" : "border-white/75"}`} style={{ background: c }} onClick={() => tint(i)} />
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
