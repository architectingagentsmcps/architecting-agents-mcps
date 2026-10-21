import { useId } from 'react';

/** Horizontal flow of labelled steps that wraps into rows; an animated packet travels the path (disabled under reduced motion). */
export function FlowDiagram({ steps, title, tone = 'teal', perRow = 4 }: { steps: string[]; title: string; tone?: 'teal' | 'amber' | 'navy'; perRow?: number }) {
  const id = useId().replace(/:/g, '');
  const boxW = 170;
  const boxH = 64;
  const gapX = 46;
  const gapY = 48;
  const cols = Math.min(perRow, steps.length);
  const rows = Math.ceil(steps.length / cols);
  const width = cols * boxW + (cols - 1) * gapX + 20;
  const height = rows * boxH + (rows - 1) * gapY + 20;
  const pos = steps.map((_, i) => {
    const r = Math.floor(i / cols);
    const cRaw = i % cols;
    const c = r % 2 === 0 ? cRaw : cols - 1 - cRaw; // serpentine layout keeps arrows short
    return { x: 10 + c * (boxW + gapX), y: 10 + r * (boxH + gapY) };
  });
  const centers = pos.map((p) => ({ x: p.x + boxW / 2, y: p.y + boxH / 2 }));
  const pathD = centers.map((c, i) => `${i === 0 ? 'M' : 'L'}${c.x},${c.y}`).join(' ');
  const wrap = (s: string): string[] => {
    const words = s.split(/\s+/);
    const lines: string[] = [];
    let cur = '';
    for (const w of words) {
      if ((cur + ' ' + w).trim().length > 20) {
        if (cur) lines.push(cur);
        cur = w;
      } else cur = (cur + ' ' + w).trim();
    }
    if (cur) lines.push(cur);
    return lines.slice(0, 3);
  };
  return (
    <figure className={`diagram diagram-${tone}`}>
      <svg viewBox={`0 0 ${width} ${height}`} role="img" aria-labelledby={`${id}-t`} preserveAspectRatio="xMidYMid meet">
        <title id={`${id}-t`}>{`${title}: ${steps.join(' → ')}`}</title>
        <defs>
          <marker id={`${id}-arrow`} viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto-start-reverse">
            <path d="M0,0 L10,5 L0,10 z" className="dg-arrowhead" />
          </marker>
        </defs>
        {centers.slice(1).map((c, i) => {
          const a = centers[i];
          const sameRow = Math.abs(a.y - c.y) < 1;
          const dx = sameRow ? Math.sign(c.x - a.x) * (boxW / 2 + 2) : 0;
          const dy = sameRow ? 0 : boxH / 2 + 2;
          return <line key={i} x1={a.x + dx} y1={a.y + dy} x2={c.x - dx} y2={c.y - dy} className="dg-edge flow" markerEnd={`url(#${id}-arrow)`} />;
        })}
        {pos.map((p, i) => (
          <g key={i} className="dg-node" style={{ animationDelay: `${i * 0.35}s` }}>
            <rect x={p.x} y={p.y} width={boxW} height={boxH} rx={12} />
            <text x={p.x + 14} y={p.y + 18} className="dg-index">{String(i + 1).padStart(2, '0')}</text>
            {wrap(steps[i]).map((line, li, arr) => (
              <text key={li} x={p.x + boxW / 2} y={p.y + boxH / 2 + 6 + (li - (arr.length - 1) / 2) * 15} textAnchor="middle" className="dg-label">{line}</text>
            ))}
          </g>
        ))}
        {steps.length > 1 && (
          <circle r="6" className="dg-packet">
            <animateMotion dur={`${Math.max(4, steps.length * 1.2)}s`} repeatCount="indefinite" path={pathD} />
          </circle>
        )}
      </svg>
      <figcaption>{title}</figcaption>
    </figure>
  );
}

