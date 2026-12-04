import { useEffect, useMemo, useRef, useState } from 'react';
import { Camera, ImagePlus, RotateCcw, Save, Trash2, Check, X, Loader2, ShieldCheck } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Avatar } from '@/components/Avatar';
import { toast } from '@/components/ui/Toast';
import { useSession } from '@/store/session';
import { useProfiles } from '@/store/profiles';
import { usePhotos } from '@/store/photos';
import { hostCancel, hostRequest, isPeerOnline, isRemote, useRoom } from '@/realtime/room';
import { uid } from '@/lib/id';
import { cn } from '@/lib/cn';
import type { PhotoChallengeKind, PhotoMeta, Player } from '@/types';

export interface CaptureChallenge {
  title: string;
  text: string;
  kind: PhotoChallengeKind;
  playerIds?: string[];
}

type Consent = 'offen' | 'ja' | 'nein';

/**
 * Ablauf: Kamera/Galerie → Vorschau → abgebildete Personen wählen → Zustimmung aller → speichern.
 * Ohne Zustimmung aller Abgebildeten wird nichts gespeichert.
 */
export function PhotoCapture({ challenge, onDone }: { challenge?: CaptureChallenge | null; onDone: (meta: PhotoMeta | null) => void }) {
  const session = useSession((s) => s.session);
  const addTimeline = useSession((s) => s.addTimeline);
  const profiles = useProfiles((s) => s.profiles);
  const responses = useRoom((s) => s.responses);
  const addPhoto = usePhotos((s) => s.add);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  // Personen: Spieler der laufenden Runde – ohne Runde die Profile auf diesem Gerät
  const people: Player[] = useMemo(
    () => session?.players ?? profiles.map((p) => ({ id: p.id, name: p.name, color: p.color, avatar: p.avatar, profileId: p.id })),
    [session?.players, profiles],
  );
  const [depicted, setDepicted] = useState<string[]>(() => (challenge?.playerIds?.length ? challenge.playerIds : challenge ? people.map((p) => p.id) : []));
  const [localConsent, setLocalConsent] = useState<Record<string, Consent>>({});
  const [requests, setRequests] = useState<Record<string, string>>({});

  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  useEffect(() => () => Object.values(requests).forEach((r) => hostCancel(r)), []); // eslint-disable-line

  const remoteAsk = (p: Player) => !!session && isRemote(p.id) && isPeerOnline(p.id);

  const consentOf = (p: Player): Consent => {
    const req = requests[p.id];
    if (req) {
      const c = (responses[req] ?? {})[p.id]?.choice;
      return c === 'ja' ? 'ja' : c === 'nein' ? 'nein' : 'offen';
    }
    return localConsent[p.id] ?? 'offen';
  };

  const chosen = people.filter((p) => depicted.includes(p.id));
  const states = chosen.map((p) => [p, consentOf(p)] as const);
  const refused = states.filter(([, c]) => c === 'nein').map(([p]) => p.name);
  const allOk = states.every(([, c]) => c === 'ja');

  const pickFile = (f: File | undefined) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast('Bitte ein Foto auswählen.', 'error');
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
    setLocalConsent({});
  };

  // Gäste mit eigenem Handy werden auf ihrem Gerät gefragt (verschlüsselt, nur sie sehen die Frage)
  const askRemote = (p: Player) => {
    const reqId = uid('consent_');
    setRequests((r) => ({ ...r, [p.id]: reqId }));
    void hostRequest(reqId, {
      playerId: p.id,
      title: '📸 Darf dieses Erinnerungsfoto gespeichert werden?',
      text: `${challenge ? `Foto-Aufgabe: „${challenge.title}“\n` : ''}Du bist auf einem Foto des Abends. Es wird nur im Album auf dem Gerät des Gastgebers gespeichert – nicht veröffentlicht. Du kannst jederzeit Nein sagen.`,
      kind: 'choice',
      options: [{ id: 'ja', label: '✅ Ja, einverstanden' }, { id: 'nein', label: '🚫 Nein, bitte nicht speichern' }],
      confirmLabel: 'Antwort senden',
    });
  };

  const save = async () => {
    if (!file || !allOk || busy) return;
    setBusy(true);
    try {
      const meta = await addPhoto({
        file,
        eveningId: session?.id,
        eveningName: session?.groupName,
        groupId: session?.groupId,
        challenge: challenge ? { title: challenge.title, text: challenge.text, kind: challenge.kind } : undefined,
        profileIds: chosen.map((p) => p.profileId).filter((x): x is string => !!x),
        names: chosen.map((p) => p.name),
        by: session?.players.find((p) => p.isHost)?.name,
        consent: true,
      });
      if (session) addTimeline('photo', `📸 Erinnerungsfoto gespeichert${challenge ? ` – „${challenge.title}“` : ''}`, { photoId: meta.id });
      Object.values(requests).forEach((r) => hostCancel(r));
      toast('Foto in „Unsere Erinnerungen“ gespeichert 📸');
      onDone(meta);
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Foto konnte nicht gespeichert werden.', 'error');
    } finally {
      setBusy(false);
    }
  };

  const discard = () => {
    Object.values(requests).forEach((r) => hostCancel(r));
    onDone(null);
  };

  return (
    <div>
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" data-testid="camera-input" onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={galRef} type="file" accept="image/*" className="hidden" data-testid="gallery-input" onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />

      {challenge && (
        <div className="rounded-2xl bg-surface-2 border border-line p-3 mb-4">
          <div className="text-xs text-muted">Foto-Aufgabe</div>
          <div className="font-bold">{challenge.title}</div>
          <p className="text-sm text-muted">{challenge.text}</p>
        </div>
      )}

      {!preview ? (
        <div className="grid gap-3">
          <Button size="lg" block icon={<Camera size={22} />} onClick={() => camRef.current?.click()}>Kamera öffnen</Button>
          <Button variant="secondary" block icon={<ImagePlus size={20} />} onClick={() => galRef.current?.click()}>Foto aus der Galerie wählen</Button>
          <p className="text-xs text-muted text-center">Fotos bleiben auf diesem Gerät und werden nicht veröffentlicht. Niemand muss mitmachen.</p>
        </div>
      ) : (
        <div>
          <img src={preview} alt="Vorschau des aufgenommenen Fotos" className="w-full max-h-[50dvh] object-contain rounded-2xl bg-black mb-3" />
          <div className="flex gap-2 mb-4">
            <Button variant="secondary" size="sm" icon={<RotateCcw size={16} />} onClick={() => camRef.current?.click()}>Neu aufnehmen</Button>
            <Button variant="ghost" size="sm" icon={<Trash2 size={16} />} onClick={discard}>Verwerfen</Button>
          </div>

          <div className="font-semibold mb-2">Wer ist auf dem Foto?</div>
          <div className="flex flex-wrap gap-2 mb-4">
            {people.map((p) => {
              const on = depicted.includes(p.id);
              const optOut = profiles.find((x) => x.id === p.profileId)?.settings.photoOptOut;
              return (
                <button key={p.id} onClick={() => setDepicted(on ? depicted.filter((x) => x !== p.id) : [...depicted, p.id])} className={cn('flex items-center gap-1.5 h-10 pl-1.5 pr-3 rounded-full border text-sm font-semibold', on ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2 text-muted')}>
                  <Avatar name={p.name} color={p.color} avatar={p.avatar} size={26} /> {p.name}{optOut ? ' 🙈' : ''}
                </button>
              );
            })}
          </div>

          {chosen.length > 0 && (
            <div className="rounded-2xl border border-line p-3 mb-4">
              <div className="flex items-center gap-2 font-semibold mb-1"><ShieldCheck size={18} className="text-emerald-300" /> Zustimmung</div>
              <p className="text-xs text-muted mb-3">Gespeichert wird nur, wenn alle Abgebildeten einverstanden sind.</p>
              <div className="grid gap-2">
                {states.map(([p, c]) => (
                  <div key={p.id} className="flex items-center gap-2">
                    <Avatar name={p.name} color={p.color} avatar={p.avatar} size={28} />
                    <span className="flex-1 text-sm font-semibold truncate">{p.name}</span>
                    {remoteAsk(p) ? (
                      requests[p.id] ? (
                        <span className={cn('text-sm', c === 'ja' ? 'text-emerald-300' : c === 'nein' ? 'text-rose-300' : 'text-muted')}>
                          {c === 'ja' ? '✅ einverstanden' : c === 'nein' ? '🚫 abgelehnt' : <span className="inline-flex items-center gap-1"><Loader2 size={14} className="animate-spin" /> wartet auf Handy</span>}
                        </span>
                      ) : (
                        <Button size="sm" variant="secondary" onClick={() => askRemote(p)}>Auf Handy fragen</Button>
                      )
                    ) : (
                      <div className="flex gap-1">
                        <button aria-label={`${p.name} ist einverstanden`} onClick={() => setLocalConsent((s) => ({ ...s, [p.id]: 'ja' }))} className={cn('h-9 px-3 rounded-xl border text-sm font-semibold flex items-center gap-1', c === 'ja' ? 'border-emerald-400 bg-emerald-400/15 text-emerald-200' : 'border-line bg-surface-2')}><Check size={15} /> Ja</button>
                        <button aria-label={`${p.name} ist nicht einverstanden`} onClick={() => setLocalConsent((s) => ({ ...s, [p.id]: 'nein' }))} className={cn('h-9 px-3 rounded-xl border text-sm font-semibold flex items-center gap-1', c === 'nein' ? 'border-rose-400 bg-rose-400/15 text-rose-200' : 'border-line bg-surface-2')}><X size={15} /> Nein</button>
                      </div>
                    )}
                  </div>
                ))}
              </div>
              {states.some(([p]) => remoteAsk(p) && !requests[p.id]) && (
                <Button size="sm" variant="ghost" className="mt-2" onClick={() => states.forEach(([p]) => remoteAsk(p) && !requests[p.id] && askRemote(p))}>Alle Handys fragen</Button>
              )}
            </div>
          )}

          {refused.length > 0 ? (
            <div className="rounded-2xl bg-rose-950/50 text-rose-100 p-3 mb-3 text-sm">
              {refused.join(', ')} {refused.length > 1 ? 'möchten' : 'möchte'} nicht auf diesem Foto gespeichert werden. Das ist völlig in Ordnung – das Foto wird verworfen.
              <Button block variant="secondary" className="mt-3" icon={<Trash2 size={16} />} onClick={discard}>Foto verwerfen</Button>
            </div>
          ) : (
            <Button size="lg" block icon={busy ? <Loader2 className="animate-spin" size={20} /> : <Save size={20} />} disabled={!allOk || busy} onClick={save}>
              {chosen.length === 0 ? 'Foto ohne Personen speichern' : allOk ? 'Foto speichern' : 'Warte auf Zustimmung …'}
            </Button>
          )}
        </div>
      )}
    </div>
  );
}
