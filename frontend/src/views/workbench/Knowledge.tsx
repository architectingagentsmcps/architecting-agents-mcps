import { useState } from 'react';
import { FileText, Network, Search, Trash2, Upload } from 'lucide-react';
import { Card, Field, KeyValue, PageHeader } from '../../components/Page';
import { ErrorBox, QueryView, RefreshButton, Spinner, StatusBadge } from '../../components/Status';
import { RawDetails } from '../../components/JsonInspector';
import { RecordTable, fmtTime } from '../../components/RecordTable';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { asArray, asRecord, listFrom, num, pick, preview, str, strArray, type JsonRecord } from '../../api/json';
import { enc } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

/* ---------------- Documents ---------------- */

export function DocumentsView({ selected }: { selected?: string }) {
  const [includeLabs, setIncludeLabs] = useState(false);
  const q = useApiQuery(includeLabs ? '/api/documents?include_labs=true' : '/api/documents');
  const { token } = useAuth();
  const [sourceId, setSourceId] = useState('policy-handbook');
  const [title, setTitle] = useState('Expense policy v1');
  const [content, setContent] = useState('');
  const [acl, setAcl] = useState('reader');
  const [create, runCreate] = useApiMutation();
  const [del, runDelete] = useApiMutation();

  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const ok = await runCreate('/api/documents', {
      method: 'POST',
      body: { source_id: sourceId, title, content, version: 1, acl: acl.split(',').map((s) => s.trim()).filter(Boolean) },
    });
    if (ok) q.reload();
  };
  const remove = async (id: string) => {
    if (!window.confirm(`Delete document ${id}? This calls DELETE /api/documents/${id}.`)) return;
    const ok = await runDelete(`/api/documents/${enc(id)}`, { method: 'DELETE' });
    if (ok) {
      q.reload();
      if (selected === id) window.location.hash = '/workbench/documents';
    }
  };
  const rows = listFrom(q.data);

  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapters 8 & 12" title="Documents & chunks" lead="Ingest source documents, then inspect exactly which chunks and character offsets retrieval can cite. Ingestion is ACL-filtered on the server; the reader token may be denied." actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />} />
      <div className="grid-2">
        <Card title="Ingest a document (POST /api/documents)" icon={<Upload size={18} aria-hidden />}>
          {token === 'demo-reader' && <p className="callout warn small">You are using <code>demo-reader</code>. The backend may deny ingestion with 403 — switch to <code>demo-admin</code> in the top bar to write.</p>}
          <form className="form-grid" onSubmit={submit}>
            <div className="form-row">
              <Field label="Source id" htmlFor="doc-source"><input id="doc-source" required value={sourceId} onChange={(e) => setSourceId(e.target.value)} /></Field>
              <Field label="ACL roles" htmlFor="doc-acl" hint="Comma-separated, e.g. reader"><input id="doc-acl" value={acl} onChange={(e) => setAcl(e.target.value)} aria-describedby="doc-acl-hint" /></Field>
            </div>
            <Field label="Title" htmlFor="doc-title"><input id="doc-title" required value={title} onChange={(e) => setTitle(e.target.value)} /></Field>
            <Field label="Content" htmlFor="doc-content" hint="Plain text. Version is sent as 1."><textarea id="doc-content" rows={6} required value={content} onChange={(e) => setContent(e.target.value)} placeholder="Employees may expense travel up to 500 EUR per trip with manager approval…" aria-describedby="doc-content-hint" /></Field>
            <div><button className="btn btn-primary" type="submit" disabled={create.pending || !content.trim()}>{create.pending ? 'Ingesting…' : 'Ingest document'}</button></div>
          </form>
          <div aria-live="polite">
            {create.error && <ErrorBox error={create.error} context="ingestion" />}
            {create.data !== null && !create.error && (
              <>
                <p className="callout good small">Stored document <code>{pick(asRecord(create.data), 'id') ?? '?'}</code>. <a href={`#/workbench/documents/${enc(pick(asRecord(create.data), 'id') ?? '')}`}>Inspect chunks</a></p>
                <RawDetails value={create.data} />
              </>
            )}
          </div>
        </Card>
        <Card title="Documents visible to this token" icon={<FileText size={18} aria-hidden />}>
          <label className="check small"><input type="checkbox" checked={includeLabs} onChange={(e) => setIncludeLabs(e.target.checked)} /> Include lab/evaluation fixture documents (<code>?include_labs=true</code>)</label>
          {del.error && <ErrorBox error={del.error} context="delete" />}
          <QueryView q={q} context="documents">
            <RecordTable
              caption="Documents"
              rows={rows}
              empty="No documents are visible to this token. Ingest one to enable retrieval."
              columns={[
                { key: 'title', label: 'Title', render: (r) => <a href={`#/workbench/documents/${enc(pick(r, 'id') ?? '')}`}>{pick(r, 'title') ?? pick(r, 'id')}</a> },
                { key: 'source_id', label: 'Source' },
                { key: 'version', label: 'v' },
                { key: 'acl', label: 'ACL', render: (r) => strArray(r.acl).join(', ') || '—' },
              ]}
              actions={(r) => {
                const id = pick(r, 'id');
                return id ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => void remove(id)} aria-label={`Delete document ${pick(r, 'title') ?? id}`}><Trash2 size={14} aria-hidden /> Delete</button> : null;
              }}
            />
          </QueryView>
        </Card>
      </div>
      {selected && <DocumentDetail id={selected} />}
    </div>
  );
}

