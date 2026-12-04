import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { PageHeader } from '@/components/Layout';
import { Card, SectionTitle } from '@/components/ui/Card';
import { Segmented } from '@/components/ui/Field';
import { Avatar } from '@/components/Avatar';
import { useEvenings } from '@/store/evenings';
import { usePhotos } from '@/store/photos';
import { useGroups } from '@/store/groups';
import { useProfiles } from '@/store/profiles';
import { achievements, groupReview, profileStats } from '@/lib/stats';

type Range = 'alle' | 'jahr' | '30';

export default function Stats() {
  const evenings = useEvenings((s) => s.evenings);
  const { metas, loaded, load } = usePhotos();
  const groups = useGroups((s) => s.groups);
  const unlocked = useGroups((s) => s.unlocked);
  const profiles = useProfiles((s) => s.profiles);
  const [group, setGroup] = useState('alle');
  const [range, setRange] = useState<Range>('alle');
  useEffect(() => { if (!loaded) void load(); }, [loaded, load]);

  const visibleGroup = (gid?: string) => {
    const g = gid ? groups.find((x) => x.id === gid) : undefined;
    return !g?.pinHash || unlocked.includes(g.id);
  };

  const filtered = useMemo(() => {
    const from = range === 'jahr' ? new Date(new Date().getFullYear(), 0, 1).getTime() : range === '30' ? Date.now() - 30 * 86400000 : 0;
    return evenings.filter((e) => e.startedAt >= from && (group === 'alle' || e.groupId === group) && visibleGroup(e.groupId));
  }, [evenings, range, group, groups, unlocked]); // eslint-disable-line
  const ids = new Set(filtered.map((e) => e.id));
  const photos = metas.filter((m) => m.eveningId && ids.has(m.eveningId));
  const review = groupReview(filtered, photos);

  // Profile alphabetisch – bewusst keine Rangliste
  const people = profiles
    .map((p) => ({ p, st: profileStats(p.id, filtered, photos) }))
    .filter((x) => x.st.evenings > 0)
    .sort((a, b) => a.p.name.localeCompare(b.p.name, 'de'));

  return (
    <div>
      <PageHeader title="📊 Statistiken & Rückblick" sub="Was ihr gemeinsam erlebt habt – nur positive Auszeichnungen." />
      <div className="grid gap-2 mb-5">
        {groups.length > 1 && (
          <select value={group} onChange={(e) => setGroup(e.target.value)} className="w-full h-11 rounded-2xl bg-surface-2 border border-line px-4" aria-label="Gruppe">
            <option value="alle">Alle Gruppen</option>
            {groups.map((g) => <option key={g.id} value={g.id}>{g.pinHash && !unlocked.includes(g.id) ? '🔒 ' : ''}{g.name}</option>)}
          </select>
        )}
        <Segmented<Range> value={range} onChange={setRange} options={[{ value: 'alle', label: 'Gesamt' }, { value: 'jahr', label: 'Dieses Jahr' }, { value: '30', label: '30 Tage' }]} />
      </div>

      {filtered.length === 0 ? (
        <Card className="text-center py-10">
          <div className="text-5xl mb-2">📊</div>
          <p className="font-semibold">Noch keine Daten in diesem Zeitraum</p>
          <p className="text-sm text-muted mt-1">Statistiken entstehen automatisch, sobald ihr Spieleabende beendet.</p>
        </Card>
      ) : (
        <>
          <div className="grid grid-cols-2 sm:grid-cols-4 gap-2 mb-6">
            {[['🎉', review.evenings, 'Spieleabende'], ['🎲', review.games, 'Spiele gespielt'], ['📸', review.photos, 'Erinnerungsfotos'], ['⏱️', review.hours, 'Stunden zusammen']].map(([e, v, l]) => (
              <div key={String(l)} className="rounded-2xl bg-surface border border-line p-3 text-center">
                <div className="text-xl">{e}</div>
                <div className="text-2xl font-black tabular-nums">{String(v).replace('.', ',')}</div>
                <div className="text-xs text-muted">{l}</div>
              </div>
            ))}
          </div>

          {review.honors.length > 0 && (
            <>
              <SectionTitle>Ehrenhalle</SectionTitle>
              <div className="grid sm:grid-cols-2 gap-2 mb-6">
                {review.honors.map((h) => (
                  <Card key={h.title} className="flex items-center gap-3 py-3">
                    <span className="text-3xl">{h.emoji}</span>
                    <div><div className="text-xs text-muted">{h.title}</div><div className="font-black">{h.name}</div><div className="text-xs text-muted">{h.detail}</div></div>
                  </Card>
                ))}
              </div>
            </>
          )}

          {review.topGames.length > 0 && (
            <>
              <SectionTitle>Eure Lieblingsspiele</SectionTitle>
              <Card className="grid gap-2 mb-6">
                {review.topGames.map((g) => (
                  <Link key={g.gameId} to={`/spiele/${g.gameId}`} className="flex items-center gap-3">
                    <span className="text-2xl">{g.emoji}</span>
                    <span className="flex-1 font-semibold">{g.name}</span>
                    <span className="text-sm text-muted">{g.count}×</span>
                  </Link>
                ))}
              </Card>
            </>
          )}

          {people.length > 0 && (
            <>
              <SectionTitle>Spieler:innen</SectionTitle>
              <div className="grid gap-2">
                {people.map(({ p, st }) => {
                  const best = achievements(st).filter((a) => a.tier > 0).sort((a, b) => b.tier - a.tier).slice(0, 3);
                  return (
                    <Link key={p.id} to={`/profile/${p.id}`} className="flex items-center gap-3 rounded-2xl border border-line bg-surface px-4 py-3 hover:border-neon-violet">
                      <Avatar name={p.name} color={p.color} avatar={p.avatar} size={40} />
                      <span className="flex-1 min-w-0">
                        <span className="block font-bold truncate">{p.name}</span>
                        <span className="block text-xs text-muted">{st.evenings} Abende · {st.gamesPlayed} Spiele · {st.photos} Fotos</span>
                      </span>
                      <span className="text-xl" title={best.map((b) => b.def.title).join(', ')}>{best.map((b) => b.def.emoji).join('')}</span>
                    </Link>
                  );
                })}
              </div>
            </>
          )}
        </>
      )}
    </div>
  );
}
