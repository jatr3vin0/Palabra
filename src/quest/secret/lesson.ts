import type {Trip} from "../immersive";
import {marshActions} from "./slough";
import { clipAddress, hasClip, primeVoice } from "~/lib/voice";
import { clash } from "../clash";
import { picHere, preparePics } from "../pictos";
import { pictured, pictureRequests, validRequest } from "../pictureRequests";
import { learned, plan } from "../srs";
import { crossing as line } from "../spoken";
import { beginPractice, flushMastery, lessonRoom, pool, rec, record, S } from "../store";
import { mixer, preload, sound, warmSounds, type SoundName } from "../sound";
import { BY_ID, SPELLED, type Word } from "../words";

import {riverLines} from "./riverPlan";
import {K} from "./castleLines";
import {N,powers9} from "./ravineLines";
import {fairLines} from "./fairLines";
import { townLines } from "./tower";
import { sunLines } from "./canyon";
import { directions, sealLines } from "./seal";
import {voices11} from "./gardenPlan";
import {fieldLines} from "./fieldPuzzles";
import { routeClips,routeUrl } from "./directions";
import { guideUrl, takesByText } from "./guide";

import { camps } from "./path";
import { isWoman, womanCut, womenUrl } from "./peregrinas";
import { castUrl,castClips } from "./stories";
import { narration, harborLines, promptUrl } from "./prompts";
import { chooseScroll, fixedVerse, scrolls } from "./scripture";

