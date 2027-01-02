// A bookmark for this one preview, separate from rewards and the live map.
// Save word IDs, not definitions, URLs, audio buffers, input or render objects.
import {sceneLevel} from "./chapters"
import {Frontier} from "./front"
import {City} from "./city"
import {saveTrip,type Trip} from "../immersive"
import { restoreRequests } from "./errands";
import { BY_ID } from "../words";
import { clash } from "../clash";
import { kid, key } from "../players";
import { boxZ, type Game } from "./game";
import { wall, steppingWord } from "./canyon";
import {windHint} from "./hill";
import {beam,obstructions} from "./pass";
import { clockCalls,lines } from "./directions";
import {River} from "./river";
import {Dream} from "./dream";
import {FieldRoute} from "./field";
import {Castle} from "./castle";
import {Ravine} from "./ravine";
import {Trial} from "./trial";
import {Fair,shops,total,moveHint} from "./fair";
import { Hollow } from "./hollow";
import { Harbor, itinerary, valleyRoutes } from "./port";
import { galleryPictures, locks, withBlank, type Lesson } from "./lesson";
import { chapterVerse, scrolls } from "./scripture";
import { journalKey, recordJourney, starCount, validWords } from "./journey";
import { Vault } from "./vault";

const player = [
  "phase",
  "age",
  "time",
  "text",
  "x",
  "z",
  "angle",
  "side",
  "round",
  "foundScroll",
  "reviewed",
  "visited",
  "cleared",
  "scrollX",
  "scrollZ",
  "hp",
  "bonus",
  "blocks",
  "dragon",
  "bx",
  "bz",
  "aimX",
  "aimZ",
  "attack",
  "beat",
  "duration",
  "warn",
  "cycle",
  "earnedOpening",
  "counter",
  "tries",
  "unlocked",
  "picked",
  "miss",
  "wrong",
  "delay",
  "lock",
  "listening",
] as const;
const hall = [
  "level",
  "flip",
  "want",
  "x",
  "z",
  "yaw",
  "count",
  "carrying",
  "delivered",
  "earned",
  "life",
  "max",
  "enemyTime",
  "hit",
  "clock",
  "asleep",
  "exitTime",
  "cooldown",
  "victory",
] as const;
function fields<T, K extends keyof T>(src: T, keys: readonly K[]) {
  const out = {} as Pick<T, K>;
  for (const k of keys) out[k] = src[k];
  return out;
}
const encode = (b: Lesson["rounds"][number]) => [b.word.id, ...b.choices.map((w) => w.id)];
function snapshot(g: Game) {
  const v = g.vault,
    p = g.pack;
  return {
    river:g.river?.memory(),final:g.level===12?g.finalState():undefined,
    veil:g.level===11?{n:g.veils,mirrors:g.mirrors}:undefined,dream:g.dream?.memory(),route:v?.route?.save(),castle:g.castle?.memory(),ravine:g.ravine?.snapshot(),wounds:g.wounds,promise:g.promise,pendant:g.pendant,blessing:g.blessing,feathers:g.feathers,
    risingAir:g.trip&&g.risingAir,
    speaker: g.speaker,
    chimes: g.chimes,
    chapter: g.level,
    port: g.harbor && {
      fair:g.fair&&{trial:g.fair.trial?.snapshot(),jobs:g.fair.doneJobs,active:g.fair.active,pin:g.fair.pin,assisted:g.fair.assisted,miss:g.fair.miss,
        purse:g.fair.purse,deposit:g.fair.deposit,rush:g.fair.rush,wind:g.fair.wind,rails:g.fair.rails},
      hollow:g.hollow&&{lights:g.hollow.lights,companion:g.hollow.companion,pin:g.hollow.pin,guided:g.hollow.guided,wrong:g.hollow.wrongNote},
      extra:g.harbor.extra,mask:g.harbor.mask,
      targetHour:g.harbor.targetHour,tour:g.harbor.tour,hour:g.harbor.hour, quarter:g.harbor.quarter,
      stone: g.harbor.stone,
      device: g.harbor.device,
      pieces: g.harbor.pieces,
      hinted: g.harbor.hinted,
      notes: g.harbor.notes,
      sequence: g.harbor.sequence,
    },
    requests:g.errands.deck.map(encode), errands:g.errands.save(),
    company:g.company.save(),
    stars:g.stars,spentLight:g.spentLight,review:g.reviewWords,
    state: fields(g, player),
    gems: [...g.gems],
    pattern: g.pattern,
    order: g.order,
    rounds: p.rounds.map(encode),
    tasks: p.tasks.map(encode),
    question: encode({ word: p.solution, choices: p.pictures }),
    challenge: p.challenge && encode(p.challenge),
    room: v && {
      data: fields(v, hall),
      done: v.marks.map((m) => m.done),
      found: [...v.found],
      visited: [...v.visited],
      foe: v.foe && v.marks.indexOf(v.foe),
      clash: v.foe && { x: v.foe.x, z: v.foe.z, blocked: v.blocked, riposte: v.riposte },
      pending: v.pending && v.marks.indexOf(v.pending),
      seal: v.seal?.state,
      sealHelp: v.seal?.hinted,
    },
  };
}
export function bookmark(g: Game) {
  if (g.tries < 0 || ["lost", "win", "portal", "pull"].includes(g.phase)) return null;
  return JSON.stringify(snapshot(g));
}
function decode(ids: string[], reserves: string[] = []) {
  const [word, ...choices] = ids.map((id) => BY_ID[id]);
  // A previously valid saved board may pair the two waving illustrations.
  // Keep the answer and slot order, changing only an ambiguous distractor.
  if(word && choices.some(w=>w?.es==="hola")){
    const wave=choices.findIndex(w=>w && ["adiós","hasta luego","hasta mañana","saludo","saludar"].includes(w.es));
    if(wave>=0){
      const i=choices[wave]===word ? choices.findIndex(w=>w?.es==="hola") : wave;
      const candidate=reserves.map(id=>BY_ID[id]).find(c=>c?.emoji&&choices.every((w,j)=>i===j||(w&&!clash(c,w))));
      if(candidate)choices[i]=candidate;
    }
  }
  if (
    ids.length !== 4 ||
    !word?.emoji ||
    !choices.includes(word) ||
    choices.some((w, i) => !w?.emoji || choices.slice(0, i).some((other) => other === w || clash(other, w)))
  )
    throw Error("picture");
  return { word, choices };
}
const stages =
  "hunt trail vault seal device fetch riddle cache scroll arrive fight wake stagger challenge question retry finish flee gate door opening".split(
    " ",
  );
