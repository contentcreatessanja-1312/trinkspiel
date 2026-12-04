import type { ReactNode } from 'react';
import { Avatar } from '@/components/Avatar';
import type { Player } from '@/types';
import { cn } from '@/lib/cn';

export function TurnBadge({ players, label = 'ist dran' }: { players: Player[]; label?: string }) {
  return (
    <div className="flex items-center justify-center gap-3 mb-4">
      <div className="flex -space-x-2">
        {players.map((p) => <Avatar key={p.id} name={p.name} color={p.color} avatar={p.avatar} size={44} />)}
      </div>
      <div className="text-lg font-bold">
        {players.map((p) => p.name).join(' & ')} <span className="text-muted font-medium">{label}</span>
      </div>
    </div>
  );
}

export function BigCard({ children, sub, tag, className }: { children: ReactNode; sub?: ReactNode; tag?: ReactNode; className?: string }) {
  return (
    <div className={cn('relative rounded-[2rem] border border-neon-violet/40 bg-gradient-to-br from-[#1e1150] via-[#251060] to-[#3b0d5c] p-7 sm:p-10 text-center glow-violet anim-flip min-h-48 flex flex-col items-center justify-center', className)}>
      {tag && <div className="absolute top-4 left-1/2 -translate-x-1/2 text-xs uppercase tracking-widest text-[#c4b5fd] font-bold">{tag}</div>}
      <div className="text-2xl sm:text-3xl font-black leading-tight whitespace-pre-line">{children}</div>
      {sub && <div className="mt-4 text-muted text-base whitespace-pre-line">{sub}</div>}
    </div>
  );
}

export function Chips({ options, selected, onToggle }: { options: string[]; selected: string[]; onToggle: (o: string) => void }) {
  return (
    <div className="flex flex-wrap gap-2">
      {options.map((o) => {
        const on = selected.includes(o);
        return (
          <button
            key={o}
            onClick={() => onToggle(o)}
            className={cn('h-10 px-4 rounded-full border text-sm font-semibold transition', on ? 'bg-[#2563eb] border-[#3b82f6] text-white' : 'bg-surface-2 border-line text-muted')}
          >
            {o}
          </button>
        );
      })}
    </div>
  );
}

export function Notice({ children, tone = 'info' }: { children: ReactNode; tone?: 'info' | 'ok' | 'warn' }) {
  return (
    <div className={cn('rounded-2xl px-4 py-3 text-sm border', tone === 'info' && 'bg-surface-2 border-line text-muted', tone === 'ok' && 'bg-emerald-950/60 border-emerald-500/40 text-emerald-100', tone === 'warn' && 'bg-amber-950/60 border-amber-500/40 text-amber-100')}>
      {children}
    </div>
  );
}

export function playersByIds(players: Player[], ids: string[]): Player[] {
  return ids.map((id) => players.find((p) => p.id === id)).filter(Boolean) as Player[];
}

export function fill(text: string, players: Player[], ids: string[]): string {
  const a = playersByIds(players, ids);
  return text.replace(/\{p\}/g, a[0]?.name ?? 'Jemand').replace(/\{q\}/g, a[1]?.name ?? a[0]?.name ?? 'Jemand');
}
