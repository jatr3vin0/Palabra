import {pairTrial,counts} from "./pairTrial";
import {pairDay,dailyLobby} from "./pairDay";
import {pairKeep} from "./pairKeep";
import {pairRival,pairMenu} from "./pairRival";
import {pairAlbum} from "./pairAlbum";
import {memoryHouse} from "./palace";
import { rescue } from "./rescue";
import { horizon } from "./horizons";
import { setPiece } from "./scenery";
import { stageIndex, mission, onSurge, tier } from "./review";
import { T } from "../spoken";
import { person, pilgrimLook, card, clamp, rr, shuffle, txt } from "../draw";
import type { GameDef, Round } from "../engine";
import { S } from "../store";
import { PHRASES, type Word } from "../words";

const uniform = () => pilgrimLook(S().gender, S().skin, S().stage, {});

/* 12 ─ PAREJAS: flip cards and match each word with its picture ─────────── */
export const parejas: GameDef = mission({
  id: "parejas",
  mechanic: "memory-pairs",
  name: { es: "Parejas de la Memoria", en: "Memory Pairs" },
  icon: "🃏",
  howto: {
    es: "Voltea dos cartas. Une cada palabra con su pareja.",
    en: "Flip two cards. Match each word with its picture or meaning.",
  },
  goal: 12,
  theme: "sunset",
  make(ctx) {
    const scenery = setPiece("parejas");
    type Cd = {
      retry:boolean;
      stolen:boolean;
      room: number;
      hazard: number;
      seenBy: number;
      w: Word;
      face: Word;
      pic: boolean;
      sound: boolean;
      slideX: number;
      slideY: number;
      x: number;
      y: number;
      open: number;
      done: boolean;
      flash: number;
    };
    const chapter = stageIndex(ctx), rank = tier(ctx);
    let triple = chapter >= 6, size = triple ? 3 : 2;
    let listening: Cd | null = null, second: Cd | null = null, slide = 0, reveal = 0;
    const house=memoryHouse<Cd>(ctx,chapter,uniform());
    let palace=false;
    const race=pairRival<Cd>(ctx,size);
    let trial:ReturnType<typeof pairTrial>|undefined;
    let daily:ReturnType<typeof pairDay>|undefined,lobby:ReturnType<typeof dailyLobby>|undefined;
    let keep:ReturnType<typeof pairKeep>|undefined;
    let menu=false,sentences=false;
    let duel = false,
      mist = 0,
      board = 0,
      clock = 0;
    const phrases=PHRASES.map(w=>({...w,cat:"phrase",emoji:""}));
    const split=(w:Word,end:boolean)=>{
      if(!sentences)return w;
      const cut=w.es.lastIndexOf(" ");
      return {...w,es:end?"… "+w.es.slice(cut+1):w.es.slice(0,cut)+" …"}
    };
    let remembered = new Set<string>(),
      lantern = 0,
      treasure = "",
      treasureTime = 0;
    const signs = ["", "hielo", "fuego", "tiempo", "niebla"];
    let flips = 0,
      run = 0,
      loot = 0,
      shuffleIn = 30,
      rival = 0,
      ice = 0,
      eyes = 1;
    const album=pairAlbum(ctx);
    let initialFlips=0, countDelay=0, darkIn=0, light=0, shifts=0, scouts=0;
    let lamp:Cd|undefined, walker:Cd|undefined;
    const solo=()=>!duel&&!palace&&!sentences;
    const dark=()=>solo()&&darkIn<=0&&light<=0&&!!lamp&&!lamp.done;
    const pace=()=>album.hard()?0.5:1;
    let cards: Cd[] = [],
      preview = 0,
      lock = 0,
      first: Cd | null = null;
    onSurge(ctx, () => {
      if(trial)return trial.surge();
        if(daily)return daily.surge();
        if(keep)return keep.surge();
      // Festival and Super can arrive after a cabinet tap. Flash the cards
      // without canceling the action already in flight.
      for(const a of cards)if(!a.done)a.flash=Math.max(a.flash,2);
    });
    function deal() {
      board++;
      race.reset();
      initialFlips=flips;
      slide = reveal = 0;
      first = second = listening = null;
      clock = 0;
      mist = 0;
      remembered.clear();
      treasureTime = [8,12,7,9,6,10,5,8,6,4][chapter];
      preview = Math.max(0.7, 2.6 - 0.48 * rank - 0.12 * (board - 1)) + (lantern ? 1.1 : 0);
      preview*=pace()*race.previewFactor();
      lantern = 0;
      // Two bank entries share "Yo tengo". Keep just one on a board.
      const from=sentences?phrases.filter(w=>w.id!==(board%2?"ph-tengo-pan":"ph-tengo-agua")):undefined;
      const rd = ctx.round(Math.min(ctx.goal - ctx.progress, [3,4,3,4,5,4,3,4,3,4][chapter]), { speak: false,from });
      ctx.setPrompt({ say: T.pairs, es: T.pairs, en: duel?"Steal a revealed set • Mío for +1":sentences?"Join the sentence halves":triple ? "Match sound + word + meaning" : "Find the pairs" });
      if(!palace)ctx.say(T.pairs);
      treasure = rd.target.id;
      const raw = shuffle(
        rd.options.flatMap((w) => [
          { w, pic: false, sound: false },
          { w, pic: true, sound: false },
          ...(triple ? [{ w, pic: false, sound: true }] : []),
        ]),
      );
      cards = raw.map((c, i) => ({
        ...c,
        face:split(c.w,c.pic),stolen:false,retry:false,room: -1, seenBy: 0, slideX: 0, slideY: 0,
        hazard: i === (chapter + board) % raw.length && chapter >= 2 ? 1 : i === (chapter + 4) % raw.length ? 2 : i === (chapter + 5) % raw.length ? 3 : 0,
        x: 40 + (i % 3) * 215,
        y: 292 + Math.floor(i / 3) * 164,
        open: 0,
        done: false,
        flash: 0,
      }));
      lamp=cards.find(c=>c.w.id===treasure&&!c.sound);
      walker=cards.find(c=>c.w.id!==treasure&&!c.sound);
      darkIn=7; light=0; shifts=0;
      if(palace)house.arrange(cards);
    }
    deal();
    const W = 190,
      H = 150;
    const near = (a:Cd,b:Cd)=>a.room===b.room && Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<=(palace?310:215);
    const flip = (c: Cd) => {
      if (menu || race.auto() || ctx.over || slide > 0 || c.done) return;
      if (c.sound && (preview > 0 || c === first || c === second)) {
        ctx.say(c.w.es);
        return;
      }
      if (preview > 0 || lock > 0 || c.open > 0 || c === first || c === second) return;
      if(solo()&&lamp===c&&dark()){
        light=3;
        ctx.fx.burst(c.x+95,c.y+75,"#ffe095",32);
        for(const q of cards)if(!q.done&&q!==c&&near(q,c))q.flash=2;
        ctx.fx.popup(360,260,T.pairLantern,"#fff1ac");
      }
      if (c.hazard === 1) {
        c.hazard = 0;
        ctx.fx.burst(c.x + 94, c.y + 75, "#91eafd", 22);
        ctx.sfx("tick");
        return;
      }
      if (c.sound && c !== listening) {
        listening = c;
        race.see(cards.indexOf(c),c.w.id);
        c.flash = 3;
        ctx.say(c.w.es);
        lock = .48;
        return;
      }
      listening = null;
      if (c.hazard === 2) {
        for (const a of cards) if (a.room===c.room && a !== c && !a.done && Math.abs(a.x - c.x) + Math.abs(a.y - c.y) < 225) a.flash = 1.3;
        ctx.fx.burst(c.x + 94, c.y + 75, "#ff8222", 25);
      }
      if (c.hazard === 3) ice = Math.max(ice,7);
      c.hazard = 0;
      flips++;
      race.see(cards.indexOf(c),c.w.id);
      c.open = 0.5;
      if (!palace && rank && flips % 3 === 0) shuffleIn = Math.min(shuffleIn, 1.6);
      ctx.sfx("flip");
      if(!sentences)ctx.say(c.w.es);
      if (!first) {
        lock = 0.42;
        first = c;
        return;
      }
      if (first.w.id === c.w.id) {
        if (triple && !second) {
          second = c;
          lock = 0.42;
          return;
        }
        const a = first;
        const middle=second;
        if (second) second.done = true;
        first = second = listening = null;
        const finished=cards.every(q=>q===a||q===c||q.done);
        if(sentences)ctx.say(c.w.es);
        if(duel){
          const opponent=3-race.player();
          race.won(a.seenBy===opponent || c.seenBy===opponent || middle?.seenBy===opponent,finished);
          if(finished)race.settle();
        }
        remembered.delete(c.w.id);
        if (c.w.id === treasure && treasureTime > 0) {
          ctx.extraCoins += 4;
          ctx.fx.popup(360, 470, "tesoro +4", "#ffdf59");
          ctx.fx.burst(360, 470, "#ffa043", 44);
        }
        if (c.w.es === "llave") for (const q of cards) q.hazard = 0;
        if (c.w.es === "agua") {
          mist = 0;
          ice = 10;
        }
        if (c.w.es === "luz" || run >= 1) lantern = 1;
        if (!palace && rank > 0 && run % 2 === 1) shuffleIn = Math.min(shuffleIn, 1.6);
        album.bank(c.w,c.w.id===treasure&&treasureTime>0,finished,flips-initialFlips,duel?(cards.filter(q=>q.done && q.seenBy!==-1).length+2):cards.length);
        run++;
        if(solo()){
          light=2;
          countDelay=.54;
          if(c.w.id===lamp?.w.id){lantern=1;eyes++;ctx.fx.popup(360,282,"la luz   +1","#ffeb81");}
        }
        loot += Math.min(5, run) * (triple ? 3 : 1);
        if (triple) {
          ctx.extraCoins += 2;
          ctx.fx.burst(c.x+95,c.y+82,"#6cfff1",36);
          ctx.fx.popup(360,405,"×3  +2","#61ffcd");
        }
        rival = Math.max(0, rival - 0.05);
        if (run % 3 === 0) {
          eyes++;
          ctx.extraCoins += 3;
          ctx.fx.popup(360, 480, "¡racha! +3", "#fff290");
        }
        if (run % 2 === 0) ice = Math.max(ice,5);
        a.done = c.done = true;
        lock = 0.56;
        let adjacent = false;
        for (const q of cards) {
          if (q === a || q === c || q === middle || (q.open > 0 && !q.done)) continue;
          if (near(q,c) || near(q,a) || (middle && near(q,middle))) {
            if (q.done) adjacent = true;
            else q.flash = 2;
          }
        }
        if (adjacent) {
          const scout = cards.find(q => !q.done && !q.flash);
          if (scout) {scout.flash = 2;scouts++;ctx.fx.burst(scout.x+95,scout.y+75,"#ffe064",18);}
          ctx.extraCoins++;
          ctx.fx.burst(a.x+95,a.y+82,"#ffd267",22);
        }
        if(palace)house.light();
        reveal = 2;
        ctx.answer(true, c.x + W / 2, c.y + H / 2, c.w);
      } else {
        const a = first;
        if(duel && second)second.seenBy=race.player();
        first = second = listening = null;
        if (duel) {
          if(race.computer())for(const q of cards)if(q.w.id===a.w.id)q.retry=true;
          a.seenBy = c.seenBy = race.player();
          race.miss();
        }
        lock = .68;
        if(run && solo())ctx.fx.popup(360,305,"racha  ×0","#ff805c");
        countDelay=run=0;
        if (!duel) {
          const known = remembered.has(a.w.id) || remembered.has(c.w.id);
          rival += known ? 0.24 : 0.095;
          remembered.add(a.w.id);
          remembered.add(c.w.id);
          if (known) ctx.fx.popup(360, 425, "¡recuerda!", "#ff9362");
        }
        shuffleIn -= 5;
        ctx.answer(false, c.x + W / 2, c.y + H / 2, a.w);
      }
    };
    return {
      update(dt) {
        if(trial)return trial.update(dt);
        if(daily)return daily.update(dt);
        if(keep)return keep.update(dt);
        if(menu||album.open())return;
        if(race.auto() && lock<=0 && preview<=0){
          if(race.update(dt,cards)){
            race.settle();
            if(!ctx.over && ctx.progress<ctx.goal)deal();
          }
          return;
        }
        if(palace){
          if(house.update(dt,flip))preview=Math.max(preview,(1.6-.16*rank)*pace());
          if(house.busy())return;
        }
        if(solo()){
          if(countDelay>0 && (countDelay-=dt)<=0 && counts[run-1]&&!first&&!listening)ctx.say(counts[run-1]);
          light=Math.max(0,light-dt);
          if(preview<=0&&darkIn>0&&(darkIn-=dt)<=0&&dark()&&!first&&!listening)ctx.say(T.pairLantern);
        }
        slide = Math.max(0,slide-dt*2);
        reveal = Math.max(0,reveal-dt);
        if (listening && listening.flash <= 0) listening = null;
        clock += dt;
        mist -= dt;
        if (rank === 3 && board > 1 && clock > 12) {
          mist = 3;
          clock = 0;
          ctx.sfx("tick");
        }
        preview -= dt;
        ice -= dt;
        if (preview <= 0 && ice <= 0) {
          treasureTime -= dt;
          if (!duel) rival += dt * (album.hard()?1.6:1) / (75 - 10 * rank);
          if (rival >= 1) {
            ctx.hurt(360, 260);
            rival = 0.25;
          }
          if (!duel && !palace && (shuffleIn -= dt) <= 0 && !first && !listening && lock <= 0 && !reveal) {
            shuffleIn = 30 - rank * 5 - (chapter % 3) * 4;
            const active = cards.filter((c) => !c.done);
            if (active.length > 1) {
              slide = 1;
              ctx.say(T.pairShift);
              shifts++;
              for(const q of active){q.slideX=q.x;q.slideY=q.y}
              // Alternate the migrating card with the conveyor. Keep held sets still.
              if(shifts%2===1 && walker&&!walker.done){
                const other=active.find(q=>q.y!==walker!.y)??active.find(q=>q!==walker)!;
                walker.x=other.x;walker.y=other.y;
                other.x=walker.slideX;other.y=walker.slideY;
                walker.flash=other.flash=1.2;
              }else{
              const x = active[0].x, y = active[0].y;
              for (let i=0; i<active.length; i++) {
                const a = active[i], b = active[i+1];
                a.slideX = a.x; a.slideY = a.y;
                a.x = b ? b.x : x; a.y = b ? b.y : y;
                a.flash = 1.2;
              }
              }
              ctx.sfx("tick");
            }
          }
        }
        if (lock > 0 && (lock -= dt) <= 0 && !first) {
          for (const c of cards) if (!c.done) c.open = 0;
          if (cards.every((c) => c.done) && !ctx.over && ctx.progress < ctx.goal) deal();
        }
        for (const c of cards) {
          c.flash = Math.max(0, c.flash - dt);
          if (c.open > 0 && c.open < 1) c.open = Math.min(1, c.open + dt * 7);
        }
      },
      draw(g) {
        scenery(g, ctx.t);
        horizon(g, ctx);
        if(lobby)return lobby.draw(g);
        if(trial)return trial.draw(g);
        if(daily)return daily.draw(g);
        if(keep)return keep.draw(g);
        if(menu)return pairMenu(g);
        if(album.open())return album.draw(g);
        if(palace)house.paint(g,cards,first,preview);
        if (!palace && rank < 2 && cards.length <= 9) {
          card(g, 182, 802, 356, 96, { fill: "#184258", fill2: "#08182d", r: 22 });
          txt(
            g,
            duel
              ? race.computer()?"¡Mío!  •  Steal for +1":"Pass after a miss"
              : flips
                ? "meta   " + flips + " / " + ctx.goal * size
                : sentences?"Frases":"2P   ·   turnos",
            360,
            849,
            { size: 25, color: "#b7ffee" },
          );
        }
        g.fillStyle = "#182346";
        g.fillRect(23, 190, 675, 48);
        if(flips || palace || duel || sentences)txt(g,"meta "+(flips-initialFlips)+"/"+cards.length,104,211,{size:24,color:"#ffefae"});
        txt(g,loot+" pts  ×"+Math.min(5,run),292,211,{size:22,color:"#ffe095"});
        if(solo()&&(flips||dark())){
          for(let k=0;k<5;k++){
            g.fillStyle=run>k?"#ffcf42":"#453c57";
            g.fillRect(229+k*26,225,23,4);
          }
          txt(g,dark()?"Tap la luz to relight":light>0?"la luz   •   racha "+run:"racha "+run,360,265,{size:22,color:"#ffe095"});
        }
        card(g,396,180,149,61,{fill:"#294369",r:14});
        txt(g,"Álbum",470,210,{size:24,color:"#fff"});
        g.fillStyle = ice > 0 ? "#64e6ff" : "#f73f61";
        g.fillRect(29, 231, 350 * rival, 6);
        txt(g, "ver " + eyes, 614, 211, { size: 23, color: "#9bffed" });
        if(!flips&&!duel&&!palace&&!sentences){
          card(g,197,180,187,61,{fill:"#245778",border:"#62e4d8",r:15});
          txt(g,"Modos",290,211,{size:26,color:"#fff"});
          card(g,18,180,170,61,{fill:"#ffe39f",fill2:"#dd863a",r:18});
          txt(g,"Casa   ›",104,211,{size:30,color:"#242038"});
        }
        if (!duel && !palace && (shuffleIn < 1.5 || slide)) {
          g.fillStyle="#301a49";
          g.fillRect(21,191,364,39);
          txt(g,first ? "¡Se mueve!  •  Finish set" : "¡Se mueve!",202,211,{size:23,color:"#ffe561"});
        }
        for (const c of cards) {
          if (palace && (c.room!==house.room()||c.done))continue;
          const up = preview > 0 || c.done || c.open > 0.5 || c.flash > 0;
          g.save();
          const t = c.done ? 0 : slide * slide * (3 - 2 * slide);
          g.translate(c.x + W / 2 + t*(c.slideX-c.x), c.y + H / 2 + t*(c.slideY-c.y));
          const k = c.done ? 1 : c.open > 0 && c.open < 1 ? Math.abs(Math.cos(c.open * Math.PI)) : 1;
          g.scale(Math.max(0.05, k), 1);
          if (mist > 0 && (palace?c.y>=449:c.y===456) && !c.done && !ctx.hintOn && !c.open && preview <= 0 && !c.flash) {
            card(g, -W / 2, -H / 2, W, H, { fill: "#91a2b7", fill2: "#546d90", r: 23 });
            txt(g, signs[4], 0, 0, { size: 23, color: "#fff" });
          } else if (up) {
            card(g, -W / 2, -H / 2, W, H, {
              fill: "#ffffff",
              fill2: c.done ? "#c8f3d2" : "#e6efff",
              r: 24,
              glow: c.flash > 0 ? "#ffd93d" : undefined,
            });
            if (c.sound && !c.done && !ctx.hintOn) {
              g.fillStyle="#12345c";
              g.beginPath();g.arc(0,-9,48,0,Math.PI*2);g.fill();
              for(let i=-4;i<=4;i++){
                const h=6+(5-Math.abs(i))*(4+2*Math.sin(ctx.t*9+i*2));
                g.fillStyle=i%2?"#48f7d9":"#87dfff";
                g.fillRect(i*8-2,-9-h,5,2*h);
              }
              txt(g,c === listening ? "Tap to keep" : "Escucha",0,54,{size:22,color:"#18435d"});
            } else ctx.item(g, c.face, !sentences && c.pic ? (c.w.emoji ? "w2p" : "w2e") : "p2w", 0, 0, c.w.emoji && c.pic ? 99:81);
          } else {
            card(g, -W / 2, -H / 2, W, H, album.design());
            if(dark()){g.fillStyle="#080e29a6";g.fillRect(-87,-66,174,132)}
            if (c.sound) {
              txt(g,"Escucha",0,-43,{size:24,color:"#fff"});
              g.translate(0,16);
              g.scale(.62,.62);
            }
            g.rotate(Math.PI / 4);
            g.strokeStyle = "#b6deff";
            g.lineWidth = 4;
            g.strokeRect(-39, -39, 78, 78);
            g.fillStyle = "#ffda7a";
            g.fillRect(-19, -19, 38, 38);
          }
          g.restore();
          if (!c.done && c.w.id === treasure && treasureTime > 0)
            txt(g, "◆", c.x + 23, c.y + 23, { size: 28, color: "#ffd541", stroke: "#502510", sw: 5 });
          if(solo()&&!c.done&&!slide){
            if(c===walker)txt(g,"↔",c.x+160,c.y+24,{size:29,color:"#65fff3",stroke:"#112039",sw:4});
            if(c===lamp){
              card(g,c.x+108,c.y+6,77,35,{fill:dark()?"#fff8ae":"#fdc150",r:13,glow:dark()?"#ffcd40":undefined});
              txt(g,T.pairLantern,c.x+146,c.y+24,{size:19,color:"#361832"});
            }
          }
          if(c.retry && !c.done){
            g.lineWidth=4;
            g.strokeStyle="#ffd272";
            g.strokeRect(c.x-2,c.y-2,W+4,H+4);
          }
          if (c.hazard > 0 && !up) txt(g, signs[c.hazard], c.x + 95, c.y + 133, { size: 19, color: "#fff" });
        }
        if(duel)race.hud(g,cards);
      },
      down(p) {
        if(lobby){
          if(p.y>=888){lobby=undefined;return}
          if(p.x<58||p.x>662)return;
          if(p.y>=565&&p.y<=664){
            daily=pairDay(ctx,phrases,album,lobby.day);
            lobby=undefined;menu=false;
          }else if(p.y>=684&&p.y<769)lobby.copy();
          return
        }
        if(trial)return trial.down(p);
        if(daily)return daily.down(p);
        if(keep)return keep.down(p);
        if(race.auto())return;
        if(menu){
          if(p.y>=920){
            if(p.x<310)lobby=dailyLobby();
            else {
              menu=false;
              if(p.x<564)trial=pairTrial(ctx,chapter+1,album);
            }
            return;
          }
          if(p.y<304||p.y>=929||p.x<36||p.x>684){if(p.y>=930||p.y<250)menu=false;return;}
          const choice=Math.floor((p.y-304)/125);
          menu=false;
          if(choice===4){keep=pairKeep(ctx,chapter+1,album);return;}
          if(choice===3){
            sentences=true; triple=false; size=2; board=0;deal();
          }else{
            duel=true;race.start(choice+1);
            preview=2;
            ctx.setPrompt({say:T.pairs,es:T.pairs,en:choice===2?"Pass on a miss • Mío to steal":"Beat the rival • Mío to steal"});
          }
          return;
        }
        if(!flips&&!duel&&!palace&&!sentences&&p.x>=195&&p.x<389&&p.y>=178&&p.y<245){
          menu=true;return;
        }
        if(duel&&p.x>=375&&p.x<=552&&p.y>=178&&p.y<245){race.claim();return}
        if(album.open()){
          const old=pace();
          album.click(p.x,p.y,!flips);
          if(old!==pace() && preview>0)preview*=pace()/old;
          return;
        }
        if(p.x>=390&&p.x<=552&&p.y>=178&&p.y<245&&!house.busy()){
          album.show();return;
        }
        if(!palace&&!duel&&!sentences&&!flips&&p.x<192&&p.y>=174&&p.y<=248){
          palace=true;
          house.arrange(cards);
          preview=2.5*pace();
          ctx.setPrompt({say:T.pairs,es:T.pairs,en:"Find a set across rooms"});
          return;
        }
        if(palace){
          if(house.busy()||lock>0)return;
          if(p.y>=882){
            house.go(Math.max(0,Math.min(2,Math.floor((p.x-8)/234))));
            return;
          }
        }
        if (!palace && !sentences && (!duel || !race.computer()) && rank < 2 && cards.length <= 9 && p.y >= 802 && p.y <= 898 && p.x >= 182 && p.x <= 538 && !flips) {
          duel = !duel;race.start(duel?3:0);
          ctx.sfx("flip");
          return;
        }
        if (p.y < 244 && p.y > 180 && p.x > 552 && eyes > 0) {
          eyes--;
          preview = 1.6;
          return;
        }
        for (const c of cards) if (p.x > c.x && p.x < c.x + W && p.y > c.y && p.y < c.y + H){
          if(!palace)return flip(c);
          if(c.room!==house.room())continue;
          if(c.done||preview>0){ctx.say(c.w.es);return}
          return house.approach(c);
        }
      },
      hint() {
        if(trial)return trial.hint();
        if(daily)return daily.hint();
        if(keep)return keep.hint();
        if(menu||race.auto()||album.open())return;
        const c = first ?? cards.find((x) => !x.done && x.open === 0);
        if (!c) return;
        cards.filter((x) => x.w.id === c.w.id).forEach((x) => (x.flash = 1.4));
      },
      dbg: () => ({lobby:lobby&&{streak:lobby.streak,result:lobby.result},trial:trial?.dbg(),daily:daily?.dbg(),keep:keep?.dbg(),menu,sentences,race:race.dbg(),album:album.dbg(),palace,house:house.dbg(),triple, listening: listening?.w.id, board, run, loot, ice,light,dark:dark(),shifts,scouts,shuffleIn,preview, slide, lock, flips, duel,
        cards: cards.map(a=>({lamp:a===lamp,walker:a===walker,flash:a.flash,stolen:a.stolen,retry:a.retry,face:a.face.es,room:a.room,x:a.x+95,y:a.y+75,id:a.w.id,kind:a.sound?"sound":a.pic?"picture":"word",es:a.w.es,done:a.done,hazard:a.hazard,open:a.open})) }),
      solve() {
        if(lobby)lobby=undefined;
        if(trial)return trial.solve();
        if(daily)return daily.solve();
        if(keep)return keep.solve();
        menu=false;album.close();
        if (lock > 0 || preview>0 || house.busy()) return;
        if (first) {
          const m = cards.find((x) => x !== first && x !== second && x.w.id === first!.w.id && !x.done);
          if (m) palace?house.approach(m):flip(m);
          return;
        }
        const c = first ?? cards.find((x) => !x.done && x.open === 0);
        if (c) palace?house.approach(c):flip(c);
      },
    };
  },
});

