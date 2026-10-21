import { useMemo, useState } from 'react';
import { AlertTriangle, ArrowLeft, ArrowRight, Beaker, BookMarked, CheckCircle2, FlaskConical, Play, Shield } from 'lucide-react';
import { Card, Field, KeyValue, PageHeader } from '../components/Page';
import { FlowDiagram } from '../components/Diagrams';
import { ErrorBox, QueryView, StatusBadge } from '../components/Status';
import { JsonInspector, RawDetails } from '../components/JsonInspector';
import { useApiMutation, useApiQuery } from '../hooks/useApi';
import { asArray, asRecord, isRecord, listFrom, num, pick, preview, str } from '../api/json';
import { enc } from '../api/client';
import { CHAPTERS, SCENARIOS } from '../data/project';
import { ChapterLearning } from '../components/ChapterLearning';
import guides from '../data/bookGuide.json';

const API_FIELDS = ['summary', 'concept', 'example', 'invariant', 'algorithm', 'formula', 'implementation', 'limitations'] as const;

export function ChapterPage({ number }: { number: number }) {
  const c = CHAPTERS.find((x) => x.number === number);
  const chaptersQ = useApiQuery('/api/chapters');
  const apiChapter = useMemo(() => {
    const list = listFrom(chaptersQ.data);
    return list.map(asRecord).find((r) => {
      const id = r.id;
      if (typeof id === 'number') return id === number;
      const digits = typeof id === 'string' ? id.match(/\d+/)?.[0] : undefined;
      return digits !== undefined && Number(digits) === number;
    });
  }, [chaptersQ.data, number]);

  if (!c) return <div className="page"><PageHeader title="Chapter not found" /><a href="#/chapters">All chapters</a></div>;
  const prev = CHAPTERS.find((x) => x.number === number - 1);
  const next = CHAPTERS.find((x) => x.number === number + 1);
  const labId = apiChapter ? str(apiChapter.id) : undefined;

  return (
    <div className="page">
      <PageHeader eyebrow={`Chapter ${c.number} · Part ${c.part} · ${c.technicalFocus}`} title={c.title} lead={c.outcome} />
      <nav className="chapter-nav" aria-label="Chapter navigation">
        {prev ? <a href={`#/chapters/${prev.number}`} className="btn btn-ghost btn-sm"><ArrowLeft size={14} aria-hidden /> Ch {prev.number}</a> : <span />}
        <span className="muted small">Depends on: {c.dependencies || 'none'}</span>
        {next ? <a href={`#/chapters/${next.number}`} className="btn btn-ghost btn-sm">Ch {next.number} <ArrowRight size={14} aria-hidden /></a> : <span />}
      </nav>

      <div className="grid-2">
        <Card title="1 · The story — what went wrong?" icon={<AlertTriangle size={18} aria-hidden />}>
          <p className="story">{c.incident}</p>
          <p className="muted">Before reading on: predict which assumption failed and what an honest outcome would look like.</p>
        </Card>
        <Card title="2 · The mental model" icon={<BookMarked size={18} aria-hidden />}>
          <p>{c.analogy}</p>
          <p className="callout"><strong>Where the analogy breaks:</strong> {c.analogyLimit}</p>
        </Card>
      </div>

      <ChapterLearning chapter={c} />

      <Card title="3 · The implementation — components and slices" icon={<Beaker size={18} aria-hidden />}>
        <FlowDiagram title={`Ch ${c.number} component boundaries`} steps={c.components} />
        <div className="grid-2 tight">
          <div>
            <h3>Required implementation slices</h3>
            <ol className="steps">{c.slices.map((s) => <li key={s}>{s}</li>)}</ol>
            <p className="muted small"><strong>Scope:</strong> {c.scope}</p>
          </div>
          <div>
            <h3>{c.formula.name}</h3>
            <p className="formula">{c.formula.expression}</p>
            <p className="small">{c.formula.explanation}</p>
            <h3>Example</h3>
            <p className="small">{c.example}</p>
          </div>
        </div>
      </Card>

      <div className="grid-2">
        <Card title="4 · The attack — how could it fail?" icon={<Shield size={18} aria-hidden />}>
          <p>{c.failureScenario}</p>
          <ul className="crosses">{c.failureCases.map((f) => <li key={f}>{f}</li>)}</ul>
        </Card>
        <Card title="5 · The proof — invariants to test" icon={<CheckCircle2 size={18} aria-hidden />}>
          <ul className="ticks">{c.properties.map((p) => <li key={p}>{p}</li>)}</ul>
          <p className="small muted">{c.proof}</p>
        </Card>
      </div>

      <Card title="Live chapter metadata (GET /api/chapters)">
        <QueryView q={chaptersQ} context="chapter metadata">
          {apiChapter ? (
            <>
              <KeyValue items={API_FIELDS.filter((k) => apiChapter[k] !== undefined && apiChapter[k] !== null).map((k) => [k, <span key={k}>{preview(apiChapter[k], 600)}</span>])} />
              <RawDetails value={apiChapter} />
            </>
          ) : (
            <p className="muted">The backend did not return metadata for chapter {number}.</p>
          )}
        </QueryView>
      </Card>

      <LabRunner chapterNumber={number} labId={labId} chaptersState={chaptersQ.state} />

      <div className="grid-2">
        <Card title="6 · Transfer — use it elsewhere">
          <p>{c.transfer}</p>
          <h3>Diagrams this chapter requires</h3>
          <ul>{c.diagrams.map((d) => <li key={d}>{d}</li>)}</ul>
        </Card>
        <Card title="Check your understanding">
          <p>Seven questions on this chapter’s invariants and failure cases, with explanations.</p>
          <a className="btn btn-primary" href={`#/kb/check/ch${String(number).padStart(2, '0')}`}>Take the Ch {number} quiz</a>
          <p className="small muted">Tools: {c.tools.join(' · ')}</p>
        </Card>
      </div>
    </div>
  );
}

