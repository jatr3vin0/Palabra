// Letter shelf heights are read from left to right. The rope can be
// reached from the floor or by jumping from a letter shelf.
export const templeRoutes = [
  { shelves: [632, 724, 632], rope: [619, 601], reward: "+2 monedas" },
  { shelves: [716, 646, 680, 610], rope: [122, 579], reward: "Luz de la cisterna" },
  { shelves: [694, 736, 620], rope: [572, 625], reward: "Armadura de roca" },
  { shelves: [710, 570, 634, 706], rope: [151, 551], reward: "Viento" },
  { shelves: [607, 695, 742, 695], rope: [598, 653], reward: "+4 monedas" },
  { shelves: [716, 628, 683, 725, 624], rope: [105, 612], reward: "Ahuyenta al guardián" },
  { shelves: [711, 669, 633, 684], rope: [570, 632], reward: "Calma el puente" },
  { shelves: [627, 722, 674, 611], rope: [132, 594], reward: "Escudo de hielo" },
  { shelves: [731, 622, 570, 604], rope: [611, 549], reward: "Reinicia la trampa" },
  { shelves: [589, 671, 728, 643, 564], rope: [168, 566], reward: "+1 vida o roca" },
] as const;
