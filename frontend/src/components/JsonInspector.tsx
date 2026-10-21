import { useState } from 'react';
import { ChevronDown, ChevronRight, Copy, Check } from 'lucide-react';
import { isRecord } from '../api/json';

interface NodeProps {
  name?: string;
  value: unknown;
  depth: number;
  defaultOpenDepth: number;
}

function Node({ name, value, depth, defaultOpenDepth }: NodeProps) {
  const [open, setOpen] = useState(depth < defaultOpenDepth);
  const isArr = Array.isArray(value);
  const isObj = isRecord(value);
  const label = name !== undefined ? <span className="ji-key">{name}: </span> : null;

  if (!isArr && !isObj) {
    let cls = 'ji-null';
    let text = 'null';
    if (typeof value === 'string') {
      cls = 'ji-str';
      text = JSON.stringify(value);
    } else if (typeof value === 'number') {
      cls = 'ji-num';
      text = String(value);
    } else if (typeof value === 'boolean') {
      cls = 'ji-bool';
      text = String(value);
    } else if (value === undefined) {
      text = 'undefined';
    }
    return (
      <div className="ji-row">
        {label}
        <span className={cls}>{text}</span>
      </div>
    );
  }
  const entries: [string, unknown][] = isArr ? (value as unknown[]).map((v, i) => [String(i), v]) : Object.entries(value as Record<string, unknown>);
  const summary = isArr ? `Array(${entries.length})` : `{${entries.length} ${entries.length === 1 ? 'key' : 'keys'}}`;
  return (
    <div className="ji-row">
      <button type="button" className="ji-toggle" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        {open ? <ChevronDown size={14} aria-hidden /> : <ChevronRight size={14} aria-hidden />}
        {label}
        <span className="ji-summary">{summary}</span>
      </button>
      {open && (
        <div className="ji-children">
          {entries.length === 0 ? <span className="ji-null">{isArr ? '[]' : '{}'}</span> : entries.map(([k, v]) => <Node key={k} name={k} value={v} depth={depth + 1} defaultOpenDepth={defaultOpenDepth} />)}
        </div>
      )}
    </div>
  );
}

export function JsonInspector({ value, title = 'Raw response', defaultOpenDepth = 2 }: { value: unknown; title?: string; defaultOpenDepth?: number }) {
  const [mode, setMode] = useState<'tree' | 'text'>('tree');
  const [copied, setCopied] = useState(false);
  const text = JSON.stringify(value, null, 2) ?? 'undefined';
  const copy = () => {
    void navigator.clipboard?.writeText(text).then(() => {
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1500);
    });
  };
  return (
    <div className="json-inspector">
      <div className="ji-head">
        <span className="ji-title">{title}</span>
        <div className="ji-actions" role="group" aria-label="Inspector view">
          <button type="button" className={`chip ${mode === 'tree' ? 'chip-on' : ''}`} aria-pressed={mode === 'tree'} onClick={() => setMode('tree')}>Tree</button>
          <button type="button" className={`chip ${mode === 'text' ? 'chip-on' : ''}`} aria-pressed={mode === 'text'} onClick={() => setMode('text')}>JSON</button>
          <button type="button" className="chip" onClick={copy} aria-label="Copy JSON">
            {copied ? <Check size={14} aria-hidden /> : <Copy size={14} aria-hidden />} {copied ? 'Copied' : 'Copy'}
          </button>
        </div>
      </div>
      {mode === 'tree' ? (
        <div className="ji-body"><Node value={value} depth={0} defaultOpenDepth={defaultOpenDepth} /></div>
      ) : (
        <pre className="ji-body ji-pre">{text}</pre>
      )}
    </div>
  );
}

export function RawDetails({ value, label = 'Inspect raw JSON' }: { value: unknown; label?: string }) {
  return (
    <details className="raw-details">
      <summary>{label}</summary>
      <JsonInspector value={value} />
    </details>
  );
}
