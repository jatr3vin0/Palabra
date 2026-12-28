/**
 * The explorable villages of the Pilgrim's road. Pure data (no drawing, no React) so words.ts and the
 * voice corpus can read it. Each village is a small walkable place: the child taps things to touch them,
 * hears the Spanish name and a short sentence, and sees both. `emoji` is "" only where no honest picture
 * exists (mud, fog, dust, the cell, the giant) — those are drawn as vector art and drilled as text words.
 */
export type Fx = "sink" | "splash" | "shake" | "glow" | "pop" | "spin" | "burst" | "fire";
export type Kind = "mud" | "fog" | "dust" | "cell" | "giant";
export type VObj = {
  es: string; en: string; emoji: string; fx: Fx; kind?: Kind;
  say: string; sayEn: string;
  x: number; y: number; size: number;
};
export type Village = {
  id: string; zone: string; title: { es: string; en: string };
  intro: { es: string; en: string };
  pal: "meadow" | "sunset" | "night" | "water" | "desert" | "cave" | "castle" | "snow";
  ground: [string, string]; speck: string; decor: string[];
  gate: { y: number; side: -1 | 1 };
  objs: VObj[];
};

type Raw = [string, string, string, Fx, string, string, Kind?];
/** Lay the raw rows out on a 3 × 3 grid (deterministic, gently staggered). */
function lay(rows: Raw[]): VObj[] {
  return rows.map(([es, en, emoji, fx, say, sayEn, kind], i) => {
    const col = i % 3, row = Math.floor(i / 3);
    return {
      es, en, emoji, fx, kind, say, sayEn,
      x: 125 + col * 235 + (row % 2 ? 28 : -18) + ((i * 37) % 21) - 10,
      y: 410 + row * 195 + ((i * 53) % 25) - 12,
      size: kind === "mud" ? 210 : kind === "giant" ? 190 : 112,
    };
  });
}

