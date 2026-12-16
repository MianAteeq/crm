import { useEffect, useState } from 'react';
import { RefreshCw, Link2, Trash2, Send, FileUp, Clock, Building2, Info } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { toast } from '../../components/ui/Toast';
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

const path = '/v1/social/tiktok';
const secondaryBtnClass =
  'inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-medium text-[#172B4D] hover:bg-[#F8FAFC] transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed';
const dangerBtnClass =
  'inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 py-1.5 text-xs font-medium text-[#DC2626] hover:bg-[#DC2626]/5 hover:border-[#DC2626]/30 transition-colors disabled:opacity-50 cursor-pointer disabled:cursor-not-allowed';

const capabilityLabels: Record<string, string> = {
  pending_approval: 'Pending App Approval',
  pending_app_approval: 'Pending App Approval',
  reconnect_for_permission: 'Permission Missing',
  permission_missing: 'Permission Missing',
  refresh_required: 'Token Refresh Required',
  token_refresh_required: 'Token Refresh Required',
  token_expired: 'Token Expired',
  sandbox_restricted: 'Sandbox Restricted (Private)',
  api_unsupported: 'API Unsupported',
  available: 'Available',
};

const capabilityStyles: Record<string, string> = {
  available: 'bg-[#16865C]/10 text-[#16865C]',
  sandbox_restricted: 'bg-[#16865C]/10 text-[#16865C]',
  pending_approval: 'bg-[#B7791F]/10 text-[#B7791F]',
  pending_app_approval: 'bg-[#B7791F]/10 text-[#B7791F]',
  refresh_required: 'bg-[#B7791F]/10 text-[#B7791F]',
  token_refresh_required: 'bg-[#B7791F]/10 text-[#B7791F]',
  token_expired: 'bg-[#DC2626]/10 text-[#DC2626]',
  reconnect_for_permission: 'bg-[#DC2626]/10 text-[#DC2626]',
  permission_missing: 'bg-[#DC2626]/10 text-[#DC2626]',
  api_unsupported: 'bg-[#F8FAFC] text-[#64748B] border border-[#E5EAF0]',
};

function TikTokIcon() {
  return (
    <div className="w-10 h-10 rounded-[10px] bg-[#0F172A] border border-[#E5EAF0] flex items-center justify-center shrink-0">
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.4a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3 15.68 6.34 6.34 0 0 0 9.34 22a6.34 6.34 0 0 0 6.34-6.34V8.73a8.18 8.18 0 0 0 4.77 1.52V6.79c-.29 0-.58-.03-.86-.1z" />
      </svg>
    </div>
  );
}

