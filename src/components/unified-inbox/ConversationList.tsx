import { useMemo, useState } from 'react';
import {
  AlertCircle,
  ChevronLeft,
  ChevronRight,
  MessageCircle,
  RefreshCw,
  Search,
  X,
} from 'lucide-react';
import { InboxConversation, InboxView, unifiedInboxApi } from '../../services/unifiedInboxApi';
import { ConversationItem } from './ConversationItem';
import { inboxControlClass, tr } from './InboxPrimitives';

interface ConversationListProps {
  items: InboxConversation[];
  selected: { channel: string; id: number } | null;
  setSelected: (sel: { channel: any; id: number } | null) => void;
  channel: 'all' | 'whatsapp' | 'facebook' | 'instagram' | 'tiktok';
  setChannel: (c: 'all' | 'whatsapp' | 'facebook' | 'instagram' | 'tiktok') => void;
  search: string;
  setSearch: (s: string) => void;
  status: string;
  setStatus: (s: string) => void;
  loading: boolean;
  error: string;
  meta: any;
  page: number;
  setPage: (fn: any) => void;
  view: InboxView;
  setView: (v: InboxView) => void;
  counts: Record<string, number>;
  refresh: () => Promise<void>;
}

export function ConversationList({
  items,
  selected,
  setSelected,
  channel,
  setChannel,
  search,
  setSearch,
  status,
  setStatus,
  loading,
  error,
  meta,
  page,
  setPage,
  view,
  setView,
  counts,
  refresh,
}: ConversationListProps) {
  const [syncing, setSyncing] = useState(false);
  const [startingWhatsApp, setStartingWhatsApp] = useState(false);
  const [startError, setStartError] = useState('');

  const handleSync = async () => {
    setSyncing(true);
    try {
      await unifiedInboxApi.syncSocial();
      await refresh();
    } finally {
      setSyncing(false);
    }
  };

  const sortedItems = useMemo(
    () =>
      [...items].sort((a, b) => {
        const ta = a.last_message_at ? new Date(a.last_message_at).getTime() : 0;
        const tb = b.last_message_at ? new Date(b.last_message_at).getTime() : 0;
        return tb - ta;
      }),
    [items],
  );

  const trimmedSearch = search.trim();
  const searchDigits = trimmedSearch.replace(/\D/g, '');
  const isPhoneSearch =
    (channel === 'all' || channel === 'whatsapp') &&
    searchDigits.length >= 7 &&
    searchDigits.length <= 15 &&
    /^[+\d\s\-().]+$/.test(trimmedSearch);
  const hasExactWhatsappMatch = useMemo(
    () =>
      isPhoneSearch &&
      sortedItems.some(
        (item) =>
          item.channel === 'whatsapp' &&
          (item.external_id || '').replace(/\D/g, '') === searchDigits,
      ),
    [isPhoneSearch, searchDigits, sortedItems],
  );

  const handleStartWhatsApp = async () => {
    if (!isPhoneSearch || startingWhatsApp) return;
    setStartingWhatsApp(true);
    setStartError('');
    try {
      const res = await unifiedInboxApi.startWhatsApp(trimmedSearch);
      await refresh();
      setSelected({ channel: 'whatsapp', id: res.conversation_id });
    } catch (err: any) {
      setStartError(
        err?.response?.data?.message ||
          tr('Could not start WhatsApp conversation.', 'تعذر بدء محادثة واتساب.'),
      );
    } finally {
      setStartingWhatsApp(false);
    }
  };

  const quickTabs = [
    {
      key: 'all',
      label: tr('All', 'الكل'),
      active: view !== 'unread' && status === '',
      onClick: () => {
        if (view === 'unread') setView('team');
        setStatus('');
      },
    },
    {
      key: 'unread',
      label: tr('Unread', 'غير مقروءة'),
      active: view === 'unread',
      onClick: () => {
        setView('unread');
        setStatus('');
      },
    },
    {
      key: 'open',
      label: tr('Open', 'مفتوحة'),
      active: view !== 'unread' && status === 'open',
      onClick: () => {
        if (view === 'unread') setView('team');
        setStatus('open');
      },
    },
    {
      key: 'pending',
      label: tr('Pending', 'معلقة'),
      active: view !== 'unread' && status === 'pending',
      onClick: () => {
        if (view === 'unread') setView('team');
        setStatus('pending');
      },
    },
    {
      key: 'resolved',
      label: tr('Closed', 'مغلقة'),
      active: view !== 'unread' && status === 'resolved',
      onClick: () => {
        if (view === 'unread') setView('team');
        setStatus('resolved');
      },
    },
  ];

  return (
    <section
      className={`${
        selected ? 'hidden md:flex' : 'flex'
      } w-full shrink-0 flex-col border-r border-[#E5EAF0] bg-white md:w-[330px] xl:w-[360px]`}
    >
      <header className="space-y-2.5 border-b border-[#E5EAF0] px-3.5 py-3">
        <div className="flex items-center justify-between gap-2 lg:hidden">
          <h2 className="text-[15px] font-semibold text-[#172033]">
            {tr('Conversations', 'المحادثات')}
          </h2>
          <div className="flex items-center gap-1.5">
            <select
              value={channel}
              onChange={(event) => setChannel(event.target.value as any)}
              className={inboxControlClass}
              aria-label={tr('Channels', 'القنوات')}
            >
              <option value="all">{tr('All channels', 'كل القنوات')}</option>
              <option value="whatsapp">{tr('WhatsApp', 'واتساب')}</option>
              <option value="facebook">{tr('Facebook', 'فيسبوك')}</option>
              <option value="instagram">{tr('Instagram', 'إنستغرام')}</option>
              <option value="tiktok">TikTok</option>
            </select>
            <select
              value={view}
              onChange={(event) => setView(event.target.value as InboxView)}
              className={inboxControlClass}
              aria-label={tr('Inbox view', 'عرض الصندوق')}
            >
              <option value="team">
                {tr('All conversations', 'كل المحادثات')} ({counts.team || 0})
              </option>
              <option value="mine">
                {tr('My conversations', 'محادثاتي')} ({counts.mine || 0})
              </option>
              <option value="unread">
                {tr('Unread', 'غير مقروءة')} ({counts.unread || 0})
              </option>
              <option value="starred">{tr('Starred', 'مميزة بنجمة')}</option>
              <option value="unassigned">{tr('Unassigned', 'غير مسندة')}</option>
              <option value="sla_overdue">{tr('Past SLA deadline', 'تجاوزت مهلة الخدمة')}</option>
            </select>
          </div>
        </div>

        <div className="flex items-center gap-2">
          <label className="relative block flex-1">
            <Search
              className="pointer-events-none absolute left-3 top-2.5 text-[#64748B]"
              size={15}
            />
            <span className="sr-only">
              {tr('Search conversations', 'البحث في المحادثات')}
            </span>
            <input
              value={search}
              onChange={(event) => setSearch(event.target.value)}
              placeholder={tr('Search by name, mobile number or message…', 'الاسم أو رقم الجوال أو نص الرسالة…')}
              className="h-9 w-full rounded-[10px] border border-[#E5EAF0] bg-[#F8FAFC] pl-9 pr-7 text-[13px] text-[#172033] outline-none transition placeholder:text-[#64748B] focus:border-[#059669] focus:bg-white focus:ring-2 focus:ring-emerald-500/15"
            />
            {search && (
              <button
                type="button"
                onClick={() => setSearch('')}
                aria-label={tr('Clear search', 'مسح البحث')}
                className="absolute right-2 top-2 rounded p-0.5 text-[#64748B] hover:text-[#172033]"
              >
                <X size={13} />
              </button>
            )}
          </label>
          <button
            type="button"
            disabled={syncing}
            onClick={() => void handleSync()}
            title={tr('Sync social conversations', 'مزامنة محادثات التواصل')}
            className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-[10px] border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#172033] transition hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <RefreshCw size={13} className={syncing ? 'animate-spin text-[#059669]' : 'text-[#64748B]'} />
            <span className="hidden sm:inline">
              {syncing ? tr('Syncing', 'مزامنة…') : tr('Sync', 'مزامنة')}
            </span>
          </button>
        </div>

        <div className="flex items-center gap-1 overflow-x-auto pb-0.5">
          {quickTabs.map((tab) => (
            <button
              key={tab.key}
              type="button"
              onClick={tab.onClick}
              className={`shrink-0 rounded-lg px-2.5 py-1 text-xs font-medium transition ${
                tab.active
                  ? 'bg-[#172033] text-white'
                  : 'text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]'
              }`}
            >
              {tab.label}
            </button>
          ))}
        </div>

        <div className="flex items-center justify-between text-[11px] font-medium text-[#64748B]">
          <span>
            {meta.total ?? sortedItems.length} {tr('conversations', 'محادثة')}
          </span>
          {(meta.last_page || 1) > 1 && (
            <span>
              {tr('Page', 'صفحة')} {meta.current_page || 1} / {meta.last_page || 1}
            </span>
          )}
        </div>
      </header>

      <div className="flex-1 overflow-y-auto">
        {error && (
          <div className="m-3 flex flex-col gap-2 rounded-[10px] border border-red-200 bg-red-50 p-3 text-xs font-medium text-red-700">
            <div className="flex items-start gap-2">
              <AlertCircle size={14} className="mt-0.5 shrink-0" />
              <span className="flex-1">
                {tr('We couldn’t refresh your conversations. You can try again.', 'تعذر تحديث المحادثات. تقدر تحاول مرة ثانية.')}
              </span>
            </div>
            <button
              type="button"
              onClick={() => void refresh()}
              className="self-start rounded-md border border-red-200 bg-white px-2.5 py-1 text-[11px] font-semibold text-red-700 transition hover:bg-red-100"
            >
              {tr('Try again', 'إعادة المحاولة')}
            </button>
          </div>
        )}

        {loading ? (
          <ConversationSkeleton />
        ) : sortedItems.length ? (
          <>
            {isPhoneSearch && !hasExactWhatsappMatch && (
              <div className="border-b border-[#E5EAF0] bg-emerald-50/60 px-3.5 py-2.5">
                <button
                  type="button"
                  disabled={startingWhatsApp}
                  onClick={() => void handleStartWhatsApp()}
                  className="flex w-full items-center justify-center gap-2 rounded-[10px] bg-[#059669] px-3 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                >
                  <MessageCircle size={14} />
                  <span>
                    {startingWhatsApp
                      ? tr('Starting WhatsApp chat…', 'جاري بدء محادثة واتساب…')
                      : tr(
                          `Message ${trimmedSearch} on WhatsApp without saving contact`,
                          `مراسلة ${trimmedSearch} على واتساب بدون حفظ جهة الاتصال`,
                        )}
                  </span>
                </button>
                {startError && (
                  <p className="mt-1.5 text-[11px] font-medium text-red-600">{startError}</p>
                )}
              </div>
            )}
            {sortedItems.map((item) => (
              <ConversationItem
                key={`${item.channel}:${item.source_id}`}
                item={item}
                active={selected?.channel === item.channel && selected?.id === item.source_id}
                onSelect={() => setSelected({ channel: item.channel, id: item.source_id })}
              />
            ))}
          </>
        ) : (
          <div className="grid h-full min-h-56 place-items-center p-6 text-center">
            <div>
              <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] text-[#64748B]">
                <MessageCircle size={20} />
              </div>
              {isPhoneSearch ? (
                <>
                  <h3 className="mt-3 text-sm font-semibold text-[#172033]">
                    {tr('No saved conversation for this number', 'لا توجد محادثة محفوظة لهذا الرقم')}
                  </h3>
                  <p className="mt-1 max-w-64 text-xs leading-relaxed text-[#64748B]">
                    {tr(
                      'You can message this WhatsApp number directly without saving it as a contact.',
                      'يمكنك مراسلة رقم واتساب هذا مباشرة بدون حفظه كجهة اتصال.',
                    )}
                  </p>
                  <div className="mt-3 flex flex-col items-center gap-2">
                    <button
                      type="button"
                      disabled={startingWhatsApp}
                      onClick={() => void handleStartWhatsApp()}
                      className="inline-flex items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 py-2 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                    >
                      <MessageCircle size={14} />
                      <span>
                        {startingWhatsApp
                          ? tr('Starting WhatsApp chat…', 'جاري بدء محادثة واتساب…')
                          : tr(
                              'Message on WhatsApp without saving contact',
                              'مراسلة على واتساب بدون حفظ جهة الاتصال',
                            )}
                      </span>
                    </button>
                    {startError && (
                      <p className="text-[11px] font-medium text-red-600">{startError}</p>
                    )}
                    <button
                      type="button"
                      onClick={() => {
                        setSearch('');
                        setStatus('');
                        setChannel('all');
                        setView('team');
                      }}
                      className="inline-flex items-center rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-medium text-[#172033] transition hover:bg-[#F8FAFC]"
                    >
                      {tr('Clear search and filters', 'مسح البحث والفلاتر')}
                    </button>
                  </div>
                </>
              ) : search || status || channel !== 'all' || view !== 'team' ? (
                <>
                  <h3 className="mt-3 text-sm font-semibold text-[#172033]">
                    {tr('No conversations match your search or filters.', 'ما فيه محادثات تطابق بحثك أو الفلاتر اللي اخترتها.')}
                  </h3>
                  <p className="mt-1 max-w-56 text-xs leading-relaxed text-[#64748B]">
                    {tr('Try a different channel, status or search term.', 'تقدر تغير القناة أو حالة المحادثة أو كلمة البحث.')}
                  </p>
                  <button
                    type="button"
                    onClick={() => {
                      setSearch('');
                      setStatus('');
                      setChannel('all');
                      setView('team');
                    }}
                    className="mt-3 inline-flex items-center rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-medium text-[#172033] transition hover:bg-[#F8FAFC]"
                  >
                    {tr('Clear search and filters', 'مسح البحث والفلاتر')}
                  </button>
                </>
              ) : (
                <>
                  <h3 className="mt-3 text-sm font-semibold text-[#172033]">
                    {tr('0 conversations', 'عدد المحادثات: 0')}
                  </h3>
                  <p className="mt-1 max-w-56 text-xs leading-relaxed text-[#64748B]">
                    {tr('Your conversations will appear here when you receive your first message.', 'أول ما توصلك رسالة، بتظهر محادثاتك هنا.')}
                  </p>
                </>
              )}
            </div>
          </div>
        )}
      </div>

      {(meta.last_page || 1) > 1 && (
        <footer className="flex items-center justify-between border-t border-[#E5EAF0] px-3 py-2">
          <button
            type="button"
            disabled={page <= 1}
            onClick={() => setPage((current: number) => current - 1)}
            className="grid h-8 w-8 place-items-center rounded-[10px] border border-[#E5EAF0] text-[#64748B] transition hover:bg-[#F8FAFC] disabled:opacity-35"
            aria-label={tr('Previous page', 'الصفحة السابقة')}
          >
            <ChevronLeft size={15} />
          </button>
          <span className="text-[11px] font-medium text-[#64748B]">
            {tr('Showing', 'عرض')} {sortedItems.length} {tr('of', 'من')} {meta.total || sortedItems.length}
          </span>
          <button
            type="button"
            disabled={page >= (meta.last_page || 1)}
            onClick={() => setPage((current: number) => current + 1)}
            className="grid h-8 w-8 place-items-center rounded-[10px] border border-[#E5EAF0] text-[#64748B] transition hover:bg-[#F8FAFC] disabled:opacity-35"
            aria-label={tr('Next page', 'الصفحة التالية')}
          >
            <ChevronRight size={15} />
          </button>
        </footer>
      )}
    </section>
  );
}

function ConversationSkeleton() {
  return (
    <div className="divide-y divide-[#E5EAF0]/60">
      {Array.from({ length: 7 }, (_, index) => (
        <div key={index} className="flex items-start gap-2.5 px-3.5 py-3">
          <div className="h-10 w-10 shrink-0 animate-pulse rounded-full bg-slate-100" />
          <div className="flex-1 space-y-2 pt-0.5">
            <div className="flex justify-between gap-2">
              <div className="h-3.5 w-2/5 animate-pulse rounded bg-slate-100" />
              <div className="h-3 w-8 animate-pulse rounded bg-slate-100" />
            </div>
            <div className="h-3 w-4/5 animate-pulse rounded bg-slate-100" />
            <div className="h-3.5 w-16 animate-pulse rounded bg-slate-100" />
          </div>
        </div>
      ))}
    </div>
  );
}
