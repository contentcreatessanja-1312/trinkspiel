import { useEffect, useRef, useState } from 'react';
import { Timer } from 'lucide-react';
import { playSound } from '@/lib/sound';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import type { PlayerPrompt, PromptResponse } from '@/realtime/protocol';

/** Zeigt eine geheime Aufforderung und nimmt die Antwort entgegen (Gemeinschaftsgerät & eigenes Handy). */
export function PromptForm({ prompt, onSubmit, busy }: { prompt: PlayerPrompt; onSubmit: (r: PromptResponse) => void | boolean | Promise<void | boolean>; busy?: boolean }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [values, setValues] = useState<string[]>(() => (prompt.fields ?? []).map(() => ''));
  // Optionales Zeitlimit: startet beim Anzeigen, bei 0 wird automatisch abgegeben
  const [endsAt] = useState(() => (prompt.seconds ? Date.now() + prompt.seconds * 1000 : 0));
  const [left, setLeft] = useState(prompt.seconds ?? 0);
  const sent = useRef(false);
  const latest = useRef({ choice, values });
  latest.current = { choice, values };
  const build = (c: string | null, v: string[]): PromptResponse =>
    prompt.kind === 'choice' ? (c ? { choice: c } : {}) : prompt.kind === 'text' ? { values: v.map((x) => x.trim()) } : {};
  const submit = (r: PromptResponse) => {
    if (sent.current) return;
    sent.current = true;
    // false = Senden fehlgeschlagen → erneutes Abgeben erlauben
    void Promise.resolve(onSubmit(r)).then((res) => { if (res === false) sent.current = false; });
  };
  useEffect(() => {
    if (!endsAt) return;
    const iv = setInterval(() => {
      const rest = Math.max(0, Math.ceil((endsAt - Date.now()) / 1000));
      setLeft(rest);
      if (rest <= 5 && rest > 0) playSound('tick');
      if (rest === 0) {
        clearInterval(iv);
        playSound('alarm');
        submit(build(latest.current.choice, latest.current.values));
      }
    }, 250);
    return () => clearInterval(iv);
  }, []); // eslint-disable-line
  return (
    <div className="anim-pop">
      <div className="text-sm uppercase tracking-widest text-muted font-semibold mb-2">{prompt.title}</div>
      {endsAt > 0 && (
        <div className={cn('sticky top-2 z-10 mb-3 flex items-center justify-center gap-2 rounded-2xl border px-4 py-2 font-black tabular-nums text-xl backdrop-blur', left <= 10 ? 'border-rose-500/60 bg-rose-950/80 text-rose-200' : 'border-line bg-surface/90')} role="timer" aria-live="off">
          <Timer size={20} /> {Math.floor(left / 60)}:{String(left % 60).padStart(2, '0')}
        </div>
      )}
      {prompt.secret && (
        <div className="my-4 rounded-3xl border border-neon-violet/50 bg-gradient-to-br from-[#2e1065] to-[#4a044e] p-6 text-center glow-violet">
          <div className="text-3xl sm:text-4xl font-black break-words">{prompt.secret}</div>
        </div>
      )}
      {prompt.text && <p className="text-lg leading-snug whitespace-pre-line mb-4">{prompt.text}</p>}

      {prompt.kind === 'choice' && (
        <div className="grid gap-2 mb-4">
          {(prompt.options ?? []).map((o) => (
            <button
              key={o.id}
              onClick={() => setChoice(o.id)}
              className={cn(
                'min-h-14 px-4 rounded-2xl border text-left font-semibold transition',
                choice === o.id ? 'border-neon-cyan bg-neon-cyan/15 text-white' : 'border-line bg-surface-2 hover:border-neon-violet/60',
              )}
            >
              {o.label}
            </button>
          ))}
        </div>
      )}
      {prompt.kind === 'text' && (
        <div className="grid gap-3 mb-4">
          {(prompt.fields ?? []).map((f, i) => (
            <label key={i} className="block">
              <span className="text-sm text-muted">{f}</span>
              <Input
                value={values[i]}
                autoFocus={i === 0}
                maxLength={140}
                onChange={(e) => setValues((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
                placeholder="Antwort eingeben …"
              />
            </label>
          ))}
        </div>
      )}
      <Button
        block
        size="lg"
        disabled={busy || (prompt.kind === 'choice' && !choice)}
        onClick={() => submit(build(choice, values))}
      >
        {prompt.confirmLabel ?? (prompt.kind === 'info' ? 'Verstanden – verbergen' : 'Bestätigen')}
      </Button>
    </div>
  );
}
