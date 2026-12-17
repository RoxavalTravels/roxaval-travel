import { useCallback, useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import { CheckCheckIcon, CheckIcon, ClockIcon, DownloadIcon, FileTextIcon, Loader2Icon, MessageCircleIcon, PaperclipIcon, PlusIcon, SearchIcon, SendIcon, SmileIcon, Volume2Icon, VolumeXIcon, XIcon } from 'lucide-react';
import { PageHeader } from '../../components/PageHeader';
import { useToast } from '../../components/ToastProvider';
import { useAdminAuth } from '../../context/AdminAuthContext';
import { apiGetBlob, apiGetList, apiGetOne, apiPatch, apiPost, apiPostForm, ApiRequestError } from '../../../lib/api';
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
  mediaId?: string | null;
  mediaMime?: string | null;
  mediaFilename?: string | null;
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

const MEDIA_TYPES = ['image', 'sticker', 'video', 'audio', 'document'];
const MAX_PHOTO = 5 * 1024 * 1024;
const MAX_FILE = 16 * 1024 * 1024;
const ACCEPT = 'image/jpeg,image/png,video/mp4,audio/ogg,audio/mpeg,audio/mp4,audio/aac,audio/amr,application/pdf,.doc,.docx,.xls,.xlsx,.ppt,.pptx,.txt';
const EMOJIS = ('😀 😃 😄 😁 😆 😅 😂 🤣 🙂 😉 😊 😇 🥰 😍 🤩 😘 😋 😎 🤗 🤔 😐 😌 😴 😢 😭 😮 😱 🙏 👍 👎 👏 🙌 👋 🤝 💪 ✌️ 👌 ❤️ 🧡 💛 💚 💙 💜 🔥 ✨ 🎉 🎊 ✅ ❌ ⭐ 🌟 💯 ' +
  '🌴 🏝️ 🏖️ 🌊 ☀️ 🌅 🌄 ⛰️ 🏞️ 🐘 🐆 🦜 🐒 🛕 🚗 🚐 🚆 ✈️ 🛬 🏨 🛏️ 🍛 🍽️ 🥥 🍹 ☕ 📍 🗺️ 📅 ⏰ 📞 📧 💳 💵 🧳 📷 🎒').split(' ');

function playBeep() {
  try {
    const Ctx = window.AudioContext || (window as unknown as { webkitAudioContext: typeof AudioContext }).webkitAudioContext;
    const ctx = new Ctx();
    const osc = ctx.createOscillator();
    const gain = ctx.createGain();
    osc.type = 'sine';
    osc.frequency.value = 880;
    gain.gain.setValueAtTime(0.0001, ctx.currentTime);
    gain.gain.exponentialRampToValueAtTime(0.15, ctx.currentTime + 0.02);
    gain.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + 0.35);
    osc.connect(gain).connect(ctx.destination);
    osc.start();
    osc.stop(ctx.currentTime + 0.4);
    setTimeout(() => void ctx.close(), 600);
  } catch {
    // sound is a nicety, never an error
  }
}

function Ticks({ status }: { status: string }) {
  if (status === 'failed') return <span className="text-red-700">failed</span>;
  if (status === 'sending') return <ClockIcon className="inline h-3 w-3" aria-label="sending" />;
  if (status === 'read') return <CheckCheckIcon className="inline h-3.5 w-3.5 text-sky-500" aria-label="read" />;
  if (status === 'delivered') return <CheckCheckIcon className="inline h-3.5 w-3.5" aria-label="delivered" />;
  return <CheckIcon className="inline h-3.5 w-3.5" aria-label="sent" />;
}

