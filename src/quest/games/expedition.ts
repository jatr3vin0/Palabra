import { foamWell, foamOrders, type FoamKit } from "./foamWell";
import { rencorWard, rencorOrders, type WardKit } from "./rencorWard";
import { idolWell, idolOrders, type IdolKit } from "./idolWell";
import { babelForge, forgeOrders, type ForgeKit } from "./babelForge";
import { censorLibrary, censorOrders, type TestimonyKit } from "./censorLibrary";
import { chameleonKeep, chameleonOrders, type VaultKit } from "./chameleonKeep";
import { clockmaker, clockOrders, type PinballKit } from "./clockmaker";
import { giantDespair, despairOrders, type ScaffoldKit } from "./giantDespair";
import { accuserFleet, accuserOrders, type FleetKit } from "./accuserFleet";
import { surveySembrador, sembradorOrders, type SurveyKit } from "./surveySembrador";
import { axes, redirectEquip } from "./thumbs";
import type { GameCtx, Pt, Scene, Session } from "../engine";
import type { LessonId } from "./lessons";
import { landscape, palette, setHorizon } from "./horizons";
import { finalArena } from "./finalArena";
import { line, oval, ring, slab, tau, type G } from "./field";

import { journey, actions, relicRule } from "./pilgrimage";
import { effigy } from "./effigy";
import { insignia } from "./insignia";
import { trial } from "./trials";
import { lantern } from "./trails";
import { assault } from "./assault";
import { oreCart, oreOrders, oreX, oreY } from "./demasAssault";
import { drainOrders, drainShell, drainShellX, drainShellY } from "./drainAssault";
import { tyrantOrders } from "./tyrantAssault";
import { patrolOrders, raptorPatrol, type ValleyLoadout } from "./raptorPatrol";
import { abyssOrders, abyssWorm, type WellLoadout } from "./abyssWorm";
import { gardenOrders, guiltGarden, type GardenKit } from "./guiltGarden";
import { envyJoust, joustOrders, type JoustKit } from "./envyJoust";
import { sphinxPeak, sphinxOrders, type SphinxKit } from "./sphinxPeak";
import { frostBear, bearOrders, type FrostKit } from "./frostBear";
import { sparkMecha, mechaOrders, type SparkKit } from "./sparkMecha";
import { deluge as makeDeluge, delugeOrders, type PrismKit } from "./deluge";
import { pearlWarden, pearlOrders, type LagoonKit } from "./pearlWarden";
import { gluttonKitchen, gluttonOrders, type KitchenKit } from "./gluttonKitchen";
import { moleTunnels, moleOrders, type TunnelKit } from "./moleTunnels";
import { carvedGlyph, glyphX, glyphY, scribeOrders } from "./scribeAssault";
import { T } from "../spoken";
import { ferry, messengerDockX, messengerDockY, messengerOrders, relayX, relayY } from "./messengerAssault";
import { paintWeaver, weaverCircuit, weaverOrders } from "./weaverAssault";
import { mirrorBoard, paintTwins, twinsOrders } from "./twinsAssault";
import { merchantOrder, merchantOrders, paintMerchant } from "./merchantAssault";
import { ramBatteries, ramOrders } from "./ramBatteries";
import { hammerCourt, hammerOrders, hammerRail, paintHammer } from "./hammerCourt";
import { paintBoatman, swampCrossing, swampOrders } from "./swampCrossing";
import { paintSerpent, serpentOrders, serpentWard } from "./serpentWard";
import { paintPress, pressDepot, pressOrders } from "./pressDepot";
import { jailMaze, jailOrders, paintJailer } from "./jailMaze";
import { organOrders, organWard, paintDirector } from "./organWard";
import { onBoardInterrupt, onInterrupt } from "./interrupt";
import { paintToad, toadCrossing, toadOrders } from "./toadCrossing";
import { goatOrders, goatSummit, paintGoat } from "./goatSummit";
import { paintRival, rivalOrders, rivalRoad } from "./rivalRoad";
import { apolionGate, apolionOrders, paintApolion } from "./apolionGate";
import { nightMaze, nightOrders, paintNightHunger } from "./nightMaze";
import { gavilanFlight, gavilanOrders, paintGavilan } from "./gavilanFlight";
import { knotBridge, knotOrders, paintKnot } from "./knotBridge";
import { aurigaCircuit, aurigaOrders, paintAuriga } from "./aurigaCircuit";
import { albatrosSortie, albatrosOrders, paintAlbatros } from "./albatrosSortie";
import { aguijonSiege, aguijonOrders, paintAguijon } from "./aguijonSiege";
import { jaguarTrap, jaguarOrders, paintJaguar } from "./jaguarTrap";
import { eyeObservatory, observatoryOrders, paintObservatory } from "./eyeObservatory";
import { brimstoneSiege, brimstoneOrders, paintBrimstone } from "./brimstoneSiege";
import { cometOrders, cometTrial } from "./cometTrial";
import { prismQueen, queenOrders } from "./prismQueen";
import { owlBelfry, owlOrders } from "./owlBelfry";
import { ironOrders, ironSiege } from "./ironSiege";
import { burdenDragon, dragonOrders, type CapsuleLoadout } from "./burdenDragon";
import { captureProjection, mobile } from "./screen";
import { colossusSling, slingOrders, slingY } from "./colossusSling";
// The order changes by route. Each row visits all nine outer regions once.
// Formation, gift and end sequence use separate indices so successive games
// don't always pair the same guardian with the same ability.
const routes: Record<LessonId, number> = {
  ladrillos: 0,
  calle: 1,
  serpiente: 2,
  empuja: 3,
  laberinto: 4,
  parejas: 5,
  conecta: 6,
  deletrea: 7,
  bandejas: 8,
  simon: 9,
  frases: 10,
  piedras: 11,
  escalada: 12,
  carriles: 13,
  invasores: 14,
  honda: 15,
  aventura: 16,
  comecocos: 17,
  vuelo: 18,
  ahorcado: 19,
  carrera: 20,
  escuadron: 21,
  meteoros: 22,
  neon: 23,
  bloques: 24,
  columnas: 25,
  pildoras: 26,
  gemas: 27,
  burbujas: 28,
  barriles: 29,
  tuberias: 30,
  comando: 31,
  aviones: 32,
  rayo: 33,
  campanas: 34,
  modulo: 35,
  capsulas: 36,
  defensor: 37,
  tunel: 38,
  ciempies: 39,
  justa: 40,
  piramide: 41,
  excava: 42,
  hamburguesa: 43,
  pompas: 44,
  arcoiris: 45,
  nieve: 46,
  selva: 47,
  zona: 48,
  misiles: 49,
  bombas: 50,
  buscaminas: 51,
  adivina: 52,
  crucigrama: 53,
  flipper: 54,
};
const clamp = (v: number, a: number, b: number) => Math.max(a, Math.min(b, v));
const sin = Math.sin,
  cos = Math.cos;
