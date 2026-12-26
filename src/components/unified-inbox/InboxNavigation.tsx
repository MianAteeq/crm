import {
  AtSign,
  BellRing,
  Clock3,
  Inbox,
  Layers,
  MailOpen,
  Settings2,
  Star,
  UserCheck,
  UserPlus,
  Users,
} from 'lucide-react';
import { InboxView } from '../../services/unifiedInboxApi';
import { ChannelIcon, tr } from './InboxPrimitives';

interface InboxNavigationProps {
  boot: any;
  counts: Record<string, number>;
  channel: 'all' | 'whatsapp' | 'facebook' | 'instagram' | 'tiktok';
  setChannel: (channel: 'all' | 'whatsapp' | 'facebook' | 'instagram' | 'tiktok') => void;
  view: InboxView;
  setView: (view: InboxView) => void;
  openSettings: () => void;
}

export function InboxNavigation({
  boot,
  counts,
  channel,
  setChannel,
  view,
  setView,
  openSettings,
}: InboxNavigationProps) {
  const groups: {
    label: string;
    items: { id: InboxView; label: string; icon: any }[];
  }[] = [
    {
      label: tr('Inbox', 'صندوق الوارد'),
      items: [
        { id: 'team', label: tr('All conversations', 'كل المحادثات'), icon: Users },
        { id: 'unread', label: tr('Unread', 'غير مقروءة'), icon: MailOpen },
        { id: 'starred', label: tr('Starred', 'مميزة بنجمة'), icon: Star },
      ],
    },
    {
      label: tr('MY WORK', 'عملي'),
      items: [
        { id: 'mine', label: tr('Assigned to me', 'مسندة لي'), icon: UserCheck },
        { id: 'following', label: tr('Following', 'أتابعها'), icon: UserPlus },
      ],
    },
    {
      label: tr('Team', 'الفريق'),
      items: [
        { id: 'unassigned', label: tr('Unassigned', 'غير مسندة'), icon: Inbox },
        { id: 'others', label: tr('Assigned to others', 'مسندة لأعضاء آخرين'), icon: AtSign },
      ],
    },
    {
      label: tr('SLA monitoring', 'متابعة مهلة الخدمة (SLA)'),
      items: [{ id: 'sla_overdue', label: tr('Past SLA deadline', 'تجاوزت مهلة الخدمة'), icon: BellRing }],
    },
  ];

  const channels: {
    id: 'all' | 'whatsapp' | 'facebook' | 'instagram' | 'tiktok';
    label: string;
  }[] = [
    { id: 'all', label: tr('All channels', 'كل القنوات') },
    { id: 'whatsapp', label: tr('WhatsApp', 'واتساب') },
    { id: 'facebook', label: tr('Facebook', 'فيسبوك') },
    { id: 'instagram', label: tr('Instagram', 'إنستغرام') },
    { id: 'tiktok', label: 'TikTok' },
  ];

  const whatsAppSlaActive = boot?.sla_policies?.some(
    (policy: any) => policy.channel === 'whatsapp' && policy.is_active,
  );

  return (
    <aside className="hidden w-[224px] shrink-0 flex-col border-r border-[#E5EAF0] bg-white lg:flex">
      <div className="flex items-center justify-between border-b border-[#E5EAF0] px-4 py-3.5">
        <div className="min-w-0">
          <h1 className="truncate text-[15px] font-semibold tracking-tight text-[#172033]">
            {tr('Conversations', 'المحادثات')}
          </h1>
          <p className="mt-0.5 text-[11px] font-medium text-[#64748B]">
            {tr('Customer conversations across channels in one inbox', 'محادثات عملائك من مختلف القنوات في صندوق واحد')}
          </p>
        </div>
        <button
          type="button"
          onClick={openSettings}
          aria-label={tr('Conversation settings', 'إعدادات المحادثات')}
          title={tr('Conversation settings', 'إعدادات المحادثات')}
          className="grid h-8 w-8 shrink-0 place-items-center rounded-[10px] border border-[#E5EAF0] bg-white text-[#64748B] transition hover:border-slate-300 hover:bg-[#F8FAFC] hover:text-[#172033]"
        >
          <Settings2 size={15} />
        </button>
      </div>

      <div className="flex-1 overflow-y-auto px-2.5 py-3 space-y-4">
        {groups.map((group) => (
          <div key={group.label}>
            <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
              {group.label}
            </div>
            <div className="space-y-0.5">
              {group.items.map(({ id, label, icon: Icon }) => {
                const active = view === id;
                const count = counts[id] ?? 0;
                return (
                  <button
                    key={id}
                    type="button"
                    onClick={() => setView(id)}
                    className={`flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-left text-[13px] transition ${
                      active
                        ? 'bg-emerald-50/90 font-semibold text-[#059669]'
                        : 'font-medium text-[#172033] hover:bg-[#F8FAFC]'
                    }`}
                  >
                    <Icon
                      size={15}
                      className={active ? 'shrink-0 text-[#059669]' : 'shrink-0 text-[#64748B]'}
                    />
                    <span className="min-w-0 flex-1 truncate">{label}</span>
                    {count > 0 && (
                      <span
                        className={`rounded-full px-1.5 py-0.5 text-[10px] font-semibold tabular-nums ${
                          active
                            ? 'bg-[#059669] text-white'
                            : id === 'sla_overdue'
                              ? 'bg-red-50 text-red-700'
                              : 'bg-[#F8FAFC] text-[#64748B]'
                        }`}
                      >
                        {count}
                      </span>
                    )}
                  </button>
                );
              })}
            </div>
          </div>
        ))}

        <div>
          <div className="px-2.5 pb-1 text-[10px] font-semibold uppercase tracking-wider text-[#64748B]">
            {tr('Channels', 'القنوات')}
          </div>
          <div className="space-y-0.5">
            {channels.map((ch) => {
              const active = channel === ch.id;
              return (
                <button
                  key={ch.id}
                  type="button"
                  onClick={() => setChannel(ch.id)}
                  className={`flex w-full items-center gap-2.5 rounded-[10px] px-2.5 py-1.5 text-left text-[13px] transition ${
                    active
                      ? 'bg-[#F8FAFC] font-semibold text-[#172033] ring-1 ring-inset ring-[#E5EAF0]'
                      : 'font-medium text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]'
                  }`}
                >
                  {ch.id === 'all' ? (
                    <Layers size={14} className="shrink-0 text-[#64748B]" />
                  ) : (
                    <ChannelIcon channel={ch.id} size={14} />
                  )}
                  <span className="min-w-0 flex-1 truncate">{ch.label}</span>
                </button>
              );
            })}
          </div>
        </div>
      </div>

      <div className="border-t border-[#E5EAF0] px-3 py-2.5">
        <div
          className={`flex items-center gap-2 rounded-[10px] border px-2.5 py-2 text-[11px] font-medium ${
            whatsAppSlaActive
              ? 'border-emerald-200/70 bg-emerald-50/70 text-[#059669]'
              : 'border-[#E5EAF0] bg-[#F8FAFC] text-[#64748B]'
          }`}
        >
          <Clock3 size={13} className="shrink-0" />
          <span className="truncate">
            {whatsAppSlaActive
              ? tr('SLA monitoring', 'متابعة مهلة الخدمة (SLA)')
              : tr('SLA monitoring is off', 'متابعة مهلة الخدمة غير مفعلة')}
          </span>
        </div>
      </div>
    </aside>
  );
}
