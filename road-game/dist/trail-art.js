import { fairGaps, shadowGaps, stallX, saltGaps, meadowGaps, saltGusts, meadowFloods, gust, highWater, saltPhase } from './fog-fair.js';
import { bugX, center, pits, PIT_WIDTH } from './trail.js';
                                                           
import { BOSS_UI } from './strings.js';
import { lionPose, valleyCrossings } from './valley.js';
import { wallGaps, wallOpenings, rollerX } from './wall-run.js';
import { arrowPosition, hedgeGaps, FORK } from './hedges.js';
import { logPhase } from './swamp.js';
                                       

                                    
                                          
                                             
const PI = Math.PI;
const TAU = PI * 2;
function rng(seed        ) {
  return ((Math.imul(seed ^ 0x46b821, 2654435761) >>> 7) % 65521) / 65521;
}
function disk(c     , x        , y        , rx        , ry        , color        ) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), Math.max(0.1, ry), 0, 0, TAU);
  c.fill();
}
function polygon(c     , color        , ...points          ) {
  c.fillStyle = color;
  c.beginPath();
  c.moveTo(points[0], points[1]);
  for (let i = 2; i < points.length; i += 2) c.lineTo(points[i], points[i + 1]);
  c.closePath();
  c.fill();
}
function line(c     , color        , width        , x        , y        , toX        , toY        ) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(toX, toY);
  c.stroke();
}
function sky(w        , h        , wet         , hedges         , wall         , style        ) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  const c = canvas.getContext('2d') ;
  const gradient = c.createLinearGradient(0, 0, 0, h * 0.58);
  gradient.addColorStop(0, style===27 ? '#3b4866' : style===29 ? '#33475c' : style===20 ? '#192238' : style===23 ? '#33253f' : style===17 ? '#17273d' : style===19 ? '#271c35' : wet ? '#222737' : wall ? '#354958' : hedges ? '#313b4e' : '#282039');
  gradient.addColorStop(0.36, style===27 ? '#9e98ad' : style===29 ? '#779287' : style===20 ? '#40556e' : style===23 ? '#a06275' : style===17 ? '#4d6780' : style===19 ? '#744c61' : wet ? '#50526b' : wall ? '#8f8b72' : hedges ? '#6c7775' : '#854e59');
  gradient.addColorStop(0.72, style===27 ? '#dec7ba' : style===29 ? '#d4c893' : style===20 ? '#768b9d' : style===23 ? '#f3af7b' : style===17 ? '#8b9fad' : style===19 ? '#cc8f76' : wet ? '#84888d' : wall ? '#efc68d' : hedges ? '#d5ad7c' : '#e29a70');
  gradient.addColorStop(1, wet ? '#bbb59b' : '#f3bf89');
  c.fillStyle = gradient;
  c.fillRect(0, 0, w, h);
  const x = w * 0.71;
  const y = h * 0.18;
  const r = h * 0.079;
  const halo = c.createRadialGradient(x, y, r * 0.5, x, y, r * 2.9);
  halo.addColorStop(0, '#ffcc86a8');
  halo.addColorStop(1, '#ffba8100');
  c.fillStyle = halo;
  c.fillRect(0, 0, w, h * 0.42);
  disk(c, x, y, r, r, wet ? '#e0dec0' : '#f9d69d');
  for (let i = 0; i < 22; i++) {
    const xx = rng(i + 450) * w;
    const yy = h * 0.06 + rng(i + 75) * h * 0.32;
    disk(c, xx, yy, (0.025 + rng(i + 90) * 0.12) * w, (0.0015 + rng(i + 1) * 0.007) * h,
      i % 3 ? '#f4b58636' : '#6f49592d');
  }
  for (let row = 0; row < 3; row++) {
    c.beginPath();
    c.moveTo(0, h * 0.53);
    for (let i = 0; i <= 18; i++) {
      const xx = i * w / 18;
      const yy = h * (0.255 + row * 0.027 - rng(i + row * 32) * 0.067);
      c.lineTo(xx, yy);
    }
    c.lineTo(w, h * 0.53);
    c.fillStyle = wet ? ['#777683','#636778','#465266'][row] : ['#7b5865', '#655260', '#504752'][row];
    c.fill();
  }
  return canvas;
}

