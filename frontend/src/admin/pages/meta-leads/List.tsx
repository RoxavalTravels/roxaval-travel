import React, { useCallback, useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { InboxIcon, AlertTriangleIcon, CheckCircle2Icon, ClockIcon, RefreshCwIcon } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { StatCard } from '../../components/StatCard';
import { StatusBadge } from '../../components/StatusBadge';
import { DataTable, Column } from '../../components/DataTable';
import { useToast } from '../../components/ToastProvider';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { apiGetList, apiGetOne, apiPost, ApiRequestError, type ApiMeta } from '../../../lib/api';
import { formatDateTime } from '../../../lib/date';

interface Overview {
  enabled: boolean;
  configured: { appSecret: boolean; verifyToken: boolean; pageAccessToken: boolean; pageIds: boolean };
  graphVersion: string;
  retentionDays: number;
  counts: Record<string, number>;
  lastReceivedAt: string | null;
  lastProcessedAt: string | null;
}

interface LeadEvent {
  _id: string;
  leadgenId: string;
  platform: string | null;
  formId: string | null;
  status: string;
  attempts: number;
  lastError: string | null;
  receivedAt: string;
  processedAt: string | null;
  customTourRequest?: { _id: string; referenceNumber: string } | null;
}

interface WaOverview {
  enabled: boolean;
  counts: Record<string, number>;
  lastSentAt: string | null;
}

const FILTERS = ['', 'pending', 'retry', 'failed', 'dead', 'ignored', 'processed'];
const RETRYABLE = ['failed', 'dead', 'ignored'];

export function AdminMetaLeadsList() {
  const toast = useToast();
  const { user } = useAdminAuth();
  const [overview, setOverview] = useState<Overview | null>(null);
  const [wa, setWa] = useState<WaOverview | null>(null);
  const [rows, setRows] = useState<LeadEvent[]>([]);
  const [meta, setMeta] = useState<ApiMeta | null>(null);
  const [page, setPage] = useState(1);
  const [status, setStatus] = useState('');
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [retrying, setRetrying] = useState<string | null>(null);

  const load = useCallback(async () => {
    setLoading(true);
    setError(null);
    try {
      const [o, list] = await Promise.all([
        apiGetOne<Overview>('/meta/leads/overview'),
        apiGetList<LeadEvent>('/meta/leads/events', { page, status: status || undefined }),
      ]);
      setOverview(o);
      apiGetOne<WaOverview>('/meta/whatsapp/overview').then(setWa).catch(() => setWa(null));
      setRows(list.data);
      setMeta(list.meta);
    } catch (e) {
      setError(e instanceof ApiRequestError ? e.message : 'Could not load Meta leads.');
    } finally {
      setLoading(false);
    }
  }, [page, status]);

  useEffect(() => {
    if (user?.role === 'superadmin') void load();
  }, [load, user?.role]);

  // The server enforces this too; this only avoids showing a page that would 403.
  if (user?.role !== 'superadmin') {
    return <p className="rounded-2xl bg-white p-6 text-sm text-forest/70 shadow-soft">Only a super admin can view Meta lead intake.</p>;
  }

  const retry = async (id: string) => {
    setRetrying(id);
    try {
      await apiPost(`/meta/leads/events/${id}/retry`);
      toast('Queued for retry');
      await load();
    } catch (e) {
      toast(e instanceof ApiRequestError ? e.message : 'Retry failed', 'error');
    } finally {
      setRetrying(null);
    }
  };

  const c = overview?.counts ?? {};
  const columns: Column<LeadEvent>[] = [
    { header: 'Received', render: (r) => formatDateTime(r.receivedAt) },
    { header: 'Source', render: (r) => <span className="capitalize">{r.platform ?? 'Meta'}{r.formId ? ` · form ${r.formId}` : ''}</span> },
    { header: 'Status', render: (r) => <StatusBadge status={r.status} label={r.status} /> },
    { header: 'Tries', render: (r) => r.attempts },
    {
      header: 'Inquiry',
      render: (r) => r.customTourRequest
        ? <Link className="font-medium text-emerald underline" to={`/admin/custom-requests/${r.customTourRequest._id}`}>{r.customTourRequest.referenceNumber}</Link>
        : '-',
    },
    { header: 'Problem', className: 'max-w-xs', render: (r) => <span className="text-xs text-forest/70">{r.lastError ?? '-'}</span> },
    {
      header: '',
      render: (r) => RETRYABLE.includes(r.status)
        ? <button disabled={retrying === r._id} onClick={() => retry(r._id)} className="rounded-lg bg-forest px-3 py-1.5 text-xs font-medium text-white disabled:opacity-50">Retry</button>
        : null,
    },
  ];

  const missing = overview && overview.enabled
    ? Object.entries({ 'app secret': overview.configured.appSecret, 'verify token': overview.configured.verifyToken, 'page access token': overview.configured.pageAccessToken, 'page id': overview.configured.pageIds }).filter(([, ok]) => !ok).map(([k]) => k)
    : [];

  return (
    <div>
      <PageHeader title="Meta Lead Ads" subtitle="Facebook & Instagram leads arriving as custom tour inquiries (super admin only)" />
      {overview && !overview.enabled && (
        <p role="status" className="mb-4 rounded-xl bg-gold/15 p-4 text-sm text-forest">Lead intake is switched off (META_LEADS_ENABLED). Nothing is being received or processed.</p>
      )}
      {missing.length > 0 && (
        <p role="alert" className="mb-4 rounded-xl bg-red-50 p-4 text-sm text-red-800">Not configured on the server: {missing.join(', ')}.</p>
      )}
      <div className="mb-6 grid grid-cols-2 gap-4 lg:grid-cols-4">
        <StatCard icon={CheckCircle2Icon} label="Processed" value={c.processed ?? 0} accent="emerald" />
        <StatCard icon={ClockIcon} label="Waiting / retrying" value={(c.pending ?? 0) + (c.retry ?? 0) + (c.processing ?? 0)} accent="gold" />
        <StatCard icon={AlertTriangleIcon} label="Need attention (failed / dead)" value={(c.failed ?? 0) + (c.dead ?? 0)} accent="forest" />
        <StatCard icon={InboxIcon} label="Ignored (other page/form)" value={c.ignored ?? 0} accent="forest" />
      </div>
      {wa && (
        <p className="mb-4 rounded-xl bg-white p-4 text-sm text-forest shadow-soft">
          <strong>WhatsApp confirmations</strong> ({wa.enabled ? 'on' : 'off'}): {wa.counts.sent + wa.counts.delivered + wa.counts.read} sent · {wa.counts.queued + wa.counts.retry + wa.counts.processing} waiting · {wa.counts.failed + wa.counts.dead} need attention · {wa.counts.skipped} skipped (no number with country code)
          {wa.lastSentAt ? ` · last sent ${formatDateTime(wa.lastSentAt)}` : ''}
        </p>
      )}
      <p className="mb-4 text-xs text-forest/60">
        Last webhook: {overview?.lastReceivedAt ? formatDateTime(overview.lastReceivedAt) : 'never'} · Last inquiry created: {overview?.lastProcessedAt ? formatDateTime(overview.lastProcessedAt) : 'never'} · Graph API {overview?.graphVersion} · Lead details are cleared after {overview?.retentionDays} days.
      </p>
      <div className="mb-4 flex flex-wrap items-center gap-2">
        {FILTERS.map((f) => (
          <button key={f || 'all'} onClick={() => { setStatus(f); setPage(1); }}
            className={`rounded-full px-3 py-1.5 text-xs font-medium ${status === f ? 'bg-forest text-white' : 'bg-white text-forest/70 shadow-soft'}`}>
            {f || 'all'}
          </button>
        ))}
        <button onClick={() => void load()} className="ml-auto inline-flex items-center gap-1 text-xs text-forest/70" aria-label="Refresh"><RefreshCwIcon className="h-3.5 w-3.5" /> Refresh</button>
      </div>
      <DataTable columns={columns} rows={rows} loading={loading} error={error} meta={meta} page={page} onPageChange={setPage} emptyMessage="No Meta leads yet." rowKey={(r) => r._id} />
    </div>
  );
}
