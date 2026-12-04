import { create } from 'zustand';
import { useEffect } from 'react';
import { cn } from '@/lib/cn';

interface ToastItem { id: number; text: string; tone: 'ok' | 'error' | 'info' }
const useToasts = create<{ items: ToastItem[] }>(() => ({ items: [] }));
let n = 0;

export function toast(text: string, tone: ToastItem['tone'] = 'ok') {
  const id = ++n;
  useToasts.setState((s) => ({ items: [...s.items, { id, text, tone }] }));
  setTimeout(() => useToasts.setState((s) => ({ items: s.items.filter((t) => t.id !== id) })), 3500);
}

export function Toaster() {
  const items = useToasts((s) => s.items);
  useEffect(() => {}, []);
  return (
    <div className="fixed top-3 inset-x-0 z-[60] flex flex-col items-center gap-2 pointer-events-none px-4 safe-top" aria-live="polite">
      {items.map((t) => (
        <div
          key={t.id}
          className={cn(
            'pointer-events-auto max-w-md w-full rounded-2xl px-4 py-3 text-sm font-semibold shadow-xl anim-pop border',
            t.tone === 'error' && 'bg-rose-950 border-rose-500/50 text-rose-100',
            t.tone === 'ok' && 'bg-emerald-950 border-emerald-500/50 text-emerald-100',
            t.tone === 'info' && 'bg-surface-2 border-line text-ink',
          )}
        >
          {t.text}
        </div>
      ))}
    </div>
  );
}