export function makeTrailArt(c     , pools         = [], hedges = false, wall = false, style = 0, seed = 38067) {
  const wet = pools.length > 0;
  let width = 960;
  let height = 540;
  let horizon = 135;
  let focal = 500;
  let skyArt = sky(width, height, wet, hedges, wall, style);
  let eye = 3.4;
  let cameraZ = -1;
  let cameraX = 0;
  let playerZ = 0;
  let heading = 0;
  const fragments = Array.from({ length: 64 }, () => ({ x: 0, y: 0, z: 0, vx: 0, vy: 0, vz: 0, birth: -10, color: '' }));
  let pushed = 0;
  function effect(trail       , kind        ) {
    if (kind !== 'wood' && kind !== 'light' && kind !== 'land' && kind !== 'air') return;
    const { x, y, z, time } = trail.state;
    const color = kind === 'light' ? '#d6eea5' : kind === 'air' ? '#f3dfbb' : '#dfab78';
    const count = kind === 'air' ? 7 : 15;
    for (let i = 0; i < count; i++) {
      const part = fragments[pushed++ % fragments.length];
      part.x = x;
      part.y = Math.max(.06,y + (kind === 'wood' ? .18 : -.06));
      part.z = z + .21;
      part.vx = (rng(i + pushed) - .5) * 3.7;
      part.vy = rng(i + pushed * 8) * 2.1 + .6;
      part.vz = rng(i + pushed * 7) * 2 + 3.5;
      part.birth = time;
      part.color = color;
    }
  }
  function resize(w        , h        ) {
    width = w;
    height = h;
    horizon = height * (w >= h ? 0.255 : 0.275);
    focal = Math.min(height * 0.94, width * 0.72);
    eye = (height * 0.81 - horizon) * 5.7 / focal;
    skyArt = sky(width, height, wet, hedges, wall, style);
  }
  function project(x        , y        , z        )    {
    const s = focal / Math.max(0.37, z - cameraZ);
    const offset = x + center(z) - cameraX - heading * (z - playerZ);
    return { x: width / 2 + offset * s, y: horizon + (eye - y) * s, s };
  }
  function quad(color        , x        , toX        , z        , toZ        ) {
    const a = project(x, 0, z);
    const b = project(toX, 0, z);
    const d = project(x, 0, toZ);
    const e = project(toX, 0, toZ);
    polygon(c, color, a.x, a.y, b.x, b.y, e.x, e.y, d.x, d.y);
  }
  function renderGroundField(orchard         , time        ) {
    const start = Math.floor((cameraZ + 0.4) * 2) / 2;
    const ground = c.createLinearGradient(0,horizon,0,height);
    ground.addColorStop(0, style===27 ? '#c9cccc' : style===29 ? '#607c58' : style===20 ? '#3b5066' : style===23 ? '#6b5865' : style===17 ? '#4e6372' : style===19 ? '#554457' : wet ? '#657066' : wall ? '#7b7a62' : hedges ? '#636f56' : orchard ? '#6d7355' : '#726a55');
    ground.addColorStop(1, style===27 ? '#9f9ea7' : style===29 ? '#3f654d' : style===20 ? '#263547' : style===23 ? '#534b58' : style===17 ? '#374e5a' : style===19 ? '#392f43' : wet ? '#344747' : wall ? '#4c594f' : hedges ? '#384e43' : orchard ? '#42574b' : '#514f43');
    c.fillStyle = ground;
    c.fillRect(0,horizon,width,height-horizon);
    for (let i = 132; i >= 0; i--) {
      const z = start + i * 0.75;
      const date = Math.floor(z * 2);
      const next = z + 0.76;
      quad(style===27 ? '#e9e0d5' : style===29 ? '#859b64' : style===20 ? '#c1a47b' : style===23 ? '#ab7e73' : style===17 ? '#5f6d73' : style===19 ? '#74616a' : wet ? '#7b7659' : hedges ? '#a08862' : orchard ? '#8d8a60' : '#a5825f', -3.69, 3.69, z, next);
      quad(style===27 ? (date%5?'#b9b2b5':'#b1a9b0') : style===29 ? (date%5?'#b6a480':'#ad9b77') : style===20 ? (date%5?'#627182':'#67788a') : style===23 ? (date%5?'#d8a58d':'#d3a18e') : style===17 ? '#82918f' : style===19 ? '#987274' : wet ? (date % 5 ? '#928d67' : '#8c875e') : hedges ? (date % 5 ? '#bfa27b' : '#b8a17b') : orchard ? (date % 5 ? '#baa676' : '#b7a374') : (date % 5 ? '#c39970' : '#c09770'), -3.46, 3.46, z, next);
      if (date % 3 === 0 && z > cameraZ + 0.75) {
        const stone = project((rng(date) - 0.5) * 6.3, 0.001, z);
        disk(c, stone.x, stone.y, stone.s * 0.06, stone.s * 0.015, '#72564462');
      }
      if (date % 2 === 0) {
        for (const side of [-1,1]) {
          const foot = project(side * (3.68 + rng(date + side) * 0.54), 0, next);
          const sz = foot.s;
          polygon(c, orchard ? '#87936a' : '#8e875f', foot.x,foot.y,foot.x - sz * 0.14,foot.y-sz*0.11,
            foot.x,foot.y-sz*0.08,foot.x+sz*0.10,foot.y-sz*0.15,foot.x+sz*0.07,foot.y);
        }
      }
    }
    if (wet) {
      for (const pool of pools) water(pool,time);
      return;
    }
    for (const z of style===27 ? saltGaps : style===29 ? meadowGaps : style===20 ? shadowGaps : style===23 ? fairGaps : style===17 ? [207,456,708,895,1307] : style===19 ? valleyCrossings : wall ? wallGaps : hedges ? hedgeGaps : pits) {
      if (z < cameraZ + 0.4 || z > cameraZ + 95) continue;
      quad('#e49f70', -3.48, 3.48, z - 0.16, z + 0.03);
      quad('#2d2a36', -3.48, 3.48, z, z + (style===27 || style===29 ? 2.84 : style===20 || style===23 ? 2.75 : style===17 || style===19 ? 2.62 : wall ? 2.65 : hedges ? 2.45 : PIT_WIDTH));
      quad('#735747', -3.48, 3.48, z + (style===27 || style===29 ? 2.84 : style===20 || style===23 ? 2.75 : style===17 || style===19 ? 2.62 : wall ? 2.65 : hedges ? 2.45 : PIT_WIDTH) - 0.3, z + (style===27 || style===29 ? 2.84 : style===20 || style===23 ? 2.75 : style===17 || style===19 ? 2.62 : wall ? 2.65 : hedges ? 2.45 : PIT_WIDTH));
      for (let i = -3; i <= 3; i++) {
        const a = project(i, 0.015, z - 0.19);
        const b = project(i, 0.015, z + 0.15);
        line(c, '#ead2a0', a.s * 0.052, a.x, a.y, b.x, b.y);
      }
    }
  }
  function water(pool      , time        ) {
    if (pool.from > cameraZ + 93 || pool.to < cameraZ + .4) return;
    const from = Math.max(cameraZ + .4,pool.from);
    const to = pool.to;
    quad('#5a605b',-4.02,4.02,from,to);
    quad('#343f51',-3.7,3.7,from,to);
    for (let z = Math.ceil(from) + .7; z < to; z += 1.2) {
      const ripple = project(Math.sin(time*1.8 + z)*2.6,-.02,z);
      disk(c,ripple.x,ripple.y,ripple.s*.39,ripple.s*.024,'#758d8a78');
    }
    for (const [a,b] of pool.bridge) {
      const start = Math.max(from,a);
      if (start >= b) continue;
      quad('#706f5f',-.85,.85,start,b);
      for (let z = start; z < b; z += 0.72) {
        quad('#a8a48c',-.74,.74,z,Math.min(z + .58,b));
      }
    }
    for (const log of pool.logs) {
      const start = Math.max(from,log.from);
      if (start >= log.to) continue;
      const phase = logPhase(log,time);
      const span = phase > 0.45 ? .76 : .86;
      quad(phase >= 1 ? '#455465' : '#57483f',log.x-span,log.x+span,start,log.to);
      if (phase < 1) {
        quad(phase > .65 ? '#897b62' : '#b79162',log.x-.68,log.x+.68,start,log.to);
        quad('#705a4c',log.x-.52,log.x-.43,start,log.to);
        quad('#d0ad77',log.x+.05,log.x+.13,start,log.to);
      }
      if (phase > .30) {
        for (let j = 0; j < 4; j++) {
          const bubble = project(log.x + (j % 2 ? -0.82 : 0.82), .05 + (time*.92 + j*.18) % .30,
            start + (log.to-start)*j/4);
          disk(c,bubble.x,bubble.y,bubble.s*.06,bubble.s*.045,'#95c7b57d');
        }
      }
    }
  }
  function hedgeWall(z        , side        , i        ) {
    const p = project(side * (4.17 + rng(i+412) * .53),0,z);
    const s = p.s;
    if (p.x < -2.6*s || p.x > width+2.6*s) return;
    const height = (1.03 + rng(i+76)*.65)*s;
    disk(c,p.x,p.y,.91*s,.14*s,'#27383071');
    const left = p.x-.75*s;
    const y=p.y-.10*s;
    polygon(c,'#344a41',left,y,left-.12*s,y-height*.57,left+.24*s,y-height,
      left+.93*s,y-height*1.11,left+1.47*s,y-height*.65,left+1.22*s,y);
    for(let j=0;j<7;j++) {
      const x=left+(j/6)*1.32*s;
      const yy=y-(.24+rng(i+j+66)*.65)*height;
      disk(c,x,yy,.18*s,.23*s,j%2 ? '#576c50' : '#49604a');
      if(j%3===0) line(c,'#81916a',s*.027,x-.04*s,yy+.08*s,x+.11*s,yy-.20*s);
    }
  }
  function limestone(fromX       ,toX       ,z       , height       , trim=false) {
    const a=project(fromX,0,z), b=project(toX,0,z);
    const topA=project(fromX,height,z), topB=project(toX,height,z);
    const farA=project(fromX,height,z+.55), farB=project(toX,height,z+.55);
    polygon(c,trim?'#b6a587':'#928e79',a.x,a.y,b.x,b.y,topB.x,topB.y,topA.x,topA.y);
    polygon(c,'#cbbb95',topA.x,topA.y,topB.x,topB.y,farB.x,farB.y,farA.x,farA.y);
    line(c,trim?'#efcb8d':'#ad9f86',a.s*.052,topA.x,topA.y,a.x,a.y);
    for(let j=1;j<4;j++){
      const y=j/4;
      line(c,'#716d6555',a.s*.026,topA.x,topA.y+(a.y-topA.y)*y,topB.x,topB.y+(b.y-topB.y)*y);
    }
  }
  function wallGate(z       ,x       ,w       ,time       ) {
    limestone(-4.3,x-w,z,2.12,true);
    limestone(x+w,4.3,z,2.12,true);
    const stone=project(x,2.63,z);
    const base=project(x,0,z);
    const glow=stone.s*(.48+Math.sin(time*3)*.05);
    disk(c,stone.x,stone.y,glow,glow,'#f1b95940');
    disk(c,stone.x,stone.y,stone.s*.11,stone.s*.16,'#f9db98');
    quad('#ebc18191',x-w*.86,x+w*.86,z-.65,z-.35);
    const flag=project(x,0,z-3.4);
    disk(c,flag.x,flag.y,base.s*.25,base.s*.045,'#e1c799');
  }
  function forkArt(time        , options          , bypass         , lostLane        ) {
    if (playerZ < FORK.sign - 40 || playerZ > FORK.end + 6) return;
    for (let lane=0;lane<3;lane++) {
      const x=(lane-1)*2.2;
      for (let from=FORK.split;from<FORK.end;from+=1.2) {
        if(from < cameraZ+.4) continue;
        const to=Math.min(FORK.end,from+1.24);
        const chosen = bypass ? lane===1 : lane===lostLane;
        quad(chosen ? bypass ? '#b4b580' : '#a97869' : '#cfb28a',x-1.01,x+1.01,from,to);
        quad('#827853',x-.99,x-.94,from,to);
        quad('#827853',x+.94,x+.99,from,to);
      }
      if (FORK.choose - 5 > cameraZ && options[lane]) {
        const sign=project(x,1.56,FORK.choose-5);
        const s=sign.s;
        line(c,'#665346',s*.065,sign.x,sign.y,sign.x,sign.y+s*1.56);
        disk(c,sign.x,sign.y,s*.46,s*.43,bypass&&lane===1 ? '#cfddab' : '#efe1b0');
        c.font=Math.max(15,s*.52)+'px system-ui';
        c.textAlign='center';
        c.textBaseline='middle';
        c.fillText(bypass&&lane===1 ? '➜' : options[lane],sign.x,sign.y);
      }
      if(lane===lostLane && FORK.end-.5 > cameraZ+.25) {
        const wall=project(x,0,FORK.end-.5);
        polygon(c,'#465446',wall.x-wall.s,wall.y,wall.x-wall.s,wall.y-wall.s*1.25,
          wall.x+wall.s,wall.y-wall.s*1.25,wall.x+wall.s,wall.y);
        for(let j=0;j<4;j++) disk(c,wall.x+wall.s*(j*.44-.66),wall.y-wall.s*(1.08+Math.sin(time*3+j)*.04),wall.s*.26,wall.s*.25,'#617553');
      }
    }
    if(FORK.lamp > cameraZ+.5) lantern(-3.31,FORK.lamp,true);
  }
  function building(z        , side        , index        ) {
    const x = side * (4.65 + rng(index + 37) * 1.1);
    const p = project(x, 0, z);
    const size = p.s;
    const body = (1.1 + rng(index + 730) * 0.64) * size;
    const wallH = (2.25 + rng(index + 53) * 1.74) * size;
    const wallW = (1.65 + rng(index + 11) * 0.44) * size;
    const f = p.x - wallW * 0.5;
    if (f > width + size || f + wallW < -size) return;
    const y = p.y - wallH;
    const dx = -side * body * 0.45;
    polygon(c, index % 2 ? '#684654' : '#84594f', f, y, f + dx, y - size * 0.27, f + dx, p.y - size * 0.25, f, p.y);
    polygon(c, '#956a60', f, y, f + wallW, y, f + wallW, p.y, f, p.y);
    c.fillStyle = '#594553';
    c.fillRect(f + wallW * 0.38, p.y - size * 0.84, wallW * 0.24, size * 0.84);
    polygon(c, '#703e45', f - size * 0.16,y, f+wallW*0.49,y-size*0.92, f+wallW+size*0.13,y);
    polygon(c, '#bd785f', f-size*0.16,y, f+wallW*0.49,y-size*0.92, f+wallW*0.44,y-size*0.53);
    for (let row = 0; row < 4; row++) {
      const py = y + size * (0.23 + row * 0.32);
      line(c, '#c68d7357', size * 0.015, f,py, f+wallW,py);
    }
    for (let j = 0; j < 2; j++) {
      const xx = f + wallW * (0.23 + j * 0.55);
      const yy = y + size * 0.53;
      c.fillStyle = '#5b4b57';
      c.fillRect(xx - size * 0.15, yy, size * 0.3, size * 0.54);
      c.fillStyle = '#eaae74';
      c.fillRect(xx - size * 0.10, yy + size * 0.06, size * 0.2, size * 0.39);
      line(c, '#9d635b', size * 0.024, xx, yy, xx, yy + size * 0.47);
    }
  }
  function tree(z        , side        , i        ) {
    const p = project(side * (4.3 + rng(i + 8) * 2.8), 0, z);
    const s = p.s;
    if (p.x < -2.2 * s || p.x > width + 2.2 * s) return;
    const lift = (1.72 + rng(i + 900) * 1.2) * s;
    disk(c, p.x - s * 0.44, p.y - s * 0.04, s * 0.92, s * 0.16, '#2437334f');
    line(c, '#594b42', 0.24*s, p.x,p.y,p.x+side*0.18*s,p.y-lift);
    line(c, '#997651', 0.065*s, p.x-0.065*s,p.y-0.2*s,p.x+side*0.13*s,p.y-lift);
    disk(c, p.x, p.y - lift, s * 0.93, s * 0.73, '#394e44');
    disk(c, p.x - s * 0.37, p.y - lift-s*0.17, s * 0.62, s * 0.61, '#59674d');
    disk(c, p.x + s * 0.39, p.y - lift-s*0.09, s * 0.63, s * 0.52, '#50644e');
    disk(c, p.x + s * 0.07, p.y - lift-s*0.43, s * 0.62, s * 0.46, '#768361');
    for (let j = 0; j < 5; j++) {
      disk(c, p.x + (rng(i+j)-0.5)*1.16*s, p.y-lift+(rng(i+j+51)-0.6)*0.65*s,
        s*0.043, s*0.042, j % 2 ? '#c9825e' : '#d69d64');
    }
  }
  function brush(z        , index        ) {
    for (let side = -1; side <= 1; side += 2) {
      const px = side * (3.79 + rng(index + side + 192) * 0.8);
      const p = project(px, 0, z);
      const s = p.s;
      if (p.x < -s || p.x > width + s || p.y > height + s) continue;
      const lift = 0.32 + rng(index + side + 77) * 0.33;
      disk(c, p.x-side*s*.13,p.y,s*.62,s*.10,'#303c393e');
      disk(c, p.x,p.y-s*lift*.47,s*.53,s*lift*.56,'#4a5947');
      for (let i = 0; i < 7; i++) {
        const x = p.x + (i - 3) * s * .12;
        const y = p.y + rng(index + i * 7) * s * .05;
        const top = y - (0.19 + rng(index + i * 19 + side) * lift) * s;
        const bend = (rng(index + i * 23) - .5) * s * .22;
        polygon(c, i % 2 ? '#788060' : '#636f53', x - s * .06,y,x+bend,top,x+s*.025,y);
        if ((index+i+side) % 4 === 0) disk(c,x+bend,top,s*.035,s*.038,'#d6a476');
      }
      if ((index + side) % 3 === 0) {
        const rock = project(px * 1.16,0,z + .22);
        polygon(c,'#776e61',rock.x-rock.s*.19,rock.y,rock.x-rock.s*.12,rock.y-rock.s*.14,
          rock.x+rock.s*.06,rock.y-rock.s*.18,rock.x+rock.s*.19,rock.y-rock.s*.03,rock.x+rock.s*.13,rock.y);
      }
    }
  }
  function lantern(x        , z        , lit         ) {
    const p = project(x, 0, z);
    const s = p.s;
    line(c, '#514352', s * 0.09, p.x,p.y,p.x,p.y-s*1.65);
    line(c, '#534754', s * 0.07, p.x,p.y-s*1.63,p.x+s*0.35,p.y-s*1.63);
    if (lit) disk(c, p.x+s*0.3,p.y-s*1.41,s*0.51,s*0.53, '#ffd07026');
    c.fillStyle = '#514352';
    c.fillRect(p.x+s*0.16,p.y-s*1.64,s*0.29,s*0.38);
    c.fillStyle = lit ? '#ffdc92' : '#987b72';
    c.fillRect(p.x+s*0.20,p.y-s*1.59,s*0.21,s*0.26);
  }
  function prop(item       , t        , coinHeight                     ) {
    const z = item.z;
    const x = item.kind === 'stall' ? stallX(item,t) : item.kind === 'roller' ? rollerX(item,t) : item.kind === 'bug' ? bugX(item,t) : item.x;
    const p = project(x, 0, z);
    const s = p.s;
    if (p.x < -2*s || p.x > width + 2*s || p.y > height + 1.4*s) return;
    if(item.kind==='vent'){
      const beat=(t+item.offset)%4.4;
      disk(c,p.x,p.y,s*.57,s*.17,'#283445');
      disk(c,p.x,p.y-s*.03,s*.38,s*.093,'#e9ad745d');
      for(let i=0;i<5;i++){
        const lift=beat>2.3 ? ((beat*1.7+i*.19)%1)*1.12 : .12+i*.04;
        disk(c,p.x+Math.sin(beat*4+i)*s*.16,p.y-s*lift,s*(.19+lift*.12),s*(.08+lift*.14),beat>2.3?'#e4c3abc2':'#b8d9dd51');
      }
      return;
    }
    if(item.kind==='stall'){
      const turn=(t+item.offset)%4;
      c.fillStyle='#654252';c.fillRect(p.x-s*.58,p.y-s*.81,s*1.16,s*.68);
      disk(c,p.x-s*.41,p.y-s*.13,s*.17,s*.19,'#423544');
      disk(c,p.x+s*.41,p.y-s*.13,s*.17,s*.19,'#423544');
      for(let i=0;i<6;i++)c.fillStyle=i%2?'#ffca9d':'#428481',c.fillRect(p.x+s*(-.72+i*.24),p.y-s*.99,s*.24,s*.25);
      if(turn<.5 || turn>2&&turn<2.5)disk(c,p.x+s*.49,p.y-s*1.11,s*.19,s*.19,'#ffe5a1');
      return;
    }
    if(item.kind==='balloon'){
      const sway=Math.sin(t*5+z)*s*.08;
      disk(c,p.x,p.y,s*.55,s*.11,'#4d3e5070');
      for(let i=-1;i<=1;i++){
        const bx=p.x+i*s*.34+sway, by=p.y-s*(.4+(!i?.14:0));
        line(c,'#e4caac',s*.024,bx,by,p.x,p.y);
        disk(c,bx,by,s*.25,s*.33,i===0?'#fa9b69':i>0?'#c67987':'#51aaa2');
        disk(c,bx-s*.07,by-s*.1,s*.046,s*.087,'#ffedc3a9');
      }
      return;
    }
    if(item.kind === 'lion'){
      const pose=lionPose(item,t);
      const arm=project(pose.arm,.55,z);
      const other=project(item.x + Math.sign(item.x)*.8,.18,z+.08);
      line(c,'#9fa6aa',s*.06,p.x,p.y-s*.45,other.x,other.y);
      for(let j=0;j<5;j++)disk(c,p.x+(other.x-p.x)*j/4,p.y-s*.45+(other.y-p.y+s*.45)*(j/4),s*.047,s*.048,'#bcaaa1');
      disk(c,p.x,p.y-s*.35,s*.55,s*.34,'#b09568');
      const head=p.x-s*.22*Math.sign(item.x);
      disk(c,head,p.y-s*.64,s*.29,s*.33,'#735255');
      disk(c,head,p.y-s*.59,s*.20,s*.19,'#d0a978');
      disk(c,head-s*.07,p.y-s*.65,s*.026,s*.037,'#392e3a');
      disk(c,head+s*.07,p.y-s*.65,s*.026,s*.037,'#392e3a');
      if(pose.phase>.65&&pose.phase<2.55){
        line(c,'#d6b280',s*.13,p.x,p.y-s*.44,arm.x,arm.y-(pose.reach?0:s*.19));
        disk(c,arm.x,arm.y-(pose.reach?0:s*.19),s*.13,s*.095,'#ebc998');
        if(pose.reach)disk(c,arm.x,arm.y,s*.26,s*.12,'#e7bf8e5e');
      }
      return;
    }
    if (item.kind === 'arrow') {
      const volley = arrowPosition(item,t);
      if (volley.phase < 1.8) {
        const start=project(-3.6,.02,z), end=project(3.6,.02,z);
        line(c,volley.phase>1.4 ? '#fbd186' : '#eac38b81',start.s*.055,start.x,start.y,end.x,end.y);
      } else if (volley.phase <= 2.7) {
        const tip=project(volley.x,.34,z);
        const tail=project(volley.x + (item.x>0 ? .65 : -.65),.34,z);
        line(c,'#ffd68c',tip.s*.05,tip.x,tip.y,tail.x,tail.y);
        disk(c,tip.x,tip.y,tip.s*.13,tip.s*.075,'#fff1bf');
      }
      return;
    }
    if (item.kind === 'coin') {
      const height = coinHeight(z) + 0.10;
      const pp = project(x, height + Math.sin(t * 5 + z * 0.4) * 0.042, z);
      const flip = 0.48 + Math.abs(Math.cos(t * 5 + z * 0.19)) * 0.52;
      disk(c, pp.x, pp.y, s * 0.25, s * 0.25, '#ffd17f41');
      disk(c, pp.x, pp.y, s * 0.155 * flip, s * 0.177, '#b87755');
      disk(c, pp.x, pp.y - s * 0.012, s * 0.12 * flip, s * 0.14, '#ffdb85');
      return;
    }
    disk(c, p.x + 0.18*s, p.y + 0.035*s, s*0.55, s*0.15, '#48354168');
    if(item.kind === 'roller') {
      c.save();
      c.translate(p.x,p.y-s*.32);c.rotate(t*2);
      disk(c,0,0,s*.43,s*.37,'#797578');
      disk(c,-s*.08,-s*.08,s*.31,s*.26,'#aaa092');
      for(let j=0;j<4;j++){
        c.rotate(PI/2);line(c,'#6a655f',s*.026,0,0,s*.31,s*.14);
      }
      c.restore();
      return;
    }
    if (item.kind === 'bug') {
      disk(c,p.x,p.y-s*0.16,s*0.43,s*0.21,'#51445b');
      disk(c,p.x,p.y-s*0.23,s*0.38,s*0.14,'#8b5670');
      for (let j = -1; j <= 1; j += 2) {
        line(c, '#5c4360', s*0.035,p.x+j*s*0.13,p.y-s*0.29,p.x+j*s*0.19,p.y-s*(0.44+Math.sin(t*6)*0.018));
        disk(c,p.x+j*s*0.185,p.y-s*0.43,s*0.073,s*0.071,'#ebcaac');
        disk(c,p.x+j*s*0.176,p.y-s*0.44,s*0.03,s*0.035,'#392a40');
      }
      return;
    }
    const beam = item.kind === 'beam';
    const h = beam ? 0.52 : 0.74;
    const r = beam ? 0.65 : 0.45;
    const a = project(x-r,h,z-0.38);
    const b = project(x+r,h,z-0.38);
    const d = project(x-r,h,z+0.40);
    const e = project(x+r,h,z+0.40);
    const fa = project(x-r,0,z-0.38);
    const fb = project(x+r,0,z-0.38);
    const rear = project(x+r,0,z+0.40);
    const rich = item.kind === 'shard';
    const spring = item.kind === 'spring';
    polygon(c,rich ? '#8b9c69' : '#a96e47', b.x,b.y,e.x,e.y,rear.x,rear.y,fb.x,fb.y);
    polygon(c,rich ? '#d6cf83' : '#efbd78', a.x,a.y,b.x,b.y,e.x,e.y,d.x,d.y);
    polygon(c,rich ? '#7d8152' : '#936044', a.x,a.y,b.x,b.y,fb.x,fb.y,fa.x,fa.y);
    line(c, '#f4c082',s*0.065,a.x,a.y,b.x,b.y);
    line(c, '#c89563',s*0.064,a.x,a.y,fa.x,fa.y);
    line(c, '#c89563',s*0.065,a.x+0.06*s,a.y+0.07*s,fb.x-0.07*s,fb.y-0.07*s);
    line(c, '#c89563',s*0.065,b.x-0.06*s,b.y+0.07*s,fa.x+0.07*s,fa.y-0.07*s);
    line(c, '#ac7551',s*0.055,fa.x,fa.y,fb.x,fb.y);
    if (rich || spring) {
      const xx = (a.x + b.x) / 2;
      const yy = (a.y + fa.y) / 2;
      polygon(c,'#5e554a',xx,yy-s*0.19,xx+s*0.18,yy,xx,yy+s*0.19,xx-s*0.18,yy);
      polygon(c,rich ? '#d3ec9f':'#f2d590',xx,yy-s*0.13,xx+s*0.095,yy,xx,yy+s*0.13,xx-s*0.095,yy);
    }
  }
  function pilgrim(trail       , girl         , sprite                          ) {
    const a = trail.state;
    const shadow = project(a.x, 0, a.z);
    const p = project(a.x, a.y, a.z);
    if (a.y > -0.07) disk(c,shadow.x,shadow.y,shadow.s*0.36,shadow.s*0.10,'#392e3988');
    c.save();
    c.translate(p.x,p.y);
    c.scale(p.s,p.s);
    c.rotate(a.vx * 0.028);
    const gait = a.grounded ? Math.sin(a.time * 18) * 0.17 : -0.09;
    const bob = a.grounded ? Math.abs(gait) * 0.085 : 0;
    c.translate(0,-bob);
    if (sprite?.complete && sprite.naturalWidth && sprite.naturalHeight) {
      const height = 1.30;
      const proportionalWidth = height * (sprite.naturalWidth / sprite.naturalHeight);
      c.drawImage(sprite,-proportionalWidth/2,-height,proportionalWidth,height);
      c.restore();
      return;
    }
    c.lineCap = 'round';
    line(c,'#513849',0.16,-0.11,-0.52,-0.16+gait,-0.11);
    line(c,'#665052',0.15,0.11,-0.53,0.15-gait,-0.12);
    disk(c,-0.16+gait,-0.084,0.107,0.10,'#ba8866');
    disk(c,0.15-gait,-0.077,0.105,0.10,'#d5a17c');
    line(c,'#bf8e72',0.102,-0.24,-0.8,-0.35-gait*.14,-0.59+gait*.55);
    line(c,'#d9a081',0.11,0.24,-0.82,0.36+gait*.14,-0.59-gait*.55);
    polygon(c,'#99826a',-0.22,-0.92,0.21,-0.92,0.28,-0.48,0.12,-0.51,0.06,-0.47,-0.13,-0.52,-0.27,-0.47);
    line(c,'#5f4149',0.065,-0.24,-0.56,0.24,-0.56);
    disk(c, -0.02,-0.73,0.23,0.18,'#7a514e');
    disk(c, -0.02,-0.76,0.21,0.157,'#8e6254');
    line(c,'#a7785e',0.024,-0.16,-0.76,0.11,-0.77);
    disk(c,0,-1.01,0.189,0.17,'#d7a484');
    disk(c,0,-1.095,0.24,0.224,'#583643');
    disk(c,-0.029,-1.16,0.191,0.145,'#79504c');
    polygon(c,'#9d6b58',-0.19,-1.22,-0.09,-1.33,0.03,-1.27,0.13,-1.28,0.18,-1.13,0.054,-1.23,-0.08,-1.16);
    if (girl) for (let i=0;i<6;i++) disk(c,-0.08-i*0.017,-0.98+i*0.047,0.074-i*.006,0.065,'#543540');
    c.restore();
  }
  function paint(trail       , girl         , marker                                         , fork                                                           , sprite                          ) {
    const a = trail.state;
    playerZ = a.z;
    cameraZ = a.z - 5.7;
    cameraX = center(a.z) + a.x * 0.55;
    heading = (center(a.z + 0.5) - center(a.z - 0.5)) * 0.67;
    c.drawImage(skyArt,0,0);
    c.save();
    c.translate(Math.sin(a.time * 74) * a.shake * 11, 0);
    renderGroundField(a.z > 540,a.time);
    if(style===17){
      for(let i=0;i<5;i++){
        const by=horizon+18+i*24;
        disk(c,width*(i%2?.82:.16),by,width*.36,height*.023,'#a4c2ca31');
      }
    }
    if(style===20){
      const opacity=.16+.12*Math.sin(a.z*.053);
      c.globalAlpha=opacity;
      for(let i=0;i<7;i++){
        const bx=width*(.12+i*.14)+Math.sin(a.time*.55+i)*width*.13;
        disk(c,bx,horizon+height*(.045+i*.024),width*.33,height*.031,'#c4d5df');
      }
      c.globalAlpha=1;
      for(let i=0;i<6;i++){
        const z=Math.floor(a.z/15)*15+i*15;
        if(z>cameraZ+1){lantern(i%2===0?-3.25:3.25,z,true);}
      }
    }
    if(style===27){
      for(const source of saltGusts){
        if(source+17<cameraZ+1 || source-17>cameraZ+88)continue;
        const beat=saltPhase(a.time,source,seed);
        const strength=gust(beat);
        for(let i=0;i<5;i++){
          const depth=source-11+i*5, sign=i%2===0?-1:1;
          if(depth<cameraZ+.8)continue;
          const start=project(sign*3.25,1.15,depth);
          const tail=project(sign*(3.1-(.4+strength)*.9),1.1,depth);
          const stand=project(sign*3.25,0,depth);
          line(c,'#706675',Math.max(1,start.s*.045),stand.x,stand.y,start.x,start.y);
          line(c,beat>1.45?'#f7e5cb':'#b79a89',Math.max(1,start.s*.071),start.x,start.y,tail.x,tail.y);
          if(strength>.15){
            const drift=project(0,.25,depth);
            c.globalAlpha=strength*.48;disk(c,drift.x,drift.y,drift.s*3.1,drift.s*.17,'#f4eeef');c.globalAlpha=1;
          }
        }
      }
      if(trail.finish-36<cameraZ+88 && trail.finish-36>cameraZ+.8){
        limestone(2.65,3.52,trail.finish-36,4.9);
      }
    }
    if(style===29){
      for(const source of meadowFloods){
        if(source+18<cameraZ+1 || source-18>cameraZ+88)continue;
        const level=highWater(a.time,source);
        for(let i=0;i<9;i++){
          const begin=source-18+i*4;
          if(begin<cameraZ+.75)continue;
          const inner=2.1-level*.88;
          const edge=i%2?'#507c7d80':'#69919381';
          quad(edge,-3.48,-inner,begin,begin+4);
          quad(edge,inner,3.48,begin,begin+4);
        }
      }
      const downpour=.38+.3*Math.sin(a.time*.76);
      c.globalAlpha=downpour;
      for(let i=0;i<17;i++){
        const x=(i*193-a.time*71)%width;
        const y=horizon+((i*83+a.time*221)%(height-horizon));
        line(c,'#c6dfe0',1,x,y,x-4,y+13);
      }
      c.globalAlpha=1;
    }
    if (fork) forkArt(a.time,fork.options,fork.bypass,fork.lostLane);
    let index = Math.floor((cameraZ + 91) / 3.8);
    const cutoff = cameraZ + 0.8;
    let cursor = 0;
    for (; index * 3.8 > cutoff; index--) {
      const z = index * 3.8;
      while (cursor < trail.things.length && trail.things[cursor].z > z) {
        const item = trail.things[cursor++];
        if (!item.removed && item.z < cameraZ + 91) prop(item, item.kind === 'arrow' || item.kind === 'roller' || item.kind === 'stall' || item.kind === 'vent' || item.kind === 'lion' || item.kind === 'bug' ? a.enemyTime : a.time,trail.coinHeight);
      }
      if(style===17 || style===19){
        if(index%2===0){
          const side=index%4===0?-1:1;
          limestone(side<0?-5.2:4.02,side<0?-4.02:5.2,z,style===17?.72:1.15);
        }
      } else if(wall) {
        for(const gate of wallOpenings) if(gate.z >= z && gate.z < z+3.8) wallGate(gate.z,gate.x,gate.width,a.time);
        if(index%2===0) limestone(index%4===0?-5.2:4.35,index%4===0?-4.35:5.2,z,1.62);
      } else if (index % 2 === 0) {
        const side = index % 4 === 0 ? 1 : -1;
        if (hedges) hedgeWall(z,side,index);
        else if (!wet && z < 530 && index % 8 !== 0) building(z, side, index);
        else tree(z, side, index);
      } else if (hedges) hedgeWall(z,index % 4 === 1 ? 1 : -1,index);
      else tree(z, index % 4 === 1 ? 1 : -1, index);
      brush(z, index);
      if (Math.floor(z / trail.interval) !== Math.floor((z - 3.8) / trail.interval)) {
        lantern(-3.46,z,z <= a.checkpoint + 4);
        lantern(3.46,z,z <= a.checkpoint + 4);
      }
      if (z >= trail.finish && z - 3.8 < trail.finish) {
        lantern(-2.9,z,true);
        lantern(2.9,z,true);
        const marker = project(0,1.9,z);
        if (hedges) {
          const s = marker.s;
          polygon(c,'#686557',marker.x-s*.97,marker.y+s*1.9,marker.x-s*.97,marker.y,
            marker.x+s*.97,marker.y,marker.x+s*.97,marker.y+s*1.9);
          polygon(c,'#f2cc88',marker.x-s*.57,marker.y+s*1.9,marker.x-s*.57,marker.y+s*.37,
            marker.x+s*.57,marker.y+s*.37,marker.x+s*.57,marker.y+s*1.9);
        }
        line(c,'#b4805b',marker.s*.06,marker.x,marker.y,marker.x,marker.y+marker.s*1.9);
        polygon(c,'#d8aa73',marker.x,marker.y,marker.x+marker.s*0.72,marker.y+marker.s*0.15,marker.x,marker.y+marker.s*0.35);
      }
    }
    if (a.reveal > a.z - 1 && a.reveal < a.z + 47) {
      const shard = trail.things.find(item => item.kind === 'shard' && item.z === a.reveal && !item.removed);
      if (shard) {
        const mark = project(shard.x,2.1,a.reveal);
        line(c,'#635753',mark.s*.07,mark.x, mark.y,mark.x,mark.y + mark.s*2.1);
        polygon(c,'#d4e9a9',mark.x,mark.y,mark.x-mark.s*.72,mark.y+mark.s*.12,mark.x,mark.y+mark.s*.43);
      }
    }
    if (marker && marker.z > a.z - 0.8) {
      const p = project(3.15, 1.45, marker.z);
      line(c,'#594354',p.s*.1,p.x,p.y,p.x,p.y+p.s*1.45);
      disk(c,p.x,p.y,p.s*.57,p.s*.57,'#31293c');
      disk(c,p.x,p.y,p.s*.49,p.s*.49,'#efcf9b');
      c.font = Math.max(10,p.s*.56)+'px system-ui';
      c.textAlign = 'center';
      c.textBaseline = 'middle';
      c.fillText(marker.word.emoji,p.x,p.y);
    }
    const boss=trail.boss();
    if (boss && boss.phase !== 'complete' && trail.arena) {
      const mark=project((boss.lane-1)*2.1,0,a.z+3.4);
      if(boss.phase==='opening') {
        disk(c,mark.x,mark.y,mark.s*.76,mark.s*.18,'#f8cb898a');
        c.fillStyle='#ffe7ad';c.textAlign='center';c.font='bold '+mark.s*.42+'px system-ui';
        c.fillText('↓',mark.x,mark.y-mark.s*.32);
      } else if(boss.phase==='warning'||boss.phase==='attack'){
        const lanew=(boss.lane-1)*2.1;
        if(boss.move==='wave')quad('#fa9b616b',-3.35,3.35,a.z+1,a.z+8);
        else quad('#ef9b687a',lanew-.7,lanew+.7,a.z+.8,a.z+7);
      }
      const p=project((boss.lane-1)*1.58,0,trail.arena+15);
      const s=p.s;
      const h= p.y-s*(boss.phase==='opening'?1.5:2.8);
      disk(c,p.x,p.y,s*1.53,s*.21,'#301d3382');
      polygon(c,'#654060',p.x,p.y-s*1.3,p.x-s*2.5,h-s*.24,p.x-s*1.9,h+s*1.4,
        p.x-s*1.04,h+s*1.06,p.x,h+s*1.61,p.x+s*1.1,h+s*1.05,p.x+s*1.9,h+s*1.25,p.x+s*2.45,h-s*.24);
      disk(c,p.x,p.y-s*1.28,s*.72,s*1.09,'#83505c');
      disk(c,p.x,h,s*.58,s*.45,'#9a6067');
      polygon(c,'#c68c74',p.x-s*.40,h-s*.16,p.x-s*.66,h-s*.71,p.x-s*.12,h-s*.38,
        p.x+s*.14,h-s*.36,p.x+s*.62,h-s*.72,p.x+s*.45,h-s*.15);
      for(let i=-1;i<=1;i+=2)disk(c,p.x+i*s*.19,h-s*.07,s*.065,s*.09,'#f8cf80');
      c.fillStyle='#f2c396';c.textAlign='center';c.font='700 '+Math.max(15,s*.36)+'px system-ui';
      c.fillText(BOSS_UI.apollyon,p.x,h-s*1.05);
      for(let i=0;i<3;i++)disk(c,p.x+(i-1)*s*.33,h-s*1.29,s*.081,s*.074,i<boss.round?'#695666':'#e5a299');
      if(boss.phase==='warning'){
        c.fillStyle='#614450';c.fillRect(p.x-s*.76,h-s*1.56,s*1.52,5);
        c.fillStyle='#ffca8d';c.fillRect(p.x-s*.76,h-s*1.56,s*1.52*Math.min(1,boss.time/1.08),5);
      }
    }
    if (a.bubble || a.magnet) {
      const p = project(a.x, a.y + 0.73, a.z);
      disk(c,p.x,p.y,p.s*.67,p.s*.76,a.bubble ? '#a5d9d349' : '#edca754a');
    }
    if (!a.shield || Math.floor(a.time * 13) % 2) pilgrim(trail,girl,sprite);
    for (const part of fragments) {
      const dt = a.time - part.birth;
      if (dt < 0 || dt > .5) continue;
      const z = part.z + part.vz * dt;
      if (z <= cutoff) continue;
      const point = project(part.x + part.vx * dt, Math.max(.04, part.y + part.vy * dt - 4.5 * dt * dt), z);
      c.globalAlpha = 1 - dt * 2;
      disk(c,point.x,point.y,point.s * .055,point.s * .036,part.color);
    }
    c.restore();
  }
  return { resize, paint, effect };
}
