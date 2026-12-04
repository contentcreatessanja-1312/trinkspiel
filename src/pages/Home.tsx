import { EMPTY_ARRAY } from '@/lib/empty';
import { useNavigate } from 'react-router-dom';
import { Gamepad2, Play, RotateCw, Music, Smile, LayoutGrid, Settings, Smartphone, Camera, CalendarDays, User, BarChart3 } from 'lucide-react';
import { useEvenings } from '@/store/evenings';
import { usePhotos } from '@/store/photos';
import { useSession } from '@/store/session';
import { useMusic } from '@/store/music';
import { CATEGORIES } from '@/games/types';
import { allGames, getGame } from '@/games/lookup';
import { Card } from '@/components/ui/Card';

export default function Home() {
  const nav = useNavigate();
  const session = useSession((s) => s.session);
  const wishes = useMusic((s) => s.bySession[session?.id ?? 'frei'] ?? EMPTY_ARRAY);
  const current = session ? getGame(session.playlist[session.currentIndex] ?? '') : undefined;
  const suspended = useEvenings((s) => s.suspended);
  const eveningCount = useEvenings((s) => s.evenings.length);
  const photoCount = usePhotos((s) => s.metas.length);
  const openWishes = wishes.filter((w) => w.status !== 'gespielt' && w.status !== 'uebersprungen').length;

  const actions = [
    { label: 'Spiele entdecken', icon: Gamepad2, to: '/spiele', show: true },
    { label: 'Spielrunde starten', icon: Play, to: '/neu', show: true },
    { label: session ? `Weiter spielen${current ? ` – ${current.name}` : ''}` : 'Weiter spielen', icon: RotateCw, to: '/runde', show: !!session },
    { label: `Musikwunsch${openWishes ? ` (${openWishes})` : ''}`, icon: Music, to: '/musik?neu=1', show: true },
    { label: 'Gruppenstimmung', icon: Smile, to: '/stimmung', show: true },
  ];

  return (
    <div>
      <section className="relative -mx-4 -mt-4 mb-6 px-6 pt-10 pb-8 text-center overflow-hidden rounded-b-[2.5rem] bg-gradient-to-b from-[#2a0d5e] via-[#1a0b45] to-transparent">
        <div className="absolute inset-0 opacity-50" style={{ background: 'radial-gradient(circle at 20% 10%, #c026d3 0, transparent 35%), radial-gradient(circle at 80% 0%, #2563eb 0, transparent 35%)' }} />
        <div className="relative">
          <div className="text-6xl mb-2 anim-pop">🍻🥳</div>
          <h1 className="text-5xl sm:text-6xl font-black tracking-tight"><span className="text-gradient">PartyTime</span></h1>
          <p className="mt-2 text-lg font-semibold text-[#e9d5ff]">Spielen. Lachen. Feiern.</p>
          <p className="mt-1 text-sm text-muted max-w-md mx-auto">50 Gemeinschaftsspiele, Foto-Challenges, Musikwünsche und eure gemeinsame Chronik – die App übernimmt die Spielleitung.</p>
        </div>
      </section>

      <div className="grid gap-3">
        {actions.filter((a) => a.show).map((a) => (
          <button key={a.label} onClick={() => nav(a.to)} className="h-16 rounded-2xl bg-gradient-to-r from-[#5b21b6] via-[#7c3aed] to-[#a21caf] flex items-center gap-4 px-5 text-left text-lg font-bold glow-violet active:scale-[.98] transition">
            <a.icon size={26} /> <span className="truncate">{a.label}</span>
          </button>
        ))}
      </div>

      {!session && suspended.length > 0 && (
        <Card className="mt-6 flex items-center gap-4">
          <div className="text-3xl">⏸️</div>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-muted">Unterbrochener Abend</div>
            <div className="font-bold truncate">{suspended[0].groupName}</div>
          </div>
          <button onClick={() => nav('/abende')} className="h-11 px-4 rounded-xl bg-surface-2 border border-line font-semibold">Fortsetzen</button>
        </Card>
      )}

      <div className="grid grid-cols-2 gap-3 mt-6">
        {[
          { label: 'Spieleabende', sub: eveningCount ? `${eveningCount} gespeichert` : 'Eure Chronik', icon: CalendarDays, to: '/abende' },
          { label: 'Erinnerungen', sub: photoCount ? `${photoCount} Fotos` : 'Fotos & Challenges', icon: Camera, to: '/erinnerungen' },
          { label: 'Spielerprofile', sub: 'Profile & Erfolge', icon: User, to: '/profile' },
          { label: 'Statistiken', sub: 'Rückblick', icon: BarChart3, to: '/statistiken' },
        ].map((a) => (
          <button key={a.to} onClick={() => nav(a.to)} className="rounded-3xl border border-line bg-surface p-4 flex items-center gap-3 text-left hover:border-neon-violet">
            <a.icon className="text-[#c4b5fd] shrink-0" />
            <div className="min-w-0"><div className="font-bold truncate">{a.label}</div><div className="text-xs text-muted truncate">{a.sub}</div></div>
          </button>
        ))}
      </div>

      {session && (
        <Card className="mt-6 flex items-center gap-4">
          <div className="text-3xl">{current?.emoji ?? '🎉'}</div>
          <div className="flex-1 min-w-0">
            <div className="text-xs text-muted">Laufende Runde</div>
            <div className="font-bold truncate">{session.groupName} · {session.players.length} Personen</div>
            <div className="text-sm text-muted truncate">{session.mode === 'multi' ? `Mehrere Smartphones · Code ${session.roomCode}` : 'Gemeinschaftsgerät'}</div>
          </div>
          <button onClick={() => nav('/runde')} className="h-11 px-4 rounded-xl bg-surface-2 border border-line font-semibold">Öffnen</button>
        </Card>
      )}

      <div className="flex items-center justify-between mt-8 mb-3">
        <h2 className="text-lg font-bold">Spielekategorien</h2>
        <button onClick={() => nav('/spiele/kategorien')} className="text-sm text-[#c4b5fd] font-semibold flex items-center gap-1"><LayoutGrid size={16} /> Alle</button>
      </div>
      <div className="grid grid-cols-2 sm:grid-cols-3 gap-3">
        {CATEGORIES.map((c) => (
          <button key={c.id} onClick={() => nav(c.id === 'doerfchen' ? '/doerfchen' : `/spiele?kategorie=${c.id}`)} className={`h-28 rounded-3xl bg-gradient-to-br ${c.gradient} border border-white/10 flex flex-col items-center justify-center gap-1 font-bold active:scale-95 transition`}>
            <span className="text-4xl">{c.emoji}</span>
            <span className="text-sm text-center px-2 leading-tight">{c.name}</span>
          </button>
        ))}
      </div>

      <div className="grid sm:grid-cols-2 gap-3 mt-6">
        <button onClick={() => nav('/beitreten')} className="rounded-3xl border border-line bg-surface p-4 flex items-center gap-3 text-left hover:border-neon-violet">
          <Smartphone className="text-neon-cyan" />
          <div><div className="font-bold">Einer Runde beitreten</div><div className="text-sm text-muted">Mit Code oder QR-Code</div></div>
        </button>
        <button onClick={() => nav('/einstellungen')} className="rounded-3xl border border-line bg-surface p-4 flex items-center gap-3 text-left hover:border-neon-violet">
          <Settings className="text-[#c4b5fd]" />
          <div><div className="font-bold">Einstellungen</div><div className="text-sm text-muted">Ton, Timer, Inhalte, Trinkregeln</div></div>
        </button>
      </div>
      <p className="text-center text-xs text-muted mt-8">{allGames().length} Spiele verfügbar · Für Erwachsene · Niemand muss trinken.</p>
    </div>
  );
}
