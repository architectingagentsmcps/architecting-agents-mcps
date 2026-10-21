import { useEffect, useRef, useState, type ReactNode } from 'react';
import {
  Activity, BookOpen, Brain, Code2, Cpu, ExternalLink, FileText, FlaskConical, GitBranch, GraduationCap, Layers, LayoutDashboard,
  ListChecks, Menu, Network, PlayCircle, Search, ShieldCheck, Sigma, Sparkles, SquareStack, Table2, Terminal, Wrench, X, Info, BookA, Library,
} from 'lucide-react';
import { useHashRoute } from './hooks/useHashRoute';
import { useAuth } from './context/AuthContext';
import { useApiQuery } from './hooks/useApi';
import { DEMO_TOKENS, type DemoToken } from './api/client';
import { asRecord, pick } from './api/json';
import { CHAPTERS, PARTS } from './data/project';
import { Dashboard } from './views/Dashboard';
import { ChapterPage, ChaptersIndex } from './views/ChapterPage';
import {
  AboutProject, ArchitectureView, CheckUnderstanding, CodeExplained, ConceptPreview, ConceptsAtGlance, FormulasAlgorithms, GlossaryView, ModelsView, ToolsFrameworks,
} from './views/kb/KnowledgeBase';
import { DocumentsView, GraphView, RetrievalView } from './views/workbench/Knowledge';
import { EvaluationsView, EventsView, RunsView, TEMPORAL_UI_URL, WorkflowsView } from './views/workbench/Operations';
import { ApprovalsView, MemoryView, SharedStateView, ToolsView } from './views/workbench/Governance';
import { ApiExplorer } from './views/workbench/ApiExplorer';

interface NavItem { href: string; label: string; icon: ReactNode }

export const KB_ITEMS: NavItem[] = [
  { href: '#/kb/about', label: 'About this Project', icon: <Info size={16} aria-hidden /> },
  { href: '#/kb/concept-preview', label: 'Concept Preview', icon: <Sparkles size={16} aria-hidden /> },
  { href: '#/kb/concepts', label: 'All concepts at a glance', icon: <SquareStack size={16} aria-hidden /> },
  { href: '#/kb/architecture', label: 'Architecture', icon: <Layers size={16} aria-hidden /> },
  { href: '#/kb/formulas', label: 'Formulas & Algorithms', icon: <Sigma size={16} aria-hidden /> },
  { href: '#/kb/models', label: 'Models', icon: <Cpu size={16} aria-hidden /> },
  { href: '#/kb/code', label: 'Code Explained', icon: <Code2 size={16} aria-hidden /> },
  { href: '#/kb/glossary', label: 'Term glossary', icon: <BookA size={16} aria-hidden /> },
  { href: '#/kb/tools', label: 'Tools & Frameworks', icon: <Wrench size={16} aria-hidden /> },
  { href: '#/kb/check', label: 'Check My Understanding', icon: <GraduationCap size={16} aria-hidden /> },
];

const WB_ITEMS: NavItem[] = [
  { href: '#/workbench/documents', label: 'Documents & chunks', icon: <FileText size={16} aria-hidden /> },
  { href: '#/workbench/retrieval', label: 'Retrieval & context', icon: <Search size={16} aria-hidden /> },
  { href: '#/workbench/graph', label: 'Graph & decisions', icon: <Network size={16} aria-hidden /> },
  { href: '#/workbench/runs', label: 'Runs', icon: <PlayCircle size={16} aria-hidden /> },
  { href: '#/workbench/workflows', label: 'Temporal workflows', icon: <GitBranch size={16} aria-hidden /> },
  { href: '#/workbench/events', label: 'Events & traces', icon: <Activity size={16} aria-hidden /> },
  { href: '#/workbench/evaluations', label: 'Evaluations', icon: <ListChecks size={16} aria-hidden /> },
  { href: '#/workbench/memory', label: 'Memory', icon: <Brain size={16} aria-hidden /> },
  { href: '#/workbench/tools', label: 'Tools & MCP', icon: <Wrench size={16} aria-hidden /> },
  { href: '#/workbench/approvals', label: 'Approvals', icon: <ShieldCheck size={16} aria-hidden /> },
  { href: '#/workbench/shared-state', label: 'Shared state', icon: <Table2 size={16} aria-hidden /> },
  { href: '#/workbench/api', label: 'API Explorer', icon: <Terminal size={16} aria-hidden /> },
];

