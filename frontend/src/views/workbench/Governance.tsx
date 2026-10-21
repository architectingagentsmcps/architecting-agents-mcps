import { useState } from 'react';
import { Brain, CheckCircle, Database, Plug, ShieldCheck, Trash2, Wrench } from 'lucide-react';
import { Card, Field, PageHeader } from '../../components/Page';
import { ErrorBox, QueryView, RefreshButton, StatusBadge } from '../../components/Status';
import { JsonInspector, RawDetails } from '../../components/JsonInspector';
import { RecordTable, fmtTime } from '../../components/RecordTable';
import { JsonEditor, parseJson } from '../../components/JsonEditor';
import { useApiMutation, useApiQuery } from '../../hooks/useApi';
import { asRecord, isRecord, listFrom, num, pick, preview } from '../../api/json';
import { enc } from '../../api/client';
import { useAuth } from '../../context/AuthContext';

/* ---------------- Memory ---------------- */

export function MemoryView() {
  const q = useApiQuery('/api/memory');
  const [key, setKey] = useState('preferred_currency');
  const [value, setValue] = useState('EUR');
  const [ttl, setTtl] = useState(3600);
  const [create, runCreate] = useApiMutation();
  const [del, runDel] = useApiMutation();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = parseJson(value);
    const body = { key, value: parsed.ok && parsed.value !== undefined && typeof parsed.value !== 'number' ? parsed.value : value, ttl_seconds: ttl };
    if (await runCreate('/api/memory', { method: 'POST', body })) q.reload();
  };
  const remove = async (id: string) => {
    if (!window.confirm(`Delete memory record ${id}?`)) return;
    if (await runDel(`/api/memory/${enc(id)}`, { method: 'DELETE' })) q.reload();
  };
  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapter 7" title="Memory" lead="Scoped, expiring memory records. Every write carries a TTL so stale facts age out instead of silently steering future runs." actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />} />
      <div className="grid-2">
        <Card title="Remember (POST /api/memory)" icon={<Brain size={18} aria-hidden />}>
          <form className="form-grid" onSubmit={submit}>
            <Field label="Key" htmlFor="m-key"><input id="m-key" required value={key} onChange={(e) => setKey(e.target.value)} /></Field>
            <Field label="Value" htmlFor="m-val" hint="Text, or JSON object/array."><textarea id="m-val" rows={3} required value={value} onChange={(e) => setValue(e.target.value)} aria-describedby="m-val-hint" /></Field>
            <Field label="TTL seconds" htmlFor="m-ttl"><input id="m-ttl" type="number" min={1} value={ttl} onChange={(e) => setTtl(Number(e.target.value) || 1)} /></Field>
            <div><button className="btn btn-primary" disabled={create.pending}>{create.pending ? 'Saving…' : 'Save memory'}</button></div>
          </form>
          <div aria-live="polite">
            {create.error && <ErrorBox error={create.error} context="memory write" />}
            {create.data !== null && !create.error && <RawDetails value={create.data} label="Stored record" />}
          </div>
        </Card>
        <Card title="Records (GET /api/memory)" icon={<Database size={18} aria-hidden />}>
          {del.error && <ErrorBox error={del.error} context="memory delete" />}
          <QueryView q={q} context="memory">
            <RecordTable caption="Memory records" rows={listFrom(q.data)} empty="No memory records for this tenant." columns={[
              { key: 'key', label: 'Key', render: (r) => <code>{pick(r, 'key') ?? '—'}</code> },
              { key: 'value', label: 'Value', render: (r) => preview(r.value, 50) },
              { key: 'scope', label: 'Scope' },
              { key: 'expires_at', label: 'Expires', render: (r) => <span className="small">{fmtTime(r.expires_at)}</span> },
            ]} actions={(r) => { const id = pick(r, 'id'); return id ? <button type="button" className="btn btn-ghost btn-sm" onClick={() => void remove(id)} aria-label={`Delete memory ${pick(r, 'key') ?? id}`}><Trash2 size={14} aria-hidden /></button> : null; }} />
          </QueryView>
        </Card>
      </div>
    </div>
  );
}

