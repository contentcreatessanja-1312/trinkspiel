import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import QRCode from 'qrcode';
import { Trash2, Copy, Eye, EyeOff, Pencil } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { Input, Label, Toggle } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { Avatar } from '@/components/Avatar';
import { AvatarPicker } from '@/components/profile/AvatarPicker';
import { PhotoLightbox, PhotoThumb } from '@/components/memories/Photos';
import { useProfiles, recoveryCode, profileLabel } from '@/store/profiles';
import { useEvenings } from '@/store/evenings';
import { usePhotos } from '@/store/photos';
import { achievements, profileStats, TIER_LABEL } from '@/lib/stats';
import { CATEGORIES } from '@/games/types';
import { formatDate } from '@/lib/format';
import { cn } from '@/lib/cn';
import type { PhotoMeta } from '@/types';

const TIER_COLOR = ['bg-line', 'bg-orange-400', 'bg-slate-300', 'bg-amber-400'];

export default function ProfileDetail() {
  const { id = '' } = useParams();
  const nav = useNavigate();
  const profiles = useProfiles((s) => s.profiles);
  const profile = profiles.find((p) => p.id === id);
  const { update, remove, setMe } = useProfiles();
  const evenings = useEvenings((s) => s.evenings);
  const { metas, loaded, load, unlinkProfile } = usePhotos();
  const [edit, setEdit] = useState(false);
  const [del, setDel] = useState(false);
  const [open, setOpen] = useState<PhotoMeta | null>(null);
  useEffect(() => { if (!loaded) void load(); }, [loaded, load]);

  const stats = useMemo(() => (profile ? profileStats(profile.id, evenings, metas) : null), [profile, evenings, metas]);
  if (!profile || !stats) {
    return (
      <div>
        <PageHeader title="Profil" back="/profile" />
        <Card className="text-center py-10">Profil nicht gefunden.</Card>
      </div>
    );
  }
  const ach = achievements(stats);
  const myEvenings = evenings.filter((e) => e.participants.some((p) => p.profileId === profile.id));
  const myPhotos = metas.filter((m) => m.profileIds.includes(profile.id)).sort((a, b) => b.takenAt - a.takenAt);

  return (
    <div>
      <PageHeader title="Profil" back="/profile" />
      <Card className="flex items-center gap-4 mb-4">
        <Avatar name={profile.name} color={profile.color} avatar={profile.avatar} size={76} />
        <div className="flex-1 min-w-0">
          <h1 className="text-2xl font-black truncate">{profileLabel(profile, profiles)}</h1>
          <p className="text-sm text-muted">Dabei seit {formatDate(profile.createdAt)}</p>
          {profile.fromRemote && <p className="text-xs text-muted mt-1">Gehört zu einem anderen Handy – Daten hier stammen von Abenden auf diesem Gerät.</p>}
        </div>
        <Button variant="secondary" size="sm" icon={<Pencil size={16} />} onClick={() => setEdit(true)}>Bearbeiten</Button>
      </Card>

      <div className="grid grid-cols-3 gap-2 mb-6">
        {[
          ['🎉', stats.evenings, 'Abende'],
          ['🎲', stats.gamesPlayed, 'Spiele'],
          ['🏆', stats.gameWins, 'Siege'],
          ['👑', stats.eveningWins, 'Tagessiege'],
          ['⭐', stats.points, 'Punkte'],
          ['📸', stats.photos, 'Fotos'],
        ].map(([e, v, l]) => (
          <div key={String(l)} className="rounded-2xl bg-surface border border-line p-3 text-center">
            <div className="text-xl">{e}</div>
            <div className="text-2xl font-black tabular-nums">{v}</div>
            <div className="text-xs text-muted">{l}</div>
          </div>
        ))}
      </div>
      {stats.favoriteGame && <p className="text-sm text-muted -mt-3 mb-6">Lieblingsspiel: <b className="text-ink">{stats.favoriteGame.emoji} {stats.favoriteGame.name}</b> ({stats.favoriteGame.count}× gespielt)</p>}

      <SectionTitle>Erfolge</SectionTitle>
      <div className="grid sm:grid-cols-2 gap-2 mb-6">
        {ach.map((a) => (
          <div key={a.def.id} className={cn('rounded-2xl border p-3 flex items-center gap-3', a.tier ? 'border-line bg-surface' : 'border-line/60 bg-surface/50 opacity-70')}>
            <span className={cn('w-11 h-11 rounded-full flex items-center justify-center text-2xl shrink-0', TIER_COLOR[a.tier])}>{a.def.emoji}</span>
            <div className="flex-1 min-w-0">
              <div className="font-bold text-sm">{a.def.title} <span className="text-xs text-muted font-medium">· {TIER_LABEL[a.tier]}</span></div>
              <div className="text-xs text-muted">{a.def.description}: {a.value}{a.next !== null ? ` · nächste Stufe bei ${a.next}` : ' · höchste Stufe!'}</div>
              {a.next !== null && <div className="h-1.5 rounded-full bg-line mt-1.5 overflow-hidden"><div className="h-full bg-gradient-to-r from-neon-violet to-neon-pink" style={{ width: `${Math.min(100, (a.value / a.next) * 100)}%` }} /></div>}
            </div>
          </div>
        ))}
      </div>

      {myEvenings.length > 0 && (
        <>
          <SectionTitle>Spieleabende</SectionTitle>
          <div className="grid gap-2 mb-6">
            {myEvenings.slice(0, 10).map((e) => {
              const me = e.participants.find((p) => p.profileId === profile.id)!;
              return (
                <Link key={e.id} to={`/abende/${e.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 hover:border-neon-violet">
                  <span className="flex-1 min-w-0"><span className="block font-semibold truncate">{e.groupName}</span><span className="block text-xs text-muted">{formatDate(e.startedAt)} · {e.games.length} Spiele</span></span>
                  {e.scoringEnabled && me.score > 0 && <span className="text-sm font-bold">{me.place === 1 ? '🥇' : me.place === 2 ? '🥈' : me.place === 3 ? '🥉' : ''} {me.score} ⭐</span>}
                </Link>
              );
            })}
          </div>
        </>
      )}

      {myPhotos.length > 0 && (
        <>
          <SectionTitle action={<Link to={`/erinnerungen?person=${profile.id}`} className="text-sm text-[#c4b5fd] font-semibold">Alle</Link>}>Erinnerungen</SectionTitle>
          <div className="grid grid-cols-4 gap-2 mb-6">{myPhotos.slice(0, 8).map((m) => <PhotoThumb key={m.id} meta={m} onOpen={() => setOpen(m)} />)}</div>
        </>
      )}

      <SectionTitle>Persönliche Einstellungen</SectionTitle>
      <Card className="divide-y divide-line mb-6">
        <Toggle checked={!!profile.isMe} onChange={(v) => setMe(v ? profile.id : null)} label="Das bin ich" hint="Wird beim Beitreten auf diesem Gerät vorgeschlagen." />
        <Toggle checked={profile.settings.photoOptOut} onChange={(v) => update(profile.id, { settings: { photoOptOut: v } })} label="Nicht für Personen-Foto-Aufgaben auswählen" hint="Gruppenfotos bleiben freiwillig – Zustimmung wird immer abgefragt." />
        <Toggle checked={profile.settings.noDrinkHints} onChange={(v) => update(profile.id, { settings: { noDrinkHints: v } })} label="Keine Trink-Hinweise, wenn ich mitspiele" hint="Dann zeigt die App nur alkoholfreie Alternativen – ohne zu verraten, warum." />
        <Toggle checked={profile.settings.hideSensitive} onChange={(v) => update(profile.id, { settings: { hideSensitive: v } })} label="Sensible Fragen ausblenden, wenn ich mitspiele" />
        <div className="py-3 flex items-center justify-between gap-3">
          <span className="font-medium shrink-0">Lieblingskategorie</span>
          <select value={profile.settings.favoriteCategory ?? ''} onChange={(e) => update(profile.id, { settings: { favoriteCategory: e.target.value || undefined } })} className="h-10 min-w-0 max-w-[55%] rounded-xl bg-surface-2 border border-line px-3">
            <option value="">Keine</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
          </select>
        </div>
      </Card>

      {profile.secret && <RecoverySection profileId={profile.id} />}

      <Button variant="danger" block icon={<Trash2 size={18} />} onClick={() => setDel(true)}>Profil löschen</Button>

      <EditModal open={edit} onClose={() => setEdit(false)} profileId={profile.id} />
      <PhotoLightbox meta={open ? metas.find((m) => m.id === open.id) ?? null : null} onClose={() => setOpen(null)} />
      <ConfirmDialog
        open={del}
        onClose={() => setDel(false)}
        danger
        title={`Profil „${profile.name}“ löschen?`}
        text="Das Profil und seine Einstellungen werden gelöscht. Vergangene Abende bleiben mit dem Namen erhalten, Fotos werden nicht gelöscht – nur die Verknüpfung entfällt."
        confirmLabel="Profil löschen"
        onConfirm={async () => { await unlinkProfile(profile.id); remove(profile.id); toast('Profil gelöscht'); nav('/profile'); }}
      />
    </div>
  );
}

function EditModal({ open, onClose, profileId }: { open: boolean; onClose: () => void; profileId: string }) {
  const profile = useProfiles((s) => s.profiles.find((p) => p.id === profileId));
  const update = useProfiles((s) => s.update);
  const [name, setName] = useState(profile?.name ?? '');
  useEffect(() => { if (open) setName(profile?.name ?? ''); }, [open]); // eslint-disable-line
  if (!profile) return null;
  return (
    <Modal open={open} onClose={onClose} title="Profil bearbeiten">
      <form className="grid gap-4" onSubmit={(e) => { e.preventDefault(); if (!name.trim()) return; update(profile.id, { name }); toast('Gespeichert'); onClose(); }}>
        <div><Label>Name</Label><Input value={name} onChange={(e) => setName(e.target.value)} maxLength={24} /></div>
        <AvatarPicker name={name} color={profile.color} avatar={profile.avatar} onChange={(p) => update(profile.id, { ...(p.color ? { color: p.color } : {}), ...('avatar' in p ? { avatar: p.avatar } : {}) })} />
        <Button type="submit" block>Speichern</Button>
      </form>
    </Modal>
  );
}

/** Wiederherstellungscode: beweist die Identität auf einem neuen Gerät. Wie ein Passwort behandeln. */
function RecoverySection({ profileId }: { profileId: string }) {
  const profile = useProfiles((s) => s.profiles.find((p) => p.id === profileId))!;
  const [show, setShow] = useState(false);
  const [qr, setQr] = useState<string | null>(null);
  const code = recoveryCode(profile);
  useEffect(() => {
    if (show && code) void QRCode.toDataURL(code, { margin: 1, width: 220 }).then(setQr);
    else setQr(null);
  }, [show, code]);
  if (!code) return null;
  return (
    <>
      <SectionTitle>Profil sichern & übertragen</SectionTitle>
      <Card className="mb-6">
        <p className="text-sm text-muted mb-3">Mit diesem Code holst du dein Profil auf ein neues Handy (Profile → Wiederherstellen). Er ist dein persönlicher Schlüssel: Nicht weitergeben – wer ihn kennt, kann als du beitreten.</p>
        {show ? (
          <>
            <div className="font-mono text-xs break-all rounded-xl bg-surface-2 border border-line p-3 mb-3 select-all" data-testid="recovery-code">{code}</div>
            {qr && <img src={qr} alt="QR-Code des Wiederherstellungscodes" className="mx-auto rounded-xl bg-white p-2 mb-3" width={220} height={220} />}
            <div className="flex gap-2">
              <Button size="sm" variant="secondary" icon={<Copy size={16} />} onClick={async () => { try { await navigator.clipboard.writeText(code); toast('Code kopiert'); } catch { toast('Kopieren nicht möglich – bitte markieren und kopieren.', 'error'); } }}>Kopieren</Button>
              <Button size="sm" variant="ghost" icon={<EyeOff size={16} />} onClick={() => setShow(false)}>Verbergen</Button>
            </div>
          </>
        ) : (
          <Button variant="secondary" icon={<Eye size={18} />} onClick={() => setShow(true)}>Wiederherstellungscode anzeigen</Button>
        )}
      </Card>
    </>
  );
}
