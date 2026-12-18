import { Star, UserPlus } from 'lucide-react';
import { InboxConversation } from '../../services/unifiedInboxApi';
import { Avatar, SlaBadge, StatusBadge, relativeTime, tr } from './InboxPrimitives';

interface ConversationItemProps {
  item: InboxConversation;
  active: boolean;
  onSelect: () => void;
}

export function ConversationItem({ item, active, onSelect }: ConversationItemProps) {
  return (
    <button
      type="button"
      onClick={onSelect}
      className={`group w-full border-b border-[#E5EAF0]/70 px-3.5 py-3 text-left transition ${
        active
          ? 'bg-emerald-50/60 shadow-[inset_3px_0_0_#059669]'
          : 'bg-white hover:bg-[#F8FAFC]'
      }`}
    >
      <div className="flex items-start gap-2.5">
        <Avatar item={item} size="md" showChannelBadge />

        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <span
                className={`truncate text-[13px] leading-snug ${
                  item.is_unread ? 'font-semibold text-[#172033]' : 'font-medium text-[#172033]'
                }`}
              >
                {item.display_name}
              </span>
              {item.is_starred && (
                <Star size={11} className="shrink-0 fill-amber-400 text-amber-400" />
              )}
              {item.is_following && (
                <UserPlus size={11} className="shrink-0 text-blue-500" />
              )}
            </div>
            <span className="shrink-0 whitespace-nowrap text-[11px] font-medium text-[#64748B]">
              {relativeTime(item.last_message_at)}
            </span>
          </div>

          <div className="mt-0.5 flex items-center justify-between gap-2">
            <p
              className={`line-clamp-1 flex-1 text-xs leading-relaxed ${
                item.is_unread ? 'font-medium text-[#172033]' : 'text-[#64748B]'
              }`}
            >
              {item.last_message || tr('No message preview', 'لا توجد معاينة للرسالة')}
            </p>
            {item.is_unread && (
              <span className="grid h-4.5 min-w-4.5 shrink-0 place-items-center rounded-full bg-[#059669] px-1 text-[10px] font-semibold text-white tabular-nums">
                {item.unread_count || 1}
              </span>
            )}
          </div>

          <div className="mt-1.5 flex items-center justify-between gap-2">
            <div className="flex min-w-0 items-center gap-1.5">
              <StatusBadge value={item.status} />
              <SlaBadge status={item.sla_status} due={item.sla_due_at} />
            </div>
            {item.assigned_to_name && (
              <span className="truncate text-[11px] font-medium text-[#64748B]">
                {item.assigned_to_name}
              </span>
            )}
          </div>
        </div>
      </div>
    </button>
  );
}
