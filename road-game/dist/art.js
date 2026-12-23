import { hazardPhase, hazardX, random, rockY } from './level.js';
                                                                
                                           

                                    
const TAU = Math.PI * 2;
const W = 720;
const H = 1000;
const themes = [
  ['#392744','#a75c69','#f6ab77','#50354d','#755065','#663d4b','#eaa477'],
  ['#342744','#95516b','#f7a377','#48324e','#75465e','#6c3c50','#f1a177'],
  ['#352845','#97616e','#edab7c','#4e3550','#805263','#784353','#e5a477'],
  ['#32283d','#a45563','#e88b67','#4b3347','#6c4251','#603946','#ef976f'],
  ['#2d293e','#795474','#ebb68b','#423650','#654b67','#594359','#deb18d'],
  ['#2e3549','#6e7474','#e0b591','#3d4354','#526167','#474954','#d5b79b'],
  ['#293b4b','#627c79','#bec2a0','#354b59','#486265','#425454','#bec6a4'],
];
const villageThemes = [
  ['#374a53','#8f9c88','#efca92','#607773','#778d82','#987765','#e5c59b'],
  ['#475465','#a5aa8e','#f4d39a','#6a7b76','#8c9b87','#a28068','#edcb9b'],
  ['#485663','#929e86','#efc18d','#617570','#859080','#8b685d','#dcb583'],
  ['#4c5963','#a3a690','#f4c883','#6b7b79','#8a9c8e','#a77f69','#e7bb88'],
  ['#465865','#99a890','#f1cd8e','#647e80','#829993','#95776a','#e2c18d'],
  ['#4c5c62','#a1a487','#efc68b','#7a8d7e','#99aa87','#8b7560','#dbc390'],
  ['#525a61','#a6a98e','#efd19a','#6f807a','#8a9a84','#a78a66','#ead09d'],
];
export function disc(c     , x        , y        , rx        , ry        , color        ) {
  c.fillStyle = color;
  c.beginPath();
  c.ellipse(x, y, Math.max(0.1, rx), ry, 0, 0, TAU);
  c.fill();
}
function line(c     , color        , width        , x        , y        , tx        , ty        ) {
  c.strokeStyle = color;
  c.lineWidth = width;
  c.beginPath();
  c.moveTo(x, y);
  c.lineTo(tx, ty);
  c.stroke();
}
function paper(w        , h        ) {
  const canvas = document.createElement('canvas');
  canvas.width = w;
  canvas.height = h;
  return canvas;
}
const cliffThemes = themes.map((_, i) => [
  '#293240', ['#626479','#707681','#6a727c'][i%3], '#ccc5b6',
  '#3f4958','#4f5965','#62606b','#d4c4ab',
]);
const roomColors                          = {
  28:['#26485b','#547c73','#c3c495','#3d6b60','#65926d','#486860','#bbd198'],
  30:['#1d2035','#383b57','#78647d','#292b48','#59526f','#3d3e59','#9da3c5'],
  31:['#263d61','#647c9a','#c0d5df','#537494','#8aaec7','#526982','#e1eaf0'],
  32:['#293240','#566472','#acb0ae','#485362','#738193','#515b66','#b8bfc0'],
  33:['#313949','#667984','#bac6bf','#4c5a66','#687878','#435762','#b7bda8'],
  21:['#1a2332','#303e52','#7b9098','#263447','#465869','#405366','#a5b4af'],
  22:['#3c2934','#775246','#d4995d','#59404a','#825951','#60444c','#efc286'],
  24:['#352235','#624456','#a88474','#473047','#775367','#583a50','#d3a381'],
  25:['#30283c','#6e5264','#d89672','#56364d','#985d67','#704254','#eab38f'],
  26:['#202733','#424653','#a79b84','#343743','#625b5f','#4f484e','#b9afa0'],
  6:['#30283e','#846c79','#e0bb92','#53465b','#7c6573','#806852','#d5b78a'],
  7:['#30283d','#aa7681','#f6c88d','#594257','#8f687c','#946173','#efc39c'],
  8:['#2c2231','#8e4e50','#f7a167','#63404c','#875358','#754845','#e8a378'],
  9:['#293b4d','#5b9895','#ebddac','#497176','#76a9a5','#557b7d','#c3dcab'],
  12:['#455667','#94a58d','#f7d4a6','#647769','#8c9c7d','#79785b','#ddc295'],
  13:['#354858','#6d8e83','#c0bcb0','#4b6a65','#678477','#616957','#b5c396'],
  14:['#444456','#98746f','#ecc19a','#745b5e','#95766a','#9a725c','#e9b584'],
  15:['#4d5762','#869879','#efcd96','#566b59','#738e6d','#8a7857','#cbd19f'],
  16:['#2f3a50','#936e6b','#e6b383','#624e5d','#7f6570','#846260','#e0b493'],
  18:['#30384f','#7e7389','#e4c296','#4b4566','#7b6a83','#7b6673','#ecce98'],
  10:['#3d2d3d','#876958','#e4bc87','#614b4c','#88715d','#846552','#e1c190'],
};
export function makeArt(village = false, cliffs = false, stoneHall = false, stretch = 0) {
  const colors = roomColors[stretch] ? themes.map(()=>roomColors[stretch]) : stoneHall ? themes.map((_,i)=>['#332a42',['#6a4e61','#765663','#62536a'][i%3],'#b98b6f','#574358','#725368','#624958','#dab389']) : cliffs ? cliffThemes : village ? villageThemes : themes;
  const scenes = colors.map((t, i) => {
    const sky = paper(W, H);
    const c = sky.getContext('2d') ;
    const gradient = c.createLinearGradient(0, 0, 0, 830);
    gradient.addColorStop(0, t[0]);
    gradient.addColorStop(0.48, t[1]);
    gradient.addColorStop(0.83, t[2]);
    gradient.addColorStop(1, t[3]);
    c.fillStyle = gradient;
    c.fillRect(0, 0, W, H);
    const rng = random(320 + i * 45);
    const sunX = 535 - i * 16;
    const sunY = 389 + i * 10;
    const haze = c.createRadialGradient(sunX, sunY, 8, sunX, sunY, 212);
    haze.addColorStop(0, '#ffdb9baa');
    haze.addColorStop(1, '#ffcb8c00');
    c.fillStyle = haze;
    c.fillRect(0, 130, 720, 600);
    disc(c, sunX, sunY, i > 4 ? 59 : 89, i > 4 ? 59 : 89, '#ffda9b');
    for (let j = 0; j < 36; j++) {
      const x = rng() * W;
      const y = 178 + rng() * 330;
      disc(c, x, y, 0.7 + rng() * 1.4, 1, '#f9c69d66');
    }
    for (let j = 0; j < 13; j++) {
      const x = rng() * W;
      const y = 284 + rng() * 350;
      disc(c, x, y, 44 + rng() * 175, 2 + rng() * 5, j % 2 ? '#ffd2a22c' : '#4d344423');
    }
    const layers = [0, 1].map(depth => {
      const strip = paper(1240, 570);
      const ctx = strip.getContext('2d') ;
      for (let x = -36; x < 1240;) {
        const w = 26 + rng() * 96;
        const top = depth ? 109 + rng() * 162 : 58 + rng() * 173;
        const gabled = rng() > 0.27;
        if (i > 4) {
          const trunk = 46 + rng() * 46;
          ctx.fillStyle = t[3 + depth];
          ctx.fillRect(x + w / 2, top + 105, 8 + depth * 3, 570 - top);
          disc(ctx, x + w / 2, top + 104, w * 0.53, trunk, t[3 + depth]);
          disc(ctx, x + w * 0.78, top + 143, w * 0.43, trunk * 0.65, t[3 + depth]);
        } else {
          ctx.fillStyle = t[3 + depth];
          ctx.fillRect(x, top + 48, w + 2, 570 - top);
          ctx.beginPath();
          ctx.moveTo(x - 5, top + 49);
          ctx.lineTo(x + w / 2, top + (gabled ? 0 : 39));
          ctx.lineTo(x + w + 7, top + 49);
          ctx.fill();
          ctx.fillRect(x + w * 0.73, top + 13, 9, 49);
          for (let row = top + 76; row < 390; row += 44) {
            ctx.fillStyle = rng() > 0.58 && depth ? '#eb9b6c77' : '#30273544';
            ctx.fillRect(x + w * 0.31, row, 6 + depth * 3, 15);
          }
        }
        x += w + (i > 4 ? 12 : 2);
      }
      return strip;
    });
    return { sky, layers };
  });
  const tiles = colors.map((t, section) => {
    const tile = paper(250, 326);
    const c = tile.getContext('2d') ;
    const gradient = c.createLinearGradient(0, 0, 0, 320);
    gradient.addColorStop(0, t[5]);
    gradient.addColorStop(0.7, '#292334');
    gradient.addColorStop(1, '#211f30');
    c.fillStyle = gradient;
    c.fillRect(0, 0, 250, 326);
    const rng = random(1500 + section);
    for (let y = 13; y < 325; y += 27) {
      for (let x = (y % 2 === 0 ? -30 : 0); x < 250; x += 50) {
        c.fillStyle = rng() > 0.5 ? '#e5a98510' : '#190f2743';
        c.fillRect(x + 2, y + 2, 46, 22);
        c.fillStyle = '#e4b69618';
        c.fillRect(x + 3, y + 3, 42, 1);
      }
    }
    return tile;
  });
  return { scenes, tiles, colors, village, cliffs };
}
                                                 
