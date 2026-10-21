import type { ReactNode } from 'react';
import { AlertTriangle, Loader2, RefreshCw, WifiOff, ShieldAlert } from 'lucide-react';
import type { ApiFailure } from '../api/client';
import type { ApiQuery } from '../hooks/useApi';

export function Spinner({ label = 'Loading' }: { label?: string }) {
  return (
    <div className="state-box state-loading" role="status" aria-live="polite">
      <Loader2 className="spin" size={18} aria-hidden /> {label}…
    </div>
  );
}

export function ErrorBox({ error, onRetry, context }: { error: ApiFailure; onRetry?: () => void; context?: string }) {
  const offline = error.kind === 'offline';
  const forbidden = error.status === 401 || error.status === 403;
  const dependency = error.status === 503;
  const Icon = offline ? WifiOff : forbidden ? ShieldAlert : AlertTriangle;
  const title = offline
    ? 'Backend offline'
    : forbidden
      ? `Access denied (${error.status})`
      : dependency
        ? 'Dependency unavailable (503)'
        : `Request failed${error.status ? ` (${error.status})` : ''}`;
  return (
    <div className={`state-box ${offline ? 'state-offline' : 'state-error'}`} role="alert">
      <div className="state-title"><Icon size={18} aria-hidden /> {title}{context ? ` — ${context}` : ''}</div>
      <p>{error.message}</p>
      {error.reasonCode && <p><span className="mono badge badge-neutral">{error.reasonCode}</span></p>}
      {offline && <p className="muted">Static knowledge content remains available. Start the stack (backend on :8000) and retry.</p>}
      {forbidden && <p className="muted">Try switching the demo token in the top bar (demo-admin is needed for privileged actions). Tenant is decided by the server.</p>}
      {onRetry && (
        <button type="button" className="btn btn-ghost" onClick={onRetry}><RefreshCw size={14} aria-hidden /> Retry</button>
      )}
    </div>
  );
}

export function Empty({ children }: { children: ReactNode }) {
  return <div className="state-box state-empty">{children}</div>;
}

/** Renders loading/error states for a query, else children. */
export function QueryView({ q, children, context, loadingLabel }: { q: ApiQuery; children: ReactNode; context?: string; loadingLabel?: string }) {
  if (q.state === 'loading' && q.data === null) return <Spinner label={loadingLabel} />;
  if (q.state === 'error' && q.error) return <ErrorBox error={q.error} onRetry={q.reload} context={context} />;
  return <>{children}</>;
}

const STATUS_TONE: Record<string, string> = {
  completed: 'good', ok: 'good', ready: 'good', connected: 'good', healthy: 'good', passed: 'good', pass: 'good', approved: 'good', running: 'info', pending: 'warn',
  partial: 'warn', needs_reconciliation: 'warn', cancelled: 'neutral', abstained: 'warn', waiting: 'info',
  up: 'good', available: 'good', active: 'good', enabled: 'good', low: 'good', medium: 'warn', high: 'bad', critical: 'bad', degraded: 'warn', disabled: 'neutral', unknown: 'neutral', loading: 'info', offline: 'bad', down: 'bad', rejected: 'bad', expired: 'neutral', stale: 'warn', conflict: 'warn',
  denied: 'bad', invalid: 'bad', failed: 'bad', error: 'bad', unavailable: 'bad', blocked: 'bad', fail: 'bad',
};

export function StatusBadge({ status }: { status: string | undefined }) {
  const s = status ?? 'unknown';
  const tone = STATUS_TONE[s.toLowerCase()] ?? 'neutral';
  return <span className={`badge badge-${tone}`}>{s}</span>;
}

export function RefreshButton({ onClick, busy }: { onClick: () => void; busy?: boolean }) {
  return (
    <button type="button" className="btn btn-ghost btn-sm" onClick={onClick} disabled={busy} aria-label="Refresh">
      <RefreshCw size={14} className={busy ? 'spin' : ''} aria-hidden /> Refresh
    </button>
  );
}
