import { useEffect, useRef, useState } from 'react';
import { Pause, Play } from 'lucide-react';
import { playSound, vibrate } from '@/lib/sound';
import { formatDuration } from '@/lib/time';
import { cn } from '@/lib/cn';
import { pauseTimer, resumeTimer, timeLeft, type TimerState } from './timer';

export function Countdown({
  timer,
  onChange,
  onEnd,
  size = 140,
}: {
  timer: TimerState;
  onChange?: (t: TimerState) => void;
  onEnd?: () => void;
  size?: number;
}) {
  const [, force] = useState(0);
  const endedFor = useRef<number | null>(null);
  const left = timeLeft(timer);
  const running = timer.endsAt != null;

  useEffect(() => {
    if (!running) return;
    const iv = setInterval(() => force((n) => n + 1), 200);
    return () => clearInterval(iv);
  }, [running]);

  const sec = Math.ceil(left);
  const lastTick = useRef(sec);
  useEffect(() => {
    if (!running) return;
    if (sec !== lastTick.current && sec <= 3 && sec > 0) playSound('tick');
    lastTick.current = sec;
    if (left <= 0 && timer.endsAt && endedFor.current !== timer.endsAt) {
      endedFor.current = timer.endsAt;
      playSound('alarm');
      vibrate(300);
      onEnd?.();
    }
  });

  const r = 45;
  const c = 2 * Math.PI * r;
  const frac = timer.total > 0 ? left / timer.total : 0;
  return (
    <div className="relative inline-flex items-center justify-center" style={{ width: size, height: size }}>
      <svg viewBox="0 0 100 100" className="absolute inset-0 -rotate-90">
        <circle cx="50" cy="50" r={r} fill="none" stroke="var(--color-line)" strokeWidth="7" />
        <circle
          cx="50" cy="50" r={r} fill="none" strokeWidth="7" strokeLinecap="round"
          stroke={left <= 5 ? '#fb7185' : 'url(#cdgrad)'}
          strokeDasharray={c} strokeDashoffset={c * (1 - frac)}
          style={{ transition: 'stroke-dashoffset .2s linear' }}
        />
        <defs>
          <linearGradient id="cdgrad" x1="0" x2="1"><stop offset="0" stopColor="#8b5cf6" /><stop offset="1" stopColor="#22e3ff" /></linearGradient>
        </defs>
      </svg>
      <div className="text-center">
        <div className={cn('font-black tabular-nums', left <= 5 && running && 'text-rose-400')} style={{ fontSize: size * 0.24 }}>
          {formatDuration(Math.ceil(left))}
        </div>
        {onChange && timer.endsAt === null && timer.remaining === null ? null : onChange ? (
          <button
            onClick={() => onChange(running ? pauseTimer(timer) : resumeTimer(timer))}
            className="mt-1 inline-flex items-center gap-1 text-xs text-muted hover:text-ink"
          >
            {running ? <><Pause size={12} /> Pause</> : <><Play size={12} /> Weiter</>}
          </button>
        ) : null}
      </div>
    </div>
  );
}

/** 3-2-1-Countdown vor einem Zug */
export function StartCountdown({ seconds, onDone }: { seconds: number; onDone: () => void }) {
  const [n, setN] = useState(seconds);
  useEffect(() => {
    if (n <= 0) {
      playSound('success');
      onDone();
      return;
    }
    playSound('tick');
    const t = setTimeout(() => setN((x) => x - 1), 800);
    return () => clearTimeout(t);
  }, [n, onDone]);
  return (
    <div className="fixed inset-0 z-50 bg-bg/95 flex flex-col items-center justify-center anim-fade">
      <div className="text-muted mb-4 font-semibold">Gleich geht's los …</div>
      <div key={n} className="text-[9rem] font-black text-gradient anim-pop leading-none">{n > 0 ? n : 'Los!'}</div>
    </div>
  );
}
