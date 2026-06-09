export type SfxName = 'place' | 'beacon' | 'blight' | 'complete' | 'fail';

let context: AudioContext | null = null;
let muted = false;

function getContext(): AudioContext | null {
  if (muted) return null;
  try {
    context ??= new AudioContext();
    return context;
  } catch {
    return null;
  }
}

function tone(freq: number, duration: number, type: OscillatorType, gain = 0.05, delay = 0): void {
  const ctx = getContext();
  if (!ctx) return;
  const start = ctx.currentTime + delay;
  const osc = ctx.createOscillator();
  const amp = ctx.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(freq, start);
  amp.gain.setValueAtTime(0.0001, start);
  amp.gain.exponentialRampToValueAtTime(gain, start + 0.01);
  amp.gain.exponentialRampToValueAtTime(0.0001, start + duration);
  osc.connect(amp);
  amp.connect(ctx.destination);
  osc.start(start);
  osc.stop(start + duration + 0.02);
}

export function setMuted(value: boolean): void {
  muted = value;
}

export function isMuted(): boolean {
  return muted;
}

export function playSfx(name: SfxName): void {
  if (muted) return;
  switch (name) {
    case 'place':
      tone(420, 0.06, 'square', 0.035);
      break;
    case 'beacon':
      tone(880, 0.12, 'sine', 0.06);
      tone(1320, 0.1, 'sine', 0.04, 0.05);
      break;
    case 'blight':
      tone(110, 0.22, 'sawtooth', 0.045);
      break;
    case 'complete':
      [523, 659, 784, 1046].forEach((freq, i) => tone(freq, 0.12, 'triangle', 0.05, i * 0.07));
      break;
    case 'fail':
      tone(82, 0.55, 'sawtooth', 0.06);
      break;
  }
}
