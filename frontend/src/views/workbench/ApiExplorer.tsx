import { useMemo, useState } from 'react';
import { BookOpen, ExternalLink, Send } from 'lucide-react';
import { Card, Field, PageHeader } from '../../components/Page';
import { ErrorBox, QueryView, RefreshButton, StatusBadge } from '../../components/Status';
import { JsonInspector } from '../../components/JsonInspector';
import { JsonEditor, parseJson } from '../../components/JsonEditor';
import { useApiQuery } from '../../hooks/useApi';
import { apiRequest, type ApiResult, type HttpMethod } from '../../api/client';
import { asArray, asRecord, isRecord, pick, str, strArray, type JsonRecord } from '../../api/json';

const METHODS: HttpMethod[] = ['GET', 'POST', 'PUT', 'PATCH', 'DELETE'];

interface Operation {
  key: string;
  method: HttpMethod;
  path: string;
  tag: string;
  summary: string;
  description: string;
  params: JsonRecord[];
  requestSchema: unknown;
  responses: [string, unknown][];
}

const resolveRef = (spec: JsonRecord, v: unknown, depth = 0): unknown => {
  if (depth > 8) return v;
  if (Array.isArray(v)) return v.map((x) => resolveRef(spec, x, depth + 1));
  if (!isRecord(v)) return v;
  const ref = str(v.$ref);
  if (ref && ref.startsWith('#/')) {
    let cur: unknown = spec;
    for (const part of ref.slice(2).split('/')) cur = asRecord(cur)[part];
    return { $ref_name: ref.split('/').pop(), ...asRecord(resolveRef(spec, cur, depth + 1)) };
  }
  return Object.fromEntries(Object.entries(v).map(([k, x]) => [k, resolveRef(spec, x, depth + 1)]));
};

/** Builds a starter body from a JSON schema using defaults/examples/enums only. */
const sampleFrom = (schema: unknown, depth = 0): unknown => {
  const s = asRecord(schema);
  if (depth > 5) return null;
  if (s.default !== undefined) return s.default;
  if (s.example !== undefined) return s.example;
  const enums = asArray(s.enum);
  if (enums.length) return enums[0];
  const anyOf = asArray(s.anyOf ?? s.oneOf);
  if (anyOf.length) return sampleFrom(anyOf.find((x) => pick(asRecord(x), 'type') !== 'null') ?? anyOf[0], depth + 1);
  switch (pick(s, 'type')) {
    case 'object': {
      const props = asRecord(s.properties);
      return Object.fromEntries(Object.entries(props).map(([k, v]) => [k, sampleFrom(v, depth + 1)]));
    }
    case 'array': return [];
    case 'integer': case 'number': return typeof s.minimum === 'number' ? s.minimum : 0;
    case 'boolean': return false;
    case 'string': return '';
    default: return isRecord(s.properties) ? sampleFrom({ ...s, type: 'object' }, depth) : null;
  }
};

const parseOps = (spec: JsonRecord): Operation[] => {
  const ops: Operation[] = [];
  for (const [path, item] of Object.entries(asRecord(spec.paths))) {
    for (const [m, raw] of Object.entries(asRecord(item))) {
      const method = m.toUpperCase() as HttpMethod;
      if (!METHODS.includes(method)) continue;
      const op = asRecord(raw);
      const params = asArray(op.parameters).map((p) => asRecord(resolveRef(spec, p)))
        .filter((p) => !(pick(p, 'in') === 'header' && pick(p, 'name')?.toLowerCase() === 'authorization'));
      const content = asRecord(asRecord(resolveRef(spec, op.requestBody)).content);
      const requestSchema = asRecord(content['application/json']).schema;
      const responses = Object.entries(asRecord(op.responses)).map(([code, r]): [string, unknown] => {
        const rr = asRecord(r);
        return [code, { description: rr.description, schema: resolveRef(spec, asRecord(asRecord(rr.content)['application/json']).schema) }];
      });
      ops.push({
        key: `${method} ${path}`, method, path,
        tag: strArray(op.tags)[0] ?? (path.split('/')[2] || 'system'),
        summary: pick(op, 'summary', 'operationId') ?? '', description: pick(op, 'description') ?? '',
        params, requestSchema: requestSchema === undefined ? undefined : resolveRef(spec, requestSchema), responses,
      });
    }
  }
  return ops;
};

