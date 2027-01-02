import {cityDuel,furnace} from "./cityDuel";
import {economy} from "./quality";
import * as T from "three";
import {sites as citySites} from "./city"
import {lightTrail} from "./lightTrail";
import {fieldView} from "./fieldView";
import { watchSpeed } from "../speed";
import { Game, boxX, boxZ } from "./game";
import { Actor, type Art } from "./load";
import { crate, effects, gate, vortex } from "./props";
import { at, startZ } from "./path";
import { putOnRoad, trail } from "./trail";
import { focusSeal } from "./relief";
import { clockEye, gateEye } from "./tower";
import {armLord,duel,powers} from "./apolion";
import { harborView } from "./harborView";
import { roadside } from "./companyView";
import {regions} from "./chapters"
import { crypt } from "./crypt";
import { breakable, tile, heading } from "./vault";
import { arms } from "./arms";
import {despair} from "./castleView";
import {ravineView} from "./ravineView";
import {trialCamera,trialItem} from "./trialView";
import { Pace } from "./quality";
import { glow, halo, pi, shade, clamp, valley } from "./valley";

// A cobalt rim separates the wings from the gate or the shadows of a vault.
// Staggered rows follow bind-space skin through the neck and wing motion.
// Reuse the existing draw, with no texture upload, extra lights or geometry.
const wyvernScales = `
  vec2 uvRow = vec2(skinPoint.x*25., skinPoint.y*32. + skinPoint.z*11.);
  uvRow.x += mod(floor(uvRow.y),2.)*.5;
  vec2 cell=fract(uvRow)-.5;
  float ridge = cell.y+.84*cell.x*cell.x;
  float plate=smoothstep(.21,.45,ridge)*(1.-smoothstep(.46,.51,ridge));
  float seam=smoothstep(.39,.50,ridge)+1.-smoothstep(-.48,-.31,ridge);
  float warm = smoothstep(-.018,.065,diffuseColor.r-diffuseColor.b);
  vec3 lacquer=mix(vec3(.44,.86,1.08),vec3(1.25,.58,.28),warm);
  outgoingLight *= lacquer*max(.50,1.-.38*seam-.18*cell.y);
  outgoingLight += (.09+.16*warm)*plate*mix(vec3(.21,.69,.98),vec3(1.,.64,.18),warm);
`;
function wingLight(body: T.Group, scales=false, dusk=false) {
  body.traverse((o) => {
    if (!(o instanceof T.Mesh)) return;
    o.material.fog = false;
    const plum=dusk&&o.material.name==="fur", silk=dusk&&o.material.name==="wings"
    if(dusk&&!scales)o.material.customProgramCacheKey=()=>"dusk"+o.material.name
    if(scales)o.material.customProgramCacheKey=()=>"wyvernScales";
    o.material.onBeforeCompile = (shader: T.WebGLProgramParametersWithUniforms) => {
      if(scales||silk||plum){
        shader.vertexShader="varying vec3 skinPoint;\n"+shader.vertexShader.replace("#include <begin_vertex>","#include <begin_vertex>\n skinPoint=position;");
        shader.fragmentShader="varying vec3 skinPoint;\n"+shader.fragmentShader;
      }
      shader.fragmentShader = shader.fragmentShader.replace(
        "#include <opaque_fragment>",
        `
        float edge=pow(1.-max(dot(normal,normalize(vViewPosition)),0.),3.);
        float blue=smoothstep(-.025,.04,diffuseColor.b-diffuseColor.r);
        outgoingLight*=mix(vec3(1.32,1.15,.96),vec3(.39,1.42,3.15),blue);
        ${scales?wyvernScales:""}
        ${scales&&dusk?`
          float sheen2=smoothstep(.22,.99,edge+.17*normal.y);
          outgoingLight=mix(outgoingLight,outgoingLight*vec3(.42,.73,1.69),1.-warm);
          outgoingLight+=sheen2*mix(vec3(.04,.48,.96),vec3(1.,.21,.01),warm);
          outgoingLight+=pow(max(0.,dot(normal,normalize(vec3(.4,1.,.57)))),16.)*vec3(.21,.18,.08);
        `:""}
        ${silk?`
          float sail=abs(skinPoint.x);
          float bar=smoothstep(.82,.99,sin(sail*17.+skinPoint.y*7.));
          vec3 pigment=mix(vec3(.022,.013,.12),vec3(.41,.03,.32),smoothstep(.18,1.2,sail));
          outgoingLight=pigment*(.76+normal.y*.28-.34*bar)+outgoingLight*.24;
          outgoingLight+=edge*vec3(.64,.12,.23);
        `:plum?`
          outgoingLight+=vec3(.048,.023,.132)*(.9+.43*normal.y);
          outgoingLight+=edge*vec3(.18,.22,.69);
        `:""}
        outgoingLight+=edge*vec3(.035,.22,.51);
        #include <opaque_fragment>
      `,
      );
    };
  });
}
// Eye and point of interest are in the same unmirrored grid as the quay.
// Keep both above the roof line for the belfry and inside the open canal for the spring.
export function harborEye(stage:number,flip:boolean,portrait:number,remaining:number){
  const bell=stage===6, mill=stage===3;
  const u=clamp(remaining/2.48,0,1);
  const tx=(mill?15:bell?9:4)*tile,tz=(mill?13:bell?8:5)*tile;
  const dx=(mill?-5:bell?10:1.12)*(1+portrait*.19);
  const dz=(mill?11:bell?7:5.2)+1.35*u;
  const height=(mill?8.1:bell?12.65:4.25)+u*.76;
  const y=mill?6.1:bell?9.12:1.14;
  return {x:flip?20*tile-tx-dx:tx+dx,z:tz+dz,y:height,
    yaw:Math.atan2(dx,dz)*(flip?-1:1),pitch:Math.atan2(height-y,Math.hypot(dx,dz)),
    fov:(mill||bell?73:62)+portrait*13};
}

