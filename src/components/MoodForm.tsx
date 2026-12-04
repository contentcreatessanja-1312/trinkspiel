import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import type { MoodValues } from '@/types';

const FACES = ['😣', '😟', '😕', '🙁', '😐', '🙂', '😊', '😄', '😁', '🤩'];
const ENERGY = ['😴', '🥱', '😪', '😌', '😐', '🙂', '😊', '😃', '⚡', '🚀'];

const ITEMS: Array<{ key: keyof MoodValues; title: string; hint: string; faces: string[]; color: string }> = [
  { key: 'wellbeing', title: 'Allgemeines Wohlbefinden', hint: 'Wie geht es dir gerade insgesamt?', faces: FACES, color: '#22c55e' },
  { key: 'comfort', title: 'Stört mich etwas?', hint: 'Wie angenehm ist die aktuelle Situation für dich? (10 = alles bestens)', faces: FACES, color: '#f97316' },
  { key: 'energy', title: 'Wie fit fühlst du dich noch?', hint: 'Ganz ehrlich – Pausen und Wasser sind völlig in Ordnung. (10 = topfit)', faces: ENERGY, color: '#3b82f6' },
];

export function MoodForm({ onSubmit, busy }: { onSubmit: (v: MoodValues) => void; busy?: boolean }) {
  const [v, setV] = useState<MoodValues>({ wellbeing: 7, comfort: 7, energy: 7 });
  return (
    <div className="grid gap-3">
      {ITEMS.map((it) => (
        <div key={it.key} className="rounded-3xl bg-surface-2 border border-line p-4">
          <div className="flex items-center gap-3">
            <span className="text-4xl" aria-hidden>{it.faces[v[it.key] - 1]}</span>
            <div className="flex-1">
              <div className="font-bold">{it.title}</div>
              <div className="text-xs text-muted">{it.hint}</div>
            </div>
            <span className="text-4xl font-black tabular-nums w-12 text-right">{v[it.key]}</span>
          </div>
          <input
            type="range" min={1} max={10} value={v[it.key]}
            onChange={(e) => setV({ ...v, [it.key]: Number(e.target.value) })}
            className="w-full mt-3" style={{ accentColor: it.color }}
            aria-label={it.title}
          />
        </div>
      ))}
      <Button size="lg" block disabled={busy} onClick={() => onSubmit(v)}>Antworten senden</Button>
      <p className="text-center text-xs text-muted">🔒 Deine Antwort ist anonym. Niemand sieht, was du einzeln angegeben hast.</p>
    </div>
  );
}