export function reopen(raw: string | null, chapter = 1,trip?:Trip) {
  if (!raw || raw.length > (trip?40000:chapter>=9?32000:16000)) return;
  try {
    const b: ReturnType<typeof snapshot> = JSON.parse(raw),
      s = b.state,
      r = b.room;
    if (
      (b.chapter ?? 1) !== chapter ||
      (chapter>=4&&(!Number.isInteger(b.chimes)||b.chimes<0||b.chimes>3)) ||
      (chapter >=9 && !!r!==!!b.ravine) || (chapter >= 2 && chapter<9 && !!r !== !!b.port) ||
      (s.phase === "device") !== !!b.port?.device ||
      !stages.includes(s.phase) ||
      !player.every((k) => Object.prototype.hasOwnProperty.call(s, k)) ||
      !Number.isInteger(s.round) ||
      s.round < 0 ||
      s.round >= boxZ.length ||
      s.tries < 0 ||
      b.rounds.length !== boxZ.length + locks[(trip?.chapter??chapter) - 1] ||
      b.tasks.length !== (chapter===12?14:chapter===11?13:chapter===10?12:chapter===9?11:chapter===8?10:chapter===7?9:chapter===6?8:chapter===5?7:6) ||
      !Array.isArray(b.gems) ||
      !Array.isArray(b.pattern) ||
      new Set(b.order).size !== b.order.length ||
      b.order.some((i) => !Number.isInteger(i) || i < 0 || i >= locks[(trip?.chapter??chapter) - 1]) ||
      (s.phase === "door" && !b.order.length) ||
      (s.phase === "challenge" && !b.challenge) ||
      !!r !== ["vault", "fetch", "riddle", "seal", "device"].includes(s.phase)
    )
      return;
    if(chapter>=6&&(!Number.isInteger(b.feathers)||b.feathers<0||b.feathers>3))return;
    const reserves=[...b.rounds,...b.tasks].flat();
    const restoreBoard=(ids:string[])=>decode(ids,reserves);
    const tasks = b.tasks.map(restoreBoard),
      q = restoreBoard(b.question);
    const reading = Object.values(scrolls).find((v) => v.blanks.includes(q.word.es));
    if (!reading) return;
    const lesson = {
      level: chapter,
      tasks,
      rounds: b.rounds.map(restoreBoard),
      requests: restoreRequests(b.requests),
      legacyRequests: b.requests===undefined,
      challenge: b.challenge ? restoreBoard(b.challenge) : undefined,
      scripture: withBlank(reading, q.word),
      solution: q.word,
      pictures: q.choices,
      glass: galleryPictures(tasks),
    };
    let vault: Vault | undefined;
    if (r) {
      const d = r.data;
      if (d.level !== s.round || !hall.every((k) => Object.prototype.hasOwnProperty.call(d, k))) return;
      const v = trip&&!trip.flags.inner?(trip.chapter===1?new City(trip):new Frontier(trip)):chapter===12?new River(d.flip,lesson):chapter===11?new Dream(d.flip,lesson):chapter===10?new Castle(d.flip,lesson,b.castle?.layout===undefined || b.castle.layout===1):chapter===9?new Ravine(d.flip,lesson):chapter===8?new Fair(d.flip,lesson):chapter===7?new Hollow(d.flip):chapter >= 2 ? new Harbor(d.flip, chapter === 3, chapter===4,chapter>=5,chapter===6) : new Vault(d.level, d.want === "R", d.flip);
      Object.assign(v, fields(d, hall));
      if(v instanceof City)v.sync();
      if (v instanceof Harbor) {
        const a = b.port;
        if (
          !a ||
          !Number.isInteger(v.count) ||
          v.count < 0 ||
          v.count > v.need ||
          !Number.isInteger(a.notes) ||
          a.notes < 0 ||
          a.notes > 3 ||
          a.sequence.length !== 3 ||
          [0, 1, 2].some((i) => !a.sequence.includes(i)) ||
          a.pieces.length !== 9 ||
          !a.pieces.every((i) => [3, 5, 6, 9, 10, 12].includes(i)) ||
          (a.device === "bells" && (v.stage !== 5 || a.notes >= 3)) ||
          (a.device === "water" && v.stage !== 8) ||
          (chapter === 3 &&
            (!Number.isInteger(a.stone) || a.stone < 0 || a.stone > 24 || wall(a.stone, v.flip))) ||
          (a.device === "stone" && (v.stage !== 5 || a.stone === 12)) ||
          (a.device === "steps" && (v.stage !== 8 || a.notes >= 3)) ||
          (chapter===4 && (!Number.isInteger(a.hour)||a.hour<0||a.hour>11||!Number.isInteger(a.quarter)||a.quarter<0||a.quarter>3)) ||
          (a.device==="clock"&&(v.stage!==5||(a.hour===(a.targetHour??8)&&a.quarter===0))) ||
          (a.device==="lights"&&(v.stage!==8||a.notes>=3)) ||
          (chapter===6&&(!Number.isInteger(a.mask)||a.mask<0||a.mask>255||typeof a.extra!=="boolean"||
            (a.device==="wind"&&(v.stage!==5||windHint(a.mask)<0))||
            (a.device==="cloud"&&(v.stage!==8||a.notes>=3))||
            (a.device==="visit"&&v.marks[r.pending??-1]?.kind!=="Y")))||
          (chapter===5&&(!Number.isInteger(a.mask)||a.mask<0||a.mask>15||typeof a.extra!=="boolean"||
            !Number.isInteger(a.stone)||a.stone<0||a.stone>24||obstructions.includes(a.stone)||
            (a.device==="cargo"&&(v.stage!==5||a.stone===12))||(a.device==="ray"&&(v.stage!==8||beam(a.mask).solved))||
            (a.device==="visit"&&v.marks[r.pending??-1]?.kind!=="Y")))||
          (a.device && !(chapter===8?["trade"]:chapter===7?["echo","wheel","garden","coffer","visit"]:chapter===6?["wind","cloud","visit"]:chapter===5?["cargo","ray","visit"]:chapter===4?["clock","lights"]:chapter === 3 ? ["stone", "steps"] : ["bells", "water"]).includes(a.device))
        )
          return;
        if(chapter>=5){v.extra=a.extra;v.mask=a.mask;v.stone=a.stone;v.pending=v.marks[r.pending??-1];}
        if(chapter===4){
          v.targetHour=a.targetHour??8;
          if(!Number.isInteger(v.targetHour)||!clockCalls[v.targetHour])return;
          v.hour=a.hour;v.quarter=a.quarter;
        }
        if(chapter===5){
          if(![itinerary,...valleyRoutes].includes(a.tour??itinerary))return;
          v.tour=a.tour??itinerary;
        }
        if(v.carrying)v.carriedWord=v.cargo(lesson).word.es;
        v.device = a.device;
        v.notes = a.notes;
        v.sequence = a.sequence;
        v.pieces = a.pieces;
        if (chapter === 3) v.stone = a.stone;
        if(v instanceof Fair){
          const q=a.fair;
          const whole=(n:number,low:number,high:number)=>Number.isInteger(n)&&n>=low&&n<=high;
          if(!q||q.jobs.length!==4||q.jobs.some((n,i)=>!whole(n,0,total[i]))||
            q.jobs.reduce((x,y)=>x+y,0)!==v.count||!whole(q.pin,0,3)||!whole(q.active,-1,3)||
            (q.active>=0&&q.jobs[q.active]>=total[q.active])||!whole(q.purse,0,300)||!whole(q.deposit,-1,14)||
            !Number.isFinite(q.rush)||q.rush<0||q.rush>14||
            [q.wind,q.rails].some(a=>a.length!==3||a.some(i=>!whole(i,0,2)))||
            moveHint(q.wind,true)===-2||moveHint(q.rails,false)===-2||
            v.device&&(!v.pending||!shops.includes(v.pending.kind)))return;
          if(q.trial){
            if(s.phase!=="vault"||r.foe!==undefined||q.active!==-1||q.jobs[1]!==4||!b.pendant)return;
            v.trial=Trial.restore(q.trial);if(!v.trial)return;
          }
          v.doneJobs=q.jobs;v.active=q.active;v.pin=q.pin;v.assisted=q.assisted;v.miss=q.miss;
          v.purse=q.purse;v.deposit=q.deposit;v.rush=q.rush;v.wind=q.wind;v.rails=q.rails;
        }
        if(v instanceof Hollow){
          const h=a.hollow;
          if(!h||!Array.isArray(h.lights)||h.lights.length!==3||
            h.lights.some(n=>!Number.isInteger(n)||n<0||n>4)||
            h.lights.reduce((a,n)=>a+n,0)!==Math.min(v.count,12)||
            !["","e","f"].includes(h.companion)||!["","a","b","c"].includes(h.pin)||
            !Number.isInteger(a.mask)||a.mask<0||a.mask>31)return;
          v.lights=h.lights;v.companion=h.companion;v.pin=h.pin;v.guided=h.guided;v.wrongNote=h.wrong;
          if(v.device&&(!v.pending||"abcOY"[["echo","wheel","garden","coffer","visit"].indexOf(v.device)]!==v.pending.kind))return;
        }
        if (v.device) {
          const b = v.device === "steps" || v.device==="cloud" ? steppingWord(lesson, v.sequence[v.notes]) : undefined;
          if(v instanceof Hollow&&v.device!=="visit"&&!v.circuit&&!v.blossom&&!v.echo){
            const board=v.board(lesson);
            if(a.hinted===board.choices.indexOf(board.word))v.hinted=a.hinted;
          }else if (a.hinted === (b ? b.choices.indexOf(b.word) : v.advice)) v.hinted = a.hinted;
        }
      }
      // Only append new encounters. Old indices still refer to the same
      // open chests, current opponent, and pending delivery.
      if (v.marks.length !== r.done.length) {
        const expanded=v instanceof City && trip?.chapter===1 && v.extraSites>0
        const added=expanded?v.extraSites:v.addedPatrols;
        if(!added||r.done.length+added!==v.marks.length||(!expanded&&b.company))return;
        r.done.push(...Array(added).fill(false));
      }
      v.found = new Set(r.found);
      v.visited = new Set(r.visited);
      v.marks.forEach((m, i) => (m.done = r.done[i]));
      if(v instanceof Castle&&(!b.castle||!v.recall(b.castle)))return;
      if(v instanceof Ravine&&(!b.ravine||!v.restore(b.ravine)))return;
      if(v instanceof Fair&&(v.doneJobs.some((n,i)=>v.bought("abcd"[i])!==(n===total[i]))||
         v.bought("O")!==v.hasKey||v.pending?.done))return;
      if(chapter>=6 && v instanceof Harbor && b.feathers!==v.feathers)return;
      if(chapter>=4 && v instanceof Harbor && b.chimes!==v.chimes)return;
      // The player may have closed the app inside a channel they opened.
      if(v instanceof River&&(!b.route||!b.river||!v.recall(b.river)))return;
      if (!v.floor(d.x, d.z)) return;
      if (r.foe !== undefined) {
        v.foe = v.marks[r.foe];
        if (!v.foe || !"BGMFX".includes(v.foe.kind)) return;
        // Older bookmarks kept only the enemy index. The new fields are
        // optional so those runs still load at the original encounter.
        if (r.clash) {
          const { x, z, blocked, riposte } = r.clash;
          if (!v.floor(x, z) || !Number.isFinite(blocked) || typeof riposte !== "boolean") return;
          v.foe.x = x;
          v.foe.z = z;
          v.blocked = Math.min(2.14, Math.max(0, blocked));
          v.riposte = riposte;
        }
      }
      if (r.pending !== undefined) v.pending = v.marks[r.pending??-1];
      if ((s.phase === "device" || s.phase === "fetch" || s.phase === "riddle") && !v.pending) return;
      if (s.phase === "seal" && !v.seal) return;
      if (v.seal && r.seal !== undefined) {
        v.seal.from = v.seal.state = r.seal;
        if (v.seal.matches(r.seal)) v.seal.opening = 0.01;
        else if (r.sealHelp !== undefined && r.sealHelp >= 0 && r.sealHelp === v.seal.advice())
          v.seal.hinted = r.sealHelp;
      }
      if (v.foe && !v.hit) v.enemyTime = Math.min(v.enemyTime, 0.6);
      if(b.route){
        if(chapter===10)return;
        v.route=new FieldRoute(chapter,v);
        if(!v.route.restore(b.route))return;
      }
      if(v instanceof Dream&&(!b.route||!b.dream||!v.recall(b.dream)))return;
      vault = v;
    }
    return {
      lesson,
      state: s,
      resume(g: Game) {
        g.stars = starCount(b.stars);
        g.spentLight = g.stars === 3 && b.spentLight === true;
        g.reviewWords = validWords(b.review);
        g.wounds=chapter===9?b.wounds&7:0;g.promise=chapter===9&&b.promise===true;
        g.pendant=chapter===8&&b.pendant===true;
        g.feathers=chapter>=6?b.feathers:0;
        g.blessing=b.blessing===true;
        g.company.restore(g,b.company);
        g.errands.restore(b.errands);
        g.chimes = b.chimes??0;
        Object.assign(g, fields(s, player));
        g.risingAir=!!g.trip&&!!b.risingAir&&g.attack===g.weakness;
        if(chapter===12&&b.final)g.resumeFinal(b.final);
        if(chapter===11&&b.veil){
          const {n,mirrors}=b.veil;
          if([1,2].includes(n))g.veils=n;
          if(g.phase==="fight"&&g.veils&&Array.isArray(mirrors)&&mirrors.length===3&&mirrors.includes(g.sigil)
            &&mirrors.every(i=>[-1,0,1,2].includes(i)))g.mirrors=mirrors.slice();
        }
        g.vault = vault;
        if(g.trip && g.city){g.city.sync();g.text="";g.dx=g.dz=0;g.city.cooldown=.6}
        g.gems = new Set(b.gems);
        g.order.splice(0, g.order.length, ...b.order);
        g.pattern = b.pattern;
        if (g.phase === "fight" && g.beat < g.warn) g.beat = Math.min(g.beat, 0.1);
        if(g.harbor && g.phase==="vault"&&!g.harbor.foe)g.text=g.fair?.trial?.cue.line??g.harbor.request;
        if(g.field&&!vault?.foe)g.text=g.field.cue;
        if(g.level<10&&g.phase==="flee"&&g.text)g.text=lines.return;
        if(g.phase==="cache")g.text=lines.read;
        if(g.text === s.text && typeof b.speaker === "string")g.speaker = b.speaker;
        g.changed++;
        // Resolve a committed answer once, without calling record a second time.
        if (g.delay > 0 && g.wrong) g.audio.say(g.options[g.miss].es);
        else g.repeat();
      },
    };
  } catch {
    return;
  }
}
export const chapterOf = (params: URLSearchParams) =>
  params.get("level")==="12"?12:params.get("level")==="11"?11:params.get("level")==="10"?10:params.get("level")==="9"?9:params.get("level")==="8"?8:params.get("level")==="7"?7:params.get("level")==="6"?6:params.get("level")==="5"?5:params.get("level")==="4"?4:params.get("level") === "3" ? 3 : params.get("level") === "2" ? 2 : 1;