/** Reference architecture of the workbench stack. */
export function ArchitectureDiagram() {
  const boxes: { x: number; y: number; w: number; h: number; label: string; sub: string; cls: string }[] = [
    { x: 20, y: 30, w: 170, h: 70, label: 'Workbench UI', sub: 'React · Vite · :8080', cls: 'dg-ui' },
    { x: 230, y: 30, w: 170, h: 70, label: 'nginx proxy', sub: '/api · /docs · /openapi.json', cls: 'dg-edgebox' },
    { x: 440, y: 30, w: 190, h: 70, label: 'FastAPI gateway', sub: 'bearer → principal/tenant', cls: 'dg-core' },
    { x: 670, y: 30, w: 170, h: 70, label: 'Policy PDP / PEP', sub: 'fail-closed, audited', cls: 'dg-sec' },
    { x: 440, y: 150, w: 190, h: 70, label: 'Bounded runtime', sub: 'state · budgets · envelope', cls: 'dg-core' },
    { x: 150, y: 270, w: 170, h: 70, label: 'Tools & MCP', sub: 'registry · approvals', cls: 'dg-cap' },
    { x: 350, y: 270, w: 170, h: 70, label: 'Knowledge', sub: 'RAG · graph · memory', cls: 'dg-cap' },
    { x: 550, y: 270, w: 170, h: 70, label: 'Temporal', sub: 'workflows · UI :8088', cls: 'dg-cap' },
    { x: 750, y: 270, w: 170, h: 70, label: 'Shared state', sub: 'versioned CAS', cls: 'dg-cap' },
    { x: 350, y: 390, w: 370, h: 60, label: 'PostgreSQL', sub: 'tenant-scoped rows · :55432 on host', cls: 'dg-store' },
    { x: 760, y: 150, w: 160, h: 70, label: 'Telemetry', sub: 'events · OTel collector', cls: 'dg-obs' },
    { x: 20, y: 150, w: 170, h: 70, label: 'Evaluation gate', sub: 'fixtures · reports', cls: 'dg-obs' },
  ];
  const edges: [number, number, number, number][] = [
    [190, 65, 230, 65], [400, 65, 440, 65], [630, 65, 670, 65], [535, 100, 535, 150],
    [535, 220, 235, 270], [535, 220, 435, 270], [535, 220, 635, 270], [535, 220, 835, 270],
    [435, 340, 470, 390], [635, 340, 600, 390], [630, 185, 760, 185], [440, 185, 190, 185], [835, 340, 700, 390], [235, 340, 380, 390],
  ];
  return (
    <figure className="diagram diagram-arch">
      <svg viewBox="0 0 940 470" role="img" aria-labelledby="arch-title arch-desc">
        <title id="arch-title">Enterprise Intelligence Workbench reference architecture</title>
        <desc id="arch-desc">The UI calls the nginx proxy, which forwards to the FastAPI gateway. Identity and policy are enforced before the bounded runtime uses tools and MCP, knowledge, Temporal workflows, and shared state, all persisted in PostgreSQL. Telemetry and the evaluation gate observe the runtime.</desc>
        <rect x="425" y="15" width="430" height="220" rx="16" className="dg-zone" />
        <text x="440" y="232" className="dg-zone-label">trusted server boundary</text>
        {edges.map(([x1, y1, x2, y2], i) => <line key={i} x1={x1} y1={y1} x2={x2} y2={y2} className="dg-edge flow" />)}
        {boxes.map((b) => (
          <g key={b.label} className={`dg-node ${b.cls}`}>
            <rect x={b.x} y={b.y} width={b.w} height={b.h} rx={12} />
            <text x={b.x + b.w / 2} y={b.y + b.h / 2 - 3} textAnchor="middle" className="dg-label dg-strong">{b.label}</text>
            <text x={b.x + b.w / 2} y={b.y + b.h / 2 + 16} textAnchor="middle" className="dg-sub">{b.sub}</text>
          </g>
        ))}
      </svg>
      <figcaption>Reference architecture. Arrows show request/control flow; the dashed animation indicates direction. Model output never crosses the policy box as authority.</figcaption>
    </figure>
  );
}

/** Legal-state machine used for runs (CH02/CH04). */
export function StateMachineDiagram() {
  const nodes = [
    { id: 'queued', x: 60, y: 90 }, { id: 'running', x: 220, y: 90 }, { id: 'waiting', x: 380, y: 30 },
    { id: 'completed', x: 560, y: 30 }, { id: 'partial', x: 560, y: 90 }, { id: 'needs_reconciliation', x: 400, y: 170 },
    { id: 'failed', x: 560, y: 150 }, { id: 'cancelled', x: 220, y: 180 },
  ];
  const at = (id: string) => nodes.find((n) => n.id === id) ?? nodes[0];
  const edges: [string, string][] = [['queued', 'running'], ['running', 'waiting'], ['waiting', 'running'], ['running', 'completed'], ['running', 'partial'], ['waiting', 'needs_reconciliation'], ['running', 'failed'], ['running', 'cancelled']];
  return (
    <figure className="diagram diagram-navy">
      <svg viewBox="0 0 680 220" role="img" aria-labelledby="sm-t">
        <title id="sm-t">Run state machine: queued to running; running to waiting, completed, partial, failed, or cancelled; waiting back to running or to needs_reconciliation after an uncertain write.</title>
        <defs>
          <marker id="sm-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" className="dg-arrowhead" /></marker>
        </defs>
        {edges.map(([a, b], i) => {
          const p = at(a);
          const q = at(b);
          const bend = a === 'waiting' && b === 'running' ? 30 : 0;
          return <path key={i} d={`M${p.x + 50},${p.y} Q${(p.x + q.x) / 2 + 50},${(p.y + q.y) / 2 + bend} ${q.x + 45},${q.y}`} className="dg-edge flow" fill="none" markerEnd="url(#sm-arrow)" />;
        })}
        {nodes.map((n) => {
          const terminal = ['completed', 'partial', 'failed', 'cancelled', 'needs_reconciliation'].includes(n.id);
          return (
            <g key={n.id} className={`dg-node ${terminal ? 'dg-terminal' : ''}`}>
              <rect x={n.x - 10} y={n.y - 16} width={n.id.length > 12 ? 170 : 110} height={32} rx={16} />
              <text x={n.x + (n.id.length > 12 ? 75 : 45)} y={n.y + 5} textAnchor="middle" className="dg-label">{n.id}</text>
            </g>
          );
        })}
      </svg>
      <figcaption>Terminal states (outlined) never return to running. An uncertain remote write moves to needs_reconciliation instead of a blind retry.</figcaption>
    </figure>
  );
}

