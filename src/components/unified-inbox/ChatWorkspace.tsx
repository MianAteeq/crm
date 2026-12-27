import { useEffect, useState } from 'react';
import { MessageCircle } from 'lucide-react';
import { InboxConversation, InboxMessage } from '../../services/unifiedInboxApi';
import { ChatHeader } from './ChatHeader';
import { tr } from './InboxPrimitives';
import { LinkContactModal } from './LinkContactModal';
import { MessageComposer } from './MessageComposer';
import { MessageTimeline } from './MessageTimeline';

interface ChatWorkspaceProps {
  selected: { channel: string; id: number } | null;
  setSelected: (sel: null) => void;
  detail: any;
  detailLoading: boolean;
  boot: any;
  mutateState: (data: any) => Promise<void>;
  send: (message: string) => Promise<void>;
  sendMedia: (
    file: File,
    caption?: string,
    onProgress?: (percent: number) => void,
  ) => Promise<void>;
  addNote: (content: string) => Promise<void>;
  contextOpen: boolean;
  toggleContext: () => void;
  refresh: () => Promise<void>;
}

export function ChatWorkspace({
  selected,
  setSelected,
  detail,
  detailLoading,
  boot,
  mutateState,
  send,
  sendMedia,
  addNote,
  contextOpen,
  toggleContext,
  refresh,
}: ChatWorkspaceProps) {
  const [replyTo, setReplyTo] = useState<InboxMessage | null>(null);
  const [linkOpen, setLinkOpen] = useState(false);

  useEffect(() => {
    setReplyTo(null);
    setLinkOpen(false);
  }, [selected?.channel, selected?.id]);

  if (!selected) {
    return (
      <main className="hidden min-w-0 flex-1 items-center justify-center bg-[#F8FAFC] p-10 text-center md:flex">
        <div className="max-w-sm">
          <div className="mx-auto grid h-14 w-14 place-items-center rounded-xl border border-[#E5EAF0] bg-white text-[#059669] shadow-2xs">
            <MessageCircle size={26} />
          </div>
          <h2 className="mt-4 text-base font-semibold text-[#172033]">
            {tr('Select a conversation to view its details.', 'اختر محادثة لعرض تفاصيلها')}
          </h2>
          <p className="mt-1.5 text-xs leading-relaxed text-[#64748B]">
            {tr(
              'Manage conversations, assign them to your team and update customer details from your inbox.',
              'من صندوق الوارد تقدر تتابع المحادثات وتوزعها على فريقك وتعدل بيانات العملاء.',
            )}
          </p>
        </div>
      </main>
    );
  }

  if (detailLoading || !detail) {
    return (
      <main className="flex min-w-0 flex-1 flex-col bg-[#F8FAFC]">
        <div className="h-[64px] animate-pulse border-b border-[#E5EAF0] bg-white" />
        <div className="flex-1 space-y-3 p-6">
          <div className="h-14 w-2/3 animate-pulse rounded-xl bg-white" />
          <div className="ml-auto h-16 w-1/2 animate-pulse rounded-xl bg-emerald-50" />
          <div className="h-14 w-3/5 animate-pulse rounded-xl bg-white" />
        </div>
      </main>
    );
  }

  const conversation: InboxConversation = detail.conversation;
  const messages: InboxMessage[] = detail.messages || [];
  const lastInbound = [...messages].reverse().find((m) => m.direction === 'inbound');

  return (
    <main className="flex min-w-0 flex-1 flex-col bg-[#F8FAFC]">
      <ChatHeader
        conversation={conversation}
        boot={boot}
        onBack={() => setSelected(null)}
        mutateState={mutateState}
        contextOpen={contextOpen}
        toggleContext={toggleContext}
        onOpenLinkContact={() => setLinkOpen(true)}
      />

      <MessageTimeline
        messages={messages}
        notes={detail.notes || []}
        conversationKey={`${selected.channel}:${selected.id}`}
        onReply={(msg) => setReplyTo(msg)}
      />

      <MessageComposer
        conversation={conversation}
        lastInboundBody={lastInbound?.body}
        replyTo={replyTo}
        onClearReplyTo={() => setReplyTo(null)}
        onSend={send}
        onSendMedia={sendMedia}
        onNote={addNote}
        onTemplateSent={refresh}
      />

      {linkOpen && (
        <LinkContactModal
          conversation={conversation}
          onClose={() => setLinkOpen(false)}
          onLinked={refresh}
        />
      )}
    </main>
  );
}
