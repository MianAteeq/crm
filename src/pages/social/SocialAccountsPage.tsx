import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CheckCircle2,
  CheckSquare,
  Facebook,
  Instagram,
  Layers,
  LayoutGrid,
  Link2,
  List,
  Loader2,
  MoreVertical,
  Plus,
  RefreshCw,
  Search,
  Square,
  Trash2,
  X,
} from 'lucide-react';
import { toast } from '../../components/ui/Toast';
import { apiClient } from '../../services/apiClient';
import { socialPlannerApi } from '../../services/socialPlannerApi';
import { tiktokBusinessApi } from '../../services/tiktokBusinessApi';
import { SocialAccount } from '../../types/socialPlanner';
import { useI18n } from '../../i18n';

interface UnifiedAccountCard {
  uid: string;
  platform: 'facebook' | 'instagram' | 'tiktok_business' | 'snapchat';
  platformLabel: string;
  name: string;
  handle: string;
  avatarUrl?: string | null;
  active: boolean;
  statusLabel: string;
  rawId: number;
  metaAccount?: SocialAccount;
}

function TikTokGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`fill-current ${className}`} aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.4a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3 15.68 6.34 6.34 0 0 0 9.34 22a6.34 6.34 0 0 0 6.34-6.34V8.73a8.18 8.18 0 0 0 4.77 1.52V6.79c-.29 0-.58-.03-.86-.1z" />
    </svg>
  );
}

function SnapchatGlyph({ className = 'h-4 w-4' }: { className?: string }) {
  return (
    <svg viewBox="0 0 24 24" className={`fill-current ${className}`} aria-hidden="true">
      <path d="M12 2.5c-3.1 0-5.4 2.2-5.4 5.3 0 .8.1 1.6.2 2.3-.5.2-1.1.1-1.5-.2-.3-.2-.7-.1-.9.2-.2.3-.1.7.2.9.6.4 1.3.6 2 .6-.3.9-.9 1.7-1.9 2.2-.3.2-.5.5-.4.8.1.3.4.6.8.6.5.1 1 .3 1.3.7.2.3.5.4.9.3.4-.1.9-.2 1.4 0 .9.5 2 .9 3.3.9s2.4-.4 3.3-.9c.5-.2 1-.1 1.4 0 .4.1.7 0 .9-.3.3-.4.8-.6 1.3-.7.4 0 .7-.3.8-.6.1-.3-.1-.6-.4-.8-1-.5-1.6-1.3-1.9-2.2.7 0 1.4-.2 2-.6.3-.2.4-.6.2-.9-.2-.3-.6-.4-.9-.2-.4.3-1 .4-1.5.2.1-.7.2-1.5.2-2.3C17.4 4.7 15.1 2.5 12 2.5z" />
    </svg>
  );
}

function PlatformBadge({ platform }: { platform: UnifiedAccountCard['platform'] }) {
  if (platform === 'facebook') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#1877F2] text-white">
        <Facebook size={19} />
      </div>
    );
  }
  if (platform === 'instagram') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-gradient-to-tr from-[#F58529] via-[#DD2A7B] to-[#8134AF] text-white">
        <Instagram size={19} />
      </div>
    );
  }
  if (platform === 'tiktok_business') {
    return (
      <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#172033] text-white">
        <TikTokGlyph className="h-5 w-5" />
      </div>
    );
  }
  return (
    <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-xl bg-[#FFFC00] text-[#172033] border border-[#E5EAF0]">
      <SnapchatGlyph className="h-5 w-5" />
    </div>
  );
}