function DocumentDetail({ id }: { id: string }) {
  const q = useApiQuery(`/api/documents/${enc(id)}?include_labs=true`);
  const doc = asRecord(q.data);
  const chunks = asArray(doc.chunks);
  const content = str(doc.content) ?? '';
  return (
    <Card title={`Document ${id}`} actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />}>
      <QueryView q={q} context="document detail">
        <KeyValue items={[
          ['Title', pick(doc, 'title') ?? '—'],
          ['Source / version', `${pick(doc, 'source_id') ?? '—'} · v${pick(doc, 'version') ?? '?'}`],
          ['ACL', strArray(doc.acl).join(', ') || '—'],
          ['Timestamp', fmtTime(doc.timestamp)],
          ['Content digest', <code key="d" className="mono small">{pick(doc, 'content_digest') ?? '—'}</code>],
        ]} />
        <h3>Chunks ({chunks.length})</h3>
        {chunks.length === 0 ? <p className="muted">The backend returned no chunks for this document.</p> : (
          <ol className="chunk-list">
            {chunks.map((c, i) => {
              const r = asRecord(c);
              const start = num(r.start);
              const end = num(r.end);
              const consistent = start !== undefined && end !== undefined && content ? content.slice(start, end) === str(r.text) : undefined;
              return (
                <li key={pick(r, 'id', 'chunk_id') ?? i} className="chunk">
                  <div className="chunk-head">
                    <code className="mono small">{pick(r, 'chunk_id', 'id') ?? `#${i}`}</code>
                    <span className="badge badge-neutral">chars {start ?? '?'}–{end ?? '?'}</span>
                    {consistent === true && <span className="badge badge-good">offsets match source</span>}
                    {consistent === false && <span className="badge badge-warn">offsets differ from content</span>}
                  </div>
                  <p className="chunk-text">{str(r.text) ?? preview(r)}</p>
                </li>
              );
            })}
          </ol>
        )}
        <RawDetails value={q.data} label="Inspect raw document" />
      </QueryView>
    </Card>
  );
}

/* ---------------- Retrieval & context ---------------- */