/* ---------------- Tools & MCP ---------------- */

export function ToolsView() {
  const q = useApiQuery('/api/tools');
  const tools = listFrom(q.data).map(asRecord);
  const [name, setName] = useState('');
  const [args, setArgs] = useState('{\n  "expression": "2 * (3 + 4)"\n}');
  const [res, run] = useApiMutation();
  const [mcpName, setMcpName] = useState('add');
  const [mcpArgs, setMcpArgs] = useState('{\n  "a": 2,\n  "b": 3\n}');
  const mcpTools = useApiQuery('/api/mcp/tools');
  const mcpNames = listFrom(mcpTools.data).map((t) => (typeof t === 'string' ? t : pick(asRecord(t), 'name'))).filter((n): n is string => Boolean(n));
  const [mcp, runMcp] = useApiMutation();
  const selected = tools.find((t) => pick(t, 'name') === name);
  const toolNames = tools.map((t) => pick(t, 'name')).filter((n): n is string => Boolean(n));
  const effectiveName = name || toolNames[0] || '';

  const invoke = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseJson(args);
    if (!p.ok || !effectiveName) return;
    if (selected?.requires_approval === true && !window.confirm(`${effectiveName} requires approval. Invoking will create a pending approval rather than executing. Continue?`)) return;
    void run(`/api/tools/${enc(effectiveName)}/invoke`, { method: 'POST', body: { arguments: isRecord(p.value) ? p.value : {} } });
  };
  const invokeMcp = (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseJson(mcpArgs);
    if (!p.ok || !mcpName.trim()) return;
    void runMcp('/api/mcp/invoke', { method: 'POST', body: { name: mcpName.trim(), arguments: isRecord(p.value) ? p.value : {} } });
  };

  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapters 3, 10 & 11" title="Tools & MCP" lead="Versioned tool contracts with risk levels and approval requirements. Invocations go through server-side policy; denials and pending approvals are real outcomes, not errors to hide." actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />} />
      <Card title="Tool registry (GET /api/tools)" icon={<Wrench size={18} aria-hidden />}>
        <QueryView q={q} context="tools">
          <RecordTable caption="Tools" rows={tools} rowKey={(r, i) => pick(r, 'name') ?? String(i)} empty="No tools registered." columns={[
            { key: 'name', label: 'Name', render: (r) => <code>{pick(r, 'name')}</code> },
            { key: 'version', label: 'Version' },
            { key: 'risk', label: 'Risk', render: (r) => <StatusBadge status={pick(r, 'risk')} /> },
            { key: 'requires_approval', label: 'Approval', render: (r) => (r.requires_approval === true ? <span className="badge badge-warn">required</span> : <span className="badge badge-neutral">no</span>) },
            { key: 'owner', label: 'Owner' },
          ]} />
        </QueryView>
      </Card>
      <div className="grid-2">
        <Card title="Invoke tool (POST /api/tools/{name}/invoke)">
          <form className="form-grid" onSubmit={invoke}>
            <Field label="Tool" htmlFor="t-name">
              <select id="t-name" value={effectiveName} onChange={(e) => setName(e.target.value)} disabled={toolNames.length === 0}>
                {toolNames.length === 0 && <option value="">No tools loaded</option>}
                {toolNames.map((n) => <option key={n} value={n}>{n}</option>)}
              </select>
            </Field>
            {selected && isRecord(selected.schema) && <details className="raw-details"><summary>Argument schema</summary><JsonInspector value={selected.schema} title="schema" /></details>}
            <JsonEditor label="Arguments (JSON object)" value={args} onChange={setArgs} rows={5} hint="Match the tool's schema above, e.g. calculate {expression}, add {a, b}, word_count {text}." />
            <div><button className="btn btn-primary" disabled={res.pending || !effectiveName || !parseJson(args).ok}>{res.pending ? 'Invoking…' : 'Invoke'}</button></div>
          </form>
          <div aria-live="polite">
            {res.error && <ErrorBox error={res.error} context="tool invocation" />}
            {res.data !== null && !res.error && <ResultBlock data={res.data} />}
          </div>
        </Card>
        <Card title="MCP invoke (POST /api/mcp/invoke)" icon={<Plug size={18} aria-hidden />}>
          <p className="small muted">Calls the dedicated <code>mcp-safe-tools</code> container over authenticated SSE in Docker Compose (stdio in offline mode). Only MCP-exposed tools (e.g. <code>add</code> {'{a,b}'}, <code>word_count</code> {'{text}'}) are allowed; registry tools such as <code>calculate</code> answer 403 — the boundary working, not a UI fault.</p>
          <p className="small">Discovered via <code>GET /api/mcp/tools</code>: {mcpTools.state === 'loading' ? 'loading…' : mcpTools.state === 'error' ? <span className="badge badge-bad">{mcpTools.error?.status ?? 'offline'} — {mcpTools.error?.message}</span> : mcpNames.length ? mcpNames.map((n) => <code key={n} className="chip">{n}</code>) : 'none reported'}</p>
          <form className="form-grid" onSubmit={invokeMcp}>
            <Field label="MCP tool name" htmlFor="mcp-name"><input id="mcp-name" list="mcp-names" required value={mcpName} onChange={(e) => setMcpName(e.target.value)} /></Field>
            <datalist id="mcp-names">{(mcpNames.length ? mcpNames : ['add', 'word_count']).map((n) => <option key={n} value={n} />)}</datalist>
            <JsonEditor label="Arguments (JSON object)" value={mcpArgs} onChange={setMcpArgs} rows={4} />
            <div><button className="btn btn-primary" disabled={mcp.pending || !parseJson(mcpArgs).ok}>{mcp.pending ? 'Calling…' : 'Call via MCP'}</button></div>
          </form>
          <div aria-live="polite">
            {mcp.error && <ErrorBox error={mcp.error} context="MCP invocation" />}
            {mcp.data !== null && !mcp.error && <ResultBlock data={mcp.data} />}
          </div>
        </Card>
      </div>
    </div>
  );
}

