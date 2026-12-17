import React, { useEffect, useState } from 'react';
import { Loader2Icon, MessageCircleIcon, RefreshCwIcon } from 'lucide-react';
import { apiGetOne, apiPost, ApiRequestError } from '../../lib/api';
import { formatDate } from '../../lib/date';
import { useToast } from './ToastProvider';

interface WhatsAppLog {
  _id: string;
  template: string;
  toPhone?: string;
  status: 'queued' | 'processing' | 'retry' | 'sent' | 'delivered' | 'read' | 'failed' | 'dead' | 'skipped';
  error?: string;
  sentAt?: string;
  createdAt: string;
}

const STATUS_STYLE: Record<WhatsAppLog['status'], string> = {
  queued: 'bg-slate-100 text-slate-600',
  processing: 'bg-slate-100 text-slate-600',
  retry: 'bg-amber-50 text-amber-700',
  dead: 'bg-red-50 text-red-700',
  sent: 'bg-blue-50 text-blue-700',
  delivered: 'bg-emerald-50 text-emerald-700',
  read: 'bg-emerald-100 text-emerald-800',
  failed: 'bg-red-50 text-red-700',
  skipped: 'bg-amber-50 text-amber-700'
};

/** Automated WhatsApp booking-confirmation messages for one booking: delivery status, errors, resend. */
export function WhatsAppPanel({ bookingId, bookingStatus }: { bookingId: string; bookingStatus: string }) {
  const toast = useToast();
  const [enabled, setEnabled] = useState(false);
  const [auto, setAuto] = useState(false);
  const [messages, setMessages] = useState<WhatsAppLog[]>([]);
  const [loading, setLoading] = useState(true);
  const [sending, setSending] = useState(false);

  const load = () =>
    apiGetOne<{ enabled: boolean; auto?: boolean; messages: WhatsAppLog[] }>(`/bookings/${bookingId}/whatsapp`)
      .then((r) => { setEnabled(r.enabled); setAuto(!!r.auto); setMessages(r.messages); })
      .catch(() => {})
      .finally(() => setLoading(false));

  useEffect(() => { load(); }, [bookingId, bookingStatus]);

  const resend = async () => {
    setSending(true);
    try {
      await apiPost(`/bookings/${bookingId}/whatsapp/resend`);
      toast('WhatsApp confirmation queued. It is sent within a few minutes.');
      await load();
    } catch (err) {
      toast(err instanceof ApiRequestError ? err.message : 'Could not send the WhatsApp message.', 'error');
    } finally {
      setSending(false);
    }
  };

  if (loading) return null;
  // Nothing to show until the integration is switched on or a message exists.
  if (!enabled && messages.length === 0) return null;

  return (
    <div className="rounded-xl border border-slate-200 bg-white p-5">
      <div className="flex items-center justify-between gap-3">
        <h2 className="flex items-center gap-2 text-base font-semibold text-slate-900">
          <MessageCircleIcon className="h-5 w-5 text-emerald-600" /> WhatsApp confirmation
        </h2>
        {enabled && bookingStatus === 'Confirmed' &&
        <button type="button" onClick={resend} disabled={sending}
        className="inline-flex items-center gap-1.5 rounded-lg border border-slate-300 px-3 py-1.5 text-sm font-medium text-slate-700 hover:bg-slate-50 disabled:opacity-60">
            {sending ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <RefreshCwIcon className="h-4 w-4" />}
            {messages.length ? 'Resend' : 'Send now'}
          </button>
        }
      </div>
      {messages.length === 0 ?
      <p className="mt-3 text-sm text-slate-500">{auto ? 'Nothing sent yet. It goes out automatically when the booking is confirmed.' : 'Nothing sent yet. Confirmations are not sent automatically: use "Send now" if the customer wants one on WhatsApp.'}</p> :
      <ul className="mt-3 divide-y divide-slate-100">
          {messages.map((m) =>
        <li key={m._id} className="flex flex-wrap items-center justify-between gap-2 py-2.5 text-sm">
              <div>
                <span className={`rounded-full px-2.5 py-0.5 text-xs font-semibold capitalize ${STATUS_STYLE[m.status]}`}>{m.status}</span>
                <span className="ml-2 text-slate-600">{m.toPhone ? `+${m.toPhone}` : 'no phone'}</span>
                {m.error && <p className="mt-1 text-xs text-red-600">{m.error}</p>}
              </div>
              <span className="text-xs text-slate-400">{formatDate(m.sentAt || m.createdAt)}</span>
            </li>
        )}
        </ul>
      }
    </div>);

}