/** Loads one customer/staff file through the authenticated API (nothing is public) and shows it. */
function MediaBubble({ m }: { m: ChatMessage }) {
  const [url, setUrl] = useState<string | null>(null);
  const [error, setError] = useState<string | null>(null);
  const kind = m.type;

  useEffect(() => {
    let revoked = false;
    let made: string | null = null;
    apiGetBlob(`/meta/whatsapp/messages/${m._id}/media`)
      .then((b) => {
        if (revoked) return;
        made = URL.createObjectURL(b);
        setUrl(made);
      })
      .catch((e) => { if (!revoked) setError(e instanceof ApiRequestError ? e.message : 'Could not load the file.'); });
    return () => { revoked = true; if (made) URL.revokeObjectURL(made); };
  }, [m._id]);

  if (error) return <p className="flex items-center gap-1 text-xs text-forest/60"><FileTextIcon className="h-4 w-4" /> {m.mediaFilename || `[${kind}]`}: {error}</p>;
  if (!url) return <p className="flex items-center gap-2 text-xs text-forest/60"><Loader2Icon className="h-4 w-4 animate-spin" /> Loading {kind}…</p>;
  if (kind === 'image') {
    return <a href={url} target="_blank" rel="noreferrer"><img src={url} alt={m.body || 'Photo'} className="max-h-72 max-w-full rounded-lg object-contain" /></a>;
  }
  if (kind === 'sticker') return <img src={url} alt="Sticker" className="h-28 w-28 object-contain" />;
  if (kind === 'video') return <video src={url} controls preload="metadata" className="max-h-72 max-w-full rounded-lg" />;
  if (kind === 'audio') {
    return (
      <div>
        <audio src={url} controls preload="metadata" className="max-w-full" />
        <a href={url} download={m.mediaFilename || 'voice-message'} className="mt-1 block text-[11px] underline text-forest/60">Download (if it does not play in your browser)</a>
      </div>
    );
  }
  return (
    <a href={url} download={m.mediaFilename || 'file'} className="flex items-center gap-2 rounded-lg border border-forest/15 bg-white/60 px-3 py-2 text-sm font-medium text-forest hover:bg-white">
      <FileTextIcon className="h-5 w-5 shrink-0" /> <span className="truncate">{m.mediaFilename || 'Document'}</span> <DownloadIcon className="ml-auto h-4 w-4 shrink-0" />
    </a>
  );
}

interface Contact {
  customerId: string;
  name: string | null;
  phone: string | null;
  hasWhatsApp: boolean;
  conversationId: string | null;
}