export function sceneFor(
  canvas: HTMLCanvasElement,
  g: Game,
  art: Art,
  refresh: () => void,
  cancelTouches: () => void,
) {
  const view = new T.WebGLRenderer({
    canvas,
    alpha: false,
    antialias: true,
    powerPreference: "high-performance",
  });
  const serpentFraming = { height: 3.12, setback: 1.42, waterline: -1.09 };
  const scene = new T.Scene(),
    camera = new T.PerspectiveCamera(61, 1, 0.08, 82);
  scene.fog = new T.FogExp2(0x47759e, 0.043);
  const light = new T.HemisphereLight(0xddeaff, 0xafa1cf, 1.81);
  scene.add(light);
  if (g.level === 1&&!art.special) wingLight(art.monster.scene,true,g.trip?.chapter===1);
  const harvest=g.trip?.chapter===1;
  wingLight(art.wing.scene,false,harvest);
  if(harvest){
    wingLight(art.scout.scene);
    wingLight(art.blob.scene);
    if(art.web)wingLight(art.web.scene)
  }
  const rim = new T.DirectionalLight(0xa7e1ff, 3.55);
  rim.position.set(-4, 8, -7);
  const key = new T.DirectionalLight(0xffd199, 2.06);
  key.position.set(4, 4, 4);
  scene.add(rim, key);
  const close = new T.Group();
  scene.add(close);
  const soft = halo(),
    lake = g.level>=9?ravineView(scene,soft,g,art):g.level >= 2 ? harborView(scene, soft, g, art) : undefined,
    world = lake ? undefined : valley(close, art, soft),
    warp = vortex(soft, art.rock),
    sealGate=new T.Group(),
    door = gate(sealGate, soft, g.lockCount),
    fx = effects(scene, soft);
  close.add(sealGate);
  const chambers = crypt(scene, art, soft, g);
  const forge=harvest?furnace(scene,g,soft):null;
  const clash=harvest?cityDuel(scene,g,soft):null;
  const props=fieldView(scene,soft);
  const visitors=g.level<8?roadside(scene,g,art,soft):undefined;
  const weapon = arms(art, g, soft);
  const country = lake ? undefined : trail(scene, art, soft, g);
  const magic=!art.special&&(g.level===5||g.level===9||g.level===12)?powers(scene,soft):undefined;
  // Calibrated against the animated GLB (1.95 m idle, 2.25 m pounce).
  const wolfFrame={scale:2.16,nearest:7.08};
  const chimeraFrame={height:3.34,nearest:6.86,lift:.113};
  const gusts=g.level>=6||g.trip?Array.from({length:4},(_,i)=>{
    const mesh=new T.Mesh(new T.TorusGeometry(1,.026,5,36,pi*1.74),new T.MeshBasicMaterial({
      color:g.level===8?(i%2?0xffa335:0xffed77):i%2?0x68faff:0xfff6bc,transparent:true,depthWrite:false
    }));
    scene.add(mesh);mesh.visible=false;return mesh;
  }):[];
  const kit=!art.special&&(g.level===5||g.level===9||g.level===12)?armLord(art.monster.scene,soft,art.monster.animations,g.level===9||g.level===12):undefined;
  const hero = new Actor(art.player),
    dragon = new Actor(art.monster),
    scroll = art.paper.scene;
  const gold = glow(soft, 0xffdc44, 2.8),
    blue = glow(soft, 0x278eff, 4);
  const trailLights = lightTrail(scene);
  const foot = shade(1.68, 0.98),
    beast = shade(5, 3.44);
  const hilt = glow(soft, 0xffdf43, 2);
  hero.body.getObjectByName("RightHand")!.add(hilt);
  hilt.position.y = 0.06;
  const boxes = lake
    ? []
    : g.pack.rounds.slice(0, boxZ.length).map((r, j) =>
        r.choices.map((w, i) => {
          const b = crate(w.emoji);
          putOnRoad(b, boxX[i], boxZ[j]);
          const sh = shade(2.21, 1.89);
          sh.position.y = 0.023;
          b.add(sh);
          scene.add(b);
          return { b, id: w.id };
        }),
      );
  scene.add(hero.body, dragon.body, foot, beast, scroll, warp.group, gold, blue);
  scroll.scale.setScalar(1.63 / new T.Box3().setFromObject(scroll).getSize(new T.Vector3()).length());
  if (lake) {
    camera.far = 148;
    rim.color.setHex(0xb4dfff);
    rim.intensity = 1.52;
    key.color.setHex(0xffefcc);
    key.position.set(-6, 9, 5);
    key.intensity = 2.23;
    dragon.step(0.1);
    if(g.level>=10)dragon.body.updateMatrixWorld(true);
    const size = new T.Box3().setFromObject(dragon.body, true).getSize(new T.Vector3());
    dragon.body.scale.setScalar(serpentFraming.height / size.y);
    if(g.level===11){
      dragon.body.scale.setScalar(3.89/size.y);
      light.intensity=1.65;rim.intensity=4.12;
    }else if(g.level===10){
      dragon.body.scale.setScalar(4.87/size.y);
      key.color.setHex(0xffbb88);rim.color.setHex(0x68d5ff);light.intensity=1.14;rim.intensity=4.6;
    }else if(g.level===9||g.level===12){
      key.color.setHex(0xffc284);rim.color.setHex(0x8eaaff);light.intensity=1.29;rim.intensity=3.84;
    }else if(g.level===8){
      // Animated extents in the prepared file are 6.04 idle and 7.82 roaring.
      dragon.body.scale.setScalar(.69);
      key.color.setHex(0xffe3b3);key.intensity=2.55;rim.color.setHex(0xffb057);rim.intensity=2.72;light.intensity=1.45;
    }else if(g.level===7){
      dragon.body.scale.setScalar(wolfFrame.scale);
      key.color.setHex(0xffe2bc);rim.color.setHex(0x8ebaff);rim.intensity=4;light.intensity=1.68;
    }else if(g.level===6){
      dragon.body.scale.setScalar(chimeraFrame.height/size.y);
      key.color.setHex(0xffefce);key.intensity=2.43;
      rim.color.setHex(0x50ebff);rim.intensity=3;light.intensity=1.54;
    }else if(g.level===5){
      key.color.setHex(0xffe7b9);key.intensity=2.39;rim.color.setHex(0xff7649);rim.intensity=3.21;
      light.intensity=1.46;
    }else if(g.level===4){
      dragon.body.scale.setScalar(2);
      rim.color.setHex(0xa6baff);rim.intensity=2.8;
      key.color.setHex(0xffe6ce);key.intensity=2.7;
    }else if (g.level === 3) {
      dragon.body.scale.setScalar(1.27);
      key.color.setHex(0xffcd96);
      rim.color.setHex(0x98aaff);
      rim.intensity = 2.7;
    } else fx.missile.material.color.setHex(0x32eaff);
  } else dragon.body.scale.setScalar(1.36);
  const clips=new Set(art.monster.animations.map(a=>a.name))
  let poseScale=1,heel=0
  if(art.special){
    dragon.body.scale.setScalar(1);dragon.step(.12);dragon.body.updateMatrixWorld(true)
    const box=new T.Box3().setFromObject(dragon.body,true),size=box.getSize(new T.Vector3())
    poseScale=Math.min((g.trip?.chapter===10?3.16:3.45)/size.y,7.6/size.x,8.4/size.z)
    heel=-box.min.y*poseScale
  }
  const gem = new T.Mesh(
    new T.OctahedronGeometry(0.31),
    new T.MeshStandardMaterial({
      color: 0x60faff,
      roughness: 0.12,
      metalness: 0.5,
      emissive: 0x049dad,
    }),
  );
  const loops = new T.Group();
  for (const tilt of [-0.84, 0.84]) {
    const band = new T.Mesh(
      new T.TorusGeometry(0.43, 0.019, 5, 28),
      new T.MeshBasicMaterial({ color: 0xffcf71 }),
    );
    band.rotation.x = tilt;
    loops.add(band);
  }
  const glint = glow(soft, 0x26eaff, 2.1);
  loops.add(gem, glint);
  scene.add(loops);
  const pace = new Pace(),
    metrics = document.getElementById("secret-fps");
  let w = 0,
    h = 0,
    last = 0,
    id = 0,
    revision = -1,
    previous = "",
    combo = 0;
  let sealPixels = 1;
  function resize() {
    w = canvas.clientWidth;
    h = canvas.clientHeight;
    if (!w || !h) return;
    const side = w >= 1.5 * h || (h >= 540 && w >= 780 && w >= 1.15 * h);
    sealPixels = Math.min(w * (side ? 0.6 : 0.888), h * (side ? 0.812 : 0.548)) / 5.56;
    canvas.parentElement!.style.setProperty("--sw-unit", sealPixels + "px");
    canvas.parentElement!.dataset.dock = side ? "side" : "top";
    const scale = pace.scale(w * h);
    view.setSize(Math.round(w * scale), Math.round(h * scale), false);
    camera.aspect = w / h;
    camera.updateProjectionMatrix();
  }
  let lastReveal=false;
  function drawCamera(dt: number) {
    const portal = g.phase === "portal" || g.phase === "pull",
      far = g.phase === "door" || g.phase === "opening" || g.phase === "win";
    const portrait = clamp((1.22 - w / h) / 0.68, 0, 1);
    const battle = g.battle;
    let cx = g.x * 0.76,
      cz = g.z + 4.41 + portrait * 0.66,
      cy = 2.5 + portrait * 0.51;
    let tx = cx * 0.82,
      pitch = 0.21 + 0.032 * portrait;
    let fov = 53 + portrait * 11;
    if (portal) {
      const t = g.phase === "pull" ? g.portal : 0;
      cx = 0.65 * Math.cos(0.32 * g.time) * (1 - t);
      cy = 1.86 - 0.12 * t;
      cz = 21.12 + portrait * 0.79 + Math.max(0, 0.56 - w / h) * 7 - 7.47 * t * t;
      pitch = 0.05 * (1 - t);
      tx = 0;
      fov += t * 22;
    } else if (battle) {
      const dx = g.bx - g.x,
        dz = g.bz - g.z;
      cx = g.x;
      cy = 1.57;
      cz = g.z + 0.84;
      tx = cx;
      pitch = lake ? -0.153 : -0.154;
      fov = 69 + portrait * 14;
      if (!lake && g.phase === "arrive") pitch -= 0.46 * (1 - clamp(g.age / 1.75, 0, 1));
      if (!lake && g.phase === "flee") pitch -= 0.9 * clamp(g.age * 0.6, 0, 1);
      if(kit){
        const swoop=g.phase==="arrive"?clamp(1-g.age/2.16,0,1):0;
        const wing=g.phase==="fight"&&(g.attack==="bomb"||g.attack==="charge")?
          Math.sin(pi*clamp(g.beat/g.warn,0,1)):0;
        pitch-=.092+.26*swoop+.185*wing;
        if(g.phase==="flee")pitch-=clamp(g.age*.38,0,.81);
        fov=66+portrait*19+5*wing;
        if(g.phase==="arrive")fov-=3*(1-swoop);
      }
      if(g.level>=6&&!kit){
        if(g.level===10)pitch-=.067;
        else if(g.level===8)pitch-=.105;
        else if(g.level===7)pitch-=.074;
        else pitch-=chimeraFrame.lift;
        fov=72+portrait*14;
      }
      if (g.phase === "stagger" || g.phase === "finish") fov -= 5;
      if (g.move === "slash") {
        cz -= 0.27 * Math.sin(pi * g.position);
        fov -= 3 * Math.sin(pi * g.position);
      }
      if (g.move === "roll") cy -= 0.32 * Math.sin(pi * g.position);
      if (g.move === "duck") cy -= 0.69 * Math.sin(pi * g.position);
      if (g.move === "jump") cy += 0.73 * Math.sin(pi * g.position);
      tx = cx + (dx * 7) / Math.max(0.9, -dz + 0.36);
    } else if (far) {
      cx = tx = 0;
      cy = 2.23;
      cz = -6.44;
      pitch = g.phase === "win" ? 0.095 : -0.004;
    } else if (g.phase === "cache" || g.phase === "scroll") {
      cx = g.x;
      cz = g.z + 0.82;
      tx = g.scrollX;
      cy = 1.49;
      pitch = -0.104;
    } else if (g.phase === "gate") {
      cx = g.x;
      tx = 0;
      cz = g.z + 0.46;
      cy = 1.6;
      pitch = -0.09;
    }
    let yaw = Math.atan2(cx - tx, 7);
    if (g.onRoad) {
      const hunt = g.phase === "hunt";
      const follow = at(g.x, g.z + 0.24);
      const aim = at(hunt ? 0 : g.x * 0.86, g.z - (hunt ? 4 : 5.3));
      cx = follow.x;
      cz = follow.z;
      const grade = clamp((follow.y - aim.y) / 5.2, -0.24, 0.3);
      const near = clamp((g.z - boxZ[g.round] - 1.6) / 2.38, 0, 1);
      cy = follow.y + 1.62 + (g.move === "jump" ? 1.09 * Math.sin(pi * g.position) : 0);
      pitch = (hunt ? 0.21 + (1 - near) * 0.31 : 0.095) + grade * 0.8;
      fov = hunt
        ? Math.max(62, Math.min(111, (2 * Math.atan(0.744 / camera.aspect) * 180) / pi))
        : 67 + portrait * 14;
      yaw = hunt ? g.crateYaw : Math.atan2(cx - aim.x, cz - aim.z) + g.look;
      if (hunt) yaw += g.look;
      pitch += g.tilt;
    }
    if (g.vault) {
      const v = g.vault;
      cx = v.x;
      cz = v.z;
      cy = 1.53 + (g.move === "jump" ? 0.61 * Math.sin(g.position * pi) : 0);
      pitch = 0.054 + g.tilt;
      yaw = v.yaw;
      fov = 69 + portrait * (g.fair?.working?26:16);
      if(g.river){
        cy-=g.river.depth;
        if(!v.foe&&!g.field?.near&&!g.river.atFire)pitch-=.082;
      }
      if(g.ravine?.atFire&&!v.foe){fov=66+portrait*26}
      if(g.ravine?.overlook&&!g.aiming){
        const look=g.ravine.overlook;
        yaw+=.86*look;cy+=2.17*look;pitch+=.25*look;fov+=9*look
      }
      if (v.foe?.kind === "M" || (!v.foe && breakable(v.close))) pitch += 0.18;
      if(g.field?.near&&!v.foe&&!g.aiming&&v.steer<=0)pitch+=g.field.packed&&g.field.kind==="stone"?.29:.105;
      if (v.foe?.kind === "F") pitch -= 0.081;
      if(g.city?.above){cy+=9;pitch+=.136;}
      if (g.seal) {
        const lock = focusSeal(g.seal.kind === "glass", v.exit.x, h, sealPixels, g.seal.opening);
        cx = lock.x;
        cy = lock.y;
        cz = lock.z;
        pitch = lock.pitch;
        fov = lock.fov;
        yaw = 0;
      }
      const port = g.harbor;
      if(port?.hill&&!v.foe&&v.close?.kind==="Q"&&!g.aiming&&v.steer<=0){
        pitch-=.49;
        fov=85+portrait*7;
      }
      if(port?.pass&&port.stage===0&&!v.foe)pitch-=.16*clamp((v.z/tile-22.4),0,1);
      if(port?.tower && port.stage===0&&!v.foe) pitch-=.15*clamp((v.z/tile-17.6),0,1);
      if(g.hollow?.pending&&g.hollow.device&&g.hollow.device!=="visit"){
        const m=g.hollow.pending;
        cx=m.x;cz=m.z+5.6;cy=1.6;pitch=-.18;yaw=0;fov=66+portrait*14;
      }else if((port?.tower||port?.pass)&&port.talking&&g.phase==="fetch"){
        const person=port.pending!;
        const a=Math.atan2(v.x-person.x,v.z-person.z);
        cx=person.x+Math.sin(a)*2.01;cz=person.z+Math.cos(a)*2.01;
        cy=port.hill?1.53:1.39;pitch=port.hill?(portrait?.16:.04):portrait?.25:.11;
        yaw=a+(portrait?0:-.47);fov=portrait?62:56;
      }else if(port?.pass&&port.reveal){
        const pivot=v.marks.find(m=>m.kind===(port.stage>=9?"I":port.stage>=6?"Q":"A"))!;
        cx=pivot.x;cz=pivot.z-1.22;cy=2.14;pitch=.13;yaw=0;fov=76+portrait*15;
      }else if(port?.tower && (port.reveal||port.device)){
        const pivot=v.marks.find(m=>m.kind===(port.stage>=8?"I":port.stage>=5?"Q":"A"))!;
        const gate=gateEye(pivot,port.stage,port.device ? 2.48 : port.reveal);
        cx=pivot.x;cz=gate.z;cy=gate.y;pitch=gate.pitch;
        yaw=0;fov=port.device==="clock"?64+portrait*23:74+portrait*15;
        if(port.device==="clock"){
          const eye=clockEye(pivot,port.flip,portrait);
          cx=eye.x;cy=eye.y;cz=eye.z;yaw=eye.yaw;pitch=0;
        }
      }else if (port?.canyon && (port.reveal || port.device === "steps")) {
        const east = port.stage === 6,
          last = port.stage >= 8;
        const sign = port.flip ? -1 : 1;
        const pivot = port.marks.find((m) => m.kind === (last ? "I" : east ? "Q" : "A"))!;
        const u = port.reveal / 2.48;
        cx = pivot.x + (east ? -sign * 3 : sign * 2.1 * u);
        const beyondArch = -1.15;
        cz = pivot.z + (east ? 2.1 * u : beyondArch);
        cy = port.device ? 4.1 : 4.7 + u * 1.8;
        pitch = port.device ? 0.46 : 0.59;
        yaw = (east ? (-sign * pi) / 2 : 0) + sign * 0.19 * u;
        fov = 70 + portrait * 12;
      } else if (port?.reveal) {
        const shot=harborEye(port.stage,port.flip,portrait,port.reveal);
        cx=shot.x;cy=shot.y;cz=shot.z;pitch=shot.pitch;yaw=shot.yaw;fov=shot.fov;
      }
      if(g.fair?.trial){
        const view=trialCamera(g.fair.trial,w/h);
        cx=view.x;cy=view.y;cz=view.z;yaw=view.yaw;pitch=view.pitch;fov=view.fov;
      }
      if(g.fair?.flight){
        const f=g.fair.flight,t=clamp(f.age/f.duration,0,1),u=clamp((t-.16)/.68,0,1);
        const ease=u*u*(3-2*u),arc=Math.sin(pi*t);
        cx=v.x+(f.mark.x-v.x)*ease;cz=v.z+(f.mark.z+2.77-v.z)*ease;
        cy=1.53+arc*18;pitch=.08+.61*arc;fov=77+portrait*13;
        yaw=f.direction*clamp((1-t)/.24,0,1);
      }
      if (v.asleep > 0) {
        cy = 0.62;
        pitch = 0.41;
      }
      if (g.move === "slash") fov -= 4 * Math.sin(g.position * pi);
    }
    if (g.battle) {
      yaw += g.look;
      pitch += g.tilt;
    }
    if (g.walk) {
      cy += 0.028 * Math.sin(g.time * 13);
      pitch += 0.004 * Math.cos(g.time * 6.5);
    }
    if(g.city?.below){
      cx=g.city.boatX;cy=-8.48+.032*Math.sin(g.time*3);cz=g.city.boatZ
      pitch=g.city.flags.canal===4?.066:-.116; yaw=0;fov=70+portrait*16
    }
    const showing=!!g.harbor?.reveal||!!g.fair?.trial||!!g.city?.below;
    const snap =
      showing!==lastReveal || previous === "" ||
      ["vault", "fetch", "riddle", "seal", "device"].includes(previous) !== !!g.vault ||
      (previous === "pull" && g.phase === "hunt");
    const k = snap ? 1 : 1 - Math.exp(-dt * (g.seal ? 12 : g.aiming ? 44 : portal || g.vault ? 25 : 9.5));
    if(g.level===12&&far){
      const progress=g.phase==="door"?g.unlocked/g.lockCount:1;
      const entering=g.phase==="opening"?clamp((g.age-1.1)/4,0,1):g.phase==="win"?1:0;
      cz-=progress*2+entering*8;
      cy+=entering*1.65;
      pitch-=.12*progress+entering*.16;
    }
    camera.position.lerp(new T.Vector3(cx, cy, cz), k);
    camera.rotation.order = "YXZ";
    camera.rotation.x += (-pitch - camera.rotation.x) * k;
    const turn = yaw - camera.rotation.y;
    camera.rotation.y += Math.atan2(Math.sin(turn), Math.cos(turn)) * k;
    camera.rotation.z = g.shake * 0.082 * Math.sin(g.time * 79);
    camera.fov += (fov - camera.fov) * k;
    camera.updateProjectionMatrix();
    lastReveal=showing;
    previous = g.phase;
  }
  function actors(dt: number) {
    const p = g.phase,
      t = g.time,
      walk = g.walk || p === "pull" || (p === "arrive" && g.age < 1.87);
    const player = hero.body,
      boss = dragon.body;
    const run = g.move === "roll";
    const angle = run ? (g.roll * pi) / 2 : p === "win" ? 0 : p === "portal" ? pi - 0.55 : g.angle;
    const frame = g.onRoad ? at(g.x, g.z) : { x: g.x, z: g.z, y: 0, yaw: 0 };
    const delta = angle + frame.yaw - player.rotation.y;
    player.rotation.y += Math.atan2(Math.sin(delta), Math.cos(delta)) * (last ? 1 - Math.exp(-dt * 24) : 1);
    player.position.set(
      frame.x,
      frame.y + (g.move === "jump" ? Math.sin(pi * g.position) * 1.09 : p === "pull" ? g.portal * 0.51 : 0),
      frame.z,
    );
    player.scale.y = g.move === "duck" ? 0.68 : 1;
    if (p === "wake") hero.play("Kneel", 1.4, false);
    else if (p === "win") hero.play("Victory");
    else if (g.move === "slash")
      hero.play(g.combo % 2 ? "Sword Slash" : "Sword Thrust", g.span, false, combo !== g.combo);
    else if (g.move === "hit") hero.play("Hit", g.span, false);
    else if (g.move === "jump") hero.play("Jump", g.span, false);
    else if (run) hero.play("Forward Roll", g.span, false);
    else if (g.guard || g.move === "duck") hero.play("Sword Block", 0.56, false);
    else if (walk) hero.play("Run", 0.68);
    else hero.play(g.battle || g.outfit.gear("sword") ? "Sword Idle" : "Idle");
    combo = g.combo;
    if (p === "portal" || p === "pull" || p === "win") hero.step(dt);
    foot.position.set(frame.x, frame.y + 0.049, frame.z);
    foot.rotation.order = "YXZ";
    foot.rotation.y = frame.yaw;
    foot.rotation.x = -pi / 2 - (at(0, g.z + 0.5).y - at(0, g.z - 0.5).y);
    foot.visible = player.visible = p === "portal" || p === "pull" || p === "win";
    if (p === "win") {
      player.position.set(0, 0, -10.4);
      foot.position.set(0, 0.03, -10.4);
    }
    hilt.visible = p === "finish";
    hilt.material.opacity = 0.71 + 0.28 * Math.sin(t * 14);
    boss.visible = beast.visible = g.battle;
    boss.position.set(g.bx, 0, g.bz);
    boss.rotation.y = Math.atan2(g.x - g.bx, g.z - g.bz);
    boss.position.z -= g.recoil * 1.53;
    boss.rotation.x = -g.recoil * 0.56;
    for(const [i,r] of gusts.entries()){
      r.visible=p==="fight"&&(g.risingAir||g.attack==="gale"||g.attack==="howl"||g.attack==="sand")&&g.beat<g.warn+.48;
      if(!r.visible)continue;
      const back=g.counter>0&&g.beat>g.warn;
      const u=back?clamp(1-(g.beat-g.warn)*2.8+.046*i,0,1):clamp((g.beat/g.warn-.23-i*.055)/.67,0,1);
      r.position.set(g.bx+(g.aimX-g.bx)*u,2.25-u*.92,g.bz+1+(g.aimZ-g.bz-1.49)*u);
      if(g.level===8){
        r.position.y+=.68*(1-u);
        r.position.z= g.z-7.74+u*7.1;
        r.position.x=g.x+(g.aimX-g.x)*u;
      }
      r.rotation.set(.27*Math.sin(t*6+i),.26*Math.cos(t*7+i),t*5+pi*i*.5);
      if(g.risingAir){
        const lift=(g.beat*1.36+i*.22)%1;
        r.rotation.set(pi/2,0,-t*4+i)
        r.position.set(g.bx,.19+lift*3.8,g.bz+2)
      }
      if(g.level===7)r.position.y-=.49;
      r.scale.setScalar((g.level===7?1.13:.48)+u*1.25+i*.099);
      r.material.opacity=clamp((g.warn+.45-g.beat)*3,0,g.level===7?.59:.9);
    }
    if(art.special){
      const alive=p==="fight"&&g.attack!=="rest"&&g.counter<=0
      const leap=g.attack==="bomb"||g.attack==="charge",flight=clips.has("Hover")
      const escape=p==="flee"?g.age:0
      const enter=p==="arrive"?clamp(1-g.age/2,0,1):0
      const crouch=alive?Math.sin(pi*clamp(g.beat/g.warn,0,1)):0
      const jab=alive?Math.pow(Math.max(0,1-Math.abs(g.beat-g.warn)*2.5),2):0
      const pick=(...names:string[])=>names.find(k=>clips.has(k))||"Idle"
      const clip=escape?pick("Fly","Run","Slither"):p==="arrive"?pick("Roar","Howl","Rear Up"):
        g.recoil||p==="stagger"?pick("Hit","Block"):!alive?pick("Idle"):leap?pick("Ground Slam","Leap","Charge","Stomp","Take Off","Bite"):
        g.attack==="fire"||g.attack==="arrows"?pick("Water Jet","Breathe Crystals","Breathe Fire","Throw a Lava Rock","Throw an Ice Block","Spin Web","Howl","Wide Swing","Bite"):
        g.attack==="tail"?pick("Tail Swipe","Tail Swing","Wide Swing","Claw Swipes","Leg Stab","Bite"):pick("Bite","Punch","Overhead Chop","Ground Slam")
      dragon.play(clip,escape?.73:p==="arrive"?1.92:g.recoil?.39:alive?g.duration:2.32,!alive)
      boss.position.z+=jab*(leap?.67:.42)-enter*7-escape*4.2-(g.trip?.chapter===10?1.23:0)
      boss.position.y=heel+(flight?enter*3+escape*1.55:0)+(leap?(flight?1.45:.39)*crouch:0)
      boss.rotation.y+=pi*clamp(escape*2,0,1)
      boss.scale.setScalar(poseScale*clamp((2.85-escape)*1.32,.01,1))
    }else if(kit)duel(g,dragon,kit,dt);
    else if(g.level===11){
      const attacking=p==="fight"&&g.attack!=="rest",a=g.attack;
      const strike=attacking&&a!=="howl",u=strike?clamp(g.beat/g.warn,0,1.5):0;
      const rush=Math.sin(pi*clamp((u-.62)/.78,0,1));
      const side=(g.cycle%2?1:-1)*Math.sin(pi*clamp(u/.98,0,1));
      const enter=p==="arrive"?clamp(1-g.age/2.38,0,1):0;
      boss.position.set(g.x+side*(a==="charge"?1.96:1.1),.02+Math.sin(t*2)*.08,
        g.z-5.6-enter*8+rush*(a==="charge"?2.14:1.51)-g.recoil*2);
      boss.rotation.y=Math.atan2(g.x-boss.position.x,g.z-boss.position.z);
      const clip=p==="flee"?"Fade Away":p==="arrive"?"Rise Again":g.vision?"Vanish and Return":
        g.recoil>0?"Hit":!attacking?"Hover":a==="howl"?"Ghostly Howl":
        a==="charge"?"Rush":a==="tail"?"Wide Sword Swing":"Sword Chop";
      dragon.play(clip,clip==="Hit"?.41:p==="flee"?1.37:p==="arrive"?2.3:attacking?g.duration:2.5,clip==="Hover"||g.vision);
    }
    else if(g.level===10)despair(g,dragon);
    else if(g.level===8){
      const attacking=p==="fight"&&g.attack!=="rest";
      const leap=g.attack==="charge"||g.attack==="bomb";
      const u=attacking?clamp(g.beat/g.warn,0,1.52):0;
      const dive=leap&&attacking&&u<.45;
      const strike=leap?"Burst Out":g.attack==="tail"?"Sweep Aside":g.attack==="bite"?"Bite Strike":"Spit Sand";
      const clip=p==="flee"||dive?"Dive Down":p==="arrive"?(g.age<1.32?"Burst Out":"Roar"):g.recoil>0||p==="stagger"?"Hit":attacking?strike:"Idle";
      const side=leap&&attacking?(g.cycle%2===0?1:-1)*Math.sin(pi*clamp((u-.41)/.94,0,1)):0;
      boss.position.x=g.bx+side*2.18;
      boss.position.z=g.z-8.03+(attacking&&g.attack!=="sand"?Math.sin(pi*clamp((u-.55)/.88,0,1))*.84:0);
      boss.position.y=-.18;
      boss.rotation.y=Math.atan2(g.x-boss.position.x,g.z-boss.position.z);
      dragon.play(clip,p==="flee"?1.28:dive?g.warn*.45:p==="arrive"?1.31:clip==="Hit"?.62:leap&&attacking?g.duration-g.warn*.45:attacking?g.duration:2.22,clip==="Idle");
    }
    else if(g.level===7){
      const entering=p==="arrive"?clamp(1-g.age/1.35,0,1):0;
      const active=p==="fight"&&g.attack!=="rest";
      const action=g.attack==="howl"?"Howl at the Moon":g.attack==="bite"?"Claw Strike":g.attack==="tail"?"Claw Swipes":"Pounce";
      const clip=p==="flee"||entering?"Run":g.recoil>0||p==="stagger"?"Hit":p==="arrive"?"Snarl":active?action:"Idle";
      const u=active?clamp(g.beat/g.warn,0,1.5):0;
      const lunge=active&&g.attack!=="howl"?Math.sin(pi*clamp((u-.55)/.86,0,1)):0;
      const flank=g.cycle%2?1:-1;
      boss.position.z=clamp(g.bz,g.z-7.56,g.z-wolfFrame.nearest)+lunge*(action==="Pounce"?.64:.42)-entering*8;
      boss.position.x+=flank*Math.sin(pi*clamp(u/.97,0,1))*(action==="Pounce"?1.8:.57);
      boss.rotation.y=Math.atan2(g.x-boss.position.x,g.z-boss.position.z);
      boss.position.y=-.04;
      if(p==="flee"){
        boss.rotation.y=clamp(g.age/.45,0,1)*2.3;
        boss.position.x+=Math.max(0,g.age-.35)*7;boss.position.z-=g.age*4;
      }
      dragon.play(clip,clip==="Run"?.58:clip==="Hit"?.51:active?g.duration:2.13,clip==="Idle"||clip==="Run");
    }
    else if(g.level===6){
      const entrance=p==="arrive"?clamp(1-g.age/1.36,0,1):0;
      const attack=p==="fight"&&g.attack!=="rest";
      const action=g.attack==="tail"?"Tail Swing":g.attack==="bite"?"Bite":"Roar";
      const clip=p==="flee"?"Run":g.recoil>0||p==="stagger"?"Hit":entrance?"Run":p==="arrive"?"Roar":attack?action:"Idle";
      const lunge=attack&&action!=="Roar"?Math.sin(pi*clamp((g.beat/g.warn-.6)*1.36,0,1)):0;
      boss.position.z=Math.min(g.bz-1.56,g.z-chimeraFrame.nearest)+lunge*.68-entrance*8;
      boss.position.y=-.045;
      if(p==="flee"){
        const run=Math.max(0,g.age-.35);
        boss.rotation.y+=1.91*clamp(g.age/.48,0,1);
        boss.position.x+=run*7.4;
        boss.position.z-=run*2.1;
        boss.position.y+=Math.sin(clamp((run-.29)/1.5,0,1)*pi)*2.3;
      }
      boss.rotation.y+=g.attack==="tail"&&attack?lunge*.37:0;
      dragon.play(clip,clip==="Run"?.57:clip==="Hit"?.54:attack?g.duration:2.22,clip==="Idle"||clip==="Run");
    }
    else if(g.level===4){
      const cast=p==="fight"&&g.attack!=="rest";
      const dive=cast&&g.attack==="bomb";
      const flying=dive ? clamp(g.beat/.5,0,1)*clamp((g.warn-g.beat)/.43,0,1):0;
      const entrance=p==="arrive"?clamp(1-g.age/1.75,0,1):0;
      boss.position.z-=.68+entrance*6;
      boss.position.y=.19+entrance*3.25+flying*2.15;
      const escape=p==="flee"?g.age:0;
      boss.position.y+=escape*2;
      boss.position.z-=escape*3.6;
      boss.rotation.y+=pi*clamp(escape*2,0,1);
      boss.scale.setScalar(2*clamp((2.65-escape)/1.12,.01,1));
      const clip=p==="arrive"?"Land":escape?"Fly":p==="stagger"||g.recoil>0?"Hit":!cast?"Idle":
        dive?"Take Off":g.attack==="fire"?"Breathe Fire":g.attack==="tail"?"Claw Swipe":"Bite";
      dragon.play(clip,clip==="Hit"?.57:escape?.86:cast?g.warn*1.55:2.12,clip==="Idle"||clip==="Fly");
    }else if (g.level === 3) {
      const fighting = p === "fight",
        cast = fighting && g.attack !== "rest";
      const rising = clamp(1 - g.age / 1.56, 0, 1);
      boss.position.z -= 0.46;
      boss.position.y = p === "arrive" ? -3.7 * rising * rising : 0;
      if (p === "flee") {
        boss.rotation.y += pi * clamp(g.age * 2, 0, 1);
        boss.position.z -= g.age * 3;
        boss.scale.setScalar(1.27 * clamp((2.6 - g.age) / 1.35, 0, 1));
      } else boss.scale.setScalar(1.27);
      const action = {
        sand:"Punch",howl:"Punch",gale:"Punch",arrows:"Punch",charge:"Punch", fire: "Throw a Rock",
        tail: "Stomp",
        bite: "Punch",
        bomb: "Ground Slam",
        rest: "Idle",
      };
      const clip =
        p === "arrive"
          ? "Roar"
          : p === "flee"
            ? "Walk"
            : g.recoil > 0 || p === "stagger"
              ? "Hit"
              : cast
                ? action[g.attack]
                : "Idle";
      dragon.play(
        clip,
        clip === "Hit" ? 0.62 : clip === "Walk" ? 0.68 : cast ? g.warn * 1.65 : 2.3,
        clip === "Idle" || clip === "Walk",
      );
    } else if (lake) {
      boss.position.z -= serpentFraming.setback;
      boss.position.z = Math.min(-7.84, boss.position.z);
      const strike = p === "fight" && g.attack !== "rest",
        dive = strike && g.attack === "bomb";
      const clip =
        p === "arrive"
          ? "Roar"
          : p === "flee"
            ? "Dive"
            : p === "stagger"
              ? "Hit"
              : p === "finish"
                ? "Coil Up"
                : strike
                  ? dive
                    ? "Leap"
                    : g.attack === "fire"
                      ? "Water Jet"
                      : g.attack === "bite"
                        ? "Bite"
                        : "Tail Swipe"
                  : "Idle";
      dragon.play(clip, strike ? g.duration : p === "arrive" ? 2.12 : 2.68, clip === "Idle");
      const depth =
        p === "arrive"
          ? clamp(1 - g.age / 0.92, 0, 1)
          : p === "flee"
            ? clamp(g.age * 0.62, 0, 1)
            : dive
              ? Math.sin(pi * clamp(g.beat / g.warn, 0, 1))
              : 0;
      boss.position.y = serpentFraming.waterline - 4.72 * depth + 0.07 * Math.sin(t * 4);
      if (dive) boss.position.x += 1.52 * depth * (g.cycle % 2 ? -1 : 1);
      if (p === "flee") boss.position.z -= g.age * 3;
      beast.visible = false;
    } else if (p === "arrive") {
      const flight = clamp(1 - g.age / 1.52, 0, 1);
      boss.position.y = flight * flight * 7;
      boss.position.z -= 6 * flight;
      if (flight > 0.3) dragon.play("Fly");
      else dragon.play("Roar", 1.48, false);
    } else if (p === "flee") {
      boss.rotation.y = clamp(g.age * 3, 0, pi);
      boss.position.y = g.age * g.age * 1.85;
      boss.position.z -= g.age * 4;
      dragon.play("Fly");
    } else if (p === "fight" && g.attack !== "rest") {
      const clip = {
        sand:"Bite",howl:"Bite",gale:"Bite",arrows:"Bite",charge:"Bite", tail: "Tail Swipe",
        bite: "Bite",
        fire: "Spit Poison",
        bomb: "Poison From the Air",
      }[g.attack];
      dragon.play(clip, g.duration, false);
      if (g.attack === "bomb") boss.position.y = 0.75 * Math.sin((pi * g.beat) / g.duration);
      if(harvest){
        const a=clamp(g.beat/g.warn,0,1),wind=Math.sin(pi*a)
        const lunge=Math.sin(pi*clamp((g.beat-g.warn+.38)/.79,0,1))
        if(g.attack==="bite")boss.position.z+=.62*lunge-.24*wind
        if(g.attack==="tail")boss.rotation.y+=.33*wind-.21*lunge
        if(g.attack==="bomb")boss.position.y+=1.22*wind
        if(g.attack==="fire")boss.rotation.x-=.125*wind
      }
    } else if (p === "stagger" || p === "finish" || p === "challenge" || p === "question" || p === "retry") {
      dragon.play("Hit", 2.2, false);
      boss.scale.y = 1.12;
    } else {
      dragon.play("Idle", 3.33);
      boss.scale.y = 1.36;
    }
    if (!art.special && !lake && p === "fight") boss.scale.y = g.attack === "rest" ? 1.24 + 0.064 * Math.sin(t * 6) : 1.36;
    if (boss.visible) dragon.step(p === "stagger" ? dt * 0.44 : dt);
    if(kit&&boss.visible)kit.wings(g);
    beast.position.set(g.bx, 0.025, g.level>=6?boss.position.z:kit?boss.position.z+.39:g.bz);
    if(g.level>=6){beast.position.x=boss.position.x;beast.scale.set(5.4,4.4,1);beast.material.opacity=.68*clamp(1-boss.position.y*.43,0,1);}
    if(kit){
      beast.scale.set(6.6,4.47,1);
      beast.material.opacity=.97*clamp(1-boss.position.y*.43,0,1);
    }
    blue.visible = g.level<6&&!kit&&p === "fight" && g.attack !== "rest";
    blue.position.set(g.bx, 1.9, g.bz + 0.97);
    blue.material.opacity = 0.32;
    const open = (p === "fight" && (g.attack === "rest" || g.counter > 0)) || p === "finish";
    gold.visible = (open&&!kit) || p === "cache";
    gold.material.opacity = 0.72 + Math.sin(t * 8) * 0.21;
    gold.position.set(g.bx, 2.1, g.level>=6?boss.position.z+1.42:g.bz + 1.18);
    fx.cut.visible = player.visible && g.move === "slash";
    if (fx.cut.visible) {
      const angle = frame.yaw + g.angle + (g.position - 0.43) * 3;
      fx.cut.position.set(frame.x, frame.y + 1.07, frame.z);
      fx.cut.rotation.set(-pi / 2 + 0.18, g.combo % 2 ? 0.55 : -0.55, angle - pi / 2 - 1.42, "YXZ");
      fx.cut.scale.setScalar(1.83 + g.position * 0.54);
      fx.cut.material.opacity = Math.sin(((g.position - 0.18) * pi) / 0.6);
    }
    fx.bubble.visible = false;
    fx.bubble.position.set(frame.x, frame.y + 0.98, frame.z);
  }
  function visuals(dt: number) {
    const p = g.phase,
      t = g.time;
    // Driven by simulation time so it freezes with a paused or hidden game.
    const strikeRing = document.getElementById("sw-opening");
    if (strikeRing) strikeRing.style.strokeDashoffset = String(100 - 100 * clamp(g.strikeWindow,0,1));
    const timer = document.getElementById("sw-timing");
    if (timer) {
      const v = g.vault;
      const remaining = v?.foe
        ? !v.hit && v.enemyTime >= 1.12
          ? (2.18 - v.enemyTime) / 1.06
          : 0
        : g.attack !== "rest" && g.beat < g.warn
          ? 1 - g.beat / g.warn
          : 0;
      timer.style.transform = "scaleX(" + clamp(remaining, 0, 1) + ")";
    }
    close.visible = !g.vault && (!g.onRoad || g.z < 27);
    chambers.step(dt, pace.tier);
    visitors?.(dt,pace.tier);
    trailLights(g, camera, pace.tier);
    props(g);
    if (world) world.sky.visible = !g.vault;
    scene.fog!.color.setHex(g.city?.below?0x093040:g.trip?.chapter===1&&g.city?0xe4a384:g.city?(g.trip?.chapter&&regions[g.trip.chapter]?.sky||0x9f6165):g.vault ? [0x10172c, 0x57999e, 0x241531][g.vault.level - 1] : 0x47759e);
    scene.background = g.vault ? scene.fog!.color : null;
    (scene.fog as T.FogExp2).density = g.city?(pace.tier>=2?.060:g.trip?.chapter===1?.034:.043):g.seal ? 0.022 : g.vault ? 0.083 : 0.043;
    if (g.vault) {
      if(g.ravine){
        const v=g.ravine;
        if(g.castle?.onWatch){
          const bar=document.querySelector<HTMLElement>(".sw-hunt i");
          if(bar)bar.style.transform="scaleX("+Math.max(0,1-g.castle.advance/.76)+")";
        }
        document.getElementById("night-pin")?.setAttribute("transform","translate("+(v.x/tile)+" "+(v.z/tile)+") rotate("+(-v.yaw*180/pi)+")");
      }
      const loc = document.getElementById("vault-arrow"),
        v = g.vault;
      loc?.setAttribute(
        "transform",
        "translate(" + (v.x / tile + 0.5) + " " + (v.z / tile + 0.5) + ") rotate(" + (-v.yaw * 180) / pi + ")",
      );
    }
    country?.(t, pace.tier);
    lake?.step(t, camera, pace.tier, dragon.body);
    if(g.level===11){
      key.color.setHex(g.vision?0x9afffc:0xffe5ce);key.intensity=g.battle?2.75:2.15;
      rim.color.setHex(g.veils===2?0xff7799:0x70f6ff);
    }else if(g.level===10){
      key.color.setHex(g.castle?.onWatch?0xff5433:g.battle?0xff9b6b:0xffd2af);
      key.intensity=g.battle?2.64:2.17;
      rim.color.setHex(g.battle&&g.dragon<=50?0xff4422:0x50bcff);
    }else if(g.level===9||g.level===12){
      key.color.setHex(g.ravine?0xffc782:g.graceFlash?0x88faff:0xff9653);
      rim.color.setHex(g.ravine?0x8eaaff:0xff5b24);
      key.intensity=g.ravine?2.18:2.68;
      light.intensity=g.ravine?1.19:1.56;
    }
    if(kit)magic?.step(g,kit.mouth,pace.tier);
    world?.step(t, camera, pace.tier, g.onRoad ? g.z : 0);
    if (g.onRoad) {
      const way = document.getElementById("sw-way") as SVGPathElement | null,
        dot = document.getElementById("sw-location");
      if (way && dot) {
        const pct = clamp(1 - g.z / startZ, 0, 1);
        const u = way.getPointAtLength(pct * way.getTotalLength());
        dot.setAttribute("cx", String(u.x));
        dot.setAttribute("cy", String(u.y));
      }
    }
    loops.visible = p === "trail" && !g.gems.has(g.round) && Math.abs(g.z - g.spring) < 18;
    if (loops.visible) putOnRoad(loops, g.findX, g.spring, 1.25 + 0.16 * Math.sin(2.83 * t));
    loops.rotation.y = t * 1.7;

    const opening = p === "opening" || p === "win";
    warp.group.visible = p === "portal" || p === "pull" || (opening&&g.level!==12) || p === "lost";
    warp.group.position.set(0, 1.94, opening ? -14.1 : p === "lost" ? camera.position.z - 3.5 : 13.4);
    warp.step(t, p === "pull" ? g.portal : p === "lost" ? Math.min(g.age * 0.5, 1) : 0);
    world?.ground.material.uniforms.magic.value.set(0, opening ? -13 : 13, warp.group.visible ? 1.2 : 0);

    // The same ring that pulled us in reopens a way back to the path.
    if (g.vault && g.vault.returnPortalScale > 0) {
      warp.group.visible = true;
      warp.group.position.set(g.vault.exit.x, 1.65, g.vault.exit.z - 1.43);
      warp.group.scale.setScalar(g.vault.returnPortalScale);
    }
    sealGate.visible=(!kit&&g.level<10&&g.level!==7&&g.level!==8)||!g.battle||p==="flee";
    door(g.unlocked, g.open);
    scroll.visible = p === "cache";
    if (scroll.visible) {
      scroll.position.set(g.scrollX, 2.03 + 0.14 * Math.sin(t * 3), g.scrollZ);
      scroll.rotation.set(0.16, Math.sin(t * 1.7) * 0.46, 0.35);
      gold.position.copy(scroll.position);
      gold.position.z -= 0.32;
    }
    boxes.forEach((row, j) =>
      row.forEach(({ b, id }) => {
        const i = g.pack.rounds[j].choices.findIndex((w) => w.id === id);
        b.visible = p === "hunt" && !g.presenting && j === g.round && !(g.round === j && g.picked === i);
        if (!b.visible) return;
        putOnRoad(b, boxX[i], boxZ[j]);
        b.scale.setScalar(j === 1 && g.round === 1 ? 0.13 + 0.87 * clamp(g.age * 2.6, 0, 1) : 1);
        b.rotation.y -= boxX[i] * 0.102;
      }),
    );
    const ring = fx.safe;
    ring.visible = fx.beam.visible =
      p === "cache" ||
      p === "gate" ||
      (p === "hunt" && g.miss !== -1) ||
      (p === "fight" && g.attack === "rest") ||
      p === "finish";
    if (ring.visible) {
      const x = p === "gate" ? 0 : p === "hunt" ? boxX[g.miss] : p === "cache" ? g.scrollX : g.bx;
      const z = p === "gate" ? -11.84 : p === "hunt" ? boxZ[g.round] : p === "cache" ? g.scrollZ : g.bz;
      const mark = at(x, z);
      ring.position.set(mark.x, mark.y + 0.055, mark.z);
      ring.scale.setScalar((g.battle ? 2.18 : 1.02) + 0.05 * Math.sin(t * 6));
      fx.beam.position.set(mark.x, mark.y + 1.38, mark.z);
      fx.beam.position.z -= 0.51;
      fx.beam.material.opacity = g.battle ? 0.27 : 0.38;
    }
    const focus = p === "fight" && g.attack !== "rest" && g.beat <= g.warn;
    const area = g.attack==="gale"||g.attack==="arrows"||g.attack==="charge"||g.attack === "bomb" || g.attack === "fire";
    fx.mark.visible = fx.fill.visible = focus;
    fx.warning.visible = focus;
    if (focus) {
      const r = area ? (g.attack==="gale"?1.62:g.attack==="arrows"?1.49:g.attack==="charge"?1.42:g.attack === "bomb" ? 1.58 : 1.18) : 4.74;
      fx.mark.position.set(area ? g.aimX : g.bx, 0.05, area ? g.aimZ : g.bz);
      fx.mark.scale.setScalar(r);
      fx.fill.position.copy(fx.mark.position);
      fx.fill.scale.setScalar((r * g.beat) / g.warn);
      fx.fill.material.opacity = 0.24;
      fx.warning.position.copy(fx.mark.position);
      fx.warning.scale.setScalar(r * (1 - g.beat / g.warn));
      fx.warning.material.opacity = 0.75;
    }
    fx.missile.visible = fx.core.visible = g.level !== 3 && !kit && focus && area && (!lake || g.attack === "bomb"||g.level===6&&g.attack==="fire");
    if (fx.missile.visible) {
      const a = clamp((g.beat / g.warn - 0.48) / 0.52, 0, 1);
      const bomb = g.attack === "bomb";
      fx.missile.position.set(
        bomb ? g.aimX : T.MathUtils.lerp(g.bx, g.aimX, a),
        bomb ? 7 - 6.66 * a : 2.91 - 2.31 * a,
        bomb ? g.aimZ : T.MathUtils.lerp(g.bz + 1.6, g.aimZ, a),
      );
      fx.core.position.copy(fx.missile.position);
      fx.core.scale.setScalar(0.95 + Math.sin(t * 21) * 0.14);
    }
    forge?.(pace.tier,fx.missile);
    clash?.(camera,pace.tier);
    if (g.burst) {
      const b = g.burst;
      const v = g.vault ? b : at(b.x, b.z, b.y);
      fx.blast(v.x, v.y, v.z, b.color, b.wood, b.pottery);
      g.burst = undefined;
    }
    fx.step(dt,camera.position);
    canvas.style.filter =
      harvest ? "" : g.flash > 0 ? "brightness(" + (1 + g.flash * 6) + ")" : g.hurt > 0 && !g.battle ? "sepia(.84) saturate(3)" : "";
  }
  const ray = new T.Raycaster();
  function tap(x: number, y: number) {
    ray.setFromCamera(new T.Vector2((x / w) * 2 - 1, 1 - (y / h) * 2), camera);
    if (g.phase === "portal") {
      g.start();
      return;
    }
    if (g.fair?.trial?.step==="choice"){
      const item=trialItem(ray.ray);
      if(item)g.fair.trial.choose(g,item);
      return;
    }
    if (g.errands.open || g.company.open || g.fair?.trial || g.fair?.flight || g.seal || g.harbor?.device || g.harbor?.reveal) return;
    if (g.vault) {
      const v = g.vault;
      if(g.city?.below)return
      if(g.city?.above){
        if(g.city.beacon)g.city.light(g)
        return
      }
      if(g.city&&!v.foe&&!g.city.panel){
        const touched=v.marks.find(m=>citySites[m.kind]&&v.canInteract(m)&&v.visible(m)&&Math.hypot(m.x-v.x,m.z-v.z)<15&&
          ray.ray.distanceToPoint(new T.Vector3(m.x,1.21,m.z))<1.14)
        if(touched){
          if(touched===v.close)v.act(g)
          else v.travel(touched)
          return
        }
      }
      const traveler=g.level<8&&g.company.nearest(g,v,pace.tier>=2?8:14);
      if(traveler&&ray.ray.distanceToPoint(new T.Vector3(traveler.x,1.22,traveler.z))<.76){
        if(Math.hypot(v.x-traveler.x,v.z-traveler.z)<5.4)g.company.meet(g);
        else v.travel(traveler.mark);
        return;
      }
      const r=g.field;
      if(r&&!v.foe){
        if(r.open)return;
        const q=r.target;
        if(ray.ray.distanceToPoint(new T.Vector3(q.x,1,q.z))<1.25&&v.visible(q)){
          r.guide(g);
          return;
        }
      }
      const gorge=g.ravine;
      if(gorge&&!v.foe){
        if(gorge.trade)return;
        const d=(m:{x:number,z:number},y=1.3)=>ray.ray.distanceToPoint(new T.Vector3(m.x,y,m.z));
        if(gorge.atFire){
          const i=[0,1,2].sort((a,b)=>d(gorge.point(a))-d(gorge.point(b)))[0];
          if(d(gorge.point(i))<1.24){gorge.learn(g,i);return}
        }
        const m=gorge.routeMarks[gorge.sector].filter(m=>!m.done&&!"SGXBTAD".includes(m.kind)&&Math.hypot(m.x-v.x,m.z-v.z)<15&&v.visible(m)&&d(m,m.kind==="L"?1.68:1)<1.33).sort((a,b)=>d(a)-d(b))[0];
        if(m){
          if(m===v.close)g.strike();
          else v.travel(m);
          return
        }
      }
      if(g.fair&&!v.foe){
        const tool=g.fair.tools.sort((a,b)=>Math.hypot(a.x-v.x,a.z-v.z)-Math.hypot(b.x-v.x,b.z-v.z)).find(m=>Math.hypot(m.x-v.x,m.z-v.z)<17&&
          ray.ray.distanceToPoint(new T.Vector3(m.x,1.3,m.z))<1.07&&v.visible(m));
        if(tool){g.fair.select(g,tool);return;}
      }
      if (v.foe || v.close) {
        g.strike();
        return;
      }
      const supply = v.marks.find(
        (m) =>
          !m.done &&
          (breakable(m) || (g.fair&&"abcdefhmnp".includes(m.kind)) || ((g.harbor?.tower||g.harbor?.pass) && "JUNLYKZ".includes(m.kind))) &&
          Math.hypot(v.x - m.x, v.z - m.z) < 12 &&
          ray.ray.distanceToPoint(new T.Vector3(m.x, breakable(m)?.65:1.21, m.z)) < (breakable(m)?.8:1.07) &&
          v.visible(m),
      );
      if (supply) {
        v.travel(supply);
        return;
      }
      const pt = new T.Vector3();
      if (
        ray.ray.intersectPlane(new T.Plane(new T.Vector3(0, 1, 0), 0), pt) &&
        v.floor(pt.x, pt.z) &&
        Math.hypot(v.x - pt.x, v.z - pt.z) < 16
      )
        v.travel(pt);
      else {
        const dest = v.marks
          .filter(
            (m) =>
              !m.done &&
              (g.harbor ? v.highlight(m.kind) || m.kind === "C" : "DRKCT123U".includes(m.kind)) &&
              Math.hypot(v.x - m.x, v.z - m.z) < 12,
          )
          .sort((a, b) => Math.abs(Math.sin(heading(v, a) - v.yaw)) - Math.abs(Math.sin(heading(v, b) - v.yaw)))
          .find((m) => Math.cos(heading(v, m) - v.yaw) > 0.86);
        if (dest) v.travel(dest);
        else g.strike();
      }
      return;
    }
    if (g.phase === "trail") {
      if (loops.visible && ray.intersectObject(loops, true).length) {
        g.route({ x: g.findX, z: g.spring });
        return;
      }
      if (g.obstacle === "strike") {
        g.strike();
        return;
      }
      if (g.obstacle === "jump") {
        g.evade("up");
        return;
      }
      g.look = g.tilt = 0;
      g.advance(clamp((x / w - 0.5) * 5, -2.3, 2.3));
      return;
    }
    if (g.phase === "hunt") {
      const hit = ray
        .intersectObjects(
          boxes[g.round].map((a) => a.b),
          true,
        )
        .find((a) => a.object.visible && a.object.parent?.visible);
      if (hit) {
        const i = boxes[g.round].findIndex((item) => item.b === hit.object.parent);
        if (i >= 0) {
          g.route({ x: boxX[i], z: boxZ[g.round] + 1.22, box: i });
          return;
        }
      }
    }
    if (g.battle || g.phase === "cache" || g.phase === "gate") {
      g.strike();
      return;
    }
  }
  const lost = (e: Event) => {
    e.preventDefault();
    cancelTouches();
    g.interrupt("lostContext", true);
    refresh();
  };
  const restored = () => {
    g.interrupt("lostContext", false);
    resize();
    refresh();
  };
  canvas.addEventListener("webglcontextlost", lost);
  canvas.addEventListener("webglcontextrestored", restored);
  let stopSpeed: (() => void) | undefined;
  function frame(now: number) {
    id = requestAnimationFrame(frame);
    const ms = last ? now - last : 0;
    // Avoid burning through a phone battery on a 90 or 120 Hz screen.
    if (ms > 0 && ms < (pace.light ? 30 : 14)) return;
    if (g.suspended || document.hidden) {
      last = 0;
      stopSpeed?.();
      stopSpeed = undefined;
      pace.clear();
      return;
    }
    if (pace.light !== economy) { pace.setEconomy(economy); resize(); }
    stopSpeed ??= watchSpeed(resize);
    if (w !== canvas.clientWidth || h !== canvas.clientHeight) {
      pace.clear();
      resize();
    } else if (pace.tick(ms)) resize();
    const dt = Math.min(0.065, ms * 0.001);
    g.tick(dt);
    if (revision !== g.changed) {
      revision = g.changed;
      g.checkpoint?.();
      refresh();
    }
    if (g.freeze <= 0 || g.burst) {
      drawCamera(dt);
      actors(dt);
      visuals(dt);
    }
    view.info.autoReset = false;
    view.info.reset();
    view.render(scene, camera);
    if(g.ravine?.atFire){
      const tip=document.querySelector<HTMLElement>(".sw-nighttip");
      if(tip){
        const pt=g.ravine.point(g.ravine.pick),pos=new T.Vector3(pt.x,1.42,pt.z).project(camera);
        tip.style.left=(50+pos.x*50)+"%";tip.style.top=(50-pos.y*50)+"%";
        tip.style.visibility=pos.z<1&&Math.abs(pos.x)<.98&&Math.abs(pos.y)<.98?"visible":"hidden";
      }
    }
    if (!g.ravine?.atFire && !g.ravine?.trade && !g.fair?.working && !g.fair?.flight && !g.harbor?.reveal && (g.moving || g.phase === "arrive" || g.phase === "flee" || g.phase === "stagger"))
      if(!g.field?.open&&!g.river?.rescue&&!g.city?.below)weapon.draw(view, w / h, dt);
    last = now;
    if (metrics && !(view.info.render.frame % 15)) {
      const info = view.info.render;
      metrics.textContent =
        pace.fps +
        " fps · p95 " +
        pace.p95 +
        " ms · " +
        pace.tier +
        " · " +
        info.triangles +
        " △ · " +
        info.calls;
    }
  }
  hero.body.rotation.y = pi;
  resize();
  frame(performance.now());
  return {
    tap,
    dispose() {
      cancelAnimationFrame(id);
      stopSpeed?.();
      canvas.removeEventListener("webglcontextlost", lost);
      canvas.removeEventListener("webglcontextrestored", restored);
      g.audio.stop();
      const resources = new Set<{ dispose: () => void }>();
      scene.traverse((o) => {
        if (o instanceof T.InstancedMesh) resources.add(o);
        if (o instanceof T.SkinnedMesh) resources.add(o.skeleton);
        if (o instanceof T.Mesh || o instanceof T.Points || o instanceof T.Sprite) {
          resources.add(o.geometry);
          for (const mat of [o.material].flat()) {
            resources.add(mat);
            for (const tex of Object.values(mat)) if (tex instanceof T.Texture) resources.add(tex);
          }
        }
      });
      for (const a of Object.values(art)) if (a instanceof T.Texture) resources.add(a);
      for (const r of resources) r.dispose();
      magic?.dispose();lake?.dispose();
      chambers.dispose();
      weapon.dispose();
      view.dispose();
    },
  };
}