export const locks = [7, 8, 9, 10, 11, 12, 13, 14, 15, 16, 17, 18, 19, 20, 21, 22, 23, 24, 25, 27];
export function mix<A>(items: A[]) {
  const a = items.slice();
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(Math.random() * (i + 1));
    [a[i], a[j]] = [a[j], a[i]];
  }
  return a;
}
export function grade(word: Word, hit: boolean, assisted = false) {
  record(word.id, hit, assisted, 3, false, false, "picture");
  flushMastery();
}
const takes: SoundName[] = [
  "creak",
  "squish",
  "zap",
  "anvil",
  "drip",
  "guard",
  "metal",
  "stepwood",
  "punch",
  "chain",
  "wave",
  "bird",
  "warp",
  "wind",
  "sword",
  "whoosh",
  "woodbig",
  "plank",
  "stepstone",
  "sparkle",
  "page",
  "boombig",
  "boom",
  "fire",
  "land",
  "growl",
  "block",
  "ouch",
  "swoop",
  "magic",
  "gate",
  "key",
  "lock",
  "giantlaugh",
  "wrong",
  "power",
  "flap",
  "win",
  "draw",
  "jump",
  "swish",
  "thunder",
  "thud",
  "gong",
  "bell",
];
// Some guide cues ("pergamino", "muy bien") have exactly the same
// spelling as a lesson. Use the complete vocabulary recording when loaded.
export function guideTake(text:string, hasWord:boolean, deep:boolean) {
  if(!deep && hasWord && SPELLED.has(text))return;
  return takesByText.get(deep && text===line.warning ? "!"+text : text);
}
export class Speech {
  private routes?: AudioBuffer;
  private women?: AudioBuffer;
  private cast?: AudioBuffer;
  private guide?: AudioBuffer;
  private instructions?: AudioBuffer;
  private shriek?:AudioBuffer;
  private clips = new Map<string, AudioBuffer>();
  private playing: AudioBufferSourceNode[] = [];
  private until = 0;
  private dialogue = false;
  get dialogueBusy() {
    return this.dialogue && this.busy;
  }
  async prepare(texts: string[], scripture: ReturnType<typeof chooseScroll>) {
    const ac = mixer();
    if (!ac) throw Error("audio");
    const all = Array.from(new Set([...texts, scripture.verse]))
      .filter(t => !womanCut(t) && t !== voices11.rest);
    const women = fetch(womenUrl)
      .then(r => r.arrayBuffer())
      .then(buf => ac.decodeAudioData(buf))
      .then(b => { this.women = b; });
    const tasks = fetch(promptUrl)
      .then((r) => r.arrayBuffer())
      .then((data) => ac.decodeAudioData(data))
      .then((b) => {
        this.instructions = b;
      });
    const dub = fetch(guideUrl)
      .then((r) => r.arrayBuffer())
      .then((buf) => ac.decodeAudioData(buf))
      .then((buffer) => {
        this.guide = buffer;
      })
      .catch(() => {});

    // The warning is local before the fight starts. A slow connection can never
    // turn it into an instruction that arrives after the blow.
    const worker = async () => {
      while (all.length) {
        const t = all.pop()!;
        const path = t === scripture.verse ? scripture.recording : clipAddress(t);
        if (!path) throw Error("clip: " + t);
        const buf = await (await fetch(path)).arrayBuffer();
        this.clips.set(t, await ac.decodeAudioData(buf));
      }
    };
    const cast=fetch(castUrl).then(r=>r.arrayBuffer()).then(buf=>ac.decodeAudioData(buf)).then(b=>{this.cast=b;});
    const routes=fetch(routeUrl).then(r=>r.arrayBuffer()).then(buf=>ac.decodeAudioData(buf)).then(b=>{this.routes=b;});
    await Promise.all([women,routes,cast,tasks, dub, ...Array.from({ length: 5 }, worker)]);
  }
  private speechId = 0;
  async prepareRequest(text: string) {
    if (this.clips.has(text)) return true;
    const ac = mixer(), path = clipAddress(text);
    if (!ac || !path) return false;
    try {
      const response = await fetch(path);
      if (!response.ok) return false;
      this.clips.set(text, await ac.decodeAudioData(await response.arrayBuffer()));
      return true;
    } catch {
      return false;
    }
  }
  // Old door words are fetched only when tapped. A late clip must never
  // speak over the next word, a resumed fight or a phone interruption.
  async review(text: string) {
    this.stop();
    const request = this.speechId;
    const ac = mixer();
    if (!ac) return false;
    try {
      await ac.resume();
      let buffer = this.clips.get(text);
      if (!buffer) {
        const path = clipAddress(text);
        if (!path) return false;
        const response = await fetch(path);
        if (!response.ok) return false;
        buffer = await ac.decodeAudioData(await response.arrayBuffer());
      }
      if (request !== this.speechId) return true;
      if (S().muted) return false;
      const source = ac.createBufferSource();
      source.buffer = buffer;
      source.connect(ac.destination);
      this.playing.push(source);
      source.start();
      return true;
    } catch { return false; }
  }
  stop() {
    this.speechId++;
    for (const a of this.playing) a.stop();
    this.playing = [];
    this.until = 0;
    this.dialogue = false;
  }
  // A filtered side voice is deliberately quieter than any genuine order.
  // Stop both the cry and the murmur when an instruction, pause or call arrives.
  murmur(text:string,side:number){
    const ac=mixer(), clip=this.clips.get(text);
    if(!ac||!clip||this.busy||S().muted)return;
    const s=ac.createBufferSource(),air=ac.createBiquadFilter(),pan=ac.createStereoPanner(),vol=ac.createGain();
    s.buffer=clip;s.playbackRate.value=.84;air.type="highpass";air.frequency.value=610;
    pan.pan.value=side*.71;vol.gain.value=.28;
    s.connect(air).connect(pan).connect(vol).connect(ac.destination);
    this.playing.push(s);s.start();
  }
  cry(){
    const ac=mixer();if(!ac||S().muted)return;
    // A distant, breathy falling shriek with a second echo across the ditch.
    if(!this.shriek||this.shriek.sampleRate!==ac.sampleRate){
    const b=ac.createBuffer(1,Math.floor(ac.sampleRate*2.3),ac.sampleRate),d=b.getChannelData(0);
    let a=0;
    for(let i=0;i<d.length;i++){
      const t=i/ac.sampleRate;
      a+=6.283185*(336+358*Math.sin(1.66*t+.53)+15*Math.sin(39*t)+Math.random()*21)/ac.sampleRate;
      const env=Math.min(1,t*3)*Math.exp(-t*1.8)*Math.max(0,1-t*.61);
      d[i]=(.67*Math.sin(a)+.29*Math.sin(2*a+.3)+.15*Math.random())*env*.15+(i>ac.sampleRate*.39?d[i-Math.floor(ac.sampleRate*.39)]*.43:0);
    }
    this.shriek=b;
    }
    const s=ac.createBufferSource();s.buffer=this.shriek;s.connect(ac.destination);this.playing.push(s);s.start()
  }
  say(text: string, deep = false, ...next: string[]) {
    this.sayAs("", text, deep, ...next);
  }
  sayAs(actor: string, text: string, deep = false, ...next: string[]) {
    const ac = mixer();
    if (!ac) return;
    this.stop();
    // Burbuja has written offers and a bell. The knight also says her
    // last line, so a lookup by the words alone would play his voice.
    if (actor === "burbuja" || text === voices11.rest) {
      this.fx("bell", .5, -3);
      return;
    }
    let at = ac.currentTime;
    const gain = ac.createGain();
    gain.gain.value = S().muted ? 0 : 1;
    gain.connect(ac.destination);
    for (const [i,t] of [text, ...next].entries()) {
      // Only the first line is dialogue. Lesson words and scripture keep their own recordings.
      const speaker = i === 0 ? actor : "";
      const woman = this.women && i === 0 ? womanCut(t, speaker) : undefined;
      if (!woman && isWoman(speaker)) continue;
      if (woman) this.dialogue = true;
      const monster = deep && !woman && !isWoman(actor);
      const route = routeClips.get(t), prompt = narration.get(t), cast=castClips.get(t);
      const cut =
        woman ?? route ?? cast ?? prompt ?? (this.guide ? guideTake(t,this.clips.has(t),deep) : undefined);
      const b = woman ? this.women : route?this.routes:cast?this.cast:prompt ? this.instructions : cut ? this.guide : this.clips.get(t);
      if (!b) continue;
      const src = ac.createBufferSource();
      src.buffer = b;
      src.playbackRate.value = monster ? (cut ? 0.86 : 0.74) : 1;
      src.connect(gain);
      const start = cut?.[0] ?? 0,
        length = cut?.[1] ?? b.duration;
      src.start(at, start, length);
      if (monster) {
        const echo = ac.createGain();
        echo.gain.value = 0.18;
        const low = ac.createBiquadFilter();
        low.type = "lowpass";
        low.frequency.value = 930;
        const delay = ac.createDelay();
        delay.delayTime.value = 0.088;
        src.connect(low).connect(delay).connect(echo).connect(gain);
      }
      at += length / src.playbackRate.value + 0.23;
      this.playing.push(src);
    }
    this.until = at;
  }
  get busy() {
    return (mixer()?.currentTime ?? Infinity) < this.until;
  }
  fx(name: SoundName, vol = 1, pitch = 0, delay = 0) {
    sound(name, { vol: vol * (this.busy ? 0.34 : 0.84), pitch, delay });
  }
}
export async function lesson(previewVerse: string | null, saved?: ReturnType<typeof planAdventure> & {legacyRequests?: boolean}, level = 1, city = false, trip?:Trip) {
  primeVoice();
  warmSounds();
  preload(takes);
  const audio = new Speech();
  for (let i = 0; i < 150 && !hasClip(line.play); i++) await new Promise((r) => setTimeout(r, 100));
  beginPractice("secreto", false);
  const { rounds, tasks, scripture, solution, pictures, challenge, glass, requests: planned } =
    saved ??
    planAdventure(
      pool().filter((w) => pictured(w) && w.es.length <= 21),
      rec,
      previewVerse,
      level,hasClip,city,
    );
  if(trip&&trip.chapter>1&&!saved) journeyDoor(trip,rounds,pool(),rec,hasClip);
  const boards = challenge ? [...rounds, ...tasks, challenge] : [...rounds, ...tasks];
  const targets = boards.map((r) => r.word.es);
  const tiles = [...boards.flatMap((r) => r.choices), ...pictures,...(city?["cuerda","martillo","agua"].map(es=>SPELLED.get(es)!):[])].map((w) => w.emoji);
  await Promise.all([
    preparePics(tiles),
    audio.prepare(
      [
        ...Object.values(line),
        ...(trip?.chapter===2?Object.values(marshActions):[]),
        ...(city?["cuerda","martillo","agua","la vela","empuja","hueco","pan","el viento","abre","gira","la puerta","ayuda","la campana","la lámpara"]:[]),
        ...(level<8?[N.toll,N.thief,N.greed,N.mean]:[]),
        ...(level===11?[...Object.values(voices11),K.light,...Object.values(N)]:[]),
        ...(level===12?[...Object.values(riverLines),...Object.values(N)]:[]),
        ...(level!==10?Object.values(fieldLines).filter(text=>!routeClips.has(text)):[fieldLines.box]),
        ...(level===8?Object.values(fairLines):level===10?[...Object.values(N),...Object.values(K)]:level===9?Object.values(N):[]),
        ...(level >= 3 ? Object.values(sunLines) : []),
        ...(level>=5?["sí","no","caja","botón","espejo","escudo","puente"]:[]),
        ...(level >= 4 ? Object.values(townLines) : []),
        ...(level >= 2
          ? [...Object.values(harborLines), ...boards.flatMap((b) => b.choices.map((w) => w.es))]
          : []),
        ...Object.values(sealLines),
        ...directions,
        ...targets,
        solution.es,
      ],
      scripture,
    ),
  ]);
  if (!tiles.every(picHere) || pictures.length !== 3) throw Error("pictures");
  // Optional cargo cannot strand the player if its sheet or audio is unavailable.
  // Stage only this chapter's small draw, never the whole picture collection.
  const requests = saved?.legacyRequests
    ? pictureRequests({fits:w=>w!==solution && !targets.includes(w.es)}) : planned;
  const extras = requests.flatMap(b => b.choices.map(w => w.emoji));
  const ready = requests.every(b=>validRequest(b)) && (await Promise.all([
    preparePics(extras).then(()=>extras.every(picHere)).catch(()=>false),
    ...requests.map(b=>audio.prepareRequest(b.word.es)),
  ])).every(Boolean);
  return { level, audio, rounds, tasks, scripture, solution, pictures, challenge, glass, requests: ready ? requests : [] };
}
// The same illustrated words power discoveries, survive a game visit and
// become eligible at the door. A missed game card takes priority over a new card.
export function journeyDoor(t:Trip, rounds:ReturnType<typeof planAdventure>["rounds"], available:Word[], cards:typeof rec, voiced:typeof hasClip){
 const count=locks[t.chapter-1], bank=mix(available.filter(w=>pictured(w,voiced)&&w.es.length<=21))
 const boards:typeof rounds=[]
 if(!t.deck.length){
  const missed=bank.filter(w=>cards(w.id).wrong&&!cards(w.id).streak&&cards(w.id).due<=Date.now()).sort((a,b)=>cards(a.id).due-cards(b.id).due)
  const ids=bank.map(w=>w.id)
  const due=plan({n:count,pool:ids,current:ids,cards,now:Date.now()}).map(id=>BY_ID[id])
  const used=new Set<string>()
  for(const w of [...missed,...due,...bank.filter(w=>learned(cards(w.id))),...bank]){
   if(used.has(w.id))continue
   const choices=[w]
   for(const x of mix(bank)){if(choices.every(a=>a.id!==x.id&&a.emoji!==x.emoji&&!clash(a,x)))choices.push(x)
     if(choices.length===3)break}
   if(choices.length!==3)continue
   boards.push({word:w,choices:mix(choices)})
   used.add(w.id)
   if(boards.length===count)break
  }
  if(boards.length!==count)throw Error("incomplete chapter vocabulary")
  t.deck=boards.map(b=>[b.word.id,...b.choices.map(w=>w.id)])
 }else for(const [id,...other] of t.deck){
   const word=BY_ID[id],choices=other.map(x=>BY_ID[x])
   if(!pictured(word,voiced)||choices.length!==3||!choices.includes(word)||!choices.every(w=>pictured(w,voiced)))throw Error("missing chapter media")
   boards.push({word,choices})
 }
 if(boards.length!==count)throw Error("incomplete chapter deck")
 rounds.splice(camps.length,rounds.length-camps.length,...mix(boards))
}
export type Lesson = Awaited<ReturnType<typeof lesson>>;

