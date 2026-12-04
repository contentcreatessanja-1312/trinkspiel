import { useSettings } from '@/store/settings';
import { haptic } from '@/lib/haptics';

let ctx: AudioContext | null = null;

function audio(): AudioContext | null {
  try {
    if (!ctx) ctx = new (window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext)();
    return ctx;
  } catch {
    return null;
  }
}

type Tone = 'tick' | 'success' | 'fail' | 'alarm' | 'pop';

const TONES: Record<Tone, Array<[number, number]>> = {
  tick: [[880, 0.05]],
  pop: [[660, 0.06]],
  success: [[523, 0.1], [659, 0.1], [784, 0.16]],
  fail: [[330, 0.14], [247, 0.22]],
  alarm: [[988, 0.15], [740, 0.15], [988, 0.15], [740, 0.25]],
};

export function playSound(tone: Tone): void {
  if (tone === 'success') haptic('success');
  else if (tone === 'fail') haptic('warn');
  else if (tone === 'alarm') haptic('alarm');
  const s = useSettings.getState();
  if (!s.sound || !s.gameSounds) return;
  const a = audio();
  if (!a) return;
  let t = a.currentTime;
  for (const [freq, dur] of TONES[tone]) {
    const osc = a.createOscillator();
    const gain = a.createGain();
    osc.type = 'sine';
    osc.frequency.value = freq;
    gain.gain.setValueAtTime(0.0001, t);
    gain.gain.exponentialRampToValueAtTime(0.25, t + 0.01);
    gain.gain.exponentialRampToValueAtTime(0.0001, t + dur);
    osc.connect(gain).connect(a.destination);
    osc.start(t);
    osc.stop(t + dur + 0.02);
    t += dur;
  }
}

export function vibrate(ms = 40): void {
  haptic(ms >= 100 ? 'alarm' : 'tap');
}
