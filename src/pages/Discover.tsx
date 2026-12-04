import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Search, Users, Clock, ChevronRight } from 'lucide-react';
import { allGames } from '@/games/lookup';
import { CATEGORIES, type CategoryId } from '@/games/types';
import { PageHeader } from '@/components/Layout';
import { cn } from '@/lib/cn';

export default function Discover() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const cat = (params.get('kategorie') as CategoryId | null) ?? null;
  const [q, setQ] = useState('');
  const games = useMemo(() => {
    const needle = q.trim().toLowerCase();
    return allGames().filter((g) => (!cat || g.category === cat) && (!needle || (g.name + ' ' + g.short + ' ' + g.description).toLowerCase().includes(needle)));
  }, [cat, q]);

  return (
    <div>
      <PageHeader title="Spiele entdecken" />
      <div className="relative mb-4">
        <Search className="absolute left-4 top-1/2 -translate-y-1/2 text-muted" size={20} />
        <input value={q} onChange={(e) => setQ(e.target.value)} placeholder="Suche nach Spielen …" className="w-full h-12 rounded-2xl bg-surface-2 border border-line pl-12 pr-4 outline-none focus:border-neon-violet" />
      </div>
      <div className="flex gap-2 overflow-x-auto pb-2 -mx-4 px-4 mb-3 no-scrollbar">
        <Chip on={!cat} onClick={() => setParams({})}>Alle</Chip>
        {CATEGORIES.map((c) => (
          <Chip key={c.id} on={cat === c.id} onClick={() => (c.id === 'doerfchen' ? nav('/doerfchen') : setParams({ kategorie: c.id }))}>{c.emoji} {c.name.split(' ')[0]}</Chip>
        ))}
      </div>
      {cat && <p className="text-sm text-muted mb-3">{CATEGORIES.find((c) => c.id === cat)?.short}</p>}
      <div className="grid gap-3">
        {games.map((g) => {
          const c = CATEGORIES.find((x) => x.id === g.category)!;
          return (
            <button key={g.id} onClick={() => nav(`/spiele/${g.id}`)} className="flex items-center gap-4 rounded-3xl bg-surface/90 border border-line p-3 text-left hover:border-neon-violet transition">
              <div className={`w-20 h-20 shrink-0 rounded-2xl bg-gradient-to-br ${c.gradient} flex items-center justify-center text-4xl`}>{g.emoji}</div>
              <div className="flex-1 min-w-0">
                <div className="font-bold leading-tight">{g.name}</div>
                <div className="text-sm text-muted line-clamp-2">{g.short}</div>
                <div className="flex gap-3 text-xs text-muted mt-1">
                  <span className="flex items-center gap-1"><Users size={13} /> {g.minPlayers}–{g.maxPlayers}</span>
                  <span className="flex items-center gap-1"><Clock size={13} /> {g.durationMin[0]}–{g.durationMin[1]} Min.</span>
                  {g.secret && <span>🤫 geheim</span>}
                </div>
              </div>
              <ChevronRight className="text-muted shrink-0" />
            </button>
          );
        })}
        {games.length === 0 && <p className="text-center text-muted py-10">Kein Spiel gefunden.</p>}
      </div>
    </div>
  );
}

function Chip({ on, onClick, children }: { on: boolean; onClick: () => void; children: React.ReactNode }) {
  return (
    <button onClick={onClick} className={cn('h-10 px-4 rounded-full whitespace-nowrap text-sm font-semibold border', on ? 'bg-[#2563eb] border-[#3b82f6]' : 'bg-surface-2 border-line text-muted')}>
      {children}
    </button>
  );
}
