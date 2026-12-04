import { useState } from 'react';
import { Trash2, Plus } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Segmented, Stepper, Toggle } from '@/components/ui/Field';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useSettings, type DrinkMode, type AnswerMode, type Theme } from '@/store/settings';
import { useCustom, CUSTOM_KEYS, type CustomKey } from '@/store/custom';
import { storageIsPersistent } from '@/lib/storage';
import { onlineConfigured } from '@/realtime/transport';
import { toast } from '@/components/ui/Toast';
import { haptic } from '@/lib/haptics';
import { playSound } from '@/lib/sound';
import { DataSettings, GroupSettings } from '@/components/settings/DataSettings';

export default function Settings() {
  const s = useSettings();
  const custom = useCustom();
  const [key, setKey] = useState<CustomKey>('wwe');
  const [text, setText] = useState('');
  const [reset, setReset] = useState(false);

  return (
    <div>
      <PageHeader title="⚙️ Einstellungen" />

      <Card className="divide-y divide-line">
        <div className="py-3">
          <div className="font-medium mb-2">Darstellung</div>
          <Segmented<Theme> value={s.theme} onChange={(v) => s.set({ theme: v })} options={[{ value: 'dark', label: 'Dunkel' }, { value: 'darker', label: 'OLED-Schwarz' }, { value: 'light', label: 'Hell' }]} />
        </div>
        <div className="py-3 flex items-center justify-between">
          <span className="font-medium">Sprache</span>
          <span className="text-muted">Deutsch</span>
        </div>
        <Toggle checked={s.sound} onChange={(v) => s.set({ sound: v })} label="Ton aktivieren" />
        <Toggle checked={s.gameSounds} onChange={(v) => { s.set({ gameSounds: v }); if (v) setTimeout(() => playSound('success'), 50); }} label="Spieltöne" hint="Ticken beim Herunterzählen, Erfolgs- und Alarmtöne" />
        <Toggle checked={s.haptics} onChange={(v) => { s.set({ haptics: v }); if (v) haptic('success'); }} label="Vibration" hint="Kurzes Rütteln bei Tipps, Erfolg und Alarm" />
        <Toggle checked={s.animations} onChange={(v) => s.set({ animations: v })} label="Animationen" />
      </Card>

      <SectionTitle>Spiel</SectionTitle>
      <Card className="divide-y divide-line">
        <Row label="Herunterzählen" hint="3-2-1 vor Zügen (0 = aus)"><Stepper value={s.countdownSec} min={0} max={10} suffix=" s" onChange={(v) => s.set({ countdownSec: v })} /></Row>
        <Row label="Standard-Spielzeit pro Zug"><Stepper value={s.defaultTurnSec} min={15} max={300} step={15} suffix=" s" onChange={(v) => s.set({ defaultTurnSec: v })} /></Row>
        <Row label="Standard-Spieleranzahl"><Stepper value={s.defaultPlayers} min={2} max={20} onChange={(v) => s.set({ defaultPlayers: v })} /></Row>
        <div className="py-3">
          <div className="font-medium">Antworten</div>
          <div className="text-xs text-muted mb-2">„Am Handy“: Antwortblätter, Tipps und Abstimmungen in der App – kein Papier und Stift nötig. Bei schnellen Spielen gilt das, sobald jeder sein eigenes Handy hat. In jedem Spiel umstellbar.</div>
          <Segmented<AnswerMode> value={s.answerMode ?? 'handy'} onChange={(v) => s.set({ answerMode: v })} options={[{ value: 'handy', label: '📱 Am Handy' }, { value: 'laut', label: '🗣️ Laut / Papier' }]} />
        </div>
        <Toggle checked={s.scoringDefault} onChange={(v) => s.set({ scoringDefault: v })} label="Punktewertung standardmäßig an" />
        <Toggle checked={s.hideSensitive} onChange={(v) => s.set({ hideSensitive: v })} label="Sensible Fragen standardmäßig ausblenden" />
        <Toggle checked={s.musicNotifications} onChange={(v) => s.set({ musicNotifications: v })} label="Musikwunsch-Benachrichtigungen" hint="Hinweis, wenn ein neuer Wunsch eingeht" />
      </Card>

      <SectionTitle>Verantwortungsvoll feiern</SectionTitle>
      <Card className="divide-y divide-line">
        <div className="py-3">
          <div className="font-medium">Trink-Hinweise</div>
          <div className="text-xs text-muted mb-2">Immer freiwillig – niemand wird zum Trinken aufgefordert. Bei Unwohlsein im Stimmungscheck werden Hinweise automatisch pausiert.</div>
          <Segmented<DrinkMode> value={s.drinkMode} onChange={(v) => s.set({ drinkMode: v })} options={[{ value: 'aus', label: 'Aus' }, { value: 'alkoholfrei', label: 'Alkoholfrei' }, { value: 'optional', label: 'Optional' }]} />
        </div>
        <Toggle checked={s.moodChecks} onChange={(v) => s.set({ moodChecks: v })} label="Stimmungsabfragen" hint="Freiwillige, anonyme Abfrage während einer Runde" />
        {s.moodChecks && <Row label="Abfrageintervall"><Stepper value={s.moodIntervalMin} min={15} max={180} step={15} suffix=" Min" onChange={(v) => s.set({ moodIntervalMin: v })} /></Row>}
      </Card>

      <SectionTitle>Foto-Aufgaben & Überraschungen</SectionTitle>
      <Card className="divide-y divide-line">
        <Toggle checked={s.photoChallenges} onChange={(v) => s.set({ photoChallenges: v })} label="Foto-Aufgaben vorschlagen" hint="Dezent, freiwillig, jederzeit überspringbar. Pausiert automatisch, wenn sich jemand nicht wohlfühlt." />
        {s.photoChallenges && <Row label="Höchstens alle"><Stepper value={s.photoIntervalMin} min={15} max={180} step={5} suffix=" Min" onChange={(v) => s.set({ photoIntervalMin: v })} /></Row>}
        <Toggle checked={s.surpriseMode} onChange={(v) => s.set({ surpriseMode: v })} label="Überraschungsmodus" hint="Spontane Mini-Spiele, Duelle, Blitz-Quiz, Gruppenaktionen – ohne Wiederholungen." />
        {s.surpriseMode && <Row label="Höchstens alle"><Stepper value={s.surpriseIntervalMin} min={10} max={120} step={5} suffix=" Min" onChange={(v) => s.set({ surpriseIntervalMin: v })} /></Row>}
      </Card>

      <SectionTitle>Eigene Kategorien, Fragen & Aufgaben</SectionTitle>
      <Card>
        <select value={key} onChange={(e) => setKey(e.target.value as CustomKey)} className="w-full h-12 rounded-2xl bg-surface-2 border border-line px-4 mb-3">
          {(Object.keys(CUSTOM_KEYS) as CustomKey[]).map((k) => <option key={k} value={k}>{CUSTOM_KEYS[k]} ({custom.items[k]?.length ?? 0})</option>)}
        </select>
        <form className="flex gap-2 mb-3" onSubmit={(e) => { e.preventDefault(); if (custom.add(key, text)) { setText(''); toast('Hinzugefügt'); } else toast('Leer oder schon vorhanden.', 'error'); }}>
          <Input value={text} onChange={(e) => setText(e.target.value)} placeholder="Neuer Eintrag …" maxLength={200} />
          <Button type="submit" icon={<Plus size={18} />} disabled={!text.trim()}>Hinzufügen</Button>
        </form>
        <div className="grid gap-1">
          {(custom.items[key] ?? []).map((t) => (
            <div key={t} className="flex items-center gap-2 rounded-xl bg-surface-2 px-3 py-2 text-sm">
              <span className="flex-1">{t}</span>
              <button onClick={() => custom.remove(key, t)} className="text-muted hover:text-rose-300" aria-label="Löschen"><Trash2 size={16} /></button>
            </div>
          ))}
          {(custom.items[key] ?? []).length === 0 && <p className="text-sm text-muted">Noch keine eigenen Einträge. Sie werden automatisch in die passenden Spiele gemischt.</p>}
        </div>
      </Card>

      <GroupSettings />
      <DataSettings />

      <SectionTitle>System</SectionTitle>
      <Card className="text-sm grid gap-2">
        <p>Speicherung: {storageIsPersistent ? <b className="text-emerald-300">dauerhaft auf diesem Gerät</b> : <b className="text-amber-200">nur bis zum Schließen (Speicher blockiert)</b>}</p>
        <p>Mehrgeräte-Modus: {onlineConfigured() ? <b className="text-emerald-300">Über das Internet (Supabase)</b> : <b className="text-amber-200">Probemodus – nur Fenster in diesem Browser</b>}</p>
        <div className="flex flex-wrap gap-2 mt-2">
          <Button variant="secondary" size="sm" onClick={() => setReset(true)}>Einstellungen zurücksetzen</Button>

        </div>
        <p className="text-xs text-muted mt-2">PartyTime ist für Erwachsene. Bitte feiert verantwortungsvoll – niemand muss trinken, und jede Person kann jederzeit aussteigen.</p>
      </Card>

      <ConfirmDialog open={reset} onClose={() => setReset(false)} title="Einstellungen zurücksetzen?" onConfirm={() => { s.reset(); toast('Zurückgesetzt'); }} />

    </div>
  );
}

function Row({ label, hint, children }: { label: string; hint?: string; children: React.ReactNode }) {
  return (
    <div className="py-3 flex items-center justify-between gap-3">
      <span><span className="block font-medium">{label}</span>{hint && <span className="block text-xs text-muted">{hint}</span>}</span>
      {children}
    </div>
  );
}
