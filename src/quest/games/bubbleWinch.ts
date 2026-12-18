import { S } from "../store";

// Uneven ratchet teeth under a descending, strained wooden creak.
export function bubbleWinch() {
  let bus: AudioContext | undefined;
  let wheel: AudioBuffer | undefined;
  function close() {
    if (bus) void bus.close().catch(() => {});
    bus = wheel = undefined;
  }
  return {
    arm() {
      if (typeof AudioContext === "undefined" || S().muted) return;
      try {
        if (!bus) {
          bus = new AudioContext();
          const rate = bus.sampleRate;
          wheel = bus.createBuffer(1, Math.floor(rate * 0.52), rate);
          const samples = wheel.getChannelData(0);
          let angle = 0;
          for (let j = 0; j < samples.length; j++) {
            const t = j / rate,
              tooth = (t * (19 - 9 * t)) % 1;
            angle +=
              (2 *
                Math.PI *
                (325 -
                  222 * t +
                  16 * Math.sin(t * 41) +
                  8 * Math.sin(t * 93))) /
              rate;
            const body =
              Math.sin(angle) +
              0.38 * Math.sin(2.03 * angle) +
              0.24 * Math.sin(3.13 * angle);
            const rattle = Math.exp(-tooth * 6) * Math.sin(5 * angle);
            samples[j] =
              Math.min(1, t * 90, (0.52 - t) * 11) *
              (0.085 * body * (1 - tooth) + 0.05 * rattle);
          }
        }
        if (bus.state === "suspended") void bus.resume().catch(() => {});
      } catch {
        close();
      }
    },
    lower() {
      if (!bus || !wheel || S().muted || bus.state !== "running") return false;
      const source = bus.createBufferSource();
      source.buffer = wheel;
      source.connect(bus.destination);
      source.start();
      return true;
    },
    close,
  };
}