const parseRoute = (route: string) => {
  const [pathPart, queryPart = ''] = route.split('?');
  const segs = pathPart.split('/').filter(Boolean).map((s) => decodeURIComponent(s));
  return { segs, query: new URLSearchParams(queryPart) };
};

function renderRoute(route: string): ReactNode {
  const { segs, query } = parseRoute(route);
  const [a, b, c] = segs;
  if (!a) return <Dashboard />;
  if (a === 'kb') {
    switch (b) {
      case 'about': return <AboutProject />;
      case 'concept-preview': return <ConceptPreview />;
      case 'concepts': return <ConceptsAtGlance />;
      case 'architecture': return <ArchitectureView />;
      case 'formulas': return <FormulasAlgorithms />;
      case 'models': return <ModelsView />;
      case 'code': return <CodeExplained />;
      case 'glossary': return <GlossaryView />;
      case 'tools': return <ToolsFrameworks />;
      case 'check': return <CheckUnderstanding key={c ?? 'overview'} initialSet={c} />;
      default: return <AboutProject />;
    }
  }
  if (a === 'chapters') {
    const n = Number(b);
    return b && Number.isInteger(n) ? <ChapterPage key={n} number={n} /> : <ChaptersIndex />;
  }
  if (a === 'workbench') {
    switch (b) {
      case 'documents': return <DocumentsView selected={c} />;
      case 'retrieval': return <RetrievalView />;
      case 'graph': return <GraphView />;
      case 'runs': return <RunsView selected={c} />;
      case 'workflows': return <WorkflowsView selected={c} />;
      case 'events': return <EventsView key={query.get('trace') ?? ''} trace={query.get('trace') ?? undefined} />;
      case 'evaluations': return <EvaluationsView />;
      case 'memory': return <MemoryView />;
      case 'tools': return <ToolsView />;
      case 'approvals': return <ApprovalsView />;
      case 'shared-state': return <SharedStateView />;
      case 'api': return <ApiExplorer />;
      default: return <DocumentsView />;
    }
  }
  return (
    <div className="page"><header className="page-header"><div><h1 id="page-title" tabIndex={-1}>Page not found</h1><p className="lead"><a href="#/">Back to dashboard</a></p></div></header></div>
  );
}

const isActive = (route: string, href: string): boolean => {
  const target = href.slice(1);
  const path = route.split('?')[0];
  return target === '/' ? path === '/' : path === target || path.startsWith(`${target}/`);
};

function NavLink({ item, route, onNavigate }: { item: NavItem; route: string; onNavigate: () => void }) {
  const active = isActive(route, item.href);
  return (
    <li>
      <a href={item.href} className={`nav-link ${active ? 'is-active' : ''}`} aria-current={active ? 'page' : undefined} onClick={onNavigate}>
        {item.icon}<span>{item.label}</span>
      </a>
    </li>
  );
}

function HealthDot() {
  const q = useApiQuery('/health', false);
  const [tick, setTick] = useState(0);
  useEffect(() => {
    const t = window.setInterval(() => setTick((x) => x + 1), 30000);
    return () => window.clearInterval(t);
  }, []);
  const { reload } = q;
  useEffect(() => { if (tick) reload(); }, [tick, reload]);
  const label = q.state === 'loading' && q.data === null ? 'Checking backend…' : q.error ? (q.error.kind === 'offline' ? 'Backend offline' : `Backend error ${q.error.status ?? ''}`) : `Backend ${pick(asRecord(q.data), 'status') ?? 'ok'}`;
  const tone = q.error ? 'bad' : q.state === 'success' ? 'good' : 'neutral';
  return (
    <button type="button" className={`health health-${tone}`} onClick={q.reload} title="Re-check /health">
      <span className="health-dot" aria-hidden />
      <span aria-live="polite">{label}</span>
    </button>
  );
}