export function RetrievalView() {
  const [query, setQuery] = useState('What is the travel expense limit?');
  const [topK, setTopK] = useState(5);
  const [res, run] = useApiMutation();
  const [budget, setBudget] = useState(180);
  const [ctx, runCtx] = useApiMutation();
  const r = asRecord(res.data);
  const citations = asArray(r.citations);
  const candidates = asArray(r.candidates);
  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapters 8 & 12" title="Retrieval & context packing" lead="Ask against documents visible to your token. Answer generation follows the configured model mode: offline source-text extraction by default, or the configured Azure chat deployment. Check Models for live metadata. Retrieval remains lexical: score ≈ 0.65·token overlap + 0.35·cosine over 64-dim hashed bag-of-words, not pretrained semantic embeddings; latest source versions and freshness are checked." />
      <div className="grid-2">
        <Card title="Retrieve (POST /api/retrieve)" icon={<Search size={18} aria-hidden />}>
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void run('/api/retrieve', { method: 'POST', body: { query, top_k: topK } }); }}>
            <Field label="Query" htmlFor="rq"><input id="rq" required value={query} onChange={(e) => setQuery(e.target.value)} /></Field>
            <Field label="top_k" htmlFor="rk"><input id="rk" type="number" min={1} max={20} value={topK} onChange={(e) => setTopK(Number(e.target.value) || 1)} /></Field>
            <div><button className="btn btn-primary" disabled={res.pending}>{res.pending ? 'Retrieving…' : 'Retrieve'}</button></div>
          </form>
        </Card>
        <Card title="Pack context (POST /api/context)">
          <p className="small muted">Selects whole chunks under an estimated word budget; chunks that do not fit are omitted and reported, not silently truncated (Ch 12).</p>
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void runCtx('/api/context', { method: 'POST', body: { query, top_k: topK, token_budget: budget } }); }}>
            <Field label="Token budget" htmlFor="cb" hint="1–2000"><input id="cb" type="number" min={1} max={2000} value={budget} onChange={(e) => setBudget(Number(e.target.value) || 1)} aria-describedby="cb-hint" /></Field>
            <div><button className="btn btn-primary" disabled={ctx.pending}>{ctx.pending ? 'Packing…' : 'Pack context for query'}</button></div>
          </form>
          <div aria-live="polite">
            {ctx.error && <ErrorBox error={ctx.error} context="context packing" />}
            {ctx.data !== null && !ctx.error && <RawDetails value={ctx.data} label="Packed context (raw)" />}
          </div>
        </Card>
      </div>
      <div aria-live="polite">
        {res.pending && <Spinner label="Retrieving" />}
        {res.error && <ErrorBox error={res.error} context="retrieval" />}
        {res.data !== null && !res.error && (
          <Card title="Answer">
            <div className="envelope-head"><StatusBadge status={pick(r, 'status')} />{pick(r, 'reason_code') && <span className="badge badge-neutral mono">{pick(r, 'reason_code')}</span>}</div>
            {r.answer === null || r.answer === undefined ? <p className="callout warn">No answer — the system abstained. This is the correct behaviour when evidence is missing or not visible.</p> : <p className="answer">{preview(r.answer, 4000)}</p>}
            <div className="grid-2 tight">
              <div>
                <h3>Citations ({citations.length})</h3>
                {citations.length === 0 ? <p className="muted">No citations.</p> : <ol className="chunk-list">{citations.map((c, i) => <CitationItem key={i} c={asRecord(c)} />)}</ol>}
              </div>
              <div>
                <h3>Candidates ({candidates.length})</h3>
                <RecordTable caption="Retrieval candidates" rows={candidates} rowKey={(x, i) => `${pick(x, 'chunk_id', 'id') ?? ''}-${i}`} columns={[
                  { key: 'chunk_id', label: 'Chunk', render: (x) => <code className="mono small">{preview(pick(x, 'chunk_id', 'id'), 18)}</code> },
                  { key: 'score', label: 'Score', render: (x) => (num(x.score) !== undefined ? num(x.score)?.toFixed(3) : '—') },
                  { key: 'text', label: 'Text', render: (x) => preview(x.text, 70) },
                ]} />
              </div>
            </div>
            <RawDetails value={res.data} />
          </Card>
        )}
      </div>
    </div>
  );
}

function CitationItem({ c }: { c: JsonRecord }) {
  const docId = pick(c, 'document_id');
  return (
    <li className="chunk">
      <div className="chunk-head">
        {docId ? <a className="mono small" href={`#/workbench/documents/${enc(docId)}`}>{pick(c, 'source_id') ?? docId}</a> : <span className="mono small">{pick(c, 'source_id') ?? '?'}</span>}
        <span className="badge badge-neutral">v{pick(c, 'version') ?? '?'} · {pick(c, 'start') ?? '?'}–{pick(c, 'end') ?? '?'}</span>
        {num(c.score) !== undefined && <span className="badge badge-info">score {num(c.score)?.toFixed(3)}</span>}
      </div>
      <blockquote className="chunk-text">{str(c.text) ?? '—'}</blockquote>
    </li>
  );
}

/* ---------------- Graph & architecture decisions ---------------- */

