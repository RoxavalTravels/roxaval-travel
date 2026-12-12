import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { Loader2Icon, MessageCircleIcon, SendIcon } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { useToast } from '../../components/ToastProvider';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { apiGetList, apiGetOne, apiPatch, apiPost, ApiRequestError } from '../../../lib/api';
import { formatDateTime } from '../../../lib/date';

interface Summary {
  _id: string;
  contactName: string | null;
  customerName: string | null;
  phone: string;
  status: 'open' | 'closed';
  unreadCount: number;
  lastMessageAt: string | null;
  lastMessage: string | null;
  windowOpen: boolean;
  optedOut?: boolean;
}

interface ChatMessage {
  _id: string;
  direction: 'in' | 'out';
  type: string;
  body: string | null;
  templateName: string | null;
  status: string;
  error: string | null;
  createdAt: string;
}

interface Detail extends Summary {
  fullPhone: string;
  windowClosesAt: string | null;
  customer: { _id: string; fullName: string | null } | null;
  inquiries: { _id: string; referenceNumber: string; status: string }[];
  templates: string[];
  messages: ChatMessage[];
}

const newClientId = () => (crypto.randomUUID ? crypto.randomUUID() : `c${Date.now()}${Math.random().toString(36).slice(2)}`);

export function AdminWhatsAppConversations() {
  const toast = useToast();
  const { user } = useAdminAuth();
  const isSuper = user?.role === 'superadmin';
  const [params, setParams] = useSearchParams();
  const selected = params.get('c');
  const [list, setList] = useState<Summary[]>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [text, setText] = useState('');
  const [template, setTemplate] = useState('');
  const [sending, setSending] = useState(false);
  // One id per composed message: a double click or retry can never send twice.
  const clientId = useRef(newClientId());
  const bottom = useRef<HTMLDivElement>(null);

  const loadList = useCallback(async () => {
    try {
      setList((await apiGetList<Summary>('/meta/whatsapp/conversations')).data);
      setListError(null);
    } catch (e) {
      setListError(e instanceof ApiRequestError ? e.message : 'Could not load conversations.');
    }
  }, []);

  const loadDetail = useCallback(async (id: string) => {
    try {
      const d = await apiGetOne<Detail>(`/meta/whatsapp/conversations/${id}`);
      setDetail(d);
      if (d.unreadCount > 0) {
        await apiPost(`/meta/whatsapp/conversations/${id}/read`);
        void loadList();
      }
    } catch (e) {
      toast(e instanceof ApiRequestError ? e.message : 'Could not open the conversation.', 'error');
    }
  }, [loadList, toast]);

  useEffect(() => {
    if (!isSuper) return;
    void loadList();
    const t = setInterval(() => { void loadList(); }, 30000);
    return () => clearInterval(t);
  }, [isSuper, loadList]);

  useEffect(() => {
    if (!isSuper || !selected) { setDetail(null); return; }
    void loadDetail(selected);
    const t = setInterval(() => { void loadDetail(selected); }, 30000);
    return () => clearInterval(t);
  }, [isSuper, selected, loadDetail]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [detail?.messages.length]);

  if (!isSuper) {
    return <p className="rounded-2xl bg-white p-6 text-sm text-forest/70 shadow-soft">Only a super admin can use WhatsApp chat.</p>;
  }

  const send = async () => {
    if (!detail || sending) return;
    const useTemplate = !detail.windowOpen;
    if (useTemplate ? !template : !text.trim()) return;
    setSending(true);
    try {
      const url = `/meta/whatsapp/conversations/${detail._id}/${useTemplate ? 'template' : 'reply'}`;
      const m = await apiPost<ChatMessage>(url, useTemplate ? { template, clientId: clientId.current } : { text, clientId: clientId.current });
      if (m.status === 'failed') {
        toast(m.error || 'Message could not be sent.', 'error');
      } else {
        setText('');
        clientId.current = newClientId();
      }
      await loadDetail(detail._id);
      void loadList();
    } catch (e) {
      toast(e instanceof ApiRequestError ? e.message : 'Could not send.', 'error');
    } finally {
      setSending(false);
    }
  };

  const toggleStatus = async () => {
    if (!detail) return;
    await apiPatch(`/meta/whatsapp/conversations/${detail._id}/status`, { status: detail.status === 'open' ? 'closed' : 'open' });
    await loadDetail(detail._id);
    void loadList();
  };

  return (
    <div>
      <PageHeader title="WhatsApp" subtitle="Customer conversations (super admin only). Free-form replies are possible for 24 hours after the customer's last message." />
      <div className="grid gap-4 lg:grid-cols-[320px_1fr]">
        <div className="max-h-[70vh] overflow-y-auto rounded-2xl bg-white shadow-soft" aria-label="Conversations">
          {listError && <p role="alert" className="p-4 text-sm text-red-700">{listError}</p>}
          {!listError && list.length === 0 && <p className="p-4 text-sm text-forest/60">No conversations yet.</p>}
          {list.map((c) => (
            <button key={c._id} onClick={() => setParams({ c: c._id })}
              className={`block w-full border-b border-forest/5 px-4 py-3 text-left hover:bg-forest/5 ${selected === c._id ? 'bg-forest/5' : ''}`}>
              <div className="flex items-center justify-between gap-2">
                <span className="truncate text-sm font-semibold text-forest">{c.customerName || c.contactName || c.phone}</span>
                {c.unreadCount > 0 && <span className="grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-emerald px-1 text-[10px] font-bold text-white">{c.unreadCount}</span>}
              </div>
              <p className="truncate text-xs text-forest/60">{c.lastMessage || '(no text)'}</p>
              <p className="mt-0.5 text-[10px] text-forest/50">{c.phone} · {c.status}{c.lastMessageAt ? ` · ${formatDateTime(c.lastMessageAt)}` : ''}</p>
            </button>
          ))}
        </div>

        <div className="flex min-h-[50vh] flex-col rounded-2xl bg-white shadow-soft">
          {!detail ? (
            <div className="grid flex-1 place-items-center p-8 text-sm text-forest/50"><span className="flex items-center gap-2"><MessageCircleIcon className="h-5 w-5" /> Select a conversation</span></div>
          ) : (
            <>
              <div className="flex flex-wrap items-center justify-between gap-2 border-b border-forest/10 p-4">
                <div>
                  <p className="font-semibold text-forest">{detail.customer?.fullName || detail.contactName || detail.fullPhone}</p>
                  <p className="text-xs text-forest/60">{detail.fullPhone}
                    {detail.inquiries.map((i) => <Link key={i._id} to={`/admin/custom-requests/${i._id}`} className="ml-2 underline">{i.referenceNumber}</Link>)}
                  </p>
                </div>
                <button onClick={toggleStatus} className="rounded-lg border border-forest/20 px-3 py-1.5 text-xs font-medium text-forest">{detail.status === 'open' ? 'Close' : 'Reopen'}</button>
              </div>
              <div className="flex-1 space-y-2 overflow-y-auto p-4" style={{ maxHeight: '45vh' }}>
                {detail.messages.map((m) => (
                  <div key={m._id} className={`flex ${m.direction === 'out' ? 'justify-end' : 'justify-start'}`}>
                    <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm ${m.direction === 'out' ? 'bg-emerald/10 text-forest' : 'bg-forest/5 text-forest'}`}>
                      {/* Rendered as plain text: React escapes it, nothing from the customer is ever treated as HTML. */}
                      <p className="whitespace-pre-wrap break-words">{m.body ?? (m.templateName ? `Template: ${m.templateName}` : `[${m.type}]`)}</p>
                      <p className="mt-1 text-[10px] text-forest/50">{formatDateTime(m.createdAt)}{m.direction === 'out' ? ` · ${m.status}` : ''}</p>
                      {m.status === 'failed' && m.error && <p role="alert" className="mt-1 text-[11px] text-red-700">{m.error}</p>}
                    </div>
                  </div>
                ))}
                <div ref={bottom} />
              </div>
              <div className="border-t border-forest/10 p-4">
                {detail.optedOut ? (
                  <p role="status" className="rounded-lg bg-red-50 p-3 text-xs text-red-800">This customer sent STOP and opted out of WhatsApp messages. Nothing can be sent until they send START.</p>
                ) : detail.windowOpen ? (
                  <>
                    <p className="mb-2 text-xs text-forest/60">Reply window open until {detail.windowClosesAt ? formatDateTime(detail.windowClosesAt) : ''}.</p>
                    <div className="flex gap-2">
                      <textarea value={text} onChange={(e) => setText(e.target.value)} maxLength={4096} rows={2} aria-label="Reply"
                        className="flex-1 rounded-xl border border-forest/20 p-2 text-sm" placeholder="Type a reply…" />
                      <button onClick={send} disabled={sending || !text.trim()} aria-label="Send reply" className="grid w-12 place-items-center rounded-xl bg-forest text-white disabled:opacity-50">
                        {sending ? <Loader2Icon className="h-4 w-4 animate-spin" /> : <SendIcon className="h-4 w-4" />}
                      </button>
                    </div>
                  </>
                ) : (
                  <>
                    <p role="status" className="mb-2 rounded-lg bg-gold/15 p-2 text-xs text-forest">The 24-hour window is closed. Only an approved template can be sent.</p>
                    {detail.templates.length === 0 ? (
                      <p className="text-xs text-forest/60">No chat templates are configured (WHATSAPP_CHAT_TEMPLATES).</p>
                    ) : (
                      <div className="flex gap-2">
                        <select value={template} onChange={(e) => setTemplate(e.target.value)} aria-label="Template" className="flex-1 rounded-xl border border-forest/20 p-2 text-sm">
                          <option value="">Choose a template…</option>
                          {detail.templates.map((t) => <option key={t} value={t}>{t}</option>)}
                        </select>
                        <button onClick={send} disabled={sending || !template} className="rounded-xl bg-forest px-4 text-sm font-medium text-white disabled:opacity-50">Send template</button>
                      </div>
                    )}
                  </>
                )}
              </div>
            </>
          )}
        </div>
      </div>
    </div>
  );
}
