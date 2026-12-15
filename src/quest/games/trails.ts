import type { LessonId } from "./lessons";
import { line, oval, ring, type G } from "./field";
// A pilgrim's route doubles as a rail for a roaming lantern. Touch the
// moving blue flame to drive off a volley. Coordinates are in world space.
const trails: Record<LessonId, string> = {
  ladrillos: "M62 822L220 523L430 842L645 527",
  calle: "M105 840V738H579V621H138V513",
  serpiente: "M73 803C43 442 651 442 630 664S201 882 235 711Q246 628 390 662",
  empuja: "M96 835H284V658H462V537H634V841H445",
  laberinto: "M89 515V843H626V527H239V724H462V624",
  parejas: "M358 688C73 315 -44 980 358 688C717 330 779 1000 358 688",
  conecta: "M62 580H263V797H459V562H660",
  deletrea: "M79 842L237 525L412 837L543 525L647 824",
  bandejas: "M61 632H561C669 632 669 800 561 800H58",
  simon: "M60 692H154L211 536L309 851L390 622L487 734L543 649H658",
  frases: "M75 574H629V744H249L132 850V743H74Z",
  piedras: "M74 807Q171 430 267 764Q367 310 465 694Q546 435 633 621",
  escalada: "M166 853L589 756L149 668L501 577L319 512",
  carriles: "M142 833L367 758L572 677L128 604L378 531",
  invasores: "M75 539H637V646H116V759H615V843",
  honda: "M76 824Q285 292 644 811",
  aventura: "M90 822H215V723H421V622H635V531H356",
  comecocos: "M109 538H595V688H373V839H93V675H235",
  vuelo: "M72 730Q198 341 339 699T640 645",
  ahorcado: "M83 541Q366 1130 634 541",
  carrera: "M144 812C-30 649 303 445 557 555S479 939 144 812",
  escuadron: "M74 552L355 837L650 552L358 670Z",
  meteoros: "M655 539L438 700Q328 855 159 814C-26 751 155 448 394 577",
  neon: "M62 678L237 527H503L652 680L508 843H215Z",
  bloques: "M78 837V711H229V589H477V713H633V842",
  columnas: "M133 834V538H328V836H578V538",
  pildoras:
    "M131 665L435 536C647 459 732 697 580 741L271 846C99 907 8 729 131 665",
  gemas: "M78 644L199 527H512L641 644L361 847Z",
  burbujas: "M108 827C-23 661 228 578 319 776S708 727 598 570Q470 456 376 614",
  barriles: "M89 854L641 766L79 675L633 588L254 525",
  tuberias: "M88 532V762Q88 842 184 842H340V535H584V840",
  comando: "M82 815H278V598H502V739H628V523",
  aviones: "M60 805C427 843 643 525 369 525S303 847 655 621",
  rayo: "M542 514L171 674H528L145 845",
  campanas: "M75 834Q206 810 204 660C210 467 512 467 512 660Q528 808 650 834Z",
  modulo: "M95 674L240 528V831L480 528V831L626 674",
  capsulas: "M58 689C213 680 193 529 361 537S496 863 668 771",
  defensor: "M60 549C70 885 289 918 362 642Q567 1062 652 540",
  tunel: "M97 841V545H588V822H251V639H477",
  ciempies: "M89 528H560Q700 600 562 664H144Q16 761 144 828H639",
  justa: "M74 803L608 535Q716 647 473 709L189 548L565 831",
  piramide: "M361 521L91 833H626L361 521V833",
  excava: "M148 522V837H311V637H549V822H652",
  hamburguesa: "M81 824H640L522 700H151L79 573H628",
  pompas: "M361 819C-19 777 79 424 363 554C648 423 758 785 361 819",
  arcoiris: "M80 829C78 410 627 410 638 829H521C520 595 194 595 185 829Z",
  nieve: "M69 555Q137 1002 322 704T636 830",
  selva: "M63 526Q206 1113 384 566Q517 1088 648 529",
  zona: "M358 513V850L73 688H642L358 513",
  misiles: "M88 837L261 525L399 825L563 544L649 843",
  bombas: "M75 707H624Q695 529 475 533L217 845H611",
  buscaminas: "M67 837L367 536H623L302 850L70 586",
  adivina: "M75 798L220 525L361 798L509 525L647 798",
  crucigrama: "M71 632H292V529H426V632H637V755H426V849H292V755H71Z",
  flipper: "M237 840C-150 530 298 426 360 683C408 430 847 525 481 840",
};
export function lantern(id: LessonId, level: number) {
  const nodes = new Float32Array(258);
  if (typeof document !== "undefined") {
    const rail = document.createElementNS("http://www.w3.org/2000/svg", "path");
    rail.setAttribute("d", trails[id]);
    const len = rail.getTotalLength();
    for (let i = 0; i <= 128; i++) {
      const p = rail.getPointAtLength((len * i) / 128);
      nodes[i * 2] = p.x;
      nodes[i * 2 + 1] = p.y;
    }
  }
  const path = typeof Path2D === "undefined" ? null : new Path2D(trails[id]);
  let x = 0,
    y = 0,
    spent = 0;
  function advance(age: number, px: number, py: number) {
    const i =
      Math.round(64 + 64 * Math.sin(age * (0.51 + level * 0.019) + level)) * 2;
    x = nodes[i];
    y = nodes[i + 1];
    if (age >= spent && Math.hypot(x - px, y - py) < 47) {
      spent = age + 5;
      return true;
    }
    return false;
  }
  function paint(g: G, t: number) {
    if (!path) return;
    g.save();
    g.strokeStyle = "#030b2655";
    g.lineWidth = 30;
    g.stroke(path);
    g.strokeStyle = "#96eeff48";
    g.lineWidth = 4;
    g.stroke(path);
    if (t >= spent && x) {
      oval(g, x, y, 28, 28, "#00dafa64");
      ring(g, x, y, 24, "#93f4ff");
      line(g, x - 10, y, x + 10, y, "#d3ffff", 7);
      line(g, x, y - 10, x, y + 10, "#d3ffff", 7);
    }
    g.restore();
  }
  return {
    advance,
    paint,
    reset() {
      spent = x = y = 0;
    },
  };
}
