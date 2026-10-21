import { Fragment, useState, type ReactNode } from 'react';
import { ChevronDown, ChevronRight } from 'lucide-react';
import { asRecord, preview, type JsonRecord } from '../api/json';
import { JsonInspector } from './JsonInspector';

export interface Column {
  key: string;
  label: string;
  render?: (row: JsonRecord) => ReactNode;
}

export const fmtTime = (v: unknown): string => {
  if (typeof v === 'number' && Number.isFinite(v)) {
    const ms = v > 1e12 ? v : v * 1000;
    return new Date(ms).toLocaleString();
  }
  if (typeof v === 'string' && v) {
    const d = new Date(v);
    return Number.isNaN(d.getTime()) ? v : d.toLocaleString();
  }
  return '—';
};

/** Generic table for evolving backend records; every row can expand into a raw inspector. */
export function RecordTable({ rows, columns, rowKey, actions, caption, empty = 'No records yet.' }: { rows: unknown[]; columns: Column[]; rowKey?: (r: JsonRecord, i: number) => string; actions?: (r: JsonRecord) => ReactNode; caption: string; empty?: string }) {
  const [open, setOpen] = useState<string | null>(null);
  if (rows.length === 0) return <p className="muted">{empty}</p>;
  return (
    <div className="table-wrap">
      <table className="table">
        <caption className="sr-only">{caption}</caption>
        <thead>
          <tr>
            <th scope="col"><span className="sr-only">Expand</span></th>
            {columns.map((c) => <th key={c.key} scope="col">{c.label}</th>)}
            {actions && <th scope="col">Actions</th>}
          </tr>
        </thead>
        <tbody>
          {rows.map((raw, i) => {
            const r = asRecord(raw);
            const k = rowKey ? rowKey(r, i) : String(r.id ?? i);
            const isOpen = open === k;
            return (
              <Fragment key={k}>
                <tr className={isOpen ? 'row-open' : ''}>
                  <td>
                    <button type="button" className="icon-btn" aria-expanded={isOpen} aria-label={isOpen ? 'Hide raw record' : 'Inspect raw record'} onClick={() => setOpen(isOpen ? null : k)}>
                      {isOpen ? <ChevronDown size={16} aria-hidden /> : <ChevronRight size={16} aria-hidden />}
                    </button>
                  </td>
                  {columns.map((c) => <td key={c.key}>{c.render ? c.render(r) : preview(r[c.key], 80)}</td>)}
                  {actions && <td className="actions-cell">{actions(r)}</td>}
                </tr>
                {isOpen && (
                  <tr className="row-detail">
                    <td colSpan={columns.length + (actions ? 2 : 1)}>
                      <JsonInspector value={raw} title="Record" />
                    </td>
                  </tr>
                )}
              </Fragment>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}
