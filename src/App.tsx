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
import Memories from '@/pages/Memories';
import Evenings from '@/pages/Evenings';
import EveningDetail from '@/pages/EveningDetail';
import Profiles from '@/pages/Profiles';
import ProfileDetail from '@/pages/ProfileDetail';
import Stats from '@/pages/Stats';
import More from '@/pages/More';
import { usePhotos } from '@/store/photos';
import { requestPersistence } from '@/lib/photoDb';
import { ErrorBoundary } from '@/components/ErrorBoundary';
import { Welcome } from '@/components/profile/Welcome';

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

  // Fotos laden und den Browser um dauerhaften Speicher bitten
  useEffect(() => {
    void usePhotos.getState().load();
    if (useSession.getState().session) void requestPersistence();
  }, []);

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
      <Welcome />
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
            <Route path="erinnerungen" element={<Memories />} />
            <Route path="abende" element={<Evenings />} />
            <Route path="abende/:id" element={<EveningDetail />} />
            <Route path="profile" element={<Profiles />} />
            <Route path="profile/:id" element={<ProfileDetail />} />
            <Route path="statistiken" element={<Stats />} />
            <Route path="mehr" element={<More />} />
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