/* 13 ─ CONECTA: drag a line from each word to its picture ──────────────── */
export const conecta: GameDef = mission({
  id: "conecta",
  mechanic: "drag-match",
  name: { es: "Conecta y Aprende", en: "Connect & Learn" },
  icon: "🔗",
  howto: {
    es: "Conecta palabras y dibujos. Ilumina el tablero sin cruzar cables.",
    en: "Connect words to pictures. Light every tile without crossing wires.",
  },
  goal: 12,
  theme: "meadow",
  make(ctx) {
    const chapter = stageIndex(ctx), rank = tier(ctx),
      size = [5,6,5,6,7,6,7,8,7,8][chapter],
      unit = 640 / size,
      N = size * size;
    const X = (i: number) => 40 + ((i % size) + 0.5) * unit,
      Y = (i: number) => 260 + (Math.floor(i / size) + 0.5) * unit;
    const cell = (x: number, y: number) =>
      x < 40 || x >= 680 || y < 260 || y >= 900
        ? -1
        : Math.floor((x - 40) / unit) + size * Math.floor((y - 260) / unit);
    const power = ["#29e3c4", "#ffae46", "#87bcff", "#fc86d5"];
    let lightning = 0,
      struck = false,
      chargedLine = -1,
      backup = false,
      stormWins = 0;
    let rail = 0,
      decoy = -1,
      repair = false;
    const tint = power.slice();
    const widths = [10, 10, 10, 10];
    let rd: Round,
      route: number[][] = [],
      paths: number[][] = [],
      live = -1,
      night = 0,
      freeze = 0,
      bonus = 0,
      board = 0,
      wait = 0,
      cut = false;
    const barriers = new Set<number>(),
      valves = new Map<number, number>();
    let surge = 0,
      load = 0,
      count = 0;
    const ends = new Int16Array(N),
      owner = new Int16Array(N),
      paid = new Uint8Array(4);
    const last = (a: number[]) => a[a.length - 1];
    function start() {
      rd = ctx.round(board >= 2 ? 5 : 4, { speak: false });
      ctx.setPrompt({ say: T.match, es: T.match, en: "Light every tile" });
      ends.fill(-1);
      owner.fill(-1);
      paid.fill(0);
      cut = false;
      night = 0;
      live = -1;
      board++;
      const order = [];
      for (let i = 0; i < N; i++) {
        const row = Math.floor(i / size),
          col = row % 2 ? size - 1 - (i % size) : i % size;
        const tile=(board+chapter)%2 ? row * size + col : col * size + row;
        order.push(chapter%3===2?N-1-tile:tile);
      }
      barriers.clear();
      valves.clear();
      load = count = surge = 0;
      if (board % 3 === 0) order.reverse();
      if (board % 3 === 2)
        for (let k = 0; k < N; k++) order[k] = Math.floor(order[k] / size) * size + size - 1 - (order[k] % size);
      if (board > 1) {
        barriers.add(order.shift()!);
        barriers.add(order.pop()!);
        for (const j of barriers) owner[j] = -2;
      }
      repair = board % 3 === 1 && board > 1;
      decoy = rd.options.length > 4 ? (barriers.values().next().value ?? -1) : -1;
      rail = 3;
      lightning = 17 - rank * 2 - chapter % 3 * 2;
      struck = false;
      chargedLine = -1;
      paths = [];
      route = [];
      for (let i = 0; i < 4; i++) {
        const a = order.slice(Math.floor((i * order.length) / 4), Math.floor(((i + 1) * order.length) / 4));
        if (board >= 3 && a.length > 3) valves.set(a[2], a[1]);
        const w = rd.options[i];
        tint[i] = w.cat ? power[w.cat.charCodeAt(0) % 4] : power[i];
        widths[i] = Math.min(20, 6 + w.es.length * 1.4);
        route.push(a);
        paths.push([]);
        ends[a[0]] = i;
        ends[last(a)] = i + 4;
      }
    }
    ctx.goal = Math.max(28, Math.ceil(ctx.goal / 4) * 4);
    start();
    ctx.manualEnd = true;
    onSurge(ctx, () => {
      freeze = 12;
      night = 0;
    });
    function clear(i: number) {
      for (const j of paths[i]) {
        owner[j] = -1;
        count--;
      }
      paths[i].length = 0;
    }
    function trace(j: number) {
      if (j >= 0 && live >= 0 && j === decoy) {
        const k = last(paths[live]);
        if (Math.abs((j % size) - (k % size)) + Math.abs(Math.floor(j / size) - Math.floor(k / size)) === 1) {
          ctx.answer(false, X(j), Y(j), rd.options[live]);
          night += 0.08;
          clear(live);
          live = -1;
        }
        return;
      }
      if (j < 0 || live < 0 || owner[j] === -2) return;
      const i = live,
        p = paths[i],
        k = last(p);
      if (j === k) return;
      if (owner[j] === i) {
        night = Math.min(0.94, night + 0.025);
        while (last(p) !== j) {
          owner[p.pop()!] = -1;
          count--;
        }
        cut = true;
        return;
      }
      if (Math.abs((j % size) - (k % size)) + Math.abs(Math.floor(j / size) - Math.floor(k / size)) !== 1) return;
      if (owner[j] >= 0) return;
      if (valves.has(j) && valves.get(j) !== k) {
        ctx.fx.popup(X(j), Y(j), "entrada", "#ffc444");
        return;
      }
      if (ends[j] >= 0 && ends[j] !== i + 4) {
        if (ends[j] >= 4) {
          ctx.answer(false, X(j), Y(j), rd.options[i]);
          clear(i);
          live = -1;
          cut = true;
        }
        return;
      }
      p.push(j);
      owner[j] = i;
      count++;
      if (ends[j] === i + 4) {
        if (!paid[i]) {
          if (++load === 3 && !cut) {
            freeze = 4;
            bonus++;
            ctx.extraCoins++;
            ctx.fx.popup(360, 545, "¡cadena!", "#fdc45c");
          }
          if (load >= 4 && surge > 0 && cut) night += 0.12;
          surge = 2;
          ctx.answer(true, X(j), Y(j), rd.options[i]);
          paid[i] = 1;
          night = Math.max(0, night - 0.12);
        }
        live = -1;
        if (owner.indexOf(-1) < 0 && paths.every((q, h) => last(q) === last(route[h]))) {
          if (!cut && lightning > 0) {
            backup = true;
            stormWins++;
            ctx.fx.burst(360, 430, "#55eaff", 40);
          }
          if (!cut) {
            bonus += 3;
            ctx.extraCoins += 3;
            ctx.fx.popup(360, 520, "¡cadena! +3", "#fff");
          }
          wait = 1.25;
          ctx.fx.confetti(720);
        }
      }
    }
    function begin(j: number) {
      if (j < 0 || wait > 0) return;
      const i = ends[j];
      if (i >= 0 && i < 4) {
        if (live >= 0 && live !== i) clear(live);
        if (paths[i].length) {
          cut = true;
          night = Math.min(0.94, night + 0.055);
        }
        clear(i);
        live = i;
        paths[i].push(j);
        owner[j] = i;
        count++;
        ctx.say(rd.options[i].es);
      } else trace(j);
    }
    return {
      update(dt) {
        if (wait > 0) {
          if ((wait -= dt) <= 0) {
            if (ctx.progress >= ctx.goal) ctx.finish(true);
            else start();
          }
          return;
        }
        if (rank > 0 && !count && !repair && freeze <= 0 && (rail -= dt) <= 0) {
          // Shift the shared boundary by a cell while preserving a complete solution.
          rail = 3;
          const left = route[0],
            right = route[1];
          ends[last(left)] = ends[right[0]] = -1;
          if (left.length <= right.length) left.push(right.shift()!);
          else right.unshift(left.pop()!);
          ends[last(left)] = 4;
          ends[right[0]] = 1;
          if (board >= 3) {
            valves.clear();
            for (const a of route) valves.set(a[2], a[1]);
          }
          ctx.sfx("tick");
        }
        if (!struck && freeze <= 0 && board > 1) {
          lightning -= dt;
          if (lightning < 3 && chargedLine < 0) chargedLine = paths.findIndex((q, i) => q.length > 1 && paid[i] === 1);
          if (lightning <= 0 && live < 0 && chargedLine >= 0) {
            struck = true;
            const tip = route[chargedLine][0];
            ctx.fx.burst(X(tip), Y(tip), "#f8dc59", 28);
            ctx.sfx("tick");
            if (backup) {
              backup = false;
              ctx.fx.popup(360, 467, "escudo", "#9bfffa");
            } else {
              clear(chargedLine);
              cut = true;
              ctx.fx.popup(360, 467, "¡repara!", "#ffd043");
            }
            chargedLine = -1;
          }
        }
        surge -= dt;
        if ((freeze -= dt) <= 0) night += dt / (50 + rank * 5);
        if (night >= 1) {
          night = 0;
          ctx.hurt(360, 490);
        }
      },
      draw(g) {
        g.fillStyle = "#0b162e";
        g.fillRect(0, 0, 720, 1000);
        horizon(g, ctx);
        txt(
          g,
          wait > 0
            ? "¡luz!"
            : owner.includes(-1)
              ? "Luz   " + count + " / " + (N - barriers.size) + "    +" + bonus
              : "conecta",
          360,
          221,
          { size: 26, color: "#b2ffed" },
        );
        for (let j = 0; j < N; j++) {
          const x = X(j),
            y = Y(j),
            e = ends[j];
          g.fillStyle = owner[j] >= 0 ? "#244960" : night > j / N ? "#101b31" : "#203256";
          rr(g, x - unit / 2 + 2, y - unit / 2 + 2, unit - 4, unit - 4, 11);
          g.fill();
          if (j === decoy) {
            g.fillStyle = "#b3c2d7";
            rr(g, x - unit * 0.46, y - unit * 0.46, unit * 0.92, unit * 0.92, 14);
            g.fill();
            const w = rd.options[4];
            ctx.item(g, w, w.emoji ? "w2p" : "w2e", x, y, unit * 0.59);
            continue;
          }
          if (owner[j] === -2) {
            g.fillStyle = "#748392";
            g.fillRect(x - 25, y - 26, 50, 48);
            g.fillStyle = "#0e2134";
            g.fillRect(x - 11, y, 22, 22);
            continue;
          }
          if (valves.has(j)) {
            const d = j - valves.get(j)!;
            txt(g, d === 1 ? "→" : d === -1 ? "←" : d > 0 ? "↓" : "↑", x, y, { size: 32, color: "#f4dd7b" });
          }
          if (e >= 0) {
            g.fillStyle = e < 4 ? "#ffdc8c" : "#e2f4ff";
            rr(g, x - unit * 0.46, y - unit * 0.46, unit * 0.92, unit * 0.92, 14);
            g.fill();
            const w = rd.options[e % 4];
            ctx.item(g, w, e < 4 ? "p2w" : w.emoji ? "w2p" : "w2e", x, y, unit * 0.59);
          }
        }
        for (let i = 0; i < 4; i++) {
          const a = ctx.hintOn || freeze > 0 ? route[i] : paths[i];
          if (repair && !paths[i].length && !ctx.hintOn && freeze <= 0) {
            const wire = route[i];
            g.strokeStyle = i < 2 ? "#fc754d" : "#466c84";
            g.lineWidth = 6;
            g.beginPath();
            for (let h = 1; h < wire.length - 1; h++) {
              if (i < 2 && h === Math.floor(wire.length / 2)) g.moveTo(X(wire[h]), Y(wire[h]));
              else g.lineTo(X(wire[h]), Y(wire[h]));
            }
            g.stroke();
          }
          g.strokeStyle = chargedLine === i && Math.sin(ctx.t * 13) > 0 ? "#ff6c39" : tint[i];
          g.lineWidth = widths[i];
          g.lineJoin = "round";
          g.beginPath();
          for (let h = 0; h < a.length; h++) {
            const j = a[h];
            g.lineTo(X(j), Y(j) + (ends[j] >= 0 ? unit * 0.37 : 0));
          }
          g.stroke();
        }
        if (!struck && board > 1 && wait <= 0 && !repair)
          txt(
            g,
            lightning < 3
              ? "¡rayo!"
              : (backup ? "escudo ◆  " : "") + "tormenta  " + Math.ceil(lightning) + "  ·  " + stormWins,
            360,
            966,
            { size: 23, color: "#ffe675" },
          );
        if (repair && wait <= 0) txt(g, "repara", 360, 965, { size: 24, color: "#ffde97" });
        if (load === 3 && surge > 0 && cut) txt(g, "¡sobrecarga!", 360, 914, { size: 22, color: "#ff9e35" });
        g.fillStyle = "#fc784d";
        g.fillRect(40, 928, night * 640, 10);
        g.fillStyle = "#53baff35";
        for (let b = 0; b < size; b++)
          g.fillRect(40 + b * unit, 900 - night * 640 + Math.sin(ctx.t * 3 + b) * 4, unit, night * 640);
      },
      down(p) {
        begin(cell(p.x, p.y));
      },
      move(p) {
        if (ctx.ptr.down && live >= 0) {
          const j = cell(p.x, p.y),
            k = last(paths[live]);
          if (j >= 0 && j !== k && (j % size === k % size || Math.floor(j / size) === Math.floor(k / size))) {
            const inc = (j % size === k % size ? size : 1) * Math.sign(j - k);
            for (let h = k + inc; h !== j + inc && live >= 0; h += inc) {
              trace(h);
              if (live >= 0 && last(paths[live]) !== h) break;
            }
          }
        }
      },
      up(p) {
        trace(cell(p.x, p.y));
      },
      hint() {
        freeze = 6;
      },
      solve() {
        if (wait > 0) return;
        if (live < 0) {
          const i = paths.findIndex((a, k) => last(a) !== last(route[k]));
          if (i >= 0) begin(route[i][0]);
          else if (owner.includes(-1)) for (let k = 0; k < 4; k++) clear(k);
        } else trace(route[live][paths[live].length]);
      },
    };
  },
});