export function ApiExplorer() {
  const q = useApiQuery('/openapi.json', false);
  const spec = asRecord(q.data);
  const ops = useMemo(() => parseOps(spec), [spec]);
  const [filter, setFilter] = useState('');
  const [selKey, setSelKey] = useState<string | null>(null);
  const groups = useMemo(() => {
    const f = filter.toLowerCase();
    const g = new Map<string, Operation[]>();
    for (const o of ops) {
      if (f && !`${o.key} ${o.summary}`.toLowerCase().includes(f)) continue;
      g.set(o.tag, [...(g.get(o.tag) ?? []), o]);
    }
    return [...g.entries()].sort(([a], [b]) => a.localeCompare(b));
  }, [ops, filter]);
  const selected = ops.find((o) => o.key === selKey) ?? null;
  const info = asRecord(spec.info);

  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · All chapters" title="API Explorer" lead="Operations are read live from /openapi.json, so new backend routes appear automatically. Requests are sent with the demo token selected in the top bar; the Authorization header is injected by the client." actions={<><RefreshButton onClick={q.reload} busy={q.state === 'loading'} /><a className="btn btn-ghost" href="/docs" target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden /> Swagger UI (/docs)</a></>} />
      <QueryView q={q} context="OpenAPI document">
        <p className="small muted">{pick(info, 'title') ?? 'API'} {pick(info, 'version') && `v${pick(info, 'version')}`} · OpenAPI {pick(spec, 'openapi') ?? '?'} · {ops.length} operations</p>
        <div className="explorer">
          <nav className="card op-nav" aria-label="API operations">
            <label htmlFor="op-filter" className="sr-only">Filter operations</label>
            <input id="op-filter" type="search" className="search-box" placeholder="Filter operations…" value={filter} onChange={(e) => setFilter(e.target.value)} />
            {groups.map(([tag, list]) => (
              <div key={tag} className="op-group">
                <h3 className="op-tag">{tag}</h3>
                <ul>
                  {list.map((o) => (
                    <li key={o.key}>
                      <button type="button" className={`op-btn ${selKey === o.key ? 'is-active' : ''}`} aria-current={selKey === o.key ? 'true' : undefined} onClick={() => setSelKey(o.key)}>
                        <span className={`method method-${o.method.toLowerCase()}`}>{o.method}</span>
                        <span className="mono op-path">{o.path}</span>
                      </button>
                    </li>
                  ))}
                </ul>
              </div>
            ))}
          </nav>
          <div className="op-main">
            {selected ? <OperationPanel key={selected.key} op={selected} /> : (
              <Card title="Choose an operation" icon={<BookOpen size={18} aria-hidden />}>
                <p>Select an operation to see its parameters, request schema and responses, then try it. GET requests run directly; mutating requests ask for confirmation first.</p>
              </Card>
            )}
          </div>
        </div>
      </QueryView>
    </div>
  );
}

