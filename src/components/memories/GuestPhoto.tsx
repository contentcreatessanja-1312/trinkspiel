import { useEffect, useRef, useState } from 'react';
import { Camera, ImagePlus, Save, Trash2, Loader2 } from 'lucide-react';
import { Button } from '@/components/ui/Button';
import { Toggle } from '@/components/ui/Field';
import { toast } from '@/components/ui/Toast';
import { usePhotos } from '@/store/photos';
import { guestSharePhoto, useRoom } from '@/realtime/room';
import { blobToDataUrl, compressImage } from '@/lib/image';

/**
 * Foto auf dem eigenen Handy (Gast): wird immer nur lokal gespeichert.
 * Teilen mit dem Gastgeber-Album ist freiwillig und braucht die Zustimmung aller Abgebildeten.
 */
export function GuestPhoto({ challenge, onDone }: { challenge?: { title: string; text: string } | null; onDone: () => void }) {
  const room = useRoom();
  const ps = room.publicState;
  const addPhoto = usePhotos((s) => s.add);
  const camRef = useRef<HTMLInputElement>(null);
  const galRef = useRef<HTMLInputElement>(null);
  const [file, setFile] = useState<File | null>(null);
  const [preview, setPreview] = useState<string | null>(null);
  const [consent, setConsent] = useState(false);
  const [share, setShare] = useState(false);
  const [busy, setBusy] = useState(false);
  useEffect(() => () => { if (preview) URL.revokeObjectURL(preview); }, [preview]);
  const me = ps?.players.find((p) => p.id === room.guestId);

  const pick = (f?: File) => {
    if (!f) return;
    if (!f.type.startsWith('image/')) return toast('Bitte ein Foto auswählen.', 'error');
    if (preview) URL.revokeObjectURL(preview);
    setFile(f);
    setPreview(URL.createObjectURL(f));
  };

  const save = async () => {
    if (!file || !consent || busy) return;
    setBusy(true);
    try {
      await addPhoto({
        file,
        eveningId: ps?.sessionId,
        eveningName: ps?.groupName,
        challenge: challenge ? { ...challenge, kind: 'frei' } : undefined,
        profileIds: room.guestProfileId ? [room.guestProfileId] : [],
        names: me ? [me.name] : [],
        by: me?.name,
        consent: true,
      });
      if (share) {
        // Für die Übertragung stärker verkleinern
        let img = await compressImage(file, 960, 0.65);
        let url = await blobToDataUrl(img.blob);
        if (url.length > 440000) {
          img = await compressImage(file, 720, 0.55);
          url = await blobToDataUrl(img.blob);
        }
        const ok = await guestSharePhoto(url, challenge ?? undefined, true, Date.now());
        if (!ok) toast('Teilen fehlgeschlagen – das Foto ist aber auf deinem Handy gespeichert.', 'error');
      } else {
        toast('Foto auf deinem Handy gespeichert 📸');
      }
      onDone();
    } catch (e) {
      toast(e instanceof Error ? e.message : 'Foto konnte nicht gespeichert werden.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div>
      <input ref={camRef} type="file" accept="image/*" capture="environment" className="hidden" data-testid="guest-camera-input" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      <input ref={galRef} type="file" accept="image/*" className="hidden" onChange={(e) => { pick(e.target.files?.[0]); e.target.value = ''; }} />
      {!preview ? (
        <div className="grid gap-3">
          <Button size="lg" block icon={<Camera size={22} />} onClick={() => camRef.current?.click()}>Kamera öffnen</Button>
          <Button variant="secondary" block icon={<ImagePlus size={20} />} onClick={() => galRef.current?.click()}>Aus der Galerie wählen</Button>
        </div>
      ) : (
        <div className="grid gap-3">
          <img src={preview} alt="Vorschau" className="w-full max-h-[45dvh] object-contain rounded-2xl bg-black" />
          <Toggle checked={consent} onChange={setConsent} label="Alle Personen auf dem Foto sind einverstanden" hint="Ohne Zustimmung wird nichts gespeichert." />
          <Toggle checked={share} onChange={setShare} label="Auch ins gemeinsame Album des Gastgebers teilen" hint="Freiwillig. Sonst bleibt das Foto nur auf deinem Handy." />
          <div className="grid grid-cols-2 gap-2">
            <Button variant="ghost" icon={<Trash2 size={16} />} onClick={onDone}>Verwerfen</Button>
            <Button icon={busy ? <Loader2 size={18} className="animate-spin" /> : <Save size={18} />} disabled={!consent || busy} onClick={save}>Speichern</Button>
          </div>
        </div>
      )}
    </div>
  );
}
