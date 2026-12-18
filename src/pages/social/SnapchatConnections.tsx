import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  Copy,
  Hash,
  Info,
  Layers,
  Link2,
  Megaphone,
  MessageSquare,
  MoreHorizontal,
  RefreshCw,
  Trash2,
  UserCheck,
  Users,
  Video,
  X,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { toast } from '../../components/ui/Toast';

interface SnapchatAccount {
  id: number;
  name: string;
  account_id?: string;
  organization_name?: string;
  status: string;
  expires_at: string | null;
  connected_at?: string | null;
  created_at?: string | null;
}

export interface IntegrationSummary {
  connected: number;
  authorized: number;
  attention: number;
  capabilities: number;
}

interface SnapchatConnectionsProps {
  onSummaryChange?: (summary: IntegrationSummary) => void;
}

const path = '/v1/social/snapchat';

function SnapchatIcon() {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5EAF0] bg-[#FFFC00]">
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-[#172033]" aria-hidden="true">
        <path d="M12 2.5c-3.1 0-5.4 2.2-5.4 5.3 0 .8.1 1.6.2 2.3-.5.2-1.1.1-1.5-.2-.3-.2-.7-.1-.9.2-.2.3-.1.7.2.9.6.4 1.3.6 2 .6-.3.9-.9 1.7-1.9 2.2-.3.2-.5.5-.4.8.1.3.4.6.8.6.5.1 1 .3 1.3.7.2.3.5.4.9.3.4-.1.9-.2 1.4 0 .9.5 2 .9 3.3.9s2.4-.4 3.3-.9c.5-.2 1-.1 1.4 0 .4.1.7 0 .9-.3.3-.4.8-.6 1.3-.7.4 0 .7-.3.8-.6.1-.3-.1-.6-.4-.8-1-.5-1.6-1.3-1.9-2.2.7 0 1.4-.2 2-.6.3-.2.4-.6.2-.9-.2-.3-.6-.4-.9-.2-.4.3-1 .4-1.5.2.1-.7.2-1.5.2-2.3C17.4 4.7 15.1 2.5 12 2.5z" />
      </svg>
    </div>
  );
}

