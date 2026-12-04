import { useEffect, useRef, useState } from 'react';
import { Download, Upload, Lock, Unlock, Trash2, KeyRound } from 'lucide-react';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Toggle } from '@/components/ui/Field';
import { ConfirmDialog, Modal } from '@/components/ui/Modal';
import { toast } from '@/components/ui/Toast';
import { useGroups } from '@/store/groups';
import { usePhotos } from '@/store/photos';
import { useEvenings } from '@/store/evenings';
import { useProfiles } from '@/store/profiles';
import { createBackup, downloadJson, importBackup } from '@/lib/backup';
import { clearAllPhotos, requestPersistence } from '@/lib/photoDb';

/** Gruppen-PIN: schützt Fotos und Abende einer Gruppe auf gemeinsam genutzten Geräten. */
export function GroupSettings() {
  const { groups, unlocked, setPin, lock, rename, remove } = useGroups();
  const evenings = useEvenings((s) => s.evenings);
  const [pinFor, setPinFor] = useState<string | null>(null);
  const [pin, setPinValue] = useState('');
  const [del, setDel] = useState<string | null>(null);
  if (!groups.length) return null;
  return (
    <>
      <SectionTitle>Gruppen & Zugriffsschutz</SectionTitle>
      <Card className="grid gap-2">
        <p className="text-xs text-muted">Mit einer PIN sind Fotos, Abende und Statistiken einer Gruppe auf diesem Gerät nur nach Eingabe sichtbar – praktisch, wenn das Gerät auch von anderen Gruppen benutzt wird.</p>
        {groups.map((g) => {
          const isLocked = !!g.pinHash && !unlocked.includes(g.id);
          const count = evenings.filter((e) => e.groupId === g.id).length;
          return (
            <div key={g.id} className="rounded-2xl bg-surface-2 px-3 py-2">
              <div className="flex items-center gap-2 min-w-0">
                {g.pinHash ? <Lock size={16} className="text-amber-300 shrink-0" /> : <Unlock size={16} className="text-muted shrink-0" />}
                <input defaultValue={g.name} onBlur={(e) => rename(g.id, e.target.value)} className="flex-1 min-w-0 bg-transparent font-semibold outline-none" aria-label="Gruppenname" disabled={isLocked} />
                {!isLocked && count === 0 && <button className="text-muted hover:text-rose-300 shrink-0" aria-label="Gruppe entfernen" onClick={() => setDel(g.id)}><Trash2 size={16} /></button>}
              </div>
              <div className="flex flex-wrap items-center gap-x-4 gap-y-1 mt-1 pl-6 text-sm">
                <span className="text-xs text-muted">{count} {count === 1 ? 'Abend' : 'Abende'}{isLocked ? ' · gesperrt' : ''}</span>
                {!isLocked && <button className="text-[#c4b5fd] font-semibold" onClick={() => { setPinFor(g.id); setPinValue(''); }}>{g.pinHash ? 'PIN ändern' : 'PIN setzen'}</button>}
                {g.pinHash && !isLocked && <button className="text-muted" onClick={() => lock(g.id)}>Sperren</button>}
              </div>
            </div>
          );
        })}
      </Card>
      <Modal open={!!pinFor} onClose={() => setPinFor(null)} title="PIN für die Gruppe">
        <form className="grid gap-3" onSubmit={async (e) => {
          e.preventDefault();
          if (pin && !/^\d{4,8}$/.test(pin)) return toast('Die PIN muss aus 4–8 Ziffern bestehen.', 'error');
          await setPin(pinFor!, pin || null);
          toast(pin ? 'PIN gespeichert' : 'PIN entfernt');
          setPinFor(null);
        }}>
          <Input type="password" inputMode="numeric" value={pin} onChange={(e) => setPinValue(e.target.value)} placeholder="4–8 Ziffern (leer = PIN entfernen)" aria-label="Neue PIN" />
          <Button type="submit" block>Speichern</Button>
          <p className="text-xs text-muted">Die PIN wird nur als Prüfsumme gespeichert und kann nicht angezeigt oder wiederhergestellt werden – merkt sie euch gut.</p>
        </form>
      </Modal>
      <ConfirmDialog open={!!del} onClose={() => setDel(null)} title="Gruppe entfernen?" text="Die Gruppe hat keine gespeicherten Abende." onConfirm={() => del && remove(del)} />
    </>
  );
}

