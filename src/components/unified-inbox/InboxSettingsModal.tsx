import { useEffect, useState } from 'react';
import { MessageCircle, X } from 'lucide-react';
import { unifiedInboxApi } from '../../services/unifiedInboxApi';
import { inboxControlClass, tr } from './InboxPrimitives';

interface InboxSettingsModalProps {
  boot: any;
  close: () => void;
  reload: () => Promise<void>;
}

export function InboxSettingsModal({ boot, close, reload }: InboxSettingsModalProps) {
  const [tab, setTab] = useState<'snippets' | 'sla' | 'report'>('snippets');
  const [snippets, setSnippets] = useState<any[]>([]);
  const [snippet, setSnippet] = useState({
    title: '',
    category: 'General',
    body: '',
    visibility: 'shared',
  });
  const existingPolicy = boot?.sla_policies?.find((item: any) => item.channel === 'whatsapp');
  const [policy, setPolicy] = useState<any>(
    existingPolicy || {
      channel: 'whatsapp',
      response_minutes: 60,
      warning_minutes: 15,
      is_active: false,
      ai_reply_stops_clock: false,
      workflow_reply_stops_clock: false,
    },
  );
  const [report, setReport] = useState<any>(null);
  const [saving, setSaving] = useState(false);

  const load = async () => {
    const [snippetResult, reportResult] = await Promise.all([
      unifiedInboxApi.snippets(),
      unifiedInboxApi.slaReport('whatsapp').catch(() => null),
    ]);
    setSnippets(snippetResult.data || []);
    setReport(reportResult);
  };

  useEffect(() => {
    void load();
  }, []);

  const saveSnippet = async () => {
    setSaving(true);
    try {
      await unifiedInboxApi.saveSnippet(snippet);
      setSnippet({ title: '', category: 'General', body: '', visibility: 'shared' });
      await load();
    } finally {
      setSaving(false);
    }
  };

  const savePolicy = async () => {
    setSaving(true);
    try {
      const result = await unifiedInboxApi.saveSlaPolicy({ ...policy, channel: 'whatsapp' });
      setPolicy(result.policy);
      await reload();
      await load();
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="fixed inset-0 z-[80] grid place-items-center bg-slate-950/50 p-4 backdrop-blur-[1px]">
      <div className="max-h-[90vh] w-full max-w-3xl overflow-hidden rounded-xl border border-[#E5EAF0] bg-white shadow-2xl">
        <header className="flex items-center justify-between border-b border-[#E5EAF0] px-5 py-4">
          <div>
            <h2 className="text-base font-semibold text-[#172033]">
              {tr('Inbox Settings', 'إعدادات صندوق الوارد')}
            </h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {tr('Saved replies and WhatsApp SLA monitoring', 'الردود المحفوظة ومراقبة مستوى خدمة واتساب')}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            className="grid h-8 w-8 place-items-center rounded-[10px] text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <X size={16} />
          </button>
        </header>

        <div className="flex border-b border-[#E5EAF0] px-5">
          {(['snippets', 'sla', 'report'] as const).map((item) => (
            <button
              key={item}
              type="button"
              onClick={() => setTab(item)}
              className={`border-b-2 px-4 py-3 text-xs font-semibold capitalize transition ${
                tab === item
                  ? 'border-[#059669] text-[#059669]'
                  : 'border-transparent text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {item === 'sla' ? 'SLA Policy' : item === 'snippets' ? 'Saved Replies' : 'SLA Report'}
            </button>
          ))}
        </div>

        <div className="max-h-[68vh] overflow-y-auto p-5">
          {tab === 'snippets' && (
            <div className="grid gap-5 md:grid-cols-2">
              <div className="space-y-3">
                <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  {tr('Create saved reply', 'إنشاء رد محفوظ')}
                </h3>
                <input
                  value={snippet.title}
                  onChange={(event) => setSnippet({ ...snippet, title: event.target.value })}
                  placeholder={tr('Reply title', 'عنوان الرد')}
                  className={`${inboxControlClass} w-full`}
                />
                <div className="grid grid-cols-2 gap-2">
                  <input
                    value={snippet.category}
                    onChange={(event) => setSnippet({ ...snippet, category: event.target.value })}
                    placeholder={tr('Category', 'التصنيف')}
                    className={inboxControlClass}
                  />
                  <select
                    value={snippet.visibility}
                    onChange={(event) => setSnippet({ ...snippet, visibility: event.target.value })}
                    className={inboxControlClass}
                  >
                    <option value="shared">Shared</option>
                    <option value="private">Private</option>
                  </select>
                </div>
                <textarea
                  rows={6}
                  value={snippet.body}
                  onChange={(event) => setSnippet({ ...snippet, body: event.target.value })}
                  placeholder="Variables: {{contact.first_name}}, {{contact.company}}, {{agent.name}}"
                  className="w-full rounded-[10px] border border-[#E5EAF0] p-3 text-xs text-[#172033] outline-none focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15"
                />
                <button
                  type="button"
                  disabled={saving || !snippet.title || !snippet.body}
                  onClick={() => void saveSnippet()}
                  className="h-9 w-full rounded-[10px] bg-[#059669] text-xs font-semibold text-white disabled:opacity-40"
                >
                  {tr('Save Reply', 'حفظ الرد')}
                </button>
              </div>

              <div>
                <h3 className="mb-3 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                  {tr('Available replies', 'الردود المتاحة')}
                </h3>
                <div className="space-y-2">
                  {snippets.map((item) => (
                    <div key={item.id} className="rounded-[10px] border border-[#E5EAF0] p-3">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <div className="text-xs font-semibold text-[#172033]">{item.title}</div>
                          <div className="mt-0.5 text-[10px] uppercase text-[#64748B]">
                            {item.category || 'General'} · {item.visibility}
                          </div>
                        </div>
                        <button
                          type="button"
                          onClick={async () => {
                            await unifiedInboxApi.deleteSnippet(item.id);
                            await load();
                          }}
                          className="text-[11px] font-semibold text-red-600 hover:underline"
                        >
                          {tr('Delete', 'حذف')}
                        </button>
                      </div>
                      <p className="mt-1.5 line-clamp-3 whitespace-pre-wrap text-xs text-[#64748B]">
                        {item.body}
                      </p>
                    </div>
                  ))}
                  {!snippets.length && (
                    <div className="py-6 text-center text-xs text-[#64748B]">
                      {tr('No saved replies yet', 'لا توجد ردود محفوظة')}
                    </div>
                  )}
                </div>
              </div>
            </div>
          )}

          {tab === 'sla' && (
            <div className="space-y-4">
              <div className="rounded-[10px] border border-blue-200 bg-blue-50 p-3.5 text-xs text-blue-800">
                The timer starts when a WhatsApp customer sends an unanswered message. A human reply stops the timer.
              </div>
              <div className="rounded-xl border border-[#E5EAF0] p-4">
                <div className="mb-3 flex items-center justify-between">
                  <div className="flex items-center gap-2">
                    <MessageCircle size={15} className="text-[#059669]" />
                    <span className="text-sm font-semibold text-[#172033]">WhatsApp response SLA</span>
                  </div>
                  <label className="flex items-center gap-2 text-xs font-medium text-[#172033]">
                    <input
                      type="checkbox"
                      checked={!!policy.is_active}
                      onChange={(event) => setPolicy({ ...policy, is_active: event.target.checked })}
                    />
                    Active
                  </label>
                </div>
                <div className="grid gap-3 sm:grid-cols-2">
                  <label className="text-xs font-medium text-[#64748B]">
                    Response target (minutes)
                    <input
                      type="number"
                      min="1"
                      value={policy.response_minutes}
                      onChange={(event) =>
                        setPolicy({ ...policy, response_minutes: Number(event.target.value) })
                      }
                      className={`${inboxControlClass} mt-1 w-full`}
                    />
                  </label>
                  <label className="text-xs font-medium text-[#64748B]">
                    Warning before due (minutes)
                    <input
                      type="number"
                      min="0"
                      value={policy.warning_minutes}
                      onChange={(event) =>
                        setPolicy({ ...policy, warning_minutes: Number(event.target.value) })
                      }
                      className={`${inboxControlClass} mt-1 w-full`}
                    />
                  </label>
                </div>
                <button
                  type="button"
                  disabled={saving}
                  onClick={() => void savePolicy()}
                  className="mt-4 h-9 rounded-[10px] bg-[#059669] px-4 text-xs font-semibold text-white disabled:opacity-40"
                >
                  Save WhatsApp Policy
                </button>
              </div>
            </div>
          )}

          {tab === 'report' && (
            <div>
              <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
                {['running', 'warning', 'overdue', 'met'].map((key) => (
                  <div key={key} className="rounded-xl border border-[#E5EAF0] p-3.5">
                    <div className="text-[10px] font-semibold uppercase text-[#64748B]">{key}</div>
                    <div className="mt-1 text-xl font-semibold text-[#172033]">
                      {report?.counts?.[key] || 0}
                    </div>
                  </div>
                ))}
              </div>
              <div className="mt-4 rounded-xl border border-[#E5EAF0] p-4">
                <div className="text-xs font-medium text-[#64748B]">Average human response</div>
                <div className="mt-1 text-lg font-semibold text-[#172033]">
                  {report?.average_response_minutes != null
                    ? `${report.average_response_minutes} minutes`
                    : 'No completed SLA samples'}
                </div>
              </div>
            </div>
          )}
        </div>
      </div>
    </div>
  );
}
