import { useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  Bot,
  Building2,
  CalendarDays,
  Clock3,
  ExternalLink,
  FileText,
  Flag,
  Link2,
  ListTodo,
  Mail,
  Phone,
  Tag,
  UserCheck,
  X,
} from 'lucide-react';
import { unifiedInboxApi } from '../../services/unifiedInboxApi';
import {
  ChannelIcon,
  channelLabel,
  formatTime,
  inboxControlClass,
  relativeTime,
  tr,
} from './InboxPrimitives';
import { LinkContactModal } from './LinkContactModal';

interface CustomerDetailsPanelProps {
  detail: any;
  boot: any;
  selected: { channel: any; id: number } | null;
  open: boolean;
  close: () => void;
  refresh: () => Promise<void>;
  mutateState: (data: any) => Promise<void>;
  addNote: (content: string) => Promise<void>;
}

export function CustomerDetailsPanel({
  detail,
  boot,
  selected,
  open,
  close,
  refresh,
  mutateState,
  addNote,
}: CustomerDetailsPanelProps) {
  const context = detail?.context;
  const conversation = detail?.conversation;
  const notes = detail?.notes || [];

  const [taskOpen, setTaskOpen] = useState(false);
  const [task, setTask] = useState({
    title: 'Follow up with customer',
    priority: 'normal',
    owner_id: '',
    due_at: '',
  });
  const [savingTask, setSavingTask] = useState(false);
  const [taskError, setTaskError] = useState('');

  const [noteText, setNoteText] = useState('');
  const [savingNote, setSavingNote] = useState(false);
  const [linkModalOpen, setLinkModalOpen] = useState(false);

  if (!open || !conversation) return null;

  const createTask = async () => {
    if (!selected || !task.title.trim()) return;
    setSavingTask(true);
    setTaskError('');
    try {
      await unifiedInboxApi.createTask(selected.channel, selected.id, {
        ...task,
        owner_id: task.owner_id || null,
        due_at: task.due_at || null,
      });
      setTaskOpen(false);
      await refresh();
    } catch (exception: any) {
      setTaskError(
        exception.response?.data?.message || tr('Follow-up task could not be created.', 'تعذّر إنشاء المهمة.'),
      );
    } finally {
      setSavingTask(false);
    }
  };

  const handleAddNote = async () => {
    if (!noteText.trim() || savingNote) return;
    setSavingNote(true);
    try {
      await addNote(noteText.trim());
      setNoteText('');
    } finally {
      setSavingNote(false);
    }
  };

  const customFields =
    context?.contact?.custom_fields || context?.custom_fields || context?.contact?.customFields || null;

  return (
    <>
      <button
        type="button"
        aria-label={tr('Close customer details', 'إغلاق تفاصيل العميل')}
        onClick={close}
        className="fixed inset-0 z-40 cursor-default bg-slate-950/20 backdrop-blur-[1px] xl:hidden"
      />

      <aside className="fixed inset-y-0 right-0 z-50 flex w-[min(92vw,340px)] shrink-0 flex-col border-l border-[#E5EAF0] bg-white shadow-xl xl:static xl:z-auto xl:w-[320px] xl:shadow-none">
        <header className="flex min-h-[64px] items-center justify-between border-b border-[#E5EAF0] px-4 py-3">
          <div>
            <h3 className="text-sm font-semibold text-[#172033]">
              {tr('Customer Details', 'تفاصيل العميل')}
            </h3>
            <p className="text-[11px] text-[#64748B]">
              {tr('CRM profile & activity', 'ملف العميل والنشاط')}
            </p>
          </div>
          <button
            type="button"
            onClick={close}
            aria-label={tr('Close customer details', 'إغلاق تفاصيل العميل')}
            className="grid h-8 w-8 place-items-center rounded-[10px] text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <X size={16} />
          </button>
        </header>

        <div className="flex-1 space-y-3 overflow-y-auto p-3.5">
          {conversation.channel === 'whatsapp' && (
            <SectionCard title={tr('AUTOMATION', 'الأتمتة')} icon={Bot}>
              <div className="flex items-center justify-between gap-2">
                <div className="text-xs text-[#64748B]">
                  {conversation.is_auto_reply_active !== false
                    ? tr('Bot workflows active', 'الرد التلقائي مفعّل')
                    : tr('Bot paused (manual)', 'الرد التلقائي متوقف')}
                </div>
                <button
                  type="button"
                  onClick={() =>
                    mutateState({
                      is_auto_reply_active: conversation.is_auto_reply_active === false ? true : false,
                    })
                  }
                  className={`rounded-lg border px-2.5 py-1 text-xs font-semibold transition ${
                    conversation.is_auto_reply_active !== false
                      ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                      : 'border-[#E5EAF0] bg-[#F8FAFC] text-[#64748B]'
                  }`}
                >
                  {conversation.is_auto_reply_active !== false ? 'ON' : 'OFF'}
                </button>
              </div>
            </SectionCard>
          )}

          {!context ? (
            <div className="rounded-xl border border-amber-200 bg-amber-50/70 p-4 text-center">
              <AlertCircle size={20} className="mx-auto text-[#D97706]" />
              <h4 className="mt-2 text-xs font-semibold text-[#172033]">
                {tr('Contact not linked', 'جهة الاتصال غير مرتبطة')}
              </h4>
              <p className="mt-1 text-[11px] leading-relaxed text-[#64748B]">
                {tr(
                  'Link this conversation to a CRM contact to view profile details, tags, tasks, and activity.',
                  'اربط هذه المحادثة بجهة اتصال CRM لعرض الملف الشخصي والوسوم والمهام والنشاط.',
                )}
              </p>
              <button
                type="button"
                onClick={() => setLinkModalOpen(true)}
                className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white transition hover:bg-emerald-700"
              >
                <Link2 size={13} />
                <span>{tr('Link Contact', 'ربط جهة اتصال')}</span>
              </button>
            </div>
          ) : (
            <>
              <SectionCard title={tr('PROFILE', 'الملف الشخصي')} icon={UserCheck}>
                <div className="flex items-start justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate text-sm font-semibold text-[#172033]">
                      {context.contact.name}
                    </div>
                    {context.contact.job_title && (
                      <div className="text-xs text-[#64748B]">{context.contact.job_title}</div>
                    )}
                  </div>
                  <Link
                    to={`/contacts/edit/${context.contact.id}`}
                    className="inline-flex shrink-0 items-center gap-1 text-[11px] font-semibold text-[#059669] hover:underline"
                  >
                    <span>{tr('Open', 'فتح')}</span>
                    <ExternalLink size={10} />
                  </Link>
                </div>

                <div className="mt-2.5 space-y-1.5 text-xs text-[#64748B]">
                  <div className="flex items-center gap-2">
                    <Phone size={12} className="shrink-0" />
                    <span className="truncate text-[#172033]">
                      {context.contact.phone || tr('No phone', 'لا يوجد هاتف')}
                    </span>
                  </div>
                  <div className="flex items-center gap-2">
                    <Mail size={12} className="shrink-0" />
                    <span className="truncate text-[#172033]">
                      {context.contact.email || tr('No email', 'لا يوجد بريد')}
                    </span>
                  </div>
                  {context.contact.business && (
                    <div className="flex items-center gap-2">
                      <Building2 size={12} className="shrink-0" />
                      <span className="truncate text-[#172033]">
                        {context.contact.business.business_name}
                      </span>
                    </div>
                  )}
                  <div className="flex items-center gap-2">
                    <ChannelIcon channel={conversation.channel} size={12} />
                    <span className="truncate">
                      {channelLabel(conversation.channel)} · {conversation.external_id || '—'}
                    </span>
                  </div>
                </div>
              </SectionCard>

              <SectionCard
                title={tr('TAGS', 'الوسوم')}
                icon={Tag}
                count={context.contact.tags?.length || 0}
              >
                {context.contact.lead_status && (
                  <div className="mb-2 text-[11px] text-[#64748B]">
                    {tr('Lead status:', 'حالة العميل:')}{' '}
                    <span className="font-semibold capitalize text-[#172033]">
                      {context.contact.lead_status}
                    </span>
                  </div>
                )}
                {context.contact.tags?.length ? (
                  <div className="flex flex-wrap gap-1.5">
                    {context.contact.tags.map((tag: any) => (
                      <span
                        key={tag.id}
                        className="rounded-md px-2 py-0.5 text-[11px] font-medium"
                        style={{
                          backgroundColor: `${tag.color || '#64748b'}18`,
                          color: tag.color || '#64748b',
                        }}
                      >
                        {tag.name}
                      </span>
                    ))}
                  </div>
                ) : (
                  <EmptyRow text={tr('No tags assigned', 'لا توجد وسوم')} />
                )}
              </SectionCard>

              <SectionCard
                title={tr('ACTIVITY', 'النشاط')}
                icon={Clock3}
                action={
                  <button
                    type="button"
                    onClick={() => setTaskOpen((v) => !v)}
                    className="text-[11px] font-semibold text-[#059669] hover:underline"
                  >
                    + {tr('Follow-up', 'متابعة')}
                  </button>
                }
              >
                {taskOpen && (
                  <div className="mb-3 space-y-2 rounded-[10px] border border-[#E5EAF0] bg-[#F8FAFC] p-2.5">
                    <input
                      value={task.title}
                      onChange={(event) => setTask({ ...task, title: event.target.value })}
                      className={`${inboxControlClass} w-full`}
                      placeholder={tr('Task title', 'عنوان المهمة')}
                    />
                    <div className="grid grid-cols-2 gap-1.5">
                      <select
                        value={task.owner_id}
                        onChange={(event) => setTask({ ...task, owner_id: event.target.value })}
                        className={inboxControlClass}
                      >
                        <option value="">{tr('Unassigned', 'غير مسندة')}</option>
                        {boot?.users?.map((user: any) => (
                          <option key={user.id} value={user.id}>
                            {user.name}
                          </option>
                        ))}
                      </select>
                      <select
                        value={task.priority}
                        onChange={(event) => setTask({ ...task, priority: event.target.value })}
                        className={inboxControlClass}
                      >
                        <option value="normal">{tr('Normal', 'عادي')}</option>
                        <option value="high">{tr('High', 'مرتفع')}</option>
                        <option value="urgent">{tr('Urgent', 'عاجل')}</option>
                        <option value="low">{tr('Low', 'منخفض')}</option>
                      </select>
                    </div>
                    <input
                      type="datetime-local"
                      value={task.due_at}
                      onChange={(event) => setTask({ ...task, due_at: event.target.value })}
                      className={`${inboxControlClass} w-full`}
                    />
                    {taskError && <p className="text-[11px] font-medium text-red-600">{taskError}</p>}
                    <button
                      type="button"
                      onClick={() => void createTask()}
                      disabled={savingTask || !task.title.trim()}
                      className="h-8 w-full rounded-lg bg-[#059669] text-xs font-semibold text-white disabled:opacity-40"
                    >
                      {savingTask ? tr('Creating…', 'جاري الإنشاء…') : tr('Create Task', 'إنشاء مهمة')}
                    </button>
                  </div>
                )}

                <div className="space-y-2.5 text-xs">
                  {context.contact.opportunities?.length > 0 && (
                    <div>
                      <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase text-[#64748B]">
                        <Flag size={10} />
                        <span>{tr('Opportunities', 'الفرص')}</span>
                      </div>
                      {context.contact.opportunities.map((opp: any) => (
                        <div key={opp.id} className="border-t border-[#E5EAF0]/70 py-1.5 first:border-0">
                          <div className="font-medium text-[#172033]">{opp.name}</div>
                          <div className="text-[11px] text-[#64748B]">
                            {opp.stage?.name} · {opp.currency_code} {Number(opp.value || 0).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {context.contact.tasks?.length > 0 && (
                    <div>
                      <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase text-[#64748B]">
                        <ListTodo size={10} />
                        <span>{tr('Tasks', 'المهام')}</span>
                      </div>
                      {context.contact.tasks.map((item: any) => (
                        <div key={item.id} className="border-t border-[#E5EAF0]/70 py-1.5 first:border-0">
                          <div className="font-medium text-[#172033]">{item.title}</div>
                          <div className="text-[11px] text-[#64748B]">
                            {item.owner?.name || tr('Unassigned', 'غير مسندة')}
                            {item.due_at && ` · ${new Date(item.due_at).toLocaleDateString()}`}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {context.contact.appointments?.length > 0 && (
                    <div>
                      <div className="mb-1 flex items-center gap-1 text-[10px] font-semibold uppercase text-[#64748B]">
                        <CalendarDays size={10} />
                        <span>{tr('Appointments', 'المواعيد')}</span>
                      </div>
                      {context.contact.appointments.map((apt: any) => (
                        <div key={apt.id} className="border-t border-[#E5EAF0]/70 py-1.5 first:border-0">
                          <div className="font-medium text-[#172033]">{apt.title}</div>
                          <div className="text-[11px] text-[#64748B]">
                            {new Date(apt.starts_at).toLocaleString()}
                          </div>
                        </div>
                      ))}
                    </div>
                  )}

                  {context.activities?.length > 0 ? (
                    context.activities.slice(0, 5).map((activity: any) => (
                      <div key={activity.id} className="border-t border-[#E5EAF0]/70 py-1.5 first:border-0">
                        <div className="font-medium text-[#172033]">{activity.title}</div>
                        <div className="text-[11px] text-[#64748B]">
                          {relativeTime(activity.occurred_at)} · {activity.user?.name || 'System'}
                        </div>
                      </div>
                    ))
                  ) : (
                    !context.contact.opportunities?.length &&
                    !context.contact.tasks?.length &&
                    !context.contact.appointments?.length && (
                      <EmptyRow text={tr('No recent CRM activity', 'لا يوجد نشاط حديث')} />
                    )
                  )}
                </div>
              </SectionCard>

              {customFields && Object.keys(customFields).length > 0 && (
                <SectionCard title={tr('CUSTOM FIELDS', 'حقول مخصصة')} icon={FileText}>
                  <div className="space-y-1.5 text-xs">
                    {Object.entries(customFields).map(([key, val]: [string, any]) => (
                      <div key={key} className="flex items-center justify-between gap-2">
                        <span className="truncate text-[#64748B]">{key}</span>
                        <span className="truncate font-medium text-[#172033]">
                          {val != null && val !== '' ? String(val) : '—'}
                        </span>
                      </div>
                    ))}
                  </div>
                </SectionCard>
              )}
            </>
          )}

          <SectionCard title={tr('NOTES', 'الملاحظات')} icon={FileText} count={notes.length}>
            <div className="space-y-2">
              <div className="flex gap-1.5">
                <input
                  value={noteText}
                  onChange={(e) => setNoteText(e.target.value)}
                  onKeyDown={(e) => {
                    if (e.key === 'Enter') {
                      e.preventDefault();
                      void handleAddNote();
                    }
                  }}
                  placeholder={tr('Add internal note…', 'أضف ملاحظة داخلية…')}
                  className={`${inboxControlClass} h-8 flex-1`}
                />
                <button
                  type="button"
                  disabled={!noteText.trim() || savingNote}
                  onClick={() => void handleAddNote()}
                  className="h-8 rounded-lg bg-[#D97706] px-2.5 text-xs font-semibold text-white disabled:opacity-40"
                >
                  {tr('Add', 'إضافة')}
                </button>
              </div>
              {notes.length ? (
                notes.slice(-4).reverse().map((note: any) => (
                  <div
                    key={note.id}
                    className="rounded-lg border border-amber-200/70 bg-amber-50/70 p-2 text-xs text-amber-950"
                  >
                    <div className="whitespace-pre-wrap leading-relaxed">{note.content}</div>
                    <div className="mt-1 text-[10px] text-[#D97706]">
                      {note.user?.name || tr('Team', 'الفريق')} · {formatTime(note.created_at)}
                    </div>
                  </div>
                ))
              ) : (
                <EmptyRow text={tr('No internal notes yet', 'لا توجد ملاحظات داخلية')} />
              )}
            </div>
          </SectionCard>
        </div>
      </aside>

      {linkModalOpen && (
        <LinkContactModal
          conversation={conversation}
          onClose={() => setLinkModalOpen(false)}
          onLinked={refresh}
        />
      )}
    </>
  );
}

function SectionCard({
  title,
  icon: Icon,
  count,
  action,
  children,
}: {
  title: string;
  icon: any;
  count?: number;
  action?: any;
  children: any;
}) {
  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-3">
      <div className="mb-2 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
        <Icon size={12} className="text-[#059669]" />
        <span className="flex-1">{title}</span>
        {count !== undefined && (
          <span className="rounded-full bg-[#F8FAFC] px-1.5 py-0.5 text-[10px] text-[#64748B]">
            {count}
          </span>
        )}
        {action}
      </div>
      {children}
    </section>
  );
}

function EmptyRow({ text }: { text: string }) {
  return <div className="py-2 text-center text-[11px] text-[#64748B]">{text}</div>;
}
