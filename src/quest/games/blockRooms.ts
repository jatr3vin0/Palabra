import { line, oval, ring, slab, type G } from "./field";

export type BlockFeat = "chute" | "row" | "current" | "treasure" | "impact" |
  "counter" | "soft" | "turn" | "reserve";
type BlockWork = { feat: BlockFeat; instruction: string; reward: string };
type BlockRoom = {
  stone: string;
  metal: string;
  light: string;
  work: readonly BlockWork[];
};
export const blockRooms: readonly BlockRoom[] = [
  { stone: "#142e46", metal: "#4c81a0", light: "#a4fbff", work: [
    { feat: "chute", instruction: "Entrega en una guía central", reward: "Sello del patio · +3" },
  ] },
  { stone: "#343644", metal: "#7e808e", light: "#ffcb88", work: [
    { feat: "row", instruction: "Cierra una fila de la muralla", reward: "Arriete · limpia una fila" },
  ] },
  { stone: "#143946", metal: "#296985", light: "#5affd7", work: [
    { feat: "current", instruction: "Aterriza sobre la corriente", reward: "Compuerta · detiene la corriente" },
  ] },
  { stone: "#3d2b36", metal: "#a16a4e", light: "#ffe08c", work: [
    { feat: "treasure", instruction: "Desentierra el tesoro y entrega", reward: "Veta de oro · +5" },
  ] },
  { stone: "#17364d", metal: "#6e8fc0", light: "#b7f2ff", work: [
    { feat: "impact", instruction: "Golpea desde seis filas", reward: "Deshielo · rompe toda la escarcha" },
  ] },
  { stone: "#42283b", metal: "#aa5766", light: "#ffa89c", work: [
    { feat: "counter", instruction: "Devuelve un ataque del rival", reward: "Contraataque · dos golpes más" },
  ] },
  { stone: "#292340", metal: "#7f5baf", light: "#dcc3ff", work: [
    { feat: "soft", instruction: "Baja dos veces antes de entregar", reward: "Farol · revela las palabras" },
  ] },
  { stone: "#492b2e", metal: "#b86350", light: "#ffd18a", work: [
    { feat: "turn", instruction: "Gira la pieza y entrega", reward: "Temple · activa el escudo" },
  ] },
  { stone: "#244241", metal: "#6c9b96", light: "#b1fff0", work: [
    { feat: "reserve", instruction: "Usa una reserva antes de entregar", reward: "Espejo estable · elimina la inversión" },
  ] },
  { stone: "#292145", metal: "#9b6996", light: "#fff3a7", work: [
    { feat: "impact", instruction: "Golpea desde seis filas", reward: "Primer sello · sube la muralla" },
    { feat: "row", instruction: "Cierra una fila de la muralla", reward: "Segundo sello · frena la caída" },
    { feat: "turn", instruction: "Gira la pieza antes de colocarla", reward: "Tercer sello · abre el abismo" },
  ] },
];

export function paintBlockRoom(g: G, room: BlockRoom, index: number, clock: number) {
  const metal = room.metal;
  const bright = room.light;
  slab(g, 170, 214, 380, 500, room.stone, 12);
  for (let i = 0; i < 6; i++) {
    const y = 241 + i * 80;
    if (index === 0 || index === 1) {
      line(g, 183, y, 537, y, metal, index === 1 ? 10 : 5);
      line(g, 234 + (i % 2) * 60, y, 234 + (i % 2) * 60, y + 33, metal);
      line(g, 450 - (i % 2) * 60, y, 450 - (i % 2) * 60, y + 33, metal);
    } else if (index === 2) {
      const flow = 38 * Math.sin(clock * 2 + i);
      line(g, 220 + flow, y, 400 + flow, y - 18, metal, 13);
      line(g, 315 - flow, y + 27, 485 - flow, y + 11, metal, 7);
    } else if (index === 3) {
      oval(g, 360, y + 30, 158 - 13 * i, 57, metal);
      oval(g, 360, y + 33, 145 - 13 * i, 48, room.stone);
    } else if (index === 4) {
      line(g, 185 + 65 * i, 234, 214 + i * 58, y + 57, metal, 4 + i);
      line(g, 184 + 63 * i, 266, 206 + i * 64, y, metal);
    } else if (index === 5) {
      line(g, 192, y, 343, y + 48, metal, 9);
      line(g, 528, y, 377, y + 48, metal, 9);
    } else if (index === 6) {
      ring(g, 360, 469, 33 + i * 34, metal, 0.86);
    } else if (index === 7) {
      const spark = Math.sin(clock * 3 + i);
      line(g, 206 + 54 * i, 459, 201 + 55 * i, 709, metal, 18);
      oval(g, 206 + 54 * i, 461 + spark * 24, 5, 8, bright);
    } else if (index === 8) {
      const x = 190 + i * 52;
      line(g, x, 217, 720 - x, 714, metal, 5);
      line(g, 720 - x, 217, x, 714, metal, 5);
    } else {
      const limb = 43 + i * 18;
      line(g, 360 - limb, 215 + i * 15, 360 - limb, 714, metal, 9);
      line(g, 360 + limb, 215 + i * 15, 360 + limb, 714, metal, 9);
    }
  }
  for (let i = 0; i < 6; i++) {
    const y = 250 + i * 84, pulse = Math.sin(clock * 2.4 + i);
    oval(g, 177, y, 3, 4 + pulse, bright);
    oval(g, 543, y, 3, 4 - pulse, bright);
  }
}