export function DataSettings() {
  const photos = usePhotos((s) => s.metas);
  const evenings = useEvenings((s) => s.evenings.length);
  const profiles = useProfiles((s) => s.profiles.length);
  const fileRef = useRef<HTMLInputElement>(null);
  const [withPhotos, setWithPhotos] = useState(true);
  const [busy, setBusy] = useState(false);
  const [persisted, setPersisted] = useState<boolean | null>(null);
  const [usage, setUsage] = useState<string | null>(null);
  const [wipe, setWipe] = useState(false);
  const [confirmText, setConfirmText] = useState('');

  useEffect(() => {
    void navigator.storage?.persisted?.().then(setPersisted).catch(() => setPersisted(null));
    void navigator.storage?.estimate?.().then((e) => e.usage !== undefined && setUsage(`${(e.usage / 1048576).toFixed(1).replace('.', ',')} MB belegt`)).catch(() => undefined);
  }, [photos.length]);

  return (
    <>
      <SectionTitle>Datensicherung</SectionTitle>
      <Card className="grid gap-3">
        <p className="text-sm text-muted">Alles wird dauerhaft auf diesem Gerät gespeichert: {profiles} Profile, {evenings} Spieleabende, {photos.length} Fotos{usage ? ` · ${usage}` : ''}.</p>
        <p className="text-sm">
          Speicherschutz: {persisted ? <b className="text-emerald-300">aktiv – der Browser löscht nichts automatisch</b> : <b className="text-amber-200">nicht bestätigt</b>}
          {!persisted && <button className="ml-2 text-[#c4b5fd] font-semibold" onClick={async () => setPersisted(await requestPersistence())}>Anfragen</button>}
        </p>
        <Toggle checked={withPhotos} onChange={setWithPhotos} label="Fotos in die Sicherung aufnehmen" hint="Größere Datei, aber vollständig." />
        <div className="grid sm:grid-cols-2 gap-2">
          <Button icon={<Download size={18} />} disabled={busy} onClick={async () => {
            setBusy(true);
            try {
              const b = await createBackup(withPhotos);
              downloadJson(b, `PartyTime-Sicherung-${new Date().toISOString().slice(0, 10)}.json`);
              toast('Sicherung erstellt');
            } catch (e) {
              toast(e instanceof Error ? e.message : 'Sicherung fehlgeschlagen.', 'error');
            } finally {
              setBusy(false);
            }
          }}>Sicherung herunterladen</Button>
          <Button variant="secondary" icon={<Upload size={18} />} disabled={busy} onClick={() => fileRef.current?.click()}>Sicherung einspielen</Button>
        </div>
        <input ref={fileRef} type="file" accept="application/json,.json" className="hidden" data-testid="backup-input" onChange={async (e) => {
          const f = e.target.files?.[0];
          e.target.value = '';
          if (!f) return;
          setBusy(true);
          try {
            const r = await importBackup(JSON.parse(await f.text()));
            toast(`Wiederhergestellt: ${r.profiles} Profile, ${r.evenings} Abende, ${r.photos} Fotos, ${r.custom} eigene Inhalte. Vorhandenes blieb unverändert.`);
          } catch (err) {
            toast(err instanceof Error ? err.message : 'Die Datei konnte nicht gelesen werden.', 'error');
          } finally {
            setBusy(false);
          }
        }} />
        <p className="text-xs text-muted flex gap-1.5"><KeyRound size={14} className="shrink-0 mt-0.5" /> Die Sicherung enthält die Profilschlüssel. Bewahre sie wie ein Passwort auf und teile sie nicht.</p>
      </Card>

      <SectionTitle>Alle Daten löschen</SectionTitle>
      <Card>
        <p className="text-sm text-muted mb-3">Löscht Profile, Spieleabende, Fotos, Musikwünsche, eigene Inhalte und Einstellungen von diesem Gerät. Erstelle vorher eine Sicherung.</p>
        <Button variant="danger" icon={<Trash2 size={18} />} onClick={() => { setConfirmText(''); setWipe(true); }}>Alle Daten löschen …</Button>
      </Card>
      <Modal open={wipe} onClose={() => setWipe(false)} title="Wirklich alles löschen?">
        <p className="text-muted mb-3">Das kann nicht rückgängig gemacht werden. Tippe <b className="text-ink">LÖSCHEN</b> zur Bestätigung.</p>
        <Input value={confirmText} onChange={(e) => setConfirmText(e.target.value)} aria-label="Bestätigung" placeholder="LÖSCHEN" />
        <Button variant="danger" block className="mt-3" disabled={confirmText.trim().toUpperCase() !== 'LÖSCHEN'} onClick={async () => {
          try {
            await clearAllPhotos();
          } catch {
            /* kein Fotospeicher */
          }
          try {
            Object.keys(localStorage).filter((k) => k.startsWith('pz-')).forEach((k) => localStorage.removeItem(k));
            Object.keys(sessionStorage).filter((k) => k.startsWith('pz-')).forEach((k) => sessionStorage.removeItem(k));
          } catch {
            /* */
          }
          window.location.reload();
        }}>Endgültig alles löschen</Button>
      </Modal>
    </>
  );
}