export default function SnapchatConnections({ onSummaryChange }: SnapchatConnectionsProps) {
  const [data, setData] = useState<{ enabled: boolean; accounts: SnapchatAccount[] }>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<SnapchatAccount | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const payload = (await apiClient.get(path)).data;
      setData(payload);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  useEffect(() => {
    void load();
    const url = new URL(window.location.href);
    const result = url.searchParams.get('snapchat');
    if (!result) return;
    url.searchParams.delete('snapchat');
    window.history.replaceState(window.history.state, '', url);
    if (result === 'connected') toast.success('Snapchat connected');
    else if (result === 'denied') toast.error('Snapchat authorization was declined');
    else if (result === 'rate_limited') toast.error('Snapchat is rate limiting requests. Wait before reconnecting.');
    else toast.error('Snapchat connection failed. Start a new connection to retry.');
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  useEffect(() => {
    if (!onSummaryChange || !data) return;
    const accs = data.accounts || [];
    let authorized = 0;
    let attention = 0;
    for (const acc of accs) {
      const expired = acc.expires_at ? Date.parse(acc.expires_at) <= Date.now() : false;
      if (acc.status === 'connected' && !expired) authorized++;
      else attention++;
    }
    const capCount = accs.length > 0 ? (data.enabled ? 2 : 1) : 0;
    onSummaryChange({
      connected: accs.length,
      authorized,
      attention,
      capabilities: capCount,
    });
  }, [data, onSummaryChange]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch {
      toast.error('Snapchat request failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  const connect = (connectionId?: number) =>
    run(async () => {
      const response = await apiClient.post<{ url: string }>(path + '/connect', {
        connection_id: connectionId,
      });
      window.location.assign(response.data.url);
    });

  const primaryAccount = data?.accounts?.[0];
  const isPrimaryExpired = primaryAccount?.expires_at
    ? Date.parse(primaryAccount.expires_at) <= Date.now()
    : false;

  const headerBadge = failed
    ? { label: 'Unavailable', className: 'bg-red-50 text-[#DC2626] border-red-200', dot: 'bg-[#DC2626]' }
    : !data
      ? { label: 'Loading', className: 'bg-[#F8FAFC] text-[#64748B] border-[#E5EAF0]', dot: 'bg-[#64748B]' }
      : primaryAccount
        ? primaryAccount.status !== 'connected'
          ? { label: 'Reconnect Required', className: 'bg-red-50 text-[#DC2626] border-red-200', dot: 'bg-[#DC2626]' }
          : isPrimaryExpired
            ? { label: 'Token Expired', className: 'bg-red-50 text-[#DC2626] border-red-200', dot: 'bg-[#DC2626]' }
            : { label: 'Connected', className: 'bg-emerald-50 text-[#059669] border-emerald-200', dot: 'bg-[#059669]' }
        : data.enabled
          ? { label: 'Not Connected', className: 'bg-[#F8FAFC] text-[#64748B] border-[#E5EAF0]', dot: 'bg-[#64748B]' }
          : { label: 'Approval Required', className: 'bg-amber-50 text-[#D97706] border-amber-200', dot: 'bg-[#D97706]' };

  const connectedDate = primaryAccount?.connected_at || primaryAccount?.created_at;

  const copyId = (val: string) => {
    void navigator.clipboard?.writeText(val);
    toast.success('Account ID copied');
  };

  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SnapchatIcon />
          <div>
            <h2 className="text-[15px] font-semibold text-[#172033]">Snapchat</h2>
            <p className="text-xs text-[#64748B]">
              Ads API · Messaging · Lead Retrieval · Publishing
            </p>
          </div>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${headerBadge.className}`}
          >
            <span className={`h-1.5 w-1.5 rounded-full ${headerBadge.dot}`} />
            {headerBadge.label}
          </span>

          {connectedDate && (
            <span className="text-xs text-[#64748B]">
              Connected on {new Date(connectedDate).toLocaleDateString([], { month: 'short', day: 'numeric', year: 'numeric' })}
            </span>
          )}

          <div className="relative" ref={menuRef}>
            <button
              type="button"
              onClick={() => setMenuOpen((v) => !v)}
              aria-label="Snapchat actions"
              className="grid h-8 w-8 place-items-center rounded-lg border border-[#E5EAF0] bg-white text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033]"
            >
              <MoreHorizontal size={15} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-9 z-30 w-48 rounded-xl border border-[#E5EAF0] bg-white py-1 shadow-lg">
                <button
                  type="button"
                  onClick={() => {
                    setMenuOpen(false);
                    void load();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                >
                  <RefreshCw size={13} className="text-[#64748B]" />
                  <span>Check connection</span>
                </button>
                {primaryAccount && (
                  <>
                    <button
                      type="button"
                      disabled={busy || !data?.enabled}
                      onClick={() => {
                        setMenuOpen(false);
                        void run(async () => {
                          await apiClient.post(path + '/' + primaryAccount.id + '/refresh');
                          toast.success('Snapchat refresh queued');
                          await load();
                        });
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-45"
                    >
                      <RefreshCw size={13} className="text-[#64748B]" />
                      <span>Refresh permissions</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy || !data?.enabled}
                      onClick={() => {
                        setMenuOpen(false);
                        void connect(primaryAccount.id);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-45"
                    >
                      <Link2 size={13} className="text-[#64748B]" />
                      <span>Reconnect</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        setMenuOpen(false);
                        setDisconnectTarget(primaryAccount);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#DC2626] hover:bg-red-50"
                    >
                      <Trash2 size={13} />
                      <span>Disconnect</span>
                    </button>
                  </>
                )}
              </div>
            )}
          </div>
        </div>
      </div>

      {/* 2-Column Body */}
      <div className="mt-4 grid grid-cols-1 gap-6 border-t border-[#E5EAF0] pt-4 lg:grid-cols-12">
        {/* Left: Capabilities */}
        <div className="space-y-2.5 lg:col-span-6">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
            <Layers size={14} className="text-[#059669]" />
            <span>Capabilities</span>
          </div>
          <div className="divide-y divide-[#E5EAF0]/70">
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[#172033]">
                <Megaphone size={14} className="shrink-0 text-[#059669]" />
                <span>Ads API</span>
                <Info size={12} className="text-[#64748B]" />
              </span>
              <span
                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  data?.enabled
                    ? 'bg-emerald-50 text-[#059669]'
                    : 'bg-amber-50 text-[#D97706]'
                }`}
              >
                {data?.enabled ? <Check size={11} /> : <Clock size={11} />}
                {failed
                  ? 'Unavailable'
                  : !data
                    ? 'Loading'
                    : data.enabled
                      ? 'Available'
                      : 'Approval Required'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[#172033]">
                <MessageSquare size={14} className="shrink-0 text-[#64748B]" />
                <span>Retrieve Direct Messages</span>
              </span>
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                <X size={11} />
                Unavailable
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 text-[13px] text-[#172033]">
                  <Users size={14} className="shrink-0 text-[#059669]" />
                  <span>Lead Ad Retrieval</span>
                </span>
                <p className="pl-5.5 text-[11px] text-[#64748B]">Webhook Only (no pull API)</p>
              </div>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#059669]">
                <Check size={11} />
                Available (Limited)
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[#172033]">
                <Video size={14} className="shrink-0 text-[#D97706]" />
                <span>Public Profile Video and Story Publishing</span>
              </span>
              <span className="inline-flex shrink-0 items-center gap-1 rounded-md bg-amber-50 px-2 py-0.5 text-[11px] font-medium text-[#D97706]">
                <Clock size={11} />
                Approval Required
              </span>
            </div>
          </div>
        </div>

        {/* Right: Account Details */}
        <div className="flex flex-col justify-between space-y-3 lg:col-span-6 lg:border-l lg:border-[#E5EAF0] lg:pl-6">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
            <UserCheck size={14} className="text-[#64748B]" />
            <span>Account Details</span>
          </div>

          {!data || data.accounts.length === 0 ? (
            <div className="flex flex-1 flex-col justify-between gap-3 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3.5">
              <div className="text-xs text-[#64748B]">
                {failed
                  ? 'Connection status unavailable.'
                  : !data
                    ? 'Loading Snapchat status…'
                    : data.enabled
                      ? 'Ads API account connection is available. Connect your Snapchat Business account to get started.'
                      : 'Ads API setup or approval is required before connecting.'}
              </div>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!data?.enabled || busy}
                  onClick={() => connect()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-[#E5EAF0] disabled:text-[#64748B]"
                >
                  <Link2 size={13} />
                  <span>Connect Snapchat</span>
                </button>
                {failed && (
                  <button
                    type="button"
                    onClick={() => void load()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                  >
                    <RefreshCw size={12} />
                    <span>Retry</span>
                  </button>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3">
              {data.accounts.map((account) => {
                const isExpired =
                  account.expires_at && Date.parse(account.expires_at) <= Date.now();
                const statusText =
                  account.status !== 'connected'
                    ? 'Reconnect Required'
                    : isExpired
                      ? 'Token Expired'
                      : 'Connected';

                return (
                  <div
                    key={account.id}
                    className="space-y-3 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2 text-xs">
                        <Check
                          size={14}
                          className={
                            statusText === 'Connected' ? 'text-[#059669]' : 'text-[#DC2626]'
                          }
                        />
                        <span className="text-[#64748B]">Ads API account:</span>
                        <span
                          className={`font-semibold ${
                            statusText === 'Connected' ? 'text-[#059669]' : 'text-[#DC2626]'
                          }`}
                        >
                          {statusText}
                        </span>
                      </div>

                      <button
                        type="button"
                        disabled={busy || !data.enabled}
                        onClick={() => connect(account.id)}
                        className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-emerald-200 bg-emerald-50 px-3 text-xs font-semibold text-[#059669] transition hover:bg-emerald-100 disabled:opacity-50"
                      >
                        <RefreshCw size={12} />
                        <span>Reconnect</span>
                      </button>
                    </div>

                    <div className="grid grid-cols-1 gap-2 border-t border-[#E5EAF0] pt-2.5 text-xs sm:grid-cols-2">
                      <div className="flex items-center gap-2">
                        <Hash size={13} className="shrink-0 text-[#64748B]" />
                        <span className="text-[#64748B]">Account ID:</span>
                        <span className="truncate font-mono text-[11px] font-medium text-[#172033]">
                          {account.account_id || String(account.id)}
                        </span>
                        <button
                          type="button"
                          onClick={() => copyId(account.account_id || String(account.id))}
                          className="text-[#64748B] hover:text-[#172033]"
                          title="Copy Account ID"
                        >
                          <Copy size={11} />
                        </button>
                      </div>

                      <div className="flex items-center gap-2">
                        <Building2 size={13} className="shrink-0 text-[#64748B]" />
                        <span className="text-[#64748B]">Account:</span>
                        <span className="truncate font-medium text-[#172033]">
                          {account.organization_name || account.name}
                        </span>
                      </div>
                    </div>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAF0] pt-2.5 text-xs">
                      <div className="flex items-center gap-2">
                        {account.status === 'connected' && (
                          <button
                            type="button"
                            disabled={busy || !data.enabled}
                            onClick={() =>
                              run(async () => {
                                await apiClient.post(path + '/' + account.id + '/refresh');
                                toast.success('Snapchat refresh queued');
                                await load();
                              })
                            }
                            className="inline-flex items-center gap-1 text-xs font-medium text-[#172033] hover:text-[#059669] disabled:opacity-50"
                          >
                            <RefreshCw size={12} />
                            <span>Refresh permissions</span>
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void load()}
                          className="inline-flex items-center gap-1 text-xs font-medium text-[#64748B] hover:text-[#172033]"
                        >
                          <span>Check connection</span>
                        </button>
                      </div>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDisconnectTarget(account)}
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#DC2626] hover:underline"
                      >
                        <Trash2 size={12} />
                        <span>Disconnect</span>
                      </button>
                    </div>
                  </div>
                );
              })}
            </div>
          )}
        </div>
      </div>

      {/* Disconnect Confirmation Dialog */}
      {disconnectTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-[#172033]">Disconnect Snapchat Account?</h3>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Disconnect <strong className="text-[#172033]">{disconnectTarget.name}</strong> from
              ThrobTech? You can reconnect anytime.
            </p>
            <div className="flex justify-end gap-2 pt-1">
              <button
                type="button"
                onClick={() => setDisconnectTarget(null)}
                className="h-8 rounded-lg border border-[#E5EAF0] px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const target = disconnectTarget;
                  setDisconnectTarget(null);
                  void run(async () => {
                    await apiClient.delete(path + '/' + target.id);
                    toast.success(`Disconnected ${target.name}`);
                    await load();
                  });
                }}
                className="h-8 rounded-lg bg-[#DC2626] px-3 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                Disconnect
              </button>
            </div>
          </div>
        </div>
      )}
    </section>
  );
}