export function previewBookmark(params: URLSearchParams, hero: string) {
  const chapter = chapterOf(params);
  const prefix = key(["secret-v" + chapter, kid() ?? "", hero, params.get("gear"), ""].join(":"));
  const verse = chapterVerse(chapter, params.get("verse"));
  const id = prefix + (verse ?? "");
  // Before the chapter links were unified, XI advanced to XII with "salmo"
  // and links without a verse used a separate slot. Retire aliases only
  // after a successful write so a full store cannot destroy a bookmark.
  const aliases = ["", "salmo", "mateo", "efesios"]
    .filter(v => chapterVerse(chapter, v || null) === verse && prefix + v !== id)
    .map(v => prefix + v);
  let saved;
  try {
    for (const slot of [id, ...aliases]) {
      saved = reopen(localStorage.getItem(slot), chapter);
      if (saved) break;
    }
  } catch {
    /* storage disabled */
  }
  return {
    saved,
    attach(g: Game) {
      const journal = journalKey();
      let recorded = false;
      const write = () => {
        if (g.phase === "portal") return;
        try {
          const raw = bookmark(g);
          if (raw) localStorage.setItem(id, raw);
          else localStorage.removeItem(id);
          for (const alias of aliases) localStorage.removeItem(alias);
          aliases.length = 0;
          // Save the review even if the app closes during the last wrong
          // answer or during the gate animation. Never re-open a lost door.
          if (!recorded && (g.phase === "opening" || g.phase === "win" || g.tries < 0)) {
            recordJourney(g,journal);
            recorded = true;
          }
        } catch {
          /* A full or private store must never freeze play. */
        }
      };
      g.checkpoint = write;
      window.addEventListener("pagehide", write);
      document.addEventListener("visibilitychange", write);
      return () => {
        window.removeEventListener("pagehide", write);
        document.removeEventListener("visibilitychange", write);
        g.checkpoint = undefined;
      };
    },
  };
}

