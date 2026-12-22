import { temple } from "./temple";
import {townGrid} from "./townGrid";
import {pairTrial,counts} from "./pairTrial";
import {pairDay,dailyLobby} from "./pairDay";
import {pairKeep} from "./pairKeep";
import {pairRival,pairMenu} from "./pairRival";
import {pairAlbum} from "./pairAlbum";
import { drawPairRoom, pairRoomBoard, pairRooms } from "./pairRooms";
import {memoryHouse} from "./palace";
import { rescue } from "./rescue";
import { horizon } from "./horizons";
import { setPiece } from "./scenery";
import { stageIndex, mission, onSurge, tier } from "./review";
import { T } from "../spoken";
import { pilgrimLook, card, clamp, shuffle, txt } from "../draw";
import type { GameDef, Session } from "../engine";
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
    const room = pairRooms[chapter];
    let W = 190, H = 150, favorPaid = false, favorFlash = 0, nextReplay = 0;
    let roomBoard: ReturnType<typeof pairRoomBoard> | undefined;
    const cueWord = (text: string) => {
      // Card selections wait behind any in-flight recording instead of
      // replacing another tapped card in the radio's pending slot.
      (ctx.say as (text: string, completed: () => void) => void)(text, () => {});
    };
    let triple = chapter >= 6, size = triple ? 3 : 2;
    let listening: Cd | null = null, second: Cd | null = null, slide = 0, reveal = 0;
    const house=memoryHouse<Cd>(ctx,chapter,uniform());
    let palace=false;
    const race=pairRival<Cd>(ctx,size);
    let trial:ReturnType<typeof pairTrial>|undefined;
    let daily:ReturnType<typeof pairDay>|undefined,lobby:ReturnType<typeof dailyLobby>|undefined;
    const canvas = (ctx as Session).engine?.canvas;
    // Wait for a completed tap. Opening on pointer down can put a dialog
    // control under the same touch when the screen is in landscape.
    function shareClick(event: MouseEvent) {
      if (!lobby || !canvas) return;
      const box = canvas.getBoundingClientRect();
      const x = (event.clientX - box.left) * 720 / box.width;
      const y = (event.clientY - box.top) * 1000 / box.height;
      if (x >= 58 && x <= 662 && y >= 684 && y < 769) lobby.shareScore();
    }
    canvas?.addEventListener("click", shareClick);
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
    function placeRoom() {
      roomBoard = solo() ? pairRoomBoard(room, cards.length, board, rank < 2 && cards.length <= 9) : undefined;
      W = roomBoard?.width ?? 190;
      H = roomBoard?.height ?? 150;
      for (let i = 0; i < cards.length; i++) {
        const slot = roomBoard?.positions[i];
        cards[i].x = slot?.x ?? 40 + (i % 3) * 215;
        cards[i].y = slot?.y ?? 292 + Math.floor(i / 3) * 164;
      }
    }
    function claimFavor(a: Cd, b: Cd, middle: Cd | null) {
      const seal = roomBoard?.seal;
      if (!seal || !solo() || favorPaid ||
          !((a.x === seal.x && a.y === seal.y) || (b.x === seal.x && b.y === seal.y) ||
            (middle?.x === seal.x && middle.y === seal.y))) return;
      favorPaid = true;
      favorFlash = 3;
      const favor = room.favor;
      ctx.extraCoins += favor.coins ?? 0;
      eyes += favor.look ?? 0;
      ice = Math.max(ice, favor.freeze ?? 0);
      treasureTime += favor.treasure ?? 0;
      rival = Math.max(0, rival - (favor.relief ?? 0));
      light = Math.max(light, favor.light ?? 0);
      let scout = favor.scout ?? 0;
      for (const tile of cards) {
        if (scout <= 0) break;
        if (tile.done || tile === a || tile === b || tile === middle) continue;
        tile.flash = Math.max(tile.flash, 4);
        scout--;
      }
      ctx.fx.burst(seal.x + W / 2, seal.y + H / 2, room.crest, 62);
      ctx.fx.popup(360, 895, favor.name, room.crest);
      ctx.sfx("win");
    }
    function deal() {
      board++;
      race.reset();
      initialFlips=flips;
      favorPaid = false;
      favorFlash = 0;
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
        x: 0,
        y: 0,
        open: 0,
        done: false,
        flash: 0,
      }));
      placeRoom();
      lamp=cards.find(c=>c.w.id===treasure&&!c.sound);
      walker=cards.find(c=>c.w.id!==treasure&&!c.sound);
      darkIn=7; light=0; shifts=0;
      if(palace)house.arrange(cards);
    }
    deal();
    const near = (a:Cd,b:Cd)=>a.room===b.room && Math.abs(a.x-b.x)+Math.abs(a.y-b.y)<=(palace?310:Math.max(W+25,H+15));
    const flip = (c: Cd) => {
      if (menu || race.auto() || ctx.over || slide > 0 || c.done) return;
      if (c.sound && (preview > 0 || c === first || c === second)) {
        if (ctx.t >= nextReplay) {
          nextReplay = ctx.t + 0.7;
          cueWord(c.w.es);
        }
        return;
      }
      if (preview > 0 || lock > 0 || c.open > 0 || c === first || c === second) return;
      if(solo()&&lamp===c&&dark()){
        light=3;
        ctx.fx.burst(c.x+W/2,c.y+H/2,"#ffe095",32);
        for(const q of cards)if(!q.done&&q!==c&&near(q,c))q.flash=2;
        ctx.fx.popup(360,260,T.pairLantern,"#fff1ac");
      }
      if (c.hazard === 1) {
        c.hazard = 0;
        ctx.fx.burst(c.x + W / 2, c.y + H / 2, "#91eafd", 22);
        ctx.sfx("tick");
        return;
      }
      if (c.sound && c !== listening) {
        listening = c;
        race.see(cards.indexOf(c),c.w.id);
        c.flash = 3;
        cueWord(c.w.es);
        lock = .48;
        return;
      }
      listening = null;
      if (c.hazard === 2) {
        for (const a of cards) if (a.room===c.room && a !== c && !a.done && Math.abs(a.x - c.x) + Math.abs(a.y - c.y) < 225) a.flash = 1.3;
        ctx.fx.burst(c.x + W / 2, c.y + H / 2, "#ff8222", 25);
      }
      if (c.hazard === 3) ice = Math.max(ice,7);
      c.hazard = 0;
      flips++;
      race.see(cards.indexOf(c),c.w.id);
      c.open = 0.5;
      if (!palace && rank && flips % 3 === 0) shuffleIn = Math.min(shuffleIn, 1.6);
      ctx.sfx("flip");
      if(!sentences && !c.sound)cueWord(c.w.es);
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
        if(sentences)cueWord(c.w.es);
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
          ctx.fx.burst(c.x+W/2,c.y+H/2,"#6cfff1",36);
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
          if (scout) {scout.flash = 2;scouts++;ctx.fx.burst(scout.x+W/2,scout.y+H/2,"#ffe064",18);}
          ctx.extraCoins++;
          ctx.fx.burst(a.x+W/2,a.y+H/2,"#ffd267",22);
        }
        if(palace)house.light();
        claimFavor(a,c,middle);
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
      panelOpen: () => menu || !!lobby || album.open(),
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
        favorFlash = Math.max(0,favorFlash-dt);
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
        if(solo() && roomBoard)drawPairRoom(g,room);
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
        if(solo() && roomBoard){
          card(g,102,918,516,46,{fill:room.wall,border:room.trim,r:11});
          txt(g,favorFlash>0?room.favor.name:room.name,360,941,{size:22,color:room.crest});
        }
        for (const c of cards) {
          if (palace && (c.room!==house.room()||c.done))continue;
          const up = preview > 0 || c.done || c.open > 0.5 || c.flash > 0;
          g.save();
          const t = c.done ? 0 : slide * slide * (3 - 2 * slide);
          g.translate(c.x + W / 2 + t*(c.slideX-c.x), c.y + H / 2 + t*(c.slideY-c.y));
          const k = c.done ? 1 : c.open > 0 && c.open < 1 ? Math.abs(Math.cos(c.open * Math.PI)) : 1;
          g.scale(Math.max(0.05, k), 1);
          if (mist > 0 && (palace?c.y>=449:c.y===(roomBoard?.mistY??456)) && !c.done && !ctx.hintOn && !c.open && preview <= 0 && !c.flash) {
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
              txt(g,c === listening ? "Tap to keep" : "Escucha",0,H/2-20,{size:22,color:"#18435d"});
            } else ctx.item(g, c.face, !sentences && c.pic ? (c.w.emoji ? "w2p" : "w2e") : "p2w", 0, 0, Math.min(H-42,W-43,c.w.emoji && c.pic ? 99:81));
          } else {
            card(g, -W / 2, -H / 2, W, H, album.design());
            if(dark()){g.fillStyle="#080e29a6";g.fillRect(-W/2+8,-H/2+8,W-16,H-16)}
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
            if(c===walker)txt(g,"↔",c.x+W-29,c.y+24,{size:29,color:"#65fff3",stroke:"#112039",sw:4});
            if(c===lamp){
              card(g,c.x+W-82,c.y+6,77,35,{fill:dark()?"#fff8ae":"#fdc150",r:13,glow:dark()?"#ffcd40":undefined});
              txt(g,T.pairLantern,c.x+W-44,c.y+24,{size:19,color:"#361832"});
            }
          }
          if(roomBoard && !favorPaid && !slide && !c.done && c.x===roomBoard.seal.x && c.y===roomBoard.seal.y){
            g.strokeStyle=room.crest;
            g.lineWidth=3;
            g.strokeRect(c.x+2,c.y+2,W-4,H-4);
            txt(g,"✦",c.x+W/2,c.y+20,{size:23,color:room.crest,stroke:"#261f35",sw:4});
          }
          if(c.retry && !c.done){
            g.lineWidth=4;
            g.strokeStyle="#ffd272";
            g.strokeRect(c.x-2,c.y-2,W+4,H+4);
          }
          if (c.hazard > 0 && !up) txt(g, signs[c.hazard], c.x + W / 2, c.y + H - 17, { size: 19, color: "#fff" });
        }
        if(duel)race.hud(g,cards);
      },
      down(p) {
        if(lobby){
          if(p.y>=888){lobby.closeScore();lobby=undefined;return}
          if(p.x<58||p.x>662)return;
          if(p.y>=565&&p.y<=664){
            daily=pairDay(ctx,phrases,album,lobby.day);
            lobby.closeScore();lobby=undefined;menu=false;
          }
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
            duel=true;placeRoom();race.start(choice+1);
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
          placeRoom();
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
          duel = !duel;placeRoom();race.start(duel?3:0);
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
          if(c.done||preview>0){cueWord(c.w.es);return}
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
      destroy() {
        canvas?.removeEventListener("click", shareClick);
        lobby?.closeScore();
      },
      dbg: () => ({lobby:lobby&&{streak:lobby.streak,result:lobby.result},trial:trial?.dbg(),daily:daily?.dbg(),keep:keep?.dbg(),menu,sentences,race:race.dbg(),album:album.dbg(),palace,house:house.dbg(),triple, listening: listening?.w.id, board, sector:room.name, seal:roomBoard?.seal, favorPaid, eyes, cardWidth:W, cardHeight:H, run, loot, ice,light,dark:dark(),shifts,scouts,shuffleIn,preview, slide, lock, flips, duel,
        cards: cards.map(a=>({lamp:a===lamp,walker:a===walker,flash:a.flash,stolen:a.stolen,retry:a.retry,face:a.face.es,room:a.room,x:a.x+W/2,y:a.y+H/2,id:a.w.id,kind:a.sound?"sound":a.pic?"picture":"word",es:a.w.es,done:a.done,hazard:a.hazard,open:a.open})) }),
      solve() {
        if(lobby){lobby.closeScore();lobby=undefined;}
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
  make(ctx) {return townGrid(ctx,uniform());},
});

/* 14 ─ DELETREA: build the heard word from scrambled letters ────────────── */
export const deletrea: GameDef = mission({
  id: "deletrea",
  mechanic: "spell",
  name: { es: "Deletrea la Palabra", en: "Spell the Word" },
  icon: "🔤",
  howto: { es: T.templeSpell, en: "Pick up a letter, carry it to the door, then escape the temple." },
  goal: 8,
  theme: "castle",
  make(ctx) { return temple(ctx,uniform()); },
});

export { bandejas } from "./bandejas";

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