function ResultBlock({ data }: { data: unknown }) {
  const r = asRecord(data);
  return (
    <div className="envelope">
      <div className="envelope-head">
        <StatusBadge status={pick(r, 'status', 'outcome')} />
        {pick(r, 'reason_code') && <span className="badge badge-neutral mono">{pick(r, 'reason_code')}</span>}
        {pick(r, 'approval_id') && <a className="chip chip-link" href="#/workbench/approvals">approval {pick(r, 'approval_id')}</a>}
      </div>
      <JsonInspector value={data} title="Response" />
    </div>
  );
}

/* ---------------- Approvals ---------------- */

export function ApprovalsView() {
  const q = useApiQuery('/api/approvals');
  const { token } = useAuth();
  const [res, run] = useApiMutation();
  const approve = async (id: string) => {
    if (!window.confirm(`Approve ${id}? This authorises the pending side effect.`)) return;
    if (await run(`/api/approvals/${enc(id)}/approve`, { method: 'POST', body: {} })) q.reload();
  };
  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapters 19 & 20" title="Approvals" lead="High-risk actions wait here for a human decision. Approval is enforced by the server: the reader token cannot approve." actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />} />
      {token !== 'demo-admin' && <p className="callout warn">Approving requires <code>demo-admin</code>. With the current token the backend should answer 403.</p>}
      <div aria-live="polite">
        {res.error && <ErrorBox error={res.error} context="approval" />}
        {res.data !== null && !res.error && <RawDetails value={res.data} label="Approval result" />}
      </div>
      <Card title="Approval queue (GET /api/approvals)" icon={<ShieldCheck size={18} aria-hidden />}>
        <QueryView q={q} context="approvals">
          <RecordTable caption="Approvals" rows={listFrom(q.data)} empty="No approvals. Invoke a tool that requires approval (e.g. publish_report) to create one." columns={[
            { key: 'id', label: 'Id', render: (r) => <code className="small">{preview(pick(r, 'id'), 14)}</code> },
            { key: 'tool', label: 'Action', render: (r) => pick(r, 'tool', 'action', 'name') ?? '—' },
            { key: 'status', label: 'Status', render: (r) => <StatusBadge status={pick(r, 'status')} /> },
            { key: 'requested_by', label: 'Requested by', render: (r) => pick(r, 'requested_by', 'requester', 'actor') ?? '—' },
            { key: 'created_at', label: 'Created', render: (r) => <span className="small">{fmtTime(r.created_at)}</span> },
          ]} actions={(r) => {
            const id = pick(r, 'id');
            const st = pick(r, 'status');
            return id && (st === undefined || st === 'pending') ? <button type="button" className="btn btn-primary btn-sm" disabled={res.pending} onClick={() => void approve(id)}><CheckCircle size={14} aria-hidden /> Approve</button> : null;
          }} />
        </QueryView>
      </Card>
    </div>
  );
}

