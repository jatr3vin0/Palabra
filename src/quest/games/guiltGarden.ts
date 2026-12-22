import { clamp } from "../draw";
import type { GameCtx, Pt } from "../engine";
import type { Word } from "../words";
import { arenaWords } from "./arenaWords";
import { glass, line, oval, ring, slab, type G } from "./field";
import { wordCards } from "./wordCards";

export const gardenOrders = [
  "Clear the named root and split the armored chain through the middle",
  "Free the named key, break its escort and reach the bunker",
  "Clear the toxic root, attack the open head and escape through the gate",
] as const;

export type GardenKit = { barrier: number; rapid: boolean };
type Result = "none" | "guard" | "hurt" | "wrong" | "root" | "split" | "key" | "cut" | "exit" | "strike";
type Ray = Pt & { live: boolean; side: boolean; vx: number };
type Chain = { body: Int16Array; n: number; dir: number; up: boolean; drop: number; hue: string };
type Pest = Pt & { live: boolean; vx: number; born: number; base: number; scorp: boolean };

const cols=13, cells=cols*13;
const column=(cell:number)=>48+52*(cell%cols);
const row=(cell:number)=>263+51*Math.floor(cell/cols);
const gardenTop=739, floor=935;
const ice="#a4ffe4", honey="#ffdc96", ember="#ff806c";
const grove=[
 ["#222537","#363755","#171d38","#9171a8"],
 ["#2d3545","#324b53","#1d2c47","#81bbb7"],
 ["#372637","#522940","#261a35","#e98288"],
] as const;

function label(g:G,text:string,x:number,y:number,size:number,ink=ice,width=635) {
  g.textAlign="center";g.textBaseline="middle";g.font="800 "+size+"px system-ui";g.fillStyle=ink;
  g.fillText(text,x,y,width);
}
function makeSkin(kind:number) {
  if(typeof document==="undefined")return;
  const img=document.createElement("canvas");
  img.width=100;img.height=100;
  const g=img.getContext("2d");
  if(!g)return;
  const shade=g.createLinearGradient(11,8,85,97);
  shade.addColorStop(0,kind?"#eae4ff":"#fff1b7");
  shade.addColorStop(.38,kind?"#a275c8":"#df9d72");
  shade.addColorStop(.68,kind?"#544b8b":"#9f4c59");
  shade.addColorStop(1,"#2e234a");
  g.beginPath();g.moveTo(51,5);g.lineTo(85,21);g.lineTo(95,55);g.lineTo(75,85);
  g.lineTo(42,94);g.lineTo(11,76);g.lineTo(4,46);g.lineTo(22,17);g.closePath();
  g.fillStyle=shade;g.fill();g.strokeStyle="#ddbea9";g.lineWidth=3;g.stroke();
  oval(g,40,34,22,13,"#fff4d54d");
  line(g,20,51,40,69,"#241a3d",8);
  line(g,56,71,81,53,"#37254c",7);
  line(g,61,15,82,27,"#fff0c1",4);
  return img;
}

