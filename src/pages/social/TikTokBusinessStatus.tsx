import { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  Clock,
  FileText,
  Image as ImageIcon,
  Layers,
  Link2,
  Lock,
  MessageSquare,
  RefreshCw,
  Trash2,
  Video,
} from 'lucide-react';
import { toast } from '../../components/ui/Toast';
import { TikTokCommentDashboard } from '../../components/tiktok/TikTokCommentDashboard';
import { TikTokLeadDashboard } from '../../components/tiktok/TikTokLeadDashboard';
import { tiktokBusinessApi } from '../../services/tiktokBusinessApi';

interface UrlPropertyItem {
  id: number;
  host: string;
  property_type: number;
  property_id?: string | null;
  signature?: string | null;
  status: 'pending' | 'verified' | 'failed';
  last_error?: string | null;
  last_request_id?: string | null;
  verified_at?: string | null;
  dns_record?: { type: string; host: string; value: string } | null;
}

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
  metadata?: { advertisers?: Array<{ advertiser_id: string; advertiser_name?: string }> };
  default_media_host?: string;
  url_properties?: UrlPropertyItem[];
  expires_at?: string | null;
  updated_at?: string | null;
}

interface BusinessPayload {
  configured: boolean;
  sandbox: boolean;
  advertiser_oauth_enabled: boolean;
  accounts_oauth_enabled?: boolean;
  leads: {
    status: string;
    approved: boolean;
    accounts: BusinessAccount[];
    forms: { id: number; name: string; page_id: string; advertiser_id: string; last_synced_at?: string | null }[];
    submissions_count: number;
  };
  accounts_api?: {
    status: string;
    approved: boolean;
    accounts: BusinessAccount[];
  };
}

const statusLabels: Record<string, string> = {
  connected: 'Connected',
  available: 'Available',
  not_connected: 'Not Connected',
  authorization_required: 'Authorization Required',
  advertiser_authorization_required: 'Authorization Required',
  pending_app_approval: 'Approval Required',
  permission_missing: 'Permission Missing',
  sandbox_restricted: 'Approval Required',
  available_for_testing: 'Available',
  token_expired: 'Token Expired',
  api_error: 'Error',
  unavailable: 'Temporarily Unavailable',
};