/* ---------------- Shared state ---------------- */

export function SharedStateView() {
  const q = useApiQuery('/api/shared-state');
  const [key, setKey] = useState('plan.owner');
  const [value, setValue] = useState('"agent-planner"');
  const [expected, setExpected] = useState(0);
  const [res, run] = useApiMutation();
  const submit = async (e: React.FormEvent) => {
    e.preventDefault();
    const p = parseJson(value);
    if (!p.ok) return;
    if (await run(`/api/shared-state/${enc(key)}`, { method: 'PUT', body: { value: p.value ?? null, expected_version: expected } })) q.reload();
  };
  const conflict = res.error?.status === 409;
  return (
    <div className="page">
      <PageHeader eyebrow="Workbench · Chapter 17" title="Shared state" lead="Versioned blackboard for multi-agent coordination. Writes use optimistic concurrency: send the version you read; a stale version yields 409 instead of a lost update." actions={<RefreshButton onClick={q.reload} busy={q.state === 'loading'} />} />
      <div className="grid-2">
        <Card title="Write (PUT /api/shared-state/{key})">
          <form className="form-grid" onSubmit={submit}>
            <Field label="Key" htmlFor="ss-key"><input id="ss-key" required value={key} onChange={(e) => setKey(e.target.value)} /></Field>
            <JsonEditor label="Value (JSON)" value={value} onChange={setValue} rows={3} />
            <Field label="Expected version" htmlFor="ss-ver" hint="0 for a new key; otherwise the version you last read."><input id="ss-ver" type="number" min={0} value={expected} onChange={(e) => setExpected(Math.max(0, Number(e.target.value) || 0))} aria-describedby="ss-ver-hint" /></Field>
            <div><button className="btn btn-primary" disabled={res.pending || !parseJson(value).ok}>{res.pending ? 'Writing…' : 'Write with version check'}</button></div>
          </form>
          <div aria-live="polite">
            {conflict && <p className="callout warn">Conflict detected: someone else changed <code>{key}</code>. Reload, re-read the current version, reconcile, then retry.</p>}
            {res.error && <ErrorBox error={res.error} context="shared-state write" />}
            {res.data !== null && !res.error && <RawDetails value={res.data} label="Write result" />}
          </div>
        </Card>
        <Card title="Current entries (GET /api/shared-state)">
          <QueryView q={q} context="shared state">
            <RecordTable caption="Shared state" rows={listFrom(q.data)} rowKey={(r, i) => pick(r, 'key', 'id') ?? String(i)} empty="No shared state yet." columns={[
              { key: 'key', label: 'Key', render: (r) => <code>{pick(r, 'key')}</code> },
              { key: 'value', label: 'Value', render: (r) => preview(r.value, 40) },
              { key: 'version', label: 'Version', render: (r) => String(num(r.version) ?? num(r.record_version) ?? '—') },
              { key: 'writer', label: 'Writer' },
            ]} actions={(r) => (
              <button type="button" className="btn btn-ghost btn-sm" onClick={() => { setKey(pick(r, 'key') ?? ''); setValue(JSON.stringify(r.value ?? null, null, 2)); setExpected(num(r.version) ?? num(r.record_version) ?? 0); }}>Edit</button>
            )} />
          </QueryView>
        </Card>
      </div>
    </div>
  );
}
