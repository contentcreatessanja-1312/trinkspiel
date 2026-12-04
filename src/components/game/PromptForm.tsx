import { useState } from 'react';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Field';
import { cn } from '@/lib/cn';
import type { PlayerPrompt, PromptResponse } from '@/realtime/protocol';

/** Zeigt eine geheime Aufforderung und nimmt die Antwort entgegen (Gemeinschaftsgerät & eigenes Handy). */
export function PromptForm({ prompt, onSubmit, busy }: { prompt: PlayerPrompt; onSubmit: (r: PromptResponse) => void; busy?: boolean }) {
  const [choice, setChoice] = useState<string | null>(null);
  const [values, setValues] = useState<string[]>(() => (prompt.fields ?? []).map(() => ''));
  return (
    <div className="anim-pop">
      <div className="text-sm uppercase tracking-widest text-muted font-semibold mb-2">{prompt.title}</div>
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
        onClick={() => onSubmit(prompt.kind === 'choice' ? { choice: choice! } : prompt.kind === 'text' ? { values: values.map((v) => v.trim()) } : {})}
      >
        {prompt.confirmLabel ?? (prompt.kind === 'info' ? 'Verstanden – verbergen' : 'Bestätigen')}
      </Button>
    </div>
  );
}