export function skyArt(c     , art         , section        , width        ) {
  const sky = art.scenes[section].sky;
  const edge = width - W;
  if (edge > 0) c.drawImage(sky, 0, 0, 1, H, 0, 0, edge, H);
  c.drawImage(sky, Math.max(0, edge), 0);
}
export function backdrop(c     , art         , cam        , section        , step        , width = W) {
  skyArt(c, art, section, width);
  const layers = art.scenes[section].layers;
  for (let depth = 0; depth < 2; depth++) {
    const offset = -cam * (depth === 0 ? 0.17 : 0.38) % 1240;
    const y = depth === 0 ? 432 : 490;
    c.globalAlpha = depth === 0 ? 0.63 : 0.82;
    for (let x = offset; x < width; x += 1240) c.drawImage(layers[depth], x, y);
  }
  c.globalAlpha = 1;
  const span = width + 60;
  for (let j = 0; j < (width > W ? 37 : 25); j++) {
    const x = ((j * 227 - cam * 0.41 + step * (8 + j % 5)) % span + span) % span - 30;
    const y = 255 + (j * 53 + step * (section > 4 ? -5 : -17) + 12000) % 570;
    disc(c, x, y, 1.1 + j % 3 * 0.65, 1.3, section > 4 ? '#dce9ae6e' : '#ffd3919e');
  }
}
export function platformArt(c     , art         , p          , cam        , width = W) {
  const left = p.x - cam;
  const right = p.end - cam;
  if (left > width || right < 0) return;
  if (p.enabled === false) {
    if ((p.mechanism === 'tray' || p.mechanism === 'crumble')) {
      line(c,'#efca8b80',3,left,p.y,right,p.y);
      for(let x=left+4;x<right;x+=24) disc(c,x,p.y,3,2,'#f3c68c99');
    }
    return;
  }
  const w = right - left;
  const top = p.y;
  const theme = art.colors[p.section];
  c.save();
  c.beginPath();
  c.rect(left, top, w, p.extra ? 32 : H - top);
  c.clip();
  if (!p.extra) {
    for (let x = left + Math.max(0, Math.floor(-left / 250)) * 250; x < Math.min(right, width); x += 250) {
      c.drawImage(art.tiles[p.section], x, top);
    }
  }
  c.fillStyle = art.village ? '#b78a67' : p.section > 4 ? '#465651' : '#784956';
  c.fillRect(left, top, w, p.extra ? 28 : 17);
  c.fillStyle = theme[6];
  c.fillRect(left, top, w, 3);
  c.fillStyle = '#211d30a8';
  c.fillRect(left, top + 15, w, 5);
  for (let x = left + Math.max(0, Math.floor(-left / 25)) * 25; x < Math.min(right, width); x += 25) {
    line(c, '#372737a0', 2, x + 9, top + 4, x + 4, top + 15);
  }
  if (!p.extra && p.section < 5 && !art.cliffs) {
    for (let x = left + 62; x < right - 40; x += 163) {
      if (x < -40 || x > width + 35) continue;
      c.fillStyle = '#241f2d';
      c.beginPath();
      c.roundRect(x, top + 64, 32, 67, [17, 17, 3, 3]);
      c.fill();
      c.fillStyle = '#e899615c';
      c.beginPath();
      c.roundRect(x + 5, top + 71, 22, 51, [13, 13, 1, 1]);
      c.fill();
      line(c, '#372633', 3, x + 16, top + 72, x + 16, top + 123);
      line(c, '#372633', 3, x + 4, top + 96, x + 26, top + 96);
    }
  }
  c.restore();
  if (p.extra) {
    if (p.mechanism === 'raft') {
      line(c,'#84a99a',6,left,p.y+8,right,p.y+8);
      for(let x=left+8;x<right;x+=25) line(c,'#5c867d',3,x,p.y,x,p.y+25);
    }
    if (p.mechanism === 'tray') {
      line(c,'#c79175',4,left+5,p.y+6,right-5,p.y+6);
      for(let x=left+9;x<right-8;x+=24) line(c,'#e8b38a',3,x,p.y+6,x+8,p.y+12);
    }
    line(c, '#e5bb88', 2, left + 8, top + 16, right - 8, top + 16);
    c.fillStyle = '#51394c';
    c.fillRect(left + 16, top + 21, 9, 23);
    c.fillRect(right - 26, top + 21, 9, 23);
  }
}
function canopy(c     , x        , y        ) {
  c.fillStyle = '#523746';
  c.fillRect(x + 7, y - 106, 7, 106);
  c.fillRect(x + 169, y - 105, 7, 105);
  c.fillStyle = '#6b4350';
  c.fillRect(x + 6, y - 29, 170, 28);
  for (let stripe = 0; stripe < 9; stripe++) {
    const sx = x + stripe * 20;
    c.fillStyle = stripe % 2 ? '#ddad86' : '#b96d72';
    c.beginPath();
    c.moveTo(sx + 12, y - 129);
    c.lineTo(sx + 29, y - 129);
    c.lineTo(sx + 20, y - 96);
    c.quadraticCurveTo(sx + 10, y - 83, sx, y - 96);
    c.closePath();
    c.fill();
  }
  line(c, '#e8bd8c', 2, x + 12, y - 128, x + 189, y - 128);
}
function battlement(c     , x        , y        ) {
  c.fillStyle = '#504057';
  c.fillRect(x, y - 116, 162, 116);
  for (let i = 0; i < 5; i++) c.fillRect(x + i * 33, y - 141, 26, 26);
  c.fillStyle = '#86637a';
  c.fillRect(x, y - 115, 162, 4);
  for (let i = 0; i < 3; i++) {
    c.fillStyle = '#352b41';
    c.fillRect(x + 25 + i * 50, y - 89, 8, 36);
  }
}
function diskCaveDrip(c    ,x       ,y       ,h       ,clock       ) {
  const progress=(clock*.66+x*.003)%1;
  disc(c,x,y-h+38+progress*112,2,4,'#b9d7dc70');
}
export function props(c     , p          , cam        , clock        , width = W, village = false, cliffs = false, stoneHall = false, stretch = 0) {
  if (p.extra || p.x - cam > width + 100 || p.end - cam < -100) return;
  const x = p.x - cam;
  const y = p.y;
  if(stretch===28){
    c.fillStyle='#497a7e';
    c.fillRect(x+47,y+32,p.end-p.x+67,200);
    for(let i=0;i<4;i++){
      const px=x+86+i*177+Math.sin(clock)*16;
      line(c,'#a6c4ad8b',2,px-32,y+73+i*7,px+35,y+73+i*7);
    }
    for(let i=0;i<3;i++){
      const px=x+79+i*206;
      line(c,'#705956',12,px,y-4,px+5,y-117);
      disc(c,px+4,y-117,52,44,'#385d54');
      disc(c,px-13,y-133,36,30,'#557c63');
      disc(c,px-20,y-125,5,5,'#ecad72');
      disc(c,px+19,y-111,5,5,'#e4a675');
    }
    return;
  }
  if(stretch===30){
    for(let i=0;i<3;i++){
      const px=x+92+i*228;
      c.fillStyle='#282940';c.fillRect(px-45,y-197,128,197);
      c.fillStyle='#43425d';c.fillRect(px-40,y-185,118,15);
      for(let j=0;j<5;j++)line(c,'#85829d',3,px-28+j*21,y-172,px-28+j*21,y-30);
      disc(c,px+16,y-125,43,46,'#a2bae224');
    }
    return;
  }
  if(stretch===31||stretch===32){
    for(let i=0;i<3;i++){
      const px=x+82+i*206;
      const h=121+(Math.floor(p.x/720)*13+i*53)%139;
      c.fillStyle=stretch===31?'#5d7893':'#4b5262';
      c.beginPath();c.moveTo(px-93,y);c.lineTo(px-21,y-h);c.lineTo(px+7,y-h-15);c.lineTo(px+57,y-32);c.lineTo(px+87,y);c.fill();
      if(stretch===31){
        c.fillStyle='#c5d6df';c.beginPath();c.moveTo(px-46,y-h+39);c.lineTo(px-21,y-h);c.lineTo(px+7,y-h-15);c.lineTo(px+28,y-h+41);c.lineTo(px-3,y-h+28);c.fill();
        for(let j=0;j<4;j++)disc(c,px-71+((clock*8+j*45)%163),y-((clock*23+j*69)%207),2,2,'#d4ebf09c');
      }
    }
    return;
  }
  if(stretch===33){
    for(let i=0;i<3;i++){
      const px=x+92+i*206, tall=59+i*14;
      const wavering=.25+.07*Math.sin(clock+i);
      disc(c,px+31,y-37,103,27,`rgba(164,181,186,${wavering})`);
      c.fillStyle='#65717a';c.fillRect(px-19,y-tall,38,tall);
      disc(c,px,y-tall,19,17,'#78858a');
      line(c,'#a4a9a3',2,px-10,y-tall-3,px-10,y-17);
      line(c,'#525e65',3,px-9,y-tall+14,px+9,y-tall+14);
    }
    return;
  }
  if (stretch===21 || stretch===26) {
    const main=Math.floor(p.x/750)%10;
    for(let i=0;i<4;i++){
      const px=x+88+i*152, h=185+((main*37+i*79)%135);
      if(stretch===21){
        c.fillStyle=i%2?'#3b4a5b':'#2e3d50';
        c.beginPath();c.moveTo(px-52,y);c.lineTo(px-34,y-h);c.lineTo(px+18,y-h-30);c.lineTo(px+57,y-16);c.lineTo(px+49,y);c.fill();
        line(c,'#7789968c',3,px-26,y-13,px-6,y-h+55);
        diskCaveDrip(c,px,y,h,clock);
      } else {
        line(c,'#704f48',17,px,y,px+4,y-173);
        line(c,'#a68168',3,px-3,y,px+1,y-168);
        if(i<3)line(c,'#8b6c62',12,px-13,y-170,px+160,y-170);
        disc(c,px+40,y-97+(i%3)*17,16,12,'#b8c8c620');
        line(c,'#ced9d0',2,px+28,y-90,px+49,y-108);
        line(c,'#78817f',2,px-56,y-8,px+89,y-8);
      }
    }
    return;
  }
  if (stretch===22 || stretch===24 || stretch===25) {
    for(let i=0;i<3;i++){
      const px=x+98+i*229;
      const base=y-2;
      c.fillStyle=stretch===22?'#684604':stretch===24?'#493144':'#6c414f';
      c.fillRect(px-55,base-164,107,164);
      for(let j=0;j<5;j++)line(c,'#bd806369',1,px-53,base-j*27,px+51,base-j*27);
      if(stretch===24){
        c.fillStyle='#906052';c.fillRect(px-13,base-45,113,9);
        line(c,'#b5836a',3,px-11,base-47,px+95,base-47);
      } else {
        c.fillStyle='#f3b675';c.fillRect(px-28,base-129,53,42);
        line(c,'#704e54',4,px-2,base-127,px-2,base-90);
        line(c,'#704e54',3,px-25,base-107,px+23,base-107);
        if(stretch===25){
          const tilt=5+Math.sin(clock*1.25+i)*6;
          c.fillStyle=i%2?'#c88381':'#537f7d';c.beginPath();c.moveTo(px-45,base-85);c.lineTo(px+43,base-85);c.lineTo(px+56,base-68+tilt);c.lineTo(px-51,base-68);c.fill();
          for(let stripe=0;stripe<4;stripe++)line(c,'#e9bc96',4,px-34+stripe*20,base-85,px-38+stripe*23,base-69+tilt*(stripe/4));
        }
      }
    }
    return;
  }
  if (stretch === 13) {
    const bx=x+77;
    disc(c,bx+79,y-8,101,12,'#526e5d');
    disc(c,bx+66,y-26,47,14,'#7c8164');
    disc(c,bx+15,y-41,16,13,'#aa9473');
    for(let j=0;j<6;j++){
      const px=bx+190+j*35;
      line(c,'#869479',3,px,y,px+Math.sin(clock*2+j)*12,y-36-(j%3)*7);
    }
    return;
  }
  if (stretch === 14 || stretch === 15) {
    const bx=x+83;
    if(stretch===15 && Math.floor(p.x/690)%2===0){
      line(c,'#715850',9,bx,y,bx,y-139);
      line(c,'#715850',9,bx+131,y,bx+131,y-139);
      c.fillStyle='#746f5f';
      c.beginPath();c.moveTo(bx-13,y-137);c.lineTo(bx+64,y-174);c.lineTo(bx+149,y-137);c.closePath();c.fill();
      line(c,'#bfa17c',7,bx+17,y-31,bx+109,y-31);
    }else{
      line(c,'#66564d',11,bx+49,y,bx+59,y-144);
      for(let j=0;j<3;j++)disc(c,bx+56,y-90-j*32,40-j*8,22-j*4,'#607060');
    }
    return;
  }
  if (stretch === 16 && p.x>54000) {
    c.fillStyle='#6e5863';
    c.fillRect(x+79,y-144,44,144);
    c.fillRect(x+354,y-144,44,144);
    c.strokeStyle='#85666d';
    c.lineWidth=16;c.beginPath();c.moveTo(x+103,y-140);
    c.quadraticCurveTo(x+234,y-272,x+378,y-140);c.stroke();
    return;
  }
  if(stretch===18){
    for(let j=0;j<3;j++){
      const bx=x+56+j*124;
      c.fillStyle='#987c7f';c.fillRect(bx,y-153,22,153);
      c.fillStyle='#dbb47c';c.fillRect(bx-6,y-159,34,11);
      line(c,'#b8988a',2,bx+7,y-144,bx+7,y-4);
    }
    line(c,'#c2a47f',7,x+41,y-168,x+339,y-168);
    return;
  }
  if (stretch === 6) {
    const beam=x+63;
    c.fillStyle='#ffe3a62b';
    c.beginPath();c.moveTo(beam,y-230);c.lineTo(beam+51,y-230);c.lineTo(beam+236,y);c.lineTo(beam+137,y);c.fill();
    c.fillStyle='#74596a';
    c.fillRect(beam+265,y-124,129,13);
    c.fillRect(beam+265,y-69,129,13);
    c.fillRect(beam+265,y-19,129,13);
    for(let j=0;j<7;j++) disc(c,beam+64+(j*25+clock*12)%146,y-85-j*9,2,2,'#f8d4a06b');
    return;
  }
  if (stretch === 7) {
    c.fillStyle='#8c5a6c';
    c.fillRect(x+98,y-230,14,230);
    c.fillRect(x+209,y-205,14,205);
    c.fillRect(x+81,y-159,159,21);
    c.fillRect(x+94,y-76,119,16);
    for(let i=0;i<3;i++){
      const bx=x+309+i*72;
      c.fillStyle=i%2?'#9d7693':'#b77979';
      c.fillRect(bx,y-39-i*8,51,39+i*8);
      line(c,'#e2b68e',4,bx+25,y-40-i*8,bx+25,y);
    }
    return;
  }
  if (stretch === 8) {
    const px=x+75;
    line(c,'#9c625e',11,px,y-150,px+220,y-150);
    line(c,'#d19077',3,px,y-154,px+220,y-154);
    line(c,'#7d5555',11,px+220,y-150,px+220,y-15);
    disc(c,px+220,y-12,37,16,'#db9c5543');
    disc(c,px+110,y-150,12,12,'#e6b184');
    return;
  }
  if (stretch === 9) {
    const start=x+61;
    c.strokeStyle='#8db4a3';
    c.lineWidth=9;c.beginPath();
    c.roundRect(start,y-201,171,207,[85,85,0,0]);c.stroke();
    for(let j=0;j<5;j++){
      const pond=start+178+j*50;
      line(c,'#b2d6b4',2,pond,y-11,pond+36,y-13+Math.sin(clock*4+j)*3);
    }
    return;
  }
  if (stretch === 10) {
    for(let i=0;i<5;i++){
      const bx=x+66+i*72;
      const bh=21+(i%3)*10;
      c.fillStyle=i%2?'#b68c57':'#967249';
      c.fillRect(bx,y-bh,62,bh);
      for(let j=0;j<8;j++)line(c,'#dcc0836b',1.5,bx+j*7,y-bh+2,bx+j*7+9,y-5);
    }
    if (p.section >= 4 && p.section%2===0) {
      const bx=x+474;
      c.fillStyle='#dbb46b';
      c.beginPath();c.moveTo(bx-30,y-143);c.lineTo(bx-29,y-180);c.lineTo(bx-14,y-161);
      c.lineTo(bx,y-181);c.lineTo(bx+14,y-161);c.lineTo(bx+30,y-180);c.lineTo(bx+29,y-143);c.fill();
    }
    return;
  }
  if (stoneHall) {
    const start = x + 66;
    c.fillStyle = '#4b3d58';
    c.beginPath();
    c.roundRect(start,y-208,153,223,[78,78,2,2]);
    c.fill();
    c.strokeStyle = '#8b6776';
    c.lineWidth = 6;
    c.stroke();
    c.fillStyle = '#695163';
    c.fillRect(start+27,y-36,98,36);
    line(c,'#917785',2,start+18,y-156,start+134,y-156);
    const glow = 13 + Math.sin(clock*4 + p.x)*2;
    disc(c,start-12,y-106,glow*2.3,glow*2.3,'#eeb8742c');
    disc(c,start-12,y-106,5,9,'#fdd793');
    return;
  }
  if (cliffs) {
    const ridge = x + 85;
    c.fillStyle = '#5c5d69';
    c.beginPath();
    c.moveTo(ridge-33,y);
    c.lineTo(ridge-19,y-117);
    c.lineTo(ridge+23,y-151);
    c.lineTo(ridge+76,y-112);
    c.lineTo(ridge+107,y);
    c.fill();
    line(c,'#9b9087',3,ridge-22,y-69,ridge+18,y-112);
    line(c,'#454b59',6,ridge+35,y-102,ridge+58,y-21);
    if (Math.floor(p.x / 690)%3===0) disc(c,ridge+213,y-22,37,15,'#65636b');
    return;
  }
  if (village) {
    const index = Math.floor(p.x / 690);
    if (index % 3 === 0) canopy(c, x + 32, y);
    else {
      const left = x + 60;
      c.fillStyle = '#d8c8a8';
      c.fillRect(left,y-110,137,110);
      c.fillStyle = '#ad6c55';
      c.beginPath();
      c.moveTo(left-11,y-107);
      c.lineTo(left+68,y-164);
      c.lineTo(left+148,y-107);
      c.closePath();
      c.fill();
      c.fillStyle = '#867268';
      c.fillRect(left+56,y-58,25,58);
      c.fillStyle = '#5e6e73';
      c.fillRect(left+20,y-79,23,26);
      c.fillRect(left+97,y-79,23,26);
    }
    if (index % 3 === 2) {
      disc(c,x+502,y-12,51,11,'#82716a');
      disc(c,x+502,y-15,43,7,'#7aacaa');
      line(c,'#ab9481',9,x+502,y-15,x+502,y-63);
      disc(c,x+502,y-65,18,6,'#a9c5ae');
    }
    return;
  }
  if (p.section === 5 && Math.floor(p.x / 690) % 2 === 0) {
    for (let i = 0; i < 2; i++) {
      const xx = x + 75 + i * 403;
      line(c, '#535357', 10, xx, y, xx + 3, y - 122);
      disc(c, xx + 2, y - 118, 54, 43, '#526462');
      disc(c, xx - 19, y - 140, 30, 32, '#657773');
      disc(c, xx + 25, y - 131, 37, 35, '#617771');
      for (let j = 0; j < 5; j++) disc(c, xx - 21 + j * 12, y - 130 + j * 9 % 25, 4, 4, '#cd8d79');
    }
  }
  if (p.section > 4) {
    for (let k = 0; k < 10; k++) {
      const xx = x + 28 + k * 58;
      if (xx > p.end - cam - 20 || xx < -60 || xx > width + 60) continue;
      const high = 13 + k * 7 % 26;
      line(c, '#67776b', 2, xx, y, xx - 6, y - high);
      line(c, '#96a083', 2, xx + 5, y, xx + 13, y - high + 6);
      disc(c, xx - 6, y - high, 3, 3, p.section === 5 ? '#e6bd89' : '#d6ce9b');
    }
    return;
  }
  const mark = Math.floor(p.x / 690) % 4;
  if (p.section === 2 && mark % 2 === 0) {
    canopy(c, x + 100, y);
    return;
  }
  if (p.section === 4 && mark % 2 === 1) {
    battlement(c, x + 92, y);
    return;
  }
  if (mark === 1 || p.section === 2 && mark < 3) {
    const a = x + 35;
    const b = Math.min(x + 409, p.end - cam - 28);
    line(c, '#543748', 5, a, y, a, y - 138);
    line(c, '#543748', 5, b, y, b, y - 146);
    c.beginPath();
    c.moveTo(a, y - 135);
    c.quadraticCurveTo((a + b) / 2, y - 77, b, y - 144);
    c.lineWidth = 2;
    c.strokeStyle = '#513747';
    c.stroke();
    for (let j = 1; j < 7; j++) {
      const f = j / 7;
      const xx = a + (b - a) * f;
      const yy = y - 135 + Math.sin(f * Math.PI) * 26 - f * 9;
      c.fillStyle = ['#d19a78','#9c6d83','#dcd1ab'][j % 3];
      c.beginPath();
      c.moveTo(xx - 10, yy);
      c.lineTo(xx + 10, yy);
      c.lineTo(xx + Math.sin(clock * 4 + j) * 4, yy + 22);
      c.fill();
    }
  } else if (mark === 2 || p.section === 4) {
    c.fillStyle = '#644155';
    c.fillRect(x + 51, y - 87, 37, 87);
    c.fillRect(x + 44, y - 89, 52, 12);
    c.fillStyle = '#b77670';
    c.fillRect(x + 45, y - 88, 50, 3);
    for (let j = 0; j < 4; j++) disc(c, x + 71 + j * 12, y - 98 - (clock * 15 + j * 15) % 74, 8 + j, 7 + j, '#53404e36');
  } else {
    for (let j = 0; j < 3; j++) {
      const xx = x + 44 + j * 24;
      const yy = y - 26 - (j === 1 ? 17 : 0);
      c.fillStyle = '#75505a';
      c.fillRect(xx, yy, 23, y - yy);
      c.strokeStyle = '#a77068';
      c.lineWidth = 1.5;
      c.strokeRect(xx + 3, yy + 3, 17, y - yy - 7);
      line(c, '#a77068', 2, xx + 4, yy + 4, xx + 20, y - 5);
    }
  }
}
export function crateArt(c     , crate       , cam        , time        ) {
  const x = crate.x - cam;
  const y = crate.y;
  const rich = crate.style > 0;
  disc(c, x + 3, y + 1, 33, 5, '#2b243976');
  c.fillStyle = '#50323b';
  c.fillRect(x - 27, y - 46, 54, 46);
  c.fillStyle = rich ? '#a66b55' : '#a36b4f';
  c.fillRect(x - 24, y - 43, 47, 40);
  c.fillStyle = rich ? '#db9c68' : '#c78a54';
  c.fillRect(x - 24, y - 43, 47, 5);
  c.fillRect(x - 24, y - 43, 5, 39);
  for (let j = 0; j < 3; j++) line(c, '#784b42', 1.4, x - 21, y - 33 + j * 9, x + 20, y - 33 + j * 9);
  line(c, rich ? '#e8ae75' : '#d29666', 6, x - 16, y - 7, x + 15, y - 36);
  line(c, rich ? '#d29a69' : '#bd8058', 6, x - 16, y - 36, x + 15, y - 7);
  for (let j = 0; j < 4; j++) disc(c, x + (j % 2 ? 19 : -20), y + (j < 2 ? -39 : -7), 2, 2, '#67463f');
  if (rich) {
    disc(c, x, y - 24, 9, 9, '#67434a');
    disc(c, x, y - 24, 5.5, 5.5, crate.style === 2 ? '#c9ebb8' : '#ffe08f');
    if (crate.style === 2) disc(c, x, y - 24, 13 + Math.sin(time * 7) * 2, 12, '#c9eac234');
  }
}
export function coinArt(c     , coin      , cam        , time        ) {
  const x = coin.x - cam;
  const y = coin.y + Math.sin(time * 5 + coin.x * 0.025) * (coin.kind ? 5 : 3);
  if (coin.kind) {
    disc(c, x, y, 26, 26, '#b6eec330');
    c.fillStyle = '#cbf0b5';
    c.strokeStyle = '#f3f7d0';
    c.lineWidth = 2;
    c.beginPath();
    c.moveTo(x, y - 19);
    c.lineTo(x + 11, y - 3);
    c.lineTo(x + 5, y + 13);
    c.lineTo(x - 6, y + 14);
    c.lineTo(x - 12, y - 4);
    c.closePath();
    c.fill();
    c.stroke();
    line(c, '#77b99d', 2, x, y - 13, x, y + 9);
  } else {
    const w = 6.5 + Math.abs(Math.cos(time * 5 + coin.x * 0.014)) * 4;
    disc(c, x, y, 16, 15, '#ffc27030');
    disc(c, x, y, w, 11, '#f0aa5d');
    disc(c, x - 0.6, y - 0.8, w - 2.4, 8, '#ffdb89');
    line(c, '#df9552', 1.3, x + 0.5, y - 4, x + 0.5, y + 4);
  }
}
export function lampArt(c     , x        , y        , on         , clock        ) {
  const pulse = 0.5 + Math.sin(clock * 4) * 0.1;
  if (on) {
    disc(c, x, y - 88, 53 + pulse * 9, 48, '#ffc76a19');
    disc(c, x, y - 88, 31, 32, '#ffc46a29');
  }
  line(c, '#39283b', 8, x - 23, y, x - 23, y - 91);
  line(c, '#c18a69', 2, x - 25, y, x - 25, y - 91);
  line(c, '#4c3543', 5, x - 27, y - 94, x + 13, y - 94);
  c.fillStyle = on ? '#ffd58b' : '#7a5b64';
  c.fillRect(x - 11, y - 90, 24, 29);
  c.strokeStyle = '#563d49';
  c.lineWidth = 4;
  c.strokeRect(x - 11, y - 91, 24, 31);
  line(c, '#73514e', 2, x + 1, y - 89, x + 1, y - 61);
  if (on) disc(c, x + 1, y - 72, 4, 8, '#fff3c1');
}
export function fieldArt(c     , x        , y        , time        ) {
  for (let i = -2; i <= 2; i++) {
    const px = x + i * 33;
    line(c, '#6f6154', 6, px, y - 5, px, y - 58);
    line(c, '#d1b186', 2, px - 2, y - 11, px - 2, y - 55);
  }
  line(c, '#856a52', 6, x - 68, y - 24, x + 69, y - 27);
  line(c, '#856a52', 7, x - 69, y - 43, x + 69, y - 47);
  line(c, '#5c6158', 6, x + 37, y - 51, x + 37, y - 153);
  c.fillStyle = '#debd84';
  c.beginPath();
  c.moveTo(x + 39, y - 152);
  c.quadraticCurveTo(x + 63, y - 156 + Math.sin(time * 4) * 6, x + 93, y - 145);
  c.lineTo(x + 81, y - 136);
  c.lineTo(x + 93, y - 126);
  c.quadraticCurveTo(x + 64, y - 138 + Math.sin(time * 4) * 6, x + 39, y - 132);
  c.fill();
  lampArt(c, x - 91, y, true, time);
}
export function hazardArt(c     , h        , cam        , time        , slow        ) {
  const x = hazardX(h, time, slow) - cam;
  const y = h.y;
  const phase = hazardPhase(h, time, slow);
  if(h.type===6){
    if(phase>=2.48)return;
    if(phase<.86)line(c,'#e7d1ab',3,x-44,y-3,x+44,y-3);
    c.save();c.translate(x,y-25);c.rotate(phase*2.7);
    disc(c,0,0,27,26,'#69798a');
    disc(c,-5,-7,18,15,'#9eabb1');
    line(c,'#566674',3,-17,8,13,-11);
    c.restore();
    return;
  }
  if (h.type === 5) {
    if(phase>=2.48) return;
    const warning=phase<.86;
    line(c,warning?'#ffd175':'#a29b93',3,x-38,y-1,x+38,y-1);
    c.fillStyle='#574650';c.fillRect(x-35,y-43,70,31);
    c.fillStyle='#975e52';c.fillRect(x-37,y-42,74,7);
    c.fillStyle='#889693';c.fillRect(x-31,y-35,60,5);
    for(let i=-1;i<=1;i+=2){
      disc(c,x+i*24,y-9,10,10,'#312f3a');
      disc(c,x+i*24,y-9,5,5,'#aea49b');
    }
    if(warning){
      const ring=12+Math.sin(phase*16)*5;
      disc(c,x,y-58,ring+7,ring+7,'#ffd06c36');
      disc(c,x,y-58,7,8,'#ffd585');
    }
    return;
  }
  if (h.type === 4) {
    const warning = phase < 1.1;
    if (phase > 2.92) return;
    if(warning) line(c,'#e2b67d9e',2,x-165,y-5,x+16,y-5);
    line(c,'#9a735d',7,x+7,y-17,x+58,y-90);
    line(c,'#c7a183',2,x+9,y-18,x+58,y-89);
    c.fillStyle='#8b6a61';
    c.fillRect(x-32,y-22,62,8);
    for(let i=0;i<6;i++) line(c,'#bc9b7c',3,x-28+i*10,y-16,x-34+i*10,y-2);
    if(!warning)for(let i=0;i<5;i++)disc(c,x+17+i*16,y-7-i*5,5+i,3+i,'#d5b57e68');
    return;
  }
  if (h.type === 3) {
    if (phase < 1.30) {
      disc(c,x,y-4,19+phase*4,5,'#edd2a27d');
      for (let j=0;j<5;j++) {
        const drop=(phase*62+j*17)%106;
        disc(c,x+(j-2)*9,y-170+drop,2+j*.4,2+j*.3,'#bdb39a');
      }
    } else if (phase <= 2.65) {
      const yy=rockY(y,phase);
      c.fillStyle='#6b5f63';
      c.beginPath();
      c.moveTo(x-19,yy+8); c.lineTo(x-11,yy-14); c.lineTo(x+8,yy-18);
      c.lineTo(x+19,yy-4); c.lineTo(x+10,yy+16); c.closePath(); c.fill();
      line(c,'#bbb1a0',3,x-9,yy-11,x+8,yy-13);
    }
    return;
  }
  if (h.type === 1) {
    c.fillStyle = '#5b3747';
    c.fillRect(x - 21, y - 19, 42, 19);
    c.fillStyle = '#b3756a';
    c.fillRect(x - 27, y - 20, 54, 6);
    if (phase < 0.85) {
      for (let i = 0; i < 4; i++) {
        const rise = (phase * 45 + 10 * i) % 48;
        disc(c, x + Math.sin(i * 3 + time * 5) * 10, y - 24 - rise, 5 + rise / 5, 5 + rise / 4, '#3833458a');
      }
      disc(c, x, y - 20, 12, 4, '#ff9363');
    } else if (phase < 1.65) {
      const height = 52 + Math.sin(time * 29) * 9;
      disc(c, x, y - 27, 43, 45, '#ff9d6433');
      c.fillStyle = '#fb865e';
      c.beginPath();
      c.moveTo(x - 21, y - 18);
      c.quadraticCurveTo(x - 28, y - 33, x - 8, y - height);
      c.quadraticCurveTo(x - 3, y - 34, x + 6, y - height - 13);
      c.quadraticCurveTo(x + 34, y - 37, x + 23, y - 18);
      c.fill();
      disc(c, x + 3, y - 24, 12, 12, '#ffe596');
    }
    return;
  }
  if (h.type === 2) {
    if (phase > 3.02) return;
    c.save();
    c.translate(x, y - 20);
    c.rotate(phase * -3.6);
    disc(c, 0, 0, 22, 20, '#b07852');
    disc(c, 0, -1, 17, 15, '#e3ad6e');
    for (let i = 0; i < 5; i++) {
      c.rotate(TAU / 5);
      line(c, '#9d674e', 1.7, 0, 0, 17, 4);
    }
    c.restore();
    return;
  }
  disc(c, x, y - 1, 25, 4, '#281d2a66');
  disc(c, x, y - 14, 21, 14 + Math.sin(time * 11) * 2, '#574e70');
  disc(c, x - 3, y - 17, 17, 9, '#8a7896');
  line(c, '#534760', 2, x - 8, y - 24, x - 16, y - 36);
  disc(c, x - 16, y - 36, 3.5, 3.5, '#e5b884');
  disc(c, x + 6, y - 16, 6, 5, '#f4d9ba');
  disc(c, x + 8, y - 16, 2, 2.8, '#372837');
}
export function heroArt(c     , p        , x        , y        , clock        , gender                , sprite                          ) {
  const run = !!p.floor && Math.abs(p.vx) > 15;
  const gait = Math.sin(clock * 17);
  if (p.floor) disc(c, x, y + 2, 27, 5, '#24203189');
  c.save();
  c.translate(x, y + (run ? -Math.abs(gait) * 3 : 0));
  c.scale(p.facing * (1 + p.squash), 1 - p.squash);
  c.rotate(p.diving ? 0.22 * p.facing : p.vx / 3400);
  if (sprite?.complete && sprite.naturalWidth) {
    const height = 106;
    const width = height * sprite.naturalWidth / sprite.naturalHeight;
    c.drawImage(sprite, -width / 2, -height, width, height);
    c.restore();
    return;
  }
  const step = run ? gait * 12 : p.floor ? 0 : 6;
  c.lineCap = 'round';
  line(c, '#443243', 12, -8, -34, -8 - step, -5);
  line(c, '#69504d', 10, 8, -34, 10 + step, -5);
  disc(c, -5 - step, -4, 8, 4, '#be8e71');
  disc(c, 13 + step, -4, 8, 4, '#ddae8a');
  disc(c, -15, -47, 11, 17, '#694456');
  c.fillStyle = '#a5896f';
  c.beginPath();
  c.moveTo(-15, -65);
  c.quadraticCurveTo(-4, -70, 13, -64);
  c.lineTo(19, -30);
  c.lineTo(10, -33);
  c.lineTo(3, -28);
  c.lineTo(-2, -33);
  c.lineTo(-15, -30);
  c.closePath();
  c.fill();
  line(c, '#5a3d44', 4, -14, -46, 14, -46);
  line(c, '#c5a480', 1.5, -12, -48, 13, -48);
  line(c, '#e0b18b', 6, 13, -58, 17 - step * 0.45, -42);
  if (gender === 'girl') {
    line(c, '#4d3040', 8, -12, -80, -14 - step / 2, -48);
    line(c, '#936557', 2, -13, -70, -14 - step / 2, -50);
  }
  disc(c, 0, -78, 19, 20, '#543340');
  disc(c, 5, -76, 15, 15, '#e9b88e');
  c.fillStyle = '#613b3e';
  c.beginPath();
  c.moveTo(-17, -73);
  c.quadraticCurveTo(-27, -97, -1, -102);
  c.quadraticCurveTo(14, -103, 21, -84);
  c.lineTo(10, -88);
  c.lineTo(5, -81);
  c.lineTo(2, -89);
  c.lineTo(-8, -79);
  c.lineTo(-9, -84);
  c.closePath();
  c.fill();
  line(c, '#a5755a', 2, -11, -93, 1, -96);
  disc(c, 10, -77, 2.4, 3.2, '#422f3b');
  disc(c, 11, -78, 0.8, 0.8, '#fff1cc');
  line(c, '#b87766', 1.4, 9, -69, 14, -70);
  c.restore();
}
