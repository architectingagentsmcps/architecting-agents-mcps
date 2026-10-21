import { useMemo, useState } from 'react';
import { BookOpen, Lightbulb, ShieldCheck, Target, Ban, Search } from 'lucide-react';
import { Card, KeyValue, PageHeader } from '../../components/Page';
import { ArchitectureDiagram, FlowDiagram } from '../../components/Diagrams';
export { ConceptPreview } from './ConceptPreview';
import { Flashcard } from '../../components/Flashcard';
import { Quiz } from '../../components/Quiz';
import { QueryView, StatusBadge } from '../../components/Status';
import { RawDetails } from '../../components/JsonInspector';
import { useApiQuery } from '../../hooks/useApi';
import { asArray, asRecord, isRecord, pick } from '../../api/json';
import { ARCHITECTURE_LAYERS, CHAPTERS, MODEL_NOTES, NON_GOALS, PARTS, PROJECT_GOALS, TOOLS_FRAMEWORKS, TRUST_BOUNDARIES } from '../../data/project';
import { ABBREVIATIONS, GLOSSARY } from '../../data/glossary';
import { ALL_QUIZZES } from '../../data/quizzes';

function Abbreviations() {
  return (
    <details className="abbr-panel">
      <summary>Abbreviations ({ABBREVIATIONS.length})</summary>
      <dl className="abbr-list">
        {ABBREVIATIONS.map((a) => (
          <div key={a.abbr}>
            <dt><abbr title={a.meaning}>{a.abbr}</abbr></dt>
            <dd>{a.meaning}</dd>
          </div>
        ))}
      </dl>
    </details>
  );
}

function ChapterSelect({ value, onChange, id }: { value: number; onChange: (n: number) => void; id: string }) {
  return (
    <div className="field field-inline">
      <label htmlFor={id}>Chapter</label>
      <select id={id} value={value} onChange={(e) => onChange(Number(e.target.value))}>
        {CHAPTERS.map((c) => <option key={c.number} value={c.number}>{`Ch ${c.number} — ${c.title}`}</option>)}
      </select>
    </div>
  );
}

export function AboutProject() {
  return (
    <div className="page">
      <PageHeader eyebrow="Knowledge Base" title="About this Project" lead="The Enterprise Intelligence Workbench is one evolving reference system for architecting intelligent agents: 24 chapters, each adding a bounded, testable capability with explicit contracts, security boundaries, and operational evidence." />
      <div className="grid-2">
        <Card title="Why it exists" icon={<Lightbulb size={18} aria-hidden />}>
          <p>Many agent tutorials show a successful model/tool interaction but skip contracts, security boundaries, recovery, evaluation, and operational evidence. This project makes those concerns explicit and testable — and this workbench lets you <em>see</em> them through live API calls.</p>
          <p className="muted">Users: learners implementing chapters, reviewers checking requirements against tests, instructors running labs, and engineers adapting patterns to real domains.</p>
        </Card>
        <Card title="How to use this workbench" icon={<BookOpen size={18} aria-hidden />}>
          <ol className="steps">
            <li>Read <a href="#/kb/concept-preview">Concept Preview</a>, then flip the <a href="#/kb/concepts">concept cards</a>.</li>
            <li>Open a chapter, predict the outcome, and run its lab with each failure scenario.</li>
            <li>Follow the trace_id into <a href="#/workbench/events">Events &amp; Traces</a> and runs.</li>
            <li>Ingest documents and inspect the exact chunks used by retrieval.</li>
            <li>Finish with <a href="#/kb/check">Check My Understanding</a>.</li>
          </ol>
        </Card>
        <Card title="Goals" icon={<Target size={18} aria-hidden />}>
          <ul className="ticks">{PROJECT_GOALS.map((g) => <li key={g}>{g}</li>)}</ul>
        </Card>
        <Card title="Non-goals" icon={<Ban size={18} aria-hidden />}>
          <ul className="crosses">{NON_GOALS.map((g) => <li key={g}>{g}</li>)}</ul>
        </Card>
      </div>
      <Card title="Trust boundaries the system must respect" icon={<ShieldCheck size={18} aria-hidden />}>
        <ul className="pill-list">{TRUST_BOUNDARIES.map((t) => <li key={t}>{t}</li>)}</ul>
      </Card>
      {PARTS.map((p) => (
        <Card key={p.id} title={p.title}>
          <p className="muted">{p.blurb}</p>
          <ul className="chapter-grid">
            {CHAPTERS.filter((c) => c.part === p.id).map((c) => (
              <li key={c.number}>
                <a href={`#/chapters/${c.number}`} className="chapter-tile">
                  <span className="chapter-num">{String(c.number).padStart(2, '0')}</span>
                  <span>
                    <strong>{c.title}</strong>
                    <span className="muted small">{c.technicalFocus}</span>
                  </span>
                </a>
              </li>
            ))}
          </ul>
        </Card>
      ))}
      <Abbreviations />
    </div>
  );
}

