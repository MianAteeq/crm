import { useEffect, useRef, useState } from 'react';
import {
  Check,
  Clock,
  Copy,
  Hash,
  Link2,
  MoreHorizontal,
  RefreshCw,
  Trash2,
  UserCheck,
  Users,
  Webhook,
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
  updated_at?: string | null;
}

interface LeadAdsMetrics {
  total_forms: number;
  active_forms: number;
  forms_with_webhook: number;
  total_leads: number;
  synced_leads: number;
  failed_leads: number;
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
  const [metrics, setMetrics] = useState<LeadAdsMetrics | null>(null);
  const [leadCapability, setLeadCapability] = useState<any>(null);
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<SnapchatAccount | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      const [indexRes, metricsRes, capRes] = await Promise.all([
        apiClient.get(path),
        apiClient
          .get(path + '/lead-ads/metrics', {
            headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' },
          })
          .catch(() => null),
        apiClient
          .get(path + '/lead-ads/capability', {
            headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' },
          })
          .catch(() => null),
      ]);
      setData(indexRes.data);
      setMetrics(metricsRes?.data?.data ?? null);
      setLeadCapability(capRes?.data ?? null);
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
    if (result === 'connected') toast.success('Snapchat connected for Lead Generation');
    else if (result === 'denied') toast.error('Snapchat authorization was declined');
    else if (result === 'rate_limited') {
      toast.error('Snapchat is rate limiting requests. Wait before reconnecting.');
    } else {
      toast.error('Snapchat connection failed. Start a new connection to retry.');
    }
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
    onSummaryChange({
      connected: accs.length,
      authorized,
      attention,
      capabilities: accs.length > 0 && data.enabled ? 1 : 0,
    });
  }, [data, onSummaryChange]);

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Snapchat request failed. Please try again.');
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

  const syncForms = (connectionId: number) =>
    run(async () => {
      await apiClient.post(path + '/lead-ads/forms/sync', { connection_id: connectionId });
      toast.success('Snapchat Lead Forms synced');
      await load();
    });

  const primaryAccount = data?.accounts?.[0];
  const isPrimaryExpired = primaryAccount?.expires_at
    ? Date.parse(primaryAccount.expires_at) <= Date.now()
    : false;

  const headerBadge = failed
    ? { label: 'Not Available', className: 'bg-red-50 text-[#DC2626] border-red-200', dot: 'bg-[#DC2626]' }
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

  const leadStatus = failed
    ? { label: 'Not Available', className: 'bg-red-50 text-[#DC2626]', icon: X }
    : !data
      ? { label: 'Checking…', className: 'bg-[#F8FAFC] text-[#64748B]', icon: Clock }
      : !data.enabled
        ? { label: 'Approval Required', className: 'bg-amber-50 text-[#D97706]', icon: Clock }
        : primaryAccount && (metrics?.forms_with_webhook ?? 0) > 0
          ? { label: 'Available (Webhook Only)', className: 'bg-emerald-50 text-[#059669]', icon: Check }
          : { label: 'Limited Availability', className: 'bg-emerald-50 text-[#059669]', icon: Check };

  const connectedDate = primaryAccount?.connected_at || primaryAccount?.created_at;
  const lastSync = leadCapability?.data?.last_synced_at || primaryAccount?.updated_at;

  const copyId = (val: string) => {
    void navigator.clipboard?.writeText(val);
    toast.success('Account ID copied');
  };

  const LeadIcon = leadStatus.icon;

  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <SnapchatIcon />
          <div>
            <h2 className="text-[15px] font-semibold text-[#172033]">Snapchat</h2>
            <p className="text-xs text-[#64748B]">Lead Generation · Lead Retrieval</p>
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
              Connected on{' '}
              {new Date(connectedDate).toLocaleDateString([], {
                month: 'short',
                day: 'numeric',
                year: 'numeric',
              })}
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
                        void syncForms(primaryAccount.id);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-45"
                    >
                      <RefreshCw size={13} className="text-[#64748B]" />
                      <span>Sync Lead Forms</span>
                    </button>
                    <button
                      type="button"
                      disabled={busy || !data?.enabled}
                      onClick={() => {
                        setMenuOpen(false);
                        void run(async () => {
                          await apiClient.post(path + '/' + primaryAccount.id + '/refresh');
                          toast.success('Snapchat token refresh queued');
                          await load();
                        });
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-45"
                    >
                      <RefreshCw size={13} className="text-[#64748B]" />
                      <span>Refresh token</span>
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

      {/* 2-Column Body: Lead Generation Capability (Left) + Account Details (Right) */}
      <div className="mt-4 grid grid-cols-1 gap-6 border-t border-[#E5EAF0] pt-4 lg:grid-cols-12">
        {/* LEFT: Lead Generation Capability */}
        <div className="space-y-3 lg:col-span-6">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
            <Users size={14} className="text-[#059669]" />
            <span>Lead Generation Capability</span>
          </div>

          <div className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/60 p-3.5 space-y-2.5">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2">
                <Users size={14} className="shrink-0 text-[#059669]" />
                <span className="text-[13px] font-semibold text-[#172033]">Lead Ad Retrieval</span>
              </div>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${leadStatus.className}`}
              >
                <LeadIcon size={11} />
                {leadStatus.label}
              </span>
            </div>

            <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
              <span className="inline-flex items-center gap-1 rounded-md border border-[#E5EAF0] bg-white px-2 py-0.5 text-[11px] font-medium text-[#172033]">
                <Webhook size={11} className="text-[#059669]" />
                Webhook Only
              </span>
              <span>
                Snapchat delivers Lead Ad submissions in real time via webhook directly into your
                CRM.
              </span>
            </div>
          </div>
        </div>

        {/* RIGHT: Account Details */}
        <div className="flex flex-col justify-between space-y-3 lg:col-span-6 lg:border-l lg:border-[#E5EAF0] lg:pl-6">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
            <UserCheck size={14} className="text-[#64748B]" />
            <span>Account Details</span>
          </div>

          {!data || data.accounts.length === 0 ? (
            <div className="flex flex-1 flex-col justify-between gap-3 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-4">
              <p className="text-xs leading-relaxed text-[#64748B]">
                Connect your Snapchat Business account to enable Snapchat Lead Generation.
              </p>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={!data?.enabled || busy}
                  onClick={() => connect()}
                  className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 text-xs font-semibold text-white transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:bg-[#E5EAF0] disabled:text-[#64748B]"
                >
                  <Link2 size={13} />
                  <span>Connect Snapchat</span>
                </button>
                {failed && (
                  <button
                    type="button"
                    onClick={() => void load()}
                    className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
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
                const businessStatus =
                  account.status !== 'connected'
                    ? 'Reconnect Required'
                    : isExpired
                      ? 'Token Expired'
                      : 'Connected';

                const webhookCount = metrics?.forms_with_webhook ?? 0;
                const totalForms = metrics?.total_forms ?? 0;

                return (
                  <div
                    key={account.id}
                    className="space-y-3 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/60 p-3.5"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="min-w-0">
                        <div className="truncate text-[13px] font-semibold text-[#172033]">
                          {account.organization_name || account.name}
                        </div>
                        <div className="mt-0.5 flex items-center gap-1.5 text-[11px] text-[#64748B]">
                          <Hash size={11} />
                          <span className="font-mono">{account.account_id || account.id}</span>
                          <button
                            type="button"
                            onClick={() => copyId(account.account_id || String(account.id))}
                            className="hover:text-[#172033]"
                            title="Copy Account ID"
                          >
                            <Copy size={10} />
                          </button>
                        </div>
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

                    <dl className="grid grid-cols-2 gap-2.5 border-t border-[#E5EAF0] pt-2.5 text-xs">
                      <div>
                        <dt className="text-[11px] text-[#64748B]">Business Account</dt>
                        <dd
                          className={`mt-0.5 font-semibold ${
                            businessStatus === 'Connected' ? 'text-[#059669]' : 'text-[#DC2626]'
                          }`}
                        >
                          {businessStatus}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-[11px] text-[#64748B]">Lead Retrieval</dt>
                        <dd className="mt-0.5 font-semibold text-[#172033]">
                          {data.enabled ? 'Webhook Only' : 'Unavailable'}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-[11px] text-[#64748B]">Webhook Status</dt>
                        <dd className="mt-0.5 font-medium text-[#172033]">
                          {totalForms > 0
                            ? `${webhookCount}/${totalForms} form(s) active`
                            : 'No forms synced'}
                        </dd>
                      </div>

                      <div>
                        <dt className="text-[11px] text-[#64748B]">Total Leads Retrieved</dt>
                        <dd className="mt-0.5 font-semibold text-[#172033] tabular-nums">
                          {metrics ? metrics.total_leads.toLocaleString() : '—'}
                        </dd>
                      </div>

                      <div className="col-span-2">
                        <dt className="text-[11px] text-[#64748B]">Last Synchronization</dt>
                        <dd className="mt-0.5 font-medium text-[#172033]">
                          {lastSync
                            ? new Date(lastSync).toLocaleString([], {
                                month: 'short',
                                day: 'numeric',
                                year: 'numeric',
                                hour: '2-digit',
                                minute: '2-digit',
                              })
                            : 'Waiting for first lead webhook'}
                        </dd>
                      </div>
                    </dl>

                    <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAF0] pt-2.5 text-xs">
                      <button
                        type="button"
                        disabled={busy || !data.enabled}
                        onClick={() => void syncForms(account.id)}
                        className="inline-flex items-center gap-1 font-medium text-[#059669] hover:underline disabled:opacity-50"
                      >
                        <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
                        <span>Sync Lead Forms</span>
                      </button>

                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => setDisconnectTarget(account)}
                        className="inline-flex items-center gap-1 font-medium text-[#DC2626] hover:underline"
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
              ThrobTech? Snapchat Lead Generation webhooks will stop syncing for this workspace.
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
