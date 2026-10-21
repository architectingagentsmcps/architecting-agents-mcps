export type JsonRecord = Record<string, unknown>;

export const isRecord = (v: unknown): v is JsonRecord => typeof v === 'object' && v !== null && !Array.isArray(v);
export const asArray = (v: unknown): unknown[] => (Array.isArray(v) ? v : []);
export const asRecord = (v: unknown): JsonRecord => (isRecord(v) ? v : {});
export const str = (v: unknown): string | undefined => (typeof v === 'string' ? v : typeof v === 'number' ? String(v) : undefined);
export const num = (v: unknown): number | undefined => (typeof v === 'number' && Number.isFinite(v) ? v : undefined);
export const strArray = (v: unknown): string[] => asArray(v).map((x) => (typeof x === 'string' ? x : JSON.stringify(x)));

/** Reads the first string-like field among candidate keys. */
export const pick = (r: JsonRecord, ...keys: string[]): string | undefined => {
  for (const k of keys) {
    const s = str(r[k]);
    if (s !== undefined && s !== '') return s;
  }
  return undefined;
};

/** Accepts either a direct array or a common wrapper ({items|data|results: [...]}) defensively. */
export const listFrom = (v: unknown): unknown[] => {
  if (Array.isArray(v)) return v;
  if (isRecord(v)) {
    for (const k of ['items', 'data', 'results']) if (Array.isArray(v[k])) return v[k] as unknown[];
  }
  return [];
};

export const preview = (v: unknown, max = 120): string => {
  if (v === null || v === undefined) return '—';
  if (typeof v === 'string') return v.length > max ? `${v.slice(0, max)}…` : v;
  if (typeof v === 'number' || typeof v === 'boolean') return String(v);
  const s = JSON.stringify(v);
  return s.length > max ? `${s.slice(0, max)}…` : s;
};
