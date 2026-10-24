import { useMemo, useState } from 'react';
import { Activity, ExternalLink, GitBranch, ListChecks, PlayCircle } from 'lucide-react';
import { Card, Field, KeyValue, PageHeader } from '../../components/Page';
import { ErrorBox, QueryView, RefreshButton, StatusBadge } from '../../components/Status';
import { RawDetails } from '../../components/JsonInspector';
import { RecordTable, fmtTime } from '../../components/RecordTable';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { asArray, asRecord, isRecord, listFrom, num, pick, preview } from '../../api/json';
import { enc } from '../../api/client';
import { EnvelopeView } from '../ChapterPage';

export const TEMPORAL_UI_URL = 'http://localhost:8088';

/* ---------------- Runs ---------------- */

export function RunsView({ selected }: { selected?: string }) {
  const q = useApiQuery('/api/runs');
  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapters 2 & 4" title="Runs" lead="Every lab execution persisted by the backend with its canonical envelope. Launch new runs from any chapter page." actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />} />
      {selected && <RunDetail id={selected} />}
      <Card title="Run history (GET /api/runs)">
        <QueryView q={q} context="runs">
          <RecordTable caption="Runs" rows={listFrom(q.data)} rowKey={(r, i) => pick(r, 'run_id', 'id') ?? String(i)} empty="No runs yet. Open a chapter and run its lab." columns={[
            { key: 'run_id', label: 'Run', render: (r) => { const id = pick(r, 'run_id', 'id'); return id ? <a className="mono small" href={`#/workbench/runs/${enc(id)}`}>{id.slice(0, 14)}</a> : '—'; } },
            { key: 'chapter_id', label: 'Chapter', render: (r) => { const c = pick(r, 'chapter_id', 'chapter'); return c ? <a href={`#/chapters/${c.replace(/\D/g, '') || c}`}>{c}</a> : '—'; } },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={pick(r, 'status')} /> },
            { key: 'reason_code', label: 'Reason', render: (r) => <code className="small">{pick(r, 'reason_code') ?? '—'}</code> },
            { key: 'created_at', label: 'Created', render: (r) => fmtTime(r.created_at) },
          ]} />
        </QueryView>
      </Card>
    </div>
  );
}

function RunDetail({ id }: { id: string }) {
  const q = useApiQuery(`/api/runs/${enc(id)}`);
  const rec = asRecord(q.data);
  const env = isRecord(rec.envelope) ? rec.envelope : rec;
  return (
    <Card title={`Run ${id}`} actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />}>
      <QueryView q={q} context="run detail"><EnvelopeView env={env} raw={q.data} /></QueryView>
    </Card>
  );
}

/* ---------------- Events & traces ---------------- */

export function EventsView({ trace }: { trace?: string }) {
  const q = useApiQuery('/api/events');
  const [filter, setFilter] = useState(trace ?? '');
  const rows = listFrom(q.data);
  const filtered = useMemo(() => {
    const f = filter.trim().toLowerCase();
    if (!f) return rows;
    return rows.filter((e) => {
      const r = asRecord(e);
      return [pick(r, 'trace_id'), pick(r, 'event'), pick(r, 'reason_code'), pick(r, 'status'), pick(r, 'chapter_id')].some((v) => v?.toLowerCase().includes(f));
    });
  }, [rows, filter]);
  const traces = new Set(filtered.map((e) => pick(asRecord(e), 'trace_id')).filter(Boolean));
  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapter 23" title="Events & traces" lead="Structured events emitted by the backend. Filter by a trace_id to reconstruct one run end-to-end. OpenTelemetry export goes to the collector configured in Compose." actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />} />
      <Card title="Event log (GET /api/events)" icon={<Activity size={18} aria-hidden />}>
        <div className="filter-bar">
          <label htmlFor="ev-filter" className="sr-only">Filter events</label>
          <input id="ev-filter" className="search-box" type="search" placeholder="Filter by trace_id, event, status, reason…" value={filter} onChange={(e) => setFilter(e.target.value)} />
          <span className="muted small" aria-live="polite">{filtered.length} of {rows.length} events · {traces.size} traces</span>
        </div>
        <QueryView q={q} context="events">
          <RecordTable caption="Events" rows={filtered} rowKey={(r, i) => `${pick(r, 'id') ?? ''}-${i}`} empty={filter ? 'No events match this filter.' : 'No events recorded yet.'} columns={[
            { key: 'created_at', label: 'Time', render: (r) => <span className="small">{fmtTime(r.created_at ?? r.timestamp)}</span> },
            { key: 'event', label: 'Event', render: (r) => <code className="small">{pick(r, 'event', 'type', 'name') ?? '—'}</code> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={pick(r, 'status')} /> },
            { key: 'trace_id', label: 'Trace', render: (r) => { const t = pick(r, 'trace_id'); return t ? <button type="button" className="chip chip-link mono" onClick={() => setFilter(t)} title="Filter to this trace">{t.slice(0, 12)}</button> : '—'; } },
            { key: 'duration_ms', label: 'ms', render: (r) => num(r.duration_ms)?.toFixed(1) ?? '—' },
            { key: 'reason_code', label: 'Reason', render: (r) => <code className="small">{pick(r, 'reason_code') ?? '—'}</code> },
          ]} />
        </QueryView>
      </Card>
    </div>
  );
}

