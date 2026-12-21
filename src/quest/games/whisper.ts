// Reuse the approved recording's timing and formants for a soft, breathy cue.
// Most of the output is filtered breath noise. A little original articulation
// preserves short consonants that would otherwise disappear on a phone speaker.
const cache = new WeakMap<AudioBuffer, AudioBuffer>();
const edges = [380, 850, 1650, 3000, 6600];

export function whisper(ctx: AudioContext, source: AudioBuffer) {
  const existing = cache.get(source);
  if (existing) return existing;
  const input = source.getChannelData(0);
  const output = ctx.createBuffer(1, input.length, source.sampleRate);
  const samples = output.getChannelData(0);
  const alpha = edges.map(
    (hz) => 1 - Math.exp((-2 * Math.PI * hz) / source.sampleRate),
  );
  const speechLowpass = new Float32Array(edges.length);
  const breathLowpass = new Float32Array(edges.length);
  const envelope = new Float32Array(edges.length - 1);
  const attack = 1 - Math.exp(-1 / (source.sampleRate * 0.004));
  const release = 1 - Math.exp(-1 / (source.sampleRate * 0.018));
  let seed = 51979;
  let originalEnergy = 0;
  let outputEnergy = 0;
  for (let i = 0; i < input.length; i++) {
    seed = (Math.imul(seed, 1664525) + 1013904223) >>> 0;
    const noise = seed / 2147483648 - 1;
    const value = input[i];
    for (let band = 0; band < edges.length; band++) {
      speechLowpass[band] += alpha[band] * (value - speechLowpass[band]);
      breathLowpass[band] += alpha[band] * (noise - breathLowpass[band]);
    }
    let sample = 0.14 * (value - speechLowpass[0]);
    for (let band = 0; band < envelope.length; band++) {
      const amplitude = Math.abs(speechLowpass[band + 1] - speechLowpass[band]);
      envelope[band] +=
        (amplitude - envelope[band]) *
        (amplitude > envelope[band] ? attack : release);
      sample +=
        envelope[band] * (breathLowpass[band + 1] - breathLowpass[band]);
    }
    samples[i] = sample;
    originalEnergy += value * value;
    outputEnergy += sample * sample;
  }
  const gain =
    outputEnergy > 0
      ? Math.min(5, 0.5 * Math.sqrt(originalEnergy / outputEnergy))
      : 1;
  for (let i = 0; i < samples.length; i++)
    samples[i] = Math.max(-0.8, Math.min(0.8, samples[i] * gain));
  cache.set(source, output);
  return output;
}