function LabRunner({ chapterNumber, labId, chaptersState }: { chapterNumber: number; labId: string | undefined; chaptersState: string }) {
  const c = CHAPTERS.find((x) => x.number === chapterNumber);
  const [objective, setObjective] = useState(guides.find((g) => g.number === chapterNumber)?.objective ?? `Demonstrate ${c?.shortTitle ?? 'this chapter'}`);
  const [scenario, setScenario] = useState('happy');
  const [maxSteps, setMaxSteps] = useState(8);
  const [mut, run] = useApiMutation();
  const sc = SCENARIOS.find((s) => s.id === scenario);
  const env = asRecord(mut.data);
  const ok = mut.error === null && mut.data !== null;

  const submit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!labId) return;
    void run(`/api/labs/${enc(labId)}/run`, { method: 'POST', body: { objective, scenario, max_steps: maxSteps } });
  };

  return (
    <Card title="Run the lab (POST /api/labs/{chapter_id}/run)" icon={<FlaskConical size={18} aria-hidden />}>
      {!labId && chaptersState !== 'loading' && (
        <p className="callout warn">The lab needs the chapter id from <code>/api/chapters</code>. The backend is unavailable or did not list this chapter, so running is disabled. Knowledge content above remains valid offline.</p>
      )}
      <form className="form-grid" onSubmit={submit}>
        <Field label="Objective" htmlFor="lab-objective" hint="Free text, up to 4000 characters.">
          <textarea id="lab-objective" rows={3} maxLength={4000} required value={objective} onChange={(e) => setObjective(e.target.value)} aria-describedby="lab-objective-hint" />
        </Field>
        <div className="form-row">
          <Field label="Scenario" htmlFor="lab-scenario" hint={sc?.expect}>
            <select id="lab-scenario" value={scenario} onChange={(e) => setScenario(e.target.value)} aria-describedby="lab-scenario-hint">
              {SCENARIOS.map((s) => <option key={s.id} value={s.id}>{s.label} ({s.id})</option>)}
            </select>
          </Field>
          <Field label="Max steps" htmlFor="lab-steps" hint="Execution budget (1–32).">
            <input id="lab-steps" type="number" min={1} max={32} value={maxSteps} onChange={(e) => setMaxSteps(Math.max(1, Math.min(32, Number(e.target.value) || 1)))} aria-describedby="lab-steps-hint" />
          </Field>
        </div>
        <div>
          <button type="submit" className="btn btn-primary" disabled={!labId || mut.pending || !objective.trim()}>
            <Play size={14} aria-hidden /> {mut.pending ? 'Running…' : 'Run lab'}
          </button>
        </div>
      </form>
      <div aria-live="polite">
        {mut.error && <ErrorBox error={mut.error} context="lab run" />}
        {ok && <EnvelopeView env={env} raw={mut.data} />}
        {mut.error && mut.data !== null && isRecord(mut.data) && <RawDetails value={mut.data} label="Inspect error body" />}
      </div>
    </Card>
  );
}

