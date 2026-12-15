import type { GameDef } from "../engine";
import { carriles, escalada, honda, invasores } from "./action";
import { EXAM_GAMES } from "./exam";
import { ahorcado, carrera, vuelo } from "./arcade";
import { comecocos } from "./classic";
import { aventura } from "./platformer";
import { bandejas, conecta, deletrea, frases, parejas, piedras, simon } from "./brain";
import { calle, empuja, laberinto, ladrillos, serpiente } from "./move";
import { barriles, comando, tuberias } from "./retro";
import { burbujas } from "./burbujas";
import { bloques, columnas, gemas, pildoras } from "./puzzle";
import { escuadron, meteoros, neon } from "./shmup";
import { aviones, campanas, capsulas, ciempies, defensor, modulo, rayo, tunel } from "./shmup2";

/** The childish games (globos, topos, escondidas, pesca, canon, cesta, plinko, ruleta) were removed on purpose (owner: adults must enjoy every game). */
export const GAMES: GameDef[] = [
  ladrillos, calle, serpiente, empuja, laberinto,
  parejas, conecta, deletrea, bandejas, simon, frases, piedras,
  escalada, carriles, invasores, honda,
  aventura, comecocos,
  vuelo, ahorcado, carrera,
  escuadron, meteoros, neon,
  bloques, columnas, pildoras, gemas, burbujas,
  barriles, tuberias, comando,
  aviones, rayo, campanas, modulo, capsulas, defensor, tunel, ciempies,
];
export const GAME_BY_ID: Record<string, GameDef> = Object.fromEntries([...GAMES, ...EXAM_GAMES].map((g) => [g.id, g]));
export { EXAM_GAMES };