/* 14 ─ DELETREA: build the heard word from scrambled letters ────────────── */
export const deletrea: GameDef = mission({
  id: "deletrea",
  mechanic: "spell",
  name: { es: "Deletrea la Palabra", en: "Spell the Word" },
  icon: "🔤",
  howto: { es: "Escucha la palabra. Toca las letras en orden.", en: "Listen to the word. Tap the letters in order." },
  goal: 8,
  theme: "castle",
  make(ctx) {
    const scenery = setPiece("deletrea");
    type Tile = { ch: string; x: number; y: number; used: boolean; shake: number };
    let rd!: Round,
      word: string[] = [],
      filled = 0,
      tiles: Tile[] = [],
      wr = 0,
      wait = 0,
      reveal = false;
    const chapter = stageIndex(ctx), rank = tier(ctx);
    const suit = uniform();
    let relay = false,
      mimic: Tile | undefined,
      mx = 0,
      my = 0,
      flooded = false,
      glow = false,
      finalRoom = false;
    const vowel = (ch: string) => "aeiouáéíóúü".includes(ch);
    let falling = 0,
      quake = 0,
      wind = 0,
      pure = 0,
      traps = 0;
    const grades = ["bronce", "plata", "oro"];
    let boostJump = 0,
      leap = false,
      flame = 0,
      trap = 0,
      light = 0;
    let runner = 66,
      feet = 852,
      target: Tile | undefined,
      cargo: Tile | undefined,
      travel = 0,
      from = 66,
      floor = 852,
      stone = 0,
      veil = 0,
      boost = 0,
      relics = 0,
      guard = 0;
    onSurge(ctx, () => {
      boost = 7;
      stone = 0;
    });
    function move(x: Tile) {
      target = x;
      travel = 0;
      from = runner;
      floor = feet;
    }

    const pool = ctx.pool(),
      short = pool.filter((w) => !w.es.includes(" ") && w.es.length <= 8 && w.es.length >= 3);
    const eligible = short.length ? short : pool;
    let cooling = 0;
    const spawn = () => {
      rd = ctx.round(1, { mode: "p2w", from: eligible });
      mimic = undefined;
      traps = 0;
      falling = 0;
      quake = 0;
      finalRoom = ctx.progress === ctx.goal - 1;
      word = Array.from(rd.target.es.replace(/\s/g, ""));
      trap = 0;
      flame = 0;
      light = 0;
      stone = 0;
      runner = 66;
      feet = 852;
      guard = 0;
      const keys = word.slice();
      for (let i = 0; i < [0,1,2,1,3,2,3,4,3,5][chapter] && keys.length < 10; i++) keys.push("rstln"[(i+chapter)%5]);
      filled = 0;
      wr = 0;
      reveal = false;
      const per = Math.min(keys.length, Math.max(5, Math.ceil(keys.length / 3))),
        rows = Math.ceil(word.length / per);
      tiles = shuffle(keys.map((ch, i) => ({ ch, i }))).map((o, k) => {
        const row = Math.floor(k / per),
          inRow = Math.min(per, keys.length - row * per),
          col = k % per;
        return {
          ch: o.ch,
          x: 360 + (col - (inRow - 1) / 2) * Math.min(112, 676 / per),
          y: 640 + row * 182,
          used: false,
          shake: 0,
        };
      });
      void rows;
    };
    spawn();
    const tap = (t: Tile) => {
      if (ctx.over || cooling > 0 || wait > 0 || t.used || reveal) return;
      if (t.ch === word[filled]) {
        stone = Math.max(0, stone - 0.025);
        cooling = 0.1;
        t.used = true;
        filled++;
        ctx.sfx("pop");
        if (filled >= word.length) {
          const clean = wr === 0 && traps === 0;
          pure = clean ? pure + 1 : 0;
          const grade = clean ? (stone < 0.6 ? 2 : 1) : 0;
          if (clean) {
            boost = 3;
            ctx.extraCoins += grade;
            ctx.fx.burst(360, 394, "#ffd345", 40);
            ctx.fx.popup(360, 405, "¡perfecto! " + grades[grade] + " ×" + pure, "#fdf78a");
          }
          wind = rd.target.es.includes("viento") ? 9 : 0;
          if (rd.target.es.includes("fuego")) boost = 9;
          if (rd.target.es.includes("llave")) {
            ctx.extraCoins += 4;
            ctx.fx.confetti(720);
          }
          flooded = rd.target.es.includes("agua");
          glow = rd.target.es.includes("luz");
          if (guard > 0) {
            ctx.extraCoins += 2;
            ctx.fx.burst(61 + stone * 508, 830, "#fff2a2", 24);
          }
          ctx.say(rd.target.es);
          ctx.answer(true, 360, 520);
          if (stone < 0.55) {
            relics++;
            ctx.extraCoins++;
            ctx.fx.popup(360, 445, "tesoro +1", "#ffd03c");
          }
          wait = 1.1;
        }
      } else {
        guard = 3;
        mimic = t;
        mx = 360;
        my = 548;
        stone = 0.1;
        t.shake = 0.4;
        wr++;
        ctx.sfx("bad");
        ctx.answer(false, t.x, t.y);
        cooling = 0.6;
      }
    };
    return {
      update(dt) {
        cooling -= dt;
        guard -= dt;
        if (mimic) {
          const u = 3 - guard;
          if (u < 0.55) {
            mx = 360 + ((mimic.x - 360) * u) / 0.55;
            my = 548 + ((mimic.y - 548) * u) / 0.55 - 155 * Math.sin(u * 5.71);
          } else {
            mx += (runner - mx) * dt * 2;
            my += (feet - my) * dt * 2;
          }
          if (guard <= 0) mimic = undefined;
        }
        light -= dt;
        boostJump -= dt;
        wind -= dt;
        if (finalRoom && wait <= 0 && boost <= 0) {
          falling += dt;
          if (falling >= 2.5) {
            if (!target && Math.abs(runner - quake) < 62 && light <= 0) {
              traps++;
              ctx.hurt(runner, feet - 55);
            }
            ctx.fx.burst(quake, 855, "#ff6b28", 35);
            falling = 0;
          } else if (falling < 0.8) quake = runner;
        }
        if (wait <= 0 && boost <= 0) {
          trap += dt;
          if (trap >= 3.8) {
            trap = 0;
            flame = (flame + 1) % tiles.length;
            ctx.sfx("tick");
          }
        }
        veil -= dt;
        boost -= dt;
        if (wait <= 0 && boost <= 0) {
          stone += (dt * (guard > 0 ? 1.6 : 1)) / (18 - rank * 2 - chapter % 3);
          if (stone >= 1) {
            traps++;
            ctx.hurt(runner, feet - 50);
            stone = 0;
            guard = 0;
          }
          if (rank > 0 && veil <= 0 && stone > 0.3 && stone < 0.34) {
            veil = 5;
            ctx.sfx("tick");
          }
        }
        if (target) {
          const u = (travel = Math.min(
            1,
            travel + dt * (boost > 0 || wind > 0 ? 4 : flooded ? 2.1 : cargo ? 2.55 : 3.3),
          ));
          runner = from + ((cargo ? 360 : target.x) - from) * u;
          feet =
            floor +
            ((cargo ? 548 : target.y + 33) - floor) * u -
            Math.sin(u * Math.PI) * (cargo ? 70 : leap ? 235 : 142);
          if (u >= 1) {
            if (!cargo && tiles[flame] === target && trap >= 2.65 && trap < 3.72 && !leap && boost <= 0) {
              ctx.hurt(runner, feet - 40);
              target = undefined;
              trap = 0;
              return;
            }
            if (cargo) {
              const tile = cargo;
              cargo = target = undefined;
              tap(tile);
            } else {
              cargo = target;
              move(cargo);
              ctx.sfx("flip");
            }
          }
        }
        for (const t of tiles) t.shake = Math.max(0, t.shake - dt);
        if (wait > 0) {
          wait -= dt;
          if (wait <= 0 && !ctx.over) spawn();
        }
      },
      draw(g) {
        scenery(g, ctx.t);
        horizon(g, ctx);
        card(g, 210, 215, 300, 230, { fill: "#ffffff", fill2: "#e8efff", r: 40 });
        ctx.item(g, rd.target, rd.target.emoji ? "w2p" : "w2e", 360, 330, 142);
        g.fillStyle = "#291832";
        g.fillRect(0, 898, 720, 102);
        g.fillStyle = flooded ? "#09bcde" : "#ff6228";
        for (let i = 0; i < 24; i++) {
          const h = 20 + stone * 49 + 14 * Math.sin(i * 3 + ctx.t * 6);
          g.fillRect(30 * i, 998 - h, 31, h);
        }
        if (finalRoom && falling > 0.8 && wait <= 0 && boost <= 0) {
          const ty = 232 + Math.min(1, Math.max(0, (falling - 1.65) / 0.85)) * 618;
          g.fillStyle = "#ff502233";
          g.fillRect(quake - 45, 235, 90, 645);
          card(g, quake - 38, ty, 76, 68, { fill: "#d98f50", fill2: "#683429", r: 12 });
          txt(g, "¡roca!", quake, ty + 32, { size: 19, color: "#fff" });
        }
        if (relay || (!ctx.progress && !filled))
          txt(g, relay ? (vowel(word[filled] || "") ? "1 · vocal" : "2 · consonante") : "2P · relevo", 109, 310, {
            size: 22,
            color: "#fff",
            stroke: "#182437",
            sw: 4,
          });
        if (mimic) txt(g, "↓ basura", 108, 408, { size: 25, color: "#ffb974", stroke: "#331d21", sw: 5 });
        if (finalRoom) {
          for (let side = -1; side <= 1; side += 2) {
            const x = 360 + 228 * side;
            card(g, x - 54, 214, 108, 165, { fill: "#c89770", fill2: "#724533", r: 15 });
            g.fillStyle = "#ff512d";
            g.fillRect(x - 30, 248, 60, 18);
            g.strokeStyle = "#422631";
            g.lineWidth = 4;
            g.beginPath();
            g.moveTo(x, 265);
            for (let j = 0; j < filled; j++) g.lineTo(x + (j % 2 ? 20 : -20), 272 + (95 * (j + 1)) / word.length);
            g.stroke();
          }
        }
        const bx = 38 + 640 * stone;
        g.fillStyle = "#331d21";
        g.beginPath();
        g.arc(bx, 924, 35, 0, 6.29);
        g.fill();
        g.save();
        g.translate(bx, 924);
        g.rotate(stone * 26);
        g.strokeStyle = "#e1aa6d";
        g.lineWidth = 7;
        g.strokeRect(-18, -18, 36, 36);
        g.restore();
        txt(g, guard > 0 ? "¡guardián!" : "¡corre!  ×" + relics, 360, 470, {
          size: 26,
          color: "#ffdb75",
          stroke: "#291832",
          sw: 6,
        });
        for (let i = 0; i < word.length; i++) {
          g.fillStyle = "#b88058";
          g.fillRect(222 + (i * 266) / word.length, 209, 12, 166 * (1 - filled / word.length));
        }

        g.strokeStyle = "#32d6c5";
        g.lineWidth = 10;
        g.beginPath();
        g.arc(360, 332, 101, -1.57, (6.28 * filled) / word.length - 1.57);
        g.stroke();
        const gap = 5,
          sw = Math.min(76, 690 / word.length - gap),
          tot = word.length * (sw + gap) - gap;
        word.forEach((ch, i) => {
          const x = 360 - tot / 2 + i * (sw + gap);
          card(g, x, 500, sw, 92, {
            fill: i < filled ? "#d6f5dc" : "#ffffff",
            fill2: i < filled ? "#8fdca0" : "#dbe5f7",
            r: 18,
            shadow: 4,
          });
          if (i < filled)
            txt(g, ch, x + sw / 2, 548, { size: Math.min(58, sw), color: reveal ? "#c0392b" : "#1f6b3a" });
        });
        const next = tiles.find((t) => !t.used && t.ch === word[filled]);
        g.strokeStyle = "#bc8746";
        g.lineWidth = 7;
        g.beginPath();
        g.moveTo(0, 622);
        g.quadraticCurveTo(360, cargo ? 777 : 702, 720, 622);
        g.stroke();
        for (const t of tiles) {
          g.fillStyle = "#5b3631";
          g.fillRect(t.x - 50, t.y + 44, 100, 19);
          g.fillStyle = "#ce8654";
          g.fillRect(t.x - 50, t.y + 44, 100, 6);
          if (t.used || t === cargo) continue;
          const sx = t.shake > 0 ? Math.sin(t.shake * 60) * 8 : 0;
          card(g, t.x - 46 + sx, t.y - 46, 92, 92, {
            fill: "#ffe9a8",
            fill2: "#ffc94d",
            r: 22,
            glow: ctx.hintOn && t === next ? "#ffd93d" : undefined,
          });
          if (tiles[flame] === t && trap > 1.8 && boost <= 0) {
            g.fillStyle = trap < 2.65 ? "#ffdc68" : "#ff6325";
            g.fillRect(t.x - 45, t.y + 35, 90, 9);
            txt(g, trap < 2.65 ? "¡calor!" : "¡fuego!", t.x, t.y - 58, {
              size: 21,
              color: "#fff",
              stroke: "#792321",
              sw: 5,
            });
          }
          if (glow || Math.abs(runner - t.x) < 108 || veil < 4 || ctx.hintOn || light > 0)
            txt(g, t.ch, t.x + sx, t.y + 3, { size: 60, color: "#5a3a00" });
        }
        txt(g, boostJump <= 0 ? "↑ salto" : "↑ " + Math.ceil(boostJump), 613, 361, {
          size: 26,
          color: "#fff",
          stroke: "#192342",
          sw: 5,
        });
        if (mimic) {
          const hop = Math.abs(Math.sin(ctx.t * 15)) * 10;
          card(g, mx - 28, my - 63 - hop, 56, 54, { fill: "#ff8760", fill2: "#bc3437", r: 9 });
          txt(g, mimic.ch, mx, my - 35 - hop, { size: 33, color: "#fff" });
          g.fillStyle = "#48242f";
          g.fillRect(mx - 20, my - 11 - hop, 11, 10 + hop);
          g.fillRect(mx + 10, my - 11 - hop, 11, 18 - hop);
        }
        if (guard > 0) person(g, 61 + stone * 508, 875, 0.85, suit, ctx.t * 6, { walk: 1, face: 1 });
        person(g, runner, feet, 0.65, suit, ctx.t * 3, { walk: target ? 1 : 0, face: runner < from ? -1 : 1 });
        if (cargo) txt(g, cargo.ch, runner, feet - 96, { size: 38, color: "#ffea8a", stroke: "#2d1520", sw: 7 });
      },
      down(p) {
        if (p.x < 190 && p.y < 360 && !ctx.progress && !filled && !target) {
          relay = !relay;
          ctx.sfx("flip");
          return;
        }
        if (mimic && p.x < 190 && p.y > 365 && p.y < 460) {
          mimic = undefined;
          guard = 0;
          ctx.extraCoins++;
          ctx.fx.popup(108, 408, "+1", "#ffe790");
          ctx.sfx("pop");
          return;
        }
        if (p.y < 470 && p.x > 507 && boostJump <= 0) {
          leap = true;
          light = 3;
          boostJump = 4;
          ctx.sfx("jump");
          return;
        }
        if (target || cooling > 0 || wait > 0) return;
        leap = light > 0;
        const t = tiles.find((q) => !q.used && Math.abs(p.x - q.x) < 46 && Math.abs(p.y - q.y) < 46);
        if (t) move(t);
      },
      solve() {
        const t = tiles.find((x) => !x.used && x.ch === word[filled]);
        if (!target && t === tiles[flame] && trap > 2.15 && light <= 0 && boost <= 0) return;
        return !target && t && cooling <= 0 && !reveal && wait <= 0 ? { x: t.x, y: t.y } : undefined;
      },
    };
  },
});

