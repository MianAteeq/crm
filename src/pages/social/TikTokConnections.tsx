import { useEffect, useRef, useState } from 'react';
import {
  Building2,
  Check,
  Clock,
  FileText,
  FileUp,
  Layers,
  Link2,
  MoreHorizontal,
  RefreshCw,
  Send,
  Trash2,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { toast } from '../../components/ui/Toast';
import { IntegrationSummary } from './SnapchatConnections';
import TikTokComposer, { TikTokPostHistory } from './TikTokComposer';

interface TikTokCapabilities {
  direct_post: string;
  draft_upload: string;
  public_posting: string;
  business_accounts_api: string;
}

interface TikTokAccount {
  id: number;
  name: string;
  status: string;
  connection_state?: string;
  expires_at: string | null;
  connected_at?: string | null;
  created_at?: string | null;
  granted_scopes: string[] | null;
  direct_post: string;
  draft_upload: string;
  capabilities?: TikTokCapabilities;
}

interface TikTokIndexPayload {
  enabled: boolean;
  sandbox: boolean;
  features?: { publishing: string; accounts_api: string };
  requested_scopes: string[];
  accounts: TikTokAccount[];
}

interface TikTokConnectionsProps {
  onSummaryChange?: (summary: IntegrationSummary) => void;
}

const path = '/v1/social/tiktok';

const capabilityLabels: Record<string, string> = {
  pending_approval: 'Pending Approval',
  pending_app_approval: 'Pending Approval',
  reconnect_for_permission: 'Permission Missing',
  permission_missing: 'Permission Missing',
  refresh_required: 'Token Refresh Required',
  token_refresh_required: 'Token Refresh Required',
  token_expired: 'Token Expired',
  sandbox_restricted: 'Sandbox (Restricted)',
  api_unsupported: 'Pending Approval',
  available: 'Available',
};

const capabilityStyles: Record<string, string> = {
  available: 'bg-emerald-50 text-[#059669]',
  sandbox_restricted: 'bg-emerald-50 text-[#059669]',
  pending_approval: 'bg-amber-50 text-[#D97706]',
  pending_app_approval: 'bg-amber-50 text-[#D97706]',
  refresh_required: 'bg-amber-50 text-[#D97706]',
  token_refresh_required: 'bg-amber-50 text-[#D97706]',
  token_expired: 'bg-red-50 text-[#DC2626]',
  reconnect_for_permission: 'bg-red-50 text-[#DC2626]',
  permission_missing: 'bg-red-50 text-[#DC2626]',
  api_unsupported: 'bg-amber-50 text-[#D97706]',
};

function TikTokIcon() {
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl border border-[#E5EAF0] bg-[#172033]">
      <svg viewBox="0 0 24 24" className="h-5 w-5 fill-white" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.4a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3 15.68 6.34 6.34 0 0 0 9.34 22a6.34 6.34 0 0 0 6.34-6.34V8.73a8.18 8.18 0 0 0 4.77 1.52V6.79c-.29 0-.58-.03-.86-.1z" />
      </svg>
    </div>
  );
}

export default function TikTokConnections({ onSummaryChange }: TikTokConnectionsProps) {
  const [data, setData] = useState<TikTokIndexPayload>();
  const [composer, setComposer] = useState<{ account: TikTokAccount; workflow: 'direct' | 'draft' }>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [menuOpen, setMenuOpen] = useState(false);
  const [disconnectTarget, setDisconnectTarget] = useState<TikTokAccount | null>(null);
  const menuRef = useRef<HTMLDivElement>(null);

  async function load() {
    try {
      setData((await apiClient.get<TikTokIndexPayload>(path)).data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch {
      toast.error('TikTok request failed. Please try again.');
    } finally {
      setBusy(false);
    }
  }

  async function verifyAll() {
    await run(async () => {
      const response = await apiClient.post<TikTokIndexPayload & { verified: boolean; message: string }>(
        path + '/verify',
      );
      setData({
        enabled: response.data.enabled,
        sandbox: response.data.sandbox,
        features: response.data.features,
        requested_scopes: response.data.requested_scopes,
        accounts: response.data.accounts,
      });
      setFailed(false);
      if (response.data.verified) {
        toast.success(response.data.message || 'TikTok connection verified.');
      } else if (response.data.accounts.length > 0) {
        toast.error(response.data.message || 'TikTok verification reported an issue.');
      } else {
        toast.info(response.data.message || 'No TikTok account connected yet.');
      }
    });
  }

  useEffect(() => {
    void load();
    const url = new URL(window.location.href);
    const result = url.searchParams.get('tiktok');
    if (!result) return;
    url.searchParams.delete('tiktok');
    const receipt = new URLSearchParams(url.hash.slice(1)).get('tiktok_receipt');
    if (receipt) url.hash = '';
    window.history.replaceState(window.history.state, '', url);
    if (result === 'confirm' && receipt) {
      void run(async () => {
        const response = await apiClient.post<{ status: string }>(path + '/confirm', { receipt });
        if (response.data.status === 'connected') {
          toast.success('TikTok profile connected');
          await load();
        } else if (response.data.status === 'scope_unavailable') {
          toast.error('TikTok rejected the requested permissions. Check Content Posting API access in Sandbox settings.');
        } else if (response.data.status === 'rate_limited') {
          toast.error('TikTok is rate limiting requests. Wait before reconnecting.');
        } else {
          toast.error('TikTok connection failed. Start a new connection to retry.');
        }
      });
    } else if (result === 'scope_unavailable') {
      toast.error('TikTok rejected the requested permissions. Check Content Posting API access in Sandbox settings.');
    } else if (result === 'denied') {
      toast.error('TikTok authorization was declined');
    } else {
      toast.error('TikTok connection failed. Start a new connection to retry.');
    }
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuRef.current && !menuRef.current.contains(e.target as Node)) setMenuOpen(false);
    };
    if (menuOpen) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [menuOpen]);

  const primaryAccount = data?.accounts?.[0];
  const hasConnected = (data?.accounts?.length || 0) > 0;
  const primaryState = primaryAccount?.connection_state;

  const resolveScopeStatus = (scope: 'video.publish' | 'video.upload', workflow: 'direct' | 'draft') => {
    if (failed) return 'api_request_failed';
    if (!data) return 'pending_app_approval';
    if (!data.enabled || !data.requested_scopes.includes(scope)) return 'pending_app_approval';
    if (primaryAccount?.capabilities) {
      return workflow === 'direct'
        ? primaryAccount.capabilities.direct_post
        : primaryAccount.capabilities.draft_upload;
    }
    return data.sandbox ? 'sandbox_restricted' : 'available';
  };

  const directStatus = resolveScopeStatus('video.publish', 'direct');
  const draftStatus = resolveScopeStatus('video.upload', 'draft');
  const businessApiStatus = failed
    ? 'api_request_failed'
    : data?.features?.accounts_api ?? 'api_unsupported';

  useEffect(() => {
    if (!onSummaryChange || !data) return;
    const accs = data.accounts || [];
    let authorized = 0;
    let attention = 0;
    for (const acc of accs) {
      const expired = acc.expires_at ? Date.parse(acc.expires_at) <= Date.now() : false;
      const issueState = ['token_expired', 'permission_missing', 'token_refresh_required'].includes(
        acc.connection_state || '',
      );
      if (acc.status === 'connected' && !expired && !issueState) authorized++;
      else attention++;
    }
    const caps = [directStatus, draftStatus, businessApiStatus].filter(
      (s) => s === 'available' || s === 'sandbox_restricted',
    ).length;
    onSummaryChange({
      connected: accs.length,
      authorized,
      attention,
      capabilities: accs.length > 0 ? caps : 0,
    });
  }, [data, directStatus, draftStatus, businessApiStatus, onSummaryChange]);

  const connect = (connectionId?: number) =>
    run(async () => {
      const response = await apiClient.post<{ url: string }>(path + '/connect', {
        connection_id: connectionId,
      });
      window.location.assign(response.data.url);
    });

  const headerBadge = failed
    ? { label: 'API Request Failed', className: 'bg-red-50 text-[#DC2626] border-red-200', dot: 'bg-[#DC2626]' }
    : !data
      ? { label: 'Loading', className: 'bg-[#F8FAFC] text-[#64748B] border-[#E5EAF0]', dot: 'bg-[#64748B]' }
      : hasConnected
        ? primaryState === 'token_expired'
          ? { label: 'Token Expired', className: 'bg-red-50 text-[#DC2626] border-red-200', dot: 'bg-[#DC2626]' }
          : primaryState === 'token_refresh_required'
            ? { label: 'Token Refresh Required', className: 'bg-amber-50 text-[#D97706] border-amber-200', dot: 'bg-[#D97706]' }
            : primaryState === 'permission_missing'
              ? { label: 'Permission Missing', className: 'bg-red-50 text-[#DC2626] border-red-200', dot: 'bg-[#DC2626]' }
              : { label: 'Connected', className: 'bg-emerald-50 text-[#059669] border-emerald-200', dot: 'bg-[#059669]' }
        : data.enabled
          ? { label: 'Not Connected', className: 'bg-[#F8FAFC] text-[#64748B] border-[#E5EAF0]', dot: 'bg-[#64748B]' }
          : { label: 'Pending Approval', className: 'bg-amber-50 text-[#D97706] border-amber-200', dot: 'bg-[#D97706]' };

  const connectedDate = primaryAccount?.connected_at || primaryAccount?.created_at;

  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TikTokIcon />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold text-[#172033]">TikTok Account</h2>
              {data && (
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    data.sandbox
                      ? 'bg-indigo-50 text-indigo-700'
                      : 'bg-emerald-50 text-[#059669]'
                  }`}
                >
                  {data.sandbox ? 'Sandbox' : 'Production'}
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748B]">
              {data?.sandbox
                ? "Connect your TikTok account in ThrobTech's Sandbox environment."
                : 'Connect your TikTok account to publish videos and manage profile access.'}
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
              aria-label="TikTok actions"
              className="grid h-8 w-8 place-items-center rounded-lg border border-[#E5EAF0] bg-white text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033]"
            >
              <MoreHorizontal size={15} />
            </button>
            {menuOpen && (
              <div className="absolute right-0 top-9 z-30 w-52 rounded-xl border border-[#E5EAF0] bg-white py-1 shadow-lg">
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setMenuOpen(false);
                    void verifyAll();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                >
                  <RefreshCw size={13} className="text-[#64748B]" />
                  <span>Check permissions</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    setMenuOpen(false);
                    void load();
                  }}
                  className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                >
                  <RefreshCw size={13} className="text-[#64748B]" />
                  <span>Refresh account information</span>
                </button>
                {primaryAccount && (
                  <>
                    <button
                      type="button"
                      disabled={busy || !data?.enabled}
                      onClick={() => {
                        setMenuOpen(false);
                        void connect(primaryAccount.id);
                      }}
                      className="flex w-full items-center gap-2 px-3 py-2 text-left text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                    >
                      <Link2 size={13} className="text-[#64748B]" />
                      <span>Reconnect TikTok</span>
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
        {/* Left: Content Posting Capabilities */}
        <div className="space-y-2.5 lg:col-span-6">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
            <Layers size={14} className="text-[#059669]" />
            <span>Content Posting Capabilities</span>
          </div>
          <div className="divide-y divide-[#E5EAF0]/70">
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[#172033]">
                <Send size={14} className="shrink-0 text-[#059669]" />
                <span>Direct Post</span>
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  capabilityStyles[directStatus] || 'bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                {directStatus === 'available' || directStatus === 'sandbox_restricted' ? (
                  <Check size={11} />
                ) : (
                  <Clock size={11} />
                )}
                {directStatus === 'api_request_failed'
                  ? 'API Request Failed'
                  : capabilityLabels[directStatus] || directStatus}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[#172033]">
                <FileUp size={14} className="shrink-0 text-[#059669]" />
                <span>Stories / TikTok Draft</span>
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  capabilityStyles[draftStatus] || 'bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                {draftStatus === 'available' || draftStatus === 'sandbox_restricted' ? (
                  <Check size={11} />
                ) : (
                  <Clock size={11} />
                )}
                {draftStatus === 'api_request_failed'
                  ? 'API Request Failed'
                  : capabilityLabels[draftStatus] || draftStatus}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[#172033]">
                <Building2 size={14} className="shrink-0 text-[#D97706]" />
                <span>Business Accounts API</span>
              </span>
              <span
                className={`inline-flex shrink-0 items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                  capabilityStyles[businessApiStatus] || 'bg-amber-50 text-[#D97706]'
                }`}
              >
                <Clock size={11} />
                {businessApiStatus === 'api_request_failed'
                  ? 'API Request Failed'
                  : capabilityLabels[businessApiStatus] || 'Pending Approval'}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Requirements & Actions */}
        <div className="flex flex-col justify-between gap-3 lg:col-span-6 lg:border-l lg:border-[#E5EAF0] lg:pl-6">
          <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-start">
            <div className="min-w-0 space-y-2">
              <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
                <FileText size={14} className="text-[#059669]" />
                <span>Requirements</span>
              </div>
              <ul className="list-disc space-y-1.5 pl-4 text-xs leading-relaxed text-[#64748B]">
                <li>
                  Requested scopes:{' '}
                  <span className="font-mono text-[11px] text-[#172033]">
                    {data?.requested_scopes?.join(', ') || 'user.info.basic, video.publish, video.upload'}
                  </span>
                </li>
                <li>
                  TikTok account must authorize the requested permissions during OAuth login.
                </li>
                <li>
                  {data?.sandbox
                    ? 'Sandbox restrictions: Direct Post is limited to private test posts; public posting requires TikTok Production approval.'
                    : 'Production mode: Approved scopes are active for publishing.'}
                </li>
              </ul>
            </div>

            <button
              type="button"
              disabled={!data?.enabled || busy}
              onClick={() => connect(primaryAccount?.id)}
              className="inline-flex h-9 shrink-0 items-center justify-center gap-1.5 self-start rounded-lg bg-[#172033] px-3.5 text-xs font-semibold text-white transition hover:bg-slate-800 disabled:cursor-not-allowed disabled:bg-[#E5EAF0] disabled:text-[#64748B]"
            >
              <RefreshCw size={13} className={busy ? 'animate-spin' : ''} />
              <span>{hasConnected ? 'Reconnect TikTok' : 'Connect TikTok'}</span>
            </button>
          </div>

          <div className="flex flex-wrap items-center justify-between gap-2 rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] px-3 py-2 text-xs text-[#64748B]">
            <span>
              {failed
                ? 'Connection check failed'
                : !data
                  ? 'Loading…'
                  : hasConnected
                    ? `Connected as ${primaryAccount?.name}`
                    : 'No TikTok account connected yet'}
            </span>
            <button
              type="button"
              disabled={busy}
              onClick={() => void verifyAll()}
              className="font-semibold text-[#059669] hover:underline disabled:opacity-50"
            >
              {failed ? 'Retry' : 'Check Permissions'}
            </button>
          </div>
        </div>
      </div>

      {/* Connected Accounts Footer */}
      {data && data.accounts.length > 0 && (
        <div className="mt-4 space-y-2.5 border-t border-[#E5EAF0] pt-4">
          {data.accounts.map((account) => {
            const isExpired = account.expires_at && Date.parse(account.expires_at) <= Date.now();
            const accountStatus =
              account.status !== 'connected'
                ? { label: 'Reconnect required', className: 'bg-red-50 text-[#DC2626]' }
                : isExpired
                  ? { label: 'Token expired', className: 'bg-red-50 text-[#DC2626]' }
                  : account.direct_post === 'available' || account.draft_upload === 'available'
                    ? { label: 'Connected', className: 'bg-emerald-50 text-[#059669]' }
                    : account.granted_scopes?.includes('user.info.basic')
                      ? { label: 'Connected · Profile access', className: 'bg-emerald-50 text-[#059669]' }
                      : { label: 'Connected · Refresh to verify', className: 'bg-amber-50 text-[#D97706]' };

            return (
              <div
                key={account.id}
                className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/70 px-3.5 py-2.5"
              >
                <div className="flex flex-wrap items-center gap-2 min-w-0">
                  <span className="truncate text-[13px] font-semibold text-[#172033]">
                    {account.name}
                  </span>
                  <span
                    className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${accountStatus.className}`}
                  >
                    {accountStatus.label}
                  </span>
                </div>

                <div className="flex flex-wrap items-center gap-2">
                  {account.direct_post === 'available' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setComposer({ account, workflow: 'direct' })}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                    >
                      <Send size={12} />
                      <span>Direct Post</span>
                    </button>
                  )}
                  {account.draft_upload === 'available' && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => setComposer({ account, workflow: 'draft' })}
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                    >
                      <FileUp size={12} />
                      <span>Send to Draft</span>
                    </button>
                  )}
                  {account.status === 'connected' && (
                    <button
                      type="button"
                      disabled={busy || !data.enabled}
                      onClick={() =>
                        run(async () => {
                          await apiClient.post(path + '/' + account.id + '/refresh');
                          toast.success('TikTok refresh queued');
                          await load();
                        })
                      }
                      className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                    >
                      <RefreshCw size={12} />
                      <span>Refresh</span>
                    </button>
                  )}
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setDisconnectTarget(account)}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#DC2626] hover:bg-red-50"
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

      {composer && (
        <TikTokComposer
          key={composer.account.id + composer.workflow}
          accountId={composer.account.id}
          accountName={composer.account.name}
          workflow={composer.workflow}
          close={() => setComposer(undefined)}
        />
      )}
      {data && <TikTokPostHistory />}

      {/* Disconnect Confirmation Dialog */}
      {disconnectTarget && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <h3 className="text-sm font-semibold text-[#172033]">Disconnect TikTok Account?</h3>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Disconnect <strong className="text-[#172033]">{disconnectTarget.name}</strong> from
              this workspace?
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
                    const response = await apiClient.delete<{ revoked: boolean }>(
                      path + '/' + target.id,
                    );
                    toast.success(
                      response.data.revoked
                        ? 'TikTok disconnected and access revoked'
                        : 'TikTok disconnected from this workspace',
                    );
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
