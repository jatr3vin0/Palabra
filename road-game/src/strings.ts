import {campaign} from './campaign.js';
import { scenes, journeyUI } from './journey-copy.js';
import { CHAPTERS, STATIONS } from './route.js';
export const SWAMP_UI = {
  title: 'El Pantano del Desánimo',
  intro: 'Cruza por las piedras del centro o corre por los troncos antes de que se hundan.',
  hint: 'Las burbujas avisan cuando un tronco se hunde.',
  win: '¡Cruzaste el pantano!',
  complete: 'El farol de Auxilio ilumina la orilla.',
  next: 'Siguiente tramo',
};
export const VILLAGE_UI = {
  title: 'La Aldea de la Moralidad',
  intro: 'Sigue la calle hacia la plaza o sube por los tejados. Escucha las palabras junto a las casas.',
  win: '¡Llegaste a la aldea!',
};
export const HEDGE_UI = {
  title: 'La Puerta Estrecha',
  intro: 'Cruza los setos y esquiva las flechas de luz. En la bifurcación, sigue el dibujo que corresponde a la palabra.',
  hint: 'La línea brillante avisa antes de la flecha.',
  win: '¡Llegaste a la Puerta Estrecha!',
  complete: 'El farol de la entrada ilumina el camino.',
  warning: 'Sigue el dibujo correcto. Un desvío incorrecto cuesta una vida.',
  wrong: 'Perdiste una vida. El camino central te permite continuar.',
  right: '¡Camino correcto! Ganaste un escudo.',
  bypass: 'Sigue el camino central.',
};
export const SINAI_UI = {
  title: 'El Monte Sinaí',
  intro: 'Sube por las terrazas. Si ves polvo, espera a que pase la roca.',
  win: '¡Llegaste al Monte Sinaí!',
};
export const MAP_UI = {
  map: 'Mapa del camino',
  previous: 'Capítulo anterior',
  next: 'Capítulo siguiente',
  locked: 'Completa el tramo anterior',
  unavailable: 'En preparación',
  replay: 'Puedes volver a jugar',
  ready: 'Listo para jugar',
  forward: 'Vista desde atrás',
  side: 'Vista lateral',
};
export const INTERPRETER_UI = {
  title: 'La Casa del Intérprete',
  intro: 'Pulsa abajo junto a una palanca para tender el puente. Usa el ascensor para buscar tesoros.',
  win: '¡Llegaste a la Casa del Intérprete!',
};
export const POWER_UI = {
  shield: 'Burbuja protectora',
  magnet: 'Imán de monedas',
  speed: 'Botas rápidas', wings: 'Alas para planear',
  star: 'Estrella protectora',
};
export const ROOM_UI = {
  6: { title: 'La Sala del Polvo', intro: 'Sigue los rayos de sol. Activa el agua para abrir paso entre el polvo.', win: '¡Cruzaste la sala del polvo!' },
  7: { title: 'El Cuarto de Pasión y Paciencia', intro: 'Las bandejas salen y se esconden. Espera a que se extiendan para subir.', win: '¡Llegaste al cuarto de los regalos!' },
  8: { title: 'El Fuego tras el Muro', intro: 'El humo te avisa antes de cada llama. Pasa cuando se enfríe el ladrillo.', win: '¡Encontraste el paso tras el fuego!' },
  9: { title: 'El Baño del Jardín', intro: 'Sube a las tablas flotantes y usa la compuerta para despejar el canal.', win: '¡Llegaste al baño del jardín!' },
  10: { title: 'El Cuarto del Hombre del Rastrillo', intro: 'Mira los dientes del rastrillo. Salta cuando empiece a barrer.', win: '¡Llegaste al cuarto del rastrillo!' },
};
export const WALL_UI = {
  title: 'El Camino del Muro de la Salvación',
  intro: 'Sigue la luz entre las puertas de piedra y salta sobre los rodillos.',
  hint: 'La puerta está iluminada. Muévete hacia la abertura.',
  win: '¡Llegaste al camino del muro!',
  complete: 'Una luz al otro lado indica el camino hacia la Cruz.',
};
export const CROSS_UI = {
  title: 'La Cruz',
  intro: 'Sube por las terrazas. Mantén abajo y salta para alcanzar los escondites altos.',
  win: '¡Llegaste a la Cruz!',
};
export const HIGHLAND_UI = {
  13: { title:'La Hondonada de los Tres Durmientes', intro:'Salta las cadenas rodantes o sube por las raíces.', win:'¡Llegaste a la hondonada!' },
  14: { title:'La Colina Dificultad', intro:'Sube por las repisas y espera a que pasen las piedras.', win:'¡Alcanzaste la Colina Dificultad!' },
  15: { title:'El Cenador de la Colina', intro:'Las repisas agrietadas ceden. Las de madera se mantienen firmes.', win:'¡Llegaste al cenador!' },
  16: { title:'El Paso del Gigante Maul', intro:'Cruza el barranco. Para vencer a Maul, salta la onda y cae en la marca iluminada.', win:'¡Maul abrió el paso!' },
  17: { title:'El Paso de los Leones Encadenados', intro:'Mira las cadenas. Apártate cuando un león levante la pata.', win:'¡Cruzaste la calzada de los leones!' },
  18: { title:'El Palacio Hermoso', intro:'Los ascensores suben y bajan en turnos opuestos. Usa la palanca del balcón.', win:'¡Llegaste al Palacio Hermoso!' },
  19: { title:'El Valle de la Humillación', intro:'Desliza hacia abajo y mantén para cubrirte. Después, cae sobre la marca de Apolión.', win:'¡Apolión se retiró!' },
};
export const MID_UI = {
  20: { title:'El Valle de Sombra de Muerte', intro:'Sigue los faroles entre la niebla. El vapor avisa antes de subir.', win:'¡Encontraste la salida de la niebla!', hint:'Sigue la luz de los faroles.' },
  21: { title:'La Cueva a la Salida del Valle', intro:'Mira la sombra de las piedras antes de cruzar la cueva.', win:'¡Volviste a la luz!' },
  22: { title:'La Posada de Gayo', intro:'Rebota en los sacos y sube al altillo. Espera junto a las mesas.', win:'¡Llegaste a la Posada de Gayo!' },
  23: { title:'La Feria de la Vanidad', intro:'Rebota en los globos. Las campanas avisan cuando cambian de rumbo los puestos.', win:'¡Cruzaste la avenida de la feria!', hint:'Cae sobre los globos para rebotar.' },
  24: { title:'El Tribunal de la Feria', intro:'Salta la onda del mazo. Cae en la marca luminosa cuando el juez baje el brazo.', win:'¡La puerta del tribunal se abrió!' },
  25: { title:'La Casa de Mnasón', intro:'Sube por los toldos o toma el camino del patio.', win:'¡Llegaste a la Casa de Mnasón!' },
  26: { title:'La Mina de Plata de Demas', intro:'La campana avisa antes de que salga la vagoneta. Espera fuera del carril.', win:'¡Saliste de la mina!' },
};
export const LATE_UI = {
  27:{title:'El Pilar de Sal',intro:'Las cintas muestran el viento. Las rocas te dan abrigo.',win:'¡Rodeaste el pilar de sal!',hint:'Cruza cuando bajen las cintas.'},
  28:{title:'El Río de Dios',intro:'Súbete a las balsas cuando se acerquen al islote o sigue por los peldaños secos.',win:'¡Llegaste a la orilla del Río de Dios!'},
  29:{title:'El Prado del Atajo',intro:'La lluvia inunda el pasto bajo. El centro permanece firme.',win:'¡Pasaste el último seto!',hint:'Vuelve al centro cuando suba el agua.'},
  30:{title:'El Castillo de la Desesperación',intro:'Busca la llave de la Promesa y salta las ondas del gigante.',win:'¡Abriste la puerta del castillo!'},
  31:{title:'Los Montes Deleitables',intro:'Frena con tiempo sobre el hielo. Los faroles marcan la subida.',win:'¡Llegaste al refugio de los pastores!'},
  32:{title:'El Precipicio del Error',intro:'Salta en cuanto crujan las repisas. Busca los descansos de piedra firme.',win:'¡Subiste al mirador!'},
  33:{title:'Las Tumbas del Monte Cautela',intro:'Enciende los faroles para abrir el paso por la niebla.',win:'¡Encontraste el sendero del monte!'},
};
export const SUMMIT_UI = {
  giant:'Desesperación', key:'¡Encontraste la llave de la Promesa!', lock:'¡La llave abrió la puerta!',
  mist:'¡El farol revela el paso!',
};
export const MARKET_UI = {
  judge:'Odia-lo-bueno', gavel:'¡Cuidado con el mazo!', cart:'¡Suena la campana de la vagoneta!',
};
export const BOSS_UI = {
  maul: 'Maul', apollyon: 'Apolión',
  warning: '¡Atención al suelo!',
  opening: 'Cae sobre la marca luminosa.',
  guard: 'Mantén abajo para cubrirte.',
  won: '¡El camino se abre!',
  lion: 'La pata levantada anuncia un zarpazo.',
};
export const CITY = 'La Ciudad de la Destrucción';
export const FIELD = 'El Campo del Evangelista';
export const DISTRICTS = ['La última luz', 'Los tejados', 'El mercado', 'Las chimeneas', 'La muralla', 'El huerto', 'Entre la niebla'];
export const UI = {
  brand: 'Palabra', siteTitle: 'El Camino · Palabra', pageTitle: 'El Camino · La huida', game: 'El Camino', chapter: 'La huida', intro: 'Salta dos veces en el aire. Rompe cajas y busca los tres fragmentos de luz.',
  play: 'Jugar', again: 'Jugar de nuevo', continue: 'Continuar', pause: 'Pausa', sound: 'Sonido',
  soundOff: 'Sonido desactivado', soundOn: 'Sonido activado', boy: 'Peregrino', girl: 'Peregrina',
  pound: 'Golpe al suelo', double: 'Pulsa salto otra vez en el aire',
  crate: '¡Salta sobre la caja para romperla!', poundHelp: 'En el aire, pulsa abajo para romper cajas de un golpe',
  left: 'Izquierda', right: 'Derecha', jump: 'Salta', move: 'Avanza', life: 'Vidas', coins: 'Monedas',
  shards: 'Fragmentos de luz', time: 'Tiempo', progress: 'Progreso', checkpoint: 'Farol encendido',
  win: '¡Llegaste al campo!', lose: 'Se apagó el último farol', retry: 'Inténtalo de nuevo',
  charge: 'Mantén abajo y luego salta para subir más alto.',
  bridge: '¡Puente abierto!', clearDust: '¡El agua asentó el polvo!', drain: '¡Canal despejado!',
  rake: 'Salta cuando el rastrillo avance.',
  rock: 'Polvo y piedrecillas anuncian una roca. Espera junto al refugio.',
  ember: 'Espera a que pase el fuego', fell: '¡Uy!', shard: '¡Un fragmento de luz!',
  bale: '¡Salta sobre la paja!', stars: 'Estrellas', short: 'Pulsa dos veces para saltar más alto. Pulsa abajo en el aire para golpear el suelo.',
};
export const TRAIL_UI = {
  instructions: 'El peregrino avanza solo. Muévete a los lados, salta las grietas y rompe las cajas.',
  run: 'Desliza a un lado para moverte. Toca para saltar.',
  keyboard: 'Usa las flechas para moverte y pulsa la barra espaciadora para saltar.',
  gap: 'Salta la grieta. Sigue las monedas.',
  complete: 'El farol del Evangelista te espera.',
  classic: 'Volver a la vista lateral',
};
export const PRACTICE_UI = {
  learned: 'Palabras oídas',
  listen: 'Escucha otra vez',
  question: 'Elige el dibujo',
  skip: 'Seguir sin responder',
  correct: '¡Muy bien!',
  missed: 'Volverás a ver esta palabra.',
  coins: 'Premio de monedas',
  shield: 'Burbuja protectora',
  magnet: 'Imán de monedas',
  reveal: '¡Sigue la bandera hacia un fragmento!',
  picture: 'Dibujo',
};
export const STRINGS: string[] = [...new Set([...campaign.groups.flatMap(g=>g.flatMap(w=>[w.row[3],...w.pair])),...Object.values(journeyUI), ...scenes.map(row=>row[3]), CITY, FIELD, ...DISTRICTS, ...Object.values(UI), ...Object.values(TRAIL_UI), ...Object.values(PRACTICE_UI), ...Object.values(SWAMP_UI), ...Object.values(VILLAGE_UI), ...Object.values(HEDGE_UI), ...Object.values(SINAI_UI), ...Object.values(MAP_UI), ...Object.values(INTERPRETER_UI), ...Object.values(POWER_UI), ...Object.values(ROOM_UI).flatMap(room=>Object.values(room)), ...Object.values(WALL_UI), ...Object.values(CROSS_UI), ...Object.values(HIGHLAND_UI).flatMap(chapter=>Object.values(chapter)), ...Object.values(BOSS_UI), ...Object.values(MID_UI).flatMap(chapter=>Object.values(chapter)), ...Object.values(MARKET_UI), ...Object.values(LATE_UI).flatMap(chapter=>Object.values(chapter)), ...Object.values(SUMMIT_UI), ...STATIONS, ...CHAPTERS])];
