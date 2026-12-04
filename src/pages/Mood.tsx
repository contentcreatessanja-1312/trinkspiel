import { useEffect, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { HeartHandshake, Coffee, Vote, Leaf } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { MoodForm } from '@/components/MoodForm';
import { useMood, summarize, type MoodSummary } from '@/store/mood';
import { useSession } from '@/store/session';
import { useSettings } from '@/store/settings';
import { allGames } from '@/games/lookup';
import { toast } from '@/components/ui/Toast';
import { playSound } from '@/lib/sound';

export default function Mood() {
  const nav = useNavigate();
  const [params, setParams] = useSearchParams();
  const mood = useMood();
  const session = useSession((s) => s.session);
  const setDrinkBlocked = useSession((s) => s.setDrinkBlocked);
  const drinkBlocked = useSession((s) => s.drinkBlocked);
  const setPaused = useSession((s) => s.setPaused);
  const addToPlaylist = useSession((s) => s.addToPlaylist);
  const goToGame = useSession((s) => s.goToGame);
  const addTimeline = useSession((s) => s.addTimeline);
  const moodChecks = useSettings((s) => s.moodChecks);
  const interval = useSettings((s) => s.moodIntervalMin);
  const openCheck = mood.checks.find((c) => !c.closed);
  const lastClosed = mood.checks.find((c) => c.closed);
  const [answering, setAnswering] = useState(false);
  const [thanks, setThanks] = useState(false);

  useEffect(() => {
    if (params.get('check') === '1') {
      mood.openCheck();
      setAnswering(true);
      setParams({});
    }
  }, []); // eslint-disable-line

  const evaluate = () => {
    if (!openCheck) return;
    const sum = summarize(openCheck.answers);
    mood.close(openCheck.id);
    setDrinkBlocked(sum.anyConcern);
    // Nur der Hinweis, dass ein Check stattfand – keine Werte, keine Namen
    if (session) addTimeline('mood', 'Stimmungscheck durchgeführt');
    setAnswering(false);
    setThanks(false);
    playSound('success');
  };

  return (
    <div>
      <PageHeader title="Gruppenstimmung" sub="Wie geht es euch gerade? Freiwillig, anonym und ohne Bloßstellung." />

      {!openCheck && (
        <Card className="text-center py-8 mb-4">
          <HeartHandshake className="mx-auto mb-3 text-neon-pink" size={44} />
          <p className="text-muted mb-5">Startet einen kurzen Stimmungscheck. Jede Person bewertet anonym drei Fragen – die Gruppe sieht nur das Gesamtbild.</p>
          <Button size="lg" onClick={() => { mood.openCheck(); setAnswering(true); }}>Stimmungscheck starten</Button>
        </Card>
      )}

      {openCheck && (
        <div className="mb-4">
          {answering && !thanks ? (
            <Card>
              <p className="text-center font-semibold mb-4">Wie geht es dir gerade?</p>
              <MoodForm onSubmit={(v) => { mood.submit(openCheck.id, v); setThanks(true); playSound('pop'); }} />
            </Card>
          ) : (
            <Card className="text-center py-6">
              <div className="text-5xl mb-2">{thanks ? '💜' : '📝'}</div>
              <h3 className="text-xl font-black mb-1">{thanks ? 'Danke für deine Antwort!' : 'Stimmungscheck läuft'}</h3>
              <p className="text-muted mb-1">{openCheck.answers.length} anonyme Antwort{openCheck.answers.length === 1 ? '' : 'en'} bisher.</p>
              {session?.mode === 'multi' && <p className="text-sm text-muted mb-3">Mitspieler mit eigenem Handy werden dort gefragt.</p>}
              <p className="text-sm text-muted mb-5">Am Gemeinschaftsgerät: Gerät an die nächste Person weitergeben, die antworten möchte.</p>
              <div className="grid gap-2 max-w-sm mx-auto">
                <Button onClick={() => { setThanks(false); setAnswering(true); }}>Nächste Person antwortet</Button>
                <Button variant="secondary" onClick={evaluate} disabled={openCheck.answers.length === 0}>Alle fertig – auswerten</Button>
                <Button variant="ghost" size="sm" onClick={() => { mood.close(openCheck.id); setAnswering(false); }}>Abbrechen</Button>
              </div>
            </Card>
          )}
        </div>
      )}

      {!openCheck && lastClosed && lastClosed.answers.length > 0 && (
        <Summary
          s={summarize(lastClosed.answers)}
          drinkBlocked={drinkBlocked}
          onPause={() => { setPaused(true); toast('Pause aktiviert – das Spiel wartet.', 'info'); nav('/runde'); }}
          onVote={() => { if (!session) return nav('/neu?spiel=geheime-abstimmung'); const i = addToPlaylist('geheime-abstimmung'); goToGame(i); nav('/runde/spiel/geheime-abstimmung'); }}
          onCalm={(id) => { if (!session) return nav(`/spiele/${id}`); const i = addToPlaylist(id); goToGame(i); nav(`/runde/spiel/${id}`); }}
          hasSession={!!session}
          onUnblock={() => setDrinkBlocked(false)}
        />
      )}

      <p className="text-xs text-muted text-center mt-6">
        {moodChecks ? `Automatische Abfrage alle ${interval} Minuten während einer Runde.` : 'Automatische Abfragen sind deaktiviert.'}{' '}
        <button className="underline" onClick={() => nav('/einstellungen')}>Ändern</button>
      </p>
    </div>
  );
}

function Bar({ label, value, color }: { label: string; value: number; color: string }) {
  return (
    <div>
      <div className="flex justify-between text-sm mb-1"><span>{label}</span><b>{value.toFixed(1)}</b></div>
      <div className="h-3 rounded-full bg-line overflow-hidden"><div className="h-full rounded-full" style={{ width: `${value * 10}%`, background: color }} /></div>
    </div>
  );
}

function Summary({ s, drinkBlocked, onPause, onVote, onCalm, hasSession, onUnblock }: { s: MoodSummary; drinkBlocked: boolean; onPause: () => void; onVote: () => void; onCalm: (id: string) => void; hasSession: boolean; onUnblock: () => void }) {
  const calm = allGames().filter((g) => g.calm).slice(0, 4);
  const showNumbers = s.count >= 3;
  const allGood = !s.groupConcern && !s.anyConcern;
  return (
    <Card className="anim-pop">
      <h3 className="text-xl font-black mb-1">Letzte Auswertung</h3>
      <p className="text-sm text-muted mb-4">{s.count} anonyme Antworten</p>
      {showNumbers ? (
        <div className="grid gap-3 mb-4">
          <Bar label="Wohlbefinden" value={s.avgWellbeing} color="#22c55e" />
          <Bar label="Situation angenehm" value={s.avgComfort} color="#f97316" />
          <Bar label="Fitness" value={s.avgEnergy} color="#3b82f6" />
        </div>
      ) : (
        <p className="text-sm text-muted mb-4">Zum Schutz der Anonymität werden Durchschnittswerte erst ab 3 Antworten angezeigt.</p>
      )}

      {allGood && <p className="rounded-2xl bg-emerald-950/50 border border-emerald-500/30 p-4 mb-3">🎉 Die Stimmung ist gut – weiter so!</p>}

      {s.groupConcern && (
        <div className="rounded-2xl bg-amber-950/50 border border-amber-500/30 p-4 mb-3">
          <p className="font-bold mb-1">💬 Anonymer Hinweis an die Gruppe</p>
          <p className="text-sm">Mehrere von euch fühlen sich gerade nicht ganz wohl. Vielleicht ist jetzt ein guter Moment für eine Pause, frische Luft oder ein ruhigeres Spiel. Niemand muss sich erklären.</p>
        </div>
      )}
      {s.anyConcern && (
        <div className="rounded-2xl bg-sky-950/50 border border-sky-500/30 p-4 mb-3">
          <p className="font-bold mb-1">💧 Achtsamkeits-Modus</p>
          <p className="text-sm">Mindestens eine Person fühlt sich nicht mehr ganz fit oder wohl. Trink-Hinweise sind ab sofort für alle pausiert. Wasser und Snacks für alle?</p>
        </div>
      )}
      {(s.groupConcern || s.anyConcern) && (
        <p className="text-xs text-muted mb-4">Neutraler Hinweis für den Gastgeber: Achte auf ein angenehmes Tempo und biete Pausen an – ohne Einzelne anzusprechen.</p>
      )}

      {!allGood && (
        <div className="grid gap-2 mb-4">
          {hasSession && <Button variant="secondary" icon={<Coffee size={18} />} onClick={onPause}>Pause vorschlagen</Button>}
          <Button variant="secondary" icon={<Vote size={18} />} onClick={onVote}>Freiwillige Gruppenabstimmung</Button>
        </div>
      )}
      {!allGood && (
        <>
          <p className="font-semibold mb-2 flex items-center gap-2"><Leaf size={16} /> Ruhigere Spiele</p>
          <div className="grid grid-cols-2 gap-2">
            {calm.map((g) => (
              <button key={g.id} onClick={() => onCalm(g.id)} className="rounded-2xl bg-surface-2 border border-line p-3 text-left text-sm font-semibold hover:border-neon-violet">{g.emoji} {g.name}</button>
            ))}
          </div>
        </>
      )}
      {drinkBlocked && !s.anyConcern && (
        <Button variant="ghost" size="sm" className="mt-3" onClick={onUnblock}>Trink-Hinweise wieder erlauben</Button>
      )}
    </Card>
  );
}
