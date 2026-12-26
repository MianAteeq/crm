import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Bot,
  ChevronLeft,
  ExternalLink,
  Link2,
  MailOpen,
  MoreVertical,
  PanelRight,
  Star,
  UserPlus,
} from 'lucide-react';
import { InboxConversation } from '../../services/unifiedInboxApi';
import {
  Avatar,
  ChannelIcon,
  SlaBadge,
  channelLabel,
  inboxControlClass,
  tr,
} from './InboxPrimitives';

interface ChatHeaderProps {
  conversation: InboxConversation;
  boot: any;
  onBack: () => void;
  mutateState: (data: any) => Promise<void>;
  contextOpen: boolean;
  toggleContext: () => void;
  onOpenLinkContact: () => void;
}

export function ChatHeader({
  conversation,
  boot,
  onBack,
  mutateState,
  contextOpen,
  toggleContext,
  onOpenLinkContact,
}: ChatHeaderProps) {
  const [menuOpen, setMenuOpen] = useState(false);
  const menuRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onClickOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) {
        setMenuOpen(false);
      }
    };
    if (menuOpen) document.addEventListener('mousedown', onClickOutside);
    return () => document.removeEventListener('mousedown', onClickOutside);
  }, [menuOpen]);

  return (
    <>
      <header className="flex min-h-[64px] items-center gap-3 border-b border-[#E5EAF0] bg-white px-4 py-2.5">
        <button
          type="button"
          onClick={onBack}
          aria-label={tr('Back to conversations', 'العودة إلى المحادثات')}
          className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033] md:hidden"
        >
          <ChevronLeft size={18} />
        </button>

        <Avatar item={conversation} size="md" showChannelBadge />

        <div className="min-w-0 flex-1">
          <div className="flex flex-wrap items-center gap-2">
            <h2 className="truncate text-[15px] font-semibold text-[#172033]">
              {conversation.display_name}
            </h2>
            <span className="inline-flex items-center gap-1 rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-1.5 py-0.5 text-[11px] font-medium text-[#64748B]">
              <ChannelIcon channel={conversation.channel} size={11} />
              <span>{channelLabel(conversation.channel)}</span>
            </span>
            {conversation.identity_status === 'unresolved' ? (
              <button
                type="button"
                onClick={onOpenLinkContact}
                className="inline-flex items-center gap-1 rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-[#D97706] transition hover:bg-amber-100"
              >
                <Link2 size={11} />
                <span>{tr('Link Contact', 'ربط جهة اتصال')}</span>
              </button>
            ) : (
              conversation.contact_id && (
                <Link
                  to={`/contacts/edit/${conversation.contact_id}`}
                  className="hidden items-center gap-1 rounded-md border border-emerald-200/70 bg-emerald-50/70 px-1.5 py-0.5 text-[11px] font-medium text-[#059669] hover:bg-emerald-100/70 sm:inline-flex"
                >
                  <span>{tr('Linked', 'مرتبط')}</span>
                  <ExternalLink size={10} />
                </Link>
              )
            )}
          </div>
          <div className="mt-0.5 flex items-center gap-2 text-xs text-[#64748B]">
            {conversation.external_id && (
              <span className="truncate">{conversation.external_id}</span>
            )}
            <SlaBadge status={conversation.sla_status} due={conversation.sla_due_at} />
          </div>
        </div>

        <div className="hidden items-center gap-2 lg:flex">
          <select
            aria-label={tr('Assignee', 'المسؤول')}
            value={conversation.assigned_to_user_id || ''}
            onChange={(event) =>
              mutateState({
                assigned_to_user_id: event.target.value ? Number(event.target.value) : null,
              })
            }
            className={`${inboxControlClass} max-w-40`}
          >
            <option value="">{tr('Unassigned', 'غير مسندة')}</option>
            {boot?.users?.map((user: any) => (
              <option key={user.id} value={user.id}>
                {user.name}
              </option>
            ))}
          </select>

          <select
            aria-label={tr('Conversation status', 'حالة المحادثة')}
            value={conversation.status}
            onChange={(event) => mutateState({ status: event.target.value })}
            className={inboxControlClass}
          >
            <option value="open">{tr('Open', 'مفتوحة')}</option>
            <option value="pending">{tr('Pending', 'معلّقة')}</option>
            <option value="resolved">{tr('Closed', 'مغلقة')}</option>
          </select>
        </div>

        {conversation.channel === 'whatsapp' && (() => {
          const isBotOn =
            conversation.is_auto_reply_active === undefined || conversation.is_auto_reply_active === null
              ? true
              : Boolean(conversation.is_auto_reply_active) &&
                conversation.is_auto_reply_active !== (0 as any) &&
                conversation.is_auto_reply_active !== ('0' as any) &&
                conversation.is_auto_reply_active !== ('false' as any);
          return (
            <button
              type="button"
              onClick={() =>
                mutateState({
                  is_auto_reply_active: !isBotOn,
                })
              }
              title={
                isBotOn
                  ? tr('Auto-Reply ON — click to pause', 'الرد التلقائي مفعّل — اضغط للإيقاف')
                  : tr('Auto-Reply OFF — click to enable', 'الرد التلقائي متوقف — اضغط للتفعيل')
              }
              className={`hidden h-9 items-center gap-1.5 rounded-[10px] border px-2.5 text-xs font-medium transition sm:inline-flex ${
                isBotOn
                  ? 'border-emerald-200 bg-emerald-50 text-[#059669] hover:bg-emerald-100/70'
                  : 'border-[#E5EAF0] bg-[#F8FAFC] text-[#64748B] hover:text-[#172033]'
              }`}
            >
              <Bot size={14} />
              <span>{isBotOn ? tr('Bot ON', 'البوت مفعّل') : tr('Bot OFF', 'البوت متوقف')}</span>
            </button>
          );
        })()}

        <button
          type="button"
          onClick={() => mutateState({ is_starred: !conversation.is_starred })}
          aria-label={conversation.is_starred ? tr('Remove star', 'إزالة النجمة') : tr('Star conversation', 'تمييز بنجمة')}
          title={conversation.is_starred ? tr('Remove star', 'إزالة النجمة') : tr('Star conversation', 'تمييز بنجمة')}
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border transition ${
            conversation.is_starred
              ? 'border-amber-200 bg-amber-50 text-amber-500'
              : 'border-[#E5EAF0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]'
          }`}
        >
          <Star size={15} className={conversation.is_starred ? 'fill-current' : ''} />
        </button>

        <button
          type="button"
          onClick={toggleContext}
          aria-label={tr('Toggle customer details', 'إظهار/إخفاء تفاصيل العميل')}
          title={tr('Customer details', 'تفاصيل العميل')}
          className={`grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border transition ${
            contextOpen
              ? 'border-[#059669] bg-emerald-50 text-[#059669]'
              : 'border-[#E5EAF0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]'
          }`}
        >
          <PanelRight size={15} />
        </button>

        <div className="relative" ref={menuRef}>
          <button
            type="button"
            onClick={() => setMenuOpen((v) => !v)}
            aria-label={tr('More actions', 'إجراءات إضافية')}
            className="grid h-9 w-9 shrink-0 place-items-center rounded-[10px] border border-[#E5EAF0] bg-white text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <MoreVertical size={15} />
          </button>
          {menuOpen && (
            <div className="absolute right-0 top-10 z-30 w-48 rounded-[10px] border border-[#E5EAF0] bg-white py-1 shadow-lg">
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void mutateState({ is_unread: !conversation.is_unread });
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
              >
                <MailOpen size={14} className="text-[#64748B]" />
                <span>
                  {conversation.is_unread
                    ? tr('Mark as read', 'تحديد كمقروءة')
                    : tr('Mark as unread', 'تحديد كغير مقروءة')}
                </span>
              </button>
              <button
                type="button"
                onClick={() => {
                  setMenuOpen(false);
                  void mutateState({ is_following: !conversation.is_following });
                }}
                className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
              >
                <UserPlus size={14} className="text-[#64748B]" />
                <span>
                  {conversation.is_following
                    ? tr('Unfollow conversation', 'إلغاء المتابعة')
                    : tr('Follow conversation', 'متابعة المحادثة')}
                </span>
              </button>
              {conversation.identity_status === 'unresolved' && (
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    onOpenLinkContact();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#059669] hover:bg-[#F8FAFC]"
                >
                  <Link2 size={14} />
                  <span>{tr('Link CRM contact', 'ربط جهة اتصال')}</span>
                </button>
              )}
            </div>
          )}
        </div>
      </header>

      <div className="flex items-center gap-2 border-b border-[#E5EAF0] bg-white px-3.5 py-2 lg:hidden">
        <select
          aria-label={tr('Assignee', 'المسؤول')}
          value={conversation.assigned_to_user_id || ''}
          onChange={(event) =>
            mutateState({
              assigned_to_user_id: event.target.value ? Number(event.target.value) : null,
            })
          }
          className={`${inboxControlClass} min-w-0 flex-1`}
        >
          <option value="">{tr('Unassigned', 'غير مسندة')}</option>
          {boot?.users?.map((user: any) => (
            <option key={user.id} value={user.id}>
              {user.name}
            </option>
          ))}
        </select>
        <select
          aria-label={tr('Conversation status', 'حالة المحادثة')}
          value={conversation.status}
          onChange={(event) => mutateState({ status: event.target.value })}
          className={inboxControlClass}
        >
          <option value="open">{tr('Open', 'مفتوحة')}</option>
          <option value="pending">{tr('Pending', 'معلّقة')}</option>
          <option value="resolved">{tr('Closed', 'مغلقة')}</option>
        </select>
      </div>
    </>
  );
}