/* ---------------- Evaluations ---------------- */

export function EvaluationsView() {
  const q = useApiQuery('/api/evaluations');
  const [res, run] = useApiMutation();
  const start = async () => {
    const ok = await run('/api/evaluations/run', { method: 'POST', body: {} });
    if (ok) q.reload();
  };
  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapter 22" title="Evaluations" lead="Run the backend's evaluation suite and read the actual report. These bounded fixtures test application correctness, not statistical production language-model quality. Check Models and the report manifest for the configured mode." actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />} />
      <Card title="Run evaluation (POST /api/evaluations/run)" icon={<ListChecks size={18} aria-hidden />}>
        <button type="button" className="btn btn-primary" onClick={() => void start()} disabled={res.pending}><PlayCircle size={14} aria-hidden /> {res.pending ? 'Evaluating…' : 'Run evaluation suite'}</button>
        <div aria-live="polite">
          {res.error && <ErrorBox error={res.error} context="evaluation" />}
          {res.data !== null && !res.error && <EvalReport data={res.data} />}
        </div>
      </Card>
      <Card title="Evaluation history (GET /api/evaluations)">
        <QueryView q={q} context="evaluations">
          <RecordTable caption="Evaluations" rows={listFrom(q.data)} empty="No evaluation reports yet." columns={[
            { key: 'id', label: 'Id', render: (r) => <code className="small">{preview(pick(r, 'id', 'evaluation_id'), 14)}</code> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={pick(r, 'status')} /> },
            { key: 'summary', label: 'Summary', render: (r) => preview(r.summary ?? r.metrics ?? r.score, 80) },
            { key: 'created_at', label: 'Created', render: (r) => fmtTime(r.created_at) },
          ]} />
        </QueryView>
      </Card>
    </div>
  );
}

function EvalReport({ data }: { data: unknown }) {
  const r = asRecord(data);
  const cases = asArray(r.cases ?? r.results);
  const metrics = isRecord(r.metrics) ? r.metrics : isRecord(r.summary) ? r.summary : null;
  return (
    <div className="envelope">
      <div className="envelope-head"><StatusBadge status={pick(r, 'status')} />{pick(r, 'id') && <code className="small">{pick(r, 'id')}</code>}</div>
      {metrics && <KeyValue items={Object.entries(metrics).map(([k, v]) => [k, preview(v, 80)])} />}
      {cases.length > 0 && (
        <RecordTable caption="Evaluation cases" rows={cases} rowKey={(c, i) => `${pick(c, 'name', 'id', 'case') ?? ''}-${i}`} columns={[
          { key: 'name', label: 'Case', render: (c) => pick(c, 'name', 'case', 'id', 'scenario') ?? '—' },
          { key: 'passed', label: 'Result', render: (c) => (typeof c.passed === 'boolean' ? <span className={`badge ${c.passed ? 'badge-good' : 'badge-bad'}`}>{c.passed ? 'pass' : 'fail'}</span> : <StatusBadge status={pick(c, 'status', 'outcome')} />) },
          { key: 'detail', label: 'Detail', render: (c) => preview(c.expected ?? c.reason_code ?? c.detail, 60) },
        ]} />
      )}
      <RawDetails value={data} label="Inspect full report" />
    </div>
  );
}

/* ---------------- Workflows (Temporal) ---------------- */

