import { useState } from 'react';
import { ChatWorkspace } from '../../components/unified-inbox/ChatWorkspace';
import { ConversationList } from '../../components/unified-inbox/ConversationList';
import { CustomerDetailsPanel } from '../../components/unified-inbox/CustomerDetailsPanel';
import { InboxNavigation } from '../../components/unified-inbox/InboxNavigation';
import { InboxSettingsModal } from '../../components/unified-inbox/InboxSettingsModal';
import { useUnifiedInbox } from '../../hooks/inbox/useUnifiedInbox';
import { useI18n } from '../../i18n';

export default function InboxPage() {
  useI18n((state) => state.locale);
  const inbox = useUnifiedInbox();
  const [contextOpen, setContextOpen] = useState(false);
  const [settingsOpen, setSettingsOpen] = useState(false);

  return (
    <div className="-m-6 flex h-[calc(100vh-92px)] min-h-[640px] overflow-hidden bg-[#F8FAFC]">
      <InboxNavigation
        boot={inbox.boot}
        counts={inbox.counts}
        channel={inbox.channel}
        setChannel={inbox.setChannel}
        view={inbox.view}
        setView={inbox.setView}
        openSettings={() => setSettingsOpen(true)}
      />

      <ConversationList
        items={inbox.items}
        selected={inbox.selected}
        setSelected={inbox.setSelected}
        channel={inbox.channel}
        setChannel={inbox.setChannel}
        search={inbox.search}
        setSearch={inbox.setSearch}
        status={inbox.status}
        setStatus={inbox.setStatus}
        loading={inbox.loading}
        error={inbox.error}
        meta={inbox.meta}
        page={inbox.page}
        setPage={inbox.setPage}
        view={inbox.view}
        setView={inbox.setView}
        counts={inbox.counts}
        refresh={inbox.refresh}
      />

      <ChatWorkspace
        selected={inbox.selected}
        setSelected={inbox.setSelected}
        detail={inbox.detail}
        detailLoading={inbox.detailLoading}
        boot={inbox.boot}
        mutateState={inbox.mutateState}
        send={inbox.send}
        sendMedia={inbox.sendMedia}
        addNote={inbox.addNote}
        contextOpen={contextOpen}
        toggleContext={() => setContextOpen((open) => !open)}
        refresh={inbox.refresh}
      />

      <CustomerDetailsPanel
        detail={inbox.detail}
        boot={inbox.boot}
        selected={inbox.selected}
        open={contextOpen}
        close={() => setContextOpen(false)}
        refresh={inbox.refresh}
        mutateState={inbox.mutateState}
        addNote={inbox.addNote}
      />

      {settingsOpen && (
        <InboxSettingsModal
          boot={inbox.boot}
          close={() => setSettingsOpen(false)}
          reload={async () => {
            await inbox.loadBoot();
            await inbox.refresh();
          }}
        />
      )}
    </div>
  );
}