/** Trust boundary: untrusted inputs vs enforcement. */
export function TrustBoundaryDiagram() {
  const untrusted = ['User prompt', 'Model proposal', 'Retrieved chunk', 'Tool / MCP output', 'Peer agent message'];
  return (
    <figure className="diagram diagram-amber">
      <svg viewBox="0 0 680 260" role="img" aria-labelledby="tb-t">
        <title id="tb-t">Untrusted inputs on the left must pass validation, identity, and policy enforcement before reaching protected resources on the right.</title>
        <rect x="10" y="10" width="220" height="240" rx="14" className="dg-zone-untrusted" />
        <text x="24" y="34" className="dg-zone-label">untrusted data</text>
        {untrusted.map((u, i) => (
          <g key={u} className="dg-node dg-untrusted">
            <rect x="26" y={48 + i * 40} width="188" height="30" rx="8" />
            <text x="120" y={68 + i * 40} textAnchor="middle" className="dg-label">{u}</text>
          </g>
        ))}
        <rect x="270" y="40" width="150" height="180" rx="14" className="dg-gate" />
        <text x="345" y="80" textAnchor="middle" className="dg-label dg-strong">Enforcement</text>
        <text x="345" y="110" textAnchor="middle" className="dg-sub">schema validation</text>
        <text x="345" y="132" textAnchor="middle" className="dg-sub">verified identity</text>
        <text x="345" y="154" textAnchor="middle" className="dg-sub">policy (PDP → PEP)</text>
        <text x="345" y="176" textAnchor="middle" className="dg-sub">approval if high risk</text>
        <text x="345" y="198" textAnchor="middle" className="dg-sub">audit + trace_id</text>
        <g className="dg-node dg-store">
          <rect x="470" y="90" width="190" height="80" rx="12" />
          <text x="565" y="126" textAnchor="middle" className="dg-label dg-strong">Protected resources</text>
          <text x="565" y="148" textAnchor="middle" className="dg-sub">tickets · reports · data</text>
        </g>
        <line x1="230" y1="130" x2="270" y2="130" className="dg-edge flow" />
        <line x1="420" y1="130" x2="470" y2="130" className="dg-edge flow" />
      </svg>
      <figcaption>Nothing on the left carries authority. Denials stop at the enforcement gate and produce no side effect.</figcaption>
    </figure>
  );
}

/** Circuit breaker state cycle (CH21). */
export function CircuitBreakerDiagram() {
  return (
    <figure className="diagram diagram-teal">
      <svg viewBox="0 0 560 200" role="img" aria-labelledby="cb-t">
        <title id="cb-t">Circuit breaker: closed opens after repeated failures; open becomes half-open after cooldown; half-open closes on success or reopens on failure.</title>
        <defs>
          <marker id="cb-arrow" viewBox="0 0 10 10" refX="9" refY="5" markerWidth="7" markerHeight="7" orient="auto"><path d="M0,0 L10,5 L0,10 z" className="dg-arrowhead" /></marker>
        </defs>
        {[
          { x: 90, label: 'closed', sub: 'calls flow' },
          { x: 280, label: 'open', sub: 'fail fast' },
          { x: 470, label: 'half-open', sub: 'one probe' },
        ].map((n) => (
          <g key={n.label} className="dg-node">
            <circle cx={n.x} cy={100} r={52} />
            <text x={n.x} y={98} textAnchor="middle" className="dg-label dg-strong">{n.label}</text>
            <text x={n.x} y={118} textAnchor="middle" className="dg-sub">{n.sub}</text>
          </g>
        ))}
        <path d="M140,80 Q185,40 230,80" className="dg-edge flow" fill="none" markerEnd="url(#cb-arrow)" />
        <text x="185" y="40" textAnchor="middle" className="dg-sub">failures ≥ N</text>
        <path d="M330,80 Q375,40 420,80" className="dg-edge flow" fill="none" markerEnd="url(#cb-arrow)" />
        <text x="375" y="40" textAnchor="middle" className="dg-sub">cooldown</text>
        <path d="M430,140 Q280,210 130,140" className="dg-edge flow" fill="none" markerEnd="url(#cb-arrow)" />
        <text x="280" y="196" textAnchor="middle" className="dg-sub">probe succeeds</text>
        <path d="M425,118 Q375,150 325,118" className="dg-edge" fill="none" markerEnd="url(#cb-arrow)" />
        <text x="375" y="160" textAnchor="middle" className="dg-sub">probe fails</text>
      </svg>
      <figcaption>Breakers protect dependencies from retry storms; the open state returns a typed unavailable outcome.</figcaption>
    </figure>
  );
}
