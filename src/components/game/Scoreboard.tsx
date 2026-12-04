import { Minus, Plus, Star } from 'lucide-react';
import { useSession } from '@/store/session';
import { Avatar } from '@/components/Avatar';
import { cn } from '@/lib/cn';

export function Scoreboard({ editable, compact }: { editable?: boolean; compact?: boolean }) {
  const session = useSession((s) => s.session);
  const addScore = useSession((s) => s.addScore);
  if (!session) return null;
  if (!session.scoringEnabled) return <p className="text-muted text-sm">Die Punktewertung ist für diese Runde deaktiviert.</p>;
  const ranked = [...session.players].sort((a, b) => (session.scores[b.id] ?? 0) - (session.scores[a.id] ?? 0));
  return (
    <div className={cn('grid', compact ? 'gap-1' : 'gap-2')}>
      {ranked.map((p, i) => (
        <div key={p.id} className="flex items-center gap-3 rounded-2xl bg-surface-2 border border-line px-3 py-2">
          <span className={cn('w-7 h-7 rounded-full flex items-center justify-center text-sm font-black', i === 0 ? 'bg-amber-400 text-black' : i === 1 ? 'bg-slate-300 text-black' : i === 2 ? 'bg-orange-400 text-black' : 'bg-line')}>{i + 1}</span>
          <Avatar name={p.name} color={p.color} avatar={p.avatar} size={30} />
          <span className="flex-1 font-semibold truncate">{p.name}</span>
          {editable && (
            <button className="w-8 h-8 rounded-lg bg-line flex items-center justify-center" onClick={() => addScore(p.id, -1)} aria-label={`${p.name} einen Punkt abziehen`}>
              <Minus size={16} />
            </button>
          )}
          <span className="min-w-10 text-right font-black tabular-nums flex items-center gap-1 justify-end">
            {session.scores[p.id] ?? 0} <Star size={14} className="text-amber-400 fill-amber-400" />
          </span>
          {editable && (
            <button className="w-8 h-8 rounded-lg bg-line flex items-center justify-center" onClick={() => addScore(p.id, 1)} aria-label={`${p.name} einen Punkt geben`}>
              <Plus size={16} />
            </button>
          )}
        </div>
      ))}
    </div>
  );
}

/** Spielerauswahl (einzeln oder mehrere) – z. B. „Wer hat richtig geraten?“ */
export function PlayerPicker({
  players,
  selected,
  onChange,
  multi = true,
}: {
  players: Array<{ id: string; name: string; color: string; avatar?: string }>;
  selected: string[];
  onChange: (ids: string[]) => void;
  multi?: boolean;
}) {
  return (
    <div className="grid grid-cols-2 sm:grid-cols-3 gap-2">
      {players.map((p) => {
        const on = selected.includes(p.id);
        return (
          <button
            key={p.id}
            onClick={() => onChange(multi ? (on ? selected.filter((x) => x !== p.id) : [...selected, p.id]) : on ? [] : [p.id])}
            className={cn('flex items-center gap-2 min-h-12 px-3 rounded-2xl border font-semibold text-left transition', on ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2')}
          >
            <Avatar name={p.name} color={p.color} avatar={p.avatar} size={26} />
            <span className="truncate">{p.name}</span>
          </button>
        );
      })}
    </div>
  );
}
