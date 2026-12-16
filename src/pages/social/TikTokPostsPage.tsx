import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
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
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { toast } from '../../components/ui/Toast';

interface TikTokPostAccount {
  key: string;
  id: number;
  type: 'login_kit' | 'accounts_api';
  name: string;
  username: string;
  avatar_url: string | null;
  status: string;
  granted_scopes: string[];
}

interface TikTokPostItem {
  uid: string;
  id: number | string;
  source: 'throbtech' | 'tiktok_api';
  source_label: string;
  account_key: string;
  account_id: number;
  account_name: string;
  account_username: string;
  account_avatar: string | null;
  caption: string;
  thumbnail_url: string | null;
  video_url: string | null;
  share_url: string | null;
  duration: number | null;
  video_size: number | null;
  workflow: 'direct' | 'draft';
  status: 'published' | 'draft' | 'scheduled' | 'failed' | 'processing';
  raw_status: string;
  privacy: string | null;
  interactions: {
    comment: boolean | null;
    duet: boolean | null;
    stitch: boolean | null;
  };
  commercial: {
    own_brand: boolean;
    branded: boolean;
  };
  platform_video_id: string | null;
  publish_id: string | null;
  published_at: string | null;
  scheduled_at: string | null;
  api_message: string | null;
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

interface OverviewResponse {
  accounts: TikTokPostAccount[];
  summary: {
    total: number;
    published_via_throbtech: number;
    drafts: number;
    scheduled: number;
    failed: number;
  };
  tab_counts: {
    all: number;
    published: number;
    draft: number;
    scheduled: number;
    failed: number;
  };
  api_status: {
    available: boolean;
    sandbox: boolean;
    reason: string | null;
  };
  posts: TikTokPostItem[];
  meta: {
    current_page: number;
    last_page: number;
    per_page: number;
    total: number;
  };
  last_synced_at: string;
}

function TikTokLogo({ size = 20 }: { size?: number }) {
  return (
    <svg viewBox="0 0 24 24" style={{ width: size, height: size }} className="fill-current" aria-hidden="true">
      <path d="M19.59 6.69a4.83 4.83 0 0 1-3.77-4.25V2h-3.45v13.67a2.89 2.89 0 0 1-5.2 1.74 2.89 2.89 0 0 1 2.31-4.64c.29 0 .58.04.86.12V9.4a6.33 6.33 0 0 0-.86-.06A6.34 6.34 0 0 0 3 15.68 6.34 6.34 0 0 0 9.34 22a6.34 6.34 0 0 0 6.34-6.34V8.73a8.18 8.18 0 0 0 4.77 1.52V6.79c-.29 0-.58-.03-.86-.1z" />
    </svg>
  );
}

function formatDuration(seconds: number | null): string | null {
  if (seconds === null || !Number.isFinite(seconds) || seconds <= 0) return null;
  const total = Math.round(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${String(mins).padStart(2, '0')}:${String(secs).padStart(2, '0')}`;
}

function formatDate(iso: string | null): string {
  if (!iso) return '—';
  return new Date(iso).toLocaleString(undefined, {
    month: 'short',
    day: 'numeric',
    year: 'numeric',
    hour: 'numeric',
    minute: '2-digit',
  });
}

const statusConfig: Record<TikTokPostItem['status'], { label: string; badgeClass: string }> = {
  published: {
    label: 'Published',
    badgeClass: 'bg-emerald-50 text-[#16865C] border-emerald-200',
  },
  draft: {
    label: 'Draft',
    badgeClass: 'bg-amber-50 text-[#B7791F] border-amber-200',
  },
  scheduled: {
    label: 'Scheduled',
    badgeClass: 'bg-blue-50 text-[#1877F2] border-blue-200',
  },
  processing: {
    label: 'Processing',
    badgeClass: 'bg-slate-100 text-slate-700 border-slate-200',
  },
  failed: {
    label: 'Failed',
    badgeClass: 'bg-rose-50 text-[#DC2626] border-rose-200',
  },
};

export default function TikTokPostsPage() {
  const [data, setData] = useState<OverviewResponse | null>(null);
  const [loading, setLoading] = useState(true);
  const [refreshing, setRefreshing] = useState(false);
  const [error, setError] = useState<string | null>(null);

  // Filters & View
  const [accountKey, setAccountKey] = useState('all');
  const [statusFilter, setStatusFilter] = useState<'all' | 'published' | 'draft' | 'scheduled' | 'failed'>('all');
  const [sourceFilter, setSourceFilter] = useState<'all' | 'throbtech' | 'tiktok_api'>('all');
  const [dateRange, setDateRange] = useState<'all' | '7d' | '30d' | '90d'>('all');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(1);
  const [viewMode, setViewMode] = useState<'grid' | 'list'>('grid');

  // Details Drawer
  const [selectedPost, setSelectedPost] = useState<TikTokPostItem | null>(null);

  const loadOverview = async (targetPage = page) => {
    setLoading(true);
    setError(null);
    try {
      const res = await apiClient.get<OverviewResponse>('/v1/social/tiktok/posts/overview', {
        params: {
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
      setError(err?.response?.data?.message || 'Failed to load TikTok posts.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadOverview(page);
  }, [accountKey, statusFilter, sourceFilter, dateRange, page]);

  const handleSearchSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    setPage(1);
    void loadOverview(1);
  };

  const handleRefresh = async () => {
    setRefreshing(true);
    try {
      await apiClient.post('/v1/social/tiktok/posts/refresh');
      toast.success('TikTok posts refreshed.');
      await loadOverview(page);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || 'Could not refresh TikTok posts.');
    } finally {
      setRefreshing(false);
    }
  };

  const selectedAccount = data?.accounts.find((a) => a.key === accountKey);
  const posts = data?.posts ?? [];
  const meta = data?.meta ?? { current_page: 1, last_page: 1, per_page: 12, total: 0 };

  return (
    <div className="max-w-7xl mx-auto space-y-5 pb-12">
      {/* 1. Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-10 h-10 rounded-xl bg-[#0F172A] text-white flex items-center justify-center shrink-0">
            <TikTokLogo size={20} />
          </div>
          <div>
            <h1 className="text-[22px] font-bold text-[#172B4D] leading-tight">TikTok Posts</h1>
            <p className="text-[12px] text-[#64748B]">
              Manage, review, and organize your TikTok content. View published videos, drafts, and scheduled posts.
            </p>
          </div>
        </div>

        <div className="flex items-center gap-2.5 self-start sm:self-auto">
          <button
            type="button"
            disabled={refreshing || loading}
            onClick={handleRefresh}
            className="inline-flex items-center gap-1.5 rounded-xl border border-[#E5EAF0] bg-white hover:bg-[#F8FAFC] px-3.5 py-2 text-xs font-semibold text-[#172B4D] transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={refreshing ? 'animate-spin' : ''} />
            <span>{refreshing ? 'Refreshing...' : 'Refresh Posts'}</span>
          </button>

          <Link
            to="/social-planner/create"
            className="inline-flex items-center gap-1.5 rounded-xl bg-[#166534] hover:bg-[#14532d] px-4 py-2 text-xs font-semibold text-white transition-colors shadow-xs"
          >
            <Plus size={14} />
            <span>Create TikTok Post</span>
          </Link>
        </div>
      </div>

      {/* Account Selector Bar */}
      <div className="bg-white rounded-[12px] border border-[#E5EAF0] px-4 py-3 flex flex-wrap items-center justify-between gap-3">
        <div className="flex flex-wrap items-center gap-3">
          <span className="text-xs font-semibold text-[#64748B] flex items-center gap-1.5">
            <TikTokLogo size={14} />
            TikTok Account
          </span>

          <select
            aria-label="Select TikTok Account"
            value={accountKey}
            onChange={(e) => {
              setAccountKey(e.target.value);
              setPage(1);
            }}
            className="text-xs font-semibold text-[#172B4D] bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg px-3 py-1.5 focus:outline-none focus:ring-1 focus:ring-[#166534]"
          >
            <option value="all">All Connected Accounts ({data?.accounts.length ?? 0})</option>
            {(data?.accounts ?? []).map((acc) => (
              <option key={acc.key} value={acc.key}>
                @{acc.username} ({acc.type === 'accounts_api' ? 'Accounts API' : 'Content Posting'})
              </option>
            ))}
          </select>

          {selectedAccount && (
            <span
              className={`inline-flex items-center gap-1 rounded-full border px-2.5 py-0.5 text-[11px] font-semibold ${
                selectedAccount.status === 'connected'
                  ? 'bg-emerald-50 text-[#16865C] border-emerald-200'
                  : 'bg-amber-50 text-[#B7791F] border-amber-200'
              }`}
            >
              {selectedAccount.status === 'connected' ? 'Connected' : selectedAccount.status.replace(/_/g, ' ')}
            </span>
          )}
        </div>

        <div className="text-[11px] text-[#64748B] flex items-center gap-1.5">
          <Clock size={12} />
          <span>Last synced: {data?.last_synced_at ? formatDate(data.last_synced_at) : '—'}</span>
        </div>
      </div>

      {/* 2. Summary Cards */}
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-5 gap-3.5">
        <div className="bg-white rounded-[12px] border border-[#E5EAF0] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-blue-50 text-[#1877F2] flex items-center justify-center shrink-0">
            <Play size={16} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Total Posts</p>
            <p className="text-xl font-bold text-[#172B4D] mt-0.5">{data?.summary.total ?? 0}</p>
            <p className="text-[10px] text-[#64748B]">All content in scope</p>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5EAF0] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-emerald-50 text-[#16865C] flex items-center justify-center shrink-0">
            <CheckCircle2 size={16} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Published via ThrobTech</p>
            <p className="text-xl font-bold text-[#172B4D] mt-0.5">{data?.summary.published_via_throbtech ?? 0}</p>
            <p className="text-[10px] text-[#64748B]">Confirmed by TikTok</p>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5EAF0] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-amber-50 text-[#B7791F] flex items-center justify-center shrink-0">
            <FileText size={16} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Drafts</p>
            <p className="text-xl font-bold text-[#172B4D] mt-0.5">{data?.summary.drafts ?? 0}</p>
            <p className="text-[10px] text-[#64748B]">Sent to TikTok or saved</p>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5EAF0] p-4 flex items-start gap-3">
          <div className="w-9 h-9 rounded-lg bg-sky-50 text-[#1877F2] flex items-center justify-center shrink-0">
            <Calendar size={16} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Scheduled</p>
            <p className="text-xl font-bold text-[#172B4D] mt-0.5">{data?.summary.scheduled ?? 0}</p>
            <p className="text-[10px] text-[#64748B]">Planned for publishing</p>
          </div>
        </div>

        <div className="bg-white rounded-[12px] border border-[#E5EAF0] p-4 flex items-start gap-3 col-span-2 sm:col-span-1">
          <div className="w-9 h-9 rounded-lg bg-rose-50 text-[#DC2626] flex items-center justify-center shrink-0">
            <AlertCircle size={16} />
          </div>
          <div>
            <p className="text-[11px] font-medium text-[#64748B]">Failed</p>
            <p className="text-xl font-bold text-[#172B4D] mt-0.5">{data?.summary.failed ?? 0}</p>
            <p className="text-[10px] text-[#64748B]">Requires attention</p>
          </div>
        </div>
      </div>

      {/* Sandbox / API Availability Banner */}
      {data && !data.api_status.available && data.api_status.reason && (
        <div className="rounded-[12px] border border-[#E5EAF0] bg-white px-4 py-3 flex items-start gap-2.5 text-xs text-[#64748B]">
          <Info size={15} className="text-[#1877F2] shrink-0 mt-0.5" />
          <div>
            <span className="font-semibold text-[#172B4D]">
              {data.api_status.sandbox ? 'TikTok Sandbox Mode · ' : ''}API Video Listing Notice:
            </span>{' '}
            {data.api_status.reason}
          </div>
        </div>
      )}

      {/* 3. Filters & Posts Container */}
      <div className="bg-white rounded-[12px] border border-[#E5EAF0] p-4 space-y-4">
        {/* Status Tabs + View Toggle */}
        <div className="flex flex-wrap items-center justify-between gap-3">
          <div className="flex flex-wrap items-center gap-1.5">
            {(
              [
                { id: 'all', label: 'All Posts', count: data?.tab_counts.all ?? 0 },
                { id: 'published', label: 'Published', count: data?.tab_counts.published ?? 0 },
                { id: 'draft', label: 'Drafts', count: data?.tab_counts.draft ?? 0 },
                { id: 'scheduled', label: 'Scheduled', count: data?.tab_counts.scheduled ?? 0 },
                { id: 'failed', label: 'Failed', count: data?.tab_counts.failed ?? 0 },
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
                  <span
                    className={`px-1.5 py-0.5 rounded-full text-[10px] font-bold ${
                      active ? 'bg-white/20 text-white' : 'bg-white text-[#172B4D]'
                    }`}
                  >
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
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'grid' ? 'bg-[#166534] text-white' : 'text-[#64748B] hover:text-[#172B4D]'
              }`}
            >
              <LayoutGrid size={14} />
            </button>
            <button
              type="button"
              aria-label="List view"
              onClick={() => setViewMode('list')}
              className={`p-1.5 rounded-md transition-colors cursor-pointer ${
                viewMode === 'list' ? 'bg-[#166534] text-white' : 'text-[#64748B] hover:text-[#172B4D]'
              }`}
            >
              <List size={14} />
            </button>
          </div>
        </div>

        {/* Search & Secondary Filters */}
        <form onSubmit={handleSearchSubmit} className="grid grid-cols-1 md:grid-cols-12 gap-3">
          <div className="md:col-span-6 relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-[#64748B]" />
            <input
              type="text"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder="Search by caption or post ID..."
              className="w-full pl-9 pr-3 py-2 text-xs bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg text-[#172B4D] focus:outline-none focus:ring-1 focus:ring-[#166534]"
            />
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Date range filter"
              value={dateRange}
              onChange={(e) => {
                setDateRange(e.target.value as any);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg text-[#172B4D] font-medium focus:outline-none focus:ring-1 focus:ring-[#166534]"
            >
              <option value="all">All Dates</option>
              <option value="7d">Last 7 Days</option>
              <option value="30d">Last 30 Days</option>
              <option value="90d">Last 90 Days</option>
            </select>
          </div>

          <div className="md:col-span-3">
            <select
              aria-label="Source filter"
              value={sourceFilter}
              onChange={(e) => {
                setSourceFilter(e.target.value as any);
                setPage(1);
              }}
              className="w-full px-3 py-2 text-xs bg-[#F8FAFC] border border-[#E5EAF0] rounded-lg text-[#172B4D] font-medium focus:outline-none focus:ring-1 focus:ring-[#166534]"
            >
              <option value="all">All Sources</option>
              <option value="throbtech">ThrobTech</option>
              <option value="tiktok_api">TikTok API</option>
            </select>
          </div>
        </form>

        {/* Loading Skeletons */}
        {loading ? (
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 pt-2">
            {Array.from({ length: 4 }).map((_, i) => (
              <div key={i} className="rounded-[12px] border border-[#E5EAF0] p-3 space-y-3 animate-pulse">
                <div className="aspect-[9/12] bg-slate-100 rounded-lg" />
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
        ) : posts.length === 0 ? (
          <div className="py-12 text-center space-y-2 border border-dashed border-[#E5EAF0] rounded-xl bg-[#F8FAFC]/60">
            <Film size={28} className="mx-auto text-[#64748B]" />
            <p className="text-sm font-semibold text-[#172B4D]">No TikTok posts found</p>
            <p className="text-xs text-[#64748B] max-w-md mx-auto">
              Create a new TikTok post or draft in ThrobTech, or connect a TikTok Accounts API profile with <code className="font-mono">video.list</code> permission.
            </p>
            <div className="pt-2">
              <Link
                to="/social-planner/create"
                className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] hover:bg-[#14532d] px-3.5 py-2 text-xs font-semibold text-white"
              >
                <Plus size={13} /> Create TikTok Post
              </Link>
            </div>
          </div>
        ) : viewMode === 'grid' ? (
          /* 4. Posts Grid */
          <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
            {posts.map((post) => {
              const st = statusConfig[post.status];
              const dur = formatDuration(post.duration);
              return (
                <div
                  key={post.uid}
                  onClick={() => setSelectedPost(post)}
                  className="rounded-[12px] border border-[#E5EAF0] bg-white hover:border-[#166534]/50 transition-all overflow-hidden flex flex-col cursor-pointer"
                >
                  <div className="p-3 flex gap-3 flex-1">
                    {/* Thumbnail */}
                    <div className="relative w-24 h-36 rounded-lg bg-slate-900 overflow-hidden shrink-0 flex items-center justify-center">
                      {post.thumbnail_url ? (
                        <img src={post.thumbnail_url} alt="" className="w-full h-full object-cover" />
                      ) : post.video_url ? (
                        <video src={post.video_url} className="w-full h-full object-cover" muted />
                      ) : (
                        <TikTokLogo size={22} />
                      )}
                      <div className="absolute inset-0 bg-black/20 flex items-center justify-center">
                        <span className="w-8 h-8 rounded-full bg-white/90 text-slate-900 flex items-center justify-center">
                          <Play size={14} className="ml-0.5 fill-current" />
                        </span>
                      </div>
                      {dur && (
                        <span className="absolute bottom-1.5 left-1.5 rounded bg-black/75 px-1.5 py-0.5 text-[10px] font-semibold text-white">
                          {dur}
                        </span>
                      )}
                    </div>

                    {/* Metadata */}
                    <div className="min-w-0 flex-1 flex flex-col justify-between space-y-2">
                      <div className="space-y-1.5">
                        <div className="flex items-center justify-between gap-1">
                          <span className={`inline-flex items-center rounded-md border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}>
                            {st.label}
                          </span>
                          <span className="text-[10px] font-semibold text-[#64748B] bg-[#F8FAFC] border border-[#E5EAF0] px-1.5 py-0.5 rounded">
                            {post.source_label}
                          </span>
                        </div>

                        <p className="text-xs font-semibold text-[#172B4D] line-clamp-2">
                          {post.caption || (post.workflow === 'draft' ? 'TikTok Draft Video' : 'TikTok Video Post')}
                        </p>

                        <p className="text-[11px] text-[#64748B] truncate">@{post.account_username}</p>
                        <p className="text-[10px] text-[#64748B]">{formatDate(post.published_at)}</p>
                      </div>

                      {/* Metrics or Metrics Unavailable */}
                      {post.metrics_available && post.metrics ? (
                        <div className="flex flex-wrap items-center gap-2 text-[10px] text-[#64748B] pt-1 border-t border-[#E5EAF0]">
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
                        <div className="pt-1 border-t border-[#E5EAF0] flex items-center justify-between text-[10px] text-[#64748B]">
                          <span>Metrics Unavailable</span>
                          <span className="font-semibold text-[#1877F2]">View Details</span>
                        </div>
                      )}
                    </div>
                  </div>

                  {post.status === 'failed' && (
                    <div className="px-3 py-1.5 bg-rose-50 border-t border-rose-200 text-[11px] font-medium text-[#DC2626] flex items-center justify-between">
                      <span className="truncate">{post.api_message || 'Failed to publish'}</span>
                      <span className="font-semibold shrink-0 ml-2">View details</span>
                    </div>
                  )}
                </div>
              );
            })}
          </div>
        ) : (
          /* List View */
          <div className="overflow-x-auto">
            <table className="w-full text-left text-xs">
              <thead>
                <tr className="border-b border-[#E5EAF0] text-[11px] font-semibold uppercase text-[#64748B]">
                  <th className="py-2.5 px-2">Post</th>
                  <th className="py-2.5 px-2">Account</th>
                  <th className="py-2.5 px-2">Source</th>
                  <th className="py-2.5 px-2">Status</th>
                  <th className="py-2.5 px-2">Date</th>
                  <th className="py-2.5 px-2">Metrics</th>
                  <th className="py-2.5 px-2 text-right">Action</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0]">
                {posts.map((post) => {
                  const st = statusConfig[post.status];
                  return (
                    <tr
                      key={post.uid}
                      onClick={() => setSelectedPost(post)}
                      className="hover:bg-[#F8FAFC] cursor-pointer"
                    >
                      <td className="py-3 px-2 max-w-xs">
                        <p className="font-semibold text-[#172B4D] line-clamp-1">
                          {post.caption || (post.workflow === 'draft' ? 'TikTok Draft Video' : 'TikTok Video Post')}
                        </p>
                      </td>
                      <td className="py-3 px-2 text-[#64748B]">@{post.account_username}</td>
                      <td className="py-3 px-2">
                        <span className="text-[11px] font-medium text-[#64748B] bg-[#F8FAFC] border border-[#E5EAF0] px-2 py-0.5 rounded">
                          {post.source_label}
                        </span>
                      </td>
                      <td className="py-3 px-2">
                        <span className={`inline-flex rounded-md border px-2 py-0.5 text-[10px] font-semibold ${st.badgeClass}`}>
                          {st.label}
                        </span>
                      </td>
                      <td className="py-3 px-2 text-[#64748B]">{formatDate(post.published_at)}</td>
                      <td className="py-3 px-2 text-[#64748B]">
                        {post.metrics_available && post.metrics
                          ? `${(post.metrics.views ?? 0).toLocaleString()} views · ${(post.metrics.likes ?? 0).toLocaleString()} likes`
                          : 'Metrics Unavailable'}
                      </td>
                      <td className="py-3 px-2 text-right">
                        <button type="button" className="text-xs font-semibold text-[#1877F2] hover:underline">
                          View Details
                        </button>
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
              <span className="px-2.5 py-1 font-semibold text-[#172B4D]">
                Page {meta.current_page} of {meta.last_page}
              </span>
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

      {/* 5. Post Details Drawer */}
      {selectedPost && (
        <div className="fixed inset-0 z-50 flex justify-end bg-black/40" onClick={() => setSelectedPost(null)}>
          <aside
            className="w-full max-w-md bg-white h-full shadow-xl border-l border-[#E5EAF0] flex flex-col overflow-hidden"
            onClick={(e) => e.stopPropagation()}
          >
            <div className="px-5 py-4 border-b border-[#E5EAF0] flex items-center justify-between">
              <div className="flex items-center gap-2">
                <TikTokLogo size={16} />
                <h2 className="text-sm font-bold text-[#172B4D]">TikTok Post Details</h2>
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

            <div className="flex-1 overflow-y-auto p-5 space-y-5 text-xs">
              {/* Video Preview */}
              <div className="shrink-0 rounded-xl bg-slate-950 overflow-hidden h-52 w-full flex items-center justify-center">
                {selectedPost.video_url ? (
                  <video src={selectedPost.video_url} controls playsInline className="w-full h-full object-contain" />
                ) : selectedPost.thumbnail_url ? (
                  <img src={selectedPost.thumbnail_url} alt="" className="w-full h-full object-contain" />
                ) : (
                  <div className="text-center px-6 space-y-2 text-slate-400">
                    <Film size={26} className="mx-auto text-slate-500" />
                    <p className="font-semibold text-slate-200">Video preview unavailable locally</p>
                    <p className="text-[11px] text-slate-400">
                      Staged upload files are removed after transfer to TikTok.
                    </p>
                  </div>
                )}
              </div>

              {/* Status & Source */}
              <div className="flex flex-wrap items-center justify-between gap-2">
                <span className={`inline-flex items-center rounded-md border px-2.5 py-1 text-[11px] font-semibold ${statusConfig[selectedPost.status].badgeClass}`}>
                  {statusConfig[selectedPost.status].label}
                </span>
                <span className="text-[11px] font-semibold text-[#64748B] bg-[#F8FAFC] border border-[#E5EAF0] px-2.5 py-1 rounded-md">
                  Source: {selectedPost.source_label}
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
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">TikTok Account</p>
                  <p className="font-semibold text-[#172B4D] mt-0.5">@{selectedPost.account_username}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Date</p>
                  <p className="font-semibold text-[#172B4D] mt-0.5">{formatDate(selectedPost.published_at)}</p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Video / Publish ID</p>
                  <p className="font-mono text-[11px] text-[#172B4D] mt-0.5 break-all">
                    {selectedPost.platform_video_id || selectedPost.publish_id || 'Unavailable'}
                  </p>
                </div>
                <div>
                  <p className="text-[10px] font-semibold uppercase text-[#64748B]">Privacy</p>
                  <p className="font-semibold text-[#172B4D] mt-0.5 inline-flex items-center gap-1">
                    <Lock size={11} />
                    {selectedPost.privacy === 'SELF_ONLY'
                      ? 'Only me (Private)'
                      : selectedPost.privacy || (selectedPost.workflow === 'draft' ? 'Draft (TikTok Inbox)' : 'Unavailable')}
                  </p>
                </div>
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
                        <p className="text-sm font-bold text-[#172B4D]">
                          {m.val !== null ? m.val.toLocaleString() : '—'}
                        </p>
                      </div>
                    ))}
                  </div>
                ) : (
                  <div className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-[11px] text-[#64748B]">
                    <p className="font-semibold text-[#172B4D]">Metrics Unavailable</p>
                    <p className="mt-0.5">
                      TikTok Sandbox and Content Posting scopes do not return video analytics. Connect TikTok Accounts API with <code className="font-mono">video.list</code> approval to retrieve metrics.
                    </p>
                  </div>
                )}
              </div>

              {/* API Response & Publishing History */}
              <div className="space-y-2">
                <p className="text-[11px] font-semibold uppercase text-[#64748B]">Publishing History & API Status</p>
                {selectedPost.api_message && (
                  <div className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-2.5 text-[11px] text-[#172B4D]">
                    {selectedPost.api_message}
                  </div>
                )}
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
              </div>

              {selectedPost.share_url && (
                <a
                  href={selectedPost.share_url}
                  target="_blank"
                  rel="noreferrer"
                  className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#1877F2] hover:underline"
                >
                  Open on TikTok <ExternalLink size={12} />
                </a>
              )}
            </div>
          </aside>
        </div>
      )}
    </div>
  );
}
