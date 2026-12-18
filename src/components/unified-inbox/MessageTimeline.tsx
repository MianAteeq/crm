import { useEffect, useMemo, useRef, useState } from 'react';
import { ArrowDown, FileText, MessageCircle } from 'lucide-react';
import { InboxMessage } from '../../services/unifiedInboxApi';
import { formatDateSeparator, formatTime, isSameDay, tr } from './InboxPrimitives';
import { MessageBubble } from './MessageBubble';

interface MessageTimelineProps {
  messages: InboxMessage[];
  notes: any[];
  conversationKey: string;
  onReply?: (message: InboxMessage) => void;
}

export function MessageTimeline({
  messages,
  notes,
  conversationKey,
  onReply,
}: MessageTimelineProps) {
  const container = useRef<HTMLDivElement>(null);
  const [nearBottom, setNearBottom] = useState(true);
  const [newBelow, setNewBelow] = useState(false);

  const timeline = useMemo(
    () =>
      [
        ...messages.map((message) => ({ ...message, kind: 'message' as const })),
        ...notes.map((note) => ({ ...note, timestamp: note.created_at, kind: 'note' as const })),
      ].sort((a: any, b: any) => new Date(a.timestamp).getTime() - new Date(b.timestamp).getTime()),
    [messages, notes],
  );

  useEffect(() => {
    setNearBottom(true);
    setNewBelow(false);
    requestAnimationFrame(() => {
      if (container.current) {
        container.current.scrollTop = container.current.scrollHeight;
      }
    });
  }, [conversationKey]);

  useEffect(() => {
    if (nearBottom) {
      requestAnimationFrame(() => {
        container.current?.scrollTo({
          top: container.current.scrollHeight,
          behavior: 'smooth',
        });
      });
      setNewBelow(false);
    } else if (timeline.length > 0) {
      setNewBelow(true);
    }
  }, [timeline.length]);

  return (
    <div
      ref={container}
      onScroll={(event) => {
        const el = event.currentTarget;
        const isBottom = el.scrollHeight - el.scrollTop - el.clientHeight < 120;
        setNearBottom(isBottom);
        if (isBottom) setNewBelow(false);
      }}
      className="relative flex-1 overflow-y-auto bg-[#F8FAFC] px-4 py-5 sm:px-6"
    >
      <div className="mx-auto max-w-3xl space-y-2.5">
        {timeline.length ? (
          timeline.map((item: any, index: number) => {
            const prev = index > 0 ? timeline[index - 1] : null;
            const showDate =
              !prev || !isSameDay(new Date(prev.timestamp), new Date(item.timestamp));

            return (
              <div key={`${item.kind}-${item.id}`} className="space-y-2.5">
                {showDate && (
                  <div className="flex items-center justify-center py-2">
                    <span className="rounded-full border border-[#E5EAF0] bg-white px-3 py-0.5 text-[11px] font-medium text-[#64748B] shadow-2xs">
                      {formatDateSeparator(item.timestamp)}
                    </span>
                  </div>
                )}

                {item.kind === 'note' ? (
                  <div className="mx-auto max-w-xl rounded-xl border border-amber-200/80 bg-amber-50/90 px-3.5 py-2.5 text-xs text-amber-950">
                    <div className="mb-1 flex items-center gap-1.5 text-[10px] font-semibold uppercase tracking-wide text-[#D97706]">
                      <FileText size={11} />
                      <span>
                        {tr('Internal note', 'ملاحظة داخلية')} · {item.user?.name || tr('Team', 'الفريق')} ·{' '}
                        {formatTime(item.timestamp)}
                      </span>
                    </div>
                    <div className="whitespace-pre-wrap leading-relaxed">{item.content}</div>
                  </div>
                ) : (
                  <MessageBubble message={item} onReply={onReply} />
                )}
              </div>
            );
          })
        ) : (
          <div className="grid min-h-64 place-items-center text-center">
            <div>
              <div className="mx-auto grid h-11 w-11 place-items-center rounded-xl border border-[#E5EAF0] bg-white text-[#64748B]">
                <MessageCircle size={20} />
              </div>
              <p className="mt-2.5 text-xs font-medium text-[#64748B]">
                {tr('No message history yet', 'لا توجد رسائل بعد')}
              </p>
            </div>
          </div>
        )}
      </div>

      {newBelow && (
        <button
          type="button"
          onClick={() => {
            container.current?.scrollTo({
              top: container.current.scrollHeight,
              behavior: 'smooth',
            });
            setNearBottom(true);
            setNewBelow(false);
          }}
          className="sticky bottom-3 left-1/2 inline-flex -translate-x-1/2 items-center gap-1.5 rounded-full bg-[#172033] px-3.5 py-1.5 text-xs font-medium text-white shadow-md transition hover:bg-slate-800"
        >
          <ArrowDown size={13} />
          <span>{tr('New messages below', 'رسائل جديدة بالأسفل')}</span>
        </button>
      )}
    </div>
  );
}
