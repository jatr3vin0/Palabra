// Layout instructions for the installed atlas. All input cells must have
// passed the normal fingerprint and probe checks before they may be drawn.
type Cell = HTMLCanvasElement;
type Layout = {
  sources: string[];
  draw: (g: CanvasRenderingContext2D, original: Cell, sources: Cell[]) => void;
};

const fifth = (child: string): Layout => ({
  sources: [child],
  draw(g, original, [kid]) {
    // Read in order from left to right. The marker points to the last child.
    for (let n=0; n<5; n++) {
      g.globalAlpha = n===4 ? 1 : .62;
      g.drawImage(kid, 18,0,156,192, 1+n*38,79,38,47);
    }
    g.drawImage(original, 136, 15, 46, 55, 155, 34, 36, 43);
  },
});
export const layouts: Record<string, Layout> = {
  docena: {
    sources: ["pic:1301:9"], // huevo
    draw(g, _, [egg]) {
      for (let n=0; n<12; n++) {
        g.drawImage(egg, 34,0,124,192, 2+32*(n%6),43+Math.floor(n/6)*55,28,44);
      }
    },
  },
  ciento: {
    sources: [],
    draw(g, original) {
      for (let n=0; n<100; n++) {
        g.drawImage(original, 9,1,17,17, 21+15*(n%10),2+14*Math.floor(n/10),13,13);
      }
      g.drawImage(original, 29,131,134,61, 46,144,100,48);
    },
  },
  doble: {
    sources: [],
    draw(g, original) {
      for(const x of [3,101,148]) g.drawImage(original, 4,38,82,147,x,53,42,76);
      g.fillStyle="#345085"; g.fillRect(73,45,3,93);
    },
  },
  duplicar: {
    sources: [],
    draw(g, original) {
      for(const [x,y] of [[2,52],[135,3],[135,100]]) g.drawImage(original,4,38,82,147,x,y,49,88);
      g.font="bold 64px sans-serif"; g.fillStyle="#345085"; g.fillText("→",60,115,65);
    },
  },
  quinta: fifth("pic:1802:6"),
  quinto: fifth("pic:1802:5"),
  "dar la mano": {
    sources:["pic:2604:2"], // focus on the handshake in conocer
    draw(g, _, [greeting]) { g.drawImage(greeting, 46,97,100,66, 0,33,192,127); },
  },
  paga: {
    sources:["pic:3900:5","pic:3706:6"], // salario and calendario
    draw(g, _, [wages,month]) {
      g.drawImage(month,66,0,60,60);
      g.drawImage(wages, 27,55,138,138);
    },
  },
  "castaño": {
    sources:["pic:3105:0","pic:4102:1","pic:4010:4"], // pelo, morena, rubio
    draw(g, _, [hair,dark,blond]) {
      // Round detail windows keep the hair contrasts distinct from the central swatch.
      for (const [side, source] of [dark,blond].entries()) {
        const x=side?168:24;
        g.save();
        g.beginPath(); g.arc(x,132,23,0,Math.PI*2); g.clip();
        g.drawImage(source, 71,side?17:27,50,50,x-23,109,46,46);
        g.restore();
      }
      g.drawImage(hair, 36,22,120,120);
    },
  },
};
