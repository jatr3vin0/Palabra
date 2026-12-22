// A larger offset leaves a deeper gap above the infection in that column.
export const clinicPlans = [
  { title: "Botica", color: 0, prize: "+4 monedas", depth: [0, 0, 2, 2, 2, 2, 0, 0] },
  { title: "Cuello de cristal", color: 2, prize: "Caída lenta", depth: [0, 0, 2, 3, 2, 0, 0] },
  { title: "Sala solar", color: 1, prize: "Suero lleno", depth: [2, 0, 0, 2, 0, 2, 0, 0, 2] },
  { title: "Doble repisa", color: 2, prize: "Vista de tres dosis", depth: [0, 2, 0, 0, 2, 0, 2, 0] },
  { title: "Rey escarlata", color: 0, prize: "Fiebre lista", depth: [0, 2, 0, 0, 0, 0, 2, 0] },
  { title: "Sala polar", color: 2, prize: "Deshielo", depth: [0, 0, 2, 0, 2, 0, 2, 0, 0] },
  { title: "Aislamiento", color: 0, prize: "Comodín", depth: [2, 0, 2, 3, 0, 2, 0, 2] },
  { title: "Inversión", color: 1, prize: "Tiempo clínico +6 s", depth: [0, 2, 2, 0, 3, 0, 2, 2, 0] },
  { title: "Contagio", color: 1, prize: "Dosis de tres colores", depth: [0, 0, 2, 2, 0, 2, 2, 0, 0] },
  { title: "Tres corazones", color: 2, prize: "Contagio −36 s", depth: [2, 0, 0, 2, 3, 2, 0, 0, 2] },
] as const;