function OperationPanel({ op }: { op: Operation }) {
  const [method, setMethod] = useState<HttpMethod>(op.method);
  const [path, setPath] = useState(op.path);
  const [body, setBody] = useState(op.requestSchema === undefined ? '' : JSON.stringify(sampleFrom(op.requestSchema), null, 2));
  const [sending, setSending] = useState(false);
  const [result, setResult] = useState<ApiResult | null>(null);
  const unresolved = /\{[^}]+\}/.test(path);
  const parsed = parseJson(body);

  const send = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!parsed.ok) return;
    if (!path.startsWith('/')) return;
    if (method !== 'GET' && !window.confirm(`Send ${method} ${path}? This may change backend state.`)) return;
    setSending(true);
    const r = await apiRequest(path, { method, body: method === 'GET' || method === 'DELETE' ? undefined : parsed.value });
    setResult(r);
    setSending(false);
  };

  return (
    <>
      <Card title={<><span className={`method method-${op.method.toLowerCase()}`}>{op.method}</span> <span className="mono">{op.path}</span></>}>
        {op.summary && <p><strong>{op.summary}</strong></p>}
        {op.description && <p className="small muted pre-wrap">{op.description}</p>}
        {op.params.length > 0 && (
          <div className="table-wrap">
            <table className="table compact">
              <caption className="sr-only">Parameters</caption>
              <thead><tr><th scope="col">Name</th><th scope="col">In</th><th scope="col">Required</th><th scope="col">Schema</th></tr></thead>
              <tbody>
                {op.params.map((p) => (
                  <tr key={`${pick(p, 'in')}-${pick(p, 'name')}`}>
                    <td className="mono">{pick(p, 'name')}</td><td>{pick(p, 'in')}</td><td>{p.required === true ? 'yes' : 'no'}</td>
                    <td className="mono small">{JSON.stringify(p.schema ?? {})}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        )}
        <div className="grid-2 tight">
          <div>
            <h3>Request body schema</h3>
            {op.requestSchema === undefined ? <p className="muted small">No JSON body.</p> : <JsonInspector value={op.requestSchema} title="Request schema" defaultOpenDepth={3} />}
          </div>
          <div>
            <h3>Responses</h3>
            {op.responses.map(([code, r]) => (
              <details key={code} className="raw-details" open={code.startsWith('2')}>
                <summary><span className={`badge ${code.startsWith('2') ? 'badge-good' : code.startsWith('4') ? 'badge-warn' : 'badge-neutral'}`}>{code}</span> {pick(asRecord(r), 'description')}</summary>
                <JsonInspector value={asRecord(r).schema ?? null} title="Response schema" defaultOpenDepth={2} />
              </details>
            ))}
          </div>
        </div>
      </Card>
      <Card title="Try it" icon={<Send size={18} aria-hidden />}>
        <form className="form-grid" onSubmit={send}>
          <div className="form-row try-row">
            <Field label="Method" htmlFor="try-method">
              <select id="try-method" value={method} onChange={(e) => setMethod(e.target.value as HttpMethod)}>{METHODS.map((m) => <option key={m}>{m}</option>)}</select>
            </Field>
            <Field label="Path (with query string)" htmlFor="try-path" hint={unresolved ? 'Replace {placeholders} with real values before sending.' : undefined}>
              <input id="try-path" className="mono" value={path} onChange={(e) => setPath(e.target.value)} aria-describedby={unresolved ? 'try-path-hint' : undefined} aria-invalid={unresolved} />
            </Field>
          </div>
          {method !== 'GET' && method !== 'DELETE' && <JsonEditor label="JSON body" value={body} onChange={setBody} rows={8} hint="Starter body built from schema defaults — edit before sending." />}
          <div><button className="btn btn-primary" disabled={sending || unresolved || !parsed.ok}>{sending ? 'Sending…' : `Send ${method}`}</button></div>
        </form>
        <div aria-live="polite">
          {result && (
            <div className="envelope">
              <div className="envelope-head">
                {result.ok ? <span className="badge badge-good">HTTP {result.status}</span> : <StatusBadge status={result.kind === 'offline' ? 'offline' : `HTTP ${result.status ?? '?'}`} />}
                <span className="muted small">{result.durationMs.toFixed(0)} ms</span>
              </div>
              {result.ok ? <JsonInspector value={result.data} title="Response body" /> : (
                <>
                  <ErrorBox error={result} context={`${method} ${path}`} />
                  {result.body !== undefined && <JsonInspector value={result.body} title="Error body" />}
                </>
              )}
            </div>
          )}
        </div>
      </Card>
    </>
  );
}