export default function SocialAccountsPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [metaAccounts, setMetaAccounts] = useState<SocialAccount[]>([]);
  const [tiktokAccounts, setTiktokAccounts] = useState<any[]>([]);
  const [snapchatAccounts, setSnapchatAccounts] = useState<any[]>([]);
  const [tiktokEnabled, setTiktokEnabled] = useState(true);
  const [snapchatEnabled, setSnapchatEnabled] = useState(true);

  const [loading, setLoading] = useState(true);
  const [busyUid, setBusyUid] = useState<string | null>(null);
  const [connectingPlatform, setConnectingPlatform] = useState<string | null>(null);

  const [search, setSearch] = useState('');
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');
  const [openMenuUid, setOpenMenuUid] = useState<string | null>(null);
  const menuContainerRef = useRef<HTMLDivElement>(null);
  const availableSectionRef = useRef<HTMLElement>(null);

  const [disconnectTarget, setDisconnectTarget] = useState<UnifiedAccountCard | null>(null);
  const [isDisconnecting, setIsDisconnecting] = useState(false);

  // Meta Page Selection Modal State
  const [pendingToken, setPendingToken] = useState<string | null>(null);
  const [pendingPages, setPendingPages] = useState<any[]>([]);
  const [isSelectModalOpen, setIsSelectModalOpen] = useState(false);
  const [loadingPending, setLoadingPending] = useState(false);
  const [selectedPageIds, setSelectedPageIds] = useState<string[]>([]);
  const [isConfirmingPages, setIsConfirmingPages] = useState(false);

  const fetchAllAccounts = async () => {
    setLoading(true);
    try {
      const [metaRes, ttRes, snapRes] = await Promise.all([
        socialPlannerApi.getAccounts().catch(() => null),
        tiktokBusinessApi.getStatus().catch(() => null),
        apiClient
          .get('/v1/social/snapchat', {
            headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' },
          })
          .catch(() => null),
      ]);

      if (metaRes?.success && Array.isArray(metaRes.data)) {
        setMetaAccounts(metaRes.data);
      }
      if (ttRes) {
        setTiktokEnabled(Boolean(ttRes.accounts_oauth_enabled ?? ttRes.configured ?? true));
        setTiktokAccounts(Array.isArray(ttRes.accounts_api?.accounts) ? ttRes.accounts_api.accounts : []);
      }
      if (snapRes?.data) {
        setSnapchatEnabled(Boolean(snapRes.data.enabled));
        setSnapchatAccounts(Array.isArray(snapRes.data.accounts) ? snapRes.data.accounts : []);
      }
    } catch {
      toast.error('Failed to load connected social accounts.');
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
      toast.error(err.response?.data?.message || 'Failed to load discovered Facebook Pages.');
      setIsSelectModalOpen(false);
      window.history.replaceState({}, document.title, window.location.pathname);
    } finally {
      setLoadingPending(false);
    }
  };

  useEffect(() => {
    void fetchAllAccounts();

    const url = new URL(window.location.href);
    const params = url.searchParams;

    // Meta OAuth callbacks
    if (params.get('select_pages') === '1' && params.get('token')) {
      const token = params.get('token')!;
      setPendingToken(token);
      setIsSelectModalOpen(true);
      void loadPendingPages(token);
      return;
    }
    if (params.get('oauth') === 'success' || params.has('connected')) {
      const count = params.get('connected');
      toast.success(
        count ? `Successfully connected ${count} social account(s)!` : 'Successfully connected Meta account!',
      );
      window.history.replaceState({}, document.title, window.location.pathname);
      void fetchAllAccounts();
      return;
    }
    if (params.get('oauth') === 'error' || params.has('error')) {
      toast.error(params.get('message') || params.get('error') || 'Failed to complete Meta authorization.');
      window.history.replaceState({}, document.title, window.location.pathname);
      return;
    }

    // Snapchat OAuth callback
    const snapResult = params.get('snapchat');
    if (snapResult) {
      url.searchParams.delete('snapchat');
      window.history.replaceState(window.history.state, '', url);
      if (snapResult === 'connected') toast.success('Snapchat account connected.');
      else if (snapResult === 'denied') toast.error('Snapchat authorization was declined.');
      else toast.error('Snapchat connection failed.');
      void fetchAllAccounts();
      return;
    }

    // TikTok Business OAuth callback
    const ttResult = params.get('tiktok_business');
    if (ttResult) {
      url.searchParams.delete('tiktok_business');
      const receipt = new URLSearchParams(url.hash.slice(1)).get('tt_biz_receipt');
      if (receipt) url.hash = '';
      window.history.replaceState(window.history.state, '', url);

      if (ttResult === 'confirm_accounts' && receipt) {
        void tiktokBusinessApi
          .confirmAccountsOAuth(receipt)
          .then(() => {
            toast.success('TikTok Business Account connected.');
            return fetchAllAccounts();
          })
          .catch((e: any) => toast.error(e?.response?.data?.message || 'TikTok Business connection failed.'));
      } else if (ttResult === 'confirm_advertiser' && receipt) {
        void tiktokBusinessApi
          .confirmAdvertiserOAuth(receipt)
          .then(() => {
            toast.success('TikTok Advertiser authorized.');
            return fetchAllAccounts();
          })
          .catch((e: any) => toast.error(e?.response?.data?.message || 'TikTok Advertiser connection failed.'));
      } else if (ttResult === 'denied') {
        toast.error('TikTok Business authorization was declined.');
      }
    }
  }, []);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (menuContainerRef.current && !menuContainerRef.current.contains(e.target as Node)) {
        setOpenMenuUid(null);
      }
    };
    if (openMenuUid) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [openMenuUid]);

  const unifiedAccounts = useMemo<UnifiedAccountCard[]>(() => {
    const list: UnifiedAccountCard[] = [];

    for (const acc of snapchatAccounts) {
      const expired = acc.expires_at ? Date.parse(acc.expires_at) <= Date.now() : false;
      const isOk = acc.status === 'connected' && !expired;
      list.push({
        uid: `snap-${acc.id}`,
        platform: 'snapchat',
        platformLabel: tr('Snapchat', 'سناب شات'),
        name: acc.name || tr('Snapchat', 'سناب شات'),
        handle: acc.organization_name || acc.account_id || tr('Snapchat Business', 'سناب شات للأعمال'),
        active: isOk,
        statusLabel: isOk ? tr('Connected', 'متصل') : expired ? tr('Expired', 'منتهي الصلاحية') : tr('Needs attention', 'يحتاج متابعة'),
        rawId: acc.id,
      });
    }

    for (const acc of tiktokAccounts) {
      const expired = acc.expires_at ? Date.parse(acc.expires_at) <= Date.now() : false;
      const isOk = acc.status === 'connected' && !expired;
      list.push({
        uid: `tt-${acc.id}`,
        platform: 'tiktok_business',
        platformLabel: tr('TikTok business account', 'حساب تيك توك للأعمال'),
        name: acc.name || tr('TikTok business account', 'حساب تيك توك للأعمال'),
        handle: acc.username ? `@${acc.username}` : acc.account_id,
        avatarUrl: acc.avatar_url,
        active: isOk,
        statusLabel: isOk ? tr('Connected', 'متصل') : expired ? tr('Expired', 'منتهي الصلاحية') : tr('Needs attention', 'يحتاج متابعة'),
        rawId: acc.id,
      });
    }

    for (const acc of metaAccounts) {
      const expired = acc.token_expires_at ? Date.parse(acc.token_expires_at) <= Date.now() : false;
      const isOk = Boolean(acc.is_active) && !expired;
      list.push({
        uid: `meta-${acc.id}`,
        platform: acc.platform === 'instagram' ? 'instagram' : 'facebook',
        platformLabel: acc.platform === 'instagram' ? tr('Instagram Professional', 'إنستغرام الاحترافي') : tr('Facebook Page', 'صفحة فيسبوك'),
        name: acc.name,
        handle: acc.username ? `@${acc.username}` : acc.category || acc.name,
        avatarUrl: acc.profile_picture_url,
        active: isOk,
        statusLabel: isOk ? tr('Connected', 'متصل') : expired ? tr('Expired', 'منتهي الصلاحية') : tr('Inactive', 'غير نشط'),
        rawId: acc.id,
        metaAccount: acc,
      });
    }

    return list;
  }, [snapchatAccounts, tiktokAccounts, metaAccounts, isRtl]);

  const filteredAccounts = useMemo(() => {
    const q = search.trim().toLowerCase();
    if (!q) return unifiedAccounts;
    return unifiedAccounts.filter(
      (a) =>
        a.platformLabel.toLowerCase().includes(q) ||
        a.name.toLowerCase().includes(q) ||
        a.handle.toLowerCase().includes(q),
    );
  }, [unifiedAccounts, search]);

  const activeCount = useMemo(
    () => unifiedAccounts.filter((a) => a.active).length,
    [unifiedAccounts],
  );

  const handleConnectPlatform = async (platform: 'facebook' | 'instagram' | 'tiktok_business' | 'snapchat') => {
    setConnectingPlatform(platform);
    try {
      if (platform === 'facebook' || platform === 'instagram') {
        const res = await socialPlannerApi.getConnectUrl(undefined, window.location.origin);
        if (res.success && res.data?.auth_url) {
          window.location.href = res.data.auth_url;
          return;
        }
        toast.error('Could not initiate Meta OAuth flow.');
      } else if (platform === 'tiktok_business') {
        const res = await tiktokBusinessApi.startAccountsOAuth();
        if (res?.url) {
          window.location.assign(res.url);
          return;
        }
        toast.error('Could not initiate TikTok Business OAuth.');
      } else if (platform === 'snapchat') {
        const res = await apiClient.post('/v1/social/snapchat/connect');
        if (res.data?.url) {
          window.location.assign(res.data.url);
          return;
        }
        toast.error('Could not initiate Snapchat OAuth.');
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not start connection flow.');
    } finally {
      setConnectingPlatform(null);
    }
  };

  const handleRefreshCard = async (card: UnifiedAccountCard) => {
    setOpenMenuUid(null);
    setBusyUid(card.uid);
    try {
      if (card.platform === 'facebook' || card.platform === 'instagram') {
        await socialPlannerApi.checkAccountHealth(card.rawId);
        toast.success(`${card.name} connection verified.`);
      } else if (card.platform === 'tiktok_business') {
        await tiktokBusinessApi.refreshConnection(card.rawId);
        toast.success(`${card.name} refreshed.`);
      } else if (card.platform === 'snapchat') {
        await apiClient.post(`/v1/social/snapchat/${card.rawId}/refresh`);
        toast.success(`${card.name} refreshed.`);
      }
      await fetchAllAccounts();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || `Failed to refresh ${card.name}.`);
    } finally {
      setBusyUid(null);
    }
  };

  const handleConfirmDisconnect = async () => {
    if (!disconnectTarget) return;
    setIsDisconnecting(true);
    try {
      if (disconnectTarget.platform === 'facebook' || disconnectTarget.platform === 'instagram') {
        await socialPlannerApi.disconnectAccount(disconnectTarget.rawId);
      } else if (disconnectTarget.platform === 'tiktok_business') {
        await tiktokBusinessApi.disconnect(disconnectTarget.rawId);
      } else if (disconnectTarget.platform === 'snapchat') {
        await apiClient.delete(`/v1/social/snapchat/${disconnectTarget.rawId}`);
      }
      toast.success(`Disconnected ${disconnectTarget.name}.`);
      setDisconnectTarget(null);
      await fetchAllAccounts();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Failed to disconnect account.');
    } finally {
      setIsDisconnecting(false);
    }
  };

  const togglePageSelection = (pageId: string) => {
    setSelectedPageIds((prev) =>
      prev.includes(pageId) ? prev.filter((id) => id !== pageId) : [...prev, pageId],
    );
  };

  const handleSelectAllPages = () => {
    if (selectedPageIds.length === pendingPages.length) setSelectedPageIds([]);
    else setSelectedPageIds(pendingPages.map((p) => p.id));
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
        window.history.replaceState({}, document.title, window.location.pathname);
        await fetchAllAccounts();
      }
    } catch (err: any) {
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

  const availablePlatforms = [
    { id: 'facebook' as const, label: tr('Facebook Page', 'صفحة فيسبوك'), enabled: true },
    { id: 'instagram' as const, label: tr('Instagram Professional', 'إنستغرام الاحترافي'), enabled: true },
    { id: 'tiktok_business' as const, label: tr('TikTok business account', 'حساب تيك توك للأعمال'), enabled: tiktokEnabled },
    { id: 'snapchat' as const, label: tr('Snapchat', 'سناب شات'), enabled: snapchatEnabled },
  ];

  return (
    <div className="mx-auto max-w-6xl space-y-5 pb-12" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <header className="flex flex-col justify-between gap-4 sm:flex-row sm:items-center">
        <div className="flex items-start gap-3">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
            <Link2 size={18} />
          </div>
          <div>
            <h1 className="text-xl font-semibold tracking-tight text-[#172033]">
              {tr('Connected social accounts', 'حسابات التواصل المرتبطة')}
            </h1>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {tr(
                'Manage and connect your social media accounts to enable publishing, automation, and analytics.',
                'أدر واربط حسابات التواصل الاجتماعي لتفعيل النشر والأتمتة والتحليلات.',
              )}
            </p>
          </div>
        </div>

        <button
          type="button"
          onClick={() => availableSectionRef.current?.scrollIntoView({ behavior: 'smooth' })}
          className="inline-flex h-9 shrink-0 items-center gap-1.5 rounded-lg bg-[#059669] px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700"
        >
          <Plus size={14} />
          <span>{tr('Connect account', 'ربط حساب')}</span>
        </button>
      </header>

      {/* Summary Statistics (3 Cards) */}
      <section className="grid grid-cols-1 gap-3.5 sm:grid-cols-3">
        <div className="flex items-center gap-3.5 rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
            <Link2 size={17} />
          </div>
          <div>
            <div className="text-xl font-semibold leading-tight text-[#172033] tabular-nums">
              {unifiedAccounts.length}
            </div>
            <div className="text-xs font-medium text-[#64748B]">{tr('Connected accounts', 'الحسابات المرتبطة')}</div>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
            <CheckCircle2 size={17} />
          </div>
          <div>
            <div className="text-xl font-semibold leading-tight text-[#172033] tabular-nums">
              {activeCount}
            </div>
            <div className="text-xs font-medium text-[#64748B]">{tr('Active', 'نشطة')}</div>
          </div>
        </div>

        <div className="flex items-center gap-3.5 rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs">
          <div className="flex h-10 w-10 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#64748B]">
            <Layers size={17} />
          </div>
          <div>
            <div className="text-xl font-semibold leading-tight text-[#172033] tabular-nums">
              {availablePlatforms.filter((p) => p.enabled).length}
            </div>
            <div className="text-xs font-medium text-[#64748B]">{tr('Platforms available', 'المنصات المتاحة')}</div>
          </div>
        </div>
      </section>

      {/* Connected Accounts Section */}
      <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-4">
        <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-center">
          <div className="flex items-center gap-2.5">
            <div className="flex h-7 w-7 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
              <Link2 size={14} />
            </div>
            <h2 className="text-sm font-semibold text-[#172033]">{tr('Connected accounts', 'الحسابات المرتبطة')}</h2>
          </div>

          <div className="flex items-center gap-2">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-2.5 top-2.5 text-[#64748B]" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('Search accounts…', 'البحث عن حساب…')}
                className="h-8 w-52 rounded-lg border border-[#E5EAF0] bg-white pl-8 pr-2.5 text-xs text-[#172033] outline-none focus:border-[#059669]"
              />
            </div>

            <div className="inline-flex rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-0.5">
              <button
                type="button"
                onClick={() => setViewMode('grid')}
                title={tr('Grid view', 'عرض شبكي')}
                className={`rounded-md p-1.5 transition ${
                  viewMode === 'grid' ? 'bg-emerald-50 text-[#059669]' : 'text-[#64748B] hover:text-[#172033]'
                }`}
              >
                <LayoutGrid size={14} />
              </button>
              <button
                type="button"
                onClick={() => setViewMode('list')}
                title={tr('List view', 'عرض كقائمة')}
                className={`rounded-md p-1.5 transition ${
                  viewMode === 'list' ? 'bg-emerald-50 text-[#059669]' : 'text-[#64748B] hover:text-[#172033]'
                }`}
              >
                <List size={14} />
              </button>
            </div>
          </div>
        </div>

        {loading ? (
          <div className="flex items-center justify-center py-10 text-xs text-[#64748B]">
            <Loader2 size={16} className="mr-2 animate-spin text-[#059669]" />
            {tr('Loading connected accounts…', 'جاري تحميل الحسابات المرتبطة…')}
          </div>
        ) : filteredAccounts.length === 0 ? (
          <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] py-10 text-center">
            <p className="text-xs font-medium text-[#64748B]">
              {unifiedAccounts.length === 0
                ? tr('No social accounts connected yet. Choose a platform below to connect your first account.', 'لا توجد حسابات تواصل مرتبطة بعد. اختر منصة أدناه لربط حسابك الأول.')
                : tr('No connected accounts match your search.', 'لا توجد حسابات مرتبطة تطابق بحثك.')}
            </p>
          </div>
        ) : (
          <div
            ref={menuContainerRef}
            className={viewMode === 'grid' ? 'grid grid-cols-1 gap-3 md:grid-cols-2' : 'space-y-2.5'}
          >
            {filteredAccounts.map((card) => {
              const isBusy = busyUid === card.uid;
              const menuOpen = openMenuUid === card.uid;
              return (
                <div
                  key={card.uid}
                  className="relative flex items-center justify-between gap-3 rounded-xl border border-[#E5EAF0] bg-white p-3.5 transition hover:border-slate-300"
                >
                  <div className="flex min-w-0 items-center gap-3">
                    <PlatformBadge platform={card.platform} />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-semibold text-[#172033]">
                        {card.platformLabel}
                      </p>
                      <p className="truncate text-xs text-[#64748B]">
                        {card.name !== card.platformLabel && card.handle !== card.name
                          ? `${card.name} · ${card.handle}`
                          : card.handle || card.name}
                      </p>
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-2">
                    <span
                      className={`inline-flex items-center gap-1 rounded-full px-2.5 py-0.5 text-[11px] font-semibold ${
                        card.active
                          ? 'bg-emerald-50 text-[#059669]'
                          : 'bg-amber-50 text-[#D97706]'
                      }`}
                    >
                      {card.active && <CheckCircle2 size={11} />}
                      <span>{card.statusLabel}</span>
                    </span>

                    <div className="relative">
                      <button
                        type="button"
                        disabled={isBusy}
                        onClick={() => setOpenMenuUid(menuOpen ? null : card.uid)}
                        className="grid h-7 w-7 place-items-center rounded-lg text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033] disabled:opacity-45"
                        title="Account actions"
                      >
                        {isBusy ? (
                          <Loader2 size={14} className="animate-spin text-[#059669]" />
                        ) : (
                          <MoreVertical size={15} />
                        )}
                      </button>

                      {menuOpen && (
                        <div className="absolute right-0 z-20 mt-1 w-40 rounded-xl border border-[#E5EAF0] bg-white py-1 shadow-lg text-xs">
                          <button
                            type="button"
                            onClick={() => void handleRefreshCard(card)}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#172033] hover:bg-[#F8FAFC]"
                          >
                            <RefreshCw size={12} />
                            <span>{tr('Refresh status', 'تحديث الحالة')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuUid(null);
                              void handleConnectPlatform(card.platform);
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#172033] hover:bg-[#F8FAFC]"
                          >
                            <Link2 size={12} />
                            <span>{tr('Reconnect', 'إعادة الربط')}</span>
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setOpenMenuUid(null);
                              setDisconnectTarget(card);
                            }}
                            className="flex w-full items-center gap-2 px-3 py-2 text-left text-[#DC2626] hover:bg-red-50"
                          >
                            <Trash2 size={12} />
                            <span>{tr('Disconnect', 'إلغاء الربط')}</span>
                          </button>
                        </div>
                      )}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        )}
      </section>

      {/* Available Platforms Section */}
      <section
        ref={availableSectionRef}
        className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-4"
      >
        <div className="flex items-start gap-3">
          <div className="flex h-8 w-8 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[#059669]">
            <Layers size={15} />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#172033]">{tr('Available platforms', 'المنصات المتاحة')}</h2>
            <p className="mt-0.5 text-xs text-[#64748B]">
              {tr('Connect more platforms to manage your presence from one place.', 'اربط المزيد من المنصات لإدارة حضورك من مكان واحد.')}
            </p>
          </div>
        </div>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {availablePlatforms.map((plat) => {
            const isConnecting = connectingPlatform === plat.id;
            return (
              <div
                key={plat.id}
                className="flex flex-col justify-between gap-3 rounded-xl border border-[#E5EAF0] bg-white p-3.5"
              >
                <div className="flex items-center gap-3">
                  <PlatformBadge platform={plat.id} />
                  <span className="text-xs font-semibold text-[#172033]">{plat.label}</span>
                </div>

                <button
                  type="button"
                  disabled={!plat.enabled || isConnecting}
                  onClick={() => void handleConnectPlatform(plat.id)}
                  className="inline-flex h-8 w-full items-center justify-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] transition hover:bg-[#F8FAFC] disabled:cursor-not-allowed disabled:opacity-50"
                >
                  {isConnecting ? (
                    <Loader2 size={12} className="animate-spin text-[#059669]" />
                  ) : (
                    <Link2 size={12} className="text-[#059669]" />
                  )}
                  <span>{plat.enabled ? tr('Connect', 'ربط') : tr('Not configured', 'غير مهيأ')}</span>
                </button>
              </div>
            );
          })}
        </div>
      </section>

      {/* Disconnect Confirmation Modal */}
      {disconnectTarget && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-sm space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <h3 className="text-[15px] font-semibold text-[#172033]">{tr('Disconnect account?', 'إلغاء ربط الحساب؟')}</h3>
            <p className="text-xs leading-relaxed text-[#64748B]">
              {tr('Are you sure you want to disconnect', 'هل أنت متأكد من رغبتك في إلغاء ربط')}{' '}
              <strong className="text-[#172033]">{disconnectTarget.name}</strong>؟{' '}
              {tr('Scheduled posts or automated syncs for this account will stop until reconnected.', 'ستتوقف المنشورات المجدولة والمزامنة التلقائية لهذا الحساب حتى تتم إعادة ربطه.')}
            </p>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                onClick={() => setDisconnectTarget(null)}
                className="h-8 rounded-lg border border-[#E5EAF0] px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC]"
              >
                {tr('Cancel', 'إلغاء')}
              </button>
              <button
                type="button"
                disabled={isDisconnecting}
                onClick={() => void handleConfirmDisconnect()}
                className="h-8 rounded-lg bg-[#DC2626] px-3.5 text-xs font-semibold text-white hover:bg-red-700 disabled:opacity-50"
              >
                {isDisconnecting ? 'Disconnecting…' : 'Yes, Disconnect'}
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Meta Page Selection Modal */}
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
                  onClick={() => void handleConfirmPageSelection()}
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
