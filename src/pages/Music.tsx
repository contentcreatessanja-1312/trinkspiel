import { EMPTY_ARRAY } from '@/lib/empty';
import { useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { Music2 } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { MusicForm } from '@/components/MusicForm';
import { MusicList } from '@/components/MusicList';
import { useMusic } from '@/store/music';
import { useSession } from '@/store/session';
import { toast } from '@/components/ui/Toast';
import { playSound } from '@/lib/sound';

const DEVICE_ID = 'geraet';

export default function Music() {
  const [params, setParams] = useSearchParams();
  const session = useSession((s) => s.session);
  const key = session?.id ?? 'frei';
  const wishes = useMusic((s) => s.bySession[key] ?? EMPTY_ARRAY);
  const music = useMusic();
  const [me, setMe] = useState<string>(DEVICE_ID);
  const open = params.get('neu') === '1';
  const close = () => setParams({});
  const meName = session?.players.find((p) => p.id === me)?.name ?? '';

  return (
    <div>
      <PageHeader title={<span className="flex items-center gap-2"><Music2 className="text-[#c084fc]" /> Musikwünsche</span>} sub="Wünscht euch Lieder und markiert die Wünsche der anderen mit „Gefällt mir“. Die beliebtesten werden hervorgehoben." />
      <Button size="lg" block icon={<Music2 size={20} />} onClick={() => setParams({ neu: '1' })}>Neuen Musikwunsch einreichen</Button>

      {session && (
        <div className="flex items-center gap-2 mt-4 text-sm">
          <span className="text-muted">Du bist:</span>
          <select value={me} onChange={(e) => setMe(e.target.value)} className="h-10 rounded-xl bg-surface-2 border border-line px-3 flex-1">
            <option value={DEVICE_ID}>Dieses Gerät</option>
            {session.players.filter((p) => !p.remote).map((p) => <option key={p.id} value={p.id}>{p.name}</option>)}
          </select>
        </div>
      )}
      {session?.mode === 'multi' && <p className="text-xs text-muted mt-2">Mitspieler mit eigenem Handy sehen diese Liste live und können selbst Wünsche einreichen und liken.</p>}

      <h2 className="text-lg font-bold mt-6 mb-3">Aktuelle Musikwünsche ({wishes.length})</h2>
      <MusicList
        wishes={wishes}
        myId={me}
        canManage
        onLike={(id) => music.toggleLike(key, id, me)}
        onStatus={(id, s) => music.setStatus(key, id, s)}
        onRemove={(id) => music.remove(key, id)}
      />

      <Modal open={open} onClose={close} title="🎵 Musikwunsch">
        <MusicForm
          list={wishes}
          defaultName={meName}
          askName
          onSubmit={(w) => {
            const res = music.add(key, { ...w, byId: me !== DEVICE_ID ? me : undefined });
            if (!res.ok) return res.error;
            playSound('success');
            toast('Dein Musikwunsch ist auf der Liste! 🎵');
            close();
            return null;
          }}
        />
      </Modal>
    </div>
  );
}
