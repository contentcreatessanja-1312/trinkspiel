import { useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import { Users, Smartphone, Shuffle, Trash2, Play, X, UserCheck } from 'lucide-react';
import { PageHeader } from '@/components/Layout';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input, Label, Segmented, Stepper, Toggle } from '@/components/ui/Field';
import { ConfirmDialog } from '@/components/ui/Modal';
import { useSettings } from '@/store/settings';
import { useSession, makePlayer, MAX_PLAYERS, MIN_PLAYERS } from '@/store/session';
import { allGames, getGame } from '@/games/lookup';
import { CATEGORIES, type CategoryId } from '@/games/types';
import { sample } from '@/lib/random';
import { roomCode } from '@/lib/id';
import { startHosting, stopHosting } from '@/realtime/room';
import { onlineConfigured } from '@/realtime/transport';
import type { Difficulty, SessionMode } from '@/types';
import { cn } from '@/lib/cn';
import { Avatar } from '@/components/Avatar';
import { useProfiles, profileLabel } from '@/store/profiles';
import { useGroups } from '@/store/groups';

/** null = neues Profil anlegen · 'gast' = ohne Profil · sonst Profil-ID */
type RowLink = string | null;

export default function Setup() {
  const nav = useNavigate();
  const [params] = useSearchParams();
  const settings = useSettings();
  const existing = useSession((s) => s.session);
  const startSession = useSession((s) => s.startSession);
  const endSession = useSession((s) => s.endSession);
  const preselect = params.get('spiel');

  const [groupName, setGroupName] = useState('');
  const [mode, setMode] = useState<SessionMode>('shared');
  const profiles = useProfiles((s) => s.profiles);
  const createProfile = useProfiles((s) => s.create);
  const groups = useGroups((s) => s.groups);
  const ensureGroup = useGroups((s) => s.ensure);
  const ownProfiles = profiles.filter((p) => p.secret);
  const me = ownProfiles.find((p) => p.isMe);
  const [names, setNames] = useState<string[]>(() => Array.from({ length: settings.defaultPlayers }, (_, i) => (i === 0 && me ? me.name : '')));
  const [links, setLinks] = useState<RowLink[]>(() => Array.from({ length: settings.defaultPlayers }, (_, i) => (i === 0 && me ? me.id : null)));
  const [saveProfiles, setSaveProfiles] = useState(true);
  const [cat, setCat] = useState<CategoryId | 'alle'>('alle');
  const [selected, setSelected] = useState<string[]>(preselect && getGame(preselect) ? [preselect] : []);
  const [difficulty, setDifficulty] = useState<Difficulty>('mittel');
  const [timeLimit, setTimeLimit] = useState(0);
  const [scoring, setScoring] = useState(settings.scoringDefault);
  const [error, setError] = useState<string | null>(null);
  const [confirmReplace, setConfirmReplace] = useState(false);

  const minNames = mode === 'multi' ? 1 : MIN_PLAYERS;
  const games = useMemo(() => allGames().filter((g) => cat === 'alle' || g.category === cat), [cat]);

  const setCount = (n: number) => {
    setNames((prev) => (n > prev.length ? [...prev, ...Array(n - prev.length).fill('')] : prev.slice(0, n)));
    setLinks((prev) => (n > prev.length ? [...prev, ...Array(n - prev.length).fill(null)] : prev.slice(0, n)));
  };
  const usedIds = links.filter((l): l is string => !!l && l !== 'gast');
  const pickProfile = (id: string) => {
    const p = profiles.find((x) => x.id === id);
    if (!p || usedIds.includes(id)) return;
    const idx = names.findIndex((n, i) => !n.trim() && links[i] === null);
    if (idx >= 0) {
      setNames(names.map((n, i) => (i === idx ? p.name : n)));
      setLinks(links.map((l, i) => (i === idx ? p.id : l)));
    } else if (names.length < MAX_PLAYERS) {
      setNames([...names, p.name]);
      setLinks([...links, p.id]);
    }
  };
  const setRowName = (i: number, v: string) => {
    setNames(names.map((x, j) => (j === i ? v : x)));
    // Wer den Namen ändert, löst die Profil-Verknüpfung – ein Name allein übernimmt nie ein Profil
    if (links[i] && links[i] !== 'gast') setLinks(links.map((l, j) => (j === i ? null : l)));
  };
  const removeRow = (i: number) => {
    setNames(names.filter((_, j) => j !== i));
    setLinks(links.filter((_, j) => j !== i));
  };

  const validate = (): string | null => {
    const filled = mode === 'multi' ? names.map((n) => n.trim()).filter(Boolean) : names.map((n, i) => n.trim() || `Spieler ${i + 1}`);
    if (mode === 'multi' && !names[0]?.trim()) return 'Bitte gib deinen Namen als Gastgeber ein.';
    const lower = filled.map((n) => n.toLowerCase());
    if (new Set(lower).size !== lower.length) return 'Zwei Personen heißen gleich – bitte für heute unterscheiden (z. B. „Max K.“ und „Max B.“). Ihre Profile bleiben trotzdem getrennt.';
    if (filled.length < minNames) return `Mindestens ${minNames} Personen.`;
    return null;
  };

  const start = async () => {
    const err = validate();
    if (err) return setError(err);
    const rows = names
      .map((n, i) => ({ name: n.trim(), link: links[i] ?? null }))
      .filter((r) => (mode === 'multi' ? !!r.name : true))
      .map((r, i) => ({ ...r, name: r.name || `Spieler ${i + 1}` }));
    const players = rows.map((r, i) => {
      const extra = mode === 'multi' && i === 0 ? { isHost: true } : {};
      if (r.link && r.link !== 'gast') {
        const p = profiles.find((x) => x.id === r.link);
        if (p) return makePlayer(p.name, i, { ...extra, profileId: p.id, avatar: p.avatar, color: p.color });
      }
      // Platzhalter „Spieler N“ und Gäste bekommen kein Profil
      const placeholder = !names[i]?.trim();
      if (r.link === 'gast' || !saveProfiles || placeholder) return makePlayer(r.name, i, extra);
      const p = createProfile(r.name);
      return makePlayer(p.name, i, { ...extra, profileId: p.id, color: p.color });
    });
    const group = ensureGroup(groupName.trim() || 'Unsere Runde');
    const playlist = selected.length ? selected : sample(games, 5).map((g) => g.id);
    const code = mode === 'multi' ? roomCode() : undefined;
    startSession({ groupName: group.name, groupId: group.id, mode, players, scoringEnabled: scoring, difficulty, timeLimitMin: timeLimit, playlist, roomCode: code });
    if (code) {
      await startHosting(code);
      nav('/runde');
    } else {
      nav(`/runde/spiel/${playlist[0]}`);
    }
  };

  const onStart = () => (existing ? setConfirmReplace(true) : void start());

  return (
    <div>
      <PageHeader title={<span>👑 Spielrunde erstellen</span>} back />
      <div className="grid gap-4">
        <Card>
          <Label>Gruppenname</Label>
          <Input placeholder="z. B. Unsere Spielerunde" value={groupName} maxLength={40} onChange={(e) => setGroupName(e.target.value)} list="pz-groups" />
          <datalist id="pz-groups">{groups.map((g) => <option key={g.id} value={g.name} />)}</datalist>
          {groups.length > 0 && (
            <div className="flex flex-wrap gap-2 mt-2">
              {groups.slice(-6).map((g) => (
                <button key={g.id} type="button" onClick={() => setGroupName(g.name)} className={cn('h-8 px-3 rounded-full border text-sm', groupName.trim().toLowerCase() === g.name.toLowerCase() ? 'border-neon-cyan bg-neon-cyan/15' : 'border-line bg-surface-2 text-muted')}>{g.name}</button>
              ))}
            </div>
          )}
          <p className="text-xs text-muted mt-2">Gleicher Gruppenname = gleiche Erinnerungs-Sammlung und Statistik.</p>
        </Card>

        <Card>
          <Label>Spielmodus</Label>
          <div className="grid grid-cols-2 gap-3">
            {([
              { v: 'shared', icon: Users, t: 'Gemeinschaftsgerät', s: 'Alle zusammen an einem Gerät' },
              { v: 'multi', icon: Smartphone, t: 'Mehrere Handys', s: 'Jeder mit eigenem Gerät' },
            ] as const).map((o) => (
              <button key={o.v} onClick={() => setMode(o.v)} className={cn('rounded-2xl border p-4 text-center transition', mode === o.v ? 'border-[#60a5fa] bg-[#1e3a8a]/40 glow-cyan' : 'border-line bg-surface-2')}>
                <o.icon className="mx-auto mb-2" size={30} />
                <div className="font-bold text-sm">{o.t}</div>
                <div className="text-xs text-muted">{o.s}</div>
              </button>
            ))}
          </div>
          {mode === 'multi' && (
            <p className={cn('text-xs mt-3 rounded-xl p-3', onlineConfigured() ? 'bg-emerald-950/50 text-emerald-100' : 'bg-amber-950/50 text-amber-100')}>
              {onlineConfigured()
                ? 'Verbindung über das Internet aktiv: Mitspieler treten per Code oder QR-Code mit ihren Handys bei.'
                : 'Probemodus: Ohne Verbindungsserver funktioniert der Beitritt nur in weiteren Fenstern dieses Browsers (zum Ausprobieren). Für echte Handys muss Supabase eingerichtet werden – siehe README.'}
            </p>
          )}
        </Card>

        <Card>
          <div className="flex items-center justify-between mb-3">
            <Label hint={mode === 'multi' ? 'Du bist Gastgeber. Weitere Personen treten mit ihren Handys bei – oder du trägst Personen ohne Handy hier ein.' : undefined}>{mode === 'multi' ? 'Personen an diesem Gerät' : 'Anzahl Spieler'}</Label>
            <Stepper value={names.length} min={minNames} max={MAX_PLAYERS} onChange={setCount} />
          </div>
          {ownProfiles.length > 0 && (
            <div className="mb-3">
              <div className="text-xs text-muted mb-1.5">Gespeicherte Profile antippen:</div>
              <div className="flex gap-2 overflow-x-auto pb-1 -mx-1 px-1">
                {ownProfiles.map((p) => {
                  const used = usedIds.includes(p.id);
                  return (
                    <button key={p.id} type="button" disabled={used} onClick={() => pickProfile(p.id)} className={cn('flex items-center gap-1.5 h-10 pl-1 pr-3 rounded-full border text-sm font-semibold shrink-0', used ? 'border-neon-cyan/50 bg-neon-cyan/10 opacity-60' : 'border-line bg-surface-2 hover:border-neon-violet')}>
                      <Avatar name={p.name} color={p.color} avatar={p.avatar} size={28} /> {profileLabel(p, profiles)}{used && ' ✓'}
                    </button>
                  );
                })}
              </div>
            </div>
          )}
          <div className="grid gap-2">
            {names.map((n, i) => {
              const link = links[i] ?? null;
              const linked = link && link !== 'gast' ? profiles.find((p) => p.id === link) : undefined;
              return (
                <div key={i} className="flex gap-2 items-center">
                  {linked ? (
                    <div className="flex-1 h-12 rounded-2xl bg-surface-2 border border-neon-cyan/50 flex items-center gap-2 px-2">
                      <Avatar name={linked.name} color={linked.color} avatar={linked.avatar} size={32} />
                      <span className="flex-1 font-semibold truncate">{linked.name}</span>
                      <span className="text-xs text-neon-cyan flex items-center gap-1"><UserCheck size={14} /> Profil</span>
                      <button type="button" className="p-1 text-muted" aria-label="Profil-Verknüpfung lösen" onClick={() => { setLinks(links.map((l, j) => (j === i ? null : l))); setNames(names.map((x, j) => (j === i ? '' : x))); }}><X size={16} /></button>
                    </div>
                  ) : (
                    <>
                      <Input placeholder={mode === 'multi' && i === 0 ? 'Dein Name (Gastgeber)' : `Spieler ${i + 1}`} value={n} maxLength={24} onChange={(e) => setRowName(i, e.target.value)} />
                      <button type="button" onClick={() => setLinks(links.map((l, j) => (j === i ? (l === 'gast' ? null : 'gast') : l)))} className={cn('h-12 px-3 shrink-0 rounded-2xl border text-xs font-semibold', link === 'gast' ? 'border-amber-400/60 bg-amber-400/10 text-amber-100' : 'border-line bg-surface-2 text-muted')} aria-pressed={link === 'gast'} title="Gäste werden nicht als Profil gespeichert">Gast</button>
                    </>
                  )}
                  {names.length > minNames && (
                    <button className="w-12 h-12 shrink-0 rounded-2xl bg-surface-2 border border-line flex items-center justify-center text-muted" onClick={() => removeRow(i)} aria-label="Spieler entfernen"><Trash2 size={18} /></button>
                  )}
                </div>
              );
            })}
          </div>
          <div className="mt-3"><Toggle checked={saveProfiles} onChange={setSaveProfiles} label="Neue Namen als Profil speichern" hint="Beim nächsten Abend einfach antippen. Gleiche Namen bekommen getrennte Profile – „Gast“ speichert nichts." /></div>
        </Card>

        <Card>
          <Label hint="Ohne Auswahl wählt die App 5 zufällige Spiele.">Spiele auswählen</Label>
          <select value={cat} onChange={(e) => setCat(e.target.value as CategoryId | 'alle')} className="w-full h-12 rounded-2xl bg-surface-2 border border-line px-4 mb-3">
            <option value="alle">Alle Kategorien</option>
            {CATEGORIES.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
          </select>
          <div className="flex gap-2 mb-3">
            <Button variant="secondary" size="sm" icon={<Shuffle size={16} />} onClick={() => setSelected(sample(games, Math.min(5, games.length)).map((g) => g.id))}>5 zufällige</Button>
            {selected.length > 0 && <Button variant="ghost" size="sm" onClick={() => setSelected([])}>Auswahl leeren ({selected.length})</Button>}
          </div>
          <div className="grid sm:grid-cols-2 gap-2 max-h-80 overflow-y-auto pr-1">
            {games.map((g) => {
              const i = selected.indexOf(g.id);
              return (
                <button key={g.id} onClick={() => setSelected(i >= 0 ? selected.filter((x) => x !== g.id) : [...selected, g.id])} className={cn('flex items-center gap-2 rounded-2xl border px-3 py-2 text-left text-sm', i >= 0 ? 'border-[#60a5fa] bg-[#1e3a8a]/40' : 'border-line bg-surface-2')}>
                  <span className="text-xl">{g.emoji}</span>
                  <span className="flex-1 font-semibold">{g.name}</span>
                  {i >= 0 && <span className="w-6 h-6 rounded-full bg-[#3b82f6] text-xs font-black flex items-center justify-center">{i + 1}</span>}
                </button>
              );
            })}
          </div>
        </Card>

        <Card className="grid gap-2">
          <Label>Schwierigkeitsgrad</Label>
          <Segmented value={difficulty} onChange={setDifficulty} options={[{ value: 'leicht', label: 'Leicht' }, { value: 'mittel', label: 'Mittel' }, { value: 'hart', label: 'Hart' }]} />
          <div className="flex items-center justify-between pt-3">
            <span>
              <span className="block font-medium">Spielzeit (optional)</span>
              <span className="block text-xs text-muted">0 = ohne Zeitlimit</span>
            </span>
            <Stepper value={timeLimit} min={0} max={240} step={15} suffix=" Min" onChange={setTimeLimit} />
          </div>
          <Toggle checked={scoring} onChange={setScoring} label="Punktewertung" hint="Punkte sammeln und am Ende eine Siegerehrung." />
        </Card>

        {error && <p className="text-rose-300 text-center font-semibold" role="alert">{error}</p>}
        <Button size="xl" block icon={<Play size={22} />} onClick={onStart}>Runde starten</Button>
      </div>
      <ConfirmDialog open={confirmReplace} onClose={() => setConfirmReplace(false)} title="Laufende Runde beenden?" text={`„${existing?.groupName}“ wird beendet und archiviert.`} confirmLabel="Neue Runde starten" onConfirm={() => { stopHosting(); endSession(); void start(); }} />
    </div>
  );
}
