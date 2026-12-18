import { S } from "../store";

// One voice for the duel. Each danger beat cuts the melodic tail and plays
// two damped pulses. Spanish clips use their own channel.
export function crystalPulse() {
  let bus: AudioContext | undefined;
  let voice: OscillatorNode, amp: GainNode;
  const notes = [220, 330, 440, 392, 294, 330, 262, 247];
  let step = 0;
  function strike(
    at: number,
    hz: number,
    end: number,
    volume: number,
    length: number,
  ) {
    voice.frequency.setValueAtTime(hz, at);
    voice.frequency.exponentialRampToValueAtTime(end, at + length);
    amp.gain.setValueAtTime(0, at);
    amp.gain.linearRampToValueAtTime(volume, at + 0.009);
    amp.gain.exponentialRampToValueAtTime(0.0001, at + length);
    amp.gain.setValueAtTime(0, at + length + 0.001);
  }
  return {
    arm() {
      if (typeof AudioContext === "undefined" || S().muted) return;
      try {
        if (!bus) {
          bus = new AudioContext();
          voice = bus.createOscillator();
          amp = bus.createGain();
          amp.gain.value = 0;
          voice.connect(amp).connect(bus.destination);
          voice.start();
        }
        if (bus.state === "suspended") void bus.resume().catch(() => {});
      } catch {
        this.close();
      }
    },
    play(danger: boolean) {
      if (!bus || S().muted) return;
      const t = bus.currentTime;
      voice.frequency.cancelScheduledValues(t);
      amp.gain.cancelScheduledValues(t);
      if (danger) {
        strike(t, 188, 79, 0.21, 0.14);
        strike(t + 0.185, 156, 84, 0.14, 0.13);
      } else {
        const hz = notes[step++ % notes.length];
        strike(t, hz, hz, 0.032, 0.42);
      }
    },
    close() {
      if (bus) void bus.close().catch(() => {});
      bus = undefined;
    },
  };
}
