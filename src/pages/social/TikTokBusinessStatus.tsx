import { useEffect, useState } from 'react';
import { MessageSquare, FileText, BarChart3, Clock, Info, Check, AlertCircle, RefreshCw, Unlink } from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { toast } from '../../components/ui/Toast';

interface BusinessAccount {
  id: number;
  connection_type: 'advertiser' | 'messaging_account' | 'accounts_api';
  account_id: string;
  name: string;
  username?: string | null;
  avatar_url?: string | null;
  status: string;
  advertiser_ids?: string[] | null;
  granted_scopes?: string[] | null;
  capabilities?: Record<string, string>;
  expires_at?: string | null;
}

interface BusinessPayload {
  configured: boolean;
  sandbox: boolean;
  advertiser_oauth_enabled: boolean;
  messaging_oauth_enabled: boolean;
  accounts_oauth_enabled?: boolean;
  messaging: {
    status: string;
    approved: boolean;
    accounts: BusinessAccount[];
  };
  leads: {
    status: string;
    approved: boolean;
    accounts: BusinessAccount[];
    forms: { id: number; name: string; page_id: string; advertiser_id: string }[];
    submissions_count: number;
  };
  accounts_api?: {
    status: string;
    approved: boolean;
    accounts: BusinessAccount[];
  };
  next_steps?: string[];
}

const path = '/v1/social/tiktok-business';

const statusLabels: Record<string, string> = {
  connected: 'Connected',
  not_connected: 'Not Connected',
  authorization_required: 'Authorization Required',
  advertiser_authorization_required: 'Advertiser Authorization Required',
  pending_app_approval: 'Pending App Approval',
  permission_missing: 'Permission Missing',
  sandbox_restricted: 'Sandbox Restricted',
  available_for_testing: 'Available for Testing',
  token_expired: 'Token Expired',
  api_error: 'API Error',
  unavailable: 'Unavailable',
};

const statusBadgeStyles: Record<string, string> = {
  connected: 'bg-[#16865C]/10 text-[#16865C] border-[#16865C]/20',
  available_for_testing: 'bg-[#16865C]/10 text-[#16865C] border-[#16865C]/20',
  pending_app_approval: 'bg-[#B7791F]/10 text-[#B7791F] border-[#B7791F]/20',
  authorization_required: 'bg-[#B7791F]/10 text-[#B7791F] border-[#B7791F]/20',
  advertiser_authorization_required: 'bg-[#B7791F]/10 text-[#B7791F] border-[#B7791F]/20',
  sandbox_restricted: 'bg-[#B7791F]/10 text-[#B7791F] border-[#B7791F]/20',
  permission_missing: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20',
  token_expired: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20',
  api_error: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20',
  unavailable: 'bg-[#DC2626]/10 text-[#DC2626] border-[#DC2626]/20',
  not_connected: 'bg-[#F8FAFC] text-[#64748B] border-[#E5EAF0]',
};

const products = {
  accounts_api: {
    title: 'TikTok Accounts API · Insights, Comments & Publishing',
    description: 'Requires the TikTok Accounts scope (Accounts API Access Application Form) for profile insights, video metrics, comments, and organic publishing.',
    icon: BarChart3,
  },
  messaging: {
    title: 'Business Messaging · Unified Inbox',
    description: 'An approved Business Messaging app and an eligible TikTok business account are required to receive messages or reply.',
    icon: MessageSquare,
  },
  leads: {
    title: 'Lead Generation · Instant Forms',
    description: 'An authorized advertiser and approved Lead Generation access are required to select a form or receive a test lead.',
    icon: FileText,
  },
};

type Product = keyof typeof products;

function TikTokBusinessIcon() {
  return (
    <div className="w-10 h-10 rounded-[10px] bg-[#0F172A] border border-[#E5EAF0] flex items-center justify-center shrink-0">
      <svg viewBox="0 0 24 24" className="w-5 h-5 fill-white" aria-hidden="true">
        <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.4a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3 15.68 6.34 6.34 0 0 0 9.34 22a6.34 6.34 0 0 0 6.34-6.34V8.73a8.18 8.18 0 0 0 4.77 1.52V6.79c-.29 0-.58-.03-.86-.1z" />
      </svg>
    </div>
  );
}

const SHOW_TIKTOK_BUSINESS = false;