export const VILLAGES: Village[] = [
  {
    id: "pantano", zone: "pantano", title: { es: "El Pantano del Desánimo", en: "The Slough of Despond" },
    intro: { es: "Bienvenido al pantano. ¡Toca el barro y todo lo que ves!", en: "Welcome to the swamp. Touch the mud and everything you see!" },
    pal: "water", ground: ["#5d7a4a", "#3d5a3a"], speck: "#2f4a2c", decor: ["🌾", "🌿"],
    gate: { y: 4090, side: -1 },
    objs: lay([
      ["el barro", "the mud", "", "sink", "El barro es pesado. ¡Cuidado!", "The mud is heavy. Careful!", "mud"],
      ["la rana", "the frog", "🐸", "pop", "La rana salta en el pantano.", "The frog jumps in the swamp."],
      ["los juncos", "the reeds", "🌾", "shake", "Los juncos se mueven con el viento.", "The reeds sway in the wind."],
      ["la niebla", "the fog", "", "glow", "La niebla es gris y fría.", "The fog is grey and cold.", "fog"],
      ["el mosquito", "the mosquito", "🦟", "pop", "El mosquito pica en el pantano.", "The mosquito bites in the swamp."],
      ["la carga", "the burden", "🎒", "shake", "Mi carga es muy pesada.", "My burden is very heavy."],
      ["las gotas", "the drops", "💧", "splash", "Las gotas caen en el barro.", "The drops fall in the mud."],
      ["la ayuda", "the help", "🤝", "glow", "Ayuda me da la mano.", "Help gives me his hand."],
      ["el libro", "the book", "📖", "glow", "El libro me da esperanza.", "The book gives me hope."],
    ]),
  },
  {
    id: "puerta", zone: "puerta", title: { es: "La Puerta Estrecha", en: "The Narrow Gate" },
    intro: { es: "Esta es la puerta estrecha. ¡Toca la puerta y llama!", en: "This is the narrow gate. Touch the door and knock!" },
    pal: "meadow", ground: ["#8fbf6a", "#5f9a4a"], speck: "#4f8a3c", decor: ["🌳", "🌷"],
    gate: { y: 3890, side: -1 },
    objs: lay([
      ["la puerta", "the door", "🚪", "shake", "La puerta es estrecha.", "The door is narrow."],
      ["la campana", "the bell", "🔔", "shake", "La campana suena fuerte.", "The bell rings loudly."],
      ["la llave", "the key", "🔑", "glow", "La llave abre la puerta.", "The key opens the door."],
      ["el muro", "the wall", "🧱", "pop", "El muro es alto.", "The wall is tall."],
      ["la flecha", "the arrow", "🏹", "pop", "La flecha vuela rápido.", "The arrow flies fast."],
      ["el guardia", "the guard", "💂", "pop", "El guardia cuida la puerta.", "The guard watches the gate."],
      ["la bota", "the boot", "🥾", "pop", "La bota me ayuda a caminar.", "The boot helps me walk."],
      ["el sol", "the sun", "☀️", "glow", "El sol brilla en el camino.", "The sun shines on the road."],
      ["el mapa", "the map", "🗺️", "spin", "El mapa muestra el camino.", "The map shows the road."],
    ]),
  },
  {
    id: "interprete", zone: "interprete", title: { es: "La Casa del Intérprete", en: "The Interpreter's House" },
    intro: { es: "Esta es la casa del Intérprete. ¡Toca las cosas para ver su historia!", en: "This is the Interpreter's house. Touch things to see their story!" },
    pal: "castle", ground: ["#b89a6a", "#8a6f48"], speck: "#6f5736", decor: ["🕯️", "📚"],
    gate: { y: 2520, side: -1 },
    objs: lay([
      ["la vela", "the candle", "🕯️", "fire", "La vela da luz en el cuarto.", "The candle gives light in the room."],
      ["el cuadro", "the painting", "🖼️", "glow", "El cuadro cuenta una historia.", "The painting tells a story."],
      ["el polvo", "the dust", "", "burst", "El polvo está en el suelo.", "The dust is on the floor.", "dust"],
      ["la escoba", "the broom", "🧹", "shake", "La escoba limpia el polvo.", "The broom cleans the dust."],
      ["el aceite", "the oil", "🛢️", "glow", "El aceite mantiene el fuego.", "The oil keeps the fire alive."],
      ["el fuego", "the fire", "🔥", "fire", "El fuego no se apaga.", "The fire does not go out."],
      ["la lámpara", "the lamp", "🪔", "glow", "La lámpara está llena de aceite.", "The lamp is full of oil."],
      ["el agua", "the water", "💧", "splash", "El agua es buena para beber.", "Water is good to drink."],
      ["el pan", "the bread", "🍞", "pop", "El pan es para todos.", "The bread is for everyone."],
    ]),
  },
  {
    id: "colina", zone: "colina", title: { es: "La Colina Dificultad", en: "The Hill Difficulty" },
    intro: { es: "Esta es la colina. Sube despacio y toca todo.", en: "This is the hill. Climb slowly and touch everything." },
    pal: "desert", ground: ["#c9a96a", "#a07f48"], speck: "#8a6a38", decor: ["🪨", "🌵"],
    gate: { y: 2060, side: 1 },
    objs: lay([
      ["la fuente", "the fountain", "⛲", "splash", "La fuente tiene agua fresca.", "The fountain has fresh water."],
      ["el león", "the lion", "🦁", "shake", "El león está atado.", "The lion is chained."],
      ["la montaña", "the mountain", "🗻", "pop", "La montaña es muy alta.", "The mountain is very tall."],
      ["el bastón", "the walking stick", "🦯", "shake", "El bastón me ayuda a subir.", "The walking stick helps me climb."],
      ["el sudor", "the sweat", "💦", "splash", "El sudor cae de mi frente.", "Sweat falls from my forehead."],
      ["el viento", "the wind", "💨", "spin", "El viento sopla en la colina.", "The wind blows on the hill."],
      ["el cactus", "the cactus", "🌵", "pop", "El cactus tiene espinas.", "The cactus has thorns."],
      ["la serpiente", "the snake", "🐍", "pop", "La serpiente se esconde.", "The snake hides."],
      ["la hierba", "the grass", "🌿", "pop", "La hierba es suave.", "The grass is soft."],
    ]),
  },
  {
    id: "palacio", zone: "palacio", title: { es: "El Palacio Hermoso", en: "The Palace Beautiful" },
    intro: { es: "Este es el palacio hermoso. ¡Toca el escudo, el piano y los libros!", en: "This is the Palace Beautiful. Touch the shield, the piano and the books!" },
    pal: "castle", ground: ["#d9c6a0", "#b49a6e"], speck: "#9a8056", decor: ["🏰", "🌷"],
    gate: { y: 1350, side: 1 },
    objs: lay([
      ["el escudo", "the shield", "🛡️", "glow", "El escudo me protege.", "The shield protects me."],
      ["la espada", "the sword", "🗡️", "glow", "La espada es de luz.", "The sword is made of light."],
      ["la biblioteca", "the library", "📚", "glow", "La biblioteca tiene muchos libros.", "The library has many books."],
      ["el piano", "the piano", "🎹", "pop", "El piano suena bonito.", "The piano sounds beautiful."],
      ["el violín", "the violin", "🎻", "pop", "El violín canta una canción.", "The violin sings a song."],
      ["el casco", "the helmet", "⛑️", "glow", "El casco protege la cabeza.", "The helmet protects the head."],
      ["la corona", "the crown", "👑", "spin", "La corona es de oro.", "The crown is made of gold."],
      ["la cama", "the bed", "🛏️", "pop", "En la cama hay paz.", "In the bed there is peace."],
      ["la estrella", "the star", "⭐", "glow", "La estrella brilla en la noche.", "The star shines in the night."],
    ]),
  },
  {
    id: "valle", zone: "valle", title: { es: "El Valle de la Humillación", en: "The Valley of Humiliation" },
    intro: { es: "Este es el valle. Aquí hay una batalla. ¡Sé valiente!", en: "This is the valley. There is a battle here. Be brave!" },
    pal: "cave", ground: ["#7a6a8a", "#4f4260"], speck: "#3e3350", decor: ["🪨", "💨"],
    gate: { y: 1020, side: 1 },
    objs: lay([
      ["el dragón", "the dragon", "🐉", "fire", "El dragón respira fuego.", "The dragon breathes fire."],
      ["la batalla", "the battle", "⚔️", "shake", "La batalla es difícil, pero Dios ayuda.", "The battle is hard, but God helps."],
      ["la venda", "the bandage", "🩹", "glow", "La venda cura la herida.", "The bandage heals the wound."],
      ["el miedo", "the fear", "😨", "shake", "El miedo se va con la fe.", "Fear leaves with faith."],
      ["la fe", "the faith", "✝️", "glow", "La fe es mi escudo.", "Faith is my shield."],
      ["el humo", "the smoke", "💨", "spin", "El humo sube del dragón.", "Smoke rises from the dragon."],
      ["la nube", "the cloud", "☁️", "pop", "La nube cubre el valle.", "The cloud covers the valley."],
      ["el murciélago", "the bat", "🦇", "pop", "El murciélago vuela en la sombra.", "The bat flies in the shadow."],
      ["la luna", "the moon", "🌙", "glow", "La luna mira el valle.", "The moon watches the valley."],
    ]),
  },
  {
    id: "feria", zone: "feria", title: { es: "La Feria de la Vanidad", en: "Vanity Fair" },
    intro: { es: "Esta es la feria. Hay mucho ruido y muchas cosas. ¡Toca y mira!", en: "This is the fair. There is lots of noise and lots of things. Touch and look!" },
    pal: "sunset", ground: ["#d98a6a", "#a95a4a"], speck: "#8a4a3c", decor: ["🎈", "🚩"],
    gate: { y: 840, side: -1 },
    objs: lay([
      ["las joyas", "the jewels", "💎", "glow", "Las joyas brillan mucho.", "The jewels sparkle a lot."],
      ["el vestido", "the dress", "👗", "pop", "El vestido es bonito y caro.", "The dress is pretty and expensive."],
      ["el anillo", "the ring", "💍", "spin", "El anillo es de oro.", "The ring is made of gold."],
      ["el globo", "the balloon", "🎈", "pop", "El globo sube al cielo.", "The balloon rises to the sky."],
      ["la bandera", "the flag", "🚩", "shake", "La bandera está en el aire.", "The flag is in the air."],
      ["la máscara", "the mask", "🎭", "spin", "La máscara esconde la cara.", "The mask hides the face."],
      ["el reloj", "the clock", "⏰", "spin", "El reloj corre y corre.", "The clock runs and runs."],
      ["el dulce", "the candy", "🍬", "pop", "El dulce es muy dulce.", "The candy is very sweet."],
      ["el tambor", "the drum", "🥁", "shake", "El tambor suena fuerte.", "The drum sounds loud."],
    ]),
  },
  {
    id: "castillo", zone: "montes", title: { es: "El Castillo de la Duda", en: "Doubting Castle" },
    intro: { es: "Este es el castillo del gigante Desesperación. ¡Busca la llave de la promesa!", en: "This is Giant Despair's castle. Find the key of promise!" },
    pal: "night", ground: ["#4a4a5a", "#2a2a38"], speck: "#1f1f2c", decor: ["🦇", "🕸️"],
    gate: { y: 560, side: -1 },
    objs: lay([
      ["el castillo", "the castle", "🏰", "shake", "El castillo es oscuro y frío.", "The castle is dark and cold."],
      ["la cadena", "the chain", "⛓️", "shake", "La cadena es muy pesada.", "The chain is very heavy."],
      ["la llave", "the key", "🔑", "glow", "¡La llave de la promesa abre la puerta!", "The key of promise opens the door!"],
      ["el candado", "the padlock", "🔒", "shake", "El candado está cerrado.", "The padlock is locked."],
      ["la araña", "the spider", "🕷️", "pop", "La araña teje su tela.", "The spider weaves its web."],
      ["la celda", "the cell", "", "shake", "La celda es pequeña y oscura.", "The cell is small and dark.", "cell"],
      ["el gigante", "the giant", "", "shake", "El gigante duerme. ¡Silencio!", "The giant is sleeping. Silence!", "giant"],
      ["la esperanza", "the hope", "✨", "glow", "La esperanza abre todas las puertas.", "Hope opens every door."],
      ["la vela", "the candle", "🕯️", "fire", "Una vela da luz en la noche.", "A candle gives light in the night."],
    ]),
  },
  {
    id: "montes", zone: "montes", title: { es: "Los Montes Deleitables", en: "The Delectable Mountains" },
    intro: { es: "Estos son los montes deleitables. ¡Qué paz! Toca las flores, las ovejas y el telescopio.", en: "These are the Delectable Mountains. What peace! Touch the flowers, the sheep and the telescope." },
    pal: "snow", ground: ["#a8d98a", "#6fb35a"], speck: "#5a9a48", decor: ["🌷", "🌻"],
    gate: { y: 420, side: -1 },
    objs: lay([
      ["el pastor", "the shepherd", "🧑‍🌾", "glow", "El pastor cuida las ovejas.", "The shepherd looks after the sheep."],
      ["el telescopio", "the telescope", "🔭", "spin", "El telescopio ve la Ciudad Celestial.", "The telescope sees the Celestial City."],
      ["la manzana", "the apple", "🍏", "pop", "La manzana es dulce.", "The apple is sweet."],
      ["el girasol", "the sunflower", "🌻", "pop", "El girasol mira al sol.", "The sunflower looks at the sun."],
      ["la mariposa", "the butterfly", "🦋", "pop", "La mariposa vuela alto.", "The butterfly flies high."],
      ["el arcoíris", "the rainbow", "🌈", "glow", "El arcoíris sale después de la lluvia.", "The rainbow comes out after the rain."],
      ["la abeja", "the bee", "🐝", "pop", "La abeja hace miel.", "The bee makes honey."],
      ["la zanahoria", "the carrot", "🥕", "pop", "La zanahoria crece en la tierra.", "The carrot grows in the earth."],
      ["el cordero", "the lamb", "🐑", "pop", "El cordero salta en el monte.", "The lamb jumps on the mountain."],
    ]),
  },
];
export const VILLAGE_BY_ID: Record<string, Village> = Object.fromEntries(VILLAGES.map((v) => [v.id, v]));