export function WorkflowsView({ selected }: { selected?: string }) {
  const q = useApiQuery('/api/workflows');
  const ready = useApiQuery('/ready', false);
  const [objective, setObjective] = useState('Reconcile approved expense report and publish summary');
  const [requestKey, setRequestKey] = useState(() => crypto.randomUUID());
  const [res, run] = useApiMutation();
  const temporal = asRecord(ready.data).temporal;
  const start = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await run('/api/workflows', { method: 'POST', body: { objective, idempotency_key: requestKey } });
    if (ok) q.reload();
  };
  const created = asRecord(res.data);
  return (
    <div className="page">
      <PageHeader
        eyebrow="Workbench · Chapters 14, 21 & 24"
        title="Durable workflows (Temporal)"
        lead="Start durable workflows through the backend and inspect them in the real Temporal Web UI. Unknown start outcomes require reconciliation, not another dispatch. Nothing is simulated."
        actions={<a className="btn btn-ghost" href={TEMPORAL_UI_URL} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden /> Open Temporal UI (:8088)</a>}
      />
      <Card title="Dependency status (GET /ready)">
        {ready.state === 'error' && ready.error ? <ErrorBox error={ready.error} onRetry={ready.reload} context="readiness" /> : (
          <p>Temporal: <StatusBadge status={temporal === undefined ? (ready.state === 'loading' ? 'loading' : 'unknown') : typeof temporal === 'string' ? temporal : typeof temporal === 'boolean' ? (temporal ? 'ok' : 'unavailable') : preview(temporal, 30)} /></p>
        )}
      </Card>
      <div className="grid-2">
        <Card title="Start workflow (POST /api/workflows)" icon={<GitBranch size={18} aria-hidden />}>
          <form className="form-grid" onSubmit={start}>
            <Field label="Objective" htmlFor="wf-obj"><textarea id="wf-obj" rows={3} required disabled={res.pending} value={objective} onChange={(e) => { setObjective(e.target.value); setRequestKey(crypto.randomUUID()); }} /></Field>
            <div><button className="btn btn-primary" disabled={res.pending}>{res.pending ? 'Starting…' : 'Start / reconcile workflow'}</button></div>
          </form>
          <p className="small">Retries retain the request key until you edit the objective or leave this page. An unknown outcome is not a failed start; track the returned workflow before starting new work.</p>
          <div aria-live="polite">
            {res.error && <ErrorBox error={res.error} context="workflow start" />}
            {res.data !== null && !res.error && (
              <>
                <p className="callout good small">Workflow <code>{pick(created, 'workflow_id', 'id') ?? '?'}</code> accepted with status <StatusBadge status={pick(created, 'status')} />. {pick(created, 'id') && <a href={`#/workbench/workflows/${enc(pick(created, 'id') ?? '')}`}>Track it</a>}</p>
                <RawDetails value={res.data} />
              </>
            )}
          </div>
        </Card>
        {selected ? <WorkflowDetail id={selected} /> : (
          <Card title="How to inspect">
            <ol className="steps">
              <li>Start a workflow here (or via the API explorer).</li>
              <li>Open its detail to see status, task queue and result from the backend.</li>
              <li>Open the Temporal UI, namespace <code>default</code>, and search the workflow_id for full event history.</li>
            </ol>
          </Card>
        )}
      </div>
      <Card title="Workflows (GET /api/workflows)" actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />}>
        <QueryView q={q} context="workflows">
          <RecordTable caption="Workflows" rows={listFrom(q.data)} empty="No workflows started yet." columns={[
            { key: 'id', label: 'Id', render: (r) => { const id = pick(r, 'id'); return id ? <a className="mono small" href={`#/workbench/workflows/${enc(id)}`}>{id.slice(0, 14)}</a> : '—'; } },
            { key: 'workflow_id', label: 'Temporal workflow id', render: (r) => <code className="small">{preview(pick(r, 'workflow_id'), 40)}</code> },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={pick(r, 'status')} /> },
            { key: 'task_queue', label: 'Queue' },
          ]} />
        </QueryView>
      </Card>
    </div>
  );
}

function WorkflowDetail({ id }: { id: string }) {
  const q = useApiQuery(`/api/workflows/${enc(id)}`);
  const r = asRecord(q.data);
  const wfId = pick(r, 'workflow_id');
  return (
    <Card title={`Workflow ${id}`} actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />}>
      <QueryView q={q} context="workflow detail">
        <KeyValue items={[
          ['Status', <StatusBadge key="s" status={pick(r, 'status')} />],
          ['Workflow id', <code key="w" className="small">{wfId ?? '—'}</code>],
          ['Task queue', pick(r, 'task_queue') ?? '—'],
          ['Result', preview(r.result, 200)],
        ]} />
        {wfId && <a className="btn btn-ghost btn-sm" href={`${TEMPORAL_UI_URL}/namespaces/default/workflows/${enc(wfId)}`} target="_blank" rel="noreferrer"><ExternalLink size={14} aria-hidden /> View history in Temporal UI</a>}
        <RawDetails value={q.data} />
      </QueryView>
    </Card>
  );
}
