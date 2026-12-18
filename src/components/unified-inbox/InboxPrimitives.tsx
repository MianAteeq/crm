import { AlertCircle, Check, CheckCheck, Clock3, Facebook, Instagram, MessageCircle } from 'lucide-react';
import { InboxConversation } from '../../services/unifiedInboxApi';
import { useI18n } from '../../i18n';

export const inboxControlClass =
  'h-9 rounded-[10px] border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#172033] outline-none transition focus:border-[#059669] focus:ring-2 focus:ring-emerald-500/15';

export const tr = (english: string, arabic: string) =>
  useI18n.getState().isRtl ? arabic : english;

export function channelLabel(channel: string): string {
  if (channel === 'facebook') return 'Facebook';
  if (channel === 'instagram') return 'Instagram';
  if (channel === 'tiktok' || channel === 'tiktok_business') return 'TikTok';
  return 'WhatsApp';
}

export function TikTokIcon({ size = 14 }: { size?: number }) {
  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="currentColor"
      className="shrink-0 text-[#172033]"
      aria-hidden="true"
    >
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-2.88 2.5 2.89 2.89 0 0 1-2.89-2.89 2.89 2.89 0 0 1 2.89-2.89c.28 0 .54.04.79.1v-3.5a6.37 6.37 0 0 0-.79-.05A6.34 6.34 0 0 0 3.15 15a6.34 6.34 0 0 0 6.34 6.34 6.34 6.34 0 0 0 6.34-6.34V8.87a8.16 8.16 0 0 0 4.76 1.52v-3.4a4.85 4.85 0 0 1-1-.3Z" />
    </svg>
  );
}

export function ChannelIcon({ channel, size = 14 }: { channel: string; size?: number }) {
  if (channel === 'facebook') {
    return <Facebook size={size} className="shrink-0 text-[#1877F2]" />;
  }
  if (channel === 'instagram') {
    return <Instagram size={size} className="shrink-0 text-[#E4405F]" />;
  }
  if (channel === 'tiktok' || channel === 'tiktok_business') {
    return <TikTokIcon size={size} />;
  }
  return <MessageCircle size={size} className="shrink-0 text-[#059669]" />;
}

export function Avatar({
  item,
  size = 'md',
  showChannelBadge = false,
}: {
  item: Pick<InboxConversation, 'avatar_url' | 'display_name' | 'channel'>;
  size?: 'sm' | 'md' | 'lg';
  showChannelBadge?: boolean;
}) {
  const dims =
    size === 'sm' ? 'h-8 w-8 text-xs' : size === 'lg' ? 'h-11 w-11 text-sm' : 'h-10 w-10 text-[13px]';

  return (
    <div className="relative shrink-0">
      {item.avatar_url ? (
        <img
          src={item.avatar_url}
          alt=""
          loading="lazy"
          className={`${dims} rounded-full border border-[#E5EAF0] object-cover`}
        />
      ) : (
        <div
          className={`${dims} grid place-items-center rounded-full border border-[#E5EAF0] bg-[#F8FAFC] font-semibold text-[#172033]`}
        >
          {(item.display_name || '?').charAt(0).toUpperCase()}
        </div>
      )}
      {showChannelBadge && (
        <span className="absolute -bottom-0.5 -right-0.5 grid h-4.5 w-4.5 place-items-center rounded-full border border-[#E5EAF0] bg-white shadow-xs">
          <ChannelIcon channel={item.channel} size={10} />
        </span>
      )}
    </div>
  );
}

export function StatusBadge({ value }: { value: string }) {
  const styles =
    value === 'urgent' || value === 'overdue'
      ? 'bg-red-50 text-red-700 border-red-200/70'
      : value === 'pending' || value === 'high'
        ? 'bg-amber-50 text-[#D97706] border-amber-200/70'
        : value === 'resolved'
          ? 'bg-slate-100 text-[#64748B] border-[#E5EAF0]'
          : 'bg-emerald-50 text-[#059669] border-emerald-200/70';

  return (
    <span
      className={`inline-flex items-center rounded-md border px-1.5 py-0.5 text-[10px] font-medium capitalize ${styles}`}
    >
      {value}
    </span>
  );
}

export function SlaBadge({ status, due }: { status?: string | null; due?: string | null }) {
  if (!status || status === 'inactive' || status === 'met') return null;
  const styles =
    status === 'overdue'
      ? 'bg-red-50 text-red-700 border-red-200/70'
      : status === 'warning'
        ? 'bg-amber-50 text-[#D97706] border-amber-200/70'
        : status === 'paused'
          ? 'bg-slate-100 text-[#64748B] border-[#E5EAF0]'
          : 'bg-slate-50 text-[#64748B] border-[#E5EAF0]';

  return (
    <span
      className={`inline-flex items-center gap-1 rounded-md border px-1.5 py-0.5 text-[10px] font-medium ${styles}`}
    >
      <Clock3 size={10} />
      <span className="capitalize">{status}</span>
      {due && status !== 'paused' && <span>· {countdown(due)}</span>}
    </span>
  );
}

export function DeliveryIcon({ status }: { status?: string }) {
  if (status === 'pending') {
    return <Clock3 size={11} className="opacity-75" aria-label="Sending" />;
  }
  if (status === 'read') {
    return <CheckCheck size={12} className="text-sky-200" aria-label="Read" />;
  }
  if (status === 'delivered') {
    return <CheckCheck size={12} aria-label="Delivered" />;
  }
  if (status === 'failed') {
    return <AlertCircle size={12} className="text-red-200" aria-label="Failed" />;
  }
  return <Check size={12} aria-label="Sent" />;
}

export function relativeTime(value?: string) {
  if (!value) return '';
  const delta = Date.now() - new Date(value).getTime();
  const minutes = Math.floor(delta / 60000);
  if (minutes < 1) return tr('Now', 'الآن');
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  if (hours < 24) return `${hours}h`;
  const days = Math.floor(hours / 24);
  if (days < 7) return `${days}d`;
  return new Date(value).toLocaleDateString([], { month: 'short', day: 'numeric' });
}

export function formatTime(value: string) {
  return new Date(value).toLocaleTimeString([], {
    hour: '2-digit',
    minute: '2-digit',
  });
}

export function formatDateSeparator(value: string) {
  const date = new Date(value);
  const today = new Date();
  const yesterday = new Date();
  yesterday.setDate(today.getDate() - 1);

  if (isSameDay(date, today)) return tr('Today', 'اليوم');
  if (isSameDay(date, yesterday)) return tr('Yesterday', 'أمس');
  return date.toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' });
}

export function isSameDay(a: Date, b: Date) {
  return (
    a.getFullYear() === b.getFullYear() &&
    a.getMonth() === b.getMonth() &&
    a.getDate() === b.getDate()
  );
}

export function countdown(value: string) {
  const minutes = Math.ceil((new Date(value).getTime() - Date.now()) / 60000);
  if (minutes <= 0) return 'due';
  if (minutes < 60) return `${minutes}m`;
  const hours = Math.floor(minutes / 60);
  return `${hours}h ${minutes % 60}m`;
}