/* 15 ─ BANDEJAS: sort each word into the right basket ───────────────────── */
export const bandejas: GameDef = mission({
  id: "bandejas",
  mechanic: "sort-bins",
  name: { es: "Ordena el Mercado", en: "Sort the Market" },
  icon: "🧺",
  howto: {
    es: "Lleva cada pedido al cliente antes de que se acabe su paciencia.",
    en: "Drag each order to its customer before patience runs out.",
  },
  goal: 10,
  theme: "sunset",
  make(ctx) {
    const scenery = setPiece("bandejas");
    const chapter = stageIndex(ctx), rank = tier(ctx),
      timer = [0, 0, 0],
      suit = uniform();
    ctx.goal = Math.max(ctx.goal, 18);
    let speed = 1,
      counter = 0,
      blocked = -1,
      day = 0;
    let festival = 0,
      sorter = 0,
      satisfied = 0,
      sale = 0;
    let inspector = false,
      perfect = true,
      offer = -1,
      bargain = 0,
      conveyor = -1;
    let wave: Round,
      hot = 0,
      chain = 0,
      cash = 0,
      freeze = 0,
      held = -1,
      arm = 0,
      served = -1,
      elapsed = 0,
      receipt = 0;
    const order = [0, 1, 2],
      qty = [1, 1, 1],
      x = [0, 0, 0],
      y = [0, 0, 0],
      age = [0, 0, 0];
    function placeTray(j: number) {
      const k = order[j];
      x[j] = k === 1 ? 360 - 223 * Math.sin(elapsed * 0.65)
        : (k === 0 ? 175 : 545) + 77 * Math.sin(elapsed);
      y[j] = k === 1 ? 820 : 606;
    }
    function deal() {
      day++;
      inspector = ctx.goal - ctx.progress <= 3;
      if (inspector) {
        blocked = -1;
        perfect = true;
      }
      offer = inspector || day % 2 ? -1 : 1;
      bargain = 0;
      conveyor = -1;
      blocked = !inspector && (day + chapter) % 3 === 0 ? (1 + chapter) % 3 : -1;
      wave = ctx.round(3, { speak: false });
      order.splice(0, 3, ...shuffle([0, 1, 2]));
      for (let i = 0; i < 3; i++) {
        placeTray(i);
        qty[i] =
          i >= ctx.goal - ctx.progress ? 0 : inspector ? 1 : Math.min(4, 1 + (i === (1+chapter)%3 ? rank : 0) + ((i + day + chapter) % 3));
        timer[i] = 1;
        age[i] = 0;
      }
      ctx.say(wave.options[0].es);
    }
    deal();
    onSurge(ctx, () => {
      freeze = 9;
      timer.fill(1);
      age.fill(0);
    });
    function serve(i: number) {
      const j = held;
      held = -1;
      if (j < 0 || i < 0 || i > 2 || !qty[i] || !qty[j]) return;
      if (i === blocked) {
        blocked = -1;
        ctx.fx.burst(360, 380, "#ffb142", 26);
        ctx.sfx("pop");
        return;
      }
      if (i !== j) {
        perfect = false;
        conveyor = -1;
        chain = 0;
        timer[i] = 1;
        ctx.answer(false, 120 + i * 240, 355, wave.options[i]);
        arm = 0.5;
        return;
      }
      if (age[j] > 1) {
        perfect = false;
        conveyor = -1;
        ctx.hurt(x[j], y[j]);
        age[j] = 0;
        chain = 0;
        return;
      }
      age[j] = 0;
      served = i;
      arm = 0.76 / speed;
      receipt = (timer[i] > 0.5 ? 3 : 1) * (hot > 0 ? 2 : 1) * (chain >= 4 ? 2 : 1);
      timer[i] = 1;
      if (i === offer) {
        receipt += bargain || 3;
        offer = -1;
      }
      if (sale > 0) receipt *= 3;
      cash += receipt;
      counter += receipt;
      if (--qty[i] === 0) {
        conveyor = -1;
        chain++;
        satisfied++;
        if (chain % 5 === 0) {
          sale = 6;
          ctx.sfx("win");
          ctx.fx.burst(360, 360, "#ffca37", 48);
          ctx.fx.popup(360, 540, "¡oferta! ×3", "#ffe47b");
        }
        if (inspector && perfect && !qty.some(Boolean)) {
          ctx.extraCoins += 5;
          ctx.fx.confetti(720);
          ctx.fx.popup(360, 515, "¡perfecto! +5", "#ffdc57");
        }
        ctx.answer(true, 120 + i * 240, 385, wave.options[i]);
        ctx.extraCoins += Math.floor(receipt / 3);
        if (chain % 4 === 0) freeze = 4;
      } else ctx.sfx("good");
    }
    return {
      update(dt) {
        if (arm > 0) {
          if ((arm -= dt) <= 0) {
            served = -1;
            if (!qty.some(Boolean) && ctx.progress < ctx.goal) deal();
          }
          return;
        }
        if (conveyor >= 0 && qty[conveyor]) {
          held = conveyor;
          serve(conveyor);
          return;
        }
        sale -= dt;
        if (sorter > 0 && held < 0 && (sorter -= dt) <= 0) {
          const j = qty.findIndex((n, h) => n > 0 && age[h] < 1);
          if (j >= 0) {
            held = j;
            serve(j);
            sorter = 3;
          }
        }
        if (inspector) festival += dt;
        elapsed += dt;
        hot = elapsed % 35 > 20 ? 1 : 0;
        freeze -= dt;
        for (let j = 0; j < 3; j++)
          if (qty[j]) {
            if (freeze <= 0) {
              age[j] += dt / (22 - rank * 3);
              if (age[j] > 1.1) age[j] = 0;
              timer[j] -= (dt * (inspector ? 2 : hot ? 1.5 : 1)) / (27 - rank * 3);
              if (timer[j] <= 0) {
                perfect = false;
                chain = 0;
                timer.fill(1);
                age.fill(0);
                ctx.hurt(120 + j * 240, 390);
                break;
              }
            }
            if (j !== held && (freeze <= 0 || !y[j])) {
              placeTray(j);
            }
          }
      },
      draw(g) {
        scenery(g, ctx.t);
        horizon(g, ctx);
        for (let i = 0; i < 12; i++) {
          g.fillStyle = i % 2 ? "#fff4d7" : "#d44a36";
          g.fillRect(i * 60, 188, 60, 61);
        }
        txt(
          g,
          (inspector ? "inspección" : hot ? "¡hora pico! ×2" : freeze > 0 ? "hielo" : "mercado") +
            "   " +
            cash +
            "   " +
            (cash >= 36 ? "★★★" : cash >= 20 ? "★★" : "★") +
            "   ×" +
            chain,
          360,
          219,
          { size: 24, color: "#fff", stroke: "#452231", sw: 6 },
        );
        for (let i = 0; i < 3; i++) {
          const X = 120 + i * 240;
          if (qty[i]) {
            person(g, X, 490, 0.86, suit, ctx.t, { walk: 0 });
            card(g, X - 105, 260, 210, 125, { fill: "#fff", fill2: "#ffddae", r: 20 });
            ctx.item(g, wave.options[i], "p2w", X, 310, 82);
            if(ctx.hintOn&&held===i) {g.strokeStyle="#72ffae";g.lineWidth=9;g.strokeRect(X-104,259,208,128)}
            txt(g, "×" + qty[i], X, 363, { size: 22, color: "#503321" });
            g.fillStyle = timer[i] < 0.3 ? "#ff4f55" : "#21ce98";
            g.fillRect(X - 95, 385, 190 * timer[i], 9);
          }
          if (served === i) txt(g, "+" + receipt, X, 414, { size: 42, color: "#ffdb62", stroke: "#34163d", sw: 6 });
        }
        if (inspector) {
          for (let i = 0; i < Math.min(10, satisfied); i++) {
            person(g, 37 + 71 * i, 508, 0.38, suit, festival * 6 + i, { walk: 1, face: i % 2 ? 1 : -1 });
          }
        }
        if (offer >= 0 && blocked < 0) {
          card(g, 256, 412, 208, 76, { fill: "#154c54", fill2: "#14303f", r: 16 });
          txt(g, bargain ? "cinco +5" : "tres → cinco", 360, 450, { size: 25, color: "#ffe46b" });
        }
        if (held >= 0 && qty[held] > 1) {
          txt(g, "↖ izquierda", 118, 460, { size: 27, color: "#fff", stroke: "#1c3341", sw: 6 });
          txt(g, "derecha ↗", 600, 460, { size: 27, color: "#fff", stroke: "#1c3341", sw: 6 });
        }
        if (blocked >= 0) {
          card(g, 25+blocked*240, 319, 190, 130, { fill: "#8e533b", fill2: "#532735", r: 15 });
          txt(g, "¡quita!", 120+blocked*240, 385, { size: 26, color: "#fff" });
        }
        if (sale > 0)
          txt(g, "×3  " + Math.ceil(sale), 360, 502, { size: 26, color: "#fff687", stroke: "#4b2930", sw: 5 });
        txt(
          g,
          "$" +
            counter +
            "   " +
            (speed === 1 ? "brazo · 15" : sorter > 0 ? "auto ✓" : "auto · 18") +
            "        hielo · 9",
          360,
          953,
          {
            size: 25,
            color: "#fff",
            stroke: "#152541",
            sw: 6,
          },
        );
        for (let i = 0; i < 2; i++) {
          card(g, 8, 510 + i * 215, 704, 190, { fill: "#384965", fill2: "#101825", r: 28 });
          for (let j = 0; j < 10; j++) {
            g.fillStyle = "#64859a";
            g.fillRect(22 + j * 67 + ((elapsed * 105) % 42) * (1 - 2 * i) + 22 * i, 538 + i * 215, 5, 135);
          }
        }
        for (let j = 0; j < 3; j++)
          if (qty[j]) {
            const w = wave.options[j];
            card(g, x[j] - 87, y[j] - 79, 174, 158, { fill: "#fff", fill2: age[j] > 1 ? "#ff6758" : "#fac884", r: 22 });
            ctx.item(g, w, w.emoji ? "w2p" : "w2e", x[j], y[j] - 12, 84, { hl: ctx.hintOn ? 1 : 0 });
            txt(g, age[j] > 1 ? "podrido" : age[j] > 0.6 ? "maduro" : "fresco", x[j], y[j] + 56, {
              size: 19,
              color: "#351c2b",
            });
          }
      },
      down(p) {
        if (arm > 0) return;
        if (p.y >= 914) {
          if (p.x < 360 && speed > 1 && !sorter && counter >= 18) {
            sorter = 3;
            counter -= 18;
            ctx.sfx("win");
            return;
          }
          if (p.x < 360 && counter >= 15 && speed === 1) {
            speed = 1.35;
            counter -= 15;
            ctx.sfx("good");
          } else if (p.x >= 360 && counter >= 9) {
            freeze = 8;
            counter -= 9;
            ctx.sfx("good");
          }
          return;
        }
        if (offer >= 0 && !bargain && p.x > 256 && p.x < 464 && p.y > 412 && p.y < 488 && blocked < 0) {
          bargain = 5;
          timer[offer] *= 0.55;
          ctx.sfx("tick");
          return;
        }
        if (p.y < 505) {
          const i = Math.floor(p.x / 240);
          if (i === blocked) {
            blocked = -1;
            ctx.sfx("pop");
          } else if (held >= 0) serve(i);
          else if (qty[i]) ctx.say(wave.options[i].es);
          return;
        }
        for (let i = 0; i < 3; i++)
          if (qty[i] && Math.abs(x[i] - p.x) < 92 && Math.abs(y[i] - p.y) < 84) {
            held = i;
            ctx.sfx("flip");
            break;
          }
      },
      move(p) {
        if (held >= 0) {
          x[held] = p.x;
          y[held] = p.y;
        }
      },
      up(p) {
        if (p.y < 505) {
          const lane = Math.floor(p.x / 240);
          if (held === lane && lane !== 1 && p.y >= 405 && qty[lane] > 1) conveyor = lane;
          serve(lane);
        } else held = -1;
      },
      solve() {
        if (arm > 0) return;
        if (blocked >= 0) return { x: 120+blocked*240, y: 380 };
        const i = qty.findIndex((n) => n > 0);
        if (i >= 0) return { x: x[i], y: y[i], to: { x: 120 + i * 240, y: 340 } };
      },
    };
  },
});

export { simon } from "./chimes";

/* 17 ─ FRASES: put the words of a sentence in order ──────────────────────── */
export const frases: GameDef = mission({
  id: "frases",
  mechanic: "sentence-builder",
  name: { es: "Arma la Frase", en: "Build the Sentence" },
  icon: "💬",
  howto: { es: "Escucha la frase. Toca las palabras en orden.", en: "Listen to the sentence. Tap the words in order." },
  goal: 8,
  theme: "meadow",
  make(ctx) {
    return rescue(ctx, PHRASES.map(p => ({ ...p, emoji: "", cat: "phrase" })));
  },
});

export { piedras } from "./rapids";

void clamp;
