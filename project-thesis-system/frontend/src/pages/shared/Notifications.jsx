import { useState } from 'react';
import { useNavigate } from 'react-router-dom';
import toast from 'react-hot-toast';
import useFetch from '../../hooks/useFetch';
import { notificationApi } from '../../services/endpoints';
import { EmptyState, ErrorBox, PageHeader, PageLoader, Pagination } from '../../components/ui';
import { fmtDateTime } from '../../utils/format';

export default function Notifications() {
  const [page, setPage] = useState(1);
  const nav = useNavigate();
  const { data, loading, error, reload } = useFetch(() => notificationApi.list({ page, limit: 15 }), [page]);

  const open = async (n) => {
    if (!n.isRead) await notificationApi.read(n._id).catch(() => {});
    n.link ? nav(n.link) : reload();
  };
  const readAll = async () => { await notificationApi.readAll(); toast.success('All marked as read'); reload(); };

  return (
    <>
      <PageHeader title="Notifications" actions={<button className="btn-secondary" onClick={readAll} disabled={!data?.meta.unread}>Mark all as read</button>} />
      {loading ? <PageLoader /> : error ? <ErrorBox message={error} onRetry={reload} /> : (
        <div className="card overflow-hidden">
          {data.data.length === 0 ? <EmptyState title="You’re all caught up" hint="Status changes, reviews and deadlines will appear here." /> : (
            <ul className="divide-y divide-ink-100">
              {data.data.map((n) => (
                <li key={n._id}>
                  <button className={`flex w-full items-start gap-3 px-5 py-3 text-left hover:bg-ink-50 ${n.isRead ? '' : 'bg-brand-50/50'}`} onClick={() => open(n)}>
                    <span className={`mt-1.5 h-2 w-2 shrink-0 rounded-full ${n.isRead ? 'bg-transparent' : 'bg-brand-600'}`} aria-label={n.isRead ? 'Read' : 'Unread'} />
                    <span className="min-w-0"><span className="block font-medium">{n.title}</span>{n.message && <span className="block text-sm text-ink-600">{n.message}</span>}<span className="mt-0.5 block text-xs text-ink-400">{fmtDateTime(n.createdAt)}</span></span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <Pagination meta={data.meta} onPage={setPage} />
        </div>
      )}
    </>
  );
}
