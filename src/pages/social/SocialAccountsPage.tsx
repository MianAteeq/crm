import { useCallback, useEffect, useMemo, useState } from 'react';
import {
  AlertTriangle,
  ArrowLeft,
  CheckCircle2,
  CheckSquare,
  Clock,
  ExternalLink,
  Eye,
  Facebook,
  HelpCircle,
  Info,
  Instagram,
  Key,
  Layers,
  Link2,
  Loader2,
  Plus,
  RefreshCw,
  ShieldCheck,
  Square,
  Trash2,
  Users,
  X,
} from 'lucide-react';
import { toast } from '../../components/ui/Toast';
import { socialPlannerApi } from '../../services/socialPlannerApi';
import { SocialAccount } from '../../types/socialPlanner';
import SnapchatConnections, { IntegrationSummary } from './SnapchatConnections';
import TikTokBusinessStatus from './TikTokBusinessStatus';
import TikTokConnections from './TikTokConnections';

const EMPTY_SUMMARY: IntegrationSummary = {
  connected: 0,
  authorized: 0,
  attention: 0,
  capabilities: 0,
};

export default function SocialAccountsPage() {
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [loading, setLoading] = useState(true);
  const [connecting, setConnecting] = useState(false);
  const [checkingHealthId, setCheckingHealthId] = useState<number | null>(null);
  const [retryingWebhookId, setRetryingWebhookId] = useState<number | null>(null);
  const [disconnectModalAccount, setDisconnectModalAccount] = useState<SocialAccount | null>(null);
  const [isDisconnecting, setIsDisconnecting] = useState(false);
  const [helpOpen, setHelpOpen] = useState(false);

  const [snapSummary, setSnapSummary] = useState<IntegrationSummary>(EMPTY_SUMMARY);
  const [tiktokSummary, setTiktokSummary] = useState<IntegrationSummary>(EMPTY_SUMMARY);

  // Page Selection Modal State
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [pendingPages, setPendingPages] = useState<any[]>([]);
  const [isSelectModalOpen, setIsSelectModalOpen] = useState(false);
  const [loadingPending, setLoadingPending] = useState(false);
  const [selectedPageIds, setSelectedPageIds] = useState<string[]>([]);
  const [isConfirmingPages, setIsConfirmingPages] = useState(false);

  const fetchAccounts = async () => {
    setLoading(true);
    try {
      const res = await socialPlannerApi.getAccounts();
      if (res.success && res.data) {
        setAccounts(res.data);
      }
    } catch (err) {
      console.error('Failed to load accounts:', err);
      toast.error('Failed to load connected social accounts');
    } finally {
      setLoading(false);
    }
  };

  const loadPendingPages = async (token: string) => {
    setLoadingPending(true);
    try {
      const res = await socialPlannerApi.getPendingPages(token);
      if (res.success && res.data?.pages) {
        setPendingPages(res.data.pages);
        setSelectedPageIds(res.data.pages.map((p: any) => p.id));
      }
    } catch (err: any) {
      console.error('Failed to load pending pages:', err);
      toast.error(err.response?.data?.message || 'Failed to load discovered Facebook Pages.');
      setIsSelectModalOpen(false);
      window.history.replaceState({}, document.title, window.location.pathname);
    } finally {
      setLoadingPending(false);
    }
  };

  useEffect(() => {
    void fetchAccounts();

    const params = new URLSearchParams(window.location.search);
    if (params.get('select_pages') === '1' && params.get('token')) {
      const token = params.get('token')!;
      setPendingToken(token);
      setIsSelectModalOpen(true);
      void loadPendingPages(token);
    } else if (params.get('oauth') === 'success' || params.has('connected')) {
      const count = params.get('connected');
      toast.success(
        count
          ? `Successfully connected ${count} social account(s)!`
          : 'Successfully connected Meta account!',
      );
      void fetchAccounts();
      window.history.replaceState({}, document.title, window.location.pathname);
    } else if (params.get('oauth') === 'error' || params.has('error')) {
      toast.error(
        params.get('message') || params.get('error') || 'Failed to complete Meta authorization.',
      );
      window.history.replaceState({}, document.title, window.location.pathname);
    }
  }, []);

  const handleSnapSummary = useCallback((s: IntegrationSummary) => setSnapSummary(s), []);
  const handleTikTokSummary = useCallback((s: IntegrationSummary) => setTiktokSummary(s), []);

  const togglePageSelection = (pageId: string) => {
    setSelectedPageIds((prev) =>
      prev.includes(pageId) ? prev.filter((id) => id !== pageId) : [...prev, pageId],
    );
  };

  const handleSelectAllPages = () => {
    if (selectedPageIds.length === pendingPages.length) {
      setSelectedPageIds([]);
    } else {
      setSelectedPageIds(pendingPages.map((p) => p.id));
    }
  };

  const handleConfirmPageSelection = async () => {
    if (!pendingToken || selectedPageIds.length === 0) {
      toast.error('Please select at least one page to connect.');
      return;
    }
    setIsConfirmingPages(true);
    try {
      const res = await socialPlannerApi.confirmPageSelection(pendingToken, selectedPageIds);
      if (res.success) {
        toast.success(res.message || `Connected ${selectedPageIds.length} page(s) successfully!`);
        setIsSelectModalOpen(false);
        setPendingToken(null);
        setPendingPages([]);
        setSelectedPageIds([]);

        const params = new URLSearchParams(window.location.search);
        const returnTo = params.get('return_to');
        if (returnTo && returnTo !== '/social-planner/accounts') {
          window.location.href = returnTo + '?oauth=success&connected=' + selectedPageIds.length;
          return;
        }

        window.history.replaceState({}, document.title, window.location.pathname);
        void fetchAccounts();
      }
    } catch (err: any) {
      console.error('Failed to connect selected pages:', err);
      toast.error(err.response?.data?.message || 'Failed to connect selected pages.');
    } finally {
      setIsConfirmingPages(false);
    }
  };

  const handleCancelPageSelection = () => {
    setIsSelectModalOpen(false);
    setPendingToken(null);
    setPendingPages([]);
    setSelectedPageIds([]);
    window.history.replaceState({}, document.title, window.location.pathname);
  };

  const handleConnectMeta = async () => {
    setConnecting(true);
    try {
      const res = await socialPlannerApi.getConnectUrl(undefined, window.location.origin);
      if (res.success && res.data?.auth_url) {
        window.location.href = res.data.auth_url;
      } else {
        toast.error('Could not initiate Meta OAuth flow.');
      }
    } catch (err: any) {
      console.error('Meta Connect Error:', err);
      toast.error(err.response?.data?.message || 'Meta OAuth initiation failed.');
    } finally {
      setConnecting(false);
    }
  };

  const handleCheckHealth = async (account: SocialAccount) => {
    setCheckingHealthId(account.id);
    try {
      const res = await socialPlannerApi.checkAccountHealth(account.id);
      if (res.success) {
        toast.success(
          `Token valid! Expires: ${res.data?.token_expires_at || 'Never (Permanent Page Token)'}`,
        );
        void fetchAccounts();
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Token health check failed.');
    } finally {
      setCheckingHealthId(null);
    }
  };

  const handleRetryWebhook = async (acc: SocialAccount) => {
    setRetryingWebhookId(acc.id);
    try {
      const res = await socialPlannerApi.retryWebhook(acc.id);
      if (res.success) {
        toast.success(
          `Webhook active for "${acc.name}"`,
          res.message || 'Page subscribed to Facebook webhooks.',
        );
      } else {
        toast.error('Subscription issue', res.message || 'Could not subscribe page to webhooks.');
      }
      await fetchAccounts();
    } catch (err: any) {
      console.error('Failed to retry webhook subscription:', err);
      toast.error('Subscription retry failed', err.response?.data?.message || err.message);
    } finally {
      setRetryingWebhookId(null);
    }
  };

  const handleDisconnect = async () => {
    if (!disconnectModalAccount) return;
    setIsDisconnecting(true);
    try {
      await socialPlannerApi.disconnectAccount(disconnectModalAccount.id);
      toast.success(`Disconnected ${disconnectModalAccount.name}`);
      setDisconnectModalAccount(null);
      void fetchAccounts();
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to disconnect account');
    } finally {
      setIsDisconnecting(false);
    }
  };

  const facebookAccounts = accounts.filter((a) => a.platform === 'facebook');
  const instagramAccounts = accounts.filter((a) => a.platform === 'instagram');

  const stats = useMemo(() => {
    let metaAuthorized = 0;
    let metaAttention = 0;
    for (const acc of [...facebookAccounts, ...instagramAccounts]) {
      const expired = acc.token_expires_at
        ? Date.parse(acc.token_expires_at) <= Date.now()
        : false;
      const webhookBroken = acc.platform === 'facebook' && acc.webhook_status === 'webhook_failed';
      if (acc.is_active && !expired && !webhookBroken) metaAuthorized++;
      else metaAttention++;
    }
    const metaCapabilities = facebookAccounts.length * 3 + instagramAccounts.length * 2;

    return {
      connected:
        facebookAccounts.length +
        instagramAccounts.length +
        snapSummary.connected +
        tiktokSummary.connected,
      authorized: metaAuthorized + snapSummary.authorized + tiktokSummary.authorized,
      attention: metaAttention + snapSummary.attention + tiktokSummary.attention,
      capabilities: metaCapabilities + snapSummary.capabilities + tiktokSummary.capabilities,
    };
  }, [facebookAccounts, instagramAccounts, snapSummary, tiktokSummary]);

  const getWebhookBadge = (status?: string) => {
    switch (status) {
      case 'webhook_active':
        return { label: 'Webhook Active', className: 'bg-emerald-50 text-[#059669]', dot: 'bg-[#059669]' };
      case 'webhook_failed':
        return { label: 'Webhook Failed', className: 'bg-red-50 text-[#DC2626]', dot: 'bg-[#DC2626]' };
      case 'disconnected':
        return { label: 'Disconnected', className: 'bg-[#F8FAFC] text-[#64748B]', dot: 'bg-[#64748B]' };
      default:
        return { label: 'Webhook Pending', className: 'bg-amber-50 text-[#D97706]', dot: 'bg-[#D97706]' };
    }
  };

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-12">
      {/* Page Header */}
      <header className="space-y-3">
        <div className="flex items-center justify-between gap-3">
          <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
            <ArrowLeft size={13} />
            <span>Settings</span>
            <span>›</span>
            <span>Integrations</span>
            <span>›</span>
            <span className="text-[#172033]">Social Accounts</span>
          </div>

          <button
            type="button"
            onClick={() => setHelpOpen(true)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <HelpCircle size={13} />
            <span>Help</span>
          </button>
        </div>

        <div className="flex flex-col justify-between gap-4 sm:flex-row sm:items-end">
          <div>
            <h1 className="text-2xl font-semibold tracking-tight text-[#172033]">
              Connected Social Accounts
            </h1>
            <p className="mt-1 max-w-2xl text-[13px] text-[#64748B]">
              Connect and manage your social media accounts to publish content, manage messages,
              capture leads, and run campaigns — all in one place.
            </p>
          </div>

          <div className="flex flex-wrap items-center gap-2.5 shrink-0">
            <button
              type="button"
              onClick={handleConnectMeta}
              disabled={connecting}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#1877F2] px-3.5 text-xs font-semibold text-white transition hover:bg-[#1565d8] disabled:opacity-60"
            >
              {connecting ? <Loader2 size={14} className="animate-spin" /> : <Facebook size={14} />}
              <span>Connect Facebook</span>
            </button>

            <button
              type="button"
              onClick={handleConnectMeta}
              disabled={connecting}
              className="inline-flex h-9 items-center gap-2 rounded-lg bg-[#E4405F] px-3.5 text-xs font-semibold text-white transition hover:bg-[#cf3350] disabled:opacity-60"
            >
              {connecting ? <Loader2 size={14} className="animate-spin" /> : <Instagram size={14} />}
              <span>Connect Instagram</span>
            </button>
          </div>
        </div>
      </header>

      {/* Summary Statistics (4 Cards) */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          icon={Link2}
          iconTone="bg-emerald-50 text-[#059669]"
          value={stats.connected}
          label="Connected Accounts"
        />
        <StatCard
          icon={CheckCircle2}
          iconTone="bg-emerald-50 text-[#059669]"
          value={stats.authorized}
          label="Fully Authorized"
        />
        <StatCard
          icon={AlertTriangle}
          iconTone="bg-amber-50 text-[#D97706]"
          value={stats.attention}
          label="Needs Attention"
        />
        <StatCard
          icon={Layers}
          iconTone="bg-purple-50 text-purple-600"
          value={stats.capabilities}
          label="Total Capabilities"
        />
      </section>

      {/* Snapchat & TikTok Cards */}
      <SnapchatConnections onSummaryChange={handleSnapSummary} />
      <TikTokConnections onSummaryChange={handleTikTokSummary} />
      <TikTokBusinessStatus />

      {/* Meta Graph API & Data Permissions Banner */}
      <div className="flex items-center justify-between gap-3 rounded-xl border border-emerald-200/80 bg-emerald-50/70 px-4 py-3 text-xs">
        <div className="flex items-start gap-3">
          <ShieldCheck size={17} className="mt-0.5 shrink-0 text-[#059669]" />
          <div>
            <p className="text-[13px] font-semibold text-[#172033]">
              Meta Graph API &amp; Data Permissions
            </p>
            <p className="mt-0.5 text-xs text-[#64748B]">
              Facebook and Instagram business tokens are securely managed. Permissions are limited to
              the features you enable, including page publishing, messaging, and lead capture.
            </p>
          </div>
        </div>
        <Info size={16} className="hidden shrink-0 text-[#64748B] sm:block" />
      </div>

      {/* Facebook Pages & Instagram Professional Accounts */}
      {loading ? (
        <div className="flex flex-col items-center justify-center rounded-xl border border-[#E5EAF0] bg-white py-10">
          <Loader2 size={22} className="mb-2 animate-spin text-[#059669]" />
          <p className="text-xs font-medium text-[#64748B]">Loading Meta accounts…</p>
        </div>
      ) : (
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
          {/* Facebook Pages Section */}
          <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#1877F2] text-white">
                  <Facebook size={16} />
                </div>
                <h2 className="text-[15px] font-semibold text-[#172033]">
                  Facebook Pages ({facebookAccounts.length})
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  facebookAccounts.length > 0
                    ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                    : 'border-[#E5EAF0] bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                {facebookAccounts.length > 0 ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                {facebookAccounts.length > 0 ? 'Connected' : 'Not Connected'}
              </span>
            </div>

            {facebookAccounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] p-5 text-center">
                <p className="text-xs text-[#64748B]">
                  No Facebook Pages connected yet. Authorize a Meta account to import your Pages.
                </p>
                <button
                  type="button"
                  onClick={handleConnectMeta}
                  disabled={connecting}
                  className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#1877F2] px-3 text-xs font-semibold text-white hover:bg-[#1565d8] disabled:opacity-60"
                >
                  <Plus size={13} />
                  <span>Connect Facebook</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {facebookAccounts.map((acc) => {
                  const badge = getWebhookBadge(acc.webhook_status);
                  const syncedItems = acc.metadata?.synced_items_count;
                  return (
                    <div
                      key={acc.id}
                      className="space-y-3 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/50 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          {acc.profile_picture_url ? (
                            <img
                              src={acc.profile_picture_url}
                              alt={acc.name}
                              className="h-10 w-10 shrink-0 rounded-full border border-[#E5EAF0] object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-sky-100 text-sm font-semibold text-[#1877F2]">
                              {acc.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#172033]">{acc.name}</p>
                            <p className="truncate text-xs text-[#64748B]">
                              {acc.category || 'Business Page'}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                  acc.is_active
                                    ? 'bg-emerald-50 text-[#059669]'
                                    : 'bg-red-50 text-[#DC2626]'
                                }`}
                              >
                                <CheckCircle2 size={10} />
                                {acc.is_active ? 'Connected' : 'Inactive'}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${badge.className}`}
                              >
                                <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                                {badge.label}
                              </span>
                            </div>
                          </div>
                        </div>

                        <a
                          href={`https://facebook.com/${acc.account_id}`}
                          target="_blank"
                          rel="noreferrer"
                          title="Open Facebook Page"
                          className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#E5EAF0] bg-white text-[#64748B] hover:text-[#172033]"
                        >
                          <ExternalLink size={13} />
                        </a>
                      </div>

                      {acc.webhook_subscription_error && (
                        <div className="flex items-start gap-1.5 rounded-lg border border-red-200 bg-red-50 p-2.5 text-[11px] text-[#DC2626]">
                          <AlertTriangle size={13} className="mt-0.5 shrink-0" />
                          <span className="line-clamp-2">{acc.webhook_subscription_error}</span>
                        </div>
                      )}

                      <div className="grid grid-cols-2 gap-3 border-t border-[#E5EAF0] pt-3 text-xs sm:grid-cols-4">
                        <div>
                          <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
                            <Users size={11} />
                            <span>Followers</span>
                          </div>
                          <div className="mt-0.5 font-semibold text-[#172033] tabular-nums">
                            {acc.followers_count.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#64748B]">Page ID</div>
                          <div className="mt-0.5 truncate font-mono text-[11px] font-medium text-[#172033]">
                            {acc.account_id}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#64748B]">Last Sync</div>
                          <div className="mt-0.5 text-[11px] font-medium text-[#172033]">
                            {acc.last_synced_at
                              ? new Date(acc.last_synced_at).toLocaleString([], {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Pending'}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#64748B]">Synced Items</div>
                          <div className="mt-0.5 text-[11px] font-medium text-[#172033] tabular-nums">
                            {syncedItems !== undefined ? syncedItems : '—'}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-3 gap-2 border-t border-[#E5EAF0] pt-3">
                        <button
                          type="button"
                          onClick={() => void handleCheckHealth(acc)}
                          disabled={checkingHealthId === acc.id}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
                        >
                          <Key size={12} className={checkingHealthId === acc.id ? 'animate-spin' : ''} />
                          <span>Check Token</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => void handleRetryWebhook(acc)}
                          disabled={retryingWebhookId === acc.id}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs font-medium text-[#1877F2] hover:bg-[#F8FAFC] disabled:opacity-50"
                        >
                          <RefreshCw
                            size={12}
                            className={retryingWebhookId === acc.id ? 'animate-spin' : ''}
                          />
                          <span>Retry Webhook</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDisconnectModalAccount(acc)}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs font-medium text-[#DC2626] hover:bg-red-50"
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
          </section>

          {/* Instagram Professional Accounts Section */}
          <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-4">
            <div className="flex items-center justify-between gap-3">
              <div className="flex items-center gap-2.5">
                <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-[#E4405F] text-white">
                  <Instagram size={16} />
                </div>
                <h2 className="text-[15px] font-semibold text-[#172033]">
                  Instagram Professional Accounts ({instagramAccounts.length})
                </h2>
              </div>
              <span
                className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                  instagramAccounts.length > 0
                    ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                    : 'border-[#E5EAF0] bg-[#F8FAFC] text-[#64748B]'
                }`}
              >
                {instagramAccounts.length > 0 ? <CheckCircle2 size={11} /> : <Clock size={11} />}
                {instagramAccounts.length > 0 ? 'Connected' : 'Not Connected'}
              </span>
            </div>

            {instagramAccounts.length === 0 ? (
              <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] p-5 text-center">
                <p className="text-xs text-[#64748B]">
                  Connect your Instagram Business or Creator account linked to your Facebook Page in
                  Meta Accounts Center.
                </p>
                <button
                  type="button"
                  onClick={handleConnectMeta}
                  disabled={connecting}
                  className="mt-3 inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#E4405F] px-3 text-xs font-semibold text-white hover:bg-[#cf3350] disabled:opacity-60"
                >
                  <Instagram size={13} />
                  <span>Connect Instagram</span>
                </button>
              </div>
            ) : (
              <div className="space-y-3">
                {instagramAccounts.map((acc) => {
                  const accountType = acc.metadata?.account_type || 'Professional';
                  return (
                    <div
                      key={acc.id}
                      className="space-y-3 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/50 p-4"
                    >
                      <div className="flex items-start justify-between gap-3">
                        <div className="flex min-w-0 items-start gap-3">
                          {acc.profile_picture_url ? (
                            <img
                              src={acc.profile_picture_url}
                              alt={acc.name}
                              className="h-10 w-10 shrink-0 rounded-full border border-[#E5EAF0] object-cover"
                            />
                          ) : (
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-100 text-sm font-semibold text-[#059669]">
                              {acc.name.charAt(0).toUpperCase()}
                            </div>
                          )}
                          <div className="min-w-0">
                            <p className="truncate text-sm font-semibold text-[#172033]">{acc.name}</p>
                            <p className="truncate text-xs text-[#64748B]">
                              @{acc.username || 'instagram_account'}
                            </p>
                            <div className="mt-1.5 flex flex-wrap items-center gap-1.5">
                              <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium capitalize text-[#059669]">
                                {accountType}
                              </span>
                              <span
                                className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                                  acc.is_active
                                    ? 'bg-emerald-50 text-[#059669]'
                                    : 'bg-red-50 text-[#DC2626]'
                                }`}
                              >
                                <CheckCircle2 size={10} />
                                {acc.is_active ? 'Connected' : 'Inactive'}
                              </span>
                            </div>
                          </div>
                        </div>

                        {acc.username && (
                          <a
                            href={`https://instagram.com/${acc.username}`}
                            target="_blank"
                            rel="noreferrer"
                            title="Open Instagram Profile"
                            className="grid h-8 w-8 shrink-0 place-items-center rounded-lg border border-[#E5EAF0] bg-white text-[#64748B] hover:text-[#172033]"
                          >
                            <ExternalLink size={13} />
                          </a>
                        )}
                      </div>

                      <div className="grid grid-cols-3 gap-3 border-t border-[#E5EAF0] pt-3 text-xs">
                        <div>
                          <div className="flex items-center gap-1 text-[11px] text-[#64748B]">
                            <Users size={11} />
                            <span>Followers</span>
                          </div>
                          <div className="mt-0.5 font-semibold text-[#172033] tabular-nums">
                            {acc.followers_count.toLocaleString()}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#64748B]">IG User ID</div>
                          <div className="mt-0.5 truncate font-mono text-[11px] font-medium text-[#172033]">
                            {acc.account_id}
                          </div>
                        </div>
                        <div>
                          <div className="text-[11px] text-[#64748B]">Last Sync</div>
                          <div className="mt-0.5 text-[11px] font-medium text-[#172033]">
                            {acc.last_synced_at
                              ? new Date(acc.last_synced_at).toLocaleString([], {
                                  month: 'short',
                                  day: 'numeric',
                                  hour: '2-digit',
                                  minute: '2-digit',
                                })
                              : 'Pending'}
                          </div>
                        </div>
                      </div>

                      <div className="grid grid-cols-2 gap-2 border-t border-[#E5EAF0] pt-3">
                        <button
                          type="button"
                          onClick={() => void handleCheckHealth(acc)}
                          disabled={checkingHealthId === acc.id}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
                        >
                          <Eye
                            size={12}
                            className={checkingHealthId === acc.id ? 'animate-pulse' : ''}
                          />
                          <span>Check Profile</span>
                        </button>
                        <button
                          type="button"
                          onClick={() => setDisconnectModalAccount(acc)}
                          className="inline-flex h-8 items-center justify-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#DC2626] hover:bg-red-50"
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
          </section>
        </div>
      )}

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#172033]">Social Integrations Help</h3>
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F8FAFC]"
              >
                <X size={16} />
              </button>
            </div>
            <ul className="list-disc space-y-2 pl-4 text-xs leading-relaxed text-[#64748B]">
              <li>
                <strong className="text-[#172033]">Facebook &amp; Instagram:</strong> Instagram
                Business/Creator accounts must be linked to a Facebook Page in Meta Accounts Center.
              </li>
              <li>
                <strong className="text-[#172033]">TikTok Sandbox:</strong> Direct Post is limited
                to private test posts until TikTok approves your app for Production.
              </li>
              <li>
                <strong className="text-[#172033]">Snapchat:</strong> Ads API and Lead Ad webhooks
                are supported; public profile publishing requires Snapchat approval.
              </li>
            </ul>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="h-8 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white"
              >
                Got it
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Disconnect Confirmation Modal */}
      {disconnectModalAccount && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <h3 className="text-[15px] font-semibold text-[#172033]">Disconnect Account?</h3>
            <p className="text-xs leading-relaxed text-[#64748B]">
              Are you sure you want to disconnect{' '}
              <strong className="text-[#172033]">{disconnectModalAccount.name}</strong>? Scheduled
              posts for this account will be suspended.
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDisconnectModalAccount(null)}
                className="h-8 rounded-lg border border-[#E5EAF0] px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={isDisconnecting}
                onClick={handleDisconnect}
                className="h-8 rounded-lg bg-[#DC2626] px-3.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDisconnecting ? 'Disconnecting…' : 'Yes, Disconnect'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Page Selection Modal */}
      {isSelectModalOpen && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="flex max-h-[90vh] w-full max-w-lg flex-col overflow-hidden rounded-xl border border-[#E5EAF0] bg-white shadow-xl">
            <div className="flex items-start justify-between border-b border-[#E5EAF0] bg-[#F8FAFC] p-5">
              <div className="flex items-start gap-3">
                <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-[#1877F2] text-white">
                  <Layers size={18} />
                </div>
                <div>
                  <h3 className="text-[15px] font-semibold text-[#172033]">
                    Select Facebook Pages &amp; Instagram Accounts
                  </h3>
                  <p className="mt-0.5 text-xs text-[#64748B]">
                    Choose which Facebook Pages and linked Instagram accounts you want to connect.
                  </p>
                </div>
              </div>
              <button
                type="button"
                onClick={handleCancelPageSelection}
                className="rounded-lg p-1 text-[#64748B] hover:text-[#172033]"
              >
                <X size={18} />
              </button>
            </div>

            <div className="flex-1 space-y-3 overflow-y-auto p-5">
              {loadingPending ? (
                <div className="flex flex-col items-center justify-center gap-2 py-12 text-[#64748B]">
                  <Loader2 size={24} className="animate-spin text-[#059669]" />
                  <p className="text-xs font-medium">
                    Discovering your Facebook Pages &amp; Instagram accounts…
                  </p>
                </div>
              ) : pendingPages.length === 0 ? (
                <div className="space-y-2 py-8 text-center text-[#64748B]">
                  <AlertTriangle size={28} className="mx-auto text-[#D97706]" />
                  <p className="text-xs font-semibold">No Facebook Pages found in this session.</p>
                </div>
              ) : (
                <>
                  <div className="flex items-center justify-between pb-1 text-xs">
                    <span className="font-medium text-[#64748B]">
                      Found {pendingPages.length} Facebook Page{pendingPages.length > 1 ? 's' : ''}
                    </span>
                    <button
                      type="button"
                      onClick={handleSelectAllPages}
                      className="text-xs font-semibold text-[#059669] hover:underline"
                    >
                      {selectedPageIds.length === pendingPages.length ? 'Deselect All' : 'Select All'}
                    </button>
                  </div>

                  <div className="space-y-2.5">
                    {pendingPages.map((page) => {
                      const isSelected = selectedPageIds.includes(page.id);
                      return (
                        <div
                          key={page.id}
                          onClick={() => togglePageSelection(page.id)}
                          className={`cursor-pointer select-none rounded-xl border p-3.5 transition-all ${
                            isSelected
                              ? 'border-[#059669] bg-emerald-50/30 shadow-2xs'
                              : 'border-[#E5EAF0] bg-white hover:border-slate-300'
                          }`}
                        >
                          <div className="flex items-start gap-3">
                            <div className="pt-0.5">
                              {isSelected ? (
                                <CheckSquare size={18} className="text-[#059669]" />
                              ) : (
                                <Square size={18} className="text-slate-300" />
                              )}
                            </div>
                            <div className="flex h-10 w-10 shrink-0 items-center justify-center overflow-hidden rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]">
                              {page.picture ? (
                                <img
                                  src={page.picture}
                                  alt={page.name}
                                  className="h-full w-full object-cover"
                                />
                              ) : (
                                <Facebook size={20} className="text-[#1877F2]" />
                              )}
                            </div>
                            <div className="min-w-0 flex-1">
                              <div className="flex items-center gap-2">
                                <p className="truncate text-xs font-semibold text-[#172033]">
                                  {page.name}
                                </p>
                                {page.already_connected && (
                                  <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px] font-semibold text-[#64748B]">
                                    Connected
                                  </span>
                                )}
                              </div>
                              <p className="text-[11px] capitalize text-[#64748B]">
                                {page.category || 'Facebook Page'}
                              </p>

                              {page.instagram && (
                                <div className="mt-2 flex items-center gap-2 rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-2">
                                  <div className="flex h-6 w-6 shrink-0 items-center justify-center rounded-md bg-[#E4405F] text-white">
                                    <Instagram size={13} />
                                  </div>
                                  <div className="min-w-0 flex-1">
                                    <p className="truncate text-[11px] font-semibold text-[#172033]">
                                      @{page.instagram.username || page.instagram.name}
                                    </p>
                                    <p className="text-[10px] text-[#64748B]">
                                      Linked Instagram ({page.instagram.followers.toLocaleString()}{' '}
                                      followers)
                                    </p>
                                  </div>
                                </div>
                              )}
                            </div>
                          </div>
                        </div>
                      );
                    })}
                  </div>
                </>
              )}
            </div>

            <div className="flex items-center justify-between border-t border-[#E5EAF0] bg-[#F8FAFC] p-4">
              <span className="text-xs text-[#64748B]">
                {selectedPageIds.length} of {pendingPages.length} selected
              </span>
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleCancelPageSelection}
                  className="h-8 rounded-lg px-3 text-xs font-medium text-[#64748B] hover:bg-slate-200/60"
                >
                  Cancel
                </button>
                <button
                  type="button"
                  disabled={isConfirmingPages || selectedPageIds.length === 0}
                  onClick={handleConfirmPageSelection}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  {isConfirmingPages ? (
                    <>
                      <Loader2 size={13} className="animate-spin" />
                      <span>Connecting…</span>
                    </>
                  ) : (
                    <span>Connect Selected ({selectedPageIds.length})</span>
                  )}
                </button>
              </div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}

function StatCard({
  icon: Icon,
  iconTone,
  value,
  label,
}: {
  icon: any;
  iconTone: string;
  value: number;
  label: string;
}) {
  return (
    <div className="flex items-center gap-3.5 rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs">
      <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${iconTone}`}>
        <Icon size={18} />
      </div>
      <div className="min-w-0">
        <div className="text-xl font-semibold leading-tight text-[#172033] tabular-nums">
          {value}
        </div>
        <div className="mt-0.5 truncate text-xs font-medium text-[#64748B]">{label}</div>
      </div>
    </div>
  );
}
