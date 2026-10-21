import { BookOpen, Cpu, ExternalLink, FlaskConical, Server } from 'lucide-react';
import { Card, KeyValue, PageHeader } from '../components/Page';
import { ErrorBox, QueryView, RefreshButton, Spinner, StatusBadge } from '../components/Status';
import { RawDetails } from '../components/JsonInspector';
import { ArchitectureDiagram } from '../components/Diagrams';
import { useApiQuery } from '../hooks/useApi';
import { asArray, asRecord, isRecord, num, pick, preview } from '../api/json';
import { CHAPTERS, PARTS } from '../data/project';
import { ALL_QUIZZES } from '../data/quizzes';
import { TEMPORAL_UI_URL } from './workbench/Operations';

export function Dashboard() {
  const health = useApiQuery('/health', false);
  const ready = useApiQuery('/ready', false);
  const overview = useApiQuery('/api/overview');
  const ov = asRecord(overview.data);
  const metrics = asRecord(ov.metrics);
  const services = asArray(ov.services);
  const models = asArray(ov.models);
  const reload = () => { health.reload(); ready.reload(); overview.reload(); };

  return (
    <div className="page">
      <PageHeader
        eyebrow="Enterprise Intelligence Workbench"
        title="Learn it, run it, prove it"
        lead="Twenty-four chapters of trustworthy agent architecture, each paired with a live lab against the real backend. Every number on this page comes from the API; if the API is unreachable you will see that, not placeholders."
        actions={<RefreshButton onClick={reload} busy={overview.state === 'loading'} />}
      />

      <section className="stat-row" aria-label="Static course content">
        <div className="stat"><span className="stat-num">{CHAPTERS.length}</span><span className="stat-label">chapters (static)</span></div>
        <div className="stat"><span className="stat-num">{PARTS.length}</span><span className="stat-label">parts</span></div>
        <div className="stat"><span className="stat-num">{ALL_QUIZZES.reduce((n, s) => n + s.questions.length, 0)}</span><span className="stat-label">quiz questions</span></div>
      </section>

      <div className="grid-2">
        <Card title="Backend health" icon={<Server size={18} aria-hidden />}>
          {health.state === 'loading' && health.data === null ? <Spinner label="Checking /health" /> : health.error ? <ErrorBox error={health.error} onRetry={reload} context="/health" /> : (
            <KeyValue items={[
              ['/health', <StatusBadge key="h" status={pick(asRecord(health.data), 'status') ?? 'ok'} />],
              ...readyRows(ready.data, ready.state, ready.error?.message),
            ]} />
          )}
        </Card>
        <Card title="Live metrics (GET /api/overview)" icon={<FlaskConical size={18} aria-hidden />}>
          <QueryView q={overview} context="overview">
            {Object.keys(metrics).length === 0 ? <p className="muted">The backend returned no metrics.</p> : (
              <div className="metric-grid">
                {Object.entries(metrics).map(([k, v]) => (
                  <div key={k} className="metric"><span className="metric-num">{num(v) ?? preview(v, 20)}</span><span className="metric-label">{k.replace(/_/g, ' ')}</span></div>
                ))}
              </div>
            )}
          </QueryView>
        </Card>
      </div>

      <div className="grid-2">
        <Card title="Services" icon={<Server size={18} aria-hidden />}>
          <QueryView q={overview} context="services">
            {services.length === 0 ? <p className="muted">No services reported.</p> : (
              <ul className="service-list">
                {services.map((s, i) => {
                  const r = asRecord(s);
                  return <li key={pick(r, 'name') ?? i}><strong>{pick(r, 'name') ?? `service ${i + 1}`}</strong> <StatusBadge status={pick(r, 'status')} /> {pick(r, 'adapter') && <span className="muted small">{pick(r, 'adapter')}</span>}</li>;
                })}
              </ul>
            )}
            <p className="small"><a href={TEMPORAL_UI_URL} target="_blank" rel="noreferrer">Temporal Web UI (localhost:8088) <ExternalLink size={12} aria-hidden /></a> · <a href="/docs" target="_blank" rel="noreferrer">Swagger /docs <ExternalLink size={12} aria-hidden /></a></p>
          </QueryView>
        </Card>
        <Card title="Models in use" icon={<Cpu size={18} aria-hidden />}>
          <QueryView q={overview} context="models">
            {models.length === 0 ? <p className="muted">No models reported.</p> : (
              <ul className="model-list">
                {models.map((m, i) => {
                  const r = asRecord(m);
                  return (
                    <li key={pick(r, 'name', 'id') ?? i}>
                      <strong className="mono">{pick(r, 'name', 'id') ?? (typeof m === 'string' ? m : `model ${i + 1}`)}</strong>
                      <div className="chips">{Object.entries(r).filter(([k]) => k !== 'name' && k !== 'id').map(([k, v]) => <span key={k} className="chip small">{k}: {preview(v, 40)}</span>)}</div>
                    </li>
                  );
                })}
              </ul>
            )}
            <p className="small muted">Check the live mode, provider and deployment above: deterministic mode uses offline source-text extraction; configured Azure mode uses a networked chat deployment. Role services remain deterministic proposal-only. Embeddings use hashed tokens, not pretrained semantics.</p>
            {isRecord(ov.version_manifest) && <RawDetails value={ov.version_manifest} label="Version manifest" />}
          </QueryView>
        </Card>
      </div>

      <Card title="Reference architecture">
        <ArchitectureDiagram />
      </Card>

      <Card title="Where to start" icon={<BookOpen size={18} aria-hidden />}>
        <ol className="steps">
          <li><a href="#/kb/about">About this Project</a> → <a href="#/kb/concept-preview">Concept Preview</a> for the big picture.</li>
          <li>Open <a href="#/chapters/1">Chapter 1</a>; read the story, then run its lab with the <em>happy</em> and an <em>adversarial</em> scenario.</li>
          <li>Follow the run's trace in <a href="#/workbench/events">Events</a>, ingest a document and ask a question in <a href="#/workbench/retrieval">Retrieval</a>.</li>
          <li>Finish with <a href="#/kb/check">Check My Understanding</a>.</li>
        </ol>
      </Card>
      <RawDetails value={overview.data} label="Inspect raw /api/overview" />
    </div>
  );
}

function readyRows(data: unknown, state: string, err?: string): [string, React.ReactNode][] {
  if (state === 'loading' && data === null) return [['/ready', 'checking…']];
  if (state === 'error') return [['/ready', <span key="e" className="badge badge-bad">{err ?? 'error'}</span>]];
  const r = asRecord(data);
  return Object.entries(r).map(([k, v]) => [k === 'status' ? '/ready' : k, <StatusBadge key={k} status={typeof v === 'string' ? v : typeof v === 'boolean' ? (v ? 'ok' : 'unavailable') : preview(v, 40)} />]);
}
