import { useEffect } from 'react';
import { ChevronLeft, ChevronRight, Inbox, Loader2, X } from 'lucide-react';
import { STATUS_META } from '../utils/format';

export const Spinner = ({ className = 'h-4 w-4' }) => <Loader2 className={`animate-spin ${className}`} aria-hidden />;
export const PageLoader = () => (
  <div className="flex h-64 items-center justify-center text-ink-500" role="status"><Spinner className="h-6 w-6" /><span className="sr-only">Loading</span></div>
);

export function StatusBadge({ status }) {
  const m = STATUS_META[status] || { label: status, cls: 'bg-ink-100 text-ink-700' };
  return <span className={`inline-flex whitespace-nowrap rounded-full px-2.5 py-0.5 text-xs font-medium ${m.cls}`}>{m.label}</span>;
}

export function ProgressBar({ value = 0, className = '' }) {
  return (
    <div className={`flex items-center gap-2 ${className}`}>
      <div className="h-1.5 w-full min-w-[60px] overflow-hidden rounded-full bg-ink-100" role="progressbar" aria-valuenow={value} aria-valuemin={0} aria-valuemax={100}>
        <div className="h-full rounded-full bg-brand-600" style={{ width: `${value}%` }} />
      </div>
      <span className="w-9 text-right text-xs tabular-nums text-ink-500">{value}%</span>
    </div>
  );
}

export function StatCard({ label, value, hint, icon: Icon, tone = 'text-ink-900' }) {
  return (
    <div className="card card-pad">
      <div className="flex items-start justify-between">
        <p className="text-sm text-ink-500">{label}</p>
        {Icon && <Icon className="h-4 w-4 text-ink-400" aria-hidden />}
      </div>
      <p className={`mt-2 text-3xl font-semibold tabular-nums ${tone}`}>{value ?? '—'}</p>
      {hint && <p className="mt-1 text-xs text-ink-500">{hint}</p>}
    </div>
  );
}

export const EmptyState = ({ title, hint, action }) => (
  <div className="flex flex-col items-center justify-center px-6 py-12 text-center">
    <Inbox className="mb-3 h-8 w-8 text-ink-300" aria-hidden />
    <p className="font-medium text-ink-800">{title}</p>
    {hint && <p className="mt-1 max-w-sm text-sm text-ink-500">{hint}</p>}
    {action && <div className="mt-4">{action}</div>}
  </div>
);

export const PageHeader = ({ title, subtitle, actions }) => (
  <div className="mb-6 flex flex-wrap items-end justify-between gap-3">
    <div>
      <h1 className="text-2xl font-semibold text-ink-900">{title}</h1>
      {subtitle && <p className="mt-1 text-sm text-ink-500">{subtitle}</p>}
    </div>
    {actions && <div className="flex flex-wrap gap-2">{actions}</div>}
  </div>
);

export const ErrorBox = ({ message, onRetry }) => (
  <div className="card card-pad text-center" role="alert">
    <p className="font-medium text-red-700">Couldn’t load this page</p>
    <p className="mt-1 text-sm text-ink-600">{message}</p>
    {onRetry && <button className="btn-secondary mt-3" onClick={onRetry}>Try again</button>}
  </div>
);

export function Modal({ open, title, onClose, children, wide }) {
  useEffect(() => {
    if (!open) return undefined;
    const h = (e) => e.key === 'Escape' && onClose();
    document.addEventListener('keydown', h);
    return () => document.removeEventListener('keydown', h);
  }, [open, onClose]);
  if (!open) return null;
  return (
    <div className="fixed inset-0 z-50 flex items-center justify-center bg-ink-900/50 p-4" onMouseDown={(e) => e.target === e.currentTarget && onClose()}>
      <div role="dialog" aria-modal="true" aria-label={title} className={`max-h-[90vh] w-full overflow-y-auto rounded-lg bg-white shadow-xl ${wide ? 'max-w-2xl' : 'max-w-md'}`}>
        <div className="flex items-center justify-between border-b border-ink-200 px-5 py-3">
          <h2 className="font-semibold">{title}</h2>
          <button className="btn-ghost !p-1" onClick={onClose} aria-label="Close"><X className="h-4 w-4" /></button>
        </div>
        <div className="p-5">{children}</div>
      </div>
    </div>
  );
}

export function Pagination({ meta, onPage }) {
  if (!meta || meta.pages <= 1) return meta ? <p className="px-4 py-3 text-xs text-ink-500">{meta.total} result{meta.total === 1 ? '' : 's'}</p> : null;
  return (
    <div className="flex items-center justify-between border-t border-ink-200 px-4 py-3 text-sm">
      <span className="text-ink-500">{meta.total} results · page {meta.page} of {meta.pages}</span>
      <div className="flex gap-1">
        <button className="btn-secondary !px-2" disabled={meta.page <= 1} onClick={() => onPage(meta.page - 1)} aria-label="Previous page"><ChevronLeft className="h-4 w-4" /></button>
        <button className="btn-secondary !px-2" disabled={meta.page >= meta.pages} onClick={() => onPage(meta.page + 1)} aria-label="Next page"><ChevronRight className="h-4 w-4" /></button>
      </div>
    </div>
  );
}

/** columns: [{ header, render(row), className }] */
export function DataTable({ columns, rows, loading, meta, onPage, onRowClick, empty }) {
  return (
    <div className="card overflow-hidden">
      <div className="overflow-x-auto">
        <table className="w-full min-w-[640px]">
          <thead className="border-b border-ink-200 bg-ink-50">
            <tr>{columns.map((c) => <th key={c.header} className="th">{c.header}</th>)}</tr>
          </thead>
          <tbody className="divide-y divide-ink-100">
            {loading && <tr><td colSpan={columns.length}><PageLoader /></td></tr>}
            {!loading && rows?.length === 0 && <tr><td colSpan={columns.length}>{empty || <EmptyState title="Nothing here yet" />}</td></tr>}
            {!loading && rows?.map((r) => (
              <tr key={r._id} className={onRowClick ? 'cursor-pointer hover:bg-ink-50' : ''} onClick={() => onRowClick?.(r)}
                  tabIndex={onRowClick ? 0 : undefined} onKeyDown={(e) => e.key === 'Enter' && onRowClick?.(r)}>
                {columns.map((c) => <td key={c.header} className={`td ${c.className || ''}`}>{c.render(r)}</td>)}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <Pagination meta={meta} onPage={onPage} />
    </div>
  );
}

export function Field({ label, error, children, hint }) {
  return (
    <label className="block">
      <span className="label">{label}</span>
      {children}
      {hint && !error && <span className="mt-1 block text-xs text-ink-500">{hint}</span>}
      {error && <span className="field-error block" role="alert">{error}</span>}
    </label>
  );
}