export default function App() {
  const route = useHashRoute();
  const { token, setToken } = useAuth();
  const [navOpen, setNavOpen] = useState(false);
  const [chaptersOpen, setChaptersOpen] = useState(true);
  const mainRef = useRef<HTMLElement>(null);
  const first = useRef(true);

  useEffect(() => {
    setNavOpen(false);
    if (first.current) { first.current = false; return; }
    window.scrollTo({ top: 0 });
    const h = document.getElementById('page-title');
    (h ?? mainRef.current)?.focus({ preventScroll: true });
  }, [route]);

  useEffect(() => {
    const h = document.getElementById('page-title');
    document.title = h?.textContent ? `${h.textContent} · Enterprise Intelligence Workbench` : 'Enterprise Intelligence Workbench';
  });

  const close = () => setNavOpen(false);
  const chapterMatch = /^\/chapters\/(\d+)/.exec(route);
  const activeChapter = chapterMatch ? Number(chapterMatch[1]) : null;

  return (
    <div className={`app ${navOpen ? 'nav-open' : ''}`}>
      <a className="skip-link" href="#main" onClick={(e) => { e.preventDefault(); mainRef.current?.focus(); }}>Skip to content</a>
      <header className="topbar">
        <button type="button" className="icon-btn nav-toggle" aria-expanded={navOpen} aria-controls="sidebar" aria-label={navOpen ? 'Close navigation' : 'Open navigation'} onClick={() => setNavOpen((o) => !o)}>
          {navOpen ? <X size={20} aria-hidden /> : <Menu size={20} aria-hidden />}
        </button>
        <a href="#/" className="brand">
          <svg width="28" height="28" viewBox="0 0 32 32" aria-hidden><rect width="32" height="32" rx="7" fill="#0b1f3a" /><path d="M8 22l8-12 8 12" stroke="#14b8a6" strokeWidth="3" fill="none" /><circle cx="16" cy="10" r="3" fill="#f59e0b" /></svg>
          <span><strong>Enterprise Intelligence</strong> Workbench</span>
        </a>
        <div className="topbar-right">
          <HealthDot />
          <div className="token-select">
            <label htmlFor="token">Demo identity <span className="muted">(local only)</span></label>
            <select id="token" value={token} onChange={(e) => setToken(e.target.value as DemoToken)}>
              {DEMO_TOKENS.map((t) => <option key={t} value={t}>{t}</option>)}
            </select>
          </div>
        </div>
      </header>
      <div className="shell">
        <nav id="sidebar" className="sidebar" aria-label="Main navigation">
          <ul className="nav-list">
            <NavLink item={{ href: '#/', label: 'Dashboard', icon: <LayoutDashboard size={16} aria-hidden /> }} route={route} onNavigate={close} />
          </ul>
          <p className="nav-heading"><Library size={14} aria-hidden /> Knowledge Base</p>
          <ul className="nav-list">{KB_ITEMS.map((i) => <NavLink key={i.href} item={i} route={route} onNavigate={close} />)}</ul>
          <p className="nav-heading">
            <button type="button" className="nav-collapse" aria-expanded={chaptersOpen} onClick={() => setChaptersOpen((o) => !o)}>
              <BookOpen size={14} aria-hidden /> Chapters &amp; labs <span aria-hidden>{chaptersOpen ? '−' : '+'}</span>
            </button>
          </p>
          {chaptersOpen && PARTS.map((p) => (
            <div key={p.id} className="nav-part">
              <p className="nav-subheading">{p.title}</p>
              <ul className="nav-list">
                {CHAPTERS.filter((c) => c.part === p.id).map((c) => (
                  <li key={c.number}>
                    <a href={`#/chapters/${c.number}`} className={`nav-link nav-chapter ${activeChapter === c.number ? 'is-active' : ''}`} aria-current={activeChapter === c.number ? 'page' : undefined} onClick={close}>
                      <span className="nav-num">{String(c.number).padStart(2, '0')}</span><span>{c.shortTitle}</span>
                    </a>
                  </li>
                ))}
              </ul>
            </div>
          ))}
          <p className="nav-heading"><FlaskConical size={14} aria-hidden /> Workbench</p>
          <ul className="nav-list">{WB_ITEMS.map((i) => <NavLink key={i.href} item={i} route={route} onNavigate={close} />)}</ul>
          <p className="nav-heading">External</p>
          <ul className="nav-list">
            <li><a className="nav-link" href="/docs" target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden /><span>Swagger UI (/docs)</span></a></li>
            <li><a className="nav-link" href={TEMPORAL_UI_URL} target="_blank" rel="noreferrer"><ExternalLink size={16} aria-hidden /><span>Temporal UI (:8088)</span></a></li>
          </ul>
        </nav>
        <div className="scrim" aria-hidden onClick={close} />
        <main id="main" ref={mainRef} tabIndex={-1} className="main">{renderRoute(route)}</main>
      </div>
    </div>
  );
}