function label(
  g: G,
  text: string,
  x: number,
  y: number,
  size: number,
  color: string,
  width = 620,
) {
  g.font = "800 " + size + "px system-ui";
  g.textAlign = "center";
  g.textBaseline = "middle";
  g.fillStyle = "#080f26";
  g.fillText(text, x, y + 2, width);
  g.fillStyle = color;
  g.fillText(text, x, y, width);
}
function star(g: G, x: number, y: number, r: number, ink: string) {
  g.fillStyle = ink;
  g.beginPath();
  for (let i = 0; i < 10; i++) {
    const d = i % 2 ? r * 0.49 : r,
      a = (i * tau) / 10 - tau / 4;
    g.lineTo(x + d * cos(a), y + d * sin(a));
  }
  g.closePath();
  g.fill();
}
export function expedition(
  c: GameCtx,
  id: LessonId,
  position: number,
  reduced: boolean,
  finish: (win: boolean) => void,
) {
  const route = routes[id],
    level = 1 + ((Math.max(1, position) - 1) % 10),
    final = level === 10,
    mine = final && id === "gemas",
    sewer = final && id === "tuberias",
    fort = final && id === "comando",
    archive = final && id === "deletrea",
    tower = final && id === "frases";
  const web = final && id === "conecta" ? weaverCircuit() : undefined;
  const twins = final && id === "parejas" ? mirrorBoard(c) : undefined;
  const trade = final && id === "bandejas" ? merchantOrder(c) : undefined;
  const raid = final && id === "invasores" ? ramBatteries(c) : undefined;
  const court = final && id === "ladrillos" ? hammerCourt(c) : undefined;
  const swamp = final && id === "calle" ? swampCrossing(c) : undefined;
  const snake = final && id === "serpiente" ? serpentWard(c) : undefined;
  const press = final && id === "empuja" ? pressDepot(c) : undefined;
  const jail = final && id === "laberinto" ? jailMaze(c) : undefined;
  const organ = final && id === "simon" ? organWard(c) : undefined;
  const toad = final && id === "piedras" ? toadCrossing(c) : undefined;
  const goat = final && id === "escalada" ? goatSummit(c) : undefined;
  const race = final && id === "carriles" ? rivalRoad(c) : undefined;
  const sling = final && id === "honda" ? colossusSling(c) : undefined;
  const climb = final && id === "aventura" ? apolionGate(c) : undefined;
  const nightChase = final && id === "comecocos" ? nightMaze(c) : undefined;
  const glide = final && id === "vuelo" ? gavilanFlight(c) : undefined;
  const knot = final && id === "ahorcado" ? knotBridge(c) : undefined;
  const circuit = final && id === "carrera" ? aurigaCircuit(c) : undefined;
  const sortie = final && id === "aviones" ? albatrosSortie(c) : undefined;
  const aguijon = final && id === "rayo" ? aguijonSiege(c) : undefined;
  const jaguar = final && id === "selva" ? jaguarTrap(c) : undefined;
  const jaguarTouch = jaguar && mobile();
  const eye = final && id === "zona" ? eyeObservatory(c) : undefined;
  const eyeTouch = eye && mobile();
  const brimstone = final && id === "misiles" ? brimstoneSiege(c) : undefined;
  const comet = final && id === "meteoros" ? cometTrial(c) : undefined;
  const queen = final && id === "neon" ? prismQueen(c) : undefined;
  const owl = final && id === "campanas" ? owlBelfry(c) : undefined;
  let bellPair = () => false;
  const iron = final && id === "modulo" ? ironSiege(c) : undefined;
  const dragon = final && id === "capsulas" ? burdenDragon(c) : undefined;
  let capsuleKit: (() => CapsuleLoadout) | undefined;
  const raptor = final && id === "defensor" ? raptorPatrol(c) : undefined;
  let valleyKit: (() => ValleyLoadout) | undefined;
  const abyss = final && id === "tunel" ? abyssWorm(c) : undefined;
  let wellKit: (() => WellLoadout) | undefined;
  const guilt = final && id === "ciempies" ? guiltGarden(c) : undefined;
  let gardenKit: (() => GardenKit) | undefined;
  const joust = final && id === "justa" ? envyJoust(c) : undefined;
  let joustKit: (() => JoustKit) | undefined;
  const sphinx = final && id === "piramide" ? sphinxPeak(c) : undefined;
  let sphinxKit: (() => SphinxKit) | undefined;
  const foam = final && id === "burbujas" ? foamWell(c) : undefined;
  let foamKit: (() => FoamKit) | undefined;
  const rencor = final && id === "pildoras" ? rencorWard(c) : undefined;
  let wardKit: (() => WardKit) | undefined;
  const idol = final && id === "columnas" ? idolWell(c) : undefined;
  let idolKit: (() => IdolKit) | undefined;
  const forge = final && id === "bloques" ? babelForge(c) : undefined;
  let forgeKit: (() => ForgeKit) | undefined;
  const censor = final && id === "crucigrama" ? censorLibrary(c) : undefined;
  let testimonyKit: (() => TestimonyKit) | undefined;
  const chameleon = final && id === "adivina" ? chameleonKeep(c) : undefined;
  let vaultKit: (() => VaultKit) | undefined;
  const watchmaker = final && id === "flipper" ? clockmaker(c) : undefined;
  let pinballKit: (() => PinballKit) | undefined;
  const despair = final && id === "barriles" ? giantDespair(c) : undefined;
  let scaffoldKit: (() => ScaffoldKit) | undefined;
  const accuser = final && id === "escuadron" ? accuserFleet(c) : undefined;
  let fleetKit: (() => FleetKit) | undefined;
  const sembrador = final && id === "buscaminas" ? surveySembrador(c) : undefined;
  let surveyKit: (() => SurveyKit) | undefined;
  const mecha = final && id === "bombas" ? sparkMecha(c) : undefined;
  let sparkKit: (() => SparkKit) | undefined;
  const bear = final && id === "nieve" ? frostBear(c) : undefined;
  let frostKit: (() => FrostKit) | undefined;
  const deluge = final && id === "arcoiris" ? makeDeluge(c) : undefined;
  let prismKit: (() => PrismKit) | undefined;
  const warden = final && id === "pompas" ? pearlWarden(c) : undefined;
  let lagoonKit: (() => LagoonKit) | undefined;
  const glutton = final && id === "hamburguesa" ? gluttonKitchen(c) : undefined;
  let kitchenKit: (() => KitchenKit) | undefined;
  const mole = final && id === "excava" ? moleTunnels(c) : undefined;
  let tunnelKit: (() => TunnelKit) | undefined;
  const visit = journey(id, route, level),
    { area: biome, gift, moves, boss, place, bonus: regionBonus, power } = visit;
  const bonus = foam ? "Inherited rescue shell, ice and charged primer" : rencor ? "Inherited ward shield, serum and slow fall" : idol ? "Inherited prism shield, Super and teleport" : forge ? "Inherited shield, slow fall and ram" : censor ? "Inherited vellum and crossing bonus" : chameleon ? "Inherited ward, clue reserve and quick footing" : watchmaker ? "Magnet, ball save and native multiplier" : despair ? "Scaffold brace and quick boots" : accuser ? "Wing, hull and precision reserve" : sembrador ? "Survey sonar and ward reserve" : mecha ? "Spark range and equipment reserve" : bear ? "Snow shield and flask reserve" : deluge ? "Spring jump and frozen tide" : warden ? "Moon armor and rapid bubbles" : glutton ? "Pepper and shield reserve" : mole ? "Helmet and hose reserve" : sphinx ? "Escape disc reserve" : joust ? "Perch armor reserve" : guilt ? "Garden armor reserve" : abyss ? "Rim shield reserve" : raptor ? "Rescue reserve" : dragon ? "Starting shield" : iron ? "Module shield reserve" : owl ? "Hull reserve" : queen ? "Extra pulse reserve" : comet ? "Emergency jump reserve" : brimstone ? "District reserve" : eye ? "Observatory armor" : jaguar ? "Harness armor" : aguijon ? "Extra wing armor" : sortie ? "Extra wing armor" : circuit ? "Longer nitro" : knot ? "Wider ferry landings" : glide ? "Wider flight windows" : nightChase ? "Longer reversal" : climb ? "Wider stomp window" : twins ? "Reflect one strike" : raid ? "Wider shell" : court ? "Wide paddle" : swamp ? "Crossing rope" : snake ? "Longer antidote slow" : press ? "Slower press stroke" : jail ? "Slower patrol and beam" : organ ? "Longer echo window" : toad ? "Wider landing window" : goat ? "Wider mountain ledges" : race ? "Forgiving obstacle timing" : sling ? "Wider stone impacts" : regionBonus;
  const seed = 937 * route + position * 239,
    crown = route % 5;
  const colors = palette(route, biome),
    [nightColor, sky, ink] = colors;
  const title = position + "  ·  " + place + "  /  " + boss;
  const banner = power + "  ·  " + bonus;
  const relic = relicRule(route);
  const emblem = insignia(id);
  const art = landscape(biome, seed, route, visit.profile, colors, id, emblem);
  const facade = final ? finalArena(id) : undefined;
  const drawBoss = effigy(visit, sky, ink, nightColor);
  const attack = assault(visit);
  const light = lantern(id, level);
  const mastery = final && !court && !swamp && !snake && !press && !jail && !organ && !toad && !goat && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone && !comet && !queen && !owl && !iron && !dragon && !raptor && !abyss && !guilt && !joust && !sphinx && !mole && !glutton && !warden && !deluge && !bear && !mecha && !sembrador && !accuser && !despair && !watchmaker && !chameleon && !censor && !forge && !idol && !rencor && !foam ? trial(id) : null;
  const skill = mastery ? "+1 damage  ·  " + mastery.tip : "";
  let critical = 0,
    criticalHits = 0;
  if (art) setHorizon(c, art, colors);
  let platformButtons: HTMLElement | null = null;
  let chain = 0,
    saved = false;
  let active = false,
    elapsed = 0,
    earned = false,
    notice = 0,
    clean = 0,
    armor = 0,
    decoy = false;
  let x = 360,
    y = 806,
    tx = x,
    ty = y,
    u = 360,
    v = 620,
    ox = u,
    oy = v,
    bx = 360,
    by = 380;
  let warning=0;
  let hit = 0,
    shock = 0,
    phase = 0,
    life = 0,
    max = 0,
    clock = 0,
    age = 0,
    index = 0,
    hold = 0,
    travel = 0,
    miss = 0;
  let kind = moves[0],
    combo = 0,
    done = false,
    flash = 0,
    retreat = 0,
    fragment = 0,
    portal = 0,
    latch = false;
  const instruction = () => foam ? foamOrders[phase] : rencor ? rencorOrders[phase] : idol ? idolOrders[phase] : forge ? forgeOrders[phase] : censor ? censorOrders[phase] : chameleon ? chameleonOrders[phase] : watchmaker ? clockOrders[phase] : despair ? despairOrders[phase] : accuser ? accuserOrders[phase] : sembrador ? sembradorOrders[phase] : mecha ? mechaOrders[phase] : bear ? bearOrders[phase] : deluge ? delugeOrders[phase] : warden ? pearlOrders[phase] : glutton ? gluttonOrders[phase] : mole ? moleOrders[phase] : sphinx ? sphinxOrders[phase] : joust ? joustOrders[phase] : guilt ? gardenOrders[phase] : abyss ? abyssOrders[phase] : raptor ? patrolOrders[phase] : dragon ? dragonOrders[phase] : iron ? ironOrders[phase] : owl ? owlOrders[phase] : queen ? queenOrders[phase] : comet ? cometOrders[phase] : brimstone ? brimstoneOrders[phase] : eye ? observatoryOrders[phase] : jaguar ? jaguarOrders[phase] : aguijon ? aguijonOrders[phase] : sortie ? albatrosOrders[phase] : circuit ? aurigaOrders[phase] : knot ? knotOrders[phase] : glide ? gavilanOrders[phase] : nightChase ? nightOrders[phase] : climb ? apolionOrders[phase] : sling ? slingOrders[phase] : race ? rivalOrders[phase] : goat ? goatOrders[phase] : toad ? toadOrders[phase] : organ ? organOrders[phase] : jail ? jailOrders[phase] : press ? pressOrders[phase] : snake ? serpentOrders[phase] : swamp ? swampOrders[phase] : court ? hammerOrders[phase] : raid ? ramOrders[phase] : trade ? merchantOrders[phase] : twins ? twinsOrders[phase] : web ? weaverOrders[phase] : mine ? oreOrders[phase] : sewer ? drainOrders[phase] : fort ? tyrantOrders[phase] : archive ? scribeOrders[phase] : tower ? messengerOrders[phase] : actions[kind];
  const needsLatch = () => ((sewer || fort) && phase === 0 || tower && phase === 2) && !latch;
  const underPlate = () => Math.min(891, v + 89);
  const switchX = () => ox + (ox < 360 ? -97 : 97);
  const latchX = () => tower ? 360 : fort ? switchX() : u;
  const latchY = () => tower ? 857 : fort ? 801 : underPlate();
  let carrying = false,
    ferryDelay = 0,
    dockX = 360,
    dockY = 810,
    drift = 0,
    lastHit = 0;
  const target = { x: u, y: v };
  const phaseTitles = [
    boss + "   I / III",
    boss + "   II / III",
    boss + "   III / III",
  ];
  const spark = ink + "99",
    night = ink + "2f";
  const trait = (n: number) => earned && relic.trait === n;
  const ship = moves[0] === 18 || moves[0] === 7 || moves[0] === 12;
  const transit = () =>
    !web && !trade && !swamp && !snake && !press && !jail && !organ && !toad && !goat && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone && (kind === 2 || kind === 4 || kind === 9 || kind === 11 || kind === 15);
  const rail = () => !!court || !!raid || kind === 0 || kind === 18;
  const delay = () =>
    kind === 6
      ? 0.62
      : kind === 3
        ? 0.16
        : kind === 17
          ? 0.48
          : kind === 18
            ? 0.24
            : kind === 19
              ? 0.18
              : 0.04;
  const autoCost = () => Math.max(1, Math.min(3, Math.ceil(c.goal * 0.24)));
  function gain() {
    if (active || c.over) return;
    clean++;
    // Different incentives during ordinary play. Clean runs, speed and
    // recovery can each supply a second charge, depending on the route.
    const interval = elapsed - lastHit;
    lastHit = elapsed;
    if (biome === 0 && clean === 2) c.extraCoins += 2;
    if (biome === 1 && clean > 1 && interval < 6) c.extraCoins++;
    if (biome === 2 && c.progress % 3 === 0) drift = 1.6;
    if (biome === 3 && clean === 2) drift = 3;
    if (biome === 4 && clean === 3) armor++;
    if (biome === 5 && clean > 1 && interval > 6) c.extraCoins += 2;
    if (biome === 6 && clean === 2 && c.lives === 1) armor++;
    if (biome === 7 && clean % 2 === 0) drift = 1;
    if (biome === 8 && clean === 1 && c.progress > 1) c.extraCoins += 3;
    if (biome === 9 && clean % 4 === 0) armor = Math.min(3, armor + 1);
    if (!earned && clean >= autoCost()) {
      earned = true;
      notice = 2.1;
      c.sfx("win");
      c.fx.burst(360, 330, ink, 26);
      if (trait(4)) armor++;
      if (trait(9) && gift !== 8 && c.lives >= (c as Session).maxLives) armor++;
      if ((gift === 8 || trait(9)) && c.lives < (c as Session).maxLives) {
        c.lives++;
        (c as Session).pushHud?.();
      } else if (gift === 8) armor++;
      if (gift === 6 || gift === 9) armor++;
    }
  }
  function reset() {
    if (!active) clean = 0;
  }
  function prepare() {
    kind = moves[phase];
    attack.reset();
    light.reset();
    mastery?.reset(x, y);
    max = life = final ? (phase === 2 ? 5 : 3) : 2 + Math.floor(level / 4);
    if (court || swamp || snake || press || jail || organ || toad || goat || race || sling) max = life = phase === 2 ? 3 : 2;
    if (climb || nightChase || glide || knot || circuit || sortie || aguijon || jaguar || eye || brimstone || comet || queen || owl || iron || dragon || raptor || abyss || guilt || joust || sphinx || mole || glutton || warden || deluge || bear || mecha || sembrador || accuser || despair || watchmaker || chameleon || censor || forge || idol || rencor || foam) max = life = 1;
    age = clock = hold = 0;
    miss = 0;
    flash = phase === 0 ? 1.3 : 0.94;
    choose();
  }
  function choose() {
    warning=.55;
    index++;
    web?.reset(phase, index);
    raid?.reset(phase, index);
    court?.reset(phase, index);
    swamp?.reset(phase, index);
    snake?.reset(phase, index);
    press?.reset(phase, index);
    jail?.reset(phase, index);
    organ?.reset(phase, index);
    toad?.reset(phase, index);
    goat?.reset(phase, index);
    race?.reset(phase, index);
    sling?.reset(phase, index);
    climb?.reset(phase, index);
    nightChase?.reset(phase, index);
    glide?.reset(phase, index);
    knot?.reset(phase, index);
    circuit?.reset(phase, index);
    sortie?.reset(phase, index);
    aguijon?.reset(phase, index);
    jaguar?.reset(phase, index);
    eye?.reset(phase, index);
    brimstone?.reset(phase, index);
    comet?.reset(phase, index, earned);
    queen?.reset(phase, index, earned);
    owl?.reset(phase, index, earned, phase === 0 ? bellPair() : owl.paired());
    iron?.reset(phase, index, earned);
    dragon?.reset(phase, index, earned);
    raptor?.reset(phase, index, earned);
    abyss?.reset(phase, index, earned);
    guilt?.reset(phase, index, earned);
    joust?.reset(phase, index, earned);
    sphinx?.reset(phase, index, earned);
    foam?.reset(phase, index, earned);
    rencor?.reset(phase, index, earned);
    idol?.reset(phase, index, earned);
    forge?.reset(phase, index, earned);
    censor?.reset(phase, index, earned);
    chameleon?.reset(phase, index, earned);
    watchmaker?.reset(phase, index, earned);
    despair?.reset(phase, index, earned);
    accuser?.reset(phase, index, earned);
    sembrador?.reset(phase, index, earned);
    mecha?.reset(phase, index, earned);
    bear?.reset(phase, index, earned);
    deluge?.reset(phase, index, earned);
    warden?.reset(phase, index, earned);
    glutton?.reset(phase, index, earned);
    mole?.reset(phase, index, earned);
    if (swamp && earned && index === 1) armor++;
    if (trade) {
      trade.reset(phase, index);
      attack.reset();
    }
    if (twins) {
      twins.reset(phase, index);
      attack.reset();
    }
    chain = 0;
    carrying = false;
    ferryDelay = 0;
    latch = false;
    clock = 0;
    hold = 0;
    fragment = kind === 3 ? 1 : 0;
    ox = 112 + ((index * 257 + seed + phase * 149) % 497);
    oy = 570 + ((index * 137 + seed) % 246);
    if (kind === 6) ox = 135 + 225 * ((index + route) % 3);
    if (kind === 9) ox = index % 2 ? 170 : 550;
    if (kind === 11) oy = 592 + (index % 3) * 99;
    if (mine && phase === 1) ox = index % 2 ? 133 : 587;
    if (kind === 12) ox = 140 + 220 * ((index + route) % 3);
    if (kind === 18) oy = 801;
    if (fort && phase === 0) ox = clamp(ox, 185, 535);
    if (kind === 19) oy = 633 + (index % 3) * 90;
    dockX = ox < 360 ? 575 : 145;
    dockY = kind === 4 ? (index % 2 ? 545 : 812) : kind === 9 ? 840 : 539;
    if (kind === 11) dockY = oy;
    u = ox;
    v = oy;
  }
  function begin() {
    if (active || c.over) return;
    active = true;
    c.ptr.down = false;
    decoy = !!twins && earned && gift === 5;

    raptor?.carry(valleyKit?.());
    abyss?.carry(wellKit?.());
    guilt?.carry(gardenKit?.());
    joust?.carry(joustKit?.());
    sphinx?.carry(sphinxKit?.());
    foam?.carry(foamKit?.());
    rencor?.carry(wardKit?.());
    idol?.carry(idolKit?.());
    forge?.carry(forgeKit?.());
    censor?.carry(testimonyKit?.());
    chameleon?.carry(vaultKit?.());
    watchmaker?.carry(pinballKit?.());
    despair?.carry(scaffoldKit?.());
    accuser?.carry(fleetKit?.());
    sembrador?.carry(surveyKit?.());
    mecha?.carry(sparkKit?.());
    bear?.carry(frostKit?.());
    deluge?.carry(prismKit?.());
    warden?.carry(lagoonKit?.());
    glutton?.carry(kitchenKit?.());
    mole?.carry(tunnelKit?.());
    if (dragon) {
      dragon.carry(capsuleKit?.());
      redirectEquip(c, dragon.equip);
    }
    prepare();
    if (typeof document !== "undefined") {
      const superButton = document.getElementById("pal-power");
      if (superButton) superButton.style.display = "none";
      const buttons = document.getElementById("pal-thumbs");
      if (buttons) {
        buttons.hidden = !climb && !jaguar && !eye && !brimstone && !iron && !dragon && !raptor;
        if (climb || jaguar || eye || brimstone || iron || dragon || raptor) platformButtons = buttons;
        if (climb) buttons.classList.add("apolion");
      }
    }
    c.sfx("jump");
  }
  function aim(p: Pt) {
    if (swamp) {
      if (!flash && !done) swamp.paddle(p);
      return;
    }
    twins?.arm(clock);
    tx = court ? clamp(p.x, 62, 658) : clamp(p.x, 55, 665);
    ty = court ? hammerRail : clamp(p.y, 490, 895);
  }
  function damage(ignoreArmor = false) {
    if (shock > 0 || done || c.over) return;
    shock = 1.05;
    mastery?.hurt();
    combo = 0;
    if (earned && relic.trigger === 2) retreat = 1.75;
    if (!ignoreArmor && trait(7) && c.lives === 1 && armor === 0 && !saved) {
      saved = true;
      armor++;
    }
    if (!ignoreArmor && armor > 0) {
      armor--;
      c.sfx("flip");
      c.fx.burst(x, y, "#72fcff", 24);
    } else {
      c.hurt(x, y);
      if (platformButtons && c.over) platformButtons.hidden = true;
      c.fx.burst(x, y, "#ff7541", 36);
    }
  }
  function impact() {
    combo++;
    miss = 0;
    hit = 0.45;
    travel = 0.29;
    if (
      earned &&
      (relic.trigger === 0
        ? combo === 1
        : relic.trigger === 1
          ? combo % 2 === 0
          : relic.trigger === 3
            ? Math.hypot(x - u, y - v) < 43
            : relic.trigger === 4 && clock < 1)
    )
      retreat = Math.max(1.2, retreat);
    const perfect = mastery?.ready();
    if (perfect) {
      critical = 0.8;
      criticalHits++;
      c.fx.burst(bx, by, "#b4fff9", 45);
      c.sfx("win");
    }
    mastery?.reset(x, y);
    const multi = !court && !swamp && !snake && !press && !jail && !organ && !toad && !goat && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone && !comet && !queen && !owl && !iron && !dragon && !raptor && !abyss && !guilt && !joust && !sphinx && !mole && !glutton && !warden && !deluge && !bear && !mecha && !sembrador && !accuser && !despair && !watchmaker && !chameleon && !censor && !forge && !idol && !rencor && !foam && (
      (trait(5) && combo % 3 === 0) ||
      (trait(10) && life === max) ||
      (earned &&
        ((gift === 1 && combo === 1) || (gift === 4 && combo % 2 === 0))));
    life = Math.max(0, life - (multi ? 2 : 1) - (perfect ? 1 : 0));
    c.sfx("good");
    c.fx.burst(u, v, "#ffec73", 24);
    c.fx.burst(bx, by, ink, 36);
    if (earned && gift === 2) retreat = Math.max(retreat, 1.45);
    if (!life) {
      c.fx.burst(bx, by, "#ff963d", 64);
      c.sfx("win");
      c.extraCoins += final ? 3 : 1;
      if (final && phase < 2) {
        if ((web || twins || trade || raid || court || swamp || snake || press || jail || organ || toad || goat || race || sling || climb || nightChase || glide || knot || circuit || sortie || aguijon || jaguar || eye || brimstone) && phase === 1) {
          armor++;
          c.fx.burst(x, y, "#8cffda", 47);
          c.sfx("flip");
        }
        phase++;
        prepare();
        return;
      }
      done = true;
      if (platformButtons) platformButtons.hidden = true;
      return;
    }
    choose();
  }
  function tick(dt: number) {
    elapsed += dt;
    drift = Math.max(0, drift - dt);
    notice = Math.max(0, notice - dt);
    if (!active || c.over) return;
    dt *= Math.min(1.28, c.speed);
    critical = Math.max(0, critical - dt);
    hit = Math.max(0, hit - dt);
    travel = Math.max(0, travel - dt);
    shock = Math.max(0, shock - dt);
    if (done) {
      if (!hit) {
        circuit?.reward();
        finish(true);
      }
      return;
    }
    if (foam) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (foam.takeCall()) {
        const token = foam.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          foam.word(), () => {},
          () => foam.version() === token && !c.over && !done,
          () => foam.acknowledge(token), undefined, () => foam.acknowledge(token, true),
        );
      }
      const result = foam.step(dt);
      if (result !== "none") {
        const at = foam.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (rencor) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (rencor.takeCall()) {
        const token = rencor.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          rencor.word(), () => {},
          () => rencor.version() === token && !c.over && !done,
          () => rencor.acknowledge(token), undefined, () => rencor.acknowledge(token, true),
        );
      }
      const result = rencor.step(dt);
      if (result !== "none") {
        const at = rencor.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (idol) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (idol.takeCall()) {
        const token = idol.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          idol.word(), () => {},
          () => idol.version() === token && !c.over && !done,
          () => idol.acknowledge(token), undefined, () => idol.acknowledge(token, true),
        );
      }
      const result = idol.step(dt);
      if (result !== "none") {
        const at = idol.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (forge) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (forge.takeCall()) {
        const token = forge.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          forge.word(), () => {},
          () => forge.version() === token && !c.over && !done,
          () => forge.acknowledge(token), undefined, () => forge.acknowledge(token, true),
        );
      }
      const result = forge.step(dt);
      if (result !== "none") {
        const at = forge.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (censor) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (censor.takeCall()) {
        const token = censor.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          censor.word(), () => {},
          () => censor.version() === token && !c.over && !done,
          () => censor.acknowledge(token), undefined, () => censor.acknowledge(token, true),
        );
      }
      const result = censor.step(dt);
      if (result !== "none") {
        const at = censor.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (chameleon) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (chameleon.takeCall()) {
        const token = chameleon.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          chameleon.word(), () => {},
          () => chameleon.version() === token && !c.over && !done,
          () => chameleon.acknowledge(token), undefined, () => chameleon.acknowledge(token, true),
        );
      }
      const result = chameleon.step(dt);
      if (result !== "none") {
        const at = chameleon.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (watchmaker) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (watchmaker.takeCall()) {
        const token = watchmaker.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          watchmaker.word(), () => {},
          () => watchmaker.version() === token && !c.over && !done,
          () => watchmaker.acknowledge(token), undefined, () => watchmaker.acknowledge(token, true),
        );
      }
      const result = watchmaker.step(dt);
      if (result !== "none") {
        const at = watchmaker.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (despair) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (despair.takeCall()) {
        const token = despair.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          despair.word(), () => {},
          () => despair.version() === token && !c.over && !done,
          () => despair.acknowledge(token), undefined, () => despair.acknowledge(token, true),
        );
      }
      const result = despair.step(dt);
      if (result !== "none") {
        const at = despair.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (accuser) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (accuser.takeCall()) {
        const token = accuser.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          accuser.word(), () => {},
          () => accuser.version() === token && !c.over && !done,
          () => accuser.acknowledge(token), undefined, () => accuser.acknowledge(token, true),
        );
      }
      const result = accuser.step(dt);
      if (result !== "none") {
        const at = accuser.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (sembrador) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (sembrador.takeCall()) {
        const token = sembrador.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          sembrador.word(), () => {},
          () => sembrador.version() === token && !c.over && !done,
          () => sembrador.acknowledge(token), undefined, () => sembrador.acknowledge(token, true),
        );
      }
      const result = sembrador.step(dt);
      if (result !== "none") {
        const at = sembrador.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (mecha) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (mecha.takeCall()) {
        const token = mecha.version();
        (c.say as (
          line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void,
        ) => void)(
          mecha.word(), () => {},
          () => mecha.version() === token && !c.over && !done,
          () => mecha.acknowledge(token), undefined, () => mecha.acknowledge(token),
        );
      }
      const result = mecha.step(dt);
      if (result !== "none") {
        const at = mecha.mark();
        if (result === "strike") {
          u = bx = at.x;
          v = by = at.y;
          impact();
        } else {
          x = at.x;
          y = at.y;
          if (result === "wrong") shock = 0;
          damage(result === "wrong");
        }
      }
      return;
    }
    if (bear) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (bear.takeCall()) {
        const token = bear.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void) => void)(
          bear.word(), () => {}, () => bear.version() === token && !c.over && !done,
          () => bear.acknowledge(token), undefined, () => bear.caption(token),
        );
      }
      const weather = bear.takeForecast();
      if (weather) {
        const token = bear.forecastVersion();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          weather, () => {}, () => bear.forecastVersion() === token && !c.over && !done,
          () => bear.forecastReady(token),
        );
      }
      const result = bear.step(dt), at = bear.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "hurt" || result === "wrong") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff9d9e", 73);
        c.fx.popup(x, y - 65, result === "wrong" ? "ANSWER  ·  " + bear.word() : "WINTER IMPACT", "#ffdedb");
        if (result === "wrong") shock = 0;
        damage(result === "wrong");
      } else if (result !== "none") {
        const heavy = result === "break" || result === "chain" || result === "cover" || result === "ride";
        const blocked = result === "block";
        c.fx.burst(at.x, at.y, blocked ? "#dc98ae" : "#a6fff2", heavy ? 67 : 36);
        if (heavy) c.fx.burst(at.x, at.y, "#ffe9b1", 31);
        const message = result === "break" ? "BEAR ARMOR BROKEN" : result === "chain" ? "SNOWBALL CHAIN"
          : result === "cover" ? "HAIL BLOCKED" : result === "ride" ? "SNOWBALL RIDE"
            : result === "kick" ? "SNOWBALL RELEASED" : result === "buried" ? "FROZEN"
              : blocked ? "GUARD CLOSED" : "SHIELD USED";
        c.fx.popup(at.x, at.y - 54, message, blocked ? "#ffe8da" : "#f9f5c5");
        c.sfx(heavy ? "good" : "flip");
      }
      return;
    }
    if (deluge) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (deluge.takeCall()) {
        const token = deluge.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void) => void)(
          deluge.word(), () => {}, () => deluge.version() === token && !c.over && !done,
          () => deluge.acknowledge(token), undefined, () => deluge.caption(token),
        );
      }
      const result = deluge.step(dt), at = deluge.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "hurt" || result === "wrong") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff9d9e", 73);
        c.fx.popup(x, y - 65, result === "wrong" ? "ANSWER  ·  " + deluge.word() : "FLOOD IMPACT", "#ffdedb");
        if (result === "wrong") shock = 0;
        damage(result === "wrong");
      } else if (result !== "none") {
        const heavy = result === "break" || result === "freeze";
        const blocked = result === "miss";
        c.fx.burst(at.x, at.y, blocked ? "#dc98ae" : "#a6fff2", heavy ? 67 : 36);
        if (heavy) c.fx.burst(at.x, at.y, "#ffe9b1", 31);
        const message = result === "break" ? "SLUICE BROKEN" : result === "freeze" ? "TIDE FROZEN"
          : blocked ? "SHUTTER CLOSED" : "SHIELD USED";
        c.fx.popup(at.x, at.y - 54, message, blocked ? "#ffe8da" : "#f9f5c5");
        c.sfx(heavy ? "good" : "flip");
      }
      return;
    }
    if (warden) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (warden.takeCall()) {
        const token = warden.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void) => void)(
          warden.word(), () => {}, () => warden.version() === token && !c.over && !done,
          () => warden.acknowledge(token), undefined, () => warden.caption(token),
        );
      }
      const result = warden.step(dt), at = warden.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "hurt" || result === "wrong") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff9d9e", 73);
        c.fx.popup(x, y - 65, result === "wrong" ? "ANSWER  ·  " + warden.word() : "CURRENT HIT", "#ffdedb");
        if (result === "wrong") shock = 0;
        damage(result === "wrong");
      } else if (result !== "none") {
        const heavy = result === "crack" || result === "launch" || result === "lift";
        const blocked = result === "block";
        c.fx.burst(at.x, at.y, blocked ? "#dc98ae" : "#a6fff2", heavy ? 67 : 36);
        if (heavy) c.fx.burst(at.x, at.y, "#ffe9b1", 31);
        const message = result === "crack" ? "PEARL BROKEN" : result === "launch" ? "CAPTIVE VOLLEY"
          : result === "catch" ? "TRAPPED" : result === "lift" ? "MOON BOUNCE"
            : blocked ? "SHUTTER CLOSED" : "ARMOR USED";
        c.fx.popup(at.x, at.y - 54, message, blocked ? "#ffe8da" : "#f9f5c5");
        c.sfx(heavy ? "good" : "flip");
      }
      return;
    }
    if (glutton) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (glutton.takeCall()) {
        const token = glutton.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void) => void)(
          glutton.word(), () => {}, () => glutton.version() === token && !c.over && !done,
          () => glutton.acknowledge(token), undefined, () => glutton.caption(token),
        );
      }
      const result = glutton.step(dt), at = glutton.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "hurt" || result === "wrong") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff765a", 70);
        c.fx.burst(x, y, "#ffe2a6", 31);
        c.fx.popup(x, y - 57, result === "wrong" ? "ANSWER  ·  " + glutton.word() : "KITCHEN IMPACT", "#ffd7bd");
        if (result === "wrong") shock = 0;
        damage(result === "wrong");
      } else if (result !== "none") {
        const heavy = result !== "guard";
        c.fx.burst(at.x, at.y, heavy ? "#a9ffe1" : "#ffc489", heavy ? 64 : 35);
        if (heavy) c.fx.burst(at.x, at.y, "#ffdda0", 37);
        const message = result === "crush" ? "GLUTTON HIT" : result === "drop" ? "STACK DOWN"
          : result === "dispatch" ? "STEAM VENTED  ·  RUN!" : result === "tray" ? "ORDER CARRIED" : "SHIELD USED";
        c.fx.popup(at.x, at.y - 57, message, "#fff2c5");
        c.sfx(heavy ? "good" : "flip");
      }
      return;
    }
    if (mole) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (mole.takeCall()) {
        const token = mole.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void) => void)(
          mole.word(), () => {}, () => mole.version() === token && !c.over && !done,
          () => mole.acknowledge(token), undefined, () => mole.caption(token),
        );
      }
      const result = mole.step(dt), at = mole.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "hurt" || result === "wrong") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff927b", 60);
        c.fx.popup(x, y - 57, result === "wrong" ? "ANSWER  ·  " + mole.word() : "TUNNEL IMPACT", "#ffd7bd");
        if (result === "wrong") shock = 0;
        damage(result === "wrong");
      } else if (result !== "none") {
        const heavy = result !== "guard" && result !== "rock";
        c.fx.burst(at.x, at.y, heavy ? "#9effd9" : "#ffc489", heavy ? 61 : 34);
        if (heavy) c.fx.burst(at.x, at.y, "#ffdda0", 33);
        const message = result === "supply" ? "SUPPLY RECOVERED" : result === "crack" ? "SHELL BROKEN"
          : result === "pump" ? "PRESSURE HIT" : result === "miner" ? "MINER RESCUED"
          : result === "rock" ? "CAVE-IN" : "HELMET USED";
        c.fx.popup(at.x, at.y - 60, message, "#fff2c5");
        c.sfx(heavy ? "good" : "flip");
      }
      return;
    }
    if (sphinx) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (sphinx.takeCall()) {
        const token = sphinx.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void) => void)(
          sphinx.word(), () => {}, () => sphinx.version() === token && !c.over && !done,
          () => sphinx.acknowledge(token), undefined, () => sphinx.caption(token),
        );
      }
      const result = sphinx.step(dt), at = sphinx.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "hurt" || result === "wrong") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff8a77", 62);
        c.fx.popup(x, y - 59, result === "wrong" ? "ANSWER  ·  " + sphinx.word() : "FALL  ·  RETURN TO THE SUMMIT", "#ffd8bf");
        if (result === "wrong") shock = 0;
        damage(result === "wrong");
      } else if (result !== "none") {
        c.fx.burst(at.x, at.y, "#9affd9", result === "guard" ? 30 : 59);
        if (result !== "guard") c.fx.burst(at.x, at.y, "#ffe0a1", 29);
        const message = result === "rune" ? "HUNTERS FROZEN" : result === "seal" ? "SEAL LIT"
          : result === "disc" ? "DISC READY" : "ARMOR USED";
        c.fx.popup(at.x, at.y - 57, message, "#fff0c7");
        c.sfx(result === "guard" ? "flip" : "good");
      }
      return;
    }
    if (joust) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (joust.takeCall()) {
        const token = joust.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void) => void)(
          joust.word(), () => {}, () => joust.version() === token && !c.over && !done,
          () => joust.acknowledge(token), undefined, () => joust.caption(token),
        );
      }
      const result = joust.step(dt), at = joust.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "wrong" || result === "hurt") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff8b82", 60);
        c.fx.popup(x, y - 58, result === "wrong" ? "ANSWER  ·  " + joust.word() : "RIDER DOWN", "#ffd5c9");
        if (result === "wrong") shock = 0;
        damage(result === "wrong");
      } else if (result !== "none") {
        const tint = result === "hatch" ? "#ff8b82" : "#9dffe6";
        c.fx.burst(at.x, at.y, tint, result === "guard" ? 27 : 58);
        if (result !== "guard") c.fx.burst(at.x, at.y, "#ffdda0", 28);
        const text = result === "lance" ? "LANCE HIT" : result === "hatch" ? "HATCHED"
          : result === "egg" ? "EGG RECOVERED" : result === "exit" ? "TOWER OPEN"
          : result === "reserve" ? "BANNER CAPTURED" : "ARMOR USED";
        c.fx.popup(at.x, at.y - 52, text, tint);
        c.sfx(result === "hatch" ? "bad" : result === "guard" ? "flip" : "good");
      }
      return;
    }
    if (guilt) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (guilt.takeCall()) {
        const token = guilt.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          guilt.word(), () => {}, () => guilt.version() === token && !c.over && !done,
          () => guilt.acknowledge(token),
        );
      }
      const result = guilt.step(dt), at = guilt.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "wrong" || result === "hurt") {
        x = at.x;
        y = at.y;
        c.fx.burst(x,y,"#ff8874",60);
        c.fx.popup(x,y-52,result === "wrong" ? guilt.word() : "GARDEN IMPACT","#ffd5bd");
        damage(result === "wrong");
      } else if (result !== "none") {
        const major = result !== "cut" && result !== "guard";
        c.fx.burst(at.x,at.y,"#a4ffe4",major ? 52 : 25);
        if (major) {
          c.fx.burst(at.x,at.y,"#ffe29d",35);
          const text = result === "root" ? "ROOT OPEN" : result === "split" ? "CHAIN SPLIT"
            : result === "key" ? "KEY RECOVERED" : "EXIT OPEN";
          c.fx.popup(at.x,at.y-54,text,"#fff5ce");
          c.sfx("good");
        }
      }
      return;
    }
    if (abyss) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (abyss.takeCall()) {
        const cue = abyss.version();
        (c.say as (line: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          abyss.word(), () => {}, () => abyss.version() === cue && !c.over && !done,
          () => abyss.acknowledge(cue),
        );
      }
      const result = abyss.step(dt), at = abyss.mark();
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "wrong" || result === "hurt") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff845e", 62);
        c.fx.popup(x, y-55, result === "wrong" ? abyss.word() : "RIM IMPACT", "#ffd3b9");
        damage(result === "wrong");
      } else if (result !== "none") {
        c.fx.burst(at.x,at.y,"#9dfff0",result === "guard" ? 30 : 57);
        if (result !== "guard") {
          c.fx.burst(at.x,at.y,"#ffdc95",44);
          const text = result === "vent" ? "VENT OPEN" : result === "fuel" ? "CLEAR RELOADED"
            : result === "pulse" ? "ARMOR STRIPPED" : result === "flare" ? "RIM CLEARED" : result === "dive" ? "DIVE OPEN"
            : result === "shelf" ? "SHELF CLEARED" : "SEGMENT BROKEN";
          c.fx.popup(at.x,at.y-50,text,"#fff2c8");
          c.sfx("good");
        }
      }
      return;
    }
    if (raptor) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      type Played = (line: string, ended: () => void, valid: () => boolean, started?: () => void) => void;
      const speak = c.say as Played;
      if (raptor.takeCall()) {
        const seq = raptor.version();
        speak.call(c, raptor.word(), () => {}, () => raptor.version() === seq && !done && !c.over,
          () => raptor.acknowledge(seq));
      }
      const result = raptor.step(dt), at = raptor.mark();
      if (raptor.takePulse()) {
        const seq = raptor.pulseVersion();
        speak.call(c, raptor.pulseWord(), () => raptor.pulsePlayed(seq),
          () => raptor.pulseValid(seq) && !done && !c.over);
      }
      if (result === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (result === "wrong" || result === "hurt") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff875f", 60);
        c.fx.popup(x, y-48, result === "wrong" ? raptor.word() : "HULL BREACH", "#ffd9bf");
        damage(result === "wrong");
      } else if (result !== "none") {
        c.fx.burst(at.x, at.y, result === "fall" ? "#ffad79" : "#9ffff0", result === "shield" ? 25 : 54);
        if (result !== "shield") {
          c.fx.burst(at.x, at.y, "#ffdb92", 35);
          const text = result === "fall" ? "TRAVELER RELEASED" : result === "recapture" ? "TRAVELER RECAPTURED" : result === "catch" ? "TRAVELER ABOARD"
            : result === "pulse" ? "PULSO READY" : result === "ring" ? "RING CLEARED" : "EXIT OPEN";
          c.fx.popup(at.x, at.y-51, text, "#fff2c3");
          c.sfx("good");
        }
      }
      return;
    }
    if (dragon) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (dragon.takeCall()) {
        const order = dragon.version();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          dragon.word(), () => {}, () => dragon.version() === order && !done && !c.over,
          () => dragon.acknowledge(order),
        );
      }
      const outcome = dragon.step(dt), at = dragon.mark();
      if (platformButtons) {
        const gear = dragon.pendingGear();
        axes(c).showGear?.(gear);
      }
      if (outcome === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (outcome === "wrong" || outcome === "hurt") {
        x = at.x;
        y = at.y;
        c.fx.burst(x,y,"#ff825e",63);
        c.fx.popup(x,y-52,outcome === "wrong" ? dragon.word() : "HULL BREACH","#ffd2ba");
        damage(outcome === "wrong");
      } else if (outcome !== "none") {
        c.fx.burst(at.x,at.y,"#b5ffef",outcome === "shield" ? 31 : 54);
        if (outcome !== "shield") {
          c.fx.burst(at.x,at.y,"#ffcc89",34);
          if (outcome === "break") c.fx.popup(at.x,at.y-50,"ARMOR FRACTURED","#fff1c5");
          c.sfx("good");
        }
      }
      return;
    }
    if (iron) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (iron.takeCall()) {
        const order = iron.version();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          iron.word(), () => {}, () => iron.version() === order && !c.over && !done,
          () => iron.acknowledge(order),
        );
      }
      const outcome = iron.step(dt), at = iron.mark();
      const count = iron.takeCount();
      if (count) {
        const order = iron.version(), charge = iron.chargeVersion();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          count, () => {}, () => iron.version() === order && iron.countValid(charge, count) && !c.over && !done,
        );
      }
      if (outcome === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (outcome === "wrong" || outcome === "hurt") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff8874", 62);
        c.fx.popup(x, y - 45, outcome === "wrong" ? iron.word() : "HULL BREACH", "#ffd1be");
        damage(outcome === "wrong");
      } else if (outcome !== "none") {
        c.fx.burst(at.x, at.y, "#8dffe0", outcome === "block" ? 21 : 58);
        if (outcome !== "block") {
          const reward = outcome === "lock" ? "SHUTTER OPEN" : outcome === "rack" ? "KIT EQUIPPED"
            : outcome === "vent" ? "RELAY CHARGED" : outcome === "open" ? "CORE EXPOSED" : "CORE FRACTURED";
          c.fx.burst(at.x, at.y, "#ffe0a0", 36);
          c.fx.popup(at.x, at.y - 46, reward, "#fff2cf");
          c.sfx("win");
        }
      }
      return;
    }
    if (owl) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (owl.takeCall()) {
        const order = owl.version();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          owl.word(), () => {}, () => owl.version() === order && !c.over && !done,
          () => owl.acknowledge(order),
        );
      }
      if (owl.takeColor()) {
        const order = owl.version(), delivery = owl.colorVersion();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          owl.owner() ? T.powerPink : T.powerBlue, () => {},
          () => owl.version() === order && owl.colorVersion() === delivery && owl.paired() && !c.over && !done,
          () => owl.acknowledgeColor(delivery),
        );
      }
      const outcome = owl.step(dt), mark = owl.mark();
      if (owl.takeWarning()) {
        const order = owl.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          T.powerRed, () => {}, () => owl.version() === order && !c.over && !done,
        );
      }
      if (outcome === "strike") {
        u = bx = mark.x;
        v = by = mark.y;
        impact();
      } else if (outcome === "wrong" || outcome === "hurt") {
        x = mark.x;
        y = mark.y;
        c.fx.burst(x, y, "#ff8f92", 66);
        c.fx.popup(x, y - 45, outcome === "wrong" ? owl.word() : "FLIGHT HIT", "#ffd5ce");
        damage(outcome === "wrong");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, "#ffe3a8", outcome === "bomb" ? 36 : 69);
        c.fx.burst(mark.x, mark.y, "#94fff6", outcome === "bomb" ? 14 : 39);
        const reward = outcome === "stun" ? "OWL STUNNED" : outcome === "catch" ? "BELL CAUGHT"
          : outcome === "break" ? "ARMOR BROKEN" : outcome === "relay" ? "BELL PASSED" : "GROUND BURST";
        c.fx.popup(mark.x, mark.y - 45, reward, "#fff2bc");
        c.sfx(outcome === "bomb" ? "pop" : "win");
      }
      return;
    }
    if (queen) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (queen.takeCall()) {
        const order = queen.version();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          queen.word(), () => {}, () => queen.version() === order && !c.over && !done,
          () => queen.acknowledge(order),
        );
      }
      const outcome = queen.step(dt), at = queen.mark();
      if (queen.takeWarning()) {
        const order = queen.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          T.powerRed, () => {}, () => queen.version() === order && !c.over && !done,
        );
      }
      if (outcome === "strike") {
        u = bx = at.x;
        v = by = at.y;
        impact();
      } else if (outcome === "wrong" || outcome === "hurt") {
        x = at.x;
        y = at.y;
        c.fx.burst(x, y, "#ff638c", 66);
        c.fx.popup(x, y - 46, outcome === "wrong" ? queen.word() : "PRISM STRIKE", "#ffd8e5");
        damage(outcome === "wrong");
      } else if (outcome !== "none") {
        const reward = outcome === "well" ? "WELL CHARGED" : outcome === "pulse" ? "SHOCK PULSE"
          : outcome === "latch" ? "LATCH BROKEN" : outcome === "detonate" ? "PORTAL OPEN" : "PRISM FRACTURED";
        c.fx.burst(at.x, at.y, "#77ffe5", outcome === "detonate" ? 102 : 51);
        c.fx.burst(at.x, at.y, "#ffd791", 29);
        c.fx.popup(at.x, at.y - 47, reward, "#fff5ba");
        c.sfx("win");
      }
      return;
    }
    if (comet) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (comet.takeCall()) {
        const order = comet.version();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          comet.word(), () => {}, () => comet.version() === order && !c.over && !done,
          () => comet.acknowledge(order),
        );
      }
      const outcome = comet.step(dt), mark = comet.mark();
      if (comet.takeWarning()) {
        const order = comet.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          T.powerRed, () => {}, () => comet.version() === order && !c.over && !done,
        );
      }
      if (outcome === "strike") {
        u = bx = mark.x;
        v = by = mark.y;
        impact();
      } else if (outcome === "wrong" || outcome === "crash") {
        x = mark.x;
        y = mark.y;
        c.fx.burst(x, y, "#ff735e", 61);
        c.fx.popup(x, y - 44, outcome === "wrong" ? comet.word() : "HULL BREACH", "#ffb49b");
        damage(outcome === "wrong");
      } else if (outcome !== "none") {
        const major = outcome !== "split";
        c.fx.burst(mark.x, mark.y, major ? "#9dffe8" : "#ffc17e", major ? 56 : 24);
        if (major) {
          const reward = outcome === "ore" ? "JUMP + ARMOR" : outcome === "cut" ? "TOW RELEASED"
            : outcome === "cargo" ? "SALVAGE ABOARD" : "REPULSION BURST";
          c.fx.popup(mark.x, mark.y - 42, reward, "#efffc7");
        }
        c.sfx(major ? "win" : "tick");
      }
      return;
    }
    if (brimstone) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (brimstone.takeCall()) {
        const order = brimstone.version();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          brimstone.word(), () => {}, () => brimstone.version() === order && !c.over && !done,
          () => brimstone.acknowledge(order),
        );
      }
      age += dt;
      bx = 360 + 47 * sin(age * 1.39);
      by = 313 + 12 * sin(age * 2.16);
      const outcome = brimstone.step(dt), mark = brimstone.impact();
      if (brimstone.takeWarning()) {
        const order = brimstone.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          T.powerRed, () => {}, () => brimstone.version() === order && !c.over && !done,
        );
      }
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "armed" || outcome === "burst" || outcome === "vent" || outcome === "red") {
        const major = outcome !== "red";
        c.fx.burst(mark.x, mark.y, outcome === "armed" ? "#a1ffde" : "#ffba77", major ? 55 : 17);
        if (major) {
          c.fx.burst(mark.x, mark.y, "#f9e2aa", 31);
          c.fx.popup(mark.x, mark.y - 44, outcome === "armed" ? "BATTERY ARMED" : outcome === "burst" ? "CHAIN REFILL" : "ARMOR HIT", "#ffedbd");
        }
        c.sfx(major ? "win" : "good");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, "#ff7b61", outcome === "scorched" ? 25 : 64);
        const message = outcome === "wrong" ? brimstone.word()
          : outcome === "truck" ? "CONVOY HIT" : outcome === "lost" ? "DISTRICT DOWN" : "HULL DAMAGE";
        c.fx.popup(mark.x, mark.y - 48, message, "#ffc4a2");
        if (outcome === "scorched") c.sfx("bad");
        else {
          x = mark.x;
          y = mark.y;
          damage(outcome === "wrong" || outcome === "lost");
        }
      }
      return;
    }
    if (eye) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (eye.ready()) {
        const order = eye.version();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          eye.word(), () => {}, () => eye.version() === order && !c.over && !done,
          () => eye.heardOrder(order),
        );
      }
      age += dt;
      bx = 360 + 59 * sin(age * 1.28);
      by = 316 + 9 * sin(age * 2.39);
      const outcome = eye.step(dt), craft = eye.position(), mark = eye.impact();
      if (eye.takeWarning()) {
        const order = eye.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          T.betweenD, () => {}, () => eye.version() === order && !c.over && !done,
        );
      }
      x = craft.x;
      y = craft.y;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "receiver" || outcome === "door" || outcome === "air") {
        c.fx.burst(mark.x, mark.y, outcome === "receiver" ? "#9effdf" : "#ffbb75", 66);
        c.fx.burst(mark.x, mark.y, "#d8b9ff", 31);
        c.fx.popup(mark.x, mark.y - 46, outcome === "receiver" ? "RECEIVER CAPTURED" : outcome === "door" ? "LOCK HIT" : "MIRROR DOWN", "#ffedbc");
        c.sfx("win");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, "#ff795d", 61);
        c.fx.popup(mark.x, mark.y - 47, outcome === "wrong" ? eye.word() : outcome === "wall" ? "WALL HIT" : "HULL HIT", "#ffbd9b");
        damage(outcome === "wrong");
      }
      return;
    }
    if (jaguar) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (jaguar.called()) {
        const version = jaguar.version();
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void) => void)(
          jaguar.word(), () => {}, () => jaguar.version() === version && !c.over && !done,
          () => jaguar.heardOrder(version),
        );
      }
      age += dt;
      bx = 360 + 74 * sin(age * 1.8);
      by = 351 + 16 * sin(age * 3);
      const outcome = jaguar.step(dt), foot = jaguar.position(), mark = jaguar.impact();
      if (jaguar.warningReady()) {
        const version = jaguar.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          T.canopyLow, () => {}, () => jaguar.version() === version && !c.over && !done,
        );
      }
      x = foot.x;
      y = foot.y;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "gear" || outcome === "plate" || outcome === "dodge") {
        c.fx.burst(mark.x, mark.y, outcome === "plate" ? "#ffae73" : "#b1ffdc", 65);
        c.fx.burst(mark.x, mark.y, "#fdf5b8", 32);
        if (outcome === "gear") c.fx.popup(mark.x, mark.y - 53, "GEAR EQUIPPED", "#c2ffec");
        else if (outcome === "dodge") c.fx.popup(mark.x, mark.y - 53, "PROTECTED", "#c2ffec");
        else c.fx.popup(mark.x, mark.y - 53, "LOCK BROKEN", "#ffce9d");
        c.sfx("win");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, "#ff755b", 57);
        c.fx.popup(mark.x, mark.y - 50, outcome === "wrong" ? jaguar.word() : outcome === "fall" ? "RAVINE" : "HIT", "#ffc49a");
        damage(outcome === "wrong");
      }
      return;
    }
    if (aguijon) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (aguijon.called()) {
        const version = aguijon.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          aguijon.word(), () => {}, () => aguijon.version() === version && !c.over && !done,
        );
      }
      age += dt;
      bx = 360 + 86 * sin(age * 1.08);
      by = 310 + 14 * sin(age * 2.1);
      const outcome = aguijon.step(dt), craft = aguijon.position(), mark = aguijon.impact();
      x = craft.x;
      y = craft.y;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "module" || outcome === "part" || outcome === "parry") {
        c.fx.burst(mark.x, mark.y, outcome === "part" ? "#ffaa68" : "#91ffff", 56);
        c.fx.burst(mark.x, mark.y, "#efc3ff", 32);
        if (outcome === "module") c.fx.popup(mark.x, mark.y - 47, phase === 1 ? "BEAM ONLINE" : "SPREAD ONLINE", "#baffff");
        else if (outcome === "part") c.fx.popup(mark.x, mark.y - 45, "ARMOR BROKEN", "#ffce9d");
        if (outcome === "parry") {
          c.fx.popup(mark.x, mark.y - 47, "PLASMA PARRY · ARMOR", "#baffff");
          c.extraCoins += 2;
          armor = Math.max(armor, 1);
        }
        c.sfx("win");
      } else if (outcome === "pulse") {
        c.fx.burst(mark.x, mark.y, "#91ffff", 38);
        c.sfx("flip");
      } else if (outcome === "wrong" || outcome === "hurt") {
        c.fx.burst(mark.x, mark.y, "#ff775b", 56);
        c.fx.popup(mark.x, mark.y - 42, outcome === "wrong" ? aguijon.word() : "HIT", "#ffad8f");
        damage();
      }
      return;
    }
    if (sortie) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (sortie.called()) {
        const version = sortie.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          sortie.word(), () => {}, () => sortie.version() === version && !c.over && !done,
        );
      }
      age += dt;
      bx = 360 + 78 * sin(age * (1.29 + phase * .19));
      by = 315 + 11 * sin(age * 2.33);
      if (sortie.signal()) c.sfx("jump");
      const outcome = sortie.step(dt, earned), plane = sortie.position(), mark = sortie.impact();
      x = plane.x;
      y = plane.y;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "engine" || outcome === "supply" || outcome === "rescue" || outcome === "approach") {
        c.fx.burst(mark.x, mark.y, "#ffab68", outcome === "engine" ? 36 : 56);
        c.fx.burst(mark.x, mark.y, "#aaffdf", 32);
        if (outcome === "rescue") c.extraCoins += 5;
        c.sfx("win");
      } else if (outcome === "loop" || outcome === "guard" || outcome === "shielded") {
        c.fx.burst(mark.x, mark.y, outcome === "shielded" ? "#ffe293" : "#8bffea", outcome === "shielded" ? 17 : 45);
        c.sfx("flip");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, "#ff775b", 54);
        damage();
      }
      return;
    }
    if (circuit) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (circuit.called()) {
        const version = circuit.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          circuit.word(), () => {}, () => circuit.version() === version && !c.over && !done,
        );
      }
      age += dt;
      bx = 365 + 70 * sin(age * 1.23);
      by = 348 + 12 * sin(age * 2.51);
      if (circuit.signal()) {
        c.fx.burst(x, y + 41, "#ffac60", 48);
        c.fx.burst(x, y + 41, "#7dfce9", 32);
        c.sfx("win");
      }
      const outcome = circuit.step(dt, earned), runner = circuit.position(), mark = circuit.impact();
      x = runner.x;
      y = runner.y;
      if (outcome === "strike") {
        u = x;
        v = y;
        impact();
      } else if (outcome === "fuel" || outcome === "overtake" || outcome === "ramp" || outcome === "land") {
        c.fx.burst(x, y, "#a5ffe3", 40);
        if (outcome === "fuel" || outcome === "overtake") c.fx.burst(x, y, "#ffae66", 35);
        if (outcome === "overtake") c.extraCoins++;
        c.sfx(outcome === "ramp" ? "jump" : "win");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, outcome === "second" ? "#ff9870" : "#ff704a", 60);
        damage();
      }
      return;
    }
    if (knot) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (knot.called()) {
        const version = knot.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          knot.word(), () => {}, () => knot.version() === version && !c.over && !done,
        );
      }
      age += dt;
      bx = 367 + 65 * sin(age * (1.15 + phase * .2));
      by = 353 + 16 * sin(age * 2.34);
      if (knot.signal()) c.sfx("jump");
      const outcome = knot.step(dt, earned), traveler = knot.position(), mark = knot.impact();
      x = traveler.x;
      y = traveler.y;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "letter" || outcome === "land") {
        c.fx.burst(mark.x, mark.y, "#a9ffdf", outcome === "letter" ? 39 : 14);
        if (outcome === "letter") {
          c.fx.burst(mark.x, mark.y, "#ffb781", 36);
          c.extraCoins++;
          c.sfx("win");
        } else c.sfx("flip");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, outcome === "water" ? "#70defe" : "#ff795f", 54);
        damage();
      }
      return;
    }
    if (glide) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (glide.called()) {
        const version = glide.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          glide.word(), () => {}, () => glide.version() === version && !c.over && !done,
        );
      }
      age += dt;
      bx = 385 + 72 * sin(age * (1.24 + phase * .28));
      by = 349 + 29 * sin(age * 2.33);
      if (glide.signal()) c.sfx("jump");
      const outcome = glide.step(dt, earned), bird = glide.position(), mark = glide.impact();
      x = bird.x;
      y = bird.y;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "feather" || outcome === "seal" || outcome === "ring") {
        c.fx.burst(mark.x, mark.y, "#9dffe3", 41);
        c.fx.burst(mark.x, mark.y, "#ffb66e", 36);
        if (outcome === "ring") c.extraCoins += 2;
        c.sfx("win");
      } else if (outcome === "guard") {
        c.fx.burst(mark.x, mark.y, "#ff905e", 59);
        c.fx.burst(mark.x, mark.y, "#77ffe0", 28);
        c.sfx("flip");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, "#ff705a", 54);
        damage();
      }
      return;
    }
    if (nightChase) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (nightChase.readCall()) {
        const version = nightChase.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          nightChase.word(), () => {}, () => nightChase.version() === version && !c.over && !done,
        );
      }
      age += dt;
      bx = 360 + 45 * sin(age * .88);
      by = 343 + 15 * sin(age * 2.2);
      const outcome = nightChase.step(dt, earned);
      const runner = nightChase.position(), mark = nightChase.impact();
      x = runner.x;
      y = runner.y;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "fruit" || outcome === "lantern" || outcome === "tunnel") {
        c.fx.burst(mark.x, mark.y, "#a8ffeb", 38);
        c.fx.burst(mark.x, mark.y, "#ffbe63", 32);
        c.sfx(outcome === "tunnel" ? "jump" : "win");
      } else if (outcome === "capture") {
        c.extraCoins += 2;
        c.fx.burst(mark.x, mark.y, "#ff9e50", 65);
        c.sfx("win");
      } else if (outcome === "wrong" || outcome === "hurt") {
        c.fx.burst(mark.x, mark.y, "#ff7459", 48);
        damage();
      } else if (outcome === "guard") {
        c.fx.burst(mark.x, mark.y, "#ff9460", 20);
        c.sfx("flip");
      } else if (outcome === "dot") c.sfx("tick");
      return;
    }
    if (climb) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (climb.called()) {
        const version = climb.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          climb.word(), () => {}, () => climb.version() === version && !c.over && !done,
        );
      }
      age += dt;
      if (climb.signal()) c.sfx("jump");
      const outcome = climb.step(dt, earned), foot = climb.position(), mark = climb.impact();
      x = foot.x;
      y = foot.y;
      bx = climb.heart();
      by = 478 - phase * 38 + sin(age * 2.76) * 14;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "power" || outcome === "latch") {
        c.fx.burst(mark.x, mark.y - 24, "#b0ffe4", 56);
        c.fx.burst(mark.x, mark.y - 24, "#ffbd6b", 43);
        c.sfx("win");
      } else if (outcome === "armor") {
        c.fx.burst(mark.x, mark.y, "#ffbd78", 30);
        c.sfx("flip");
      } else if (outcome !== "none") {
        c.fx.burst(mark.x, mark.y, "#ff7958", 54);
        damage();
      }
      return;
    }
    if (sling) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (sling.called()) {
        const order = sling.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          sling.word(), () => {}, () => sling.version() === order && !c.over && !done,
        );
      }
      age += dt;
      bx = 360 + 53 * sin(age * (1.38 + phase * .16));
      by = 349 + 10 * sin(age * 2.95);
      if (sling.signal()) c.sfx("jump");
      const outcome = sling.step(dt, earned);
      const caster = sling.position(), mark = sling.impact();
      x = caster.x;
      y = caster.y;
      retreat = Math.max(0, retreat - dt);
      attack.update(dt, x, y, phase);
      if (!retreat && attack.cast(null, x, y, phase)) damage();
      if (c.over) return;
      if (outcome === "strike") {
        u = mark.x;
        v = mark.y;
        impact();
      } else if (outcome === "hinge" || outcome === "clang") {
        c.fx.burst(mark.x, mark.y, outcome === "hinge" ? "#96ffe1" : "#ffcf91", outcome === "hinge" ? 45 : 24);
        c.sfx(outcome === "hinge" ? "flip" : "pop");
      } else if (outcome === "wrong" || outcome === "spent") {
        c.fx.burst(mark.x, mark.y, "#ff8358", 48);
        damage();
      }
      return;
    }
    if (race) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (race.called()) {
        const order = race.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          race.word(), () => {}, () => race.version() === order && !c.over && !done,
        );
      }
      age += dt;
      bx = 360 + 46 * sin(age * 2.2);
      by = 354 + 10 * sin(age * 4.1);
      if (race.signal()) c.sfx("jump");
      const outcome = race.step(dt, earned);
      const rider = race.position();
      x = rider.x;
      y = rider.y;
      if (outcome === "strike") {
        u = x;
        v = y;
        impact();
      } else if (outcome === "branch") {
        c.fx.burst(x, y, "#93ffd4", 45);
        c.sfx("flip");
      } else if (outcome === "pass") {
        c.fx.burst(x, y, "#f5e5b5", 16);
        c.sfx("pop");
      } else if (outcome === "wrong" || outcome === "crash") {
        const p = race.splash();
        c.fx.burst(p.x, p.y, "#ff8059", 50);
        damage();
      }
      return;
    }
    if (goat) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (goat.called()) {
        const order = goat.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          goat.word(), () => {}, () => goat.version() === order && !c.over && !done,
        );
      }
      age += dt;
      bx = 360 + 57 * sin(age * (1.65 + phase * .18));
      by = 341 + 11 * sin(age * 3.9);
      if (c.held("left")) goat.arrow("left");
      else if (c.held("right")) goat.arrow("right");
      const outcome = goat.step(dt, earned);
      const traveler = goat.position();
      x = traveler.x;
      y = traveler.y;
      if (outcome === "strike") {
        u = x;
        v = y;
        impact();
      } else if (outcome === "anchor" || outcome === "spring") {
        c.fx.burst(x, y, "#99ffcd", 40);
        c.sfx("flip");
      } else if (outcome === "land") {
        c.fx.burst(x, y, "#d6df9b", 12);
        c.sfx("jump");
      } else if (outcome === "wrong" || outcome === "fall") {
        const p = goat.splash();
        c.fx.burst(p.x, p.y, "#ff8758", 49);
        damage();
      }
      return;
    }
    if (toad) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (toad.called()) {
        const order = toad.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          toad.word(), () => {}, () => toad.version() === order && !c.over && !done,
        );
      }
      age += dt;
      bx = 360 + 42 * sin(age * 1.62);
      by = 359 + 11 * sin(age * 2.5);
      if (toad.launched()) c.sfx("jump");
      const outcome = toad.step(dt, earned);
      const rider = toad.position();
      x = rider.x;
      y = rider.y;
      if (outcome === "strike") {
        u = x;
        v = y;
        impact();
      } else if (outcome === "anchor" || outcome === "land") {
        c.fx.burst(x, y, outcome === "anchor" ? "#94ffdb" : "#bfdcfa", outcome === "anchor" ? 40 : 17);
        c.sfx(outcome === "anchor" ? "flip" : "pop");
      } else if (outcome === "wrong" || outcome === "splash") {
        const p = toad.splash();
        c.fx.burst(p.x, p.y, "#74e0ff", 55);
        damage();
      }
      return;
    }
    if (organ) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      const word = organ.call();
      if (word) {
        const order = organ.version();
        const valid = () => organ.version() === order && !c.over && !done;
        const ended = () => { if (valid()) organ.ended(order); };
        (c.say as (text: string, played: () => void, valid: () => boolean, started: () => void,
          pace?: number, unavailable?: () => void) => void)(
          word, ended, valid, () => { if (valid()) organ.started(order); }, undefined, ended,
        );
      }
      age += dt;
      bx = 360 + 39 * sin(age * 2.2);
      by = 350 + 10 * sin(age * 3.6);
      const outcome = organ.step(dt, earned);
      const pad = organ.position();
      x = pad.x;
      y = pad.y;
      if (outcome === "strike") {
        u = pad.x;
        v = pad.y;
        impact();
      } else if (outcome === "note") {
        c.fx.burst(pad.x, pad.y, "#9bffd2", 23);
      } else if (outcome !== "wait") {
        c.fx.burst(pad.x, pad.y, "#ff7952", 47);
        damage();
      }
      return;
    }
    if (jail) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (jail.called()) {
        const order = jail.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          jail.word(), () => {}, () => jail.version() === order && !c.over && !done,
        );
      }
      age += dt;
      if (c.held("up")) jail.arrow("up");
      else if (c.held("left")) jail.arrow("left");
      else if (c.held("right")) jail.arrow("right");
      else if (c.held("down")) jail.arrow("down");
      bx = 360 + 75 * sin(age * (1.4 + phase * .3));
      by = 352 + 12 * sin(age * 3.4);
      const outcome = jail.step(dt, earned);
      const traveler = jail.position();
      x = traveler.x;
      y = traveler.y;
      switch (outcome) {
        case "caught":
        case "wrong": {
          const splash = jail.splash();
          c.fx.burst(splash.x, splash.y, "#ff906c", 48);
          damage();
          break;
        }
        case "key":
          c.fx.burst(x, y, "#ffe295", 39);
          c.sfx("flip");
          break;
        case "lever":
        case "free":
          c.fx.burst(x, y, "#9affdf", 44);
          c.sfx("jump");
          break;
        case "strike":
          u = x;
          v = y;
          impact();
          break;
      }
      return;
    }
    if (press) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (press.called()) {
        const order = press.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          press.word(), () => {}, () => press.version() === order && !c.over && !done,
        );
      }
      age += dt;
      if (c.held("up")) press.arrow("up");
      else if (c.held("left")) press.arrow("left");
      else if (c.held("right")) press.arrow("right");
      else if (c.held("down")) press.arrow("down");
      bx = 360;
      by = 349 + 15 * sin(age * (3.2 + phase));
      const outcome = press.step(dt, earned);
      const worker = press.position();
      const pad = press.impact();
      x = worker.x;
      y = worker.y;
      switch (outcome) {
        case "crush":
        case "wrong":
          c.fx.burst(pad.x, pad.y, "#ff7650", 47);
          damage();
          break;
        case "push":
          c.sfx("tick");
          break;
        case "unlock":
        case "belt":
          c.fx.burst(x, y, "#8cffe8", 34);
          c.sfx("flip");
          break;
        case "strike":
          u = pad.x;
          v = pad.y;
          impact();
          break;
      }
      return;
    }
    if (snake) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (snake.called()) {
        const order = snake.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          snake.word(), () => {}, () => snake.version() === order && !c.over && !done,
        );
      }
      age += dt;
      if (c.held("up")) snake.arrow("up");
      else if (c.held("left")) snake.arrow("left");
      else if (c.held("right")) snake.arrow("right");
      else if (c.held("down")) snake.arrow("down");
      bx = 360 + 62 * sin(age * (1.7 + phase * .4));
      by = 360 + 18 * sin(age * 3.7);
      const outcome = snake.step(dt, earned);
      const head = snake.position();
      x = head.x;
      y = head.y;
      switch (outcome) {
        case "crash":
        case "wrong": {
          const blow = snake.blow();
          c.fx.burst(blow.x, blow.y, "#ff7751", 48);
          damage();
          break;
        }
        case "grow":
          c.sfx("pop");
          break;
        case "charge":
          c.fx.burst(x, y, "#f8d56e", 39);
          c.sfx("flip");
          break;
        case "seal":
          c.fx.burst(x, y, "#89ffe1", 40);
          c.sfx("jump");
          break;
        case "strike":
          u = x;
          v = y;
          impact();
          break;
      }
      return;
    }
    if (swamp) {
      flash = Math.max(0, flash - dt);
      if (flash) return;
      if (swamp.called()) {
        const order = swamp.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          swamp.word(), () => {}, () => swamp.version() === order && !c.over && !done,
        );
      }
      age += dt;
      if (c.held("up")) swamp.arrow("up");
      else if (c.held("left")) swamp.arrow("left");
      else if (c.held("right")) swamp.arrow("right");
      else if (c.held("down")) swamp.arrow("down");
      bx = phase === 1 ? 360 + 125 * sin(age * 1.24) : 360 + 64 * sin(age * 1.63);
      by = 363 + 19 * sin(age * 3.2);
      const outcome = swamp.step(dt);
      const rider = swamp.position();
      x = rider.x;
      y = rider.y;
      if (outcome === "land") {
        u = x;
        v = y;
        c.sfx("jump");
        impact();
      } else if (outcome === "crank" || outcome === "aboard") {
        c.fx.burst(x, y, "#95ffed", 35);
        c.sfx("flip");
      } else if (outcome === "wrong" || outcome === "wash") {
        damage();
        const splash = swamp.splash();
        c.fx.burst(splash.x, splash.y, "#52d9ed", 44);
      }
      return;
    }
    const dx = +c.held("right") - +c.held("left"),
      dy = +c.held("down") - +c.held("up");
    if (dx || dy) {
      twins?.arm(clock);
      tx = court ? clamp(x + dx * 60, 62, 658) : clamp(x + dx * 60, 55, 665);
      ty = court ? hammerRail : clamp(y + dy * 60, 490, 895);
    }
    const dist = Math.hypot(tx - x, ty - y);
    portal = Math.max(0, portal - dt);
    if (((earned && gift === 7) || trait(3)) && dist > 330 && !portal) {
      x = tx;
      y = ty;
      portal = 1;
      c.fx.burst(x, y, "#a2eaff", 17);
    }
    const step = Math.min(
      1,
      (dt * (trade?.loaded() ? 0.84 : 1) * (court ? 1460 : earned && gift === 9 ? 910 : trait(1) ? 820 : 660)) /
        Math.max(dist, 0.01),
    );
    x += (tx - x) * step;
    y += (ty - y) * step;
    if (rail()) y = ty = court ? hammerRail : raid?.floor() ?? 801;
    if (kind === 11 && carrying) y = ty = oy;
    flash = Math.max(0, flash - dt);
    if (flash > 0) return;
    warning=Math.max(0,warning-dt/Math.min(1.28,c.speed));
    age += dt;
    retreat = Math.max(0, retreat - dt);
    ferryDelay = Math.max(0, ferryDelay - dt);
    clock += dt * (earned && gift === 3 ? 0.73 : 1) * (trait(2) ? 0.85 : 1);
    if (court) {
      if (court.called()) {
        const order = court.version();
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          court.word(), () => {}, () => court.version() === order && !c.over && !done,
        );
      }
      bx = 360 + 57 * sin(age * (1.8 + phase * .5));
      by = 351 + 23 * sin(age * 6);
      switch (court.step(dt, x, earned)) {
        case "drain":
        case "wrong":
          c.fx.burst(court.markX(), court.markY(), "#ff7437", 47);
          damage();
          break;
        case "charge":
          c.fx.burst(court.markX(), court.markY(), "#ffe279", 49);
          c.sfx("flip");
          break;
        case "deflect":
          c.fx.burst(court.markX(), court.markY(), "#ffaa75", 23);
          c.sfx("bad");
          break;
        case "return":
          c.sfx("pop");
          break;
        case "strike":
          u = court.markX();
          v = court.markY();
          impact();
          break;
      }
      return;
    }
    const watching = twins?.watching(clock) || trade?.listening(clock);
    if (!watching) attack.update(dt * (trait(2) ? 0.8 : 1), x, y, phase);
    if (light.advance(age, x, y)) {
      mastery?.blue();
      retreat = Math.max(1.7, retreat);
      c.sfx("flip");
      c.fx.burst(x, y, "#70fafa", 22);
    }
    const sheltered = fort && phase === 0 && Math.abs(x - switchX()) < 40;
    if (!watching && !retreat && !sheltered && attack.cast(null, x, y, phase)) {
      if (decoy) {
        decoy = false;
        retreat = 0.65;
        c.sfx("flip");
        c.fx.burst(720 - x, y, "#b6d1ff", 49);
      } else damage();
    }
    if (c.over) return;
    bx =
      360 +
      (59 + visit.family * 5) * sin(age * (1 + visit.organ * 0.12) + seed);
    by = 363 + 18 * sin(age * 3.4);
    if (web) {
      if (web.called()) {
        const circuit = index;
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          web.word(), () => {}, () => index === circuit && !c.over && !done,
        );
      }
      const point = web.point();
      u = point.x;
      v = point.y;
      mastery?.step(x, y, u, v, dt);
      switch (web.step(dt, x, y, clock)) {
        case "short":
          c.fx.burst(x, y, "#ff6239", 42);
          damage();
          break;
        case "broken":
          c.fx.burst(x, y, "#f388ff", 21);
          c.sfx("bad");
          break;
        case "wired":
          c.fx.burst(u, v, "#93ffdb", 24);
          c.sfx("pop");
          break;
        case "strike":
          impact();
          return;
      }
      if (clock >= 12) {
        c.fx.burst(x, y, "#ff7645", 46);
        damage();
        choose();
      }
      return;
    }
    if (twins) {
      const next = twins.next();
      u = next.x;
      v = next.y;
      mastery?.step(x, y, u, v, dt);
      const result = twins.step(x, y, tx, ty, clock);
      if (result === "echo" || result === "strike" || result === "miss") {
        const mirror = index;
        (c.say as (text: string, played: () => void, valid: () => boolean) => void)(
          twins.word().es, () => {}, () => !c.over && (mirror === index || result === "strike"),
        );
      }
      if (result === "miss") {
        c.fx.burst(x, y, "#ff7846", 44);
        damage();
      } else if (result === "strike") {
        c.fx.burst(x, y, "#d3a1ff", 32);
        impact();
        return;
      } else if (result !== "wait") {
        c.sfx("flip");
        c.fx.burst(x, y, "#9fffe4", 18);
      }
      if (clock >= 14) {
        c.fx.burst(x, y, "#ff7846", 44);
        damage();
        choose();
      }
      return;
    }
    if (trade) {
      if (trade.called()) {
        attack.reset();
        const order = trade.version();
        const valid = () => trade.version() === order && !c.over && !done;
        const unlock = () => { if (valid()) trade.clearCall(order); };
        const say = c.say as (text: string, played: () => void,
          valid: () => boolean, started?: () => void) => void;
        say.call(c, T.bdA, () => {}, valid);
        say.call(c, trade.word(), unlock, valid, unlock);
      }
      const point = trade.next(clock);
      u = point.x;
      v = point.y;
      mastery?.step(x, y, u, v, dt);
      switch (trade.step(x, y, tx, ty, clock)) {
        case "wrong":
          c.fx.burst(x, y, "#ff7847", 42);
          damage();
          break;
        case "stamp":
        case "pack":
          c.fx.burst(x, y, "#8cffda", 31);
          c.sfx("good");
          retreat = Math.max(retreat, 0.46);
          break;
        case "load":
          c.fx.burst(x, y, "#ffdc73", 22);
          c.sfx("flip");
          break;
        case "strike":
          impact();
          return;
      }
      if (clock >= 16) {
        c.fx.burst(x, y, "#ff7847", 44);
        damage();
        clock = 0;
        trade.reset(phase, index);
        attack.reset();
      }
      return;
    }
    if (raid) {
      if (raid.called()) {
        const word = raid.word();
        const order = raid.version();
        const valid = () => raid.version() === order && !c.over && !done;
        const ready = () => { if (valid()) raid.listen(order); };
        (c.say as (text: string, played: () => void, valid: () => boolean,
          started: () => void) => void)(word, ready, valid, ready);
      }
      const weak = raid.weakPoint(clock);
      u = weak.x;
      v = weak.y;
      mastery?.step(x, y, u, y, dt);
      switch (raid.step(dt, x, y, tx, clock, earned && gift === 0)) {
        case "wrong":
          c.fx.burst(x, y, "#ff7952", 40);
          damage();
          break;
        case "armed":
          retreat = Math.max(retreat, .84);
          c.fx.burst(x, y, "#8cfff0", 30);
          c.sfx("good");
          break;
        case "fire":
          c.fx.burst(x, y - 25, "#9aeeff", 12);
          c.sfx("pop");
          break;
        case "ricochet":
          c.fx.burst(u, v, "#687db8", 16);
          break;
        case "break":
          c.fx.burst(u, v, "#ffb274", 37);
          c.sfx("flip");
          break;
        case "strike":
          impact();
          return;
      }
      if (clock > 20) {
        damage();
        clock = 0;
        raid.reset(phase, index);
      }
      return;
    }
    const f = clock;
    if (carrying) {
      u = dockX;
      v = dockY;
      if (tower && phase === 1) {
        u = messengerDockX(dockX, age);
        v = messengerDockY(age);
      }
      if (kind === 15) {
        v = 680 + 141 * sin(age * 1.9);
        u += 40 * cos(age * 2);
      }
      if (kind === 9) {
        u += (38 + 5 * crown) * sin(age * (2.4 + crown * 0.28));
        if (crown % 2) v -= 70 * (1 + cos(age * 2));
      }
    } else
      switch (kind) {
        case 0:
          v = 505 + f * 172;
          u = ox + 45 * sin(4 * f);
          break;
        case 1:
          u = mine ? oreX(f, index) : sewer ? drainShellX(f, index) : 360 + 262 * sin(f * 1.7 + index);
          v = mine ? oreY(f, index) : sewer ? drainShellY(f, index) : 690 - 134 * Math.abs(sin(f * 4));
          break;
        case 2:
          u = 360 + 247 * cos(f * 1.45 + index);
          v = 699 + 109 * sin(f * 3 + index);
          break;
        case 3:
          u = fragment ? ox : 720 - ox;
          v = fragment ? oy : 1370 - oy;
          break;
        case 4:
          v = 560 + 240 * (index % 2);
          u = ox;
          break;
        case 5:
          u = ox + 55 * cos(f * 2);
          v = oy + 22 * sin(f * 4);
          break;
        case 6:
          v = 675;
          break;
        case 7:
          u = 360 + 226 * cos(f * 2 + index);
          v = 692 + 144 * sin(f * 2 + index);
          break;
        case 8:
          u = ox;
          v = oy;
          break;
        case 10:
          u = 160 + 200 * ((index + chain + route) % 3);
          v = 815 - 122 * chain;
          break;
        case 11:
          u = ox;
          v = oy;
          break;
        case 12:
          u = ox;
          v = Math.min(864, 518 + 174 * f);
          break;
        case 13:
          u = chain === 0 ? ox : 720 - ox;
          v = chain < 2 ? oy : 1370 - oy;
          break;
        case 14:
          u = tower ? relayX(index, chain) : archive ? glyphX(phase, index, chain) : 141 + chain * 218;
          v = tower ? relayY(index, chain) : archive ? glyphY(phase, index, chain) : 675 + 99 * sin((route + index + chain) * 2);
          break;
        case 15:
          u = ox;
          v = oy + 28 * sin(f * 4);
          break;
        case 16:
          u = 360 + 226 * cos(f + index + chain * 0.84);
          v = 689 + 118 * sin(f * 1.4 + chain * 0.84);
          break;
        case 17:
          u = 135 + 225 * ((route + index) % 3);
          v = 674;
          break;
        case 18:
          u = 360 + 195 * sin(f * 1.37 + index);
          v = 801;
          break;
        case 19:
          u = ox + 40 * sin(f * 2);
          v = oy;
          break;
        case 9:
          u = ox + (56 + 8 * crown) * cos((3 + crown * 0.4) * f);
          v = 670 + 124 * sin(f * (2 + crown * 0.4) + index);
          break;
      }
    const radius =
      (earned && gift === 0 ? 105 : 65) +
      (trait(0) ? 17 : trait(8) && rail() ? 36 : 0);
    if (trait(6) && Math.hypot(x - u, y - v) < 180) {
      x += (u - x) * dt * 3;
      y += (v - y) * dt * 3;
    }
    mastery?.step(x, y, u, v, dt);
    if (needsLatch() && Math.hypot(x - latchX(), y - latchY()) < 35) {
      latch = true;
      c.fx.burst(latchX(), latchY(), "#8ffff1", 24);
      c.sfx("flip");
    }
    const near =
      (trait(8) && Math.abs(x - u) < radius + 19 && Math.abs(y - v) < radius) ||
      Math.hypot(x - u, y - v) < radius ||
      (earned && gift === 5 && Math.hypot(720 - x - u, y - v) < radius);
    if (near && !sheltered && !needsLatch() && !ferryDelay) {
      if (!carrying && transit()) {
        carrying = true;
        hold = 0;
        clock = 0;

        retreat = Math.max(retreat, 0.52);
        c.sfx("jump");
        c.fx.burst(x, y, "#ffde57", 20);
        if (tower && phase === 1) {
          const call = dockX < 360 ? T.colTiltL : T.colTiltR;
          const cargo = index;
          const valid = () => phase === 1 && index === cargo && carrying && !c.over;
          const clear = () => { if (valid()) ferryDelay = 0; };
          ferryDelay = 1.55;
          (c.say as (text: string, played: () => void, valid: () => boolean,
            started: () => void, pace?: number, unavailable?: () => void) => void)(
            call, clear, valid, clear, undefined, clear,
          );
        }
        return;
      }
      hold += dt;
      if (
        (kind === 10 || kind === 13 || kind === 14 || kind === 16) &&
        chain < 2 &&
        hold > 0.05
      ) {
        c.sfx("pop");
        c.fx.burst(u, v, ink, archive ? 24 : 15);
        if (archive) retreat = Math.max(retreat, 0.28);
        chain++;
        hold = 0;
        clock = 0;
        return;
      }
      if (fragment && hold > 0.16) {
        fragment = 0;
        hold = 0;
        c.sfx("pop");
        c.fx.burst(u, v, "#aefaff", 15);
      }
      if (!warning&&!fragment && hold >= delay()) {
        impact();
        return;
      }
    } else hold = 0;
    if (
      kind === 5 &&
      Math.hypot(x - (720 - u), y - (1370 - v)) < 37 &&
      clock > 0.8 &&
      !near
    )
      damage();
    if (clock > (kind === 0 ? 3 : kind === 12 ? 3.4 : 4.25)) {
      mastery?.miss();
      if (++miss >= 2) {
        damage();
        miss = 0;
      }
      choose();
    }
  }
  const view = { a: 1, b: 0, c: 0, d: 1, e: 0, f: 0 };
  function paint(g: G) {
    g.save();
    if (!active) {
      if (!reduced)
        for (let i = 0; i < 19; i++) {
          const px = (seed + i * 199 + sin(elapsed + i) * 32) % 720,
            py =
              200 +
              ((i * 107 + ((elapsed * (biome === 2 ? -38 : 43)) % 780) + 780) %
                780);
          if (biome === 2) ring(g, px, py, 6, "#a0faff77");
          else if (biome === 4 || biome === 1)
            line(g, px, py, px - 4, py + 14, spark, 3);
          else oval(g, px, py, biome === 0 ? 7 : 3, 3, spark);
        }
      if (elapsed < 2.6 || notice > 0) {
        g.globalAlpha = Math.min(1, Math.max(2.6 - elapsed, notice) * 3);
        g.fillStyle = "#051226eb";
        g.fillRect(87, 234, 546, 49);
        label(g, notice > 0 ? banner : title, 360, 258, 24, ink, 520);
      }
      g.restore();
      return;
    }
    if (foam) {
      foam.draw(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (rencor) {
      rencor.draw(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (idol) {
      idol.draw(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (forge) {
      forge.draw(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (censor) {
      censor.paint(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (chameleon) {
      chameleon.paint(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (watchmaker) {
      watchmaker.paint(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (despair) {
      despair.paint(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (accuser) {
      accuser.paint(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (sembrador) {
      sembrador.paint(g, flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (mecha) {
      mecha.paint(g, phaseTitles[phase], flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (bear) {
      bear.paint(g, phaseTitles[phase], flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (deluge) {
      deluge.paint(g, phaseTitles[phase], flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (warden) {
      warden.paint(g, phaseTitles[phase], flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (glutton) {
      glutton.paint(g, phaseTitles[phase], flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (mole) {
      mole.paint(g,phaseTitles[phase],flash>0,done,reduced);
      g.restore();
      return;
    }
    if (sphinx) {
      sphinx.paint(g,phaseTitles[phase],flash>0,done,reduced);
      g.restore();
      return;
    }
    if (joust) {
      joust.paint(g,phaseTitles[phase],flash>0,done,reduced);
      g.restore();
      return;
    }
    if (guilt) {
      guilt.paint(g,phaseTitles[phase],flash>0,done,reduced);
      g.restore();
      return;
    }
    if (abyss) {
      abyss.paint(g,phaseTitles[phase],flash>0,done,reduced);
      g.restore();
      return;
    }
    if (raptor) {
      raptor.paint(g, phaseTitles[phase], flash > 0, done, reduced, !!platformButtons);
      g.restore();
      return;
    }
    if (dragon) {
      dragon.paint(g,phaseTitles[phase],flash>0,done,reduced,!!platformButtons);
      g.restore();
      return;
    }
    if (iron) {
      iron.paint(g, phaseTitles[phase], flash > 0, done, reduced, !!platformButtons);
      g.restore();
      return;
    }
    if (owl) {
      owl.paint(g, phaseTitles[phase], flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (queen) {
      queen.paint(g, phaseTitles[phase], flash > 0, done, reduced);
      g.restore();
      return;
    }
    if (comet) {
      comet.paint(g, phaseTitles[phase], flash > 0, done, reduced);
      g.restore();
      return;
    }
    const backdrop = facade ?? art;
    if (backdrop) g.drawImage(backdrop, 0, 0);
    if (!facade) {
      g.fillStyle = "#03092274";
      g.fillRect(0, 0, 720, 1000);
    }
    if (final && !facade && !aguijon && !jaguar && !eye && !brimstone) {
      for (let i = 0; i < 18; i++) {
        const a = (i * tau) / 18 + (reduced ? 0 : elapsed * 0.2);
        line(
          g,
          360 + 125 * cos(a),
          360 + 125 * sin(a),
          360 + 405 * cos(a),
          360 + 405 * sin(a),
          night,
          11,
        );
      }
    }
    // Widen the arena in landscape without stretching its characters.
    const projection = captureProjection(g, view);
    const aspect = Math.max(1, Math.abs(projection.a / projection.d));
    const fit = 1 / aspect;
    let incoming = false;
    g.save();
    g.translate(bx, by);
    const scale = court || swamp || snake || press || jail || organ || toad || goat || race || sling || climb || nightChase || glide || knot || circuit || sortie || aguijon || jaguar || eye || brimstone ? 1.55 : final && phase === 2 ? 1.24 : 0.94;
    g.scale(scale * fit, scale);
    if (done) {
      g.globalAlpha = hit / 0.45;
      g.rotate((0.45 - hit) * 3);
      g.scale(hit / 0.45, hit / 0.45);
    }
    if (court) paintHammer(g, age, phase, hit, reduced);
    else if (swamp) paintBoatman(g, age, phase, hit, reduced);
    else if (snake) paintSerpent(g, age, phase, hit, reduced);
    else if (press) paintPress(g, age, phase, hit, reduced, press.piston());
    else if (jail) paintJailer(g, age, phase, hit, reduced);
    else if (organ) paintDirector(g, age, phase, hit, reduced);
    else if (toad) paintToad(g, age, phase, hit, reduced);
    else if (goat) paintGoat(g, age, phase, hit, reduced);
    else if (race) paintRival(g, age, phase, hit, reduced);
    else if (climb) paintApolion(g, age, phase, hit, reduced);
    else if (nightChase) paintNightHunger(g, age, phase, hit, reduced);
    else if (glide) paintGavilan(g, age, phase, hit, reduced);
    else if (knot) paintKnot(g, age, phase, hit, reduced);
    else if (circuit) paintAuriga(g, age, phase, hit, reduced);
    else if (brimstone) paintBrimstone(g, age, phase, hit, reduced);
    else if (eye) paintObservatory(g, age, phase, hit, reduced);
    else if (jaguar) paintJaguar(g, age, phase, hit, reduced);
    else if (aguijon) paintAguijon(g, age, phase, hit, reduced);
    else if (sortie) paintAlbatros(g, age, phase, hit, reduced);
    else if (web) paintWeaver(g, reduced ? 0 : age, phase, hit * 2, attack.wind());
    else if (twins) paintTwins(g, reduced ? 0 : age, phase, hit * 2, attack.wind());
    else if (trade) paintMerchant(g, reduced ? 0 : age, phase, hit * 2, attack.wind());
    else drawBoss(g, reduced ? 0 : age, phase, hit * 2, attack.wind());
    g.restore();
    g.fillStyle = "#070f27dc";
    g.fillRect(0, 175, 720, 66);
    if ((court || swamp || snake || press || jail || organ || toad || goat || race || sling || climb || nightChase || glide || knot || circuit || sortie || aguijon || jaguar || eye || brimstone) && aspect > 1.35) {
      g.save();
      g.translate(360, 198);
      g.scale(fit, 1);
      label(g, phaseTitles[phase], 0, 0, 40, ink, 660 / fit);
      g.restore();
    } else label(g, final ? phaseTitles[phase] : boss, 360, 198, 26, ink, 440);
    for (let i = 0; i < max; i++) {
      g.fillStyle = i < life ? ink : "#43475d";
      g.fillRect(160 + (400 * i) / max, 221, 400 / max - 5, 10);
    }
    g.fillStyle = "#05112e7a";
    g.fillRect(0, 483, 720, 424);
    if (!court && !swamp && !snake && !press && !jail && !organ && !toad && !goat && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone) light.paint(g, age);
    if (court && !done) court.paint(g, x, earned, reduced, fit);
    if (swamp && !done) swamp.paint(g, reduced, fit);
    if (snake && !done) snake.paint(g, earned, reduced, fit);
    if (press && !done) press.paint(g, fit, reduced);
    if (jail && !done) jail.paint(g, fit, reduced);
    if (organ && !done) organ.paint(g, earned, fit);
    if (toad && !done) toad.paint(g, earned, reduced, fit);
    if (goat && !done) goat.paint(g, earned, reduced, fit);
    if (sling && !done) sling.paint(g, reduced, fit);
    if (climb && !done) climb.paint(g, fit, reduced, !platformButtons);
    if (nightChase && !done) nightChase.paint(g, fit, reduced);
    if (glide && !done) glide.paint(g, fit, reduced);
    if (knot && !done) knot.paint(g, fit, reduced, earned);
    if (circuit && !done) circuit.paint(g, fit, reduced);
    if (sortie && !done) sortie.paint(g, fit, reduced);
    if (aguijon && !done) aguijon.paint(g, fit, reduced);
    if (jaguar && !done) jaguar.paint(g, fit, reduced);
    if (eye && !done) eye.paint(g, fit, reduced);
    if (brimstone && !done) brimstone.paint(g, fit, reduced);
    if (race && !done) {
      race.paint(g, fit, reduced);
      for (let i = 0; i < 2; i++) {
        const button = i ? 616 : 104;
        slab(g, button - 72, 825, 144, 62, "#0d243bc9", 14);
        g.save();
        g.translate(button, 855);
        g.scale(fit, 1);
        label(g, i ? "Slide" : "Jump", 0, 0, aspect > 1.35 ? 35 : 22, "#d6ffef", 132 / fit);
        g.restore();
      }
    }
    if (!flash && !done && !court && !swamp && !snake && !press && !jail && !organ && !toad && !goat && !race && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone) {
      if (retreat) ring(g, x, y, 47 + retreat * 26, "#62ffdb");
      // Keep the telegraph visible through immunity so a fading shield
      // never reveals a live projectile without warning.
      g.save();
      if (retreat) g.globalAlpha = 0.46;
      if (!twins?.watching(clock) && !trade?.listening(clock)) attack.cast(g, x, y, phase);
      g.restore();
    }
    if (web && !done) web.paint(g, clock, reduced);
    if (twins && !done) twins.paint(g, clock, reduced);
    if (trade && !done) trade.paint(g, clock, x, y, reduced);
    if (raid && !done) raid.paint(g, clock, x, reduced, earned && gift === 0);
    if (!web && !twins && !trade && !raid && !snake && !jail && !toad && !goat && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone && (kind === 10 || kind === 13 || kind === 14 || kind === 16)) {
      for (let i = 0; i <= 2; i++)
        ring(g, 308 + 52 * i, 506, 13, i < chain ? "#60ffbf" : "#f5c353");
      if (kind === 13) {
        line(g, ox, oy, 720 - ox, oy, spark);
        line(g, 720 - ox, oy, 720 - ox, 1370 - oy, spark);
      }
      if (kind === 10) line(g, u - 80, v + 35, u + 80, v + 35, ink, 9);
    }
    if (tower && phase === 0) {
      for (let i = 0; i < 3; i++) {
        const gx = relayX(index, i), gy = relayY(index, i);
        if (i) line(g, relayX(index, i - 1), relayY(index, i - 1), gx, gy, "#d3c0a260", 5);
        slab(g, gx - 30, gy + 15, 60, 34, i < chain ? "#51caa6" : "#53617d", 7);
        line(g, gx, gy - 20, gx, gy - 66, i < chain ? "#8bffd5" : "#c59b75", 6);
        ring(g, gx, gy - 52, 19, i < chain ? "#8bffd5" : "#e5c27c", .8);
      }
    }
    if (tower && phase === 1) {
      const fx = messengerDockX(dockX, age), fy = messengerDockY(age);
      ferry(g, fx, fy, false, dockX < 360 ? -1 : 1);
      if (carrying) {
        if (ferryDelay) ring(g, fx, fy, 35, "#ffdc96", 1 - ferryDelay / 1.55);
        else label(g, dockX < 360 ? "←" : "→", fx, fy - 80, 28, "#81ffd1");
      }
    }
    if (tower && phase === 2) {
      line(g, 360, 857, u, v, latch ? "#79ffd6a5" : "#ebba7a70", 5);
      slab(g, 319, 836, 82, 42, "#244058", 10);
      ring(g, 360, 857, 24 + (latch ? 0 : sin(age * 6) * 4), latch ? "#7dffce" : "#ffd797", 3);
      if (latch) ring(g, u, v, 73 - 20 * Math.min(1, hold / delay()), "#8effd0");
    }
    if (archive && kind === 14) {
      for (let i = 1; i < 3; i++)
        line(g, glyphX(phase, index, i - 1), glyphY(phase, index, i - 1),
          glyphX(phase, index, i), glyphY(phase, index, i), "#f2bca76b", 4);
      for (let i = 0; i < 3; i++) {
        const gx = glyphX(phase, index, i), gy = glyphY(phase, index, i);
        slab(g, gx - 40, gy + 26, 80, 15, i < chain ? "#66eab4" : "#6f526b", 6);
        if (i !== chain) {
          const color = i < chain ? "#93ffcd" : "#deb5c678";
          ring(g, gx, gy, 29, color, .88);
          carvedGlyph(g, gx, gy, i, color);
        }
      }
    }
    if (!press && kind === 11) line(g, ox, oy, dockX, dockY, ink, 6);
    if (mine && phase === 1) {
      line(g, 81, oy + 18, 638, oy + 18, "#a4896db0", 5);
      oreCart(g, carrying ? x : u, oy - 22, dockX > ox ? 1 : -1, "#f6dea6");
    }
    if (mine && phase === 2) {
      line(g, 75, 560, 75, 855, "#ffd18a80", 11);
      line(g, 645, 560, 645, 855, "#ffd18a80", 11);
      line(g, 100, 779, 622, 779, "#ffd18a70", 6);
    }
    if (kind === 12 && !raid && !court && !swamp && !sling && !circuit && !aguijon && !jaguar && !eye && !brimstone)
      for (let j = 0; j < 2; j++)
        line(g, 250 + j * 220, 500, 250 + j * 220, 902, "#d4fffb47", 5);
    if (fort && phase === 0) {
      const cover = switchX();
      slab(g, cover - 39, 771, 78, 56, "#292941", 9);
      slab(g, cover - 32, 776, 64, 10, "#7d6171", 3);
      line(g, cover, 801, u, v, latch ? "#81ffcd90" : "#e8ad7660", 4);
      ring(g, cover, 801, 20 + (!latch ? 5 * sin(age * 7) : 0), latch ? "#77ffcd" : "#ffe08c", 3);
    }
    if (fort && phase === 2) {
      line(g, ox, oy, dockX, dockY, "#70ccaf67", 7);
      slab(g, dockX - 34, dockY - 26, 68, 52, "#2b344e", 10);
      line(g, dockX - 21, dockY - 17, dockX + 21, dockY - 17, carrying ? "#94ffcc" : "#865d66", 4);
    }
    if (kind === 18 && !fort && !raid && !sling && !sortie && !aguijon && !jaguar && !eye && !brimstone) {
      line(g, bx, by, u, 770, spark, 5);
      line(g, x, 780, x, 497, "#77f9ed", 4);
    }
    if (!organ && kind === 17) ring(g, u, v, 83 - 31 * (clock % 1), ink);
    if (kind === 19 && !climb && !aguijon && !jaguar && !eye && !brimstone) line(g, u - 53, v - 47, u + 53, v - 47, ink, 12);
    if (sewer && phase === 0) {
      slab(g, u - 65, v + 28, 130, 16, latch ? "#71f3d1b7" : "#ac9f78e0", 6);
      if (needsLatch()) {
        ring(g, u, underPlate(), 27, "#8ffff1", 1);
        label(g, "↑", u, underPlate(), 27, "#bdfcef");
      }
    }
    if (sewer && phase === 2) {
      for (let i = 0; i < 3; i++)
        line(g, 82, 612 + i * 114, 638, 612 + i * 114, "#d7bf8c65", 5);
      drainShell(g, u, v, 26, clock * 2.7, false);
    }
    if (rail() && !raid && !court && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone) {
      line(g, 55, 811, 665, 811, "#95ffdf59", 6);
      line(g, x - 64, 805, x + 64, 805, "#8cfff0", 16);
    }
    if (transit()) {
      const gx = carrying ? u : dockX,
        gy = carrying ? v : dockY;
      if (ferryDelay) {
        ring(g, gx, gy, 54, "#d5ad76", .72);
      } else {
        ring(g, gx, gy, 54, "#63ffb5");
        ring(g, gx, gy, 63, "#c5fff5");
        if (carrying) line(g, x, y, gx, gy, "#70ffe8a5", 5);
        else label(g, "↳", gx, gy, 38, "#65ffad");
      }
    }
    if (kind === 5 && !twins && !trade && !nightChase && !eye && !brimstone) {
      oval(g, 720 - u, 1370 - v, 34, 34, "#ac5235");
      star(g, 720 - u, 1370 - v, 30, "#ff8570");
    }
    if (!press && !organ && !toad && !goat && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone && (kind === 6 || kind === 17))
      for (let i = 0; i < 3; i++) ring(g, 135 + 225 * i, 675, 76, "#acffcb85");
    if (kind === 7 && !snake && !sling && !sortie && !aguijon && !jaguar && !eye && !brimstone) {
      g.beginPath();
      g.ellipse(360, 692, 226, 144, 0, 0, tau);
      g.strokeStyle = "#ffffff60";
      g.lineWidth = 3;
      g.stroke();
    }
    if (
      !web &&
      !twins &&
      !trade &&
      !raid &&
      !court &&
      !swamp &&
      !snake &&
      !press &&
      !jail &&
      !organ &&
      !toad &&
      !goat &&
      !race &&
      !sling &&
      !climb &&
      !nightChase &&
      !glide &&
      !knot &&
      !circuit &&
      !sortie &&
      !aguijon &&
      !jaguar &&
      !eye &&
      !brimstone &&
      !carrying &&
      !done &&
      (!flash || flash < 0.3) &&
      (kind !== 8 || clock < 1.13 || clock > 2.7 || c.hintOn)
    ) {
      g.save();
      g.translate(u, v);
      g.scale(fit, 1);
      g.translate(-u, -v);
      oval(g, u, v, 57, 57, "#fff18347");
      oval(g, u, v, 37, 37, "#53342a");
      if (archive && kind === 14) carvedGlyph(g, u, v, chain, "#ffde56");
      else emblem(g, u, v, 60, "#ffde56");
      g.restore();
      ring(
        g,
        u,
        v,
        43 + 3 * sin(7 * elapsed),
        fragment ? "#7ffaff" : "#fff8bd",
      );
      if(warning)ring(g,u,v,48+warning*28,"#ffe985",1-warning/.55);
      if (fragment) line(g, u - 18, v - 18, u + 18, v + 18, "#bfffff", 10);
      if (hold > 0) ring(g, u, v, 55, "#6bffce", Math.min(1, hold / delay()));
    }
    if (travel > 0 && !aguijon && !jaguar && !eye && !brimstone) {
      const q = 1 - travel / 0.29;
      if (kind === 19) {
        line(g, x, y, x, y - 135 * q, ink, 14);
        emblem(g, x, y - 135 * q, 51, "white");
      }
      line(g, x, y, bx, by, "#fff49e", travel * 45);
      if (!reduced) {
        ring(g, bx, by, 36 + q * 189, "#ffe283");
        for (let i = 0; i < 18; i++) {
          const a = (tau * i) / 18 + q,
            r = q * (i % 2 ? 174 : 133);
          line(
            g,
            bx + r * cos(a),
            by + r * sin(a),
            bx + (r + 21) * cos(a),
            by + (r + 21) * sin(a),
            i % 2 ? "white" : ink,
            8,
          );
        }
      }
    }
    if (earned && gift === 5 && (!twins || decoy)) ring(g, 720 - x, y, 31, "#7bffff");
    if (!court && !swamp && !snake && !press && !jail && !organ && !toad && !goat && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone) {
      g.save();
      g.translate(x, y);
      g.scale(fit, 1);
      oval(g, 0, 0, 29, 29, shock ? "#ff624c" : "#1a4674");
      if (ship) {
        line(g, -24, 17, 0, -25, ink, 10);
        line(g, 24, 17, 0, -25, ink, 10);
        line(g, 0, 2, 0, 30 + 7 * sin(age * 16), "#ffac48", 9);
      } else if (kind === 11 || kind === 14 || kind === 13) {
        g.fillStyle = ink;
        g.fillRect(-14, -14, 28, 28);
      } else star(g, 0, 0, 21, carrying ? "#ffe26d" : "white");
      g.restore();
      ring(g, x, y, 30, "#91fffd");
      if (!flash && !done && !retreat && !shock && "incoming" in attack) {
        incoming = attack.incoming(x, y, phase);
        if (incoming) {
          ring(g, x, y, 43, "#45142a");
          ring(g, x, y, 48, "#ff6957");
          g.save();
          g.translate(x, y - 54);
          g.scale(fit, 1);
          slab(g, -16, -21, 32, 30, "#892a38", 8);
          label(g, "!", 0, -5, 29, "#fff4db");
          g.restore();
        }
      }
    }
    if (armor && !brimstone) {
      const craft = eye?.position();
      ring(g, craft?.x ?? x, craft?.y ?? y, 42, "#c3ff8d");
    }

    if (carrying) ring(g, x, y, 39, "#ffc844");
    if (kind === 3 && fragment && !aguijon && !jaguar && !eye && !brimstone) {
      g.fillStyle = "#98ebffd4";
      g.fillRect(u - 31, v - 31, 62, 62);
      label(g, "✧", u, v, 42, "#fff");
    }
    if (final && phase === 2 && !done && !aguijon && !jaguar && !eye && !brimstone) {
      for (let i = 0; i < life; i++) {
        const a = age * 1.9 + (i * tau) / life;
        const xx = bx + 127 * cos(a),
          yy = by + 98 * sin(a);
        g.save();
        g.translate(xx, yy);
        g.scale(fit, 1);
        g.translate(-xx, -yy);
        oval(g, xx, yy, 15, 15, "#352140");
        star(g, xx, yy, 13, ink);
        g.restore();
      }
    }
    if (final && phase === 2 && life < 3 && !eye && !brimstone)
      ring(g, bx, by, 108 + sin(age * 7) * 10, "#ffd66d");
    if (mastery) {
      if (mastery.ready()) ring(g, x, y, 49, "#ffdf68");
      g.fillStyle = "#051436ed";
      g.fillRect(60, 431, 600, 49);
      label(
        g,
        critical > 0 ? "¡Impacto!   +1" : skill,
        360,
        456,
        critical > 0 ? 33 : 24,
        critical || mastery.ready() ? "#ffdf68" : "#d5eafe",
        575,
      );
    }
    if (!eye) {
      g.fillStyle = "#030d24ea";
      g.fillRect(0, 907, 720, 93);
    }
    if (aguijon && !done) aguijon.controls(g, fit);
    if (brimstone) {
      if (!done) brimstone.controls(g, fit);
      slab(g, 102, 240, 516, 63, "#09152cda", 13);
      g.save();
      g.translate(360, 256);
      g.scale(fit, 1);
      label(g, done ? "¡Victoria!" : brimstone.instruction(), 0, 0, aspect > 1.35 ? 35 : 26, "white", 485 / fit);
      if (!done) label(g, "Choose a silo · Tap ahead of a comet", 0, 28, aspect > 1.35 ? 24 : 19, "#b2ffec", 447 / fit);
      g.restore();
    } else if (eye) {
      if (!done && !eyeTouch) eye.controls(g, fit);
      slab(g, 112, 239, 496, 64, "#09152cda", 13);
      g.save();
      g.translate(360, 256);
      g.scale(fit, 1);
      label(g, done ? "¡Victoria!" : eye.instruction(), 0, 0, aspect > 1.35 ? 37 : 27, "white", 473 / fit);
      if (!done) label(g, eyeTouch ? "Drag or steer · Tap Bomb" : "Drag / Arrows · Bomb / Space", 0, 28, aspect > 1.35 ? 24 : 19, "#b2ffec", 433 / fit);
      g.restore();
    } else if (jaguar) {
      if (!jaguarTouch && !done) jaguar.controls(g, fit);
      g.save();
      g.translate(360, jaguarTouch && aspect > 1.35 ? 941 : 873);
      g.scale(fit, 1);
      label(g, done ? "¡Victoria!" : jaguar.instruction(), 0, 0, aspect > 1.35 ? 36 : 26, "white", 508 / fit);
      if (jaguarTouch && !done && aspect > 1.35) label(g, "Stick · Jump · Duck · Aim", 0, 33, 19, "#b0f6da", 350 / fit);
      g.restore();
    } else if (court || swamp || snake || press || jail || organ || toad || goat || race || sling || climb || nightChase || glide || knot || circuit || sortie || aguijon || jaguar || eye || brimstone) {
      if (press) {
        slab(g, 18, 924, 110, 55, "#263c58", 11);
        slab(g, 592, 924, 110, 55, "#263c58", 11);
        for (let right = 0; right < 2; right++) {
          g.save();
          g.translate(right ? 647 : 73, 950);
          g.scale(fit, 1);
          label(g, right ? "Undo" : "Reset", 0, 0, aspect > 1.35 ? 37 : 23, "#def5ff", 105 / fit);
          g.restore();
        }
      }
      g.save();
      g.translate(360, 929);
      g.scale(fit, 1);
      label(g, done ? "¡Victoria!" : (court?.instruction() ?? swamp?.instruction() ?? snake?.instruction() ?? press?.note() ?? jail?.instruction() ?? organ?.instruction() ?? toad?.instruction() ?? goat?.instruction() ?? race?.instruction() ?? sling?.instruction() ?? climb?.instruction() ?? nightChase?.instruction() ?? glide?.instruction() ?? knot?.instruction() ?? circuit?.instruction() ?? sortie?.instruction() ?? aguijon!.instruction()), 0, 0, aspect > 1.35 ? 40 : 28, "white", (aguijon ? 368 : press ? 452 : 690) / fit);
      label(g, aguijon ? "Drag / Arrows · Space / X" : sortie ? "Drag to fly · Space to loop · F to hold fire" : circuit ? "Drag to steer · Brake and Boost or arrow keys" : knot ? "Tap and drag to jump · Arrows and Space" : glide ? "Tap or use Space · Let gravity bring you down" : nightChase ? "Swipe or use arrows · The maze keeps moving" : climb ? "Move and jump · Land from above to strike" : sling ? "Pull down to fire  ·  Tap the bank to dodge" : race ? "Swipe or use arrows  ·  Tap Jump or Slide" : goat ? "Drag or use arrows  ·  Land from above to keep bouncing" : toad ? "Drag to aim, hold and release  ·  Arrows and Space" : organ ? "Tap the picture pads  ·  Left, Up, Right on keyboard" : jail ? "Swipe or use arrows  ·  Watch the lights in the corridors" : press ? "Swipe or use arrows  ·  Push from behind" : snake ? "Swipe or use arrows  ·  Avoid your tail and the venom" : swamp ? "Tap a nearby raft or use arrows  ·  Red means danger" : "Slide the paddle  ·  Aim with its edges  ·  Save the rebound",
        0, 47, aspect > 1.35 ? 27 : 22, "#9dffee", (aguijon ? 368 : press ? 452 : 690) / fit);
      g.restore();
    } else {
      label(
        g,
        done
          ? "¡Victoria!"
          : raid
            ? raid.instruction(clock)
            : trade
            ? trade.gate(clock) ? "Wait for the inspection gate" : trade.instruction()
            : twins && twins.count()
            ? twins.word().es
            : web && !web.node()
            ? web.prompt()
            : web && web.gated(clock)
            ? "Wait for the bridge to open"
            : ferryDelay
            ? "Listen for dock clearance"
            : carrying
            ? "Return to the green ring"
            : instruction(),
        360,
        932,
        26,
        "white",
      );
      label(
        g,
        raid
          ? "Slide to aim  ·  Fire from a stop  ·  Dodge red"
          : trade
          ? clock > 13 ? "Deliver before the stall closes" : "Follow the belts  ·  Keep clear of red cargo"
          : twins
          ? clock > 11 ? "Match before the mirrors shatter" : "Pause at a mirror to reveal it"
          : web
          ? clock > 9 ? "Recharge before the overload" : "Stay on the wire  ·  Dodge the red pulses"
          : incoming
          ? "Move clear of the attack lane"
          : miss
          ? "Catch the next gold mark or lose a heart"
          : "Drag / arrows  ·  Gold hits  ·  Blue shields  ·  Dodge red",
        360,
        973,
        23,
        incoming || miss ? "#ff907e" : "#9dffee",
      );
    }
    if (flash > 0) {
      g.fillStyle = "#070f28c9";
      g.fillRect(0, 565, 720, 121);
      label(g, place, 360, 601, 38, ink);
      label(g, earned && !court && !swamp && !snake && !press && !jail && !organ && !toad && !goat && !race && !sling && !climb && !nightChase && !glide && !knot && !circuit && !sortie && !aguijon && !jaguar && !eye && !brimstone ? relic.guide : instruction(), 360, 653, 26, "white");
    }
    g.restore();
  }
  function bind(scene: Scene) {
    const { down, up, move, act, dir, solve, hint, destroy, dbg } = scene;
    if (foam) foamKit = (scene as Scene & { foamKit?: () => FoamKit }).foamKit;
    if (rencor) wardKit = (scene as Scene & { wardKit?: () => WardKit }).wardKit;
    if (idol) idolKit = (scene as Scene & { idolKit?: () => IdolKit }).idolKit;
    if (forge) forgeKit = (scene as Scene & { forgeKit?: () => ForgeKit }).forgeKit;
    if (censor) testimonyKit = (scene as Scene & { testimonyKit?: () => TestimonyKit }).testimonyKit;
    if (chameleon) vaultKit = (scene as Scene & { vaultKit?: () => VaultKit }).vaultKit;
    if (watchmaker) pinballKit = (scene as Scene & { pinballKit?: () => PinballKit }).pinballKit;
    if (despair) scaffoldKit = (scene as Scene & { scaffoldKit?: () => ScaffoldKit }).scaffoldKit;
    if (accuser) fleetKit = (scene as Scene & { fleetKit?: () => FleetKit }).fleetKit;
    if (sembrador) surveyKit = (scene as Scene & { surveyKit?: () => SurveyKit }).surveyKit;
    if (mecha) sparkKit = (scene as Scene & { sparkKit?: () => SparkKit }).sparkKit;
    if (bear) frostKit = (scene as Scene & { frostKit?: () => FrostKit }).frostKit;
    if (deluge) prismKit = (scene as Scene & { prismKit?: () => PrismKit }).prismKit;
    if (warden) lagoonKit = (scene as Scene & { lagoonKit?: () => LagoonKit }).lagoonKit;
    if (glutton) kitchenKit = (scene as Scene & { kitchenKit?: () => KitchenKit }).kitchenKit;
    if (mole) tunnelKit = (scene as Scene & { tunnelKit?: () => TunnelKit }).tunnelKit;
    if (sphinx) sphinxKit = (scene as Scene & { sphinxKit?: () => SphinxKit }).sphinxKit;
    if (joust) joustKit = (scene as Scene & { joustKit?: () => JoustKit }).joustKit;
    if (guilt) gardenKit = (scene as Scene & { gardenKit?: () => GardenKit }).gardenKit;
    if (abyss) wellKit = (scene as Scene & { wellKit?: () => WellLoadout }).wellKit;
    if (raptor) valleyKit = (scene as Scene & { valleyKit?: () => ValleyLoadout }).valleyKit;
    if (dragon) capsuleKit = (scene as Scene & { capsuleKit?: () => CapsuleLoadout }).capsuleKit;
    if (owl) bellPair = () => !!(dbg?.call(scene) as { duo?: boolean } | undefined)?.duo;
    const stopFoam = foam?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopRencor = rencor?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopIdol = idol?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopForge = forge?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopCensor = censor?.listen(() => active && !flash && !done && !c.over);
    const stopChameleon = chameleon?.listen(() => active && !flash && !done && !c.over);
    const stopWatchmaker = watchmaker?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopDespair = despair?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopAccuser = accuser?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopSembrador = sembrador?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopMecha = mecha?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopBear = bear?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopDeluge = deluge?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopWarden = warden?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopGlutton = glutton?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopMole = mole?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopJoust = joust?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopGarden = guilt?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopAbyss = abyss?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const stopOwl = owl?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    const disposeComet = comet?.listen((c as Session).engine?.canvas);
    const queenInputs = queen?.listen((c as Session).engine?.canvas, () => active && !flash && !done && !c.over);
    if (organ || toad || goat || race || sling || climb || nightChase || knot || circuit || sortie || aguijon || jaguar || eye || brimstone || comet || queen || owl || iron || dragon || raptor || abyss || guilt || joust || mole || glutton || warden || deluge || bear || mecha || sembrador || accuser || despair || watchmaker || chameleon || censor || forge || idol || rencor || foam) {
      const releaseCancel = toad?.cancel ?? race?.cancel ?? sling?.cancel ?? eye?.cancel ?? iron?.cancel;
      const dispose = releaseCancel
        ? onBoardInterrupt(c, releaseCancel)
        : onInterrupt(organ?.cancel ?? goat?.cancel ?? climb?.cancel ?? nightChase?.cancel ?? knot?.cancel ?? circuit?.cancel ?? sortie?.cancel ?? aguijon?.cancel ?? jaguar?.cancel ?? comet?.cancel ?? queenInputs?.cancel ?? owl?.stop ?? dragon?.cancel ?? raptor?.cancel ?? abyss?.cancel ?? guilt?.cancel ?? joust?.cancel ?? mole?.cancel ?? glutton?.cancel ?? warden?.cancel ?? deluge?.cancel ?? bear?.cancel ?? foam?.cancel ?? rencor?.cancel ?? idol?.cancel ?? forge?.cancel ?? censor?.cancel ?? chameleon?.cancel ?? watchmaker?.cancel ?? despair?.cancel ?? accuser?.cancel ?? sembrador?.cancel ?? mecha?.cancel ?? (() => {}));
      if (foam && typeof window !== "undefined") window.addEventListener("pointercancel", foam.cancel, true);
      if (rencor && typeof window !== "undefined") window.addEventListener("pointercancel", rencor.cancel, true);
      if (idol && typeof window !== "undefined") window.addEventListener("pointercancel", idol.cancel, true);
      if (forge && typeof window !== "undefined") window.addEventListener("pointercancel", forge.cancel, true);
      const fireKey = (event: KeyboardEvent) => {
        if (!active || flash || done || c.over || event.repeat || event.metaKey || event.ctrlKey || event.altKey) return;
        if (sortie && event.code === "KeyF") sortie.toggle();
        else if (aguijon && event.code === "KeyX") aguijon.pulse();
        else if (comet && event.code === "KeyX") comet.pulse();
        else if (iron && event.code === "KeyX") iron.swap();
        else if (raptor && event.code === "KeyX") raptor.jump();
        else if (iron && event.code === "KeyZ") iron.startCharge();
        else if (brimstone && ["Digit1", "Digit2", "Digit3"].includes(event.code))
          brimstone.select(Number(event.code.at(-1)) - 1);
        else return;
        event.preventDefault();
      };
      const releaseCharge = (event: KeyboardEvent) => {
        if (active && iron && !flash && !done && !c.over && event.code === "KeyZ") iron.up();
        if (active && abyss && event.key === "ArrowDown") abyss.chargeUp();
      };
      if ((sortie || aguijon || brimstone || comet || iron || raptor) && typeof window !== "undefined") window.addEventListener("keydown", fireKey);
      if ((iron || abyss) && typeof window !== "undefined") window.addEventListener("keyup", releaseCharge);
      scene.destroy = () => {
        if ((sortie || aguijon || brimstone || comet || iron || raptor) && typeof window !== "undefined") window.removeEventListener("keydown", fireKey);
        if ((iron || abyss) && typeof window !== "undefined") window.removeEventListener("keyup", releaseCharge);
        dispose();
        disposeComet?.();
        queenInputs?.dispose();
        stopOwl?.();
        stopAbyss?.();
        stopGarden?.();
        stopJoust?.();
        stopBear?.();
        if (foam && typeof window !== "undefined") window.removeEventListener("pointercancel", foam.cancel, true);
        stopFoam?.();
        if (rencor && typeof window !== "undefined") window.removeEventListener("pointercancel", rencor.cancel, true);
        stopRencor?.();
        if (idol && typeof window !== "undefined") window.removeEventListener("pointercancel", idol.cancel, true);
        stopIdol?.();
        if (forge && typeof window !== "undefined") window.removeEventListener("pointercancel", forge.cancel, true);
        stopForge?.();
        stopCensor?.();
        stopChameleon?.();
        stopWatchmaker?.();
        stopDespair?.();
        stopAccuser?.();
        stopSembrador?.();
        stopMecha?.();
        stopDeluge?.();
        stopWarden?.();
        stopGlutton?.();
        stopMole?.();
        destroy?.call(scene);
      };
    }
    scene.down = (p) => {
      if (!active) down?.call(scene, p);
      else if (snake) snake.down(p);
      else if (press) press.down(p);
      else if (jail) jail.down(p);
      else if (organ) { if (!flash && !done) organ.down(p); }
      else if (toad) { if (!flash && !done) toad.down(p); }
      else if (goat) { if (!flash && !done) goat.down(p); }
      else if (race) { if (!flash && !done) race.down(p); }
      else if (sling) { if (!flash && !done) sling.down(p); }
      else if (climb) { if (!flash && !done && (!platformButtons || p.y < 867)) climb.down(p); }
      else if (nightChase) { if (!flash && !done) nightChase.down(p); }
      else if (glide) { if (!flash && !done) glide.flap(); }
      else if (knot) { if (!flash && !done) knot.down(p); }
      else if (circuit) { if (!flash && !done) circuit.down(p); }
      else if (sortie) { if (!flash && !done) sortie.down(p); }
      else if (aguijon) { if (!flash && !done) aguijon.down(p); }
      else if (jaguar) { if (!flash && !done) jaguar.down(p); }
      else if (eye) { if (!flash && !done) eye.down(p); }
      else if (brimstone) { if (!flash && !done) brimstone.down(p); }
      else if (comet) { if (!flash && !done) comet.down(p); }
      else if (owl) { if (!flash && !done) owl.down(p); }
      else if (iron) { if (!flash && !done) iron.down(p); }
      else if (dragon) { if (!flash && !done) dragon.down(p); }
      else if (raptor) { if (!flash && !done) raptor.down(p); }
      else if (abyss) { if (!flash && !done) abyss.down(p); }
      else if (joust) { if (!flash && !done) joust.down(p); }
      else if (sphinx) { if (!flash && !done) sphinx.down(p); }
      else if (foam) { if (!flash && !done) foam.down(p); }
      else if (rencor) { if (!flash && !done) rencor.down(p); }
      else if (idol) { if (!flash && !done) idol.down(p); }
      else if (forge) { if (!flash && !done) forge.down(p); }
      else if (censor) { if (!flash && !done) censor.down(p); }
      else if (chameleon) { if (!flash && !done) chameleon.down(p); }
      else if (watchmaker) { if (!flash && !done) watchmaker.down(p); }
      else if (despair) { if (!flash && !done) despair.down(p); }
      else if (accuser) { if (!flash && !done) accuser.down(p); }
      else if (sembrador) { if (!flash && !done) sembrador.down(p); }
      else if (mecha) { if (!flash && !done) mecha.down(p); }
      else if (bear) { if (!flash && !done) bear.down(p); }
      else if (deluge) { if (!flash && !done) deluge.down(p); }
      else if (warden) { if (!flash && !done) warden.down(p); }
      else if (glutton) { if (!flash && !done) glutton.down(p); }
      else if (mole) { if (!flash && !done) mole.down(p); }
      else if (guilt) { if (!flash && !done) guilt.down(p); }
      else if (!queen) aim(p);
    };
    scene.move = (p) => {
      if (!active) move?.call(scene, p);
      else if (snake) {
        if (!flash && !done && c.ptr.down) snake.move(p);
      } else if (press) {
        if (!flash && !done && c.ptr.down) press.move(p);
      } else if (jail) {
        if (!flash && !done && c.ptr.down) jail.move(p);
      } else if (toad) {
        if (!flash && !done && c.ptr.down) toad.move(p);
      } else if (goat) {
        if (!flash && !done && c.ptr.down) goat.move(p);
      } else if (race) {
        if (!flash && !done && c.ptr.down) race.move(p);
      } else if (sling) {
        if (!flash && !done && c.ptr.down) sling.move(p);
      } else if (climb) {
        if (!flash && !done && c.ptr.down) climb.move(p);
      } else if (nightChase) {
        if (!flash && !done && c.ptr.down) nightChase.move(p);
      } else if (knot) {
        if (!flash && !done && c.ptr.down) knot.move(p);
      } else if (circuit) {
        if (!flash && !done && c.ptr.down) circuit.move(p);
      } else if (sortie) {
        if (!flash && !done && c.ptr.down) sortie.move(p);
      } else if (foam) {
        if (!flash && !done && c.ptr.down) foam.move(p);
      } else if (rencor) {
        if (!flash && !done && c.ptr.down) rencor.move(p);
      } else if (idol) {
        if (!flash && !done && c.ptr.down) idol.move(p);
      } else if (forge) {
        if (!flash && !done && c.ptr.down) forge.move(p);
      } else if (aguijon) {
        if (!flash && !done && c.ptr.down) aguijon.move(p);
      } else if (jaguar) {
        if (!flash && !done && c.ptr.down) jaguar.move(p);
      } else if (eye) {
        if (!flash && !done && c.ptr.down) eye.move(p);
      } else if (comet) {
        if (!flash && !done) comet.move(p);
      } else if (joust) {
        if (!flash && !done) joust.move(p);
      } else if (guilt) {
        if (!flash && !done) guilt.move(p);
      } else if (abyss) {
        if (!flash && !done) abyss.move(p);
      } else if (despair) {
        if (!flash && !done) despair.move(p);
      } else if (accuser) {
        if (!flash && !done) accuser.move(p);
      } else if (raptor) {
        if (!flash && !done) raptor.move(p);
      } else if (dragon) {
        if (!flash && !done) dragon.move(p);
      } else if (iron) {
        if (!flash && !done) iron.move(p);
      } else if (owl) {
        if (!flash && !done) owl.move(p);
      } else if (!organ && !glide && !brimstone && !queen) aim(p);
    };
    scene.up = (p) => {
      if (!active) up?.call(scene, p);
      else if (snake && !flash && !done) snake.up(p);
      else if (press && !flash && !done) press.up(p);
      else if (jail && !flash && !done) jail.up(p);
      else if (toad && !flash && !done) toad.up(p);
      else if (goat && !flash && !done) goat.up();
      else if (race && !flash && !done) race.up(p);
      else if (sling && !flash && !done) sling.up(p);
      else if (climb && !flash && !done) climb.up(p);
      else if (nightChase && !flash && !done) nightChase.up(p);
      else if (knot && !flash && !done) knot.up(p);
      else if (sortie && !flash && !done) sortie.up(p);
      else if (aguijon && !flash && !done) aguijon.up(p);
      else if (jaguar && !flash && !done) jaguar.up(p);
      else if (eye && !flash && !done) eye.up(p);
      else if (comet) comet.up();
      else if (iron && !flash && !done) iron.up(p);
      else if (dragon && !flash && !done) dragon.up();
      else if (raptor && !flash && !done) raptor.up();
      else if (abyss && !flash && !done) abyss.up();
      else if (guilt && !flash && !done) guilt.up();
      else if (joust && !flash && !done) joust.up();
      else if (foam && !flash && !done) foam.up(p);
      else if (rencor && !flash && !done) rencor.up(p);
      else if (idol && !flash && !done) idol.up(p);
      else if (forge && !flash && !done) forge.up(p);
      else if (watchmaker && !flash && !done) watchmaker.up();
      else if (despair && !flash && !done) despair.up();
      else if (accuser && !flash && !done) accuser.up();
      else if (sembrador && !flash && !done) sembrador.up();
      else if (mecha && !flash && !done) mecha.up();
      else if (bear && !flash && !done) bear.up();
      else if (deluge && !flash && !done) deluge.up();
      else if (warden && !flash && !done) warden.up();
      else if (glutton && !flash && !done) glutton.up();
      else if (mole && !flash && !done) mole.up();
    };
    scene.dir = (d) => {
      if (!active) dir?.call(scene, d);
      else if (swamp && !flash && !done) swamp.arrow(d);
      else if (snake && !flash && !done) snake.arrow(d);
      else if (press && !flash && !done) press.arrow(d);
      else if (jail && !flash && !done) jail.arrow(d);
      else if (organ && !flash && !done) organ.arrow(d);
      else if (toad && !flash && !done) toad.arrow(d);
      else if (goat && !flash && !done) goat.arrow(d);
      else if (race && !flash && !done) race.arrow(d);
      else if (sling && !flash && !done) sling.arrow(d);
      else if (climb && !flash && !done) climb.arrow(d);
      else if (nightChase && !flash && !done) nightChase.steer(d);
      else if (glide && !flash && !done && d === "up") glide.flap();
      else if (knot && !flash && !done) knot.arrow(d);
      else if (circuit && !flash && !done) circuit.arrow(d);
      else if (sortie && !flash && !done) sortie.arrow(d);
      else if (aguijon && !flash && !done) aguijon.arrow(d);
      else if (jaguar && !flash && !done) jaguar.arrow(d);
      else if (eye && !flash && !done) eye.arrow(d);
      else if (brimstone && !flash && !done) brimstone.arrow(d);
      else if (comet && !flash && !done) comet.dir(d);
      else if (owl && !flash && !done) owl.dir(d);
      else if (iron && !flash && !done) iron.dir(d);
      else if (abyss && !flash && !done) abyss.dir(d);
      else if (joust && !flash && !done) joust.dir(d);
      else if (sphinx && !flash && !done) sphinx.dir(d);
      else if (foam && !flash && !done) foam.dir(d);
      else if (rencor && !flash && !done) rencor.dir(d);
      else if (idol && !flash && !done) idol.dir(d);
      else if (forge && !flash && !done) forge.dir(d);
      else if (censor && !flash && !done) censor.dir(d);
      else if (chameleon && !flash && !done) chameleon.dir(d);
      else if (watchmaker && !flash && !done) watchmaker.dir(d);
      else if (despair && !flash && !done) despair.dir(d);
      else if (sembrador && !flash && !done) sembrador.dir(d);
      else if (mecha && !flash && !done) mecha.dir(d);
      else if (bear && !flash && !done) bear.dir(d);
      else if (deluge && !flash && !done) deluge.dir(d);
      else if (warden && !flash && !done) warden.dir(d);
      else if (glutton && !flash && !done) glutton.dir(d);
      else if (mole && !flash && !done) mole.dir(d);
    };
    scene.act = () => {
      if (active && twins) {
        twins.arm(clock);
        tx = x;
        ty = y;
      } else if (active && raid) raid.charge();
      else if (active && press && !flash && !done) press.undo();
      else if (active && toad && !flash && !done) toad.launch();
      else if (active && sling && !flash && !done) sling.launch();
      else if (active && climb && !flash && !done) climb.jump();
      else if (active && glide && !flash && !done) glide.flap();
      else if (active && knot && !flash && !done) knot.start();
      else if (active && circuit && !flash && !done) circuit.charge();
      else if (active && sortie && !flash && !done) sortie.loop();
      else if (active && aguijon && !flash && !done) aguijon.toggle();
      else if (active && jaguar && !flash && !done) jaguar.toggleAim();
      else if (active && eye && !flash && !done) eye.drop();
      else if (active && brimstone && !flash && !done) brimstone.launch();
      else if (active && comet && !flash && !done) comet.toggle();
      else if (active && queen && !flash && !done) queen.pulse();
      else if (active && owl && !flash && !done) owl.flip(0, true);
      else if (active && iron && !flash && !done) iron.launch();
      else if (active && dragon && !flash && !done) dragon.equip();
      else if (active && raptor && !flash && !done) raptor.pulseNow();
      else if (active && abyss && !flash && !done) abyss.act();
      else if (active && guilt && !flash && !done) guilt.act();
      else if (active && joust && !flash && !done) joust.act();
      else if (active && sphinx && !flash && !done) sphinx.act();
      else if (active && foam && !flash && !done) foam.act();
      else if (active && rencor && !flash && !done) rencor.act();
      else if (active && idol && !flash && !done) idol.act();
      else if (active && forge && !flash && !done) forge.act();
      else if (active && censor && !flash && !done) censor.act();
      else if (active && chameleon && !flash && !done) chameleon.act();
      else if (active && watchmaker && !flash && !done) watchmaker.act();
      else if (active && despair && !flash && !done) despair.act();
      else if (active && accuser && !flash && !done) accuser.act();
      else if (active && sembrador && !flash && !done) sembrador.act();
      else if (active && mecha && !flash && !done) mecha.act();
      else if (active && bear && !flash && !done) bear.act();
      else if (active && deluge && !flash && !done) deluge.act();
      else if (active && warden && !flash && !done) warden.act();
      else if (active && glutton && !flash && !done) glutton.act();
      else if (active && mole && !flash && !done) mole.act();
      else if (!active) act?.call(scene);
    };
    scene.hint = () => {
      if (active && twins) twins.hint(clock);
      else if (active && trade) aim(trade.next(clock));
      else if (active && raid) aim(raid.next(clock, x));
      else if (active && court) aim(court.next(x, earned));
      else if (active && organ) organ.hint();
      else if (active && toad) toad.hint();
      else if (active && goat) goat.hint();
      else if (active && race) race.hint();
      else if (active && sling && !flash && !done) sling.hint();
      else if (active && climb && !flash && !done) climb.hint();
      else if (active && nightChase && !flash && !done) nightChase.hint();
      else if (active && glide && !flash && !done) glide.hint();
      else if (active && knot && !flash && !done) knot.hint();
      else if (active && circuit && !flash && !done) circuit.hint();
      else if (active && sortie && !flash && !done) sortie.hint();
      else if (active && aguijon && !flash && !done) aguijon.hint();
      else if (active && jaguar && !flash && !done) jaguar.hint();
      else if (active && eye && !flash && !done) eye.hint();
      else if (active && brimstone && !flash && !done) brimstone.hint();
      else if (active && comet && !flash && !done) comet.hint();
      else if (active && queen && !flash && !done) queen.hint();
      else if (active && owl && !flash && !done) owl.hint();
      else if (active && iron && !flash && !done) iron.hint();
      else if (active && dragon && !flash && !done) dragon.hint();
      else if (active && raptor && !flash && !done) raptor.hint();
      else if (active && abyss && !flash && !done) abyss.hint();
      else if (active && guilt && !flash && !done) guilt.hint();
      else if (active && joust && !flash && !done) joust.hint();
      else if (active && sphinx && !flash && !done) sphinx.hint();
      else if (active && foam && !flash && !done) foam.hint();
      else if (active && rencor && !flash && !done) rencor.hint();
      else if (active && idol && !flash && !done) idol.hint();
      else if (active && forge && !flash && !done) forge.hint();
      else if (active && censor && !flash && !done) censor.hint();
      else if (active && chameleon && !flash && !done) chameleon.hint();
      else if (active && watchmaker && !flash && !done) watchmaker.hint();
      else if (active && despair && !flash && !done) despair.hint();
      else if (active && accuser && !flash && !done) accuser.hint();
      else if (active && sembrador && !flash && !done) sembrador.hint();
      else if (active && mecha && !flash && !done) mecha.hint();
      else if (active && bear && !flash && !done) bear.hint();
      else if (active && deluge && !flash && !done) deluge.hint();
      else if (active && warden && !flash && !done) warden.hint();
      else if (active && glutton && !flash && !done) glutton.hint();
      else if (active && mole && !flash && !done) mole.hint();
      else if (active && jail && !flash && !done) {
        const turn = jail.next();
        if (turn) {
          jail.down(turn);
          jail.up(turn);
        }
      }
      else if (active && press && !flash && !done) {
        const turn = press.next(earned);
        if (turn) {
          press.down(turn);
          press.up(turn);
        }
      }
      else if (active && snake && !flash && !done) {
        const turn = snake.next();
        if (turn) {
          snake.down(turn);
          snake.up(turn);
        }
      }
      else if (active && swamp) {
        const stop = swamp.next();
        if (stop) aim(stop);
      }
      else if (active) {
        target.x = needsLatch() ? latchX() : u;
        target.y = needsLatch() ? latchY() : v;
        if (id === "burbujas" && "shelter" in attack && typeof attack.shelter === "function" && !retreat)
          attack.shelter(x, y, target);
        aim(target);
      }
      else hint?.call(scene);
    };
    scene.solve = () => {
      if (!active) return solve?.call(scene);
      if (twins) return twins.next();
      if (trade) return trade.next(clock);
      if (court) return court.next(x, earned);
      if (swamp) return swamp.next();
      if (snake && !flash && !done) return snake.next();
      if (press) return !flash && !done ? press.next(earned) : undefined;
      if (jail) return !flash && !done ? jail.next() : undefined;
      if (organ) return !flash && !done ? organ.next() : undefined;
      if (toad) { if (!flash && !done) toad.next(); return; }
      if (goat) return !flash && !done ? goat.next() : undefined;
      if (race) { if (!flash && !done) race.guide(); return; }
      if (climb) { if (!flash && !done) climb.guide(); return; }
      if (nightChase) { if (!flash && !done) nightChase.guide(); return; }
      if (glide) { if (!flash && !done) glide.guide(); return; }
      if (knot) { if (!flash && !done) knot.guide(); return; }
      if (circuit) { if (!flash && !done) circuit.guide(); return; }
      if (sortie) { if (!flash && !done) sortie.guide(); return; }
      if (aguijon) { if (!flash && !done) aguijon.guide(); return; }
      if (jaguar) { if (!flash && !done) jaguar.guide(); return; }
      if (eye) { if (!flash && !done) eye.guide(); return; }
      if (brimstone) { if (!flash && !done) brimstone.guide(); return; }
      if (comet) { if (!flash && !done) comet.guide(); return; }
      if (queen) { if (!flash && !done) queen.guide(); return; }
      if (owl) { if (!flash && !done) owl.guide(); return; }
      if (iron) { if (!flash && !done) iron.guide(); return; }
      if (dragon) { if (!flash && !done) dragon.guide(); return; }
      if (raptor) { if (!flash && !done) raptor.guide(); return; }
      if (abyss) { if (!flash && !done) abyss.guide(); return; }
      if (guilt) { if (!flash && !done) guilt.guide(); return; }
      if (joust) { if (!flash && !done) joust.guide(); return; }
      if (sphinx) { if (!flash && !done) sphinx.guide(); return; }
      if (foam) { if (!flash && !done) foam.guide(); return; }
      if (rencor) { if (!flash && !done) rencor.guide(); return; }
      if (idol) { if (!flash && !done) idol.guide(); return; }
      if (forge) { if (!flash && !done) forge.guide(); return; }
      if (censor) { if (!flash && !done) censor.guide(); return; }
      if (chameleon) { if (!flash && !done) chameleon.guide(); return; }
      if (watchmaker) { if (!flash && !done) watchmaker.guide(); return; }
      if (despair) { if (!flash && !done) despair.guide(); return; }
      if (accuser) { if (!flash && !done) accuser.guide(); return; }
      if (sembrador) { if (!flash && !done) sembrador.guide(); return; }
      if (mecha) { if (!flash && !done) mecha.guide(); return; }
      if (bear) { if (!flash && !done) bear.guide(); return; }
      if (deluge) { if (!flash && !done) deluge.guide(); return; }
      if (warden) { if (!flash && !done) warden.guide(); return; }
      if (glutton) { if (!flash && !done) glutton.guide(); return; }
      if (mole) { if (!flash && !done) mole.guide(); return; }
      if (sling) {
        if (flash || done) return;
        const at = sling.position().x;
        if ("guideRail" in attack && typeof attack.guideRail === "function") {
          const safe = attack.guideRail(at, slingY, phase);
          if (safe !== at && !sling.aimed()) return sling.evade(safe);
        }
        return sling.next();
      }
      if (raid) {
        const aim = raid.next(clock, x);
        target.x = "guideX" in attack && typeof attack.guideX === "function"
          ? attack.guideX(aim.x, x, y, phase)
          : aim.x;
        target.y = aim.y;
        return target;
      }
      target.x = needsLatch() ? latchX() : u;
      target.y = needsLatch() ? latchY() : v;
      if ("shelter" in attack && typeof attack.shelter === "function" && !retreat) attack.shelter(x, y, target);
      return target;
    };
    Object.assign(scene, {
      encounter: () => active && !flash,
      realm: () => ({
        biome,
        kind,
        gift,
        phase,
        active,
        level,
        life,
        earned,
        skill,
        criticalHits,
        slot: visit.slot,
        boss,
        place,
        power,
        bonus,
        action: instruction(),
        guide: relic.guide,
        moves,
        ...((sewer || fort || tower) ? { latch, carrying } : {}),
        ...(tower ? { ferryDelay } : {}),
        ...(web ? { wire: web.node(), cue: web.word(), gated: web.gated(clock) } : {}),
        ...(twins ? { reflections: twins.count(), observing: twins.closed(clock), mirrorTime: clock, decoy } : {}),
        ...(trade ? { marketTime: clock, cargo: trade.cargo(), packed: trade.packed(),
          scanning: trade.scanned(), gated: trade.gate(clock), listening: trade.listening(clock) } : {}),
        ...(brimstone && active ? { brimstone: brimstone.debug() } : {}),
        ...(comet && active ? { comet: comet.debug() } : {}),
        ...(queen && active ? { queen: queen.debug() } : {}),
        ...(owl && active ? { bellOwl: owl.debug() } : {}),
        ...(iron && active ? { iron: iron.debug() } : {}),
        ...(dragon && active ? { dragon: dragon.debug() } : {}),
        ...(raptor && active ? { raptor: raptor.debug() } : {}),
        ...(abyss && active ? { abyss: abyss.debug() } : {}),
        ...(guilt && active ? { garden: guilt.debug() } : {}),
        ...(joust && active ? { joust: joust.debug() } : {}),
        ...(sphinx && active ? { sphinx: sphinx.debug() } : {}),
        ...(foam && active ? { foam: foam.debug() } : {}),
        ...(rencor && active ? { rencor: rencor.debug() } : {}),
        ...(idol && active ? { idol: idol.debug() } : {}),
        ...(forge && active ? { forge: forge.debug() } : {}),
        ...(censor && active ? { censor: censor.debug() } : {}),
        ...(chameleon && active ? { chameleon: chameleon.debug() } : {}),
        ...(watchmaker && active ? { watchmaker: watchmaker.debug() } : {}),
        ...(despair && active ? { despair: despair.debug() } : {}),
        ...(accuser && active ? { accuser: accuser.debug() } : {}),
        ...(sembrador && active ? { sembrador: sembrador.debug() } : {}),
        ...(mecha && active ? { mecha: mecha.debug() } : {}),
        ...(bear && active ? { bear: bear.debug() } : {}),
        ...(deluge && active ? { deluge: deluge.debug() } : {}),
        ...(warden && active ? { warden: warden.debug() } : {}),
        ...(glutton && active ? { glutton: glutton.debug() } : {}),
        ...(mole && active ? { mole: mole.debug() } : {}),
        ...(eye && active ? { observatory: eye.debug() } : {}),
        ...(jaguar && active ? { jaguar: jaguar.debug() } : {}),
        ...(aguijon && active ? { aguijon: aguijon.debug() } : {}),
        ...(sortie && active ? { albatrosTime: sortie.time(), albatrosX: sortie.position().x, albatrosY: sortie.position().y,
          albatrosFiring: sortie.firing(), albatrosSupply: sortie.supply(), albatrosRescued: sortie.rescued(),
          albatrosApproach: sortie.approach(), albatrosDelivered: sortie.delivered(), albatrosAlign: sortie.align(), albatrosLinedUp: sortie.linedUp(),
          albatrosDock: sortie.dockX(), albatrosDeck: sortie.deckY(), albatrosWrong: sortie.wrongY(),
          albatrosHulls: sortie.armed(), albatrosHP: sortie.hp(), albatrosLeft: sortie.firstHP(), albatrosRight: sortie.secondHP(),
          albatrosLoops: sortie.loops(), albatrosLoopsTaken: sortie.loopsTaken(), albatrosRoll: sortie.roll(),
          albatrosVolleys: sortie.volleys(), albatrosBlocks: sortie.blocks(), albatrosFault: sortie.fault(),
          albatrosNamed: sortie.named(), albatrosParcelX: sortie.parcelX(sortie.named()), albatrosParcelY: sortie.parcelY(),
          albatrosOtherX: sortie.parcelX(1 - sortie.named()), albatrosWord: sortie.word() } : {}),
        ...(circuit && active ? { aurigaTime: circuit.t(), aurigaZ: circuit.z(), aurigaX: circuit.x(),
          aurigaSpeed: circuit.speed(), aurigaRival: circuit.driver().z, aurigaRivalLane: circuit.driver().lane,
          aurigaFinish: circuit.driver().cross, aurigaFuel: circuit.fueled(), aurigaCharge: circuit.ready(),
          aurigaBoost: circuit.boost(), aurigaBrake: circuit.brake(), aurigaAir: circuit.air(), aurigaLanded: circuit.landed(),
          aurigaSaved: circuit.saves(), aurigaIndex: circuit.index(), aurigaBoosts: circuit.boosts(), aurigaDrafts: circuit.drafts(),
          aurigaWet: circuit.wet(), aurigaFailure: circuit.failure(), aurigaNamed: circuit.chosen(), aurigaWord: circuit.word() } : {}),
        ...(knot && active ? { knotTime: knot.time(), knotIndex: knot.index(), knotLetters: knot.progress(),
          knotCount: knot.count(), knotInAir: knot.airborne(), knotWind: knot.wind(), knotAim: knot.aim(),
          knotX: knot.position().x, knotY: knot.position().y, knotLocks: knot.locks(), knotLandings: knot.landings(),
          knotWord: knot.word(), knotRight: knot.correctRight(), knotMissing: knot.missing(), knotCorrection: knot.correction(),
          knotLeftX: knot.leftX(), knotRightX: knot.rightX(), knotDuration: knot.duration(), knotOpen: knot.open() } : {}),
        ...(glide && active ? { glideTime: glide.time(), glideY: glide.position().y, glideVY: glide.vy(),
          glideDistance: glide.distance(), glideIndex: glide.index(), glideFeather: glide.feather(), glideShield: glide.shield(),
          glideWind: glide.wind(), glideEye: glide.eye(), glideCrossing: glide.sampledY(), glideFlaps: glide.flaps(),
          glideSeals: glide.seals(), glideRings: glide.rings(), glideNamed: glide.named(), glideWord: glide.word() } : {}),
        ...(nightChase && active ? { nightCell: nightChase.at(), nightWard: nightChase.power(),
          nightDots: nightChase.dots(), nightPasses: nightChase.passes(), nightLanterns: nightChase.lanterns(),
          nightCaptures: nightChase.captures(), nightTime: nightChase.time(), nightOpen: nightChase.open(),
          nightHeading: nightChase.heading(), nightX: nightChase.position().x, nightY: nightChase.position().y, nightGhost: nightChase.hunter(0), nightNamed: nightChase.named(),
          nightWord: nightChase.word() } : {}),
        ...(climb && active ? { apolionTime: climb.time(), apolionX: climb.position().x, apolionY: climb.position().y,
          apolionVY: climb.vy(), apolionWard: climb.charged(), apolionLatches: climb.latches(), apolionOpen: climb.open(),
          apolionShelf: climb.shelf(), apolionDoubles: climb.doubles(), apolionNamed: climb.named(),
          apolionWord: climb.word() } : {}),
        ...(sling && active ? { slingTime: sling.time(), slingX: sling.position().x, slingBall: sling.flying(),
          slingBallX: sling.orb().x, slingBallY: sling.orb().y, slingShots: sling.shots(), slingStock: sling.stock(),
          slingLoaded: sling.loaded(), slingBank: sling.bank(), slingGate: sling.gate(), slingWord: sling.word(),
          slingNamed: sling.named(), slingClasps: sling.clasps() } : {}),
        ...(race && active ? { raceDistance: race.z(), raceLane: race.lane(), raceFork: race.gate(),
          raceKind: race.kind(), raceJump: race.jump(), raceSlide: race.slide(), raceWord: race.word(),
          raceRequested: race.requested() } : {}),
        ...(goat && active ? { goatRow: goat.row(), goatTime: goat.time(), goatAnchor: goat.anchor(), goatPad: goat.requested(),
          goatWord: goat.word(), goatSpeed: goat.speed(), goatAltitude: goat.altitude(), goatSpring: goat.springs(),
          goatX: goat.position().x, goatRunning: goat.running() } : {}),
        ...(toad && active ? { toadRow: toad.row(), toadTime: toad.time(), toadAnchor: toad.checkpoint(),
          toadWord: toad.word(), toadPad: toad.requested(), toadPower: toad.charge(), toadAim: toad.aiming(),
          toadFlight: toad.motion(), toadWind: toad.wind(), toadCharge: toad.charging(),
          toadX: toad.position().x, toadY: toad.position().y } : {}),
        ...(organ && active ? { organState: organ.state(), organPhrase: Array.from(organ.phrase()),
          organSample: organ.sample(), organBeat: organ.answered(), organChord: organ.chord(), organWords: organ.words() } : {}),
        ...(jail && active ? { jailCell: jail.cell(), jailTime: jail.time(), jailWord: jail.word(),
          jailKeys: jail.keys(), jailLever: jail.lit(), jailPrisoner: jail.prisoner(), jailChest: jail.requested(),
          jailExit: jail.exit(), jailCage: jail.cage(), jailLeverCell: jail.lever(), jailWarning: jail.warning() } : {}),
        ...(press && active ? { depotCell: press.feet(), depotCrates: press.cargo(), depotOrder: press.wanted(),
          depotWord: press.word(), depotTime: press.time(), depotGate: press.gate(), depotPushes: press.count(),
          depotPiston: press.piston(), depotMoved: press.moved(), depotSlide: press.slide() } : {}),
        ...(snake && active ? { snakeCell: snake.head(), snakeLength: snake.length(), snakeBeat: snake.beat(),
          antidote: snake.word(), fruitCell: snake.fruit(), charged: snake.charged(), bound: snake.bound(),
          plates: snake.plates(), sigils: snake.sigils(), crown: snake.crown() } : {}),
        ...(swamp && active ? { swampX: swamp.position().x, swampY: swamp.position().y, swampRow: swamp.row(),
          swampTime: swamp.time(), dockWord: swamp.word(), dockX: swamp.landingX(), jumping: swamp.jumping(),
          prow: swamp.boat(), capstan: swamp.crank(), aboard: swamp.ridden(), raft: swamp.support() } : {}),
        ...(court && active ? { courtX: x, ballX: court.x(), ballY: court.y(), ballVX: court.vx(), ballVY: court.vy(),
          charged: court.charged(), banked: court.banked(), courtTime: court.time(), brickLane: court.lane(),
          brickWord: court.word() } : {}),
        ...(raid && active ? { siegeTime: clock, orderWord: raid.word(), shells: raid.ammo(), targetPart: raid.stage(),
          firing: raid.shot(), shutter: raid.shutter(clock) } : {}),
      }),
    });
  }
  return {
    begin,
    bind,
    tick,
    paint,
    gain,
    remember: twins?.remember ?? trade?.remember ?? raid?.remember ?? court?.remember ?? swamp?.remember ?? snake?.remember ?? press?.remember ?? jail?.remember ?? organ?.remember ?? toad?.remember ?? goat?.remember ?? race?.remember ?? sling?.remember ?? climb?.remember ?? nightChase?.remember ?? glide?.remember ?? knot?.remember ?? circuit?.remember ?? sortie?.remember ?? aguijon?.remember ?? jaguar?.remember ?? eye?.remember ?? brimstone?.remember ?? comet?.remember ?? queen?.remember ?? owl?.remember ?? iron?.remember ?? dragon?.remember ?? raptor?.remember ?? abyss?.remember ?? guilt?.remember ?? joust?.remember ?? sphinx?.remember ?? mole?.remember ?? glutton?.remember ?? warden?.remember ?? deluge?.remember ?? bear?.remember ?? forge?.remember ?? censor?.remember ?? chameleon?.remember ?? watchmaker?.remember ?? despair?.remember ?? accuser?.remember ?? sembrador?.remember ?? mecha?.remember,
    reset,
    active: () => active,
    fraction:()=>!active?0:(phase+1-life/Math.max(1,max))/(final?3:1),
    gap: () => active ? foam ? foam.gap() : rencor ? rencor.gap() : idol ? idol.gap() : forge ? forge.gap() : censor ? censor.gap() : chameleon ? chameleon.gap() : watchmaker ? watchmaker.gap() : despair ? despair.gap() : accuser ? accuser.gap() : sembrador ? sembrador.gap() : mecha ? mecha.gap() : bear ? bear.gap() : deluge ? deluge.gap() : warden ? warden.gap() : glutton ? glutton.gap() : mole ? mole.gap() : sphinx ? sphinx.gap() : boss + " · " + life + " HP" + (final ? " · " + (phase + 1) + "/3" : "") : "",
    rate: () => (drift > 0 ? 0.72 : 1),
  };
}