const statusBadgeStyles: Record<string, string> = {
  connected: 'bg-emerald-50 text-[#059669]',
  available: 'bg-emerald-50 text-[#059669]',
  available_for_testing: 'bg-emerald-50 text-[#059669]',
  pending_app_approval: 'bg-amber-50 text-[#D97706]',
  authorization_required: 'bg-amber-50 text-[#D97706]',
  advertiser_authorization_required: 'bg-amber-50 text-[#D97706]',
  sandbox_restricted: 'bg-amber-50 text-[#D97706]',
  permission_missing: 'bg-red-50 text-[#DC2626]',
  token_expired: 'bg-red-50 text-[#DC2626]',
  api_error: 'bg-red-50 text-[#DC2626]',
  unavailable: 'bg-[#F8FAFC] text-[#64748B]',
  not_connected: 'bg-[#F8FAFC] text-[#64748B]',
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

export default function TikTokBusinessStatus({ product = 'all' }: { product?: 'all' | 'leads' | 'messaging' }) {
  const isLeadsOnly = product === 'leads';
  const [data, setData] = useState<BusinessPayload>();
  const [failed, setFailed] = useState(false);
  const [busy, setBusy] = useState(false);
  const [activeTab, setActiveTab] = useState<'overview' | 'comments' | 'leads' | null>(
    isLeadsOnly ? 'leads' : null,
  );
  const [showAccountManager, setShowAccountManager] = useState(false);
  const [insights, setInsights] = useState<any>(null);
  const [videos, setVideos] = useState<any[]>([]);
  const [fetchError, setFetchError] = useState<string | null>(null);

  async function load() {
    try {
      const res = await tiktokBusinessApi.getStatus();
      setData(res);
      setFailed(false);
      const acc = res?.accounts_api?.accounts?.[0];
      if (acc?.id) {
        const end = new Date(Date.now() - 86400000).toISOString().slice(0, 10);
        const start = new Date(Date.now() - 30 * 86400000).toISOString().slice(0, 10);
        const canInsights = ['connected', 'available', 'available_for_testing'].includes(
          acc.capabilities?.account_management || '',
        );
        const canVideos = ['connected', 'available', 'available_for_testing'].includes(
          acc.capabilities?.account_media || '',
        );
        let errMsg: string | null = null;
        const [ins, vids] = await Promise.all([
          canInsights
            ? tiktokBusinessApi.getInsights(acc.id, start, end).catch((e: any) => {
                errMsg = errMsg || e?.response?.data?.message || null;
                return null;
              })
            : Promise.resolve(null),
          canVideos
            ? tiktokBusinessApi.listVideos(acc.id).catch((e: any) => {
                errMsg = errMsg || e?.response?.data?.message || null;
                return null;
              })
            : Promise.resolve(null),
        ]);
        setFetchError(errMsg);
        setInsights(ins?.profile ? ins : null);
        setVideos(Array.isArray(vids?.videos) ? vids.videos : []);
      } else {
        setFetchError(null);
        setInsights(null);
        setVideos([]);
      }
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

    if ((result === 'confirm_advertiser' || result === 'confirm_accounts') && receipt) {
      void run(async () => {
        if (result === 'confirm_advertiser') {
          await tiktokBusinessApi.confirmAdvertiserOAuth(receipt);
          toast.success('TikTok Advertiser authorized for Lead Generation');
        } else {
          await tiktokBusinessApi.confirmAccountsOAuth(receipt);
          toast.success('TikTok Business Account connected');
        }
        await load();
      });
    } else if (result === 'denied') {
      toast.error('TikTok Business authorization was declined.');
    }
  }, []);

  const businessAccount = data?.accounts_api?.accounts?.[0];
  const advertiserAccount = data?.leads?.accounts?.[0];
  const caps = businessAccount?.capabilities || {};

  const capabilityRows = [
    {
      label: 'Account Management',
      icon: BarChart3,
      status: caps.account_management || data?.accounts_api?.status || 'authorization_required',
    },
    {
      label: 'Video Publishing',
      icon: Video,
      status: caps.video_publishing || data?.accounts_api?.status || 'authorization_required',
    },
    {
      label: 'Photo Publishing',
      icon: ImageIcon,
      status: caps.photo_publishing || data?.accounts_api?.status || 'authorization_required',
    },
    {
      label: 'Comment Management',
      icon: MessageSquare,
      status: caps.comment_management || data?.accounts_api?.status || 'authorization_required',
    },
    {
      label: 'Lead Generation',
      icon: FileText,
      status: data?.leads?.status || 'authorization_required',
    },
  ];

  const headerStatus = failed
    ? 'api_error'
    : !data
      ? 'not_connected'
      : data.accounts_api?.status || 'authorization_required';

  if (isLeadsOnly) {
    return (
      <section className="space-y-4">
        {(showAccountManager || !advertiserAccount) && (
          <div className="rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#172033]">Manage TikTok Account Connections</h3>
                <p className="text-xs text-[#64748B]">
                  Authorize or switch your TikTok Business &amp; Lead Ads Advertiser accounts.
                </p>
              </div>
              {advertiserAccount && (
                <button
                  type="button"
                  onClick={() => setShowAccountManager(false)}
                  className="rounded-lg border border-[#E5EAF0] bg-white px-2.5 py-1 text-xs font-medium text-[#64748B] hover:text-[#172033]"
                >
                  Close
                </button>
              )}
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {data?.accounts_oauth_enabled && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => openOAuth('accounts'))}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#172033] px-3.5 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-45"
                >
                  <Link2 size={12} />
                  <span>{businessAccount ? 'Reconnect Business Account' : 'Connect TikTok Business'}</span>
                </button>
              )}
              {data?.advertiser_oauth_enabled && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => run(() => openOAuth('advertiser'))}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-45"
                >
                  <FileText size={12} />
                  <span>{advertiserAccount ? 'Reconnect Advertiser' : 'Connect Advertiser'}</span>
                </button>
              )}
              {advertiserAccount && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm('Disconnect this TikTok Advertiser account?')) return;
                    void run(async () => {
                      await tiktokBusinessApi.disconnect(advertiserAccount.id);
                      await load();
                      toast.success('TikTok Advertiser account disconnected.');
                    });
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#DC2626] hover:bg-red-50"
                >
                  <Trash2 size={12} />
                  <span>Disconnect Advertiser</span>
                </button>
              )}
            </div>
          </div>
        )}

        <TikTokLeadDashboard
          advertiserConnectionId={advertiserAccount?.id}
          activeAdvertiserId={advertiserAccount?.advertiser_ids?.[0] || undefined}
          businessAccount={businessAccount}
          advertiserAccount={advertiserAccount}
          forms={data?.leads?.forms || []}
          onRefreshParent={load}
          onManageAccounts={() => setShowAccountManager((v) => !v)}
        />
      </section>
    );
  }

  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-4">
      {/* Header */}
      <div className="flex flex-wrap items-center justify-between gap-3">
        <div className="flex items-center gap-3">
          <TikTokIcon />
          <div>
            <div className="flex flex-wrap items-center gap-2">
              <h2 className="text-[15px] font-semibold text-[#172033]">TikTok Business Account</h2>
              {data && (
                <span
                  className={`inline-flex items-center rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                    data.sandbox ? 'bg-indigo-50 text-indigo-700' : 'bg-emerald-50 text-[#059669]'
                  }`}
                >
                  {data.sandbox ? 'Sandbox' : 'Production'}
                </span>
              )}
            </div>
            <p className="text-xs text-[#64748B]">
              Account Management · Video &amp; Photo Publishing · Comments · Lead Generation
            </p>
          </div>
        </div>

        <span
          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-[11px] font-semibold ${
            headerStatus === 'connected' || headerStatus === 'available_for_testing'
              ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
              : headerStatus === 'token_expired' || headerStatus === 'permission_missing' || headerStatus === 'api_error'
                ? 'border-red-200 bg-red-50 text-[#DC2626]'
                : 'border-amber-200 bg-amber-50 text-[#D97706]'
          }`}
        >
          <span
            className={`h-1.5 w-1.5 rounded-full ${
              headerStatus === 'connected' || headerStatus === 'available_for_testing'
                ? 'bg-[#059669]'
                : headerStatus === 'token_expired' || headerStatus === 'permission_missing' || headerStatus === 'api_error'
                  ? 'bg-[#DC2626]'
                  : 'bg-[#D97706]'
            }`}
          />
          {statusLabels[headerStatus] || headerStatus}
        </span>
      </div>

      {/* 2-Column Overview: Capabilities (Left) + Account Details (Right) */}
      <div className="grid grid-cols-1 gap-6 border-t border-[#E5EAF0] pt-4 lg:grid-cols-12">
        {/* Left: Capabilities */}
        <div className="space-y-2.5 lg:col-span-6">
          <div className="flex items-center gap-1.5 text-xs font-semibold text-[#172033]">
            <Layers size={14} className="text-[#059669]" />
            <span>Capabilities</span>
          </div>
          <div className="divide-y divide-[#E5EAF0]/70">
            {capabilityRows.map(({ label, icon: Icon, status }) => (
              <div key={label} className="flex items-center justify-between gap-3 py-2">
                <span className="inline-flex items-center gap-2 text-[13px] text-[#172033]">
                  <Icon size={14} className="shrink-0 text-[#64748B]" />
                  <span>{label}</span>
                </span>
                <span
                  className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                    statusBadgeStyles[status] || 'bg-[#F8FAFC] text-[#64748B]'
                  }`}
                >
                  {status === 'connected' || status === 'available' || status === 'available_for_testing' ? (
                    <Check size={11} />
                  ) : (
                    <Clock size={11} />
                  )}
                  {statusLabels[status] || status}
                </span>
              </div>
            ))}

            <div className="flex items-center justify-between gap-3 py-2">
              <span className="inline-flex items-center gap-2 text-[13px] text-[#64748B]">
                <Lock size={14} className="shrink-0" />
                <span>Direct Messaging</span>
              </span>
              <span className="rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] font-medium text-[#64748B]">
                Not Enabled – Business Messaging API access required.
              </span>
            </div>
          </div>
        </div>

        {/* Right: Account Details & Actions */}
        <div className="space-y-3 lg:col-span-6 lg:border-l lg:border-[#E5EAF0] lg:pl-6">
          <div className="space-y-2.5">
            <div className="text-xs font-semibold text-[#172033]">Account Details</div>
            {businessAccount ? (
              <div className="space-y-2 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/60 p-3.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="flex items-center gap-2.5 min-w-0">
                    {businessAccount.avatar_url ? (
                      <img
                        src={businessAccount.avatar_url}
                        alt=""
                        className="h-9 w-9 rounded-full border border-[#E5EAF0] object-cover"
                      />
                    ) : (
                      <div className="grid h-9 w-9 place-items-center rounded-full bg-[#172033] text-xs font-bold text-white">
                        {(businessAccount.name || 'T').charAt(0).toUpperCase()}
                      </div>
                    )}
                    <div className="min-w-0">
                      <div className="truncate font-semibold text-[#172033]">
                        {businessAccount.name}
                      </div>
                      <div className="truncate text-[11px] text-[#64748B]">
                        @{businessAccount.username || businessAccount.account_id} · Business Account
                      </div>
                    </div>
                  </div>
                  <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                    {statusLabels[businessAccount.status] || businessAccount.status}
                  </span>
                </div>

                {insights?.profile && (
                  <div className="grid grid-cols-4 gap-2 border-t border-[#E5EAF0] pt-2.5 text-center">
                    <div>
                      <div className="text-xs font-semibold text-[#172033]">
                        {insights.profile.followers_count ?? '—'}
                      </div>
                      <div className="text-[10px] text-[#64748B]">Followers</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#172033]">
                        {insights.profile.following_count ?? '—'}
                      </div>
                      <div className="text-[10px] text-[#64748B]">Following</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#172033]">
                        {insights.profile.total_likes ?? '—'}
                      </div>
                      <div className="text-[10px] text-[#64748B]">Likes</div>
                    </div>
                    <div>
                      <div className="text-xs font-semibold text-[#172033]">
                        {insights.profile.videos_count ?? '—'}
                      </div>
                      <div className="text-[10px] text-[#64748B]">Videos</div>
                    </div>
                  </div>
                )}

                <div className="text-[11px] text-[#64748B]">
                  Last synchronization:{' '}
                  <strong className="text-[#172033]">
                    {businessAccount.updated_at
                      ? new Date(businessAccount.updated_at).toLocaleString()
                      : '—'}
                  </strong>
                </div>

                {/* Per-Account Media URL Property Verification */}
                {(() => {
                  const defaultHost = businessAccount.default_media_host || 'crm.throbtech.com';
                  const prop =
                    businessAccount.url_properties?.find((p) => p.host === defaultHost) ||
                    businessAccount.url_properties?.[0];
                  const propStatus = prop?.status || 'unregistered';
                  return (
                    <div className="mt-2 space-y-2 rounded-lg border border-[#E5EAF0] bg-white p-2.5">
                      <div className="flex flex-wrap items-center justify-between gap-2">
                        <div>
                          <div className="font-semibold text-[#172033]">
                            Media Domain ({defaultHost})
                          </div>
                          <div className="text-[10px] text-[#64748B]">
                            Required by TikTok before publishing videos or photos from URL.
                          </div>
                        </div>
                        <span
                          className={`rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                            propStatus === 'verified'
                              ? 'bg-emerald-50 text-[#059669]'
                              : propStatus === 'failed'
                                ? 'bg-red-50 text-[#DC2626]'
                                : 'bg-amber-50 text-[#D97706]'
                          }`}
                        >
                          {propStatus === 'verified'
                            ? 'Verified'
                            : propStatus === 'failed'
                              ? 'Verification Failed'
                              : propStatus === 'pending'
                                ? 'Pending DNS'
                                : 'Not Verified'}
                        </span>
                      </div>

                      {prop?.dns_record?.value && propStatus !== 'verified' && (
                        <div className="space-y-1 rounded-md border border-amber-200 bg-amber-50/70 p-2 text-[11px]">
                          <div className="font-semibold text-[#172033]">
                            Add DNS TXT Record on <span className="font-mono">{prop.dns_record.host}</span>
                          </div>
                          <div className="flex items-center justify-between gap-2">
                            <code className="truncate font-mono text-[10px] text-[#172033]">
                              {prop.dns_record.value}
                            </code>
                            <button
                              type="button"
                              onClick={() => {
                                void navigator.clipboard.writeText(prop.dns_record!.value);
                                toast.success('DNS TXT value copied');
                              }}
                              className="shrink-0 rounded border border-[#E5EAF0] bg-white px-2 py-0.5 text-[10px] font-semibold text-[#172033]"
                            >
                              Copy
                            </button>
                          </div>
                        </div>
                      )}

                      {prop?.last_error && propStatus !== 'verified' && (
                        <div className="text-[10px] text-[#DC2626]">{prop.last_error}</div>
                      )}

                      <div className="flex flex-wrap items-center gap-1.5">
                        {!prop && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              run(async () => {
                                await tiktokBusinessApi.addUrlProperty(businessAccount.id, defaultHost);
                                await load();
                                toast.success('URL property registered. Add the DNS TXT record and verify.');
                              })
                            }
                            className="rounded-md bg-[#172033] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-slate-800 disabled:opacity-45"
                          >
                            Register Domain
                          </button>
                        )}
                        {prop && propStatus !== 'verified' && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              run(async () => {
                                const res = await tiktokBusinessApi.verifyUrlProperty(
                                  businessAccount.id,
                                  prop.host,
                                );
                                await load();
                                if (res?.property?.status === 'verified') {
                                  toast.success(`Domain ${prop.host} verified for publishing.`);
                                } else {
                                  toast.info(res?.property?.last_error || 'DNS verification still pending.');
                                }
                              })
                            }
                            className="rounded-md bg-[#059669] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-45"
                          >
                            Verify DNS
                          </button>
                        )}
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() =>
                            run(async () => {
                              await tiktokBusinessApi.listUrlProperties(businessAccount.id, true);
                              await load();
                              toast.success('Synced domain verification status.');
                            })
                          }
                          className="rounded-md border border-[#E5EAF0] bg-white px-2.5 py-1 text-[11px] font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-45"
                        >
                          Sync Status
                        </button>
                      </div>
                    </div>
                  );
                })()}
              </div>
            ) : (
              <div className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs text-[#64748B]">
                Connect your TikTok Business account to manage profile insights, publish content,
                and moderate comments.
              </div>
            )}

            {advertiserAccount && (
              <div className="space-y-2 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/60 px-3.5 py-2.5 text-xs">
                <div className="flex items-center justify-between gap-2">
                  <div className="min-w-0">
                    <div className="truncate font-semibold text-[#172033]">
                      {advertiserAccount.name}
                    </div>
                    <div className="truncate text-[11px] text-[#64748B]">
                      Lead Ads Advertiser · ID: {advertiserAccount.advertiser_ids?.[0] || advertiserAccount.account_id}
                    </div>
                  </div>
                  <div className="flex shrink-0 items-center gap-2">
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                      Connected
                    </span>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => {
                        if (!window.confirm('Disconnect this TikTok Advertiser account?')) return;
                        void run(async () => {
                          await tiktokBusinessApi.disconnect(advertiserAccount.id);
                          await load();
                          toast.success('TikTok Advertiser account disconnected.');
                        });
                      }}
                      title="Disconnect Advertiser"
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E5EAF0] bg-white px-2 text-[11px] font-medium text-[#DC2626] hover:bg-red-50 disabled:opacity-45"
                    >
                      <Trash2 size={11} />
                      <span>Disconnect</span>
                    </button>
                  </div>
                </div>

                {Array.isArray(advertiserAccount.advertiser_ids) &&
                  advertiserAccount.advertiser_ids.length > 1 && (
                    <div className="flex flex-wrap items-center gap-2 border-t border-[#E5EAF0] pt-2">
                      <label className="text-[11px] font-medium text-[#64748B]">
                        Active Ad Account ({advertiserAccount.advertiser_ids.length}):
                      </label>
                      <select
                        disabled={busy}
                        value={advertiserAccount.advertiser_ids[0] || ''}
                        onChange={(e) => {
                          const nextId = e.target.value;
                          if (!nextId) return;
                          void run(async () => {
                            await tiktokBusinessApi.selectAdvertiserAccount(advertiserAccount.id, nextId);
                            await load();
                            toast.success('Active TikTok Ad Account updated.');
                          });
                        }}
                        className="h-7 flex-1 min-w-44 rounded-lg border border-[#E5EAF0] bg-white px-2 text-[11px] font-medium text-[#172033] outline-none focus:border-[#059669]"
                      >
                        {advertiserAccount.advertiser_ids.map((advId) => {
                          const meta = advertiserAccount.metadata?.advertisers?.find(
                            (a) => String(a.advertiser_id) === String(advId),
                          );
                          return (
                            <option key={advId} value={advId}>
                              {meta?.advertiser_name ? `${meta.advertiser_name} (${advId})` : advId}
                            </option>
                          );
                        })}
                      </select>
                    </div>
                  )}
              </div>
            )}
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy || !data?.accounts_oauth_enabled}
              onClick={() =>
                run(async () => {
                  const res = await tiktokBusinessApi.startAccountsOAuth(businessAccount?.id);
                  if (res?.url) window.location.assign(res.url);
                })
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#172033] px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-45"
            >
              <Link2 size={12} />
              <span>{businessAccount ? 'Reconnect' : 'Connect TikTok'}</span>
            </button>

            <button
              type="button"
              disabled={busy || !data?.advertiser_oauth_enabled}
              onClick={() =>
                run(async () => {
                  const res = await tiktokBusinessApi.startAdvertiserOAuth(advertiserAccount?.id);
                  if (res?.url) window.location.assign(res.url);
                })
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-45"
            >
              <FileText size={12} />
              <span>{advertiserAccount ? 'Reconnect Advertiser' : 'Connect Lead Ads'}</span>
            </button>

            <button
              type="button"
              disabled={busy}
              onClick={() =>
                run(async () => {
                  await tiktokBusinessApi.verify();
                  await load();
                  toast.success('Permissions & connection verified.');
                })
              }
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-45"
            >
              <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
              <span>Check Permissions</span>
            </button>

            {businessAccount && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    run(async () => {
                      await tiktokBusinessApi.refreshConnection(businessAccount.id);
                      await load();
                      toast.success('TikTok Business account refreshed.');
                    })
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
                >
                  <span>Refresh Account</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => {
                    if (!window.confirm('Disconnect this TikTok Business account and revoke its access?')) return;
                    void run(async () => {
                      const res = await tiktokBusinessApi.disconnect(businessAccount.id);
                      setInsights(null);
                      setVideos([]);
                      await load();
                      toast.success(
                        res?.revoked
                          ? 'TikTok Business account disconnected and token revoked.'
                          : 'TikTok Business account disconnected.',
                      );
                    });
                  }}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#DC2626] hover:bg-red-50"
                >
                  <Trash2 size={12} />
                  <span>Disconnect</span>
                </button>
              </>
            )}
          </div>
        </div>
      </div>

      {/* Workspace Tabs: Videos & Media | Comment Management | Lead Generation */}
      <div className="border-t border-[#E5EAF0] pt-3 space-y-3">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div className="flex flex-wrap gap-1">
            {[
              { id: 'overview' as const, label: `Videos & Media (${videos.length})` },
              { id: 'comments' as const, label: 'Comment Management' },
              {
                id: 'leads' as const,
                label: `Lead Generation (${data?.leads?.submissions_count ?? 0})`,
              },
            ].map((t) => (
              <button
                key={t.id}
                type="button"
                onClick={() => setActiveTab(activeTab === t.id ? null : t.id)}
                className={`rounded-lg px-3 py-1.5 text-xs font-semibold transition ${
                  activeTab === t.id
                    ? 'bg-[#059669] text-white'
                    : 'border border-[#E5EAF0] bg-[#F8FAFC] text-[#172033] hover:bg-white'
                }`}
              >
                {t.label}
              </button>
            ))}
          </div>
          {activeTab && (
            <button
              type="button"
              onClick={() => setActiveTab(null)}
              className="text-xs font-medium text-[#64748B] hover:text-[#172033]"
            >
              Collapse
            </button>
          )}
        </div>

        {activeTab === 'overview' && (
          <div className="space-y-3">
            {fetchError && (
              <div className="rounded-xl border border-amber-200 bg-amber-50 px-3.5 py-2.5 text-xs text-amber-800">
                {fetchError}
              </div>
            )}
            {videos.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] py-6 text-center text-xs text-[#64748B]">
                No TikTok Business videos retrieved yet. Connect your TikTok Business Account to load
                published videos and engagement metrics.
              </div>
            ) : (
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
                {videos.slice(0, 8).map((vid) => (
                  <div
                    key={vid.item_id}
                    className="overflow-hidden rounded-xl border border-[#E5EAF0] bg-white"
                  >
                    {vid.thumbnail_url ? (
                      <img
                        src={vid.thumbnail_url}
                        alt=""
                        className="h-32 w-full object-cover"
                      />
                    ) : (
                      <div className="grid h-32 place-items-center bg-[#F8FAFC] text-xs text-[#64748B]">
                        No thumbnail
                      </div>
                    )}
                    <div className="space-y-2 p-3 text-xs">
                      <p className="line-clamp-2 font-medium text-[#172033]">
                        {vid.caption || 'Untitled video'}
                      </p>
                      <div className="flex flex-wrap items-center justify-between gap-2 text-[11px] text-[#64748B]">
                        <span>{vid.video_views ?? 0} views</span>
                        <span>{vid.likes ?? 0} likes</span>
                        <span>{vid.comments ?? 0} comments</span>
                      </div>
                      <div className="flex items-center justify-between border-t border-[#E5EAF0] pt-2">
                        {vid.share_url ? (
                          <a
                            href={vid.share_url}
                            target="_blank"
                            rel="noreferrer"
                            className="text-[11px] font-semibold text-[#059669] hover:underline"
                          >
                            View on TikTok
                          </a>
                        ) : (
                          <span />
                        )}
                        {businessAccount && (
                          <button
                            type="button"
                            disabled={busy}
                            onClick={() =>
                              run(async () => {
                                const res = await tiktokBusinessApi.authorizePost(
                                  businessAccount.id,
                                  vid.item_id,
                                );
                                toast.success(
                                  res?.auth_code
                                    ? `Ad auth code generated: ${res.auth_code}`
                                    : 'Post authorized for Spark Ads.',
                                );
                              })
                            }
                            className="rounded-md border border-[#E5EAF0] px-2 py-0.5 text-[11px] font-medium text-[#172033] hover:bg-[#F8FAFC]"
                          >
                            Ad Auth
                          </button>
                        )}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}
          </div>
        )}

        {activeTab === 'comments' && (
          <TikTokCommentDashboard connectionId={businessAccount?.id} videos={videos} />
        )}

        {activeTab === 'leads' && (
          <TikTokLeadDashboard
            advertiserConnectionId={advertiserAccount?.id}
            activeAdvertiserId={advertiserAccount?.advertiser_ids?.[0] || undefined}
            businessAccount={businessAccount}
            advertiserAccount={advertiserAccount}
            forms={data?.leads?.forms || []}
            onRefreshParent={load}
          />
        )}
      </div>
    </section>
  );
}
