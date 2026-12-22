import { line, oval, slab, type G } from "./field";
import { valleyRoutes } from "./valleyRoutes";

const silhouettes = [
  "arches", "scree", "reeds", "bastion", "gantries",
  "observatory", "snow", "viaduct", "spires", "citadel",
] as const;

export function valleyScenery(level: number, worldWidth: number) {
  const index = Math.min(9, Math.max(0, level - 1));
  const style = silhouettes[index], palette = valleyRoutes[index];
  let tile: HTMLCanvasElement | undefined;
  const span = 1450;
  if (typeof document !== "undefined") {
    const image = document.createElement("canvas");
    image.width = span;
    image.height = 325;
    const g = image.getContext("2d");
    if (g) {
      tile = image;
      const shadow = palette.hills[2], stone = palette.hills[1];
      const face = g.createLinearGradient(0, 35, 0, 291);
      face.addColorStop(0, palette.sky[2]);
      face.addColorStop(.33, palette.hills[0]);
      face.addColorStop(1, shadow);
      for (let i = 0; i < 8; i++) {
        const x = 56 + i * 176, y = 193 + (i * 47 + level * 27) % 89;
        const height = 52 + (i * 19 + level * 23) % 82;
        switch (style) {
          case "arches":
          case "viaduct": {
            const tower = y - height;
            slab(g,x-13,tower,26,height+33,stone,4);
            slab(g,x+110,tower,25,height+41,stone,4);
            g.save();
            g.strokeStyle=stone; g.lineWidth=style==="viaduct"?27:17;
            g.beginPath();g.ellipse(x+62,tower+49,56,47,0,Math.PI,Math.PI*2);g.stroke();
            g.strokeStyle=palette.sky[2]+"8a";g.lineWidth=4;
            g.beginPath();g.ellipse(x+62,tower+47,59,49,0,Math.PI,Math.PI*2);g.stroke();
            g.restore();
            if (style==="viaduct") line(g,x-16,tower-5,x+135,tower-5,stone,9);
            break;
          }
          case "scree":
          case "snow":
          case "spires": {
            const peak = y-height-58;
            g.fillStyle=face;
            g.beginPath();g.moveTo(x-49,y+27);g.lineTo(x-10,y-height+18);
            g.lineTo(x+23,peak);g.lineTo(x+76,y-47);g.lineTo(x+114,y+35);
            g.closePath();g.fill();
            line(g,x+23,peak,x+36,y+26,palette.hills[0],9);
            if (style==="snow") {
              g.fillStyle="#e3f9fa";
              g.beginPath();g.moveTo(x+1,peak+54);g.lineTo(x+23,peak);g.lineTo(x+53,peak+62);
              g.lineTo(x+28,peak+47);g.lineTo(x+14,peak+61);g.closePath();g.fill();
            } else if (style==="spires")
              line(g,x+23,peak,x+23,peak-28,palette.sky[2]+"a3",4);
            break;
          }
          case "reeds":
            for (let j=0;j<8;j++) {
              const stem=x+j*13, top=y-25-(j*31+i*9)%77;
              line(g,stem+17,y+31,stem,top,stone,5);
              oval(g,stem,top,5,12,palette.hills[0]);
            }
            line(g,x-15,y+27,x+132,y+27,palette.sky[2]+"83",2);
            break;
          case "gantries":
            for(let j=0;j<2;j++) {
              const post=x+j*91;
              line(g,post,y-height,post,y+51,stone,12);
              line(g,post,y-height+29,post+49,y-18,palette.hills[0],6);
            }
            line(g,x,y-height,x+118,y-height,shadow,13);
            line(g,x+65,y-height,x+65,y-45,palette.sky[2]+"94",4);
            slab(g,x+47,y-45,36,29,stone,3);
            break;
          default: {
            const tower = y-height;
            slab(g,x-33,tower,72,height+60,stone,5);
            slab(g,x+39,tower+43,82,height+17,shadow,2);
            line(g,x-31,tower,x+39,tower,palette.sky[2]+"94",5);
            if (style==="observatory") {
              oval(g,x+3,tower,33,23,stone);
              ringTower(g,x+3,tower-5,palette.sky[2]);
            } else if (style==="bastion") {
              for(let j=0;j<4;j++) slab(g,x-34+j*20,tower-13,13,15,stone,0);
            } else {
              line(g,x+3,tower,x+3,tower-49,stone,9);
              line(g,x-11,tower-31,x+17,tower-31,palette.sky[2]+"b0",4);
            }
            for(let j=0;j<3;j++) slab(g,x-23+j*22,tower+24,5,13,palette.sky[2]+"a2",2);
          }
        }
      }
    }
  }
  return (g: G, camera: number, margin: number) => {
    if (!tile) return;
    const drift = (camera / worldWidth) * span;
    for (let x=-drift-span; x<720+margin; x+=span)
      if (x+span > -margin) g.drawImage(tile,x,446);
  };
}

function ringTower(g: G, x: number, y: number, light: string) {
  oval(g,x,y,13,11,light+"5b");
  oval(g,x,y,5,5,light);
}
