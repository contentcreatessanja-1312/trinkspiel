import { useNavigate } from 'react-router-dom';
import { CATEGORIES } from '@/games/types';
import { allGames } from '@/games/lookup';
import { useCustom } from '@/store/custom';
import { PageHeader } from '@/components/Layout';

export default function Categories() {
  const nav = useNavigate();
  const village = useCustom((s) => s.village.length);
  return (
    <div>
      <PageHeader title="Kategorien" back />
      <div className="grid grid-cols-2 gap-3">
        {CATEGORIES.map((c) => {
          const n = allGames().filter((g) => g.category === c.id).length + (c.id === 'doerfchen' ? village : 0);
          return (
            <button key={c.id} onClick={() => nav(c.id === 'doerfchen' ? '/doerfchen' : `/spiele?kategorie=${c.id}`)} className={`aspect-square rounded-3xl bg-gradient-to-br ${c.gradient} border border-white/10 flex flex-col items-center justify-center gap-2 p-3 active:scale-95 transition`}>
              <span className="text-6xl">{c.emoji}</span>
              <span className="font-black text-center leading-tight">{c.name}</span>
              <span className="text-xs text-white/70">{n} Spiele · {c.short}</span>
            </button>
          );
        })}
      </div>
    </div>
  );
}
