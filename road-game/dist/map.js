import { AVAILABLE, CHAPTERS, FORWARD, STATIONS } from './route.js';
import { MAP_UI, UI } from './strings.js';
import { clearedStages, openStage } from './travel-progress.js';

const layout = [
  [[14,73],[28,61],[47,68],[61,45],[83,32]],
  [[16,68],[36,68],[37,39],[62,36],[80,55]],
  [[13,81],[25,61],[52,51],[67,35],[82,17]],
  [[15,68],[31,41],[54,66],[67,30],[83,21]],
  [[14,34],[30,52],[49,66],[71,57],[83,32]],
  [[14,43],[32,58],[49,37],[66,60],[83,45]],
  [[13,79],[31,59],[44,32],[66,26],[84,48]],
  [[13,63],[27,43],[49,59],[66,37],[85,28]],
];
const colors = [
  ['#646054','#909678','#b0a073'],['#5e4f62','#887a80','#b49b8d'],['#4d6559','#90a179','#c8b68c'],
  ['#4e4b64','#887688','#ae8e8e'],['#3f485d','#62728a','#af887e'],['#556976','#879389','#c8be93'],
  ['#445467','#75928b','#afb1a2'],['#665878','#999082','#d9ab75'],
];
const byId =                                      (id       ) => document.getElementById(id)     ;
const canvas = byId                   ('diagram');
const c = canvas.getContext('2d') ;
const nodes = byId('nodes');
const details = byId('selected-text');
const start = byId                   ('open');
const prev = byId                   ('chapter-left');
const next = byId                   ('chapter-right');
const cleared = clearedStages();
const open = openStage(cleared);
let chapter = Math.min(7,Math.floor(open/5));
let current = Math.min(39,open);
const coordinates = (i       ) => [layout[chapter][i][0]*7.6, layout[chapter][i][1]*5.6];

function render() {
  const [shade, hill, pale] = colors[chapter];
  const gradient = c.createLinearGradient(0,0,760,560);
  gradient.addColorStop(0,hill);
  gradient.addColorStop(1,shade);
  c.fillStyle=gradient;
  c.fillRect(0,0,760,560);
  for (let i=0;i<20;i++) {
    const x=(i*91+chapter*77)%800, y=(i*173+chapter*92)%575;
    c.globalAlpha=.20;
    c.fillStyle=pale;
    c.beginPath();c.ellipse(x,y,27+i%3*13,11+i%7,0,0,Math.PI*2);c.fill();
  }
  c.globalAlpha=1;
  c.lineCap='round';
  for(let i=0;i<4;i++){
    const [ax,ay]=coordinates(i),[bx,by]=coordinates(i+1);
    c.beginPath();
    c.moveTo(ax,ay);
    c.bezierCurveTo(ax+(bx-ax)*.34,ay+(i%2?-27:26),bx-(bx-ax)*.30,by+(i%2?25:-24),bx,by);
    c.strokeStyle='#473d4c';c.lineWidth=20;c.stroke();
    c.strokeStyle=cleared.has(chapter*5+i)?'#e4c287':'#bdad8a';c.lineWidth=11;c.stroke();
  }
  const [sx,sy]=coordinates(1),[ex,ey]=coordinates(3);
  c.beginPath();c.moveTo(sx,sy);
  c.quadraticCurveTo((sx+ex)/2,Math.min(sy,ey)-110,ex,ey);
  c.strokeStyle='#e0c79e99';c.lineWidth=3;c.setLineDash([8,10]);c.stroke();c.setLineDash([]);
  nodes.replaceChildren();
  for(let i=0;i<5;i++){
    const k=chapter*5+i;
    const button=document.createElement('button');
    button.type='button';
    button.textContent=String(k+1);
    button.style.left=layout[chapter][i][0]+'%';
    button.style.top=layout[chapter][i][1]+'%';
    button.toggleAttribute('data-done',cleared.has(k));
    button.toggleAttribute('data-ready',k===open);
    button.setAttribute('aria-label',STATIONS[k+1]);
    button.setAttribute('aria-pressed',String(k===current));
    button.addEventListener('click',()=>{current=k;render();});
    nodes.append(button);
  }
  byId('chapter-name').textContent=CHAPTERS[chapter];
  prev.disabled=chapter===0;
  next.disabled=chapter===7;
  const strong=document.createElement('strong');
  strong.textContent=STATIONS[current]+' → '+STATIONS[current+1];
  const status=document.createElement('small');
  status.textContent=(FORWARD.has(current)?MAP_UI.forward:MAP_UI.side)+' · '+(!AVAILABLE.has(current)?MAP_UI.unavailable:current>open?MAP_UI.locked:cleared.has(current)?MAP_UI.replay:MAP_UI.ready);
  details.replaceChildren(strong,status);
  start.hidden=!AVAILABLE.has(current)||current>open;
  start.href=(FORWARD.has(current)?'./perspective.html':'./demo.html')+'?tramo='+current;
}
byId('map-title').textContent=UI.game;
start.textContent=UI.play;
prev.setAttribute('aria-label',MAP_UI.previous);
next.setAttribute('aria-label',MAP_UI.next);
prev.addEventListener('click',()=>{chapter--;current=chapter*5;render();});
next.addEventListener('click',()=>{chapter++;current=chapter*5;render();});
render();
