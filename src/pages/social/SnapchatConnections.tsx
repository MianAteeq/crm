import { useEffect, useState } from 'react';
import {
  RefreshCw,
  Link2,
  Trash2,
  Check,
  X,
  Clock,
  Megaphone,
  MessageSquare,
  Users,
  Video,
  User,
  Calendar,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { toast } from '../../components/ui/Toast';

interface SnapchatAccount {
  id: number;
  name: string;
  status: string;
  expires_at: string | null;
}

const path = '/v1/social/snapchat';
const secondaryBtnClass =
  'inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-medium text-[#172B4D] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed';
const dangerBtnClass =
  'inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#DC2626]/5 hover:border-[#DC2626]/30 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed';

function SnapchatIcon() {
  return (
    <div className="w-10 h-10 rounded-[10px] bg-[#FFFC00] border border-[#E5EAF0] flex items-center justify-center shrink-0">
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-[#172B4D]" aria-hidden="true">
        <path d="M12 2.5c-3.1 0-5.4 2.2-5.4 5.3 0 .8.1 1.6.2 2.3-.5.2-1.1.1-1.5-.2-.3-.2-.7-.1-.9.2-.2.3-.1.7.2.9.6.4 1.3.6 2 .6-.3.9-.9 1.7-1.9 2.2-.3.2-.5.5-.4.8.1.3.4.6.8.6.5.1 1 .3 1.3.7.2.3.5.4.9.3.4-.1.9-.2 1.4 0 .9.5 2 .9 3.3.9s2.4-.4 3.3-.9c.5-.2 1-.1 1.4 0 .4.1.7 0 .9-.3.3-.4.8-.6 1.3-.7.4 0 .7-.3.8-.6.1-.3-.1-.6-.4-.8-1-.5-1.6-1.3-1.9-2.2.7 0 1.4-.2 2-.6.3-.2.4-.6.2-.9-.2-.3-.6-.4-.9-.2-.4.3-1 .4-1.5.2.1-.7.2-1.5.2-2.3C17.4 4.7 15.1 2.5 12 2.5z" />
      </svg>
    </div>
  );
}

export default function SnapchatConnections() {
  const [data, setData] = useState<{ enabled: boolean; accounts: SnapchatAccount[] }>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setData((await apiClient.get(path)).data);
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

  const connect = (connectionId?: number) => run(async () => {
    const response = await apiClient.post<{ url: string }>(path + '/connect', { connection_id: connectionId });
    window.location.assign(response.data.url);
  });

  const primaryAccount = data?.accounts?.[0];
  const isPrimaryExpired = primaryAccount?.expires_at ? Date.parse(primaryAccount.expires_at) <= Date.now() : false;

  const headerBadge = failed
    ? { label: 'Unavailable', className: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20', dot: 'bg-[#DC2626]' }
    : !data
      ? { label: 'Loading', className: 'bg-[#F8FAFC] text-[#64748B] border-[#E5EAF0]', dot: 'bg-[#64748B]' }
      : primaryAccount
        ? primaryAccount.status !== 'connected'
          ? { label: 'Reconnect Required', className: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20', dot: 'bg-[#DC2626]' }
          : isPrimaryExpired
            ? { label: 'Token Expired', className: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20', dot: 'bg-[#DC2626]' }
            : { label: 'Connected', className: 'bg-[#16865C]/10 text-[#16865C] border-[#16865C]/20', dot: 'bg-[#16865C]' }
        : data.enabled
          ? { label: 'Available', className: 'bg-[#16865C]/10 text-[#16865C] border-[#16865C]/20', dot: 'bg-[#16865C]' }
          : { label: 'Approval Required', className: 'bg-[#B7791F]/10 text-[#B7791F] border-[#B7791F]/20', dot: 'bg-[#B7791F]' };

  return (
    <section className="rounded-[12px] border border-[#E5EAF0] bg-white p-5 space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SnapchatIcon />
          <div>
            <h2 className="text-[15px] font-semibold text-[#172B4D]">Snapchat</h2>
            <p className="text-[12px] text-[#64748B]">
              Ads API · Messaging · Lead Retrieval · Publishing
            </p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${headerBadge.className}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${headerBadge.dot}`} />
          {headerBadge.label}
        </span>
      </div>

      {/* 2-Column Body: Capabilities (Left) + Account Details (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#E5EAF0]">
        {/* Left: Capabilities */}
        <div className="lg:col-span-6 space-y-2.5">
          <h3 className="text-[13px] font-semibold text-[#172B4D]">Capabilities</h3>
          <div className="divide-y divide-[#E5EAF0]">
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-[#172B4D]">
                <Megaphone size={14} className="text-[#64748B] shrink-0" />
                Ads API
              </span>
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                data?.enabled
                  ? 'bg-[#16865C]/10 text-[#16865C]'
                  : 'bg-[#B7791F]/10 text-[#B7791F]'
              }`}>
                {data?.enabled ? <Check size={11} /> : <Clock size={11} />}
                {failed ? 'Unavailable' : !data ? 'Loading' : data.enabled ? 'Available' : 'Approval Required'}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-[#172B4D]">
                <MessageSquare size={14} className="text-[#64748B] shrink-0" />
                General direct messages
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#F8FAFC] border border-[#E5EAF0] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                <X size={11} />
                Unavailable
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <div className="min-w-0">
                <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-[#172B4D]">
                  <Users size={14} className="text-[#64748B] shrink-0" />
                  Lead ad retrieval
                </span>
                <p className="text-[11px] text-[#64748B] ps-5.5">Snapchat exposes no lead pull API</p>
              </div>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#16865C]/10 px-2 py-0.5 text-[11px] font-medium text-[#16865C] shrink-0">
                <Check size={11} />
                Webhook Only
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-[#172B4D]">
                <Video size={14} className="text-[#64748B] shrink-0" />
                Public Profile video and Story publishing
              </span>
              <span className="inline-flex items-center gap-1 rounded-md bg-[#B7791F]/10 px-2 py-0.5 text-[11px] font-medium text-[#B7791F] shrink-0">
                <Clock size={11} />
                Approval Required
              </span>
            </div>
          </div>
        </div>

        {/* Right: Account Details */}
        <div className="lg:col-span-6 lg:border-s lg:border-[#E5EAF0] lg:ps-6 flex flex-col justify-between space-y-4">
          <div className="space-y-3">
            <h3 className="text-[13px] font-semibold text-[#172B4D]">Account Details</h3>

            {!data || data.accounts.length === 0 ? (
              <div className="space-y-3">
                <p className="text-[12px] sm:text-[13px] text-[#64748B] flex items-center gap-2">
                  <span>
                    {failed
                      ? 'Connection status unavailable'
                      : !data
                        ? 'Loading…'
                        : data.enabled
                          ? 'Ads API account connection available'
                          : 'Ads API setup or approval required'}
                  </span>
                  {failed && (
                    <button type="button" className="text-[#1877F2] font-medium hover:underline cursor-pointer" onClick={load}>
                      Retry
                    </button>
                  )}
                </p>
                <div>
                  <button
                    type="button"
                    className="inline-flex items-center gap-2 rounded-lg bg-[#1877F2] hover:bg-[#1565d8] disabled:bg-[#E5EAF0] disabled:text-[#64748B] px-3.5 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:cursor-not-allowed"
                    disabled={!data?.enabled || busy}
                    onClick={() => connect()}
                  >
                    Connect Snapchat
                  </button>
                </div>
              </div>
            ) : (
              <div className="space-y-4">
                {data.accounts.map(account => {
                  const isExpired = account.expires_at && Date.parse(account.expires_at) <= Date.now();
                  const statusBadge = account.status !== 'connected'
                    ? { label: 'Reconnect required', className: 'bg-[#DC2626]/10 text-[#DC2626]' }
                    : isExpired
                      ? { label: 'Token Expired', className: 'bg-[#DC2626]/10 text-[#DC2626]' }
                      : { label: 'Connected', className: 'bg-[#16865C]/10 text-[#16865C]' };

                  return (
                    <div key={account.id} className="space-y-3">
                      <div className="divide-y divide-[#E5EAF0] text-[12px] sm:text-[13px]">
                        <div className="flex items-center justify-between py-1.5">
                          <span className="inline-flex items-center gap-2 text-[#64748B]">
                            <User size={13} />
                            Account Name
                          </span>
                          <span className="font-medium text-[#172B4D]">{account.name}</span>
                        </div>
                        <div className="flex items-center justify-between py-1.5">
                          <span className="inline-flex items-center gap-2 text-[#64748B]">
                            <Calendar size={13} />
                            Connection Status
                          </span>
                          <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${statusBadge.className}`}>
                            {statusBadge.label}
                          </span>
                        </div>
                        {account.expires_at && (
                          <div className="flex items-center justify-between py-1.5">
                            <span className="inline-flex items-center gap-2 text-[#64748B]">
                              <Clock size={13} />
                              Token Expiry
                            </span>
                            <span className="font-mono text-[12px] text-[#172B4D] tabular-nums">
                              {new Date(account.expires_at).toLocaleString([], { month: 'short', day: 'numeric', year: 'numeric', hour: '2-digit', minute: '2-digit' })}
                            </span>
                          </div>
                        )}
                      </div>

                      <div className="flex flex-wrap items-center justify-end gap-2 pt-1">
                        {account.status === 'connected' && (
                          <button
                            type="button"
                            className={secondaryBtnClass}
                            disabled={busy || !data.enabled}
                            onClick={() => run(async () => {
                              await apiClient.post(path + '/' + account.id + '/refresh');
                              toast.success('Snapchat refresh queued');
                            })}
                          >
                            <RefreshCw size={12} />
                            Refresh Token
                          </button>
                        )}
                        <button
                          type="button"
                          className={secondaryBtnClass}
                          disabled={busy || !data.enabled}
                          onClick={() => connect(account.id)}
                        >
                          <Link2 size={12} />
                          Reconnect
                        </button>
                        <button
                          type="button"
                          className={dangerBtnClass}
                          disabled={busy}
                          onClick={() => {
                            if (!window.confirm('Disconnect this account from ThrobTech? You can also revoke access in Snapchat.')) return;
                            void run(async () => {
                              await apiClient.delete(path + '/' + account.id);
                              await load();
                            });
                          }}
                        >
                          <Trash2 size={12} />
                          Disconnect
                        </button>
                      </div>
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        </div>
      </div>
    </section>
  );
}
