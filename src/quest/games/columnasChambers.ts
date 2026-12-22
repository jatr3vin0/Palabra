// Stack recipes run from floor to ceiling. Lowercase a–e are ice,
// f–j are fuses, p–t carry pictures, and uppercase A–E are stones.
export const chambers = [
  { name: "Terraza de sal", lanes: ["11", "", "00", "", "22", ""], ward: 2, ink: "#ffce7c", tide: 11, favor: "+4 monedas" },
  { name: "Esclusa del río", lanes: ["033", "13", "", "", "24", "044"], ward: 1, ink: "#55dbf2", tide: 4, favor: "Desagüe" },
  { name: "Bóveda de hielo", lanes: ["0b", "e", "411", "300", "a", "2d"], ward: 3, ink: "#adf0ff", tide: 9, favor: "Deshielo" },
  { name: "Relojería hundida", lanes: ["12", "33", "0h2", "3f4", "00", "24"], ward: 1, ink: "#eeae67", tide: 9, favor: "Fusibles +8 s" },
  { name: "Patio de tormenta", lanes: ["004", "", "241", "402", "", "330"], ward: 0, ink: "#8eb7fe", tide: 8, favor: "Comodín" },
  { name: "Diques gemelos", lanes: ["10BA", "44", "0", "3", "00", "31DE"], ward: 4, ink: "#8affc1", tide: 3, favor: "Super listo" },
  { name: "Galería de espejos", lanes: ["p13", "4p", "030p", "110", "r23", "34r"], ward: 2, ink: "#efb7ff", tide: 8, favor: "Salto" },
  { name: "Grieta de cristal", lanes: ["2e43", "4", "1c00", "44", "0", "34b1"], ward: 3, ink: "#ac9aff", tide: 7, favor: "Caída lenta +11 s" },
  { name: "Hornos de Demas", lanes: ["1g2A", "4j2", "33", "122", "0f4", "3i0D"], ward: 2, ink: "#ff916e", tide: 6, favor: "Explosión" },
  { name: "Santuario del ídolo", lanes: [], ward: 4, ink: "#ffc068", tide: 8, favor: "Escudo del prisma" },
] as const;