export function cityBookmark(trip:Trip) {
  const inner=!!trip.flags.inner, district=!!trip.flags.district
  const saved=reopen(trip.snapshot||(inner?trip.summit:trip.flags.promenade||district?"":trip.town),sceneLevel(trip),trip)
  if(saved&&(trip.replay||trip.flags.redraw)){
    // Only a real loss redraws the order. Persist this draw before leaving for the replay.
    const cards=saved.lesson.rounds.splice(boxZ.length)
    for(const card of cards)card.choices=shuffleCity(card.choices)
    saved.lesson.rounds.push(...shuffleCity(cards))
  }
  return {saved,attach(g:Game){
    const write=()=>{
      if(trip.pending||district!==!!trip.flags.district||inner!==!!trip.flags.inner||g.phase==="portal"||g.phase==="pull"||trip.flags.promenade&&trip.departure)return
      const snap=bookmark(g)
      if(g.tries<0||g.phase==="lost"){
        trip.replay=!!trip.assigned.length
        trip.flags.redraw=1
        // The river has no game to replay. Stay at the recovered scroll.
        const rematch=trip.chapter===20&&!!trip.summit
        trip.flags.district=0;trip.flags.inner=rematch?1:0
        trip.snapshot=rematch?trip.summit:trip.town
      }else if(g.phase==="opening"||g.phase==="win"){
        if(!trip.cleared){trip.rewards+=trip.chapter*2;trip.cleared=true}
        trip.departure=trip.chapter!==20||!!trip.flags.gift
        if(!trip.departure){trip.flags.promenade=1;trip.flags.inner=0}
        trip.snapshot=""
      }else if(snap){
        trip.snapshot=snap
        if(district&&g.city&&!g.city.foe&&!g.city.exitTime)trip.chamber=snap
        if(!district&&g.city&&!g.city.foe&&!g.city.exitTime&&!trip.flags.promenade)trip.town=snap
        if(inner&&g.phase==="cache")trip.summit=snap
        if(g.phase==="fight")trip.flags.redraw=0
      }
      if(!saveTrip(trip))trip.warning="No hay espacio para guardar."
    }
    g.checkpoint=write
    const id=window.setInterval(write,3200)
    window.addEventListener("pagehide",write)
    document.addEventListener("visibilitychange",write)
    return ()=>{
      clearInterval(id);g.checkpoint=undefined
      window.removeEventListener("pagehide",write)
      document.removeEventListener("visibilitychange",write)
    }
  }}
}
function shuffleCity<A>(a:A[]){
 const copy=a.slice()
 for(let i=copy.length-1;i>0;i--){
  const j=Math.floor(Math.random()*(i+1))
  ;[copy[i],copy[j]]=[copy[j],copy[i]]
 }
 return copy
}
