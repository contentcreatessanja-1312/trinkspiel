import { useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { UserPlus, KeyRound, ChevronRight } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card, SectionTitle, Badge } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Modal } from '@/components/ui/Modal';
import { Input, Label, TextArea, Toggle } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { Avatar } from '@/components/Avatar';
import { AvatarPicker } from '@/components/profile/AvatarPicker';
import { useProfiles, profileLabel } from '@/store/profiles';
import { PLAYER_COLORS } from '@/lib/colors';

export default function Profiles() {
  const nav = useNavigate();
  const profiles = useProfiles((s) => s.profiles);
  const [create, setCreate] = useState(false);
  const [restore, setRestore] = useState(false);
  const own = profiles.filter((p) => p.secret);
  const others = profiles.filter((p) => !p.secret);
  const me = profiles.find((p) => p.isMe);

  const row = (p: (typeof profiles)[number]) => (
    <Link key={p.id} to={`/profile/${p.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 hover:border-neon-violet">
      <Avatar name={p.name} color={p.color} avatar={p.avatar} size={44} />
      <span className="flex-1 min-w-0">
        <span className="block font-bold truncate">{profileLabel(p, profiles)}</span>
        <span className="block text-xs text-muted">{p.isMe ? 'Das bist du auf diesem Gerät' : p.fromRemote ? 'Mit eigenem Handy verbunden' : 'Profil auf diesem Gerät'}</span>
      </span>
      {p.isMe && <Badge color="#22d3ee">Ich</Badge>}
      <ChevronRight size={18} className="text-muted" />
    </Link>
  );

  return (
    <div>
      <PageHeader title="👤 Spielerprofile" sub="Profile bleiben gespeichert – beim nächsten Abend einfach auswählen." />
      <div className="grid grid-cols-2 gap-3 mb-6">
        <Button size="lg" icon={<UserPlus size={20} />} onClick={() => setCreate(true)}>Neues Profil</Button>
        <Button size="lg" variant="secondary" icon={<KeyRound size={20} />} onClick={() => setRestore(true)}>Wiederherstellen</Button>
      </div>

      {profiles.length === 0 && (
        <Card className="text-center py-8">
          <div className="text-5xl mb-2">👋</div>
          <p className="font-semibold">Noch keine Profile</p>
          <p className="text-sm text-muted mt-1">Profile werden auch automatisch angelegt, wenn ihr beim Rundenstart Namen eingebt.</p>
        </Card>
      )}
      {!me && profiles.length > 0 && <p className="text-sm text-muted mb-3">Tipp: Markiere in deinem Profil „Das bin ich“, damit es beim Beitreten automatisch vorgeschlagen wird.</p>}

      {own.length > 0 && (
        <>
          <SectionTitle>Auf diesem Gerät ({own.length})</SectionTitle>
          <div className="grid gap-2 mb-6">{own.map(row)}</div>
        </>
      )}
      {others.length > 0 && (
        <>
          <SectionTitle>Mitspieler mit eigenem Handy ({others.length})</SectionTitle>
          <p className="text-xs text-muted -mt-2 mb-3">Diese Profile gehören anderen Geräten. Sie können hier nicht übernommen werden – ihr Schlüssel liegt nur auf dem eigenen Handy.</p>
          <div className="grid gap-2">{others.map(row)}</div>
        </>
      )}

      <CreateProfileModal open={create} onClose={() => setCreate(false)} onCreated={(id) => nav(`/profile/${id}`)} />
      <RestoreModal open={restore} onClose={() => setRestore(false)} onDone={(id) => nav(`/profile/${id}`)} />
    </div>
  );
}

export function CreateProfileModal({ open, onClose, onCreated, defaultMe }: { open: boolean; onClose: () => void; onCreated: (id: string) => void; defaultMe?: boolean }) {
  const createProfile = useProfiles((s) => s.create);
  const setMe = useProfiles((s) => s.setMe);
  const count = useProfiles((s) => s.profiles.length);
  const [name, setName] = useState('');
  const [look, setLook] = useState<{ color: string; avatar?: string }>({ color: PLAYER_COLORS[count % PLAYER_COLORS.length] });
  const [isMe, setIsMe] = useState(!!defaultMe);
  return (
    <Modal open={open} onClose={onClose} title="Neues Profil">
      <form className="grid gap-4" onSubmit={(e) => {
        e.preventDefault();
        if (!name.trim()) return toast('Bitte einen Namen eingeben.', 'error');
        const p = createProfile(name, { color: look.color, avatar: look.avatar });
        if (isMe) setMe(p.id);
        toast(`Profil „${p.name}“ angelegt`);
        setName('');
        onClose();
        onCreated(p.id);
      }}>
        <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} placeholder="Wie sollen dich die anderen sehen?" autoFocus /></div>
        <AvatarPicker name={name} color={look.color} avatar={look.avatar} onChange={(p) => setLook((l) => ({ ...l, ...p, avatar: 'avatar' in p ? p.avatar : l.avatar }))} />
        <Toggle checked={isMe} onChange={setIsMe} label="Das bin ich" hint="Wird beim Beitreten auf diesem Gerät automatisch vorgeschlagen." />
        <Button type="submit" size="lg" block>Profil anlegen</Button>
      </form>
    </Modal>
  );
}

function RestoreModal({ open, onClose, onDone }: { open: boolean; onClose: () => void; onDone: (id: string) => void }) {
  const restore = useProfiles((s) => s.restore);
  const setMe = useProfiles((s) => s.setMe);
  const [code, setCode] = useState('');
  const [err, setErr] = useState<string | null>(null);
  return (
    <Modal open={open} onClose={onClose} title="Profil wiederherstellen">
      <p className="text-sm text-muted mb-3">Gib den Wiederherstellungscode ein, den du in deinem Profil auf dem alten Gerät findest. Damit beweist du, dass das Profil dir gehört – ein Name allein reicht nicht.</p>
      <form className="grid gap-3" onSubmit={(e) => {
        e.preventDefault();
        const p = restore(code);
        if (!p) return setErr('Der Code ist ungültig.');
        setMe(p.id);
        toast(`Willkommen zurück, ${p.name}!`);
        setCode('');
        setErr(null);
        onClose();
        onDone(p.id);
      }}>
        <TextArea value={code} onChange={(e) => setCode(e.target.value)} placeholder="PT1.…" rows={3} className="font-mono text-sm" aria-label="Wiederherstellungscode" />
        {err && <p className="text-rose-300 text-sm" role="alert">{err}</p>}
        <Button type="submit" block disabled={!code.trim()}>Wiederherstellen</Button>
      </form>
      <p className="text-xs text-muted mt-3">Statistiken vergangener Abende kommen über eine Datensicherung (Einstellungen → Datensicherung) mit auf das neue Gerät.</p>
    </Modal>
  );
}