export default function TikTokConnections() {
  const [data, setData] = useState<TikTokIndexPayload>();
  const [composer, setComposer] = useState<{ account: TikTokAccount; workflow: 'direct' | 'draft' }>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);

  async function load() {
    try {
      setData((await apiClient.get<TikTokIndexPayload>(path)).data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  async function verifyAll() {
    await run(async () => {
      const response = await apiClient.post<TikTokIndexPayload & { verified: boolean; message: string }>(path + '/verify');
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
          toast.error('TikTok rejected the requested permissions. Check Content Posting API access in the Sandbox settings.');
        } else if (response.data.status === 'rate_limited') {
          toast.error('TikTok is rate limiting requests. Wait before reconnecting.');
        } else {
          toast.error('TikTok connection failed. Start a new connection to retry.');
        }
      });
    } else if (result === 'scope_unavailable') {
      toast.error('TikTok rejected the requested permissions. Check Content Posting API access in the Sandbox settings.');
    } else if (result === 'denied') toast.error('TikTok authorization was declined');
    else toast.error('TikTok connection failed. Start a new connection to retry.');
  }, []);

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

  const connect = (connectionId?: number) => run(async () => {
    const response = await apiClient.post<{ url: string }>(path + '/connect', { connection_id: connectionId });
    window.location.assign(response.data.url);
  });

  const primaryAccount = data?.accounts?.[0];
  const hasConnected = (data?.accounts?.length || 0) > 0;
  const primaryState = primaryAccount?.connection_state;
  const headerBadge = failed
    ? { label: 'API Request Failed', className: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20', dot: 'bg-[#DC2626]' }
    : !data
      ? { label: 'Loading', className: 'bg-[#F8FAFC] text-[#64748B] border-[#E5EAF0]', dot: 'bg-[#64748B]' }
      : hasConnected
        ? primaryState === 'token_expired'
          ? { label: 'Token Expired', className: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20', dot: 'bg-[#DC2626]' }
          : primaryState === 'token_refresh_required'
            ? { label: 'Token Refresh Required', className: 'bg-[#B7791F]/10 text-[#B7791F] border-[#B7791F]/20', dot: 'bg-[#B7791F]' }
            : primaryState === 'permission_missing'
              ? { label: 'Permission Missing', className: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20', dot: 'bg-[#DC2626]' }
              : { label: 'Connected', className: 'bg-[#16865C]/10 text-[#16865C] border-[#16865C]/20', dot: 'bg-[#16865C]' }
        : data.enabled
          ? { label: 'Not Connected', className: 'bg-[#F8FAFC] text-[#64748B] border-[#E5EAF0]', dot: 'bg-[#64748B]' }
          : { label: 'Pending App Approval', className: 'bg-[#B7791F]/10 text-[#B7791F] border-[#B7791F]/20', dot: 'bg-[#B7791F]' };

  const resolveScopeStatus = (scope: 'video.publish' | 'video.upload', workflow: 'direct' | 'draft') => {
    if (failed) return 'api_request_failed';
    if (!data) return 'pending_app_approval';
    if (!data.enabled || !data.requested_scopes.includes(scope)) return 'pending_app_approval';
    if (primaryAccount?.capabilities) {
      return workflow === 'direct' ? primaryAccount.capabilities.direct_post : primaryAccount.capabilities.draft_upload;
    }
    return data.sandbox ? 'sandbox_restricted' : 'available';
  };

  const directStatus = resolveScopeStatus('video.publish', 'direct');
  const draftStatus = resolveScopeStatus('video.upload', 'draft');
  const businessApiStatus = failed ? 'api_request_failed' : (data?.features?.accounts_api ?? 'api_unsupported');

  return (
    <section className="rounded-[12px] border border-[#E5EAF0] bg-white p-5 space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TikTokIcon />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold text-[#172B4D]">TikTok Account</h2>
              {data?.sandbox && (
                <span className="inline-flex items-center rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                  Sandbox
                </span>
              )}
            </div>
            <p className="text-[12px] text-[#64748B]">
              {data?.sandbox
                ? 'Connect your TikTok account to ThrobTech in Sandbox mode.'
                : 'Connect your TikTok account to ThrobTech for basic profile access.'}
            </p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${headerBadge.className}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${headerBadge.dot}`} />
          {headerBadge.label}
        </span>
      </div>

      {/* 2-Column Body: Content Posting Capabilities (Left) + Requirements & Connect (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#E5EAF0]">
        {/* Left: Content Posting Capabilities */}
        <div className="lg:col-span-6 space-y-2.5">
          <h3 className="text-[13px] font-semibold text-[#172B4D]">Content Posting Capabilities</h3>
          <div className="divide-y divide-[#E5EAF0]">
            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-[#172B4D]">
                <Send size={14} className="text-[#64748B] shrink-0" />
                Direct Post
              </span>
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium shrink-0 ${capabilityStyles[directStatus] || 'bg-[#F8FAFC] text-[#64748B]'}`}>
                <Clock size={11} />
                {directStatus === 'api_request_failed' ? 'API Request Failed' : (capabilityLabels[directStatus] || directStatus)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-[#172B4D]">
                <FileUp size={14} className="text-[#64748B] shrink-0" />
                Send to TikTok draft
              </span>
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium shrink-0 ${capabilityStyles[draftStatus] || 'bg-[#F8FAFC] text-[#64748B]'}`}>
                <Clock size={11} />
                {draftStatus === 'api_request_failed' ? 'API Request Failed' : (capabilityLabels[draftStatus] || draftStatus)}
              </span>
            </div>

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-[#172B4D]">
                <Building2 size={14} className="text-[#64748B] shrink-0" />
                Business Accounts API
              </span>
              <span className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium shrink-0 ${capabilityStyles[businessApiStatus] || 'bg-[#F8FAFC] text-[#64748B] border border-[#E5EAF0]'}`}>
                {businessApiStatus === 'api_request_failed' ? 'API Request Failed' : (capabilityLabels[businessApiStatus] || 'API Unsupported')}
              </span>
            </div>
          </div>
        </div>

        {/* Right: Requirements & Connect Action */}
        <div className="lg:col-span-6 lg:border-s lg:border-[#E5EAF0] lg:ps-6 flex flex-col justify-between gap-4">
          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
            <div className="space-y-2 min-w-0">
              <h3 className="text-[13px] font-semibold text-[#172B4D] flex items-center gap-1.5">
                <Info size={14} className="text-[#64748B]" />
                Requirements
              </h3>
              <ul className="space-y-1.5 text-[12px] text-[#64748B] list-disc ps-4">
                <li>You’ll review and approve the requested access on TikTok before connecting.</li>
                <li>ThrobTech reads your TikTok display name and app-specific account ID to identify the account.</li>
                {data?.sandbox && <li>Sandbox restrictions apply: Direct Post is limited to private test posts; drafts must be finished in TikTok.</li>}
              </ul>
            </div>

            <button
              type="button"
              className="inline-flex items-center justify-center gap-2 rounded-lg bg-[#1877F2] hover:bg-[#1565d8] disabled:bg-[#E5EAF0] disabled:text-[#64748B] px-4 py-2 text-xs font-semibold text-white transition-colors cursor-pointer disabled:cursor-not-allowed shrink-0 self-start"
              disabled={!data?.enabled || busy}
              onClick={() => connect()}
            >
              Connect TikTok
            </button>
          </div>

          {(failed || !data?.enabled || hasConnected) && (
            <div className="flex items-center justify-between gap-2 rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] px-3 py-2 text-[12px] text-[#64748B]">
              <span>
                {failed
                  ? 'Connection status check failed'
                  : !data
                    ? 'Loading…'
                    : hasConnected
                      ? 'Verify stored token, scopes, and profile status with TikTok'
                      : 'Connection setup in progress'}
              </span>
              <button
                type="button"
                disabled={busy}
                className="text-[#1877F2] font-medium hover:underline cursor-pointer shrink-0 disabled:opacity-50"
                onClick={verifyAll}
              >
                {failed ? 'Retry' : 'Verify Connection'}
              </button>
            </div>
          )}
        </div>
      </div>

      {/* Connected Accounts Footer */}
      {data && data.accounts.length > 0 && (
        <div className="space-y-3 pt-3 border-t border-[#E5EAF0]">
          {data.accounts.map(account => {
            const isExpired = account.expires_at && Date.parse(account.expires_at) <= Date.now();
            const accountStatus = account.status !== 'connected'
              ? { label: 'Reconnect required', className: 'bg-[#DC2626]/10 text-[#DC2626]' }
              : isExpired
                ? { label: 'Token expired', className: 'bg-[#DC2626]/10 text-[#DC2626]' }
                : account.direct_post === 'available' || account.draft_upload === 'available'
                  ? { label: 'Connected', className: 'bg-[#16865C]/10 text-[#16865C]' }
                  : account.granted_scopes?.includes('user.info.basic')
                    ? { label: 'Connected · Profile access only', className: 'bg-[#16865C]/10 text-[#16865C]' }
                    : { label: 'Connected · Refresh to verify profile access', className: 'bg-[#B7791F]/10 text-[#B7791F]' };

            return (
              <div key={account.id} className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3.5 space-y-3">
                <div className="flex flex-wrap items-center justify-between gap-3">
                  <div className="flex flex-wrap items-center gap-2 min-w-0">
                    <span className="text-[13px] font-semibold text-[#172B4D] truncate">{account.name}</span>
                    <span className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-medium ${accountStatus.className}`}>
                      {accountStatus.label}
                    </span>
                  </div>

                  <div className="flex flex-wrap items-center gap-2">
                    {account.direct_post === 'available' && (
                      <button type="button" className={secondaryBtnClass} disabled={busy} onClick={() => setComposer({ account, workflow: 'direct' })}>
                        <Send size={12} />
                        Direct Post
                      </button>
                    )}
                    {account.draft_upload === 'available' && (
                      <button type="button" className={secondaryBtnClass} disabled={busy} onClick={() => setComposer({ account, workflow: 'draft' })}>
                        <FileUp size={12} />
                        Send to TikTok draft
                      </button>
                    )}
                    {account.status === 'connected' && (
                      <button
                        type="button"
                        className={secondaryBtnClass}
                        disabled={busy || !data.enabled}
                        onClick={() => run(async () => {
                          await apiClient.post(path + '/' + account.id + '/refresh');
                          toast.success('TikTok refresh queued');
                        })}
                      >
                        <RefreshCw size={12} />
                        Refresh Token
                      </button>
                    )}
                    <button type="button" className={secondaryBtnClass} disabled={busy || !data.enabled} onClick={() => connect(account.id)}>
                      <Link2 size={12} />
                      Reconnect
                    </button>
                    <button
                      type="button"
                      className={dangerBtnClass}
                      disabled={busy}
                      onClick={() => {
                        if (!window.confirm('Disconnect this TikTok account from this workspace?')) return;
                        void run(async () => {
                          const response = await apiClient.delete<{ revoked: boolean }>(path + '/' + account.id);
                          toast.success(response.data.revoked ? 'TikTok disconnected and access revoked' : 'TikTok disconnected from this workspace');
                          await load();
                        });
                      }}
                    >
                      <Trash2 size={12} />
                      Disconnect
                    </button>
                  </div>
                </div>

                {/* Per-account capability statuses */}
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2 pt-2 border-t border-[#E5EAF0] text-[12px]">
                  <div className="flex items-center justify-between gap-2 rounded-md bg-white border border-[#E5EAF0] px-2.5 py-1.5">
                    <span className="text-[#64748B]">Direct Post</span>
                    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium ${capabilityStyles[account.capabilities?.direct_post ?? account.direct_post] || 'bg-[#F8FAFC] text-[#64748B]'}`}>
                      {capabilityLabels[account.capabilities?.direct_post ?? account.direct_post]}
                    </span>
                  </div>
                  <div className="flex items-center justify-between gap-2 rounded-md bg-white border border-[#E5EAF0] px-2.5 py-1.5">
                    <span className="text-[#64748B]">Send to TikTok draft</span>
                    <span className={`inline-flex items-center rounded px-1.5 py-0.5 text-[11px] font-medium ${capabilityStyles[account.capabilities?.draft_upload ?? account.draft_upload] || 'bg-[#F8FAFC] text-[#64748B]'}`}>
                      {capabilityLabels[account.capabilities?.draft_upload ?? account.draft_upload]}
                    </span>
                  </div>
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
    </section>
  );
}
