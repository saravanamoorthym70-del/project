import { useEffect, useState } from 'react';
import useFetch from '../../hooks/useFetch';
import useDebounce from '../../hooks/useDebounce';
import { auditApi } from '../../services/endpoints';
import { DataTable, ErrorBox, PageHeader } from '../../components/ui';
import { fmtDateTime } from '../../utils/format';

export default function AuditLogs() {
  const [page, setPage] = useState(1);
  const [entityType, setEntityType] = useState('');
  const [action, setAction] = useState('');
  const a = useDebounce(action);
  useEffect(() => setPage(1), [entityType, a]);
  const { data, loading, error, reload } = useFetch(() => auditApi.list({ page, limit: 25, entityType: entityType || undefined, action: a || undefined }), [page, entityType, a]);
  const columns = [
    { header: 'When', render: (l) => <span className="whitespace-nowrap">{fmtDateTime(l.createdAt)}</span> },
    { header: 'Who', render: (l) => (l.actor ? <div><p>{l.actor.name}</p><p className="text-xs text-ink-500">{l.actorRole}</p></div> : <span className="text-ink-400">System</span>) },
    { header: 'Action', render: (l) => <code className="text-xs">{l.action}</code> },
    { header: 'Entity', render: (l) => l.entityType },
    { header: 'Details', render: (l) => <span className="block max-w-xs truncate text-xs text-ink-600" title={JSON.stringify(l.meta)}>{l.meta && Object.keys(l.meta).length ? JSON.stringify(l.meta) : '—'}</span> },
    { header: 'IP', render: (l) => <span className="text-xs text-ink-500">{l.ip}</span> },
  ];
  return (
    <>
      <PageHeader title="Audit log" subtitle="An append-only record of sensitive actions." />
      <div className="mb-4 flex flex-wrap gap-3">
        <select className="input !w-auto" value={entityType} onChange={(e) => setEntityType(e.target.value)} aria-label="Entity type">
          <option value="">All entities</option>{['Project', 'User', 'Document', 'Department', 'AcademicYear', 'SystemConfig'].map((t) => <option key={t}>{t}</option>)}
        </select>
        <input className="input !w-64" placeholder="Action, e.g. LOGIN" value={action} onChange={(e) => setAction(e.target.value.toUpperCase())} aria-label="Action" />
      </div>
      {error ? <ErrorBox message={error} onRetry={reload} /> : <DataTable columns={columns} rows={data?.data} meta={data?.meta} loading={loading} onPage={setPage} />}
    </>
  );
}