export function ConceptsAtGlance() {
  const [part, setPart] = useState<number>(0);
  const list = CHAPTERS.filter((c) => part === 0 || c.part === part);
  return (
    <div className="page">
      <PageHeader eyebrow="Knowledge Base" title="All concepts at a glance" lead="One flip card per chapter. Read the question, answer it aloud, then flip to check. Cards are keyboard accessible (Tab, then Enter or Space)." />
      <div className="filter-bar" role="group" aria-label="Filter by part">
        <button type="button" className={`chip ${part === 0 ? 'chip-on' : ''}`} aria-pressed={part === 0} onClick={() => setPart(0)}>All 24</button>
        {PARTS.map((p) => (
          <button key={p.id} type="button" className={`chip ${part === p.id ? 'chip-on' : ''}`} aria-pressed={part === p.id} onClick={() => setPart(p.id)}>{p.title.split('—')[0].trim()}</button>
        ))}
      </div>
      <div className="flash-grid">
        {list.map((c) => <Flashcard key={c.number} tag={`Ch ${c.number} · ${c.shortTitle}`} front={c.flashFront} back={c.flashBack} />)}
      </div>
    </div>
  );
}

export function ArchitectureView() {
  const [ch, setCh] = useState(24);
  const c = CHAPTERS.find((x) => x.number === ch) ?? CHAPTERS[0];
  return (
    <div className="page">
      <PageHeader eyebrow="Knowledge Base" title="Architecture" lead="How the chapters compose into one system. Each layer has a responsibility and something it must never own." />
      <ArchitectureDiagram />
      <Card title="Layers, responsibilities, and anti-responsibilities">
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Layer</th><th scope="col">Responsible for</th><th scope="col">Must not</th><th scope="col">Chapters</th></tr></thead>
            <tbody>
              {ARCHITECTURE_LAYERS.map((l) => (
                <tr key={l.name}>
                  <th scope="row">{l.name}</th>
                  <td>{l.responsibility}</td>
                  <td>{l.mustNot}</td>
                  <td>{l.chapters.map((n) => <a key={n} className="chip chip-link" href={`#/chapters/${n}`}>{n}</a>)}</td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Chapter component boundaries" actions={<ChapterSelect id="arch-ch" value={ch} onChange={setCh} />}>
        <p className="muted">Minimum component inventory from the chapter technical specification (not a mandate for separate services).</p>
        <FlowDiagram title={`Ch ${c.number} components`} steps={c.components} tone="navy" />
        <h3>Required diagrams for this chapter</h3>
        <ul>{c.diagrams.map((d) => <li key={d}>{d}</li>)}</ul>
      </Card>
    </div>
  );
}

export function FormulasAlgorithms() {
  const [q, setQ] = useState('');
  const list = CHAPTERS.filter((c) => !q || `${c.title} ${c.formula.name} ${c.algorithm.name}`.toLowerCase().includes(q.toLowerCase()));
  return (
    <div className="page">
      <PageHeader eyebrow="Knowledge Base" title="Formulas & Algorithms" lead="Definitions you compute from your own runs. No values are pre-filled: a metric without a measured run is a definition, not a result." />
      <div className="search-box">
        <Search size={16} aria-hidden />
        <label htmlFor="fa-search" className="sr-only">Search formulas and algorithms</label>
        <input id="fa-search" type="search" placeholder="Search e.g. recall, backoff, budget…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <div className="stack">
        {list.map((c) => (
          <Card key={c.number} title={<><span className="chapter-num sm">{c.number}</span> {c.title}</>}>
            <div className="grid-2 tight">
              <div>
                <h3>{c.formula.name}</h3>
                <p className="formula" aria-label={`Formula: ${c.formula.expression}`}>{c.formula.expression}</p>
                <p>{c.formula.explanation}</p>
              </div>
              <div>
                <h3>{c.algorithm.name}</h3>
                <ol className="steps">{c.algorithm.steps.map((s) => <li key={s}>{s}</li>)}</ol>
              </div>
            </div>
          </Card>
        ))}
        {list.length === 0 && <p className="muted">No matches.</p>}
      </div>
    </div>
  );
}

export function ModelsView() {
  const q = useApiQuery('/api/overview');
  const modelsQ = useApiQuery('/api/models');
  const overview = asRecord(q.data);
  const liveModels = asArray(modelsQ.data);
  const chat = liveModels.map(asRecord).find((model) => typeof model.mode === 'string');
  const manifest = isRecord(overview.version_manifest) ? overview.version_manifest : null;
  return (
    <div className="page">
      <PageHeader eyebrow="Knowledge Base" title="Models" lead="Which model roles exist in the reference design, and which models this running backend actually reports." />
      <Card title="Active runtime configuration">
        <QueryView q={modelsQ} context="active model mode">
          {chat ? <KeyValue items={[
            ['Mode', pick(chat, 'mode') ?? 'Not reported'],
            ['Provider', pick(chat, 'provider') ?? 'Not reported'],
            ['Chat deployment', pick(chat, 'deployment') ?? 'No hosted deployment (local extraction)'],
            ['Agent role services', pick(chat, 'role_services') ?? 'Not reported'],
          ]} /> : <p className="muted">The backend did not report a chat configuration.</p>}
        </QueryView>
        <p className="small muted">Switch using <code>MODEL_MODE=deterministic|azure</code> in the server environment, then recreate the API and worker containers. Deterministic is the default. Azure chat requires deployment credentials; embeddings and agent role services remain local and deterministic.</p>
      </Card>
      <div className="grid-2">
        {MODEL_NOTES.map((m) => (
          <Card key={m.name} title={m.name}>
            <p className="eyebrow">{m.role}</p>
            <p>{m.notes}</p>
          </Card>
        ))}
      </div>
      <Card title="Models reported by the live backend (GET /api/models)">
        <QueryView q={modelsQ} context="model inventory">
          {liveModels.length === 0 ? (
            <p className="muted">The backend did not report any models.</p>
          ) : (
            <div className="table-wrap">
              <table className="table">
                <thead><tr><th scope="col">Model</th><th scope="col">Attributes</th></tr></thead>
                <tbody>
                  {liveModels.map((m, i) => {
                    const r = asRecord(m);
                    const name = pick(r, 'id', 'name', 'model') ?? (typeof m === 'string' ? m : `model ${i + 1}`);
                    return (
                      <tr key={name + i}>
                        <th scope="row" className="mono">{name}</th>
                        <td>{Object.entries(r).filter(([k]) => !['id', 'name'].includes(k)).map(([k, v]) => <span key={k} className="chip">{k}: {String(v)}</span>)}</td>
                      </tr>
                    );
                  })}
                </tbody>
              </table>
            </div>
          )}
          {q.state === 'success' && manifest && (
            <>
              <h3>Version manifest</h3>
              <div className="chips">{Object.entries(manifest).map(([k, v]) => <span key={k} className="chip"><strong>{k}</strong>&nbsp;{String(v)}</span>)}</div>
            </>
          )}
          {modelsQ.state === 'success' && <RawDetails value={modelsQ.data} />}
        </QueryView>
      </Card>
    </div>
  );
}

function DeploymentTeaching() {
  return (
    <Card title="Concrete service boundaries: seven agents, one MCP server">
      <p>The deployment defines an individual Python module and Compose service for each agent role. These are deterministic, proposal-only services—not independent resource authorities. This is the configured topology, not a live health report.</p>
      <div className="table-wrap">
        <table className="table">
          <caption>Agent module → service mapping (HTTP, internal port 8100 per container)</caption>
          <thead><tr><th scope="col">Role</th><th scope="col">Python module</th><th scope="col">Compose service</th></tr></thead>
          <tbody>{['planner', 'executor', 'verifier', 'router', 'supervisor', 'finance', 'engineering'].map((role) => (
            <tr key={role}><th scope="row">{role}</th><td><code>{`app/agents/${role}.py`}</code></td><td><code>{`agent-${role}`}</code></td></tr>
          ))}</tbody>
        </table>
      </div>
      <p><strong>One MCP server, two tools:</strong> <code>app/mcps/safe_tools.py</code> runs as <code>mcp-safe-tools</code> on internal port 8101, exposing SSE at <code>/sse</code>. Both <code>add</code> and <code>word_count</code> belong to this single server; a tool is not a separate container.</p>
      <p className="muted">Internal calls require an internal key. Agent containers have no database credentials. The gateway retains resource authorization and state, and independently verifies evidence spans. Authenticated <code>GET /api/deployment</code> reports the eight configured topology items and their role, module, container, and transport; an inventory entry alone does not prove service health.</p>
    </Card>
  );
}

export function CodeExplained() {
  const [ch, setCh] = useState(1);
  const c = CHAPTERS.find((x) => x.number === ch) ?? CHAPTERS[0];
  return (
    <div className="page">
      <PageHeader eyebrow="Knowledge Base" title="Code Explained" lead="Short, illustrative snippets showing where each chapter’s invariant lives in code. They are teaching sketches; the backend repository holds the real implementation." actions={<ChapterSelect id="code-ch" value={ch} onChange={setCh} />} />
      <DeploymentTeaching />
      <Card title={`Ch ${c.number} · ${c.code.title}`}>
        <div className="code-explained">
          <pre className="code-block"><code>{c.code.snippet}</code></pre>
          <ol className="annotations">{c.code.explanation.map((e) => <li key={e}>{e}</li>)}</ol>
        </div>
      </Card>
      <div className="grid-2">
        <Card title="Practical example"><p>{c.example}</p></Card>
        <Card title="Invariants this code protects"><ul className="ticks">{c.properties.map((p) => <li key={p}>{p}</li>)}</ul></Card>
      </div>
      <p><a className="btn btn-primary" href={`#/chapters/${c.number}`}>Open chapter {c.number} and run its lab</a></p>
    </div>
  );
}

export function GlossaryView() {
  const [q, setQ] = useState('');
  const terms = useMemo(() => GLOSSARY.filter((t) => !q || `${t.term} ${t.definition}`.toLowerCase().includes(q.toLowerCase())).sort((a, b) => a.term.localeCompare(b.term)), [q]);
  const letters = Array.from(new Set(terms.map((t) => t.term[0].toUpperCase())));
  return (
    <div className="page">
      <PageHeader eyebrow="Knowledge Base" title="Term glossary" lead={`${GLOSSARY.length} terms used across the chapters, each linked to the chapter that introduces it.`} />
      <div className="search-box">
        <Search size={16} aria-hidden />
        <label htmlFor="gl-search" className="sr-only">Search glossary</label>
        <input id="gl-search" type="search" placeholder="Search terms…" value={q} onChange={(e) => setQ(e.target.value)} />
      </div>
      <Abbreviations />
      {letters.map((L) => (
        <section key={L} className="glossary-letter" aria-labelledby={`gl-${L}`}>
          <h2 id={`gl-${L}`}>{L}</h2>
          <dl className="glossary">
            {terms.filter((t) => t.term[0].toUpperCase() === L).map((t) => (
              <div key={t.term} className="glossary-item">
                <dt>{t.term}</dt>
                <dd>{t.definition} {t.chapter && <a className="chip chip-link" href={`#/chapters/${t.chapter}`}>Ch {t.chapter}</a>}</dd>
              </div>
            ))}
          </dl>
        </section>
      ))}
      {terms.length === 0 && <p className="muted">No matching terms.</p>}
    </div>
  );
}

export function ToolsFrameworks() {
  return (
    <div className="page">
      <PageHeader eyebrow="Knowledge Base" title="Tools & Frameworks" lead="What the reference stack uses, why, and the caution that comes with each choice." />
      <DeploymentTeaching />
      <Card>
        <div className="table-wrap">
          <table className="table">
            <thead><tr><th scope="col">Tool</th><th scope="col">Category</th><th scope="col">Used for</th><th scope="col">Caution</th></tr></thead>
            <tbody>
              {TOOLS_FRAMEWORKS.map((t) => (
                <tr key={t.name}><th scope="row">{t.name}</th><td><span className="chip">{t.category}</span></td><td>{t.use}</td><td>{t.caution}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Per-chapter tooling">
        <div className="table-wrap">
          <table className="table compact">
            <thead><tr><th scope="col">Chapter</th><th scope="col">Tools and techniques</th></tr></thead>
            <tbody>
              {CHAPTERS.map((c) => (
                <tr key={c.number}><th scope="row"><a href={`#/chapters/${c.number}`}>{c.number}. {c.shortTitle}</a></th><td>{c.tools.map((t) => <span key={t} className="chip">{t}</span>)}</td></tr>
              ))}
            </tbody>
          </table>
        </div>
      </Card>
      <Card title="Live service adapters (from /api/overview)">
        <LiveServices />
      </Card>
    </div>
  );
}

function LiveServices() {
  const q = useApiQuery('/api/overview');
  const services = asArray(asRecord(q.data).services);
  return (
    <QueryView q={q} context="service adapters">
      {services.length === 0 ? <p className="muted">No services reported.</p> : (
        <ul className="service-list">
          {services.map((s, i) => {
            const r = asRecord(s);
            return (
              <li key={i}>
                <strong>{pick(r, 'name') ?? `service ${i + 1}`}</strong>
                <StatusBadge status={pick(r, 'status')} />
                {pick(r, 'adapter') && <span className="chip">{pick(r, 'adapter')}</span>}
              </li>
            );
          })}
        </ul>
      )}
    </QueryView>
  );
}

export function CheckUnderstanding({ initialSet }: { initialSet?: string }) {
  const [setId, setSetId] = useState(initialSet && ALL_QUIZZES.some((s) => s.id === initialSet) ? initialSet : 'overview');
  const set = ALL_QUIZZES.find((s) => s.id === setId) ?? ALL_QUIZZES[0];
  return (
    <div className="page">
      <PageHeader
        eyebrow="Knowledge Base"
        title="Check My Understanding"
        lead={`${ALL_QUIZZES.length} question sets (project overview + 24 chapters), ${ALL_QUIZZES.reduce((n, s) => n + s.questions.length, 0)} questions in total. Answer, check, read every explanation, then reset.`}
        actions={
          <div className="field field-inline">
            <label htmlFor="quiz-set">Question set</label>
            <select id="quiz-set" value={setId} onChange={(e) => setSetId(e.target.value)}>
              {ALL_QUIZZES.map((s) => <option key={s.id} value={s.id}>{s.title} ({s.questions.length})</option>)}
            </select>
          </div>
        }
      />
      <Card title={set.title}>
        <Quiz set={set} />
      </Card>
    </div>
  );
}
