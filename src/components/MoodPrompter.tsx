import { useEffect, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { HeartPulse } from 'lucide-react';
import { useSettings } from '@/store/settings';
import { useSession } from '@/store/session';
import { useMood } from '@/store/mood';

/** Bietet in regelmäßigen Abständen einen freiwilligen Stimmungscheck an. */
export function MoodPrompter() {
  const enabled = useSettings((s) => s.moodChecks);
  const interval = useSettings((s) => s.moodIntervalMin);
  const hasSession = useSession((s) => !!s.session);
  const lastPromptAt = useMood((s) => s.lastPromptAt);
  const snoozedUntil = useMood((s) => s.snoozedUntil);
  const snooze = useMood((s) => s.snooze);
  const nav = useNavigate();
  const loc = useLocation();
  const [now, setNow] = useState(Date.now());

  useEffect(() => {
    const iv = setInterval(() => setNow(Date.now()), 30000);
    return () => clearInterval(iv);
  }, []);

  const due = enabled && hasSession && now - lastPromptAt > interval * 60000 && now > snoozedUntil && !loc.pathname.startsWith('/stimmung');
  if (!due) return null;
  return (
    <div className="fixed inset-x-3 bottom-[calc(env(safe-area-inset-bottom)+128px)] lg:bottom-6 lg:left-auto lg:right-6 lg:w-96 z-40 rounded-3xl border border-neon-violet/50 bg-surface p-4 shadow-2xl anim-pop">
      <div className="flex gap-3">
        <HeartPulse className="text-neon-pink shrink-0" />
        <div className="flex-1">
          <p className="font-bold">Kurzer Stimmungscheck?</p>
          <p className="text-sm text-muted">Freiwillig und anonym – damit sich alle wohlfühlen.</p>
          <div className="flex gap-2 mt-3">
            <button className="h-10 px-4 rounded-xl bg-gradient-to-r from-[#6d28d9] to-[#c026d3] font-semibold text-sm" onClick={() => { snooze(interval); nav('/stimmung?check=1'); }}>Jetzt</button>
            <button className="h-10 px-4 rounded-xl bg-surface-2 border border-line font-semibold text-sm" onClick={() => snooze(15)}>In 15 Min.</button>
            <button className="h-10 px-3 rounded-xl text-muted text-sm" onClick={() => snooze(interval)}>Überspringen</button>
          </div>
        </div>
      </div>
    </div>
  );
}
