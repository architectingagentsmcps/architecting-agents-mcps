import { useId } from 'react';

export function parseJson(text: string): { ok: true; value: unknown } | { ok: false; error: string } {
  if (!text.trim()) return { ok: true, value: undefined };
  try {
    return { ok: true, value: JSON.parse(text) as unknown };
  } catch (e) {
    return { ok: false, error: e instanceof Error ? e.message : 'Invalid JSON' };
  }
}

export function JsonEditor({ label, value, onChange, rows = 6, hint }: { label: string; value: string; onChange: (v: string) => void; rows?: number; hint?: string }) {
  const id = useId();
  const parsed = parseJson(value);
  return (
    <div className="field">
      <label htmlFor={id}>{label}</label>
      <textarea
        id={id}
        className="mono"
        rows={rows}
        spellCheck={false}
        value={value}
        onChange={(e) => onChange(e.target.value)}
        aria-invalid={!parsed.ok}
        aria-describedby={`${id}-msg`}
      />
      <p id={`${id}-msg`} className={`hint ${parsed.ok ? '' : 'hint-error'}`} role={parsed.ok ? undefined : 'alert'}>
        {parsed.ok ? hint ?? 'Valid JSON' : `JSON error: ${parsed.error}`}
      </p>
    </div>
  );
}