export function guiltGarden(c:GameCtx) {
  const words=arenaWords(c), options:Word[]=[], cards=wordCards(c);
  const caps=new Uint8Array(cells), poison=new Uint8Array(cells);
  const chains=Array.from({length:9},(_,i):Chain=>({body:new Int16Array(12),n:0,dir:1,up:false,drop:0,hue:i===0?honey:ice}));
  const rays=Array.from({length:44},():Ray=>({x:0,y:0,live:false,side:false,vx:0}));
  const swarm=Array.from({length:7},():Pest=>({x:0,y:0,live:false,vx:0,born:0,base:0,scorp:false}));
  const shells=[makeSkin(0),makeSkin(1)], player={x:360,y:875}, target={...player}, mark={...player};
  const gate={x:612,y:907}, bunker={x:108,y:900}, key={x:0,y:0};
  const rootX=[159,560],rootY=708, roots=[2,2];
  let phase=0,time=0,order=0,calledAt=0,heardAt=0,call=false,heard=false,named=0,decoy=1;
  let routed=false,splitting=false,keyState=0,opening=false,went=false,injury=0,glow=0,rootHint=0;
  let shootAt=0,crawlAt=0,pestAt=0,step=0,armor=0,stock=0,frenzy=0,pulse=0,drag=false;
  let steeringTouch=-1, clearTouch=-1;
  let charges=0,cuts=0,branches=0,errors=0,poisonTurns=0,headHP=0,plant=0;
  let reroute=0,got=0,spends=0,leaveAt=0;
  let loaded:GardenKit|undefined;
  const word=()=>options[named].es;
  const side=()=>named%2;
  const ready=()=>heard&&time-heardAt>=.43||time-calledAt>=1.73;
  const shieldOpen=()=>time%3.36<1.88;
  const hasBodies=()=>chains.some(h=>h.n>0);
  function where(x:number,y:number){mark.x=x;mark.y=y;}
  function announce(){
    order++;calledAt=time;call=true;heard=false;
    c.setPrompt({say:word(),sub:phase===1?"Busca la raíz de la llave":"Despeja la raíz anunciada"});
  }
  function choose(x:number,y:number){target.x=clamp(x,39,681);target.y=clamp(y,gardenTop,floor);}
  function seed(id:number,col:number,level:number,n:number,dir:number) {
    const chain=chains[id];
    chain.n=n;chain.dir=dir;chain.up=false;chain.drop=0;
    for(let j=0;j<n;j++)chain.body[j]=level*cols+col-j*dir;
  }
  function reset(stage:number,index:number,earned:boolean) {
    phase=stage;
    const n=words.deal(options,Math.max(0,index-stage));
    named=stage%n;decoy=(named+1)%n;
    time=glow=rootHint=step=shootAt=reroute=plant=pulse=leaveAt=0;
    routed=splitting=opening=went=false; keyState=0;
    crawlAt=.59;pestAt=3.3;injury=2.05;direct(false);
    player.x=360;player.y=884;choose(360,884);roots[0]=roots[1]=2;
    headHP=stage===2?6:0;
    if(!phase){armor=Math.min(2,(loaded?.barrier??0)+(earned?1:0));frenzy=loaded?.rapid?4.5:0;stock=0;}
    else frenzy=0;
    for(const ray of rays)ray.live=false;
    for(const p of swarm)p.live=false;
    for(const h of chains)h.n=0;
    caps.fill(0);poison.fill(0);
    for(let j=1;j<=7;j++)for(let i=1;i<=11;i++) {
      const active=stage===0?(j%2===0&&(i===3||i===9||i===6)&&j!==6)
        :stage===1?(j===2||j===5)&&Math.abs(i-6)>1&&i%3!==1
        :Math.abs(i-6)===Math.max(1,5-j);
      if(active)caps[j*cols+i]=2;
      if(active&&stage===2&&(i+j)%3===0)poison[j*cols+i]=1;
    }
    if(!phase) seed(0,7,0,7,1);
    else if(phase===1){seed(0,9,0,5,1);seed(1,3,2,4,-1);}
    else seed(0,9,0,5,1);
    announce();
  }
  function direct(value:boolean){drag=value;}
  function hurt(x:number,y:number,wrong=false):Result {
    if(!wrong&&injury>0)return "none";
    where(x,y);injury=1.55;
    if(!wrong&&armor){armor--;return "guard";}
    if(wrong){errors++;reroute=time+.68;roots[0]=roots[1]=2;announce();}
    return wrong?"wrong":"hurt";
  }
  function shoot(x:number,y:number,sideRay=false,vx=0) {
    for(const p of rays) if(!p.live) {
      p.live=true;p.x=x;p.y=y;p.side=sideRay;p.vx=vx;
      return;
    }
  }
  function pest() {
    for(const p of swarm)if(!p.live){
      p.live=true;p.scorp=phase===2&&step%3!==0&&!opening;
      p.vx=(step%2===0?1:-1)*(p.scorp?263:259+phase*38);
      p.x=p.vx>0?-39:759;p.born=time;
      p.base=p.scorp?499:790+(step%3)*43;p.y=p.base;
      return;
    }
  }
  function crawl() {
    for(const h of chains)if(h.n) {
      const head=h.body[0], r=Math.floor(head/cols), col=head%cols;
      const forward=head+h.dir;
      if(r>=10)h.up=true;
      if(r<=3)h.up=false;
      const outside=col+h.dir<0||col+h.dir>=cols;
      const wall=!outside&&caps[forward]>0;
      if(wall&&poison[forward]&&!h.up){h.drop=3;poisonTurns++;}
      if(phase===2&&step%4===0&&!h.up){h.drop=Math.max(2,h.drop);poisonTurns++;}
      if((outside||wall)&&!h.drop)h.drop=1;
      let dest=forward;
      if(h.drop>0){
        h.dir*=-1;
        dest=head+(h.up?-cols:cols);
        h.drop--;
      }
      for(let i=h.n-1;i>0;i--)h.body[i]=h.body[i-1];
      h.body[0]=clamp(dest,0,cells-1);
    }
  }
  function cut(h:Chain,n:number):Result {
    const cell=h.body[n];
    const last=h.n-1;
    where(column(cell),row(cell));
    if(phase===2){
      if(n!==0||!shieldOpen()||time<glow)return "none";
      headHP--;glow=time+.23;cuts++;
      if(headHP===0){
        h.n=0;opening=true;leaveAt=time;
        c.setPrompt({say:word(),sub:"Cruza la puerta del jardín"});
        return "exit";
      }
      if(h.n>1) h.n--;
      return "cut";
    }
    if(!phase&&!splitting&&(n===0||n===last))return "none";
    if(n>0&&n<last){
      const next=chains.find(a=>a.n===0);
      if(next){
        next.n=last-n;next.dir=-h.dir;next.up=h.up;next.drop=2;
        for(let k=0;k<next.n;k++)next.body[k]=h.body[n+k+1];
        h.n=n;h.drop=1;splitting=true;branches++;
        caps[cell]=1;cuts++;
        return "split";
      }
    }
    for(let k=n;k<last;k++)h.body[k]=h.body[k+1];
    h.n--;caps[cell]=1;cuts++;
    return "cut";
  }
  function rootHit(ray:Ray):Result {
    if(ray.side||reroute>time) return "none";
    const i=Math.abs(ray.x-rootX[0])<49 ? 0 : Math.abs(ray.x-rootX[1])<49 ? 1 : -1;
    if(i<0)return "none";
    ray.live=false;
    if(!ready())return "none";
    if(--roots[i]>0)return "none";
    if(i!==side())return hurt(rootX[i],rootY,true);
    where(rootX[i],rootY);routed=true;charges++;injury=Math.max(injury,1.0);
    if(phase===1){
      keyState=1;key.x=rootX[i];key.y=646;
      c.setPrompt({say:word(),sub:"Recoge la llave"});
    } else {
      frenzy=time+(phase===0?8.5:5.5);
      c.setPrompt({say:word(),sub:phase===0?"Divide la cadena":"Ataca la cabeza abierta"});
    }
    return "root";
  }
  function vent() {
    if(!stock)return;
    stock--;spends++;pulse=time+.7;
    for(const p of swarm)p.live=false;
    poison.fill(0);injury=Math.max(injury,1.0);
    where(player.x,player.y);
    c.fx.burst(player.x,player.y,ice,56);
    c.fx.burst(player.x,player.y,honey,34);
    c.fx.popup(player.x,player.y-52,"GARDEN CLEARED",ice);
    c.sfx("jump");
  }
  function stepFrame(dt:number):Result {
    time+=dt;injury-=dt;
    let result:Result="none";
    const horizontal=+c.held("right")-(+c.held("left")), vertical=+c.held("down")-(+c.held("up"));
    const speed=time<frenzy?747:659;
    if(horizontal||vertical)choose(player.x+horizontal*75,player.y+vertical*75);
    const x=target.x-player.x,y=target.y-player.y,dist=Math.hypot(x,y);
    const stride=dist?Math.min(1,dt*speed/dist):0;
    player.x+=x*stride;player.y+=y*stride;
    if(time>=crawlAt&&hasBodies()){
      step++;crawl();
      crawlAt=time+(phase===0?.45:phase===1?.39:headHP<=2?.245:.345);
    }
    if(injury<=0) for(const chain of chains)for(let i=0;i<chain.n;i++){
      const cell=chain.body[i], x=column(cell), y=row(cell);
      if(Math.hypot(player.x-x,player.y-y)<41)return hurt(x,y);
    }
    if(time>=shootAt&&!opening){
      shootAt=time+(time<frenzy?.095:.146);
      shoot(player.x,player.y-19);
      if(time<frenzy){shoot(player.x-16,player.y-16,true,-74);shoot(player.x+16,player.y-16,true,74);}
    }
    if(time>=pestAt){
      pest();
      pestAt=time+(opening?1.45:phase===2?2.22:2.85);
    }
    for(const bug of swarm)if(bug.live){
      const old=bug.x;
      bug.x+=bug.vx*dt;
      bug.y=bug.base+Math.sin((time-bug.born)*4.4)*38;
      if(bug.x<-55||bug.x>775){bug.live=false;continue;}
      if(bug.scorp&&Math.floor((old-22)/52)!==Math.floor((bug.x-22)/52)){
        const col=Math.floor((bug.x-22)/52),r=Math.floor((bug.y-251)/51);
        const k=r*cols+col;
        if(col>=0&&col<13&&k>=0&&k<cells&&caps[k]){poison[k]=1;plant++;}
      }
      if(!bug.scorp&&Math.hypot(bug.x-player.x,bug.y-player.y)<43&&injury<=0)
        return hurt(bug.x,bug.y);
    }
    for(const p of rays)if(p.live){
      const old=p.y;
      p.y-=991*dt;p.x+=p.vx*dt;
      if(p.y<228||p.x<25||p.x>695){p.live=false;continue;}
      if(!routed&&old>=rootY-16&&p.y<=rootY+19){
        const hit=rootHit(p);
        if(hit!=="none")return hit;
      }
      if(!p.live)continue;
      for(const pest of swarm)if(pest.live&&Math.abs(p.x-pest.x)<28&&old>=pest.y-15&&p.y<=pest.y+19){
        p.live=false;pest.live=false;
        c.fx.burst(pest.x,pest.y,honey,26);c.sfx("pop");
        break;
      }
      if(!p.live)continue;
      const col=Math.round((p.x-48)/52), r=Math.round((p.y-263)/51), cell=r*cols+col;
      if(col>=0&&col<13&&r>=0&&r<13&&caps[cell]&&Math.abs(column(cell)-p.x)<22&&Math.abs(row(cell)-p.y)<18){
        caps[cell]--;
        if(!caps[cell]) {poison[cell]=0;c.fx.burst(column(cell),row(cell),honey,15);}
        p.live=false;
        continue;
      }
      if(!routed||p.side)continue;
      for(const h of chains){
        for(let i=0;i<h.n;i++){
          const cellId=h.body[i], yy=row(cellId),xx=column(cellId);
          if(Math.abs(xx-p.x)>24||old<yy-20||p.y>yy+18)continue;
          p.live=false;
          result=cut(h,i);
          break;
        }
        if(!p.live)break;
      }
      if(result!=="none")return result;
    }
    if(keyState===1){
      key.y=Math.min(903,key.y+173*dt);
      if(Math.hypot(key.x-player.x,key.y-player.y)<62){
        keyState=2;got++;armor=Math.min(3,armor+1);
        c.setPrompt({say:word(),sub:"Lleva la llave al búnker"});
        where(key.x,key.y);
        return "key";
      }
    }
    if(!phase&&routed&&!hasBodies()){where(360,507);return "strike";}
    if(phase===1&&keyState===2&&!hasBodies()&&Math.hypot(player.x-bunker.x,player.y-bunker.y)<57) {
      keyState=3;stock=1;armor=Math.min(3,armor+1);where(bunker.x,bunker.y);
      return "strike";
    }
    if(phase===2&&opening&&time-leaveAt>.75&&Math.hypot(player.x-gate.x,player.y-gate.y)<60){
      went=true;where(gate.x,gate.y);return "strike";
    }
    return "none";
  }

  function guide(){
    if(opening){choose(gate.x,gate.y);return;}
    if(!routed){choose(rootX[side()],826);return;}
    if(keyState===1){choose(key.x,Math.max(gardenTop,key.y));return;}
    if(keyState===2&&!hasBodies()){choose(bunker.x,bunker.y);return;}
    let aim=player.x, best=-Infinity;
    for(const h of chains)if(h.n){
      const first=phase===2?0:!phase&&!splitting?1:0;
      const last=phase===2?1:!phase&&!splitting?h.n-1:h.n;
      for(let i=first;i<last;i++){
        const cell=h.body[i],x=column(cell),y=row(cell);
        const score=y-Math.abs(x-player.x)*.41;
        if(score>best){best=score;aim=x;}
      }
    }
    let y=867;
    for(const p of swarm)if(p.live&&!p.scorp&&Math.abs(p.x-player.x)<199){
      y=p.base>=853?754:935;
      if(Math.abs(p.x+p.vx*.24-player.x)<97&&injury<=0&&stock&&phase===2)vent();
      break;
    }
    for(const h of chains)for(let i=0;i<h.n;i++){
      const cell=h.body[i], u=column(cell), v=row(cell);
      if(Math.abs(u-aim)<52&&Math.abs(v-y)<54){
        if(y===754) aim=clamp(u+(u>360?-77:77),50,670);
        else y=935;
      }
    }
    choose(aim,y);
  }

  function render(g:G,title:string,intro:boolean,done:boolean,reduced:boolean) {
    const [dark,earth,shade,light]=grove[phase], aspect=Math.max(1,g.canvas.width/(.72*g.canvas.height));
    const fit=1/aspect;
    g.fillStyle=dark;g.fillRect(0,0,720,1000);
    for(let j=0;j<13;j++){
      const y=row(j*cols);
      line(g,22,y+26,700,y+26,light+"44",2);
      for(let i=0;i<cols;i++){
        const x=column(i);
        if((i+j)%3===0)slab(g,x-22,y-24,44,48,earth+"89",6);
        if(j%3===0)line(g,x,y-21,x,y+20,light+"35",2);
      }
    }
    for(let i=0;i<caps.length;i++)if(caps[i]){
      const x=column(i),y=row(i),hot=poison[i]!==0;
      g.save();g.translate(x,y);g.scale(fit,1);
      oval(g,0,12,20,8,shade);
      slab(g,-8,-5,16,20,hot?"#9c7d81":"#97869e",5);
      oval(g,0,-9,23,13,hot?ember:light);
      oval(g,-8,-12,7,4,hot?honey:"#e8fcff");
      if(caps[i]===1)line(g,0,-22,4,-1,shade,4);
      if(hot) ring(g,0,0,27,ember,.7);
      g.restore();
    }
    if(!routed && ready()) for(let i=0;i<2;i++){
      const x=rootX[i], target=options[i===side()?named:decoy];
      g.save();g.translate(x,rootY);g.scale(fit,1);
      oval(g,0,8,54,40,earth);
      ring(g,0,0,47,time<rootHint&&i===side()?ice:light);
      if(phase===2) label(g,target.es,0,-9,26,honey,138);
      else cards(g,target,"w2p",0,-6,66,time<rootHint&&i===side()?1:0);
      for(let n=0;n<roots[i];n++)slab(g,-19+n*24,29,17,6,honey,2);
      g.restore();
    }
    if(phase===1){
      const ready=keyState===2&&!hasBodies();
      glass(g,bunker.x-63*fit,bunker.y-40,126*fit,83,ready?"#18495b":earth,15);
      if(ready)ring(g,bunker.x,bunker.y,62*fit,ice);
      label(g,ready?"BUNKER":"LOCKED",bunker.x,bunker.y,21,ready?ice:honey,123*fit);
    }
    if(opening){
      glass(g,gate.x-54*fit,gate.y-59,108*fit,108,"#376e67",12);
      ring(g,gate.x,gate.y,61*fit,ice);
      label(g,"EXIT",gate.x,gate.y,25,ice,116*fit);
    }
    if(phase===2&&chains[0].n&&!chains[0].up&&step%4===3) {
      const cell=chains[0].body[0], x=column(cell), y=row(cell);
      line(g,x,y+19,x,y+127,"#ff8a7099",9);
      for(let i=1;i<=3;i++) {
        const v=y+27*i;
        line(g,x-12,v-6,x,v+5,honey,4);
        line(g,x,v+5,x+12,v-6,honey,4);
      }
    }
    for(const h of chains)if(h.n){
      for(let i=h.n-1;i>=0;i--){
        const cell=h.body[i],x=column(cell),y=row(cell);
        const head=i===0, core=phase===2&&head, exposed=routed&&(!core||shieldOpen());
        const gap=!phase&&!splitting&&i>0&&i<h.n-1;
        const skin=shells[core||h!==chains[0]?1:0];
        const frameSize=core?81:head?66:51;
        g.save();g.translate(x,y);g.scale(fit,1);
        if(skin)g.drawImage(skin,-frameSize/2,-frameSize/2,frameSize,frameSize);
        else oval(g,0,2,frameSize/2,frameSize*.39,h.hue);
        if(gap) line(g,-9,-8,9,11,ice,5);
        if(head){
          const iris=exposed?"#fff4c4":"#f58580";
          oval(g,-13,-9,8,8,iris);oval(g,13,-9,8,8,iris);
          line(g,-14,12,0,20,honey,5);line(g,0,20,14,12,honey,5);
        }
        if(core){
          if(!exposed)ring(g,0,0,47,ember,.85);
          for(let n=0;n<headHP;n++)slab(g,-headHP*7+n*14,-50,12,6,exposed?ice:ember,1);
          if(time<glow)oval(g,0,1,36,30,"#fff4cd76");
        }
        g.restore();
      }
    }
    for(const p of swarm)if(p.live){
      g.save();g.translate(p.x,p.y);g.scale(fit,1);
      const wave=reduced?0:Math.sin(time*16+p.born)*8;
      for(let j=0;j<4;j++){
        const y=12+j*4;
        line(g,-13,y,-32-j*5,y+wave+15,ember,4);
        line(g,13,y,32+j*5,y-wave+15,ember,4);
      }
      oval(g,0,0,28,20,p.scorp?"#b26373":"#695b86");
      oval(g,5,-4,10,7,honey);
      if(p.scorp)line(g,18,-5,36,-32,ember,7);
      g.restore();
    }
    if(keyState===1||keyState===2){
      const x=keyState===1?key.x:player.x, y=keyState===1?key.y:player.y+29;
      line(g,x-30*fit,y,x+31*fit,y,honey,9);
      ring(g,x-26*fit,y,16*fit,honey);
      line(g,x+18*fit,y,x+18*fit,y+15,honey,6);
      line(g,x+32*fit,y,x+32*fit,y+11,ice,5);
    }
    for(const p of rays)if(p.live){
      line(g,p.x,p.y,p.x-p.vx*.018,p.y+23,p.side?honey:ice,p.side?4:7);
      oval(g,p.x,p.y,5*fit,8,"#fffdf4");
    }
    if(time<pulse){
      const r=64+(1-(pulse-time)/.7)*359;
      ring(g,player.x,player.y,r,ice,(pulse-time)/.7);
    }
    g.save();g.translate(player.x,player.y);g.scale(fit,1);
    line(g,-12,12,-23,32,honey,10);line(g,12,12,23,32,honey,10);
    g.beginPath();g.moveTo(0,-28);g.lineTo(31,17);g.lineTo(12,12);g.lineTo(0,24);g.lineTo(-12,12);g.lineTo(-31,17);g.closePath();
    g.fillStyle=ice;g.fill();
    g.strokeStyle="#4277b9";g.lineWidth=4;g.stroke();
    oval(g,0,-6,9,12,"#4969a4");
    if(armor||injury>0)ring(g,0,0,41,ice,.76);
    g.restore();
    slab(g,0,172,720,69,shade,0);
    label(g,title,360,193,27,honey);
    const cue=done?"¡Victoria!":opening?"Fly to the lower exit":!ready()?"Listen for the root"
      :!routed?"Root · "+word():phase===2?step%4===3?"Watch the marked drop":shieldOpen()?"Shoot the open head":"Evade the poison dive"
      :keyState===2?"Open the bunker":keyState===1?"Catch the falling key":!phase&&!splitting?"Shoot through the middle plates":"Clear the remaining chain";
    label(g,cue,360,224,22);
    if(stock){
      glass(g,546,945,156,49,"#2c6570",13);
      label(g,"Clear +"+stock,624,970,22);
    }
    if(intro){
      glass(g,45,416,630,135,shade,22);
      label(g,title,360,462,37,honey);
      label(g,gardenOrders[phase],360,514,21,ice,596);
    }
  }

  function down(p:Pt) {
    if(p.x>=540&&p.y>=945)vent();
    else {direct(true);choose(p.x,p.y);}
  }
  function cancel() {
    steeringTouch=clearTouch=-1;
    direct(false);
    choose(player.x,player.y);
  }

  function listen(canvas:HTMLCanvasElement|undefined,active:()=>boolean) {
    if(!canvas)return;
    const input={x:0,y:0};
    function locate(event:PointerEvent) {
      const box=canvas!.getBoundingClientRect();
      input.x=(event.clientX-box.left)*720/box.width;
      input.y=(event.clientY-box.top)*1000/box.height;
    }
    function press(event:PointerEvent) {
      if(event.pointerType!=="touch"||!active())return;
      locate(event);
      if(stock>0&&input.x>=540&&input.y>=945&&clearTouch<0){
        clearTouch=event.pointerId;
        vent();
      } else if(input.y>=705&&steeringTouch<0){
        steeringTouch=event.pointerId;
        choose(input.x,input.y);
      } else return;
      try {canvas!.setPointerCapture(event.pointerId);} catch {}
      event.preventDefault();
      event.stopImmediatePropagation();
    }
    function move(event:PointerEvent) {
      if(event.pointerId!==steeringTouch||!active())return;
      locate(event);
      choose(input.x,input.y);
      event.stopImmediatePropagation();
    }
    function release(event:PointerEvent) {
      if(event.pointerId===steeringTouch)steeringTouch=-1;
      else if(event.pointerId===clearTouch)clearTouch=-1;
      else return;
      event.stopImmediatePropagation();
    }
    canvas.addEventListener("pointerdown",press,true);
    canvas.addEventListener("pointermove",move,true);
    canvas.addEventListener("pointerup",release,true);
    canvas.addEventListener("pointercancel",release,true);
    canvas.addEventListener("lostpointercapture",release,true);
    return ()=>{
      cancel();
      canvas.removeEventListener("pointerdown",press,true);
      canvas.removeEventListener("pointermove",move,true);
      canvas.removeEventListener("pointerup",release,true);
      canvas.removeEventListener("pointercancel",release,true);
      canvas.removeEventListener("lostpointercapture",release,true);
    };
  }

  return {
    reset, step:stepFrame, guide, paint:render, down,listen, move:(p:Pt)=>{if(drag&&c.ptr.down)choose(p.x,p.y);},
    up:()=>direct(false), act:vent, cancel,
    word,mark:()=>mark,carry:(kit:GardenKit|undefined)=>{loaded=kit;},remember:words.remember,
    version:()=>order,takeCall:()=>{const next=call;call=false;return next;},
    acknowledge:(token:number)=>{if(token===order){heard=true;heardAt=time;}},
    hint:()=>{rootHint=time+4;announce();},
    debug:()=>({phase,time,word:word(),ready:ready(),heard,side:side(),x:player.x,y:player.y,
      roots:rootX.map((x,i)=>({x,y:rootY,hp:roots[i]})),heads:chains.filter(h=>h.n).map(h=>Array.from(h.body.subarray(0,h.n))),
      poisons:plant,charges,cuts,branches,errors,poisonTurns,headHP,armor,stock,got,spends,
      routed,splitting,keyState,key:{...key},opening,went,shieldOpen:shieldOpen(),gate:{...gate},bunker:{...bunker},
    }),
  };
}
