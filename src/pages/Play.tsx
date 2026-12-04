import { useEffect } from 'react';
import { useNavigate, useParams } from 'react-router-dom';
import { SkipForward } from 'lucide-react';
import { useSession } from '@/store/session';
import { getGame } from '@/games/lookup';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ErrorBoundary } from '@/components/ErrorBoundary';

export default function Play() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const session = useSession((s) => s.session);
  const goToGame = useSession((s) => s.goToGame);
  const addToPlaylist = useSession((s) => s.addToPlaylist);
  const setActiveGame = useSession((s) => s.setActiveGame);
  const def = getGame(id);

  useEffect(() => {
    if (!session || !def) return;
    const i = session.playlist.indexOf(id);
    if (i < 0) goToGame(addToPlaylist(id));
    else if (i !== session.currentIndex) goToGame(i);
    setActiveGame(id);
  }, [id]); // eslint-disable-line

  if (!session) {
    return (
      <Card className="text-center py-10">
        <p className="mb-4">Es läuft keine Runde.</p>
        <Button onClick={() => nav(`/neu?spiel=${id}`)}>Runde starten</Button>
      </Card>
    );
  }
  if (!def) return <Card>Spiel nicht gefunden.</Card>;

  const Comp = def.component;
  const idx = session.playlist.indexOf(id);
  const nextId = idx >= 0 && idx < session.playlist.length - 1 ? session.playlist[idx + 1] : null;
  const next = nextId ? getGame(nextId) : null;

  return (
    <div>
      {session.players.length < def.minPlayers && (
        <p className="mb-3 text-center text-sm rounded-xl bg-amber-950/60 text-amber-100 py-2">Empfohlen ab {def.minPlayers} Personen – ihr seid {session.players.length}.</p>
      )}
      <ErrorBoundary key={id}>
        <Comp gameId={id} stateKey={`g:${id}`} players={session.players} />
      </ErrorBoundary>
      {next && (
        <div className="flex justify-center mt-2">
          <Button variant="secondary" size="sm" icon={<SkipForward size={16} />} onClick={() => nav(`/runde/spiel/${next.id}`)}>Nächstes Spiel: {next.emoji} {next.name}</Button>
        </div>
      )}
    </div>
  );
}
