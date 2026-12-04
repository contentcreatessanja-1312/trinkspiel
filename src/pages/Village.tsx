import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { Plus, Pencil, Trash2, Play } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Stepper, TextArea, Toggle } from '@/components/ui/Field';
import { Modal, ConfirmDialog } from '@/components/ui/Modal';
import { useCustom, type CustomVillageGame } from '@/store/custom';
import { useSession } from '@/store/session';
import { VILLAGE_PREFIX } from '@/games/specific/VillageGame';
import { getGame } from '@/games/lookup';
import { toast } from '@/components/ui/Toast';

type Draft = Omit<CustomVillageGame, 'id' | 'createdAt'> & { id?: string; promptsText: string };
const empty: Draft = { name: '', description: '', rules: '', prompts: [], promptsText: '', turnSec: 0, scoring: true };

export default function Village() {
  const nav = useNavigate();
  const village = useCustom((s) => s.village);
  const save = useCustom((s) => s.saveVillage);
  const remove = useCustom((s) => s.removeVillage);
  const session = useSession((s) => s.session);
  const addToPlaylist = useSession((s) => s.addToPlaylist);
  const goToGame = useSession((s) => s.goToGame);
  const [draft, setDraft] = useState<Draft | null>(null);
  const [del, setDel] = useState<string | null>(null);
  const template = getGame('doerfchen-baukasten');

  const play = (id: string) => {
    if (!session) return nav(`/neu?spiel=${id}`);
    goToGame(addToPlaylist(id));
    nav(`/runde/spiel/${id}`);
  };

  return (
    <div>
      <PageHeader title="🏡 Dörfchen-Spiele" back sub="Euer Bereich für eigene Spiele und lokale Varianten. Ihr legt die Regeln fest – die App übernimmt Karten, Reihenfolge, Timer und Punkte." />
      <Button size="lg" block icon={<Plus size={20} />} onClick={() => setDraft({ ...empty })}>Eigene Variante erstellen</Button>

      <div className="grid gap-3 mt-5">
        {village.map((v) => (
          <Card key={v.id} className="flex items-center gap-3">
            <span className="text-3xl">🏡</span>
            <div className="flex-1 min-w-0">
              <div className="font-bold">{v.name}</div>
              <div className="text-sm text-muted truncate">{v.description || `${v.prompts.length} Karten`}</div>
            </div>
            <button className="p-2 text-muted" onClick={() => setDraft({ ...v, promptsText: v.prompts.join('\n') })} aria-label="Bearbeiten"><Pencil size={18} /></button>
            <button className="p-2 text-muted hover:text-rose-300" onClick={() => setDel(v.id)} aria-label="Löschen"><Trash2 size={18} /></button>
            <Button size="sm" icon={<Play size={16} />} onClick={() => play(VILLAGE_PREFIX + v.id)}>Spielen</Button>
          </Card>
        ))}
        {template && (
          <Card className="flex items-center gap-3 border-dashed">
            <span className="text-3xl">{template.emoji}</span>
            <div className="flex-1">
              <div className="font-bold">{template.name}</div>
              <div className="text-sm text-muted">Frei erfundene Beispiel-Vorlage – keine Originalregeln.</div>
            </div>
            <Button size="sm" variant="secondary" onClick={() => play(template.id)}>Ansehen</Button>
          </Card>
        )}
      </div>

      <Modal open={!!draft} onClose={() => setDraft(null)} title={draft?.id ? 'Variante bearbeiten' : 'Neue Dörfchen-Variante'} wide>
        {draft && (
          <form className="grid gap-3" onSubmit={(e) => {
            e.preventDefault();
            const prompts = draft.promptsText.split('\n').map((x) => x.trim()).filter(Boolean);
            if (!draft.name.trim()) return toast('Bitte einen Namen eingeben.', 'error');
            if (prompts.length === 0) return toast('Bitte mindestens eine Karte eingeben.', 'error');
            save({ id: draft.id, name: draft.name.trim(), description: draft.description.trim(), rules: draft.rules.trim(), prompts, turnSec: draft.turnSec, scoring: draft.scoring });
            toast('Gespeichert');
            setDraft(null);
          }}>
            <div><Label>Name *</Label><Input value={draft.name} maxLength={50} onChange={(e) => setDraft({ ...draft, name: e.target.value })} placeholder="z. B. Unser Kirmes-Spiel" /></div>
            <div><Label>Kurzbeschreibung</Label><Input value={draft.description} maxLength={120} onChange={(e) => setDraft({ ...draft, description: e.target.value })} /></div>
            <div><Label hint="Eine Regel pro Zeile">Eure Regeln</Label><TextArea value={draft.rules} onChange={(e) => setDraft({ ...draft, rules: e.target.value })} /></div>
            <div><Label hint="Eine Karte (Aufgabe/Frage) pro Zeile. {p} = zufälliger Spieler">Karten *</Label><TextArea className="min-h-40" value={draft.promptsText} onChange={(e) => setDraft({ ...draft, promptsText: e.target.value })} /></div>
            <div className="flex items-center justify-between"><span className="font-medium">Timer pro Zug (0 = aus)</span><Stepper value={draft.turnSec} min={0} max={300} step={5} suffix=" s" onChange={(v) => setDraft({ ...draft, turnSec: v })} /></div>
            <Toggle checked={draft.scoring} onChange={(v) => setDraft({ ...draft, scoring: v })} label="Geschafft/Nicht geschafft mit Punkten" />
            <Button type="submit" size="lg" block>Speichern</Button>
          </form>
        )}
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Variante löschen?" danger confirmLabel="Löschen" onConfirm={() => del && remove(del)} />
    </div>
  );
}
