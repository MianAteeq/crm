import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import {
  Play,
  RefreshCw,
  Plus,
  CheckCircle2,
  FileText,
  Calendar,
  AlertCircle,
  Search,
  LayoutGrid,
  List,
  Eye,
  Heart,
  MessageCircle,
  Share2,
  X,
  ExternalLink,
  Clock,
  Lock,
  Info,
  Film,
  ChevronLeft,
  ChevronRight,
  Facebook,
  Instagram,
  Edit3,
  Trash2,
  RotateCcw,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { socialPlannerApi } from '../../services/socialPlannerApi';
import { toast } from '../../components/ui/Toast';
import { useI18n } from '../../i18n';

type PlatformKey = 'all' | 'tiktok' | 'facebook' | 'instagram';

interface ConnectedAccountOption {
  key: string;
  id: number;
  platform: 'tiktok' | 'facebook' | 'instagram';
  name: string;
  username: string;
  avatar_url: string | null;
  status: string;
}

interface UnifiedPostItem {
  uid: string;
  id: number | string;
  social_post_id: number | null;
  platform: 'tiktok' | 'facebook' | 'instagram';
  source: 'throbtech' | 'platform_api';
  source_label: string;
  account_key: string;
  account_name: string;
  account_username: string;
  account_avatar: string | null;
  caption: string;
  media_type: 'image' | 'video' | 'text';
  media_url: string | null;
  thumbnail_url: string | null;
  share_url: string | null;
  duration: number | null;
  workflow: string;
  status: 'published' | 'draft' | 'scheduled' | 'failed' | 'processing';
  raw_status: string;
  privacy: string | null;
  platform_post_id: string | null;
  published_at: string | null;
  scheduled_at: string | null;
  api_message: string | null;
  can_edit: boolean;
  can_retry: boolean;
  can_delete: boolean;
  metrics: {
    views: number | null;
    likes: number | null;
    comments: number | null;
    shares: number | null;
  } | null;
  metrics_available: boolean;
  history: Array<{
    timestamp: string | null;
    status: string;
    message: string;
  }>;
}

interface OverviewPayload {
  accounts: ConnectedAccountOption[];
  platform_counts: {
    all: number;
    tiktok: number;
    facebook: number;
    instagram: number;
  };
  summary: {
    total: number;
    published: number;
    drafts: number;
    scheduled: number;
    failed: number;
  };
  platform_status: {
    tiktok?: { available: boolean; sandbox?: boolean; reason: string | null };
    facebook?: { available: boolean; reason: string | null };
    instagram?: { available: boolean; reason: string | null };
  };
  posts: UnifiedPostItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  last_synced_at: string;
}

function TikTokIcon({ size = 14 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" style={{ width: size, height: size }} className="fill-current" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.4a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3 15.68 6.34 6.34 0 0 0 9.34 22a6.34 6.34 0 0 0 6.34-6.34V8.73a8.18 8.18 0 0 0 4.77 1.52V6.79c-.29 0-.58-.03-.86-.1z" />
    </svg>
  );
}

function PlatformBadge({ platform }: { platform: 'tiktok' | 'facebook' | 'instagram' }) {
  if (platform === 'facebook') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 text-[#1877F2] border border-blue-200 px-2 py-0.5 text-[10px] font-semibold">
        <Facebook size={10} /> Facebook
      </span>
    );
  }
  if (platform === 'instagram') {
    return (
      <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 text-[#E4405F] border border-rose-200 px-2 py-0.5 text-[10px] font-semibold">
        <Instagram size={10} /> Instagram
      </span>
    );
  }
  return (
    <span className="inline-flex items-center gap-1 rounded-md bg-slate-900 text-white px-2 py-0.5 text-[10px] font-semibold">
      <TikTokIcon size={10} /> TikTok
    </span>
  );
}

function formatDuration(seconds: number | null): string | null {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.round(seconds);
  return `${String(Math.floor(total / 60)).padStart(2, '0')}:${String(total % 60).padStart(2, '0')}`;
}

function formatDate(iso: string | null, locale?: string): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(locale, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const statusStyles: Record<UnifiedPostItem['status'], { label: string; arLabel: string; cls: string }> = {
  published: { label: 'Published', arLabel: 'منشور', cls: 'bg-emerald-50 text-[#16865C] border-emerald-200' },
  draft: { label: 'Draft', arLabel: 'مسودة', cls: 'bg-amber-50 text-[#B7791F] border-amber-200' },
  scheduled: { label: 'Scheduled', arLabel: 'مجدول', cls: 'bg-blue-50 text-[#1877F2] border-blue-200' },
  processing: { label: 'Processing', arLabel: 'قيد المعالجة', cls: 'bg-slate-100 text-slate-700 border-slate-200' },
  failed: { label: 'Failed', arLabel: 'تعذر النشر', cls: 'bg-rose-50 text-[#DC2626] border-rose-200' },
};

export default function SocialPostsPage() {
  const { isRtl, locale } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const navigate = useNavigate();
  const [data, setData] = useState<OverviewPayload | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busyUid, setBusyUid] = useState<string | null>(null);

  // Filters & View
  const [platform, setPlatform] = useState<PlatformKey>('all');
  const [accountKey, setAccountKey] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'scheduled' | 'failed'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'throbtech' | 'platform_api'>('all');
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d' | '90d'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Drawer
  const [selectedPost, setSelectedPost] = useState<UnifiedPostItem | null>(null);

  const loadOverview = async (targetPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<OverviewPayload>('/v1/social/posts/overview', {
        params: {
          platform,
          account_key: accountKey,
          status: statusFilter,
          source: sourceFilter,
          date_range: dateRange,
          search: search.trim() || undefined,
          page: targetPage,
          per_page: 12,
        },
      });
      setData(res.data);
    } catch (err: any) {
      setError(err?.response?.data?.message || 'Failed to load social media posts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview(page);
  }, [platform, accountKey, statusFilter, sourceFilter, dateRange, page]);

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await apiClient.post('/v1/social/posts/refresh');
      toast.success('Social media posts refreshed.');
      await loadOverview(page);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not refresh posts.');
    } finally {
      setRefreshing(false);
    }
  };

  const handleRetry = async (post: UnifiedPostItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!post.social_post_id) return;
    setBusyUid(post.uid);
    try {
      await socialPlannerApi.publishNow(post.social_post_id);
      toast.success('Retry queued for publication.');
      await loadOverview(page);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Retry failed.');
    } finally {
      setBusyUid(null);
    }
  };

  const handleDelete = async (post: UnifiedPostItem, e?: React.MouseEvent) => {
    e?.stopPropagation();
    if (!post.social_post_id) return;
    setBusyUid(post.uid);
    try {
      await socialPlannerApi.deletePost(post.social_post_id);
      toast.success('Post deleted.');
      if (selectedPost?.uid === post.uid) setSelectedPost(null);
      await loadOverview(page);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not delete post.');
    } finally {
      setBusyUid(null);
    }
  };

  const visibleAccounts = (data?.accounts ?? []).filter((a) => platform === 'all' || a.platform === platform);
  const posts = data?.posts ?? [];
  const meta = data?.meta ?? { current_page: 1, last_page: 1, per_page: 12, total: 0 };

  const activePlatformNotice =
    platform !== 'all' && data?.platform_status?.[platform] && !data.platform_status[platform]?.available
      ? data.platform_status[platform]?.reason
      : null;

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-12" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-[22px] font-bold text-[#172B4D] leading-tight">{tr('Posts', 'المنشورات')}</h1>
          <p className="text-[12px] text-[#64748B]">
            {tr(
              'Manage, review, and analyze all your social media posts across platforms from one place.',
              'أدر وراجع وحلل جميع منشورات التواصل الاجتماعي عبر المنصات من مكان واحد.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5">
          <span className="text-[11px] text-[#64748B] flex items-center gap-1 mr-1">
            <Clock size={12} />
            {tr('Last synced:', 'آخر مزامنة:')} {data?.last_synced_at ? formatDate(data.last_synced_at, locale) : '—'}
          </span>

          <button
            type="button"
            disabled={refreshing || loading}
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAF0] bg-white hover:bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#172B4D] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? tr('Refreshing...', 'جاري التحديث...') : tr('Refresh', 'تحديث')}</span>
          </button>

          <Link
            to="/social-planner/create"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#166534] hover:bg-[#14532d] px-4 py-2 text-xs font-semibold text-white transition-colors shadow-xs"
          >
            <Plus size={14} />
            <span>{tr('Create post', 'إنشاء منشور')}</span>
          </Link>
        </div>
      </div>

      {/* 2. Platform Selection Tabs */}
      <div className="bg-white rounded-[12px] border border-[#E5EAF0] p-2.5 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-1.5">
          {(
            [
              { id: 'all', label: tr('All platforms', 'كل المنصات'), count: data?.platform_counts.all ?? 0 },
              { id: 'tiktok', label: tr('TikTok', 'تيك توك'), count: data?.platform_counts.tiktok ?? 0 },
              { id: 'facebook', label: tr('Facebook', 'فيسبوك'), count: data?.platform_counts.facebook ?? 0 },
              { id: 'instagram', label: tr('Instagram', 'إنستغرام'), count: data?.platform_counts.instagram ?? 0 },
            ] as const
          ).map((tab) => {
            const active = platform === tab.id;
            return (
              <button
                key={tab.id}
                type="button"
                onClick={() => {
                  setPlatform(tab.id);
                  setAccountKey('all');
                  setPage(1);
                }}
                className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg text-xs font-semibold transition-colors cursor-pointer ${
                  active
                    ? 'bg-[#166534] text-white'
                    : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#172B4D] border border-[#E5EAF0]'
                }`}
              >
                {tab.id === 'facebook' && <Facebook size={12} />}
                {tab.id === 'instagram' && <Instagram size={12} />}
                {tab.id === 'tiktok' && <TikTokIcon size={12} />}
                <span>{tab.label}</span>
                <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-white text-[#172B4D]'}`}>
                  {tab.count}
                </span>
              </button>
            );
          })}
        </div>

        <div className="text-[11px] text-[#64748B]">
          {isRtl
            ? `${visibleAccounts.length} حساب مرتبط`
            : `${visibleAccounts.length} connected account${visibleAccounts.length === 1 ? '' : 's'}`}
        </div>
      </div>

      {/* 3. Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        {[
          { label: tr('Total posts', 'إجمالي المنشورات'), val: data?.summary.total ?? 0, sub: tr('In current scope', 'في النطاق الحالي'), icon: Play, box: 'bg-blue-50 text-[#1877F2]' },
          { label: tr('Published', 'منشورة'), val: data?.summary.published ?? 0, sub: tr('Confirmed live', 'منشورة ومؤكدة'), icon: CheckCircle2, box: 'bg-emerald-50 text-[#16865C]' },
          { label: tr('Drafts', 'مسودات'), val: data?.summary.drafts ?? 0, sub: tr('Saved or in inbox', 'محفوظة في المسودات'), icon: FileText, box: 'bg-amber-50 text-[#B7791F]' },
          { label: tr('Scheduled', 'مجدولة'), val: data?.summary.scheduled ?? 0, sub: tr('Planned queue', 'في قائمة الانتظار'), icon: Calendar, box: 'bg-sky-50 text-[#1877F2]' },
          { label: tr('Failed', 'تعذر النشر'), val: data?.summary.failed ?? 0, sub: tr('Needs attention', 'تحتاج متابعة'), icon: AlertCircle, box: 'bg-rose-50 text-[#DC2626]' },
        ].map((card) => {
          const Icon = card.icon;
          return (
            <div key={card.label} className="bg-white rounded-[12px] border border-[#E5EAF0] p-4 flex items-start gap-3">
              <div className={`w-9 h-9 rounded-lg flex items-center justify-center shrink-0 ${card.box}`}>
                <Icon size={16} />
              </div>
              <div>
                <p className="text-[11px] font-medium text-[#64748B]">{card.label}</p>
                <p className="text-xl font-bold text-[#172B4D] mt-0.5">{card.val}</p>
                <p className="text-[10px] text-[#64748B]">{card.sub}</p>
              </div>
            </div>
          );
        })}
      </div>

      {/* Platform API Availability Notice */}
      {activePlatformNotice && (
        <div className="rounded-[12px] border border-[#E5EAF0] bg-white px-4 py-3 flex items-start gap-2.5 text-xs text-[#64748B]">
          <Info size={15} className="text-[#1877F2] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-[#172B4D] capitalize">{platform} API Notice:</span> {activePlatformNotice}
          </div>
        </div>
      )}

      {/* 4. Status Tabs, Filters & Grid */}
      <div className="bg-white rounded-[12px] border border-[#E5EAF0] p-4 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: tr('All posts', 'كل المنشورات'), count: data?.summary.total ?? 0 },
                { id: 'published', label: tr('Published', 'منشورة'), count: data?.summary.published ?? 0 },
                { id: 'draft', label: tr('Drafts', 'مسودات'), count: data?.summary.drafts ?? 0 },
                { id: 'scheduled', label: tr('Scheduled', 'مجدولة'), count: data?.summary.scheduled ?? 0 },
                { id: 'failed', label: tr('Publishing failed', 'تعذر النشر'), count: data?.summary.failed ?? 0 },
              ] as const
            ).map((tab) => {
              const active = statusFilter === tab.id;
              return (
                <button
                  key={tab.id}
                  type="button"
                  onClick={() => {
                    setStatusFilter(tab.id);
                    setPage(1);
                  }}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-full text-xs font-semibold transition-colors cursor-pointer ${
                    active
                      ? 'bg-[#166534] text-white'
                      : 'bg-[#F8FAFC] text-[#64748B] hover:text-[#172B4D] border border-[#E5EAF0]'
                  }`}
                >
                  <span>{tab.label}</span>
                  <span className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${active ? 'bg-white/20 text-white' : 'bg-white text-[#172B4D]'}`}>
                    {tab.count}
                  </span>
                </button>
              );
            })}
          </div>

          <div className="flex items-center gap-1 bg-[#F8FAFC] border border-[#E5EAF0] p-1 rounded-lg">
            <button
              type="button"
              aria-label="Grid view"
              onClick={() => setViewMode('grid')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewMode === 'grid' ? 'bg-[#166534] text-white' : 'text-[#64748B]'}`}
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${viewMode === 'list' ? 'bg-[#166534] text-white' : 'text-[#64748B]'}`}
            >
              <List size={14} />
            </button>
          </div>
        </div>

        {/* Search & Advanced Filters */}
        <form
          onSubmit={(e) => {
            e.preventDefault();
            setPage(1);
            void loadOverview(1);
          }}
          className="grid grid-cols-1 md:grid-cols-12 gap-3"
        >
          <div className="md:col-span-5 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search by caption or post ID…', 'نص المنشور أو معرفه…')}
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg text-[#172B4D] focus:outline-none focus:ring-1 focus:ring-[#166534]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Account filter"
              value={accountKey}
              onChange={(e) => {
                setAccountKey(e.target.value);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg text-[#172B4D] font-medium focus:outline-none focus:ring-1 focus:ring-[#166534]"
            >
              <option value="all">{tr('All connected accounts', 'كل الحسابات المرتبطة')}</option>
              {visibleAccounts.map((acc) => (
                <option key={acc.key} value={acc.key}>
                  @{acc.username} ({acc.platform})
                </option>
              ))}
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Date range filter"
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value as any);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg text-[#172B4D] font-medium focus:outline-none focus:ring-1 focus:ring-[#166534]"
            >
              <option value="all">{tr('All dates', 'كل التواريخ')}</option>
              <option value="7d">{tr('Last 7 days', 'آخر 7 أيام')}</option>
              <option value="30d">{tr('Last 30 days', 'آخر 30 يوماً')}</option>
              <option value="90d">{tr('Last 90 days', 'آخر 90 يوماً')}</option>
            </select>
          </div>

          <div className="md:col-span-2">
            <select
              aria-label="Source filter"
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value as any);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg text-[#172B4D] font-medium focus:outline-none focus:ring-1 focus:ring-[#166534]"
            >
              <option value="all">{tr('All sources', 'كل المصادر')}</option>
              <option value="throbtech">{tr('ThrobTech', 'ثروبتك')}</option>
              <option value="platform_api">{tr('Platform API', 'واجهة المنصة')}</option>
            </select>
          </div>
        </form>

        {/* States: Loading / Error / Empty / Grid / List */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-[12px] border border-[#E5EAF0] p-3 space-y-3 animate-pulse">
                <div className="h-36 bg-slate-100 rounded-lg" />
                <div className="h-3 bg-slate-100 rounded w-3/4" />
                <div className="h-3 bg-slate-100 rounded w-1/2" />
              </div>
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-rose-200 bg-rose-50 p-6 text-center space-y-2">
            <AlertCircle size={20} className="mx-auto text-[#DC2626]" />
            <p className="text-xs font-semibold text-[#DC2626]">{error}</p>
            <button
              type="button"
              onClick={() => void loadOverview(page)}
              className="px-3 py-1.5 rounded-lg bg-white border border-rose-200 text-xs font-semibold text-[#172B4D] cursor-pointer"
            >
              Retry
            </button>
          </div>
        ) : (data?.accounts.length ?? 0) === 0 && posts.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-[#E5EAF0] rounded-xl bg-[#F8FAFC]/60">
            <Film size={28} className="mx-auto text-[#64748B]" />
            <p className="text-sm font-semibold text-[#172B4D]">No connected social accounts</p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Connect your Facebook, Instagram, or TikTok account to publish, schedule, and manage posts.
            </p>
            <div className="pt-2">
              <Link
                to="/social-planner/accounts"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] hover:bg-[#14532d] px-3.5 py-2 text-xs font-semibold text-white"
              >
                Connect Accounts
              </Link>
            </div>
          </div>
        ) : posts.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-[#E5EAF0] rounded-xl bg-[#F8FAFC]/60">
            <Film size={28} className="mx-auto text-[#64748B]" />
            <p className="text-sm font-semibold text-[#172B4D]">
              {statusFilter === 'draft'
                ? 'No drafts found'
                : statusFilter === 'scheduled'
                  ? 'No scheduled posts'
                  : 'No posts found'}
            </p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Create a post in ThrobTech or adjust your platform, status, and date filters.
            </p>
            <div className="pt-2">
              <Link
                to="/social-planner/create"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] hover:bg-[#14532d] px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Plus size={13} /> Create Post
              </Link>
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {posts.map((post) => {
              const st = statusStyles[post.status];
              const dur = formatDuration(post.duration);
              return (
                <div
                  key={post.uid}
                  onClick={() => setSelectedPost(post)}
                  className="rounded-[12px] border border-[#E5EAF0] bg-white hover:border-[#166534]/50 transition-all overflow-hidden flex flex-col cursor-pointer"
                >
                  <div className="p-3.5 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2.5">
                      <div className="flex items-center justify-between gap-2">
                        <PlatformBadge platform={post.platform} />
                        <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>
                          {isRtl ? st.arLabel : st.label}
                        </span>
                      </div>

                      {/* Thumbnail / Media */}
                      <div className="relative h-36 w-full rounded-lg bg-slate-900 overflow-hidden flex items-center justify-center text-white">
                        {post.thumbnail_url ? (
                          <img src={post.thumbnail_url} alt="" className="w-full h-full object-cover" />
                        ) : post.media_url && post.media_type === 'video' ? (
                          <video src={post.media_url} className="w-full h-full object-cover" muted />
                        ) : post.media_url ? (
                          <img src={post.media_url} alt="" className="w-full h-full object-cover" />
                        ) : (
                          <div className="text-center px-3 text-slate-400">
                            {post.platform === 'tiktok' ? <TikTokIcon size={22} /> : <Film size={22} className="mx-auto" />}
                          </div>
                        )}
                        {post.media_type === 'video' && (
                          <span className="absolute inset-0 flex items-center justify-center bg-black/15">
                            <span className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center">
                              <Play size={14} className="ml-0.5 fill-current" />
                            </span>
                          </span>
                        )}
                        {dur && (
                          <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                            {dur}
                          </span>
                        )}
                      </div>

                      <p className="text-xs font-semibold text-[#172B4D] line-clamp-2 min-h-[2rem]">
                        {post.caption || tr('No caption provided', 'لا يوجد نص للمنشور')}
                      </p>

                      <div className="text-[11px] text-[#64748B] space-y-0.5">
                        <p className="truncate font-medium text-[#172B4D]">@{post.account_username}</p>
                        <p>{formatDate(post.published_at, locale)}</p>
                        <p className="text-[10px] text-[#64748B]">{post.source_label}</p>
                      </div>
                    </div>

                    {/* Metrics or Unavailable */}
                    <div className="pt-2 border-t border-[#E5EAF0] space-y-2">
                      {post.metrics_available && post.metrics ? (
                        <div className="flex flex-wrap items-center gap-2.5 text-[10px] text-[#64748B]">
                          {post.metrics.views !== null && (
                            <span className="inline-flex items-center gap-0.5">
                              <Eye size={10} /> {post.metrics.views.toLocaleString()}
                            </span>
                          )}
                          {post.metrics.likes !== null && (
                            <span className="inline-flex items-center gap-0.5">
                              <Heart size={10} /> {post.metrics.likes.toLocaleString()}
                            </span>
                          )}
                          {post.metrics.comments !== null && (
                            <span className="inline-flex items-center gap-0.5">
                              <MessageCircle size={10} /> {post.metrics.comments.toLocaleString()}
                            </span>
                          )}
                          {post.metrics.shares !== null && (
                            <span className="inline-flex items-center gap-0.5">
                              <Share2 size={10} /> {post.metrics.shares.toLocaleString()}
                            </span>
                          )}
                        </div>
                      ) : (
                        <p className="text-[10px] text-[#64748B]">{tr('Metrics unavailable', 'المؤشرات غير متاحة')}</p>
                      )}

                      {/* Card Actions */}
                      <div className="flex items-center justify-between gap-2">
                        <button
                          type="button"
                          onClick={(e) => {
                            e.stopPropagation();
                            setSelectedPost(post);
                          }}
                          className="text-[11px] font-semibold text-[#1877F2] hover:underline cursor-pointer"
                        >
                          {tr('View details', 'عرض التفاصيل')}
                        </button>
                        <div className="flex items-center gap-1.5">
                          {post.can_edit && post.social_post_id && (
                            <button
                              type="button"
                              title="Edit Draft"
                              onClick={(e) => {
                                e.stopPropagation();
                                navigate(`/social-planner/create?edit=${post.social_post_id}`);
                              }}
                              className="p-1 rounded border border-[#E5EAF0] text-[#64748B] hover:text-[#172B4D] cursor-pointer"
                            >
                              <Edit3 size={12} />
                            </button>
                          )}
                          {post.can_retry && post.social_post_id && (
                            <button
                              type="button"
                              title="Retry Post"
                              disabled={busyUid === post.uid}
                              onClick={(e) => void handleRetry(post, e)}
                              className="p-1 rounded border border-[#E5EAF0] text-[#16865C] hover:bg-emerald-50 cursor-pointer disabled:opacity-50"
                            >
                              <RotateCcw size={12} />
                            </button>
                          )}
                          {post.can_delete && post.social_post_id && (
                            <button
                              type="button"
                              title="Delete"
                              disabled={busyUid === post.uid}
                              onClick={(e) => void handleDelete(post, e)}
                              className="p-1 rounded border border-[#E5EAF0] text-[#DC2626] hover:bg-rose-50 cursor-pointer disabled:opacity-50"
                            >
                              <Trash2 size={12} />
                            </button>
                          )}
                        </div>
                      </div>
                    </div>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5EAF0] text-[11px] font-semibold uppercase text-[#64748B]">
                  <th className="py-2.5 px-2">Platform</th>
                  <th className="py-2.5 px-2">Post</th>
                  <th className="py-2.5 px-2">Account</th>
                  <th className="py-2.5 px-2">Source</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2">Date</th>
                  <th className="py-2.5 px-2">Metrics</th>
                  <th className="py-2.5 px-2 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0]">
                {posts.map((post) => {
                  const st = statusStyles[post.status];
                  return (
                    <tr key={post.uid} onClick={() => setSelectedPost(post)} className="hover:bg-[#F8FAFC] cursor-pointer">
                      <td className="py-3 px-2"><PlatformBadge platform={post.platform} /></td>
                      <td className="py-3 px-2 max-w-xs"><p className="font-semibold text-[#172B4D] line-clamp-1">{post.caption || 'No caption'}</p></td>
                      <td className="py-3 px-2 text-[#64748B]">@{post.account_username}</td>
                      <td className="py-3 px-2 text-[#64748B]">{post.source_label}</td>
                      <td className="py-3 px-2"><span className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold ${st.cls}`}>{st.label}</span></td>
                      <td className="py-3 px-2 text-[#64748B]">{formatDate(post.published_at)}</td>
                      <td className="py-3 px-2 text-[#64748B]">
                        {post.metrics_available && post.metrics
                          ? `${post.metrics.likes ?? 0} likes · ${post.metrics.comments ?? 0} comments`
                          : 'Unavailable'}
                      </td>
                      <td className="py-3 px-2 text-right space-x-2">
                        <button type="button" className="text-xs font-semibold text-[#1877F2] hover:underline">View Details</button>
                      </td>
                    </tr>
                  );
                })}
              </tbody>
            </table>
          </div>
        )}

        {/* Pagination */}
        {meta.total > 0 && (
          <div className="flex flex-wrap items-center justify-between gap-3 pt-3 border-t border-[#E5EAF0] text-xs text-[#64748B]">
            <span>
              Showing {(meta.current_page - 1) * meta.per_page + 1}–{Math.min(meta.current_page * meta.per_page, meta.total)} of {meta.total} posts
            </span>
            <div className="flex items-center gap-1">
              <button
                type="button"
                disabled={meta.current_page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="p-1.5 rounded-lg border border-[#E5EAF0] bg-white hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
              >
                <ChevronLeft size={14} />
              </button>
              <span className="px-2.5 py-1 font-semibold text-[#172B4D]">Page {meta.current_page} of {meta.last_page}</span>
              <button
                type="button"
                disabled={meta.current_page >= meta.last_page}
                onClick={() => setPage((p) => Math.min(meta.last_page, p + 1))}
                className="p-1.5 rounded-lg border border-[#E5EAF0] bg-white hover:bg-[#F8FAFC] disabled:opacity-40 cursor-pointer"
              >
                <ChevronRight size={14} />
              </button>
            </div>
          </div>
        )}
      </div>

      {/* 5. Unified Post Details Drawer (Fixed Header + Single Scrollable Body) */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelectedPost(null)}>
          <aside
            className="w-full max-w-md bg-white h-full shadow-xl border-l border-[#E5EAF0] flex flex-col"
            onClick={(e) => e.stopPropagation()}
          >
            {/* Fixed Header */}
            <div className="shrink-0 px-5 py-4 border-b border-[#E5EAF0] flex items-center justify-between bg-white">
              <div className="flex items-center gap-2">
                <PlatformBadge platform={selectedPost.platform} />
                <h2 className="text-sm font-bold text-[#172B4D]">Post Details</h2>
              </div>
              <button
                type="button"
                aria-label="Close drawer"
                onClick={() => setSelectedPost(null)}
                className="p-1 rounded-lg text-[#64748B] hover:text-[#172B4D] hover:bg-[#F8FAFC] cursor-pointer"
              >
                <X size={18} />
              </button>
            </div>

            {/* Single Scrollable Content Area */}
            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* Centered Media Preview */}
              <div className="rounded-xl bg-slate-950 h-56 w-full flex items-center justify-center overflow-hidden">
                {selectedPost.media_url && selectedPost.media_type === 'video' ? (
                  <video src={selectedPost.media_url} controls playsInline className="h-full w-full object-contain" />
                ) : selectedPost.media_url ? (
                  <img src={selectedPost.media_url} alt="" className="h-full w-full object-contain" />
                ) : selectedPost.thumbnail_url ? (
                  <img src={selectedPost.thumbnail_url} alt="" className="h-full w-full object-contain" />
                ) : (
                  <div className="text-center px-6 space-y-2 text-slate-400">
                    <Film size={26} className="mx-auto text-slate-500" />
                    <p className="font-semibold text-slate-200">Media preview unavailable</p>
                    <p className="text-[11px] text-slate-400">
                      {selectedPost.platform === 'tiktok'
                        ? 'Staged TikTok video files are removed after transfer.'
                        : 'No media attached to this post.'}
                    </p>
                  </div>
                )}
              </div>

              {/* Status & Source */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-semibold ${statusStyles[selectedPost.status].cls}`}>
                  {statusStyles[selectedPost.status].label}
                </span>
                <span className="text-[11px] font-semibold text-[#64748B] bg-[#F8FAFC] border border-[#E5EAF0] px-2.5 py-1 rounded-md">
                  {selectedPost.source_label}
                </span>
              </div>

              {/* Caption */}
              <div className="space-y-1">
                <p className="text-[11px] font-semibold uppercase text-[#64748B]">Caption</p>
                <p className="text-[#172B4D] bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg p-3 whitespace-pre-wrap">
                  {selectedPost.caption || 'No caption provided.'}
                </p>
              </div>

              {/* Account & Identifiers */}
              <div className="grid grid-cols-2 gap-3 bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg p-3">
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Account</p>
                  <p className="font-semibold text-[#172B4D] mt-0.5">@{selectedPost.account_username}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Date</p>
                  <p className="font-semibold text-[#172B4D] mt-0.5">{formatDate(selectedPost.published_at)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Platform Post ID</p>
                  <p className="font-mono text-[11px] text-[#172B4D] mt-0.5 break-all">
                    {selectedPost.platform_post_id || 'Unavailable'}
                  </p>
                </div>
                {selectedPost.privacy && (
                  <div>
                    <p className="text-[10px] font-semibold uppercase text-[#64748B]">Privacy</p>
                    <p className="font-semibold text-[#172B4D] mt-0.5 inline-flex items-center gap-1">
                      <Lock size={11} />
                      {selectedPost.privacy === 'SELF_ONLY' ? 'Only me (Private)' : selectedPost.privacy}
                    </p>
                  </div>
                )}
              </div>

              {/* Engagement Metrics */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase text-[#64748B]">Engagement Metrics</p>
                {selectedPost.metrics_available && selectedPost.metrics ? (
                  <div className="grid grid-cols-4 gap-2 text-center">
                    {[
                      { label: 'Views', val: selectedPost.metrics.views },
                      { label: 'Likes', val: selectedPost.metrics.likes },
                      { label: 'Comments', val: selectedPost.metrics.comments },
                      { label: 'Shares', val: selectedPost.metrics.shares },
                    ].map((m) => (
                      <div key={m.label} className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-2">
                        <p className="text-[10px] text-[#64748B]">{m.label}</p>
                        <p className="text-sm font-bold text-[#172B4D]">{m.val !== null ? m.val.toLocaleString() : 'Unavailable'}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-[11px] text-[#64748B]">
                    <p className="font-semibold text-[#172B4D]">Unavailable</p>
                    <p className="mt-0.5">
                      Platform metrics are not available for this post (for TikTok Sandbox/Content Posting, metrics require TikTok Accounts API <code className="font-mono">video.list</code> approval).
                    </p>
                  </div>
                )}
              </div>

              {/* API Response & History */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase text-[#64748B]">Publishing History & API Status</p>
                {selectedPost.api_message && selectedPost.history.every((h) => h.message !== selectedPost.api_message) && (
                  <div className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-2.5 text-[11px] text-[#172B4D]">
                    {selectedPost.api_message}
                  </div>
                )}
                {selectedPost.history.length > 0 ? (
                  <div className="space-y-1.5">
                    {selectedPost.history.map((h, idx) => (
                      <div key={idx} className="rounded-lg border border-[#E5EAF0] px-3 py-2 text-[11px]">
                        <div className="flex items-center justify-between font-semibold text-[#172B4D]">
                          <span className="capitalize">{h.status.replace(/_/g, ' ')}</span>
                          <span className="text-[10px] text-[#64748B]">{formatDate(h.timestamp)}</span>
                        </div>
                        <p className="text-[#64748B] mt-0.5">{h.message}</p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-[11px] text-[#64748B]">No publishing events recorded.</p>
                )}
              </div>

              {selectedPost.share_url && (
                <a
                  href={selectedPost.share_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1877F2] hover:underline"
                >
                  View on Platform <ExternalLink size={12} />
                </a>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
