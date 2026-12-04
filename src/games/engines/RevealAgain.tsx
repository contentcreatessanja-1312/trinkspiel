import { useState } from 'react';
import { Eye } from 'lucide-react';
import { Modal } from '@/components/ui/Modal';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/Avatar';
import { isRemote } from '@/realtime/room';
import type { Player } from '@/types';

/** Ein Spieler am Gemeinschaftsgerät kann seine geheime Info erneut ansehen. */
export function RevealAgain({ players, getSecret }: { players: Player[]; getSecret: (id: string) => { title: string; secret?: string; text?: string } | null }) {
  const [open, setOpen] = useState(false);
  const [who, setWho] = useState<Player | null>(null);
  const [shown, setShown] = useState(false);
  const local = players.filter((p) => !isRemote(p.id));
  const close = () => { setOpen(false); setWho(null); setShown(false); };
  if (local.length === 0) return null;
  const sec = who ? getSecret(who.id) : null;
  return (
    <>
      <div className="flex justify-center mt-4">
        <Button variant="ghost" size="sm" icon={<Eye size={16} />} onClick={() => setOpen(true)}>Geheime Info nochmal ansehen</Button>
      </div>
      <Modal open={open} onClose={close} title="Geheime Info ansehen">
        {!who && (
          <div className="grid grid-cols-2 gap-2">
            {local.map((p) => (
              <button key={p.id} onClick={() => setWho(p)} className="flex items-center gap-2 min-h-12 px-3 rounded-2xl border border-line bg-surface-2 font-semibold">
                <Avatar name={p.name} color={p.color} avatar={p.avatar} size={26} /> {p.name}
              </button>
            ))}
          </div>
        )}
        {who && !shown && (
          <div className="text-center py-4">
            <p className="text-lg font-bold mb-4">Nur {who.name} schaut jetzt hin!</p>
            <Button block size="lg" onClick={() => setShown(true)}>Ich bin {who.name} – zeigen</Button>
          </div>
        )}
        {who && shown && sec && (
          <div className="text-center py-2">
            <div className="text-sm text-muted mb-2">{sec.title}</div>
            {sec.secret && <div className="text-3xl font-black mb-2">{sec.secret}</div>}
            {sec.text && <p className="text-muted mb-4 whitespace-pre-line">{sec.text}</p>}
            <Button block onClick={close}>Verbergen</Button>
          </div>
        )}
      </Modal>
    </>
  );
}
