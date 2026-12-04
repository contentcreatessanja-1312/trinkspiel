import { useNavigate } from 'react-router-dom';
import { RotateCw, Home, Star, CalendarDays, Camera } from 'lucide-react';
import { useEvenings } from '@/store/evenings';
import { usePhotos } from '@/store/photos';
import { useSession } from '@/store/session';
import { Button } from '@/components/ui/Button';
import { cn } from '@/lib/cn';

export default function End() {
  const nav = useNavigate();
  const last = useSession((s) => s.archive[0]);
  const evening = useEvenings((s) => (last ? s.evenings.find((e) => e.id === last.id) : undefined));
  const photoCount = usePhotos((s) => (last ? s.metas.filter((m) => m.eveningId === last.id).length : 0));
  const confetti = ['🎉', '✨', '🎊', '⭐', '🥳', '🍻'];
  return (
    <div className="text-center">
      <div className="relative py-6">
        <div className="absolute inset-0 pointer-events-none overflow-hidden">
          {Array.from({ length: 18 }).map((_, i) => (
            <span key={i} className="absolute text-2xl anim-pop" style={{ left: `${(i * 37) % 100}%`, top: `${(i * 23) % 80}%`, animationDelay: `${i * 60}ms` }}>{confetti[i % confetti.length]}</span>
          ))}
        </div>
        <div className="text-8xl mb-2">🏆</div>
        <h1 className="text-4xl font-black">Runde beendet!</h1>
        {last && <p className="text-muted mt-1">{last.groupName}</p>}
      </div>
      {last && last.scores.some((s) => s.score !== 0) ? (
        <div className="grid gap-2 max-w-md mx-auto mb-8">
          {last.scores.map((s, i) => (
            <div key={s.name + i} className={cn('flex items-center gap-3 rounded-2xl border px-4 py-3', i === 0 ? 'border-amber-400/60 bg-amber-400/10' : 'border-line bg-surface')}>
              <span className={cn('w-8 h-8 rounded-full flex items-center justify-center font-black', i === 0 ? 'bg-amber-400 text-black' : i === 1 ? 'bg-slate-300 text-black' : i === 2 ? 'bg-orange-400 text-black' : 'bg-line')}>{i + 1}</span>
              <span className="flex-1 text-left font-bold">{s.name}</span>
              <span className="font-black flex items-center gap-1">{s.score} <Star size={16} className="text-amber-400 fill-amber-400" /></span>
            </div>
          ))}
        </div>
      ) : (
        <p className="text-muted mb-8">Danke fürs Spielen – heute haben alle gewonnen! 💜</p>
      )}
      <div className="grid gap-3 max-w-md mx-auto">
        {evening && (
          <Button size="lg" variant="secondary" icon={<CalendarDays size={20} />} onClick={() => nav(`/abende/${evening.id}`)}>
            Abend-Chronik ansehen{evening.games.length ? ` (${evening.games.length} Spiele${photoCount ? `, ${photoCount} Fotos` : ''})` : ''}
          </Button>
        )}
        {photoCount > 0 && <Button size="lg" variant="secondary" icon={<Camera size={20} />} onClick={() => nav('/erinnerungen')}>Zu unseren Erinnerungen</Button>}
        <Button size="lg" icon={<RotateCw size={20} />} onClick={() => nav('/neu')}>Nochmal spielen</Button>
        <Button size="lg" variant="secondary" icon={<Home size={20} />} onClick={() => nav('/')}>Zur Startseite</Button>
      </div>
      <p className="text-xs text-muted mt-8">Kommt gut nach Hause – und trinkt ein Glas Wasser. 💧</p>
    </div>
  );
}
