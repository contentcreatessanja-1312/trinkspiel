import { useNavigate, useParams } from 'react-router-dom';
import { Play, Plus } from 'lucide-react';
import { getGame } from '@/games/lookup';
import { CATEGORIES } from '@/games/types';
import { useSession } from '@/store/session';
import { PageHeader } from '@/components/Layout';
import { RulesContent } from '@/components/game/GameShell';
import { Button } from '@/components/ui/Button';
import { Card } from '@/components/ui/Card';
import { toast } from '@/components/ui/Toast';

export default function GameDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const g = getGame(id);
  const session = useSession((s) => s.session);
  const addToPlaylist = useSession((s) => s.addToPlaylist);
  const goToGame = useSession((s) => s.goToGame);
  if (!g) return <Card>Spiel nicht gefunden.</Card>;
  const c = CATEGORIES.find((x) => x.id === g.category)!;
  const tooFew = session && session.players.length < g.minPlayers;

  return (
    <div>
      <PageHeader title="" back />
      <div className={`-mt-4 rounded-[2rem] bg-gradient-to-br ${c.gradient} border border-white/10 p-6 text-center mb-5`}>
        <div className="text-7xl mb-2">{g.emoji}</div>
        <h1 className="text-3xl font-black">{g.name}</h1>
        <p className="text-white/80 mt-1">{g.short}</p>
      </div>
      <div className="grid gap-3 mb-5">
        {session ? (
          <>
            {tooFew && <p className="text-amber-200 text-sm text-center">Eure Runde hat {session.players.length} Personen – empfohlen sind mind. {g.minPlayers}.</p>}
            <Button size="xl" block icon={<Play size={22} />} onClick={() => { const i = addToPlaylist(g.id); goToGame(i); nav(`/runde/spiel/${g.id}`); }}>
              Jetzt in „{session.groupName}“ spielen
            </Button>
            <Button variant="secondary" block icon={<Plus size={18} />} onClick={() => { addToPlaylist(g.id); toast('Zum Spielplan hinzugefügt'); }}>Zum Spielplan hinzufügen</Button>
          </>
        ) : (
          <Button size="xl" block icon={<Play size={22} />} onClick={() => nav(`/neu?spiel=${g.id}`)}>Runde mit diesem Spiel starten</Button>
        )}
      </div>
      <Card><RulesContent def={g} /></Card>
    </div>
  );
}
