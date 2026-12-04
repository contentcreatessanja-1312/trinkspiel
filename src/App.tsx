import { useEffect } from 'react';
import { HashRouter, Route, Routes, Outlet, Navigate } from 'react-router-dom';
import { Layout } from '@/components/Layout';
import { Toaster, toast } from '@/components/ui/Toast';
import { useSettings } from '@/store/settings';
import { useSession } from '@/store/session';
import { useMusic } from '@/store/music';
import { setGameNameResolver, startHosting, useRoom } from '@/realtime/room';
import { getGame } from '@/games/lookup';
import Home from '@/pages/Home';
import Discover from '@/pages/Discover';
import Categories from '@/pages/Categories';
import GameDetail from '@/pages/GameDetail';
import Setup from '@/pages/Setup';
import Round from '@/pages/Round';
import Play from '@/pages/Play';
import End from '@/pages/End';
import Music from '@/pages/Music';
import Mood from '@/pages/Mood';
import Settings from '@/pages/Settings';
import Village from '@/pages/Village';
import Join from '@/pages/Join';
import Guest from '@/pages/Guest';
import { ErrorBoundary } from '@/components/ErrorBoundary';

setGameNameResolver((id) => getGame(id)?.name ?? id);

function useAppEffects() {
  const theme = useSettings((s) => s.theme);
  const animations = useSettings((s) => s.animations);
  useEffect(() => {
    const el = document.documentElement;
    el.classList.remove('theme-darker', 'theme-light');
    if (theme !== 'dark') el.classList.add('theme-' + theme);
    el.classList.toggle('no-anim', !animations);
  }, [theme, animations]);

  // Mehrgeräte-Raum nach Neuladen automatisch wieder öffnen
  useEffect(() => {
    const s = useSession.getState().session;
    if (s?.mode === 'multi' && s.roomCode && useRoom.getState().role === 'none') void startHosting(s.roomCode);
  }, []);

  // Benachrichtigung bei neuen Musikwünschen
  useEffect(() => {
    let prev = new Set(Object.values(useMusic.getState().bySession).flat().map((w) => w.id));
    return useMusic.subscribe((st) => {
      const all = Object.values(st.bySession).flat();
      const fresh = all.filter((w) => !prev.has(w.id));
      prev = new Set(all.map((w) => w.id));
      if (fresh.length && useSettings.getState().musicNotifications && !window.location.hash.startsWith('#/musik')) {
        const w = fresh[fresh.length - 1];
        toast(`🎵 Neuer Musikwunsch von ${w.by}: ${w.artist} – ${w.title}`, 'info');
      }
    });
  }, []);
}

function GuestShell() {
  return (
    <div className="relative z-10 min-h-dvh max-w-2xl mx-auto px-4 pt-4 safe-top">
      <Outlet />
    </div>
  );
}

export default function App() {
  useAppEffects();
  return (
    <HashRouter>
      <Toaster />
      <ErrorBoundary>
        <Routes>
          <Route element={<Layout />}>
            <Route index element={<Home />} />
            <Route path="spiele" element={<Discover />} />
            <Route path="spiele/kategorien" element={<Categories />} />
            <Route path="spiele/:id" element={<GameDetail />} />
            <Route path="neu" element={<Setup />} />
            <Route path="runde" element={<Round />} />
            <Route path="runde/spiel/:id" element={<Play />} />
            <Route path="ende" element={<End />} />
            <Route path="musik" element={<Music />} />
            <Route path="stimmung" element={<Mood />} />
            <Route path="einstellungen" element={<Settings />} />
            <Route path="doerfchen" element={<Village />} />
            <Route path="beitreten" element={<Join />} />
          </Route>
          <Route element={<GuestShell />}>
            <Route path="gast" element={<Guest />} />
          </Route>
          <Route path="*" element={<Navigate to="/" replace />} />
        </Routes>
      </ErrorBoundary>
    </HashRouter>
  );
}
