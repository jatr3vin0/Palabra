import { line, oval, type G } from "./field";

function tile(width: number, height: number, paint: (g: G) => void) {
  if (typeof document === "undefined") return;
  const art = document.createElement("canvas");
  art.width=width; art.height=height;
  const g=art.getContext("2d");
  if (!g) return;
  paint(g);
  return art;
}

function plate(g: G, color: string | CanvasGradient, shine: string, vertices: number[]) {
  g.beginPath(); g.moveTo(vertices[0],vertices[1]);
  for(let i=2;i<vertices.length;i+=2) g.lineTo(vertices[i],vertices[i+1]);
  g.closePath();
  g.fillStyle=color;g.fill();
  g.strokeStyle=shine;g.lineWidth=2;g.stroke();
}

export function dragonArt() {
  const head=tile(270,240,g=>{
    const steel=g.createLinearGradient(88,35,151,190);
    steel.addColorStop(0,"#ffe0b1"); steel.addColorStop(.22,"#d98155");
    steel.addColorStop(.54,"#943c4f"); steel.addColorStop(.8,"#602e53"); steel.addColorStop(1,"#2a1a38");
    const brass=g.createLinearGradient(135,15,188,169);
    brass.addColorStop(0,"#fff5c9"); brass.addColorStop(.3,"#e6ad77");
    brass.addColorStop(.65,"#a65060"); brass.addColorStop(1,"#76373c");
    const bloom=g.createRadialGradient(130,132,25,130,132,130);
    bloom.addColorStop(0,"#f26b4366"); bloom.addColorStop(.65,"#eb845137"); bloom.addColorStop(1,"#da713900");
    g.fillStyle=bloom;
    g.fillRect(0,0,270,240);
    plate(g,"#331a37","#a35954",[119,80,178,58,235,108,252,163,205,192,135,192,69,168,39,147]);
    plate(g,steel,"#efb181",[38,136,58,103,84,96,111,72,147,71,182,90,196,126,168,148,108,162,52,157]);
    plate(g,brass,"#ffe4af",[117,84,127,49,121,14,157,38,163,80,148,94]);
    plate(g,brass,"#d79070",[160,89,183,56,191,27,211,52,199,86,177,111]);
    plate(g,brass,"#f3aa84",[185,116,238,73,253,71,232,116,202,140]);
    plate(g,steel,"#e79671",[178,142,212,155,193,183,137,200,92,186,44,175,57,157,111,172,152,156]);
    plate(g,"#2d1737","#d99375",[93,116,107,100,143,98,156,111,133,123,107,128]);
    oval(g,119,113,16,8,"#ff9d5d");
    oval(g,116,111,5,8,"#fff3bc");
    plate(g,"#54253e","#d28a6b",[51,142,67,132,99,129,95,143,70,151]);
    oval(g,70,140,7,4,"#2a1935");
    line(g,49,161,117,174,"#30192e",6);
    for (let i=0;i<5;i++) {
      const x=56+i*15,y=160+i*2.6;
      plate(g,"#ebbd85","#ffe2af",[x,y,x+7,y,x+3,y+8]);
    }
    for (let i=0;i<4;i++)
      line(g,153+i*9,153+i*4,168+i*8,169+i*2,"#ffb87c78",4);
  });
  const scale=tile(110,122,g=>{
    const metal=g.createLinearGradient(24,12,74,103);
    metal.addColorStop(0,"#ffc09e"); metal.addColorStop(.19,"#a85f67");
    metal.addColorStop(.58,"#743752"); metal.addColorStop(1,"#331d3b");
    plate(g,metal,"#d4856c",[51,4,95,30,100,77,63,116,18,90,8,55,19,23]);
    plate(g,"#753b50","#bf756b",[52,19,82,47,71,86,44,97,23,72,28,43]);
    line(g,20,60,52,18,"#f0b497",3);
    line(g,86,58,62,85,"#e0967266",3);
  });
  const wing=tile(250,288,g=>{
    const sail=g.createLinearGradient(220,141,20,40);
    sail.addColorStop(0,"#cd754e"); sail.addColorStop(.45,"#875165"); sail.addColorStop(1,"#33254b");
    plate(g,sail,"#dc957c",[214,245,193,156,228,86,220,19,160,74,139,29,99,83,63,51,34,97,10,97,39,135,70,138,111,180,141,182,178,235]);
    for(const x of [39,70,111,141])
      line(g,x,137+(x-40)*.48,200,224,"#f2ad8055",4);
    for(const x of [64,101,139,178])
      oval(g,x,129+x*.33,10,5,"#ffe1a0");
  });
  return {head,scale,wing};
}