// Draw once. Only real cards go into the engine. The live profile supplies
// the active station and any words met earlier on other roads.
export function planAdventure(available: Word[], cards: typeof rec, previewVerse: string | null, level = 1, voiced = hasClip, city = false) {
  const bank = [...new Map(available.map((w) => [w.id, w])).values()];
  const known = (w: Word) => learned(cards(w.id));
  const passed = (w: Word) => cards(w.id).right > 0;
  const learnedWords = bank.filter(known);
  const familiar = bank.filter(passed);
  const draw = (from: Word[], n: number, exclude: Word[] = []) => {
    const ids = mix(from.map((w) => w.id));
    return plan({
      n,
      pool: ids,
      current: ids,
      cards,
      exclude: exclude.map((w) => w.id),
      now: Date.now(),
    }).map((id) => BY_ID[id]);
  };
  // Keep the exact verse and recording. The planner chooses a word that
  // actually occurs in it. A new player's first crate teaches the answer.
  const fixed = fixedVerse(level);
  const verses =
    fixed ? [scrolls[fixed]] : previewVerse === "mateo" || previewVerse === "salmo"
      ? [chooseScroll(previewVerse)]
      : [scrolls.mateo,scrolls.salmo];
  const matches = (w: Word) => verses.some((v) => v.blanks.includes(w.es));
  const solution = level===12?SPELLED.get("escudo")!:level===11||level===10?SPELLED.get("la lámpara")!:
    draw(learnedWords.filter(matches), 1)[0] ??
    draw(familiar.filter(matches), 1)[0] ??
    draw(
      verses.map((v) => SPELLED.get(v.es)!),
      1,
    )[0];
  const reading = verses.find((v) => v.blanks.includes(solution.es))!;
  const scripture = withBlank(reading, solution);

  const deliveries = camps.length - 1;
  const count = camps.length + deliveries * 2 + Math.max(0,level-4);
  const goods =
    /^(?:(?:el|la) )?(?:pan|queso|leche|sal|huevo|miel|uva|agua|fruta|plátano|manzana|naranja|limón|tomate|cebolla|zanahoria|pera|pescado|galleta|pastel|taza|botella|corona|olla|cesta|campana|moneda|cinturón|hielo|flor|bota|piedra|libro|plato|cuchara|reloj|sombrero|espada|escudo|casco|zapato|vaso|lápiz|pelota|vela|lámpara|caja|bolsa|anillo|cuerda|cuchillo|tesoro|martillo|panecillo)$/i;
  // Reserve the first crate for the scroll when it needs introducing.
  // Ask for portable things at the chests before drawing general vocabulary.
  const words: Word[] = known(solution) && !cards(solution.id).refresh ? [] : [solution];
  const requests = pictureRequests({ words:bank, cards, voiced, room:lessonRoom(), fits:w=>w!==solution });
  const reserved = requests.map(b=>b.word);
  // Three actual delivery / gate slots can carry due vocabulary from any
  // game. Keep first meetings and refreshers at the modeled encounters.
  const now = Date.now();
  const reviews = bank.filter(w=>{
    const c=cards(w.id);
    return (c.right||c.wrong) && c.due<=now && !c.refresh && pictured(w,voiced);
  });
  const items = draw(reviews,deliveries,[...reserved,solution]);
  function fill(group: Word[], n: number, sources: Word[][]) {
    for (const source of sources) {
      while (group.length < n) {
        let more = draw(source, n - group.length, [...words, ...items, ...reserved]);
        if (!more.length) more = draw(source, n - group.length, [...words,...items]);
        if (!more.length) break;
        group.push(...more);
      }
    }
  }
  const portable = (w: Word) => goods.test(w.es);
  const sources = familiar.length >= count ? [familiar] : [familiar, bank];
  // Like a road, the ravine can introduce real cards from a later stop.
  // Prefer the pilgrim's own bank. The final door still draws learned cards.
  const objects=level>=9?powers9.map(es=>SPELLED.get(es)!):[];
  if(level>=9){
    const local=objects.filter(w=>bank.includes(w));
    fill(items,deliveries,[local,objects]);
    fill(words,count-deliveries,[local,objects]);
  } else {
  fill(items, deliveries, [...sources.map((ws) => ws.filter(portable)), ...sources]);
  fill(words, count - deliveries, level===8?[...sources.map(ws=>ws.filter(portable)),...sources]:sources);
  }
  const practice = [...words, ...items];
  if (practice.length < count || items.length < deliveries) throw Error("missing practice pictures");
  const hunts = words.slice(0, camps.length);
  const errands = items.flatMap((word, i) => [word, words[camps.length + i]]);

  // All chapter targets all require a correct answer to proceed. On a
  // short profile those are the only fallback for missing learned cards.
  // A due refresher has to be presented before record() will count it.
  // Keep the door a test. Reintroduce those cards on the road or in a hall.
  const door = draw(
    learnedWords.filter((w) => !cards(w.id).refresh || practice.includes(w)),
    locks[level - 1],
  );
  while (door.length < locks[level - 1]) {
    const more = draw(city?[hunts[0],...errands]:practice, locks[level - 1] - door.length, door);
    if (!more.length) throw Error("missing review pictures");
    door.push(...more);
  }
  const board = (word: Word, exam: boolean) => {
    const choices = [word];
    const painted = level>=9 && !exam && !objects.includes(word);
    const sources = exam ? [learnedWords, practice] : painted ? [reviews,familiar,bank] : level>=9?[objects]:[familiar, practice, bank];
    for (const src of sources) {
      for (const w of mix(src)) {
        if (painted && !pictured(w,voiced)) continue;
        if (choices.every((a) => a.id !== w.id && !clash(a, w))) choices.push(w);
        if (choices.length === 3) return { word, choices: mix(choices) };
      }
    }
    throw Error("ambiguous pictures");
  };
  const rounds = [...hunts.map((w) => board(w, false)), ...door.map((w) => board(w, true))];
  if(level >= 5) errands.push(...words.slice(camps.length+deliveries));
  const tasks = errands.map((w) => board(w, false));
  if(level>=9) {
    // A whole gate uses figures or a matching set of painted medallions.
    // Never give away the target with one odd-looking option.
    for(const b of [...rounds.slice(0,4),...tasks]){
      const physical = b.choices.every(w=>objects.includes(w));
      if(!physical && !b.choices.every(w=>pictured(w,voiced)))throw Error("missing gate art");
    }
  }
  const pictures = board(solution, true).choices;
  // When neither verse fits this profile, require a separate learned
  // word before the scripture. A first visit reviews a solved puzzle.
  const review = known(solution)
    ? undefined
    : (draw(learnedWords, 1, door)[0] ?? draw(learnedWords, 1)[0] ?? draw(city?[hunts[0],...errands]:practice, 1, [solution, ...door])[0]);
  const challenge = review ? board(review, true) : undefined;
  return { level, rounds, tasks, scripture, solution, pictures, challenge, requests, glass: galleryPictures(tasks) };
}

// The ray should recall the three delivered objects. A pair like fruta
// and manzana can both be right, so prefer an earned key tile to a clash.
export function galleryPictures(tasks: { word: Word; choices: Word[] }[]) {
  const target = tasks[4];
  const pictures = [target.word];
  for (const i of [0, 2, 1, 3, 5]) {
    const word = tasks[i].word;
    if (pictures.every((other) => !clash(other, word))) pictures.push(word);
    if (pictures.length === 3) return pictures;
  }
  return [target.word, ...target.choices.filter((w) => w !== target.word)];
}

export function withBlank(reading: ReturnType<typeof chooseScroll>, solution: Word) {
  const blank = solution.es === "la lámpara" ? "Lámpara" : solution.es;
  return { ...reading, es: blank, missing: reading.verse.replace(blank, "___") };
}
