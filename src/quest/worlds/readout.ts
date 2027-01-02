import { missionCue } from "./courses";
import type { Run } from "./run";

// Same compact instrument in the real lesson and on the six-minute run.
// Keep it out of React's animation loop and leave space for the phone clock.
export function readout(el: HTMLElement | null, s: Run) {
  if (!el) return;
  let label = "",
    mode = "";
  const hit = s.impacts.find((b) => b.t < 0.52 && (b.kind === "guard" || b.kind === "hurt"));
  if (!s.duel.active) {
    if (s.id === "carrera") {
      const metres = Math.max(0, Math.ceil((s.finish - s.distance) / 10) * 10);
      label = s.place + ".º / 6    ·    " + Math.round(s.speed * 3.6) + " km/h    ·    " + metres + " m";
      if (s.skid > 0) {
        mode = "hurt";
        label = "¡Choque!   " + label;
      } else if (s.overtake > 0) {
        mode = "power";
        label = "¡Adelante!   " + label;
      } else if (s.boost > 0) mode = "power";
    } else if (s.id === "selva") {
      label = s.fallTime
        ? "¡Al agua!"
        : s.pan
          ? "¡Bien!"
          : s.releaseWindow
            ? "¡Salta!"
            : s.latched
              ? s.perch.kind === 1
                ? "Corre"
                : s.perch.kind === 2
                  ? "Rebota"
                  : "Espera"
              : "";
      mode = s.fallTime ? "hurt" : s.pan || s.releaseWindow ? "power" : "";
    } else if (s.id === "laberinto") {
      label = "Sala " + (s.floorNo + 1) + "    ·    " + (s.hasKey ? "Busca la salida" : "Busca la llave");
      if (s.hasKey) mode = "power";
    }
    if (!label || s.room?.plates?.length) label = missionCue(s);
    if (hit && s.id !== "carrera" && !s.fallTime) {
      mode = hit.kind;
      label =
        mode === "guard"
          ? "¡Bloqueado!"
          : s.damage
            ? "Golpe    " + s.damage + " / " + s.resistance
            : "−1   ♥";
    }
  }
  if (!s.duel.active && s.t - s.duel.blockedAt < 1.6) {
    label = "¡Bloqueado!    " + s.duel.part + "/" + s.duel.count;
    mode = "power";
  }
  if (el.textContent !== label) el.textContent = label;
  if (el.dataset.tone !== mode) el.dataset.tone = mode;
}
