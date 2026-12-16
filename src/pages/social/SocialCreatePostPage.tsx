import React, { useState, useEffect } from 'react';
import { useNavigate, useSearchParams, Link } from 'react-router-dom';
import {
  Facebook,
  Instagram,
  Send,
  Calendar,
  Save,
  AlertTriangle,
  Clock,
  Sparkles,
  Loader2,
  CheckCircle2,
  Eye,
  Info,
  Globe,
  Flame,
  ArrowRight,
  Briefcase,
  Smile,
  Target,
  RefreshCw,
  XCircle,
  Film,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { socialPlannerApi } from '../../services/socialPlannerApi';
import { SocialAccount, SocialPostMedia } from '../../types/socialPlanner';
import { AccountSelector } from '../../components/social/AccountSelector';
import { MediaUploader } from '../../components/social/MediaUploader';
import { ReelCoverSelector, ReelCoverData } from '../../components/social/ReelCoverSelector';
import { FacebookPostPreview } from '../../components/social/FacebookPostPreview';
import { InstagramPostPreview } from '../../components/social/InstagramPostPreview';
import { TikTokPostPreview } from '../../components/social/TikTokPostPreview';
import { AiSocialCopilotModal } from '../../components/social/AiSocialCopilotModal';
import { toast } from '../../components/ui/Toast';

export default function SocialCreatePostPage() {
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editPostId = searchParams.get('edit') || searchParams.get('draft_id');
  const [loadingDraft, setLoadingDraft] = useState(false);

  // Accounts
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [selectedAccountIds, setSelectedAccountIds] = useState<number[]>([]);
  const [tiktokAccounts, setTiktokAccounts] = useState<Array<{ id: number; name: string; username?: string | null; avatar_url?: string | null; capabilities?: Record<string, string> }>>([]);
  const [selectedTikTokIds, setSelectedTikTokIds] = useState<number[]>([]);
  const [tiktokPostingAccounts, setTiktokPostingAccounts] = useState<Array<{
    id: number;
    name: string;
    connection_state: string;
    direct_post: string;
    draft_upload: string;
    capabilities?: Record<string, string>;
  }>>([]);
  const [selectedTikTokPostingIds, setSelectedTikTokPostingIds] = useState<number[]>([]);
  const [tiktokSandbox, setTiktokSandbox] = useState(true);
  const [loadingAccounts, setLoadingAccounts] = useState(true);

  // TikTok Direct Post Settings
  const [ttWorkflow, setTtWorkflow] = useState<'direct' | 'draft'>('direct');
  const [ttCreator, setTtCreator] = useState<{
    nickname: string;
    privacy: string[];
    max_duration: number;
    comment: boolean;
    duet: boolean;
    stitch: boolean;
  } | null>(null);
  const [ttCreatorError, setTtCreatorError] = useState('');
  const [ttPrivacy, setTtPrivacy] = useState('');
  const [ttInteractions, setTtInteractions] = useState({ comment: false, duet: false, stitch: false });
  const [ttDisclosure, setTtDisclosure] = useState(false);
  const [ttOwnBrand, setTtOwnBrand] = useState(false);
  const [ttBranded, setTtBranded] = useState(false);
  const [ttConfirmed, setTtConfirmed] = useState(false);
  const [ttVideoDuration, setTtVideoDuration] = useState<number | undefined>(undefined);

  // Form State
  const [caption, setCaption] = useState('');
  const [firstComment, setFirstComment] = useState('');
  const [isFirstCommentOpen, setIsFirstCommentOpen] = useState(false);
  const [media, setMedia] = useState<SocialPostMedia[]>([]);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');

  // Reel Cover State
  const [reelCover, setReelCover] = useState<ReelCoverData>({
    type: 'default',
    thumb_offset_ms: 0,
  });

  // AI Copilot state
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isQuickRewriting, setIsQuickRewriting] = useState(false);
  const [quickRewritingAction, setQuickRewritingAction] = useState<string>('');

  // UI state
  const [channelTab, setChannelTab] = useState<'all' | 'facebook' | 'instagram' | 'tiktok'>('all');
  const [previewPlatform, setPreviewPlatform] = useState<'facebook' | 'instagram' | 'tiktok'>('facebook');
  const [submitting, setSubmitting] = useState(false);
  const [publishStatusMessage, setPublishStatusMessage] = useState<string | null>(null);

  // User Timezone detection
  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const getTimezoneOffsetString = () => {
    const offsetMin = -new Date().getTimezoneOffset();
    const hours = Math.floor(Math.abs(offsetMin) / 60);
    const mins = Math.abs(offsetMin) % 60;
    const sign = offsetMin >= 0 ? '+' : '-';
    return `UTC${sign}${hours}${mins ? `:${mins}` : ''}`;
  };

  const getMinDateTime = () => {
    const d = new Date(Date.now() + 2 * 60 * 1000); // at least 2 mins in future
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const [res, ttRes, ttPostingRes] = await Promise.all([
          socialPlannerApi.getAccounts({ is_active: true }),
          socialPlannerApi.getTikTokBusinessStatus().catch(() => null),
          apiClient.get('/v1/social/tiktok', { headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' } }).catch(() => null),
        ]);
        if (res.success && res.data) {
          setAccounts(res.data);
          // Preselect first account if available
          if (res.data.length > 0) {
            setSelectedAccountIds([res.data[0].id]);
            setPreviewPlatform(res.data[0].platform);
          }
        }
        if (ttRes?.accounts_api?.accounts) {
          setTiktokAccounts(ttRes.accounts_api.accounts);
        }
        if (ttPostingRes?.data?.accounts) {
          setTiktokPostingAccounts(ttPostingRes.data.accounts);
          setTiktokSandbox(Boolean(ttPostingRes.data.sandbox));
        }
      } catch (err) {
        console.error('Error fetching accounts:', err);
        toast.error('Failed to load accounts');
      } finally {
        setLoadingAccounts(false);
      }
    };

    fetchAccounts();
  }, []);

  // Restore draft or edit post if editPostId query parameter is present
  useEffect(() => {
    if (!editPostId) return;

    const fetchDraft = async () => {
      setLoadingDraft(true);
      try {
        const res = await socialPlannerApi.getPost(Number(editPostId));
        if (res.success && res.data) {
          const post = res.data;
          setCaption(post.content || '');

          if (post.options?.first_comment) {
            setFirstComment(post.options.first_comment);
            setIsFirstCommentOpen(true);
          }

          if (post.media && post.media.length > 0) {
            setMedia(post.media);
          }

          if (post.targets && post.targets.length > 0) {
            setSelectedAccountIds(post.targets.map((t) => t.social_account_id));
          }

          if (post.options?.reel_cover) {
            setReelCover(post.options.reel_cover);
          }

          if (post.scheduled_at && post.status === 'scheduled') {
            setIsScheduled(true);
            const localIso = new Date(post.scheduled_at).toISOString().slice(0, 16);
            setScheduledAt(localIso);
          }

          toast.info(`Draft #${post.id} loaded into composer.`);
        }
      } catch (err) {
        console.error('Failed to load draft:', err);
      } finally {
        setLoadingDraft(false);
      }
    };

    fetchDraft();
  }, [editPostId]);

  // Video / Reel detection
  const videoMedia = media.find((m) => m.media_type === 'video');
  const hasVideo = !!videoMedia;

  // Selected accounts data
  const selectedAccounts = accounts.filter((a) => selectedAccountIds.includes(a.id));
  const hasFacebook = selectedAccounts.some((a) => a.platform === 'facebook');
  const hasInstagram = selectedAccounts.some((a) => a.platform === 'instagram');
  const fbCount = selectedAccounts.filter((a) => a.platform === 'facebook').length;
  const igCount = selectedAccounts.filter((a) => a.platform === 'instagram').length;
  const hasTikTokPosting = selectedTikTokPostingIds.length > 0;
  const activeTikTokPostingAccount = tiktokPostingAccounts.find((a) => a.id === selectedTikTokPostingIds[0]);

  useEffect(() => {
    const targetId = selectedTikTokPostingIds[0];
    if (!targetId || ttWorkflow !== 'direct') {
      setTtCreator(null);
      setTtCreatorError('');
      return;
    }
    const acc = tiktokPostingAccounts.find((a) => a.id === targetId);
    if (acc && acc.direct_post !== 'available') {
      setTtCreator(null);
      setTtCreatorError(`Direct Post is unavailable (${acc.direct_post.replace(/_/g, ' ')}).`);
      return;
    }
    let active = true;
    setTtCreatorError('');
    apiClient
      .get(`/v1/social/tiktok/${targetId}/creator`, { headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' } })
      .then((res) => {
        if (!active) return;
        setTtCreator(res.data);
        if (res.data?.privacy?.length === 1 && !ttPrivacy) {
          setTtPrivacy(res.data.privacy[0]);
        }
      })
      .catch((err) => {
        if (active) setTtCreatorError(err?.response?.data?.message || 'Could not load TikTok creator settings.');
      });
    return () => {
      active = false;
    };
  }, [selectedTikTokPostingIds, ttWorkflow, tiktokPostingAccounts]);

  useEffect(() => {
    if (!videoMedia) {
      setTtVideoDuration(undefined);
    }
  }, [videoMedia?.url]);

  // Reset reel cover if video is removed
  useEffect(() => {
    if (!hasVideo && reelCover.type !== 'default') {
      setReelCover({ type: 'default', thumb_offset_ms: 0 });
    }
  }, [hasVideo, reelCover.type]);

  // Sync preview platform with active selections
  useEffect(() => {
    if (hasTikTokPosting && !hasFacebook && !hasInstagram) {
      setPreviewPlatform('tiktok');
    } else if (hasInstagram && !hasFacebook) {
      setPreviewPlatform('instagram');
    } else if (hasFacebook && !hasInstagram) {
      setPreviewPlatform('facebook');
    }
  }, [hasFacebook, hasInstagram, hasTikTokPosting]);

  // Preview target account
  const previewAccount = selectedAccounts.find((a) => a.platform === previewPlatform) || selectedAccounts[0];

  const ttDurationLimit = ttWorkflow === 'direct' ? Math.min(ttCreator?.max_duration ?? 600, 600) : 600;
  const ttValidMp4 = Boolean(videoMedia && (videoMedia.mime_type === 'video/mp4' || videoMedia.filename?.toLowerCase().endsWith('.mp4')));
  const ttValidSize = Boolean(videoMedia && (videoMedia.file_size ?? 0) <= 32 * 1024 * 1024);
  const ttValidDuration = ttVideoDuration === undefined || (ttVideoDuration >= 3 && ttVideoDuration <= ttDurationLimit);

  // Character limit calculations
  const maxChars = hasTikTokPosting ? 2200 : hasInstagram ? 2200 : hasFacebook ? 63206 : 5000;
  const isOverCharLimit = caption.length > maxChars;

  // Platform Validation Rules
  const validateForm = (isDraft: boolean = false): boolean => {
    if (selectedAccountIds.length === 0 && selectedTikTokIds.length === 0 && selectedTikTokPostingIds.length === 0) {
      toast.error('Please select at least one social media account.');
      return false;
    }

    if (isDraft) return true; // Drafts can be partial

    if (!caption.trim() && media.length === 0) {
      toast.error('Please provide a caption or upload media to publish.');
      return false;
    }

    if ((selectedTikTokIds.length > 0 || hasTikTokPosting) && !videoMedia) {
      toast.error('TikTok publishing requires an attached video.');
      return false;
    }

    if (hasTikTokPosting) {
      if (!ttValidMp4 || !ttValidSize) {
        toast.error('TikTok requires an H.264 MP4 video of 32 MiB or smaller.');
        return false;
      }
      if (!ttValidDuration) {
        toast.error(`TikTok video duration must be between 3 and ${ttDurationLimit} seconds.`);
        return false;
      }
      if (ttWorkflow === 'direct') {
        if (!ttCreator) {
          toast.error(ttCreatorError || 'TikTok creator settings are required for Direct Post.');
          return false;
        }
        if (!ttPrivacy) {
          toast.error('Please select a TikTok privacy setting.');
          return false;
        }
        if (ttBranded || (ttDisclosure && !ttOwnBrand)) {
          toast.error('Sandbox posts are private. Branded content is unavailable; select Your brand when disclosing.');
          return false;
        }
      }
      if (!ttConfirmed) {
        toast.error('Please confirm the TikTok Music Usage / posting confirmation.');
        return false;
      }
    }

    if (isOverCharLimit) {
      toast.error(
        `Caption exceeds the ${hasInstagram ? 'Instagram (2,200)' : 'Facebook (63,206)'} character limit.`
      );
      return false;
    }

    // Instagram check: Meta Graph API strictly requires media for Instagram
    if (hasInstagram && media.length === 0) {
      toast.error('Instagram requires at least one image or video. Meta does not support text-only Instagram updates.');
      return false;
    }

    if (isScheduled) {
      if (!scheduledAt) {
        toast.error('Please select a valid scheduled date and time.');
        return false;
      }
      const schedDate = new Date(scheduledAt);
      if (schedDate.getTime() <= Date.now() + 60000) {
        toast.error('Scheduled time must be at least 2 minutes in the future.');
        return false;
      }
    }

    return true;
  };

  const handleSubmit = async (action: 'publish_now' | 'schedule' | 'draft') => {
    if (action === 'draft') {
      if (!validateForm(true)) return;
    } else {
      if (!validateForm(false)) return;
    }

    setSubmitting(true);
    setPublishStatusMessage(
      action === 'publish_now'
        ? 'Publishing post across selected accounts...'
        : action === 'schedule'
        ? 'Scheduling post for automated publication...'
        : 'Saving draft...'
    );

    try {
      let anySuccess = false;

      if (selectedAccountIds.length > 0 || selectedTikTokIds.length > 0 || action !== 'publish_now') {
        const payload = {
          account_ids: selectedAccountIds,
          tiktok_connection_ids: action !== 'publish_now' ? selectedTikTokPostingIds : [],
          tiktok_business_connection_ids: selectedTikTokIds,
          content: caption,
          media: media.map((m, idx) => ({
            ...m,
            order: idx,
          })),
          publish_now: action === 'publish_now',
          scheduled_at: action === 'schedule' ? new Date(scheduledAt).toISOString() : null,
          options: {
            first_comment: firstComment.trim() || undefined,
            reel_cover: hasVideo ? reelCover : undefined,
            tiktok: hasTikTokPosting
              ? {
                  workflow: ttWorkflow,
                  privacy: ttPrivacy,
                  comment: ttInteractions.comment,
                  duet: ttInteractions.duet,
                  stitch: ttInteractions.stitch,
                  disclosure: ttDisclosure,
                  own_brand: ttOwnBrand,
                }
              : undefined,
          },
        };

        const res = await socialPlannerApi.createPost(payload);
        if (res.success) {
          anySuccess = true;
        }
      }

      if (action === 'publish_now' && selectedTikTokPostingIds.length > 0 && videoMedia?.file_path) {
        for (const ttId of selectedTikTokPostingIds) {
          const body = new FormData();
          body.append('request_id', crypto.randomUUID());
          body.append('workflow', ttWorkflow);
          body.append('confirmed', '1');
          body.append('media_path', videoMedia.file_path);
          if (ttWorkflow === 'direct') {
            body.append('caption', caption);
            body.append('privacy', ttPrivacy);
            body.append('comment', ttInteractions.comment ? '1' : '0');
            body.append('duet', ttInteractions.duet ? '1' : '0');
            body.append('stitch', ttInteractions.stitch ? '1' : '0');
            body.append('disclosure', ttDisclosure ? '1' : '0');
            body.append('own_brand', ttOwnBrand ? '1' : '0');
            body.append('branded', ttBranded ? '1' : '0');
          }
          await apiClient.post(`/v1/social/tiktok/${ttId}/posts`, body);
          anySuccess = true;
        }
      }

      if (anySuccess) {
        if (action === 'publish_now') {
          const platforms = [];
          if (hasFacebook) platforms.push(`${fbCount} Facebook Page(s)`);
          if (hasInstagram) platforms.push(`${igCount} Instagram Account(s)`);
          if (hasTikTokPosting) platforms.push(`${selectedTikTokPostingIds.length} TikTok Account(s)`);
          toast.success(`Post successfully submitted to ${platforms.join(' and ')}!`);
        } else if (action === 'schedule') {
          toast.success(`Post scheduled successfully for ${new Date(scheduledAt).toLocaleString()}!`);
        } else {
          toast.success('Draft saved successfully!');
        }

        navigate('/social-planner/calendar');
      } else {
        toast.error('Failed to submit post.');
      }
    } catch (err: any) {
      console.error('Error submitting post:', err);
      // Preserve form state so the user does NOT lose anything
      const errorMsg =
        err.response?.data?.message || err.message || 'Failed to publish post. Your draft has been preserved.';
      toast.error(errorMsg);
      setPublishStatusMessage(null);
    } finally {
      setSubmitting(false);
    }
  };

  const handleQuickRewrite = async (
    action: 'shorter' | 'longer' | 'professional' | 'engaging' | 'cta' | 'fix_grammar' | 'rewrite'
  ) => {
    if (!caption.trim()) {
      toast.error('Please write some caption text first or open the AI Copilot to generate one.');
      return;
    }
    setIsQuickRewriting(true);
    setQuickRewritingAction(action);
    try {
      const res = await socialPlannerApi.rewriteWithAi({
        text: caption.trim(),
        action,
      });
      if (res.success && res.data) {
        setCaption(res.data.improved_text);
        toast.success(res.data.explanation || 'Caption refined with AI!');
      }
    } catch (err: any) {
      toast.error(err.response?.data?.message || 'Failed to refine caption.');
    } finally {
      setIsQuickRewriting(false);
      setQuickRewritingAction('');
    }
  };

  return (
    <div className="space-y-6 max-w-7xl mx-auto pb-12">
      {/* Page Header */}
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
        <div>
          <h1 className="text-xl font-bold text-slate-800">Create & Compose Post</h1>
          <p className="text-xs text-slate-500">
            Craft engaging posts, upload media, and publish or schedule across Facebook Pages and Instagram.
          </p>
        </div>

        {/* Selected Accounts Summary Pill */}
        <div className="flex items-center gap-2 self-start sm:self-auto">
          {hasFacebook && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-blue-50 text-[#1877F2] border border-blue-200 text-xs font-semibold">
              <Facebook size={12} />
              <span>{fbCount} Facebook</span>
            </span>
          )}
          {hasInstagram && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-rose-50 text-[#E4405F] border border-rose-200 text-xs font-semibold">
              <Instagram size={12} />
              <span>{igCount} Instagram</span>
            </span>
          )}
          {hasTikTokPosting && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-slate-900 text-white border border-slate-800 text-xs font-semibold">
              <span className="text-[10px] font-black">TT</span>
              <span>{selectedTikTokPostingIds.length} TikTok</span>
            </span>
          )}
          {selectedAccountIds.length === 0 && selectedTikTokIds.length === 0 && selectedTikTokPostingIds.length === 0 && (
            <span className="inline-flex items-center gap-1.5 px-2.5 py-1 rounded-lg bg-amber-50 text-amber-700 border border-amber-200 text-xs font-semibold">
              <AlertTriangle size={12} />
              <span>No accounts selected</span>
            </span>
          )}
        </div>
      </div>

      <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
        {/* Left Column: Post Form (7 Cols) */}
        <div className="lg:col-span-7 space-y-5">
          {/* 1. Account Picker */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                1. Target Accounts
              </h2>
              <span className="text-[11px] text-slate-400">Select where to publish this post</span>
            </div>

            {loadingAccounts ? (
              <div className="flex items-center gap-2 text-xs text-slate-500 py-4">
                <Loader2 size={16} className="animate-spin text-[#166534]" /> Loading accounts...
              </div>
            ) : (
              <div className="space-y-3">
                {/* Channel Selector Cards */}
                <div className="grid grid-cols-3 gap-2">
                  {[
                    { id: 'facebook' as const, label: 'Facebook', count: accounts.filter((a) => a.platform === 'facebook').length, selected: fbCount > 0 },
                    { id: 'instagram' as const, label: 'Instagram', count: accounts.filter((a) => a.platform === 'instagram').length, selected: igCount > 0 },
                    { id: 'tiktok' as const, label: 'TikTok', count: tiktokPostingAccounts.length + tiktokAccounts.length, selected: hasTikTokPosting || selectedTikTokIds.length > 0 },
                  ].map((ch) => {
                    const active = channelTab === ch.id;
                    return (
                      <button
                        key={ch.id}
                        type="button"
                        onClick={() => setChannelTab(active ? 'all' : ch.id)}
                        className={`flex items-center justify-between px-3 py-2 rounded-xl border text-xs font-semibold transition-all cursor-pointer ${
                          active || ch.selected
                            ? 'border-[#166534] bg-emerald-50/50 text-[#172B4D]'
                            : 'border-slate-200 bg-white text-slate-600 hover:border-slate-300'
                        }`}
                      >
                        <span className="flex items-center gap-1.5">
                          {ch.id === 'facebook' ? (
                            <Facebook size={13} className="text-[#1877F2]" />
                          ) : ch.id === 'instagram' ? (
                            <Instagram size={13} className="text-[#E4405F]" />
                          ) : (
                            <span className="inline-flex items-center justify-center w-3.5 h-3.5 rounded bg-slate-900 text-white text-[8px] font-black">
                              TT
                            </span>
                          )}
                          <span>{ch.label}</span>
                        </span>
                        <span className="text-[10px] font-bold text-slate-500 bg-white border border-slate-200 rounded-md px-1.5 py-0.5">
                          {ch.count}
                        </span>
                      </button>
                    );
                  })}
                </div>

                {channelTab !== 'tiktok' && (accounts.length > 0 || (tiktokPostingAccounts.length === 0 && tiktokAccounts.length === 0)) && (
                  <AccountSelector
                    accounts={accounts}
                    selectedIds={selectedAccountIds}
                    onChange={setSelectedAccountIds}
                    filterPlatform={channelTab === 'facebook' || channelTab === 'instagram' ? channelTab : undefined}
                    multiple={true}
                    disabled={submitting}
                  />
                )}

                {channelTab !== 'facebook' && channelTab !== 'instagram' && (
                  tiktokPostingAccounts.length > 0 ? (
                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <div className="flex items-center justify-between">
                        <p className="text-[11px] font-semibold text-slate-600">Connected TikTok Accounts</p>
                        {tiktokSandbox && (
                          <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                            Sandbox · Private Only
                          </span>
                        )}
                      </div>
                      <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                        {tiktokPostingAccounts.map((tt) => {
                          const selected = selectedTikTokPostingIds.includes(tt.id);
                          const canPost = tt.direct_post === 'available' || tt.draft_upload === 'available';
                          return (
                            <button
                              key={tt.id}
                              type="button"
                              disabled={submitting || !canPost}
                              title={canPost ? 'Select TikTok account' : `Unavailable (${tt.connection_state})`}
                              onClick={() =>
                                setSelectedTikTokPostingIds((prev) =>
                                  prev.includes(tt.id) ? prev.filter((id) => id !== tt.id) : [...prev, tt.id]
                                )
                              }
                              className={`flex items-center justify-between gap-2 px-3 py-2 rounded-xl border text-left transition-all cursor-pointer ${
                                selected
                                  ? 'border-slate-900 bg-slate-900 text-white'
                                  : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                              } disabled:opacity-50`}
                            >
                              <div className="flex items-center gap-2 min-w-0">
                                <span className={`w-7 h-7 rounded-full flex items-center justify-center text-[10px] font-black shrink-0 ${
                                  selected ? 'bg-white text-slate-900' : 'bg-slate-900 text-white'
                                }`}>
                                  TT
                                </span>
                                <div className="min-w-0">
                                  <p className="text-xs font-semibold truncate">{tt.name}</p>
                                  <p className={`text-[10px] truncate ${selected ? 'text-slate-300' : 'text-slate-400'}`}>
                                    @{tt.name} · {canPost ? 'Connected' : tt.connection_state}
                                  </p>
                                </div>
                              </div>
                            </button>
                          );
                        })}
                      </div>
                    </div>
                  ) : channelTab === 'tiktok' ? (
                    <div className="p-4 rounded-xl border border-dashed border-slate-200 bg-slate-50/60 flex items-center justify-between gap-3">
                      <div>
                        <p className="text-xs font-semibold text-slate-800">No TikTok account connected</p>
                        <p className="text-[11px] text-slate-500">Connect your TikTok account to publish or send drafts.</p>
                      </div>
                      <Link
                        to="/social-planner/accounts"
                        className="px-3 py-1.5 rounded-lg bg-slate-900 hover:bg-slate-800 text-white text-xs font-semibold shrink-0"
                      >
                        Connect Account
                      </Link>
                    </div>
                  ) : null
                )}
                {channelTab !== 'facebook' && channelTab !== 'instagram' && tiktokAccounts.length > 0 && (
                  <div className="pt-2 border-t border-slate-100 space-y-1.5">
                    <p className="text-[11px] font-semibold text-slate-500">TikTok Accounts (Video Required)</p>
                    <div className="flex flex-wrap gap-2">
                      {tiktokAccounts.map((tt) => {
                        const selected = selectedTikTokIds.includes(tt.id);
                        const pubCap = tt.capabilities?.publishing;
                        const canPublish = pubCap === 'connected' || pubCap === 'available_for_testing';
                        return (
                          <button
                            key={tt.id}
                            type="button"
                            disabled={submitting || !canPublish}
                            title={canPublish ? 'Select TikTok account' : `Publishing unavailable (${pubCap || 'pending_app_approval'})`}
                            onClick={() =>
                              setSelectedTikTokIds((prev) =>
                                prev.includes(tt.id) ? prev.filter((id) => id !== tt.id) : [...prev, tt.id]
                              )
                            }
                            className={`inline-flex items-center gap-2 px-3 py-1.5 rounded-xl border text-xs font-semibold transition-all ${
                              selected
                                ? 'border-slate-900 bg-slate-900 text-white'
                                : 'border-slate-200 bg-white text-slate-700 hover:border-slate-400'
                            } disabled:opacity-50`}
                          >
                            <span className="text-[10px] font-black">TT</span>
                            <span>{tt.name}</span>
                            {!canPublish && <span className="text-[10px] opacity-75">({pubCap || 'Pending'})</span>}
                          </button>
                        );
                      })}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* 2. Content & Caption */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <div className="flex items-center gap-2">
                <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                  2. Caption & Content
                </h2>
                <button
                  type="button"
                  onClick={() => setIsCopilotOpen(true)}
                  disabled={submitting}
                  className="inline-flex items-center gap-1.5 px-3 py-1 text-[11px] font-bold bg-[#166534] hover:bg-[#14532d] text-white rounded-lg shadow-2xs transition-all hover:scale-[1.02] disabled:opacity-50"
                >
                  <Sparkles size={12} className="text-amber-300" />
                  <span>AI Copilot</span>
                </button>
              </div>

              {/* Character Counter */}
              <div className="text-[11px] font-mono">
                <span className={isOverCharLimit ? 'text-rose-600 font-bold' : 'text-slate-400'}>
                  {caption.length.toLocaleString()} / {maxChars.toLocaleString()}
                </span>
                {hasInstagram && (
                  <span className="text-[10px] text-slate-400 ml-1 font-sans">(IG limit: 2,200)</span>
                )}
              </div>
            </div>

            <div className="relative">
              <textarea
                rows={5}
                value={caption}
                onChange={(e) => setCaption(e.target.value)}
                disabled={submitting}
                placeholder="What's happening? Add your caption, hashtags (#marketing #growth), or open the AI Copilot to generate high-converting copy..."
                className={`w-full text-xs sm:text-sm p-3.5 border rounded-xl focus:ring-1 focus:outline-none resize-y text-slate-800 placeholder-slate-400 transition-colors ${
                  isOverCharLimit
                    ? 'border-rose-400 focus:ring-rose-400 bg-rose-50/20'
                    : 'border-slate-200 focus:ring-[#166534] focus:border-[#166534]'
                }`}
              />

              {isQuickRewriting && (
                <div className="absolute inset-0 bg-white/80 backdrop-blur-2xs rounded-xl flex items-center justify-center gap-2 text-xs font-semibold text-[#166534]">
                  <Loader2 size={16} className="animate-spin text-[#166534]" />
                  <span>Refining caption ({quickRewritingAction})...</span>
                </div>
              )}
            </div>

            {/* Quick AI Refine Toolbar */}
            <div className="flex flex-wrap items-center justify-between gap-2 pt-1 border-t border-slate-100">
              <div className="flex flex-wrap items-center gap-1.5">
                <span className="text-[10px] font-bold uppercase tracking-wider text-slate-400">
                  Quick AI Polish:
                </span>
                <button
                  type="button"
                  disabled={isQuickRewriting || !caption.trim() || submitting}
                  onClick={() => handleQuickRewrite('shorter')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-50 hover:bg-emerald-50 hover:text-[#166534] text-slate-600 rounded-lg border border-slate-200 transition-colors disabled:opacity-40"
                >
                  ⚡ Make Shorter
                </button>
                <button
                  type="button"
                  disabled={isQuickRewriting || !caption.trim() || submitting}
                  onClick={() => handleQuickRewrite('longer')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-50 hover:bg-emerald-50 hover:text-[#166534] text-slate-600 rounded-lg border border-slate-200 transition-colors disabled:opacity-40"
                >
                  ➕ Make Longer
                </button>
                <button
                  type="button"
                  disabled={isQuickRewriting || !caption.trim() || submitting}
                  onClick={() => handleQuickRewrite('professional')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-50 hover:bg-emerald-50 hover:text-[#166534] text-slate-600 rounded-lg border border-slate-200 transition-colors disabled:opacity-40"
                >
                  👔 Professional
                </button>
                <button
                  type="button"
                  disabled={isQuickRewriting || !caption.trim() || submitting}
                  onClick={() => handleQuickRewrite('engaging')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-50 hover:bg-emerald-50 hover:text-[#166534] text-slate-600 rounded-lg border border-slate-200 transition-colors disabled:opacity-40"
                >
                  ✨ More Engaging
                </button>
                <button
                  type="button"
                  disabled={isQuickRewriting || !caption.trim() || submitting}
                  onClick={() => handleQuickRewrite('cta')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-50 hover:bg-emerald-50 hover:text-[#166534] text-slate-600 rounded-lg border border-slate-200 transition-colors disabled:opacity-40"
                >
                  🎯 Stronger CTA
                </button>
                <button
                  type="button"
                  disabled={isQuickRewriting || !caption.trim() || submitting}
                  onClick={() => handleQuickRewrite('fix_grammar')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-50 hover:bg-emerald-50 hover:text-[#166534] text-slate-600 rounded-lg border border-slate-200 transition-colors disabled:opacity-40"
                >
                  ✓ Fix Grammar
                </button>
                <button
                  type="button"
                  disabled={isQuickRewriting || !caption.trim() || submitting}
                  onClick={() => handleQuickRewrite('rewrite')}
                  className="px-2.5 py-1 text-[11px] font-medium bg-slate-50 hover:bg-emerald-50 hover:text-[#166534] text-slate-600 rounded-lg border border-slate-200 transition-colors disabled:opacity-40"
                >
                  🔄 Rewrite
                </button>
              </div>

              <button
                type="button"
                onClick={() => setIsFirstCommentOpen(!isFirstCommentOpen)}
                className="text-[11px] font-semibold text-[#166534] hover:underline"
              >
                {isFirstCommentOpen ? 'Hide First Comment' : '+ Automated First Comment'}
              </button>
            </div>

            {/* Automated First Comment Field */}
            {isFirstCommentOpen && (
              <div className="p-3 bg-slate-50 rounded-xl border border-dashed border-slate-200 space-y-1.5 animate-in fade-in duration-150">
                <div className="flex items-center justify-between">
                  <label className="text-[11px] font-bold text-slate-700 flex items-center gap-1">
                    <span>💬 Automated First Comment</span>
                    <span className="text-[10px] font-normal text-slate-400">(Hashtags or follow-up note)</span>
                  </label>
                  <span className="text-[10px] text-slate-400 font-mono">{firstComment.length} / 500</span>
                </div>
                <textarea
                  rows={2}
                  value={firstComment}
                  onChange={(e) => setFirstComment(e.target.value)}
                  disabled={submitting}
                  placeholder="e.g. #Marketing #BrandGrowth #Trending - posted automatically right after publishing"
                  className="w-full text-xs p-2.5 bg-white border border-slate-200 rounded-lg focus:ring-1 focus:ring-[#166534] focus:outline-none resize-none"
                />
                <p className="text-[10px] text-slate-400">
                  Meta will automatically publish this comment to Facebook or Instagram immediately after the post goes live.
                </p>
              </div>
            )}
          </div>

          {/* 3. Media Upload */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                3. Photos & Videos
              </h2>
              <span className="text-[11px] text-slate-400">JPG, PNG, WEBP, GIF, MP4, MOV</span>
            </div>

            <MediaUploader media={media} onChange={setMedia} maxFiles={10} disabled={submitting} />

            {/* Instagram Specific Warning */}
            {hasInstagram && media.length === 0 && (
              <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                <div>
                  <p className="font-bold">Instagram Media Requirement</p>
                  <p className="text-[11px] text-amber-700 mt-0.5">
                    Meta Instagram Graph API does not support text-only updates. Please upload at least one image or video to publish to your connected Instagram account.
                  </p>
                </div>
              </div>
            )}

            {/* TikTok Video Validation */}
            {hasTikTokPosting && (
              <div className="space-y-2">
                {videoMedia && (
                  <video
                    className="hidden"
                    src={videoMedia.blob_url || videoMedia.stream_url || videoMedia.url}
                    onLoadedMetadata={(e) => setTtVideoDuration(e.currentTarget.duration)}
                  />
                )}
                {(!videoMedia || !ttValidMp4 || !ttValidSize || !ttValidDuration) && (
                  <div className="flex items-start gap-2.5 p-3 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-xs">
                    <AlertTriangle size={16} className="text-amber-600 shrink-0 mt-0.5" />
                    <div>
                      <p className="font-bold">TikTok Video Requirements</p>
                      <p className="text-[11px] text-amber-700 mt-0.5">
                        {!videoMedia
                          ? 'Upload an H.264 MP4 video (up to 32 MiB, 3s to 10 minutes).'
                          : !ttValidMp4
                            ? 'TikTok Content Posting requires an H.264 .mp4 video file.'
                            : !ttValidSize
                              ? 'TikTok video must be 32 MiB or smaller.'
                              : `TikTok video duration must be between 3 and ${ttDurationLimit} seconds.`}
                      </p>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* TikTok Publishing Settings (Shown dynamically when TikTok is selected) */}
          {hasTikTokPosting && (
            <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="inline-flex items-center justify-center w-6 h-6 rounded-lg bg-slate-900 text-white text-[10px] font-black">
                    TT
                  </span>
                  <div>
                    <h2 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                      Publishing Settings
                    </h2>
                    <p className="text-[11px] text-slate-400">
                      @{ttCreator?.nickname || activeTikTokPostingAccount?.name || 'tiktok'}
                    </p>
                  </div>
                </div>
                {tiktokSandbox && (
                  <span className="text-[10px] font-semibold text-amber-700 bg-amber-50 border border-amber-200 px-2 py-0.5 rounded-md">
                    Sandbox · Private Only
                  </span>
                )}
              </div>

              {/* Workflow Switcher */}
              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submitting || activeTikTokPostingAccount?.direct_post !== 'available'}
                  onClick={() => {
                    setTtWorkflow('direct');
                    setTtConfirmed(false);
                  }}
                  className={`flex-1 px-3 py-2 rounded-xl border text-xs font-bold transition-all disabled:opacity-50 ${
                    ttWorkflow === 'direct'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Direct Post
                </button>
                <button
                  type="button"
                  disabled={submitting || activeTikTokPostingAccount?.draft_upload !== 'available'}
                  onClick={() => {
                    setTtWorkflow('draft');
                    setTtConfirmed(false);
                  }}
                  className={`flex-1 px-3 py-2 rounded-xl border text-xs font-bold transition-all disabled:opacity-50 ${
                    ttWorkflow === 'draft'
                      ? 'bg-slate-900 text-white border-slate-900'
                      : 'bg-white text-slate-700 border-slate-200 hover:bg-slate-50'
                  }`}
                >
                  Send to TikTok Draft
                </button>
              </div>

              {ttWorkflow === 'direct' ? (
                ttCreatorError ? (
                  <p className="text-xs text-rose-600 font-medium">{ttCreatorError}</p>
                ) : !ttCreator ? (
                  <p className="text-xs text-slate-500">Loading TikTok creator settings…</p>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="block font-semibold text-slate-700 mb-1">Who can view this video?</label>
                      <select
                        value={ttPrivacy}
                        disabled={submitting}
                        onChange={(e) => {
                          setTtPrivacy(e.target.value);
                          setTtConfirmed(false);
                        }}
                        className="w-full sm:w-64 rounded-lg border border-slate-200 bg-white px-3 py-2 text-xs font-medium text-slate-700 focus:outline-none focus:ring-1 focus:ring-[#166534]"
                      >
                        <option value="">Choose privacy</option>
                        {ttCreator.privacy.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt === 'SELF_ONLY' ? 'Only me (Private Test)' : opt}
                          </option>
                        ))}
                      </select>
                      {(!ttCreator.privacy.length || !ttCreator.max_duration) && (
                        <p className="text-[11px] text-amber-700 mt-1">
                          TikTok has not made private posting available for this creator.
                        </p>
                      )}
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1">
                      {(['comment', 'duet', 'stitch'] as const).map((setting) => (
                        <label key={setting} className="inline-flex items-center gap-1.5 text-slate-700 font-medium">
                          <input
                            type="checkbox"
                            checked={ttInteractions[setting]}
                            disabled={submitting || !ttCreator[setting]}
                            onChange={(e) => {
                              setTtInteractions({ ...ttInteractions, [setting]: e.target.checked });
                              setTtConfirmed(false);
                            }}
                          />
                          <span className="capitalize">Allow {setting}</span>
                        </label>
                      ))}
                    </div>

                    <div className="pt-2 border-t border-slate-100 space-y-2">
                      <label
                        className="inline-flex items-center gap-2 font-semibold text-slate-700"
                        title="Required by TikTok when promoting your own brand or paid/branded content."
                      >
                        <input
                          type="checkbox"
                          checked={ttDisclosure}
                          disabled={submitting}
                          onChange={(e) => {
                            setTtDisclosure(e.target.checked);
                            setTtOwnBrand(false);
                            setTtBranded(false);
                            setTtConfirmed(false);
                          }}
                        />
                        <span>Disclose Commercial Content</span>
                        <Info size={12} className="text-slate-400" />
                      </label>
                      {ttDisclosure && (
                        <div className="pl-5 space-y-1.5">
                          <label className="flex items-center gap-2 text-slate-700">
                            <input
                              type="checkbox"
                              checked={ttOwnBrand}
                              disabled={submitting}
                              onChange={(e) => {
                                setTtOwnBrand(e.target.checked);
                                setTtConfirmed(false);
                              }}
                            />
                            Your brand
                          </label>
                          <label className="flex items-center gap-2 text-slate-700">
                            <input
                              type="checkbox"
                              checked={ttBranded}
                              disabled={submitting}
                              onChange={(e) => {
                                setTtBranded(e.target.checked);
                                setTtConfirmed(false);
                              }}
                            />
                            Branded content
                          </label>
                          {ttBranded && (
                            <p className="text-[11px] text-rose-600">
                              Branded content cannot use private visibility. Unavailable in Sandbox.
                            </p>
                          )}
                          {ttOwnBrand && (
                            <p className="text-[11px] text-slate-500">Your video will be labeled Promotional content.</p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <p className="text-xs text-slate-600">
                  Sends the video to your TikTok inbox notifications as a draft to finish editing and publish in TikTok.
                </p>
              )}

              <label className="flex items-start gap-2 pt-2 border-t border-slate-100 text-xs text-slate-700">
                <input
                  type="checkbox"
                  checked={ttConfirmed}
                  disabled={submitting}
                  onChange={(e) => setTtConfirmed(e.target.checked)}
                  className="mt-0.5"
                />
                <span>
                  {ttWorkflow === 'direct' ? (
                    <>
                      I confirm these settings. By posting, I agree to TikTok’s{' '}
                      <a
                        className="underline text-[#166534]"
                        href="https://www.tiktok.com/legal/page/global/music-usage-confirmation/en"
                        target="_blank"
                        rel="noreferrer"
                      >
                        Music Usage Confirmation
                      </a>
                      .
                    </>
                  ) : (
                    'I confirm that I want to send this video to TikTok as a draft.'
                  )}
                </span>
              </label>
            </div>
          )}

          {/* Reel Cover / Thumbnail (Displayed when video is uploaded) */}
          {hasVideo && videoMedia && (
            <ReelCoverSelector
              videoUrl={videoMedia.blob_url || videoMedia.stream_url || videoMedia.url}
              videoPath={videoMedia.file_path}
              videoFilename={videoMedia.filename}
              value={reelCover}
              onChange={setReelCover}
              hasInstagram={hasInstagram}
              hasFacebook={hasFacebook}
              disabled={submitting}
            />
          )}

          {/* 4. Scheduling Options */}
          <div className="bg-white rounded-2xl border border-slate-200/90 p-5 shadow-xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-bold uppercase tracking-wider text-slate-500">
                4. Publishing Schedule
              </h2>
              {/* Timezone Badge */}
              <div className="flex items-center gap-1 text-[11px] text-slate-500 bg-slate-100 px-2 py-0.5 rounded-md">
                <Globe size={11} className="text-slate-400" />
                <span>
                  {userTimezone} ({getTimezoneOffsetString()})
                </span>
              </div>
            </div>

            <div className="flex items-center gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsScheduled(false)}
                className={`flex-1 p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  !isScheduled
                    ? 'bg-emerald-50/60 border-emerald-500/80 text-[#166534]'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Send size={14} /> Publish Immediately
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsScheduled(true)}
                className={`flex-1 p-3 rounded-xl border text-xs font-bold flex items-center justify-center gap-2 transition-all ${
                  isScheduled
                    ? 'bg-emerald-50/60 border-emerald-500/80 text-[#166534]'
                    : 'bg-white border-slate-200 text-slate-600 hover:bg-slate-50'
                }`}
              >
                <Clock size={14} /> Schedule for Later
              </button>
            </div>

            {isScheduled && (
              <div className="pt-2 space-y-1.5 animate-fadeIn">
                <label className="block text-xs font-bold text-slate-700">
                  Select Publication Date & Time
                </label>
                <input
                  type="datetime-local"
                  min={getMinDateTime()}
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  disabled={submitting}
                  className="w-full px-3 py-2 text-xs border border-slate-200 rounded-xl focus:ring-1 focus:ring-[#166534] focus:outline-none bg-white"
                />
                <p className="text-[11px] text-slate-400">
                  The automated queue worker will dispatch your post precisely at this scheduled time in your local timezone ({userTimezone}).
                </p>
                {hasTikTokPosting && tiktokSandbox && (
                  <div className="flex items-start gap-2 p-2.5 rounded-xl bg-amber-50 border border-amber-200 text-amber-800 text-[11px]">
                    <AlertTriangle size={14} className="text-amber-600 shrink-0 mt-0.5" />
                    <span>
                      TikTok Sandbox supports immediate private test posts only. Scheduled public publishing is unavailable in Sandbox.
                    </span>
                  </div>
                )}
              </div>
            )}
          </div>

          {/* Action Bar & Publishing Status */}
          <div className="space-y-3 pt-2">
            {publishStatusMessage && (
              <div className="flex items-center gap-2 p-3 rounded-xl bg-emerald-50 border border-emerald-200 text-[#166534] text-xs font-semibold">
                <Loader2 size={15} className="animate-spin text-[#166534]" />
                <span>{publishStatusMessage}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => handleSubmit('draft')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-300 text-slate-700 hover:bg-slate-100 text-xs font-bold transition-all disabled:opacity-50"
              >
                <Save size={15} /> Save Draft
              </button>

              <div className="flex items-center gap-2">
                {isScheduled ? (
                  <button
                    type="button"
                    disabled={submitting || (hasInstagram && media.length === 0) || (hasTikTokPosting && tiktokSandbox) || isOverCharLimit}
                    onClick={() => handleSubmit('schedule')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Calendar size={16} />
                    )}
                    Schedule Post
                  </button>
                ) : (
                  <button
                    type="button"
                    disabled={submitting || (hasInstagram && media.length === 0) || isOverCharLimit}
                    onClick={() => handleSubmit('publish_now')}
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold shadow-sm transition-all disabled:opacity-50 active:scale-95 cursor-pointer disabled:cursor-not-allowed"
                  >
                    {submitting ? (
                      <Loader2 size={16} className="animate-spin" />
                    ) : (
                      <Send size={16} />
                    )}
                    Publish Now
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>

        {/* Right Column: Live Mockup Preview (5 Cols) */}
        <div className="lg:col-span-5 space-y-4 lg:sticky lg:top-6">
          <div className="bg-white rounded-2xl border border-slate-200/90 p-4 shadow-xs">
            {/* Preview header & switcher */}
            <div className="flex items-center justify-between pb-3 border-b border-slate-100 mb-4">
              <div className="flex items-center gap-1.5">
                <Eye size={15} className="text-[#166534]" />
                <span className="text-xs font-bold text-slate-800">Live Post Preview</span>
              </div>

              {/* Platform Switcher */}
              <div className="flex items-center bg-slate-100 p-0.5 rounded-xl">
                <button
                  type="button"
                  onClick={() => setPreviewPlatform('facebook')}
                  className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                    previewPlatform === 'facebook'
                      ? 'bg-white text-[#1877F2] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Facebook size={12} /> Facebook
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPlatform('instagram')}
                  className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                    previewPlatform === 'instagram'
                      ? 'bg-white text-[#E4405F] shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <Instagram size={12} /> Instagram
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPlatform('tiktok')}
                  className={`flex items-center gap-1 px-2.5 py-1 text-xs font-bold rounded-lg transition-all ${
                    previewPlatform === 'tiktok'
                      ? 'bg-white text-slate-900 shadow-2xs'
                      : 'text-slate-500 hover:text-slate-800'
                  }`}
                >
                  <span className="text-[10px] font-black">TT</span> TikTok
                </button>
              </div>
            </div>

            {/* Preview Rendering */}
            <div className="py-2">
              {previewPlatform === 'facebook' ? (
                <FacebookPostPreview
                  accountName={previewAccount?.name || 'Your Facebook Page'}
                  accountAvatar={previewAccount?.profile_picture_url}
                  content={caption}
                  media={media}
                  coverUrl={reelCover?.preview_url}
                />
              ) : previewPlatform === 'instagram' ? (
                <InstagramPostPreview
                  accountName={previewAccount?.name || 'Your Instagram Account'}
                  accountUsername={previewAccount?.username || undefined}
                  accountAvatar={previewAccount?.profile_picture_url}
                  content={caption}
                  media={media}
                  coverUrl={reelCover?.preview_url}
                />
              ) : (
                <TikTokPostPreview
                  accountName={ttCreator?.nickname || activeTikTokPostingAccount?.name || 'your_tiktok'}
                  content={caption}
                  media={media}
                  coverUrl={reelCover?.preview_url}
                  privacy={ttPrivacy}
                  workflow={ttWorkflow}
                  allowComment={ttInteractions.comment}
                  allowDuet={ttInteractions.duet}
                  allowStitch={ttInteractions.stitch}
                  isPromotional={ttDisclosure && ttOwnBrand}
                />
              )}
            </div>

            {/* Preview Notes */}
            <div className="mt-4 pt-3 border-t border-slate-100 text-[11px] text-slate-400 flex items-center gap-1.5">
              <Info size={13} className="shrink-0 text-slate-400" />
              <span>
                {previewPlatform === 'tiktok'
                  ? "Simulated TikTok preview for layout review only — not an exact replica of TikTok's live interface."
                  : 'Previews accurately simulate official Meta feed rendering and typography.'}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* AI Social Copilot Modal */}
      <AiSocialCopilotModal
        isOpen={isCopilotOpen}
        onClose={() => setIsCopilotOpen(false)}
        currentCaption={caption}
        onApplyCaption={(newCaption, newFirstComment) => {
          setCaption(newCaption);
          if (newFirstComment) {
            setFirstComment(newFirstComment);
            setIsFirstCommentOpen(true);
          }
        }}
        platform={hasInstagram && !hasFacebook ? 'instagram' : hasFacebook && !hasInstagram ? 'facebook' : 'all'}
      />
    </div>
  );
}
