export interface TimerState {
  total: number;
  endsAt: number | null;
  /** gesetzt, wenn pausiert */
  remaining: number | null;
}

export const idleTimer = (total: number): TimerState => ({ total, endsAt: null, remaining: null });
export const startTimer = (total: number): TimerState => ({ total, endsAt: Date.now() + total * 1000, remaining: null });
export function pauseTimer(t: TimerState): TimerState {
  if (!t.endsAt) return t;
  return { ...t, endsAt: null, remaining: Math.max(0, (t.endsAt - Date.now()) / 1000) };
}
export function resumeTimer(t: TimerState): TimerState {
  if (t.remaining == null) return t;
  return { ...t, endsAt: Date.now() + t.remaining * 1000, remaining: null };
}
export function timeLeft(t: TimerState): number {
  if (t.remaining != null) return t.remaining;
  if (!t.endsAt) return t.total;
  return Math.max(0, (t.endsAt - Date.now()) / 1000);
}
