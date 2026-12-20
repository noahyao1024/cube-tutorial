// Small synthesised sounds. Nothing to download; silent when sound is off
// or when the browser will not start audio yet.
import { settings } from './store';

let context: AudioContext | null = null;

function audio(): AudioContext | null {
  if (!settings.get().sound) return null;
  try {
    context ??= new AudioContext();
    if (context.state === 'suspended') void context.resume().catch(() => undefined);
    return context.state === 'running' ? context : null;
  } catch {
    return null;
  }
}

function blip(a: AudioContext, at: number, from: number, to: number, length: number, volume: number, type: OscillatorType): void {
  const osc = a.createOscillator();
  const gain = a.createGain();
  osc.type = type;
  osc.frequency.setValueAtTime(from, at);
  osc.frequency.exponentialRampToValueAtTime(to, at + length);
  gain.gain.setValueAtTime(volume, at);
  gain.gain.exponentialRampToValueAtTime(0.0001, at + length);
  osc.connect(gain).connect(a.destination);
  osc.start(at);
  osc.stop(at + length + 0.02);
}

/** A layer clicking round. */
export function tick(): void {
  const a = audio();
  if (a) blip(a, a.currentTime, 620, 190, 0.07, 0.11, 'triangle');
}

/** Not that one. */
export function bonk(): void {
  const a = audio();
  if (a) blip(a, a.currentTime, 190, 95, 0.16, 0.12, 'square');
}

/** Well done. */
export function chime(): void {
  const a = audio();
  if (!a) return;
  [523.25, 659.25, 783.99, 1046.5].forEach((f, i) => blip(a, a.currentTime + i * 0.09, f, f, 0.28, 0.1, 'sine'));
}

/** Call from a click so later sounds are allowed to play. */
export function wake(): void {
  audio();
}
