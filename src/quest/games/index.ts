import { flipper } from "./table";
import { adivina, crucigrama } from "./letters";
import { bombas, buscaminas } from "./grid";
import { selva, zona, misiles } from "./patrol";
import { pompas, arcoiris, nieve } from "./islands";
import { justa, piramide, excava, hamburguesa } from "./heights";
import type { GameDef } from "../engine";
import { carriles, escalada, honda, invasores, plinko } from "./action";
import { EXAM_GAMES } from "./exam";
import { ahorcado, carrera, ruleta, vuelo } from "./arcade";
import { comecocos } from "./classic";
import { aventura } from "./platformer";
import { bandejas, conecta, deletrea, frases, parejas, piedras, simon } from "./brain";
import { cesta, calle, empuja, laberinto, ladrillos, serpiente } from "./move";
import { escuadron, meteoros, neon } from "./shmup";
import { aviones, campanas, capsulas, ciempies, defensor, modulo, rayo, tunel } from "./shmup2";
import { canon, escondidas, globos, pesca, topos } from "./tap";

export const GAMES: GameDef[] = [
  globos, topos, escondidas, pesca, canon, cesta, ladrillos, calle, serpiente, empuja, laberinto,
  parejas, conecta, deletrea, bandejas, simon, frases, piedras,
  escalada, carriles, plinko, invasores, honda,
  aventura, comecocos,
  vuelo, ruleta, ahorcado, carrera,
  escuadron, meteoros, neon,
  aviones, rayo, campanas, modulo, capsulas, defensor, tunel, ciempies,
  // Mission packs depend on array position. Append to preserve existing assignments.
  justa, piramide, excava, hamburguesa, pompas, arcoiris, nieve,
  selva, zona, misiles, bombas, buscaminas, adivina, crucigrama, flipper,
];
export const GAME_BY_ID: Record<string, GameDef> = Object.fromEntries([...GAMES, ...EXAM_GAMES].map((g) => [g.id, g]));
export { EXAM_GAMES };