export function GraphView() {
  const [start, setStart] = useState('');
  const [hops, setHops] = useState(3);
  const [path, setPath] = useState<string | null>(null);
  const traverse = useApiQuery(path);
  const adr = useApiQuery('/api/architecture-decisions');
  const [rel, runRel] = useApiMutation();
  const [src, setSrc] = useState('');
  const [tgt, setTgt] = useState('');
  const [docId, setDocId] = useState('');
  const [inferred, setInferred] = useState(false);
  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapters 9, 5 & 24" title="Knowledge graph & decisions" lead="Record provenance-carrying relations, traverse with a bounded hop count, and review architecture decision records from the backend." />
      <div className="grid-2">
        <Card title="Add relation (POST /api/graph/relations)" icon={<Network size={18} aria-hidden />}>
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); void runRel('/api/graph/relations', { method: 'POST', body: { source: src, target: tgt, document_id: docId, inferred } }); }}>
            <div className="form-row">
              <Field label="Source entity" htmlFor="g-src"><input id="g-src" required value={src} onChange={(e) => setSrc(e.target.value)} /></Field>
              <Field label="Target entity" htmlFor="g-tgt"><input id="g-tgt" required value={tgt} onChange={(e) => setTgt(e.target.value)} /></Field>
            </div>
            <Field label="Evidence document id" htmlFor="g-doc" hint="Relations should cite a visible document."><input id="g-doc" value={docId} onChange={(e) => setDocId(e.target.value)} aria-describedby="g-doc-hint" /></Field>
            <label className="check"><input type="checkbox" checked={inferred} onChange={(e) => setInferred(e.target.checked)} /> Inferred (not directly stated)</label>
            <div><button className="btn btn-primary" disabled={rel.pending}>Add relation</button></div>
          </form>
          <div aria-live="polite">
            {rel.error && <ErrorBox error={rel.error} context="relation" />}
            {rel.data !== null && !rel.error && <RawDetails value={rel.data} label="Created relation" />}
          </div>
        </Card>
        <Card title="Traverse (GET /api/graph)">
          <form className="form-grid" onSubmit={(e) => { e.preventDefault(); setPath(`/api/graph?start=${enc(start)}&max_hops=${hops}`); }}>
            <div className="form-row">
              <Field label="Start entity" htmlFor="g-start"><input id="g-start" required value={start} onChange={(e) => setStart(e.target.value)} /></Field>
              <Field label="Max hops" htmlFor="g-hops" hint="1–6"><input id="g-hops" type="number" min={1} max={6} value={hops} onChange={(e) => setHops(Math.max(1, Math.min(6, Number(e.target.value) || 1)))} aria-describedby="g-hops-hint" /></Field>
            </div>
            <div><button className="btn btn-primary">Traverse</button></div>
          </form>
          {path && <QueryView q={traverse} context="graph traversal"><GraphResult data={traverse.data} /></QueryView>}
        </Card>
      </div>
      <Card title="Architecture decisions (GET /api/architecture-decisions)" actions={<RefreshButton onClick={adr.reload} busy={adr.state === 'loading'} />}>
        <QueryView q={adr} context="architecture decisions">
          <RecordTable caption="Architecture decisions" rows={listFrom(adr.data)} rowKey={(r, i) => pick(r, 'id', 'title') ?? String(i)} columns={[
            { key: 'id', label: 'Id' },
            { key: 'title', label: 'Decision', render: (r) => pick(r, 'title', 'decision', 'name') ?? preview(r, 60) },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={pick(r, 'status')} /> },
          ]} />
        </QueryView>
      </Card>
    </div>
  );
}

function GraphResult({ data }: { data: unknown }) {
  const r = asRecord(data);
  const edges = asArray(r.edges ?? r.relations ?? r.paths);
  const nodes = asArray(r.nodes);
  return (
    <div>
      <p className="small">{nodes.length} nodes · {edges.length} edges returned.</p>
      {edges.length > 0 && (
        <ul className="edge-list">
          {edges.map((e, i) => {
            const x = asRecord(e);
            return <li key={i}><code>{pick(x, 'source', 'from') ?? '?'}</code> → <code>{pick(x, 'target', 'to') ?? '?'}</code>{x.inferred === true && <span className="badge badge-warn">inferred</span>}</li>;
          })}
        </ul>
      )}
      <RawDetails value={data} />
    </div>
  );
}
