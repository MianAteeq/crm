import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { Loader2, Search, UserPlus, X } from 'lucide-react';
import { InboxConversation, unifiedInboxApi } from '../../services/unifiedInboxApi';
import { inboxControlClass, tr } from './InboxPrimitives';

interface LinkContactModalProps {
  conversation: InboxConversation;
  onClose: () => void;
  onLinked: () => Promise<void>;
}

export function LinkContactModal({ conversation, onClose, onLinked }: LinkContactModalProps) {
  const isSocial = conversation.channel !== 'whatsapp';
  const [tab, setTab] = useState<'search' | 'create'>('search');
  const [query, setQuery] = useState(conversation.display_name || '');
  const [results, setResults] = useState<any[]>([]);
  const [searching, setSearching] = useState(false);
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState('');
  const [form, setForm] = useState({
    name: conversation.display_name || '',
    email: '',
    phone: '',
    company: '',
  });

  useEffect(() => {
    let active = true;
    const timer = setTimeout(async () => {
      setSearching(true);
      try {
        const res = await unifiedInboxApi.searchContacts(query.trim());
        const list = res?.data?.data || res?.data || res?.contacts || (Array.isArray(res) ? res : []);
        if (active) setResults(Array.isArray(list) ? list : []);
      } catch {
        if (active) setResults([]);
      } finally {
        if (active) setSearching(false);
      }
    }, 250);
    return () => {
      active = false;
      clearTimeout(timer);
    };
  }, [query]);

  const handleLink = async (contactId: number) => {
    if (!isSocial) return;
    setSubmitting(true);
    setError('');
    try {
      await unifiedInboxApi.linkSocialContact(conversation.source_id, contactId);
      await onLinked();
      onClose();
    } catch (e: any) {
      setError(e.response?.data?.message || tr('Failed to link contact.', 'تعذّر ربط جهة الاتصال.'));
    } finally {
      setSubmitting(false);
    }
  };

  const handleCreate = async () => {
    if (!isSocial || !form.name.trim()) return;
    setSubmitting(true);
    setError('');
    try {
      await unifiedInboxApi.createSocialContact(conversation.source_id, {
        name: form.name.trim(),
        email: form.email.trim() || undefined,
        phone: form.phone.trim() || undefined,
        company: form.company.trim() || undefined,
      });
      await onLinked();
      onClose();
    } catch (e: any) {
      setError(e.response?.data?.message || tr('Failed to create contact.', 'تعذّر إنشاء جهة الاتصال.'));
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/45 p-4 backdrop-blur-[1px]">
      <div className="w-full max-w-md overflow-hidden rounded-xl border border-[#E5EAF0] bg-white shadow-xl">
        <header className="flex items-center justify-between border-b border-[#E5EAF0] px-4 py-3.5">
          <div>
            <h3 className="text-sm font-semibold text-[#172033]">
              {tr('Link CRM Contact', 'ربط جهة اتصال CRM')}
            </h3>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {conversation.display_name} · {conversation.external_id || conversation.channel}
            </p>
          </div>
          <button
            type="button"
            onClick={onClose}
            className="grid h-8 w-8 place-items-center rounded-[10px] text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <X size={16} />
          </button>
        </header>

        {isSocial ? (
          <>
            <div className="flex border-b border-[#E5EAF0] px-4">
              <button
                type="button"
                onClick={() => setTab('search')}
                className={`border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
                  tab === 'search'
                    ? 'border-[#059669] text-[#059669]'
                    : 'border-transparent text-[#64748B] hover:text-[#172033]'
                }`}
              >
                {tr('Existing Contact', 'جهة اتصال حالية')}
              </button>
              <button
                type="button"
                onClick={() => setTab('create')}
                className={`border-b-2 px-3 py-2.5 text-xs font-semibold transition ${
                  tab === 'create'
                    ? 'border-[#059669] text-[#059669]'
                    : 'border-transparent text-[#64748B] hover:text-[#172033]'
                }`}
              >
                {tr('Create New', 'إنشاء جديدة')}
              </button>
            </div>

            <div className="p-4">
              {error && (
                <div className="mb-3 rounded-[10px] border border-red-200 bg-red-50 px-3 py-2 text-xs font-medium text-red-700">
                  {error}
                </div>
              )}

              {tab === 'search' ? (
                <div className="space-y-3">
                  <div className="relative">
                    <Search size={14} className="pointer-events-none absolute left-3 top-2.5 text-[#64748B]" />
                    <input
                      value={query}
                      onChange={(e) => setQuery(e.target.value)}
                      placeholder={tr('Search CRM contacts by name, email, or phone…', 'ابحث بالاسم أو البريد أو الهاتف…')}
                      className={`${inboxControlClass} w-full pl-8`}
                    />
                  </div>
                  <div className="max-h-60 divide-y divide-[#E5EAF0]/70 overflow-y-auto rounded-[10px] border border-[#E5EAF0]">
                    {searching ? (
                      <div className="flex items-center justify-center py-8 text-xs text-[#64748B]">
                        <Loader2 size={15} className="mr-2 animate-spin" />
                        {tr('Searching contacts…', 'جاري البحث…')}
                      </div>
                    ) : results.length ? (
                      results.map((c: any) => (
                        <div
                          key={c.id}
                          className="flex items-center justify-between gap-3 px-3 py-2.5 hover:bg-[#F8FAFC]"
                        >
                          <div className="min-w-0">
                            <div className="truncate text-xs font-semibold text-[#172033]">{c.name}</div>
                            <div className="truncate text-[11px] text-[#64748B]">
                              {[c.email, c.phone].filter(Boolean).join(' · ') || tr('No contact info', 'لا توجد بيانات')}
                            </div>
                          </div>
                          <button
                            type="button"
                            disabled={submitting}
                            onClick={() => void handleLink(c.id)}
                            className="shrink-0 rounded-lg bg-[#059669] px-2.5 py-1.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                          >
                            {tr('Link', 'ربط')}
                          </button>
                        </div>
                      ))
                    ) : (
                      <div className="py-8 text-center text-xs text-[#64748B]">
                        {tr('No matching contacts found.', 'لم يتم العثور على جهات اتصال مطابقة.')}
                      </div>
                    )}
                  </div>
                </div>
              ) : (
                <div className="space-y-3">
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">
                      {tr('Full Name *', 'الاسم الكامل *')}
                    </label>
                    <input
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className={`${inboxControlClass} w-full`}
                    />
                  </div>
                  <div className="grid grid-cols-2 gap-2.5">
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#64748B]">
                        {tr('Phone', 'الهاتف')}
                      </label>
                      <input
                        value={form.phone}
                        onChange={(e) => setForm({ ...form, phone: e.target.value })}
                        className={`${inboxControlClass} w-full`}
                      />
                    </div>
                    <div>
                      <label className="mb-1 block text-xs font-medium text-[#64748B]">
                        {tr('Email', 'البريد')}
                      </label>
                      <input
                        type="email"
                        value={form.email}
                        onChange={(e) => setForm({ ...form, email: e.target.value })}
                        className={`${inboxControlClass} w-full`}
                      />
                    </div>
                  </div>
                  <div>
                    <label className="mb-1 block text-xs font-medium text-[#64748B]">
                      {tr('Company', 'الشركة')}
                    </label>
                    <input
                      value={form.company}
                      onChange={(e) => setForm({ ...form, company: e.target.value })}
                      className={`${inboxControlClass} w-full`}
                    />
                  </div>
                  <button
                    type="button"
                    disabled={submitting || !form.name.trim()}
                    onClick={() => void handleCreate()}
                    className="inline-flex h-9 w-full items-center justify-center gap-1.5 rounded-[10px] bg-[#059669] text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
                  >
                    {submitting ? <Loader2 size={14} className="animate-spin" /> : <UserPlus size={14} />}
                    <span>{tr('Create & Link Contact', 'إنشاء وربط جهة الاتصال')}</span>
                  </button>
                </div>
              )}
            </div>
          </>
        ) : (
          <div className="space-y-3 p-4 text-xs text-[#64748B]">
            <p className="leading-relaxed">
              {tr(
                'WhatsApp conversations link automatically by phone number. Create a contact with this phone number to link this thread:',
                'ترتبط محادثات واتساب تلقائيًا برقم الهاتف. أنشئ جهة اتصال بهذا الرقم لربط المحادثة:',
              )}{' '}
              <strong className="text-[#172033]">{conversation.external_id}</strong>
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={onClose}
                className="h-9 rounded-[10px] border border-[#E5EAF0] px-3 font-medium text-[#172033] hover:bg-[#F8FAFC]"
              >
                {tr('Close', 'إغلاق')}
              </button>
              <Link
                to="/contacts/add"
                className="inline-flex h-9 items-center gap-1.5 rounded-[10px] bg-[#059669] px-3 font-semibold text-white hover:bg-emerald-700"
              >
                <UserPlus size={14} />
                <span>{tr('Add Contact', 'إضافة جهة اتصال')}</span>
              </Link>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