export function EnvelopeView({ env, raw }: { env: Record<string, unknown>; raw: unknown }) {
  const status = pick(env, 'status');
  const traceId = pick(env, 'trace_id');
  const runId = pick(env, 'run_id');
  const evidence = asArray(env.evidence_refs);
  const actions = asArray(env.actions);
  const manifest = asRecord(env.version_manifest);
  return (
    <div className="envelope">
      <div className="envelope-head">
        <StatusBadge status={status} />
        {pick(env, 'reason_code') && <span className="badge badge-neutral mono">{pick(env, 'reason_code')}</span>}
        {runId && <a className="chip chip-link mono" href={`#/workbench/runs/${enc(runId)}`}>run {runId.slice(0, 12)}</a>}
        {traceId && <a className="chip chip-link mono" href={`#/workbench/events?trace=${enc(traceId)}`}>trace {traceId.slice(0, 12)}</a>}
      </div>
      {status && status !== 'completed' && <p className="callout warn">This run did not complete. The status and reason code above are the honest outcome — it is not shown as success.</p>}
      <div className="grid-2 tight">
        <div>
          <h3>Result</h3>
          {typeof env.result === 'string' ? <p>{env.result}</p> : env.result === null || env.result === undefined ? <p className="muted">No result content.</p> : <JsonInspector value={env.result} title="result" />}
          <h3>Evidence references ({evidence.length})</h3>
          {evidence.length ? <ul className="mono small">{evidence.map((e, i) => <li key={i}>{preview(e, 200)}</li>)}</ul> : <p className="muted">None returned.</p>}
        </div>
        <div>
          <h3>Actions ({actions.length})</h3>
          {actions.length ? (
            <ol className="action-list">
              {actions.map((a, i) => {
                const r = asRecord(a);
                return (
                  <li key={i}>
                    <strong className="mono">{pick(r, 'tool', 'name', 'action', 'type') ?? `action ${i + 1}`}</strong>{' '}
                    <StatusBadge status={pick(r, 'outcome', 'status', 'decision')} />
                    {num(r.step) !== undefined && <span className="muted small"> step {num(r.step)}</span>}
                  </li>
                );
              })}
            </ol>
          ) : <p className="muted">No actions recorded.</p>}
          <h3>Version manifest</h3>
          <div className="chips">{Object.entries(manifest).map(([k, v]) => <span key={k} className="chip"><strong>{k}</strong>&nbsp;{preview(v, 40)}</span>)}</div>
        </div>
      </div>
      <RawDetails value={raw} label="Inspect full envelope" />
    </div>
  );
}

export function ChaptersIndex() {
  return (
    <div className="page">
      <PageHeader eyebrow="Learn & practice" title="All 24 chapters" lead="Each chapter: story, mental model, implementation, attack, proof, transfer — plus a live lab against the backend." />
      <ul className="chapter-grid wide">
        {CHAPTERS.map((c) => (
          <li key={c.number}>
            <a href={`#/chapters/${c.number}`} className="chapter-tile">
              <span className="chapter-num">{String(c.number).padStart(2, '0')}</span>
              <span>
                <strong>{c.title}</strong>
                <span className="small">{c.outcome}</span>
              </span>
            </a>
          </li>
        ))}
      </ul>
    </div>
  );
}
