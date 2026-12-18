import { Reply } from 'lucide-react';
import { InboxMessage } from '../../services/unifiedInboxApi';
import { DeliveryIcon, formatTime, tr } from './InboxPrimitives';
import { MessageAttachment } from './MessageAttachment';

interface MessageBubbleProps {
  message: InboxMessage;
  onReply?: (message: InboxMessage) => void;
}

export function MessageBubble({ message, onReply }: MessageBubbleProps) {
  const outbound = message.direction === 'outbound';

  return (
    <div className={`group flex items-end gap-1.5 ${outbound ? 'justify-end' : 'justify-start'}`}>
      {outbound && onReply && (
        <button
          type="button"
          onClick={() => onReply(message)}
          aria-label={tr('Reply to message', 'الرد على الرسالة')}
          title={tr('Reply', 'رد')}
          className="mb-1 hidden h-7 w-7 shrink-0 place-items-center rounded-lg text-[#64748B] opacity-0 transition hover:bg-white hover:text-[#172033] group-hover:opacity-100 sm:grid"
        >
          <Reply size={13} />
        </button>
      )}

      <div
        className={`max-w-[82%] rounded-xl px-3.5 py-2.5 md:max-w-[70%] ${
          outbound
            ? 'rounded-br-sm bg-[#059669] text-white shadow-xs'
            : 'rounded-bl-sm border border-[#E5EAF0] bg-white text-[#172033] shadow-2xs'
        }`}
      >
        {message.attachment && (
          <MessageAttachment
            attachment={message.attachment}
            type={message.type}
            outbound={outbound}
          />
        )}

        {(message.body || !message.attachment) && (
          <div className="whitespace-pre-wrap break-words text-[13.5px] leading-relaxed">
            {message.body || tr('Unsupported message content', 'محتوى رسالة غير مدعوم')}
          </div>
        )}

        <div
          className={`mt-1 flex items-center justify-end gap-1 text-[10px] ${
            outbound ? 'text-emerald-100/90' : 'text-[#64748B]'
          }`}
        >
          <span>{formatTime(message.timestamp)}</span>
          {outbound && <DeliveryIcon status={message.status} />}
        </div>
      </div>

      {!outbound && onReply && (
        <button
          type="button"
          onClick={() => onReply(message)}
          aria-label={tr('Reply to message', 'الرد على الرسالة')}
          title={tr('Reply', 'رد')}
          className="mb-1 hidden h-7 w-7 shrink-0 place-items-center rounded-lg text-[#64748B] opacity-0 transition hover:bg-white hover:text-[#172033] group-hover:opacity-100 sm:grid"
        >
          <Reply size={13} />
        </button>
      )}
    </div>
  );
}