export default function TikTokBusinessStatus({ product }: { product?: Product }) {
  if (!SHOW_TIKTOK_BUSINESS) return null;
  const selected: Product[] = product ? [product] : ['accounts_api', 'messaging', 'leads'];
  const [data, setData] = useState<BusinessPayload>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [nextSteps, setNextSteps] = useState<string[]>([]);

  async function load() {
    try {
      const res = await apiClient.get<BusinessPayload>(path);
      setData(res.data);
      setFailed(false);
    } catch {
      setFailed(true);
    }
  }

  async function run(action: () => Promise<void>) {
    setBusy(true);
    try {
      await action();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'TikTok Business request failed.');
    } finally {
      setBusy(false);
    }
  }

  useEffect(() => {
    void load();
    const url = new URL(window.location.href);
    const result = url.searchParams.get('tiktok_business');
    if (!result) return;
    url.searchParams.delete('tiktok_business');
    const receipt = new URLSearchParams(url.hash.slice(1)).get('tt_biz_receipt');
    if (receipt) url.hash = '';
    window.history.replaceState(window.history.state, '', url);

    if ((result === 'confirm_advertiser' || result === 'confirm_messaging' || result === 'confirm_accounts') && receipt) {
      const confirmPath = result === 'confirm_advertiser'
        ? '/advertiser/confirm'
        : result === 'confirm_accounts'
          ? '/accounts/confirm'
          : '/messaging/confirm';
      void run(async () => {
        await apiClient.post(path + confirmPath, { receipt });
        toast.success(
          result === 'confirm_advertiser'
            ? 'TikTok Advertiser authorized'
            : result === 'confirm_accounts'
              ? 'TikTok Accounts API account connected'
              : 'TikTok Business Messaging account connected'
        );
        await load();
      });
    } else if (result === 'denied') {
      toast.error('TikTok Business authorization was declined.');
    } else if (result !== 'confirm_advertiser' && result !== 'confirm_messaging' && result !== 'confirm_accounts') {
      toast.error('TikTok Business authorization failed.');
    }
  }, []);

  const verify = () => run(async () => {
    const res = await apiClient.post<BusinessPayload & { verified: boolean; next_steps?: string[] }>(path + '/verify');
    setData(res.data);
    setFailed(false);
    setNextSteps(res.data.next_steps || []);
    if (res.data.verified) {
      toast.success('TikTok for Business connections verified.');
    } else {
      toast.info(res.data.next_steps?.[0] || 'Verification completed. Review required next steps.');
    }
  });

  const connectFlow = (flow: 'advertiser' | 'messaging' | 'accounts') => run(async () => {
    const res = await apiClient.post<{ url: string }>(`${path}/${flow}/connect`);
    window.location.assign(res.data.url);
  });

  const refreshAccount = (id: number) => run(async () => {
    await apiClient.post(`${path}/${id}/refresh`);
    toast.success('TikTok account token refreshed.');
    await load();
  });

  const disconnectAccount = (id: number) => run(async () => {
    await apiClient.delete(`${path}/${id}`);
    toast.success('TikTok account disconnected.');
    await load();
  });

  const accountsApiStatus = failed ? 'api_error' : (data?.accounts_api?.status ?? 'pending_app_approval');
  const messagingStatus = failed ? 'api_error' : (data?.messaging.status ?? 'pending_app_approval');
  const leadsStatus = failed ? 'api_error' : (data?.leads.status ?? 'pending_app_approval');

  const overallStatus = failed
    ? 'api_error'
    : (accountsApiStatus === 'connected' || accountsApiStatus === 'available_for_testing' || messagingStatus === 'connected' || messagingStatus === 'available_for_testing' || leadsStatus === 'connected' || leadsStatus === 'available_for_testing')
      ? (data?.sandbox ? 'available_for_testing' : 'connected')
      : (data?.configured ? accountsApiStatus : 'pending_app_approval');

  const dotColor = (status: string) =>
    status === 'connected' || status === 'available_for_testing'
      ? 'bg-[#16865C]'
      : status === 'permission_missing' || status === 'token_expired' || status === 'api_error' || status === 'unavailable'
        ? 'bg-[#DC2626]'
        : 'bg-[#B7791F]';

  const renderStatusIcon = (status: string) => {
    if (status === 'connected' || status === 'available_for_testing') return <Check size={11} />;
    if (status === 'permission_missing' || status === 'token_expired' || status === 'api_error' || status === 'unavailable') return <AlertCircle size={11} />;
    return <Clock size={11} />;
  };

  return (
    <section aria-label="TikTok for Business status" className="rounded-[12px] border border-[#E5EAF0] bg-white p-5 space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TikTokBusinessIcon />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold text-[#172B4D]">TikTok for Business</h2>
              {data?.sandbox !== false && (
                <span className="inline-flex items-center rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                  Test setup
                </span>
              )}
            </div>
            <p className="text-[12px] text-[#64748B]">
              Uses a separate TikTok for Business app from TikTok Content Posting.
            </p>
          </div>
        </div>

        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-medium ${statusBadgeStyles[overallStatus] || statusBadgeStyles.pending_app_approval}`}>
          <span className={`w-1.5 h-1.5 rounded-full ${dotColor(overallStatus)}`} />
          {statusLabels[overallStatus] || 'Pending App Approval'}
        </span>
      </div>

      {/* 2-Column Body: Business Capabilities (Left) + Details & Actions (Right) */}
      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 pt-4 border-t border-[#E5EAF0]">
        {/* Left: Business Capabilities */}
        <div className="lg:col-span-6 space-y-2.5">
          <h3 className="text-[13px] font-semibold text-[#172B4D]">Business Capabilities</h3>
          <div className="divide-y divide-[#E5EAF0]">
            {selected.map(key => {
              const Icon = products[key].icon;
              const capStatus = key === 'accounts_api' ? accountsApiStatus : key === 'messaging' ? messagingStatus : leadsStatus;
              return (
                <div key={key} className="flex items-center justify-between gap-3 py-2">
                  <span className="inline-flex items-center gap-2 text-[12px] sm:text-[13px] text-[#172B4D]">
                    <Icon size={14} className="text-[#64748B] shrink-0" />
                    {products[key].title}
                  </span>
                  <span className={`inline-flex items-center gap-1 rounded-md border px-2 py-0.5 text-[11px] font-medium shrink-0 ${statusBadgeStyles[capStatus] || statusBadgeStyles.pending_app_approval}`}>
                    {renderStatusIcon(capStatus)}
                    {statusLabels[capStatus] || capStatus}
                  </span>
                </div>
              );
            })}
          </div>
        </div>

        {/* Right: Details & Actions */}
        <div className="lg:col-span-6 lg:border-s lg:border-[#E5EAF0] lg:ps-6 space-y-3">
          <div className="space-y-1.5 min-w-0">
            <h3 className="text-[13px] font-semibold text-[#172B4D] flex items-center gap-1.5">
              <Info size={14} className="text-[#64748B]" />
              Details
            </h3>
            <ul className="space-y-1.5 text-[12px] text-[#64748B] list-disc ps-4">
              {selected.map(key => (
                <li key={key}>{products[key].description}</li>
              ))}
            </ul>
          </div>

          {/* Action & Retry Controls */}
          <div className="flex flex-wrap items-center gap-2 pt-1">
            {data?.accounts_oauth_enabled && (
              <button
                type="button"
                disabled={busy}
                onClick={() => connectFlow('accounts')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#0F172A] hover:bg-[#1E293B] px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                Connect Accounts API
              </button>
            )}
            {data?.messaging_oauth_enabled && (
              <button
                type="button"
                disabled={busy}
                onClick={() => connectFlow('messaging')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] hover:bg-[#1565d8] px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                Connect Business Messaging
              </button>
            )}
            {data?.advertiser_oauth_enabled && (
              <button
                type="button"
                disabled={busy}
                onClick={() => connectFlow('advertiser')}
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#1877F2] hover:bg-[#1565d8] px-3 py-1.5 text-xs font-semibold text-white transition-colors cursor-pointer disabled:opacity-50"
              >
                Authorize Advertiser (Leads)
              </button>
            )}
            <button
              type="button"
              disabled={busy}
              onClick={verify}
              className="inline-flex items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white hover:bg-[#F8FAFC] px-3 py-1.5 text-xs font-medium text-[#172B4D] transition-colors cursor-pointer disabled:opacity-50"
            >
              <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
              {failed ? 'Retry' : 'Verify Access'}
            </button>
          </div>

          {nextSteps.length > 0 && (
            <div className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] px-3 py-2 text-[11px] text-[#64748B] space-y-1">
              {nextSteps.map((step, i) => (
                <p key={i}>{step}</p>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Connected Accounts API Profiles */}
      {(data?.accounts_api?.accounts?.length ?? 0) > 0 && (
        <div className="pt-4 border-t border-[#E5EAF0] space-y-2">
          <h3 className="text-[13px] font-semibold text-[#172B4D]">Connected TikTok Accounts API Profiles</h3>
          <div className="grid grid-cols-1 md:grid-cols-2 gap-3">
            {data!.accounts_api!.accounts.map(acc => (
              <div key={acc.id} className="flex items-center justify-between gap-3 rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3">
                <div className="flex items-center gap-2.5 min-w-0">
                  {acc.avatar_url ? (
                    <img src={acc.avatar_url} alt={acc.name} className="w-9 h-9 rounded-full object-cover border border-[#E5EAF0] shrink-0" />
                  ) : (
                    <div className="w-9 h-9 rounded-full bg-[#0F172A] text-white text-xs font-semibold flex items-center justify-center shrink-0">
                      {acc.name.slice(0, 2).toUpperCase()}
                    </div>
                  )}
                  <div className="min-w-0">
                    <p className="text-[13px] font-semibold text-[#172B4D] truncate">{acc.name}</p>
                    <p className="text-[11px] text-[#64748B] truncate">
                      {acc.username ? `@${acc.username} · ` : ''}ID: {acc.account_id}
                    </p>
                  </div>
                </div>
                <div className="flex items-center gap-1.5 shrink-0">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => refreshAccount(acc.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#E5EAF0] bg-white hover:bg-[#F1F5F9] px-2 py-1 text-[11px] font-medium text-[#172B4D] cursor-pointer"
                  >
                    <RefreshCw size={11} /> Refresh
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => disconnectAccount(acc.id)}
                    className="inline-flex items-center gap-1 rounded-md border border-[#DC2626]/20 bg-white hover:bg-[#DC2626]/5 px-2 py-1 text-[11px] font-medium text-[#DC2626] cursor-pointer"
                  >
                    <Unlink size={11} /> Disconnect
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}
    </section>
  );
}
