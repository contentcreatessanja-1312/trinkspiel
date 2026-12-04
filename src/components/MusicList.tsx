import { useState } from 'react';
import { ThumbsUp, ExternalLink, Flame, Trash2 } from 'lucide-react';
import { MUSIC_STATUS_LABEL } from '@/store/music';
import type { MusicStatus, MusicWish } from '@/types';
import { relative } from '@/lib/time';
import { Segmented } from '@/components/ui/Field';
import { cn } from '@/lib/cn';

const STATUS_STYLE: Record<MusicStatus, string> = {
  neu: 'bg-orange-500/90 text-white',
  vorgeschlagen: 'bg-sky-500/90 text-white',
  spielt: 'bg-emerald-500 text-black',
  gespielt: 'bg-emerald-800 text-emerald-100',
  uebersprungen: 'bg-line text-muted',
};

export function MusicList({ wishes, myId, canManage, onLike, onStatus, onRemove }: { wishes: MusicWish[]; myId: string; canManage: boolean; onLike: (id: string) => void; onStatus?: (id: string, s: MusicStatus) => void; onRemove?: (id: string) => void }) {
  const [sort, setSort] = useState<'beliebt' | 'neu'>('beliebt');
  const [filter, setFilter] = useState<'offen' | 'erledigt' | 'alle'>('offen');
  const done = (w: MusicWish) => w.status === 'gespielt' || w.status === 'uebersprungen';
  const open = wishes.filter((w) => !done(w));
  const topIds = [...open].sort((a, b) => b.likes.length - a.likes.length).filter((w) => w.likes.length >= 2).slice(0, 3).map((w) => w.id);
  const list = wishes
    .filter((w) => (filter === 'alle' ? true : filter === 'offen' ? !done(w) : done(w)))
    .sort((a, b) => {
      if (a.status === 'spielt' && b.status !== 'spielt') return -1;
      if (b.status === 'spielt' && a.status !== 'spielt') return 1;
      return sort === 'beliebt' ? b.likes.length - a.likes.length || b.at - a.at : b.at - a.at;
    });

  return (
    <div>
      <div className="grid sm:grid-cols-2 gap-2 mb-3">
        <Segmented value={filter} onChange={setFilter} options={[{ value: 'offen', label: `Offen (${open.length})` }, { value: 'erledigt', label: 'Erledigt' }, { value: 'alle', label: 'Alle' }]} />
        <Segmented value={sort} onChange={setSort} options={[{ value: 'beliebt', label: 'Beliebteste' }, { value: 'neu', label: 'Neueste' }]} />
      </div>
      {list.length === 0 && <p className="text-center text-muted py-8">{filter === 'offen' ? 'Noch keine offenen Musikwünsche. Sei die erste Person! 🎶' : 'Hier ist noch nichts.'}</p>}
      <div className="grid gap-2">
        {list.map((w) => {
          const liked = w.likes.includes(myId);
          return (
            <div key={w.id} className={cn('rounded-2xl border p-3 flex gap-3', topIds.includes(w.id) ? 'border-amber-400/50 bg-amber-400/5' : 'border-line bg-surface', done(w) && 'opacity-70')}>
              <div className="w-11 h-11 shrink-0 rounded-full bg-gradient-to-br from-[#7c3aed] to-[#db2777] flex items-center justify-center text-lg">{w.status === 'spielt' ? '🔊' : '🎵'}</div>
              <div className="flex-1 min-w-0">
                <div className="font-bold leading-tight break-words">
                  {topIds.includes(w.id) && <Flame size={15} className="inline text-amber-400 mr-1 -mt-0.5" />}
                  {w.artist} – {w.title}
                </div>
                <div className="text-xs text-muted">von {w.by} · {relative(w.at)}</div>
                {w.message && <div className="text-sm mt-1 italic">„{w.message}“</div>}
                <div className="flex flex-wrap items-center gap-2 mt-2">
                  {canManage && onStatus ? (
                    <select value={w.status} onChange={(e) => onStatus(w.id, e.target.value as MusicStatus)} className={cn('h-7 rounded-full px-2 text-xs font-bold border-0', STATUS_STYLE[w.status])} aria-label="Status ändern">
                      {(Object.keys(MUSIC_STATUS_LABEL) as MusicStatus[]).map((s) => <option key={s} value={s}>{MUSIC_STATUS_LABEL[s]}</option>)}
                    </select>
                  ) : (
                    <span className={cn('rounded-full px-2.5 py-0.5 text-xs font-bold', STATUS_STYLE[w.status])}>{MUSIC_STATUS_LABEL[w.status]}</span>
                  )}
                  {w.link && <a href={w.link} target="_blank" rel="noopener noreferrer" className="text-xs text-[#93c5fd] inline-flex items-center gap-1"><ExternalLink size={13} /> Lied öffnen</a>}
                  {canManage && onRemove && <button onClick={() => onRemove(w.id)} className="text-xs text-muted inline-flex items-center gap-1 hover:text-rose-300"><Trash2 size={13} /> Löschen</button>}
                </div>
              </div>
              <button onClick={() => onLike(w.id)} className={cn('shrink-0 self-start flex flex-col items-center rounded-xl px-2 py-1 transition', liked ? 'text-[#60a5fa]' : 'text-muted hover:text-ink')} aria-pressed={liked} aria-label={liked ? 'Gefällt mir nicht mehr' : 'Gefällt mir'}>
                <ThumbsUp size={20} className={liked ? 'fill-current' : ''} />
                <span className="text-sm font-bold tabular-nums">{w.likes.length}</span>
              </button>
            </div>
          );
        })}
      </div>
    </div>
  );
}
