import { NavLink, Outlet, useLocation, useNavigate } from 'react-router-dom';
import { Home, Gamepad2, Music, Smile, Settings, Music2 } from 'lucide-react';
import { cn } from '@/lib/cn';
import { MoodPrompter } from './MoodPrompter';
import { RoomBanner } from './RoomBanner';

const tabs = [
  { to: '/', label: 'Home', icon: Home, end: true },
  { to: '/spiele', label: 'Spiele', icon: Gamepad2 },
  { to: '/musik', label: 'Musik', icon: Music },
  { to: '/stimmung', label: 'Stimmung', icon: Smile },
  { to: '/einstellungen', label: 'Einstellungen', icon: Settings },
];

export function Layout() {
  const loc = useLocation();
  const nav = useNavigate();
  const showFab = !loc.pathname.startsWith('/musik');
  return (
    <div className="relative z-10 min-h-dvh flex">
      {/* Desktop-Seitenleiste */}
      <aside className="hidden lg:flex flex-col w-64 shrink-0 border-r border-line p-5 sticky top-0 h-dvh">
        <button onClick={() => nav('/')} className="text-left mb-8">
          <div className="text-2xl font-black tracking-tight"><span aria-hidden>🍻</span><span className="text-gradient">PartyTime</span><span aria-hidden>🥳</span></div>
          <div className="text-xs text-muted">Spielen. Lachen. Feiern.</div>
        </button>
        <nav className="flex flex-col gap-1">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) =>
                cn('flex items-center gap-3 h-12 px-4 rounded-2xl font-semibold transition', isActive ? 'bg-gradient-to-r from-[#6d28d9] to-[#c026d3] text-white' : 'text-muted hover:text-ink hover:bg-surface-2')
              }
            >
              <t.icon size={20} /> {t.label}
            </NavLink>
          ))}
        </nav>
        <button
          onClick={() => nav('/musik?neu=1')}
          className="mt-auto h-12 rounded-2xl bg-surface-2 border border-line font-semibold flex items-center justify-center gap-2 hover:border-neon-violet"
        >
          <Music2 size={18} /> Musikwunsch
        </button>
      </aside>

      <div className="flex-1 min-w-0 flex flex-col">
        <RoomBanner />
        <main className="flex-1 w-full max-w-3xl mx-auto px-4 pt-4 pb-40 lg:pb-12 safe-top">
          <Outlet />
        </main>
      </div>

      {showFab && (
        <button
          onClick={() => nav('/musik?neu=1')}
          className="lg:hidden fixed right-3 bottom-[80px] z-30 h-10 pl-3 pr-4 rounded-full bg-gradient-to-r from-[#6d28d9] to-[#c026d3] text-white text-sm font-semibold flex items-center gap-1.5 shadow-lg shadow-black/50 ring-1 ring-white/15 active:scale-95"
          aria-label="Musikwunsch einreichen"
        >
          <Music2 size={16} /> Musikwunsch
        </button>
      )}

      {/* Mobile Tab-Leiste */}
      <nav className="lg:hidden fixed bottom-0 inset-x-0 z-40 bg-bg/90 backdrop-blur-xl border-t border-line safe-bottom">
        <div className="grid grid-cols-5 max-w-lg mx-auto">
          {tabs.map((t) => (
            <NavLink
              key={t.to}
              to={t.to}
              end={t.end}
              className={({ isActive }) => cn('flex flex-col items-center gap-0.5 pt-2 pb-1 text-[11px] font-medium', isActive ? 'text-white' : 'text-muted')}
            >
              {({ isActive }) => (
                <>
                  <t.icon size={22} className={isActive ? 'text-[#a78bfa]' : ''} />
                  {t.label}
                </>
              )}
            </NavLink>
          ))}
        </div>
      </nav>
      <MoodPrompter />
    </div>
  );
}

export function PageHeader({ title, back, right, sub }: { title: React.ReactNode; back?: boolean | string; right?: React.ReactNode; sub?: React.ReactNode }) {
  const nav = useNavigate();
  return (
    <header className="mb-5">
      <div className="flex items-center gap-2 min-h-11">
        {back && (
          <button
            onClick={() => (typeof back === 'string' ? nav(back) : nav(-1))}
            className="w-10 h-10 -ml-2 rounded-xl flex items-center justify-center text-muted hover:text-ink hover:bg-surface-2"
            aria-label="Zurück"
          >
            <svg width="22" height="22" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.5" strokeLinecap="round"><path d="M15 18l-6-6 6-6" /></svg>
          </button>
        )}
        <h1 className="text-2xl sm:text-3xl font-black tracking-tight flex-1">{title}</h1>
        {right}
      </div>
      {sub && <p className="text-muted mt-1">{sub}</p>}
    </header>
  );
}