/** "New chat": search customers/leads (or type a number with a country code) and open the chat. Sends nothing. */
function NewChat({ onOpen, onClose }: { onOpen: (id: string) => void; onClose: () => void }) {
  const toast = useToast();
  const [q, setQ] = useState('');
  const [results, setResults] = useState<Contact[]>([]);
  const [busy, setBusy] = useState(false);
  const typedNumber = /^\+?[\d\s().-]{8,20}$/.test(q.trim()) && q.trim().startsWith('+');

  useEffect(() => {
    if (q.trim().length < 2) { setResults([]); return; }
    let stale = false;
    const t = setTimeout(() => {
      apiGetOne<Contact[]>('/meta/whatsapp/conversations/contacts', { q: q.trim() })
        .then((r) => { if (!stale) setResults(r); })
        .catch(() => { if (!stale) setResults([]); });
    }, 300);
    return () => { stale = true; clearTimeout(t); };
  }, [q]);

  const open = async (body: Record<string, unknown>) => {
    if (busy) return;
    setBusy(true);
    try {
      const c = await apiPost<{ _id: string }>('/meta/whatsapp/conversations/open-contact', body);
      onOpen(c._id);
    } catch (e) {
      toast(e instanceof ApiRequestError ? e.message : 'Could not open the chat.', 'error');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="flex-1 overflow-y-auto" aria-label="New chat">
      <div className="flex items-center gap-2 border-b border-forest/10 px-3 py-2">
        <button onClick={onClose} aria-label="Back to conversations" className="rounded-full p-1.5 hover:bg-forest/5"><XIcon className="h-4 w-4" /></button>
        <p className="text-sm font-semibold text-forest">New chat</p>
      </div>
      <div className="p-3">
        <div className="flex items-center gap-2 rounded-xl border border-forest/15 px-3 py-2">
          <SearchIcon className="h-4 w-4 shrink-0 text-forest/50" />
          <input autoFocus value={q} onChange={(e) => setQ(e.target.value)} placeholder="Name, email, phone or inquiry no." aria-label="Search customers" className="w-full bg-transparent text-sm outline-none" />
        </div>
        <p className="mt-2 text-[11px] text-forest/50">Opening a chat sends nothing. If the customer has not messaged in the last 24 hours, only an approved template can be sent first.</p>
      </div>
      {typedNumber && (
        <button disabled={busy} onClick={() => void open({ phone: q.trim() })} className="block w-full border-y border-forest/5 px-4 py-3 text-left text-sm hover:bg-forest/5 disabled:opacity-50">
          Chat with the number <span className="font-semibold text-forest">{q.trim()}</span>
        </button>
      )}
      {results.map((r) => (
        <button key={r.customerId} disabled={busy || !r.hasWhatsApp} onClick={() => void open({ customerId: Number(r.customerId) })}
          className="block w-full border-b border-forest/5 px-4 py-3 text-left hover:bg-forest/5 disabled:opacity-50">
          <span className="block truncate text-sm font-semibold text-forest">{r.name || 'Customer'}</span>
          <span className="block text-xs text-forest/60">{r.hasWhatsApp ? `${r.phone}${r.conversationId ? ' · chat exists' : ''}` : 'No number with a country code'}</span>
        </button>
      ))}
      {q.trim().length >= 2 && !typedNumber && results.length === 0 && <p className="px-4 text-sm text-forest/60">No customers found. To message a new number, type it with its country code, e.g. +94 77 123 4567.</p>}
    </div>
  );
}

export function AdminWhatsAppConversations() {
  const toast = useToast();
  const { user } = useAdminAuth();
  const isSuper = user?.role === 'superadmin';
  const [params, setParams] = useSearchParams();
  const selected = params.get('c');
  const [list, setList] = useState<Summary[]>([]);
  const [detail, setDetail] = useState<Detail | null>(null);
  const [listError, setListError] = useState<string | null>(null);
  const [search, setSearch] = useState('');
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [newChat, setNewChat] = useState(false);
  const [text, setText] = useState('');
  const [template, setTemplate] = useState('');
  const [sending, setSending] = useState(false);
  const [file, setFile] = useState<File | null>(null);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const [sound, setSound] = useState(() => localStorage.getItem('wa-sound') !== 'off');
  // One id per composed message: a double click or retry can never send twice.
  const clientId = useRef(newClientId());
  const bottom = useRef<HTMLDivElement>(null);
  const box = useRef<HTMLTextAreaElement>(null);
  const picker = useRef<HTMLInputElement>(null);
  const lastUnread = useRef<number | null>(null);
  const soundRef = useRef(sound);
  soundRef.current = sound;
  const filters = useRef({ search: '', unreadOnly: false });
  filters.current = { search, unreadOnly };
  const originalTitle = useRef(document.title);

  const loadList = useCallback(async () => {
    try {
      const { search: q, unreadOnly: u } = filters.current;
      const { data, meta } = await apiGetList<Summary>('/meta/whatsapp/conversations', { q: q.trim().length >= 2 ? q.trim() : undefined, unread: u ? 1 : undefined });
      setList(data);
      setListError(null);
      const total = (meta as unknown as { unreadTotal?: number } | undefined)?.unreadTotal;
      if (typeof total === 'number') {
        if (lastUnread.current !== null && total > lastUnread.current && soundRef.current) playBeep();
        lastUnread.current = total;
        document.title = total > 0 ? `(${total}) WhatsApp · ${originalTitle.current}` : originalTitle.current;
      }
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

  // Auto-refresh only while the tab is visible; refresh right away when the user comes back to it.
  useEffect(() => {
    if (!isSuper) return;
    const tick = () => { if (document.visibilityState === 'visible') void loadList(); };
    tick();
    const t = setInterval(tick, 8000);
    document.addEventListener('visibilitychange', tick);
    return () => { clearInterval(t); document.removeEventListener('visibilitychange', tick); document.title = originalTitle.current; };
  }, [isSuper, loadList]);

  useEffect(() => {
    if (!isSuper) return;
    const t = setTimeout(() => { void loadList(); }, 300); // debounce typing in the search box
    return () => clearTimeout(t);
  }, [isSuper, search, unreadOnly, loadList]);

  useEffect(() => {
    if (!isSuper || !selected) { setDetail(null); return; }
    void loadDetail(selected);
    const tick = () => { if (document.visibilityState === 'visible') void loadDetail(selected); };
    const t = setInterval(tick, 5000);
    return () => clearInterval(t);
  }, [isSuper, selected, loadDetail]);

  useEffect(() => { bottom.current?.scrollIntoView({ block: 'end' }); }, [detail?._id, detail?.messages.length]);
  useEffect(() => { setText(''); setFile(null); setEmojiOpen(false); clientId.current = newClientId(); }, [selected]);

  if (!isSuper) {
    return <p className="rounded-2xl bg-white p-6 text-sm text-forest/70 shadow-soft">Only a super admin can use WhatsApp chat.</p>;
  }

  const pickFile = (f: File | null | undefined) => {
    if (!f) return;
    const isPhoto = f.type.startsWith('image/');
    if (f.size > (isPhoto ? MAX_PHOTO : MAX_FILE)) {
      toast(isPhoto ? 'Photos can be up to 5 MB.' : 'Files can be up to 16 MB.', 'error');
      return;
    }
    setFile(f);
    clientId.current = newClientId();
  };

  const send = async () => {
    if (!detail || sending) return;
    const useTemplate = !detail.windowOpen;
    if (useTemplate ? !template : !(text.trim() || file)) return;
    setSending(true);
    try {
      let m: ChatMessage;
      if (useTemplate) {
        m = await apiPost<ChatMessage>(`/meta/whatsapp/conversations/${detail._id}/template`, { template, clientId: clientId.current });
      } else if (file) {
        const form = new FormData();
        form.append('file', file);
        if (text.trim()) form.append('caption', text.trim());
        form.append('clientId', clientId.current);
        m = await apiPostForm<ChatMessage>(`/meta/whatsapp/conversations/${detail._id}/media`, form);
      } else {
        m = await apiPost<ChatMessage>(`/meta/whatsapp/conversations/${detail._id}/reply`, { text, clientId: clientId.current });
      }
      if (m.status === 'failed') {
        toast(m.error || 'Message could not be sent.', 'error');
      } else {
        setText('');
        setFile(null);
        setEmojiOpen(false);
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

  const insertEmoji = (emoji: string) => {
    const el = box.current;
    if (!el) { setText((t) => t + emoji); return; }
    const start = el.selectionStart ?? text.length;
    const end = el.selectionEnd ?? text.length;
    setText(text.slice(0, start) + emoji + text.slice(end));
    requestAnimationFrame(() => { el.focus(); el.setSelectionRange(start + emoji.length, start + emoji.length); });
  };

  const toggleSound = () => {
    const next = !sound;
    setSound(next);
    localStorage.setItem('wa-sound', next ? 'on' : 'off');
  };

  const toggleStatus = async () => {
    if (!detail) return;
    await apiPatch(`/meta/whatsapp/conversations/${detail._id}/status`, { status: detail.status === 'open' ? 'closed' : 'open' });
    await loadDetail(detail._id);
    void loadList();
  };

  let lastDay = '';

  return (
    <div>
      <PageHeader title="WhatsApp" subtitle="Customer conversations (super admin only). Free-form replies are possible for 24 hours after the customer's last message." />
      <div className="grid gap-4 lg:grid-cols-[340px_1fr]">
        <div className="flex max-h-[75vh] flex-col overflow-hidden rounded-2xl bg-white shadow-soft" aria-label="Conversations">
          <div className="space-y-2 border-b border-forest/10 p-3">
            <div className="flex items-center gap-2 rounded-xl border border-forest/15 px-3 py-2">
              <SearchIcon className="h-4 w-4 shrink-0 text-forest/50" />
              <input value={search} onChange={(e) => setSearch(e.target.value)} placeholder="Search name, phone or message" aria-label="Search conversations" className="w-full bg-transparent text-sm outline-none" />
              {search && <button onClick={() => setSearch('')} aria-label="Clear search"><XIcon className="h-4 w-4 text-forest/50" /></button>}
            </div>
            <div className="flex items-center gap-2">
              <button onClick={() => setUnreadOnly(false)} className={`rounded-full px-3 py-1 text-xs font-medium ${!unreadOnly ? 'bg-forest text-white' : 'bg-forest/5 text-forest'}`}>All</button>
              <button onClick={() => setUnreadOnly(true)} className={`rounded-full px-3 py-1 text-xs font-medium ${unreadOnly ? 'bg-forest text-white' : 'bg-forest/5 text-forest'}`}>Unread</button>
              <button onClick={() => setNewChat(true)} className="ml-auto flex items-center gap-1 rounded-full bg-forest px-3 py-1 text-xs font-medium text-white"><PlusIcon className="h-3.5 w-3.5" /> New chat</button>
              <button onClick={toggleSound} aria-label={sound ? 'Mute new message sound' : 'Turn on new message sound'} title={sound ? 'Sound on' : 'Sound off'} className="rounded-full p-1.5 text-forest/70 hover:bg-forest/5">
                {sound ? <Volume2Icon className="h-4 w-4" /> : <VolumeXIcon className="h-4 w-4" />}
              </button>
            </div>
          </div>
          {newChat ? (
            <NewChat onClose={() => setNewChat(false)} onOpen={(id) => { setNewChat(false); setParams({ c: id }); void loadList(); }} />
          ) : (
          <div className="flex-1 overflow-y-auto">
            {listError && <p role="alert" className="p-4 text-sm text-red-700">{listError}</p>}
            {!listError && list.length === 0 && <p className="p-4 text-sm text-forest/60">{search || unreadOnly ? 'No conversations match.' : 'No conversations yet.'}</p>}
            {list.map((c) => (
              <button key={c._id} onClick={() => setParams({ c: c._id })}
                className={`block w-full border-b border-forest/5 px-4 py-3 text-left hover:bg-forest/5 ${selected === c._id ? 'bg-forest/5' : ''}`}>
                <div className="flex items-center justify-between gap-2">
                  <span className="truncate text-sm font-semibold text-forest">{c.customerName || c.contactName || c.phone}</span>
                  {c.unreadCount > 0 && <span className="grid h-5 min-w-[1.25rem] place-items-center rounded-full bg-emerald px-1 text-[10px] font-bold text-white">{c.unreadCount}</span>}
                </div>
                <p className="truncate text-xs text-forest/60">{c.lastMessage || '(no messages yet)'}</p>
                <p className="mt-0.5 text-[10px] text-forest/50">{c.phone} · {c.status}{c.lastMessageAt ? ` · ${formatDateTime(c.lastMessageAt)}` : ''}</p>
              </button>
            ))}
          </div>
          )}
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
              <div className="flex-1 space-y-2 overflow-y-auto bg-[#efeae2]/60 p-4" style={{ maxHeight: '50vh' }}>
                {detail.messages.map((m) => {
                  const day = new Date(m.createdAt).toDateString();
                  const sep = day !== lastDay;
                  lastDay = day;
                  const hasFile = MEDIA_TYPES.includes(m.type) && !!(m.mediaId || m.mediaFilename);
                  return (
                    <div key={m._id}>
                      {sep && <p className="my-2 text-center"><span className="rounded-full bg-white/80 px-3 py-0.5 text-[11px] text-forest/60">{new Date(m.createdAt).toLocaleDateString(undefined, { weekday: 'short', day: 'numeric', month: 'short', year: 'numeric' })}</span></p>}
                      <div className={`flex ${m.direction === 'out' ? 'justify-end' : 'justify-start'}`}>
                        <div className={`max-w-[80%] rounded-2xl px-3 py-2 text-sm shadow-sm ${m.direction === 'out' ? 'bg-[#d9fdd3] text-forest' : 'bg-white text-forest'}`}>
                          {hasFile && <div className="mb-1"><MediaBubble m={m} /></div>}
                          {/* Rendered as plain text: React escapes it, nothing from the customer is ever treated as HTML. */}
                          {(m.body || !hasFile) && <p className="whitespace-pre-wrap break-words">{m.body ?? (m.templateName ? `Template: ${m.templateName}` : `[${m.type}]`)}</p>}
                          <p className="mt-1 flex items-center justify-end gap-1 text-[10px] text-forest/50">
                            {new Date(m.createdAt).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                            {m.direction === 'out' && <Ticks status={m.status} />}
                          </p>
                          {m.status === 'failed' && m.error && <p role="alert" className="mt-1 text-[11px] text-red-700">{m.error}</p>}
                        </div>
                      </div>
                    </div>
                  );
                })}
                <div ref={bottom} />
              </div>
              <div className="border-t border-forest/10 p-4">
                {detail.optedOut ? (
                  <p role="status" className="rounded-lg bg-red-50 p-3 text-xs text-red-800">This customer sent STOP and opted out of WhatsApp messages. Nothing can be sent until they send START.</p>
                ) : detail.windowOpen ? (
                  <>
                    <p className="mb-2 text-xs text-forest/60">Reply window open until {detail.windowClosesAt ? formatDateTime(detail.windowClosesAt) : ''}.</p>
                    {file && (
                      <div className="mb-2 flex items-center gap-2 rounded-lg bg-forest/5 px-3 py-2 text-xs text-forest">
                        <FileTextIcon className="h-4 w-4 shrink-0" /> <span className="truncate">{file.name}</span> <span className="text-forest/50">({Math.max(1, Math.round(file.size / 1024))} KB)</span>
                        <button onClick={() => setFile(null)} aria-label="Remove file" className="ml-auto"><XIcon className="h-4 w-4" /></button>
                      </div>
                    )}
                    <div className="relative flex items-end gap-2">
                      <input ref={picker} type="file" accept={ACCEPT} className="hidden" onChange={(e) => { pickFile(e.target.files?.[0]); e.target.value = ''; }} />
                      <button onClick={() => picker.current?.click()} aria-label="Attach a file" title="Photo, video, audio, PDF or document" className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-forest/70 hover:bg-forest/5"><PaperclipIcon className="h-5 w-5" /></button>
                      <button onClick={() => setEmojiOpen((v) => !v)} aria-label="Emoji" aria-expanded={emojiOpen} className="grid h-10 w-10 shrink-0 place-items-center rounded-xl text-forest/70 hover:bg-forest/5"><SmileIcon className="h-5 w-5" /></button>
                      {emojiOpen && (
                        <div role="dialog" aria-label="Emoji picker" className="absolute bottom-12 left-12 z-10 grid max-h-52 w-72 grid-cols-8 gap-1 overflow-y-auto rounded-xl border border-forest/15 bg-white p-2 shadow-lg">
                          {EMOJIS.map((e) => <button key={e} onClick={() => insertEmoji(e)} className="rounded p-1 text-xl hover:bg-forest/5">{e}</button>)}
                        </div>
                      )}
                      <textarea ref={box} value={text} onChange={(e) => setText(e.target.value)} maxLength={4096} rows={2} aria-label="Reply"
                        onKeyDown={(e) => { if (e.key === 'Enter' && !e.shiftKey) { e.preventDefault(); void send(); } }}
                        onPaste={(e) => { const f = Array.from(e.clipboardData.files)[0]; if (f) { e.preventDefault(); pickFile(f); } }}
                        className="flex-1 rounded-xl border border-forest/20 p-2 text-sm" placeholder={file ? 'Add a caption (optional)…' : 'Type a reply… (Enter to send, Shift+Enter for a new line)'} />
                      <button onClick={send} disabled={sending || !(text.trim() || file)} aria-label="Send reply" className="grid h-10 w-12 shrink-0 place-items-center rounded-xl bg-forest text-white disabled:opacity-50">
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
