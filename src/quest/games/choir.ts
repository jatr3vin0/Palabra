import type { GameCtx } from "../engine";

// The musical part only applies to this one dispatch. In particular, the
// same item can be spoken normally during a solo, a hint or the boss.
export const parts = new WeakMap<GameCtx, number>();
export const pitches = [392, 261.63, 329.63, 440];
export function vocal(c: GameCtx, word: string, pitch: number) {
  parts.set(c, pitch);
  try {
    c.say(word);
  } finally {
    parts.delete(c);
  }
}

const songs = new WeakMap<AudioBuffer, Map<number, AudioBuffer>>();
// A short-time channel vocoder. Track the recording's vowel spectrum and
// excite it with two tuned harmonic series. Keep the unvoiced consonants
// and a quiet dry track so the result still articulates the Spanish word.
// Runs once per decoded clip and melody pitch, outside the draw loop.
export function harmonize(ctx: AudioContext, source: AudioBuffer, hz: number) {
  let bank = songs.get(source);
  if (!bank) {
    bank = new Map();
    songs.set(source, bank);
  }
  const cached = bank.get(hz);
  if (cached) return cached;
  const a = source.getChannelData(0),
    rate = source.sampleRate;
  // Align short and long words with the same musical beat. Resample the
  // envelope, leaving the musical fundamental independent of the duration.
  const length = Math.round(Math.min(rate * 0.94, a.length * 1.16)),
    stretch = a.length / length;
  const output = ctx.createBuffer(2, length, rate);
  const l = output.getChannelData(0),
    r = output.getChannelData(1);
  const step = Math.max(1, Math.floor(rate / 14000)),
    hop = Math.round(rate * 0.008);
  // Each resonator follows a narrow band of the original recording.
  for (let voice = 0; voice < 2; voice++) {
    const fundamental = hz * (voice === 0 ? 1 : 0.75);
    for (let k = 1; k * fundamental < 4700; k++) {
      const angle = (2 * Math.PI * k * fundamental) / rate;
      const pole = 2 * Math.cos(angle * step);
      const ca = Math.cos(angle),
        sa = Math.sin(angle);
      let cs = 1,
        sn = 0,
        prev = 0;
      for (let i = 0; i < length; i += hop) {
        let total = 0;
        // Two neighbouring estimates reduce cancellations between partials.
        for (let offset = 0; offset < 2; offset++) {
          let u = 0,
            v = 0;
          const start = Math.floor(i * stretch) + offset * (hop >> 1);
          const end = Math.min(a.length, start + hop);
          for (let j = start; j < end; j += step) {
            const next = a[j] + pole * u - v;
            v = u;
            u = next;
          }
          total += Math.sqrt(Math.max(0, u * u + v * v - pole * u * v));
        }
        const amp = (1.34 * (total * step)) / hop;
        const delta = (amp - prev) / hop,
          end = Math.min(i + hop, length);
        for (let j = i; j < end; j++) {
          prev += delta;
          const sample = sn * prev;
          l[j] += sample * (voice ? 0.32 : 0.92);
          r[j] += sample * (voice ? 0.62 : 0.71);
          const old = cs;
          cs = ca * cs - sa * sn;
          sn = sa * old + ca * sn;
        }
      }
    }
  }
  let peak = 0;
  for (let i = 0; i < length; i++) {
    const j = Math.floor(i * stretch);
    const dry = 0.27 * a[j] + 0.59 * (a[j] - (a[j - 1] || 0));
    l[i] += dry;
    r[i] += dry;
    peak = Math.max(peak, Math.abs(l[i]), Math.abs(r[i]));
  }
  const gain = 0.84 / Math.max(0.72, peak);
  for (let i = 0; i < length; i++) {
    l[i] *= gain;
    r[i] *= gain;
  }
  bank.set(hz, output);
  return output;
}
