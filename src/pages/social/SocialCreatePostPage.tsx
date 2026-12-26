import { useEffect, useMemo, useState } from 'react';
import { useNavigate, useSearchParams } from 'react-router-dom';
import {
  AlertTriangle,
  Calendar,
  CheckCircle2,
  Clock,
  Eye,
  Facebook,
  Globe,
  Info,
  Instagram,
  Loader2,
  Save,
  Send,
  X,
  XCircle,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { socialPlannerApi } from '../../services/socialPlannerApi';
import { SocialAccount, SocialPostMedia } from '../../types/socialPlanner';
import { MediaUploader } from '../../components/social/MediaUploader';
import { ReelCoverSelector, ReelCoverData } from '../../components/social/ReelCoverSelector';
import { FacebookPostPreview } from '../../components/social/FacebookPostPreview';
import { InstagramPostPreview } from '../../components/social/InstagramPostPreview';
import { TikTokPostPreview } from '../../components/social/TikTokPostPreview';
import { AiSocialCopilotModal } from '../../components/social/AiSocialCopilotModal';
import { CreatePostHeader } from '../../components/create-post/CreatePostHeader';
import {
  TargetAccountsCard,
  TikTokBusinessAccountItem,
  TikTokPostingAccountItem,
} from '../../components/create-post/TargetAccountsCard';
import { CaptionEditorCard } from '../../components/create-post/CaptionEditorCard';
import { PostSummaryCard } from '../../components/create-post/PostSummaryCard';
import { toast } from '../../components/ui/Toast';
import { useI18n } from '../../i18n';

interface AccountPublishResult {
  label: string;
  success: boolean;
  message: string;
}

export default function SocialCreatePostPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const navigate = useNavigate();
  const [searchParams] = useSearchParams();
  const editPostId = searchParams.get('edit') || searchParams.get('draft_id');

  // Accounts
  const [accounts, setAccounts] = useState<SocialAccount[]>([]);
  const [selectedAccountIds, setSelectedAccountIds] = useState<number[]>([]);
  const [tiktokAccounts, setTiktokAccounts] = useState<TikTokBusinessAccountItem[]>([]);
  const [selectedTikTokIds, setSelectedTikTokIds] = useState<number[]>([]);
  const [tiktokPostingAccounts, setTiktokPostingAccounts] = useState<TikTokPostingAccountItem[]>([]);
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
  const [ttBizSettings, setTtBizSettings] = useState({
    comment: true,
    duet: true,
    stitch: true,
    auto_add_music: true,
    privacy_level: 'PUBLIC_TO_EVERYONE',
  });

  // Form State
  const [caption, setCaption] = useState('');
  const [firstComment, setFirstComment] = useState('');
  const [isFirstCommentOpen, setIsFirstCommentOpen] = useState(false);
  const [media, setMedia] = useState<SocialPostMedia[]>([]);
  const [isScheduled, setIsScheduled] = useState(false);
  const [scheduledAt, setScheduledAt] = useState('');
  const [reelCover, setReelCover] = useState<ReelCoverData>({ type: 'default', thumb_offset_ms: 0 });

  // AI Copilot state
  const [isCopilotOpen, setIsCopilotOpen] = useState(false);
  const [isQuickRewriting, setIsQuickRewriting] = useState(false);
  const [quickRewritingAction, setQuickRewritingAction] = useState('');

  // UI state
  const [channelTab, setChannelTab] = useState<'all' | 'facebook' | 'instagram' | 'tiktok'>('all');
  const [previewPlatform, setPreviewPlatform] = useState<'facebook' | 'instagram' | 'tiktok'>('facebook');
  const [submitting, setSubmitting] = useState(false);
  const [publishStatusMessage, setPublishStatusMessage] = useState<string | null>(null);
  const [publishResults, setPublishResults] = useState<AccountPublishResult[]>([]);
  const [helpOpen, setHelpOpen] = useState(false);

  const userTimezone = Intl.DateTimeFormat().resolvedOptions().timeZone || 'UTC';
  const getTimezoneOffsetString = () => {
    const offsetMin = -new Date().getTimezoneOffset();
    const hours = Math.floor(Math.abs(offsetMin) / 60);
    const mins = Math.abs(offsetMin) % 60;
    const sign = offsetMin >= 0 ? '+' : '-';
    return `UTC${sign}${hours}${mins ? `:${mins}` : ''}`;
  };

  const getMinDateTime = () => {
    const d = new Date(Date.now() + 2 * 60 * 1000);
    return new Date(d.getTime() - d.getTimezoneOffset() * 60000).toISOString().slice(0, 16);
  };

  useEffect(() => {
    const fetchAccounts = async () => {
      try {
        const [res, ttRes, ttPostingRes] = await Promise.all([
          socialPlannerApi.getAccounts({ is_active: true }),
          socialPlannerApi.getTikTokBusinessStatus().catch(() => null),
          apiClient
            .get('/v1/social/tiktok', { headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' } })
            .catch(() => null),
        ]);
        if (res.success && res.data) {
          setAccounts(res.data);
          if (res.data.length > 0 && !editPostId) {
            setSelectedAccountIds([res.data[0].id]);
            setPreviewPlatform(res.data[0].platform as 'facebook' | 'instagram');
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
    void fetchAccounts();
  }, [editPostId]);

  useEffect(() => {
    if (!editPostId) return;
    const fetchDraft = async () => {
      try {
        const res = await socialPlannerApi.getPost(Number(editPostId));
        if (res.success && res.data) {
          const post = res.data;
          setCaption(post.content || '');
          if (post.options?.first_comment) {
            setFirstComment(post.options.first_comment);
            setIsFirstCommentOpen(true);
          }
          if (post.media?.length) setMedia(post.media);
          if (post.targets?.length) setSelectedAccountIds(post.targets.map((t) => t.social_account_id));
          if (post.options?.reel_cover) setReelCover(post.options.reel_cover);
          if (post.scheduled_at && post.status === 'scheduled') {
            setIsScheduled(true);
            setScheduledAt(new Date(post.scheduled_at).toISOString().slice(0, 16));
          }
          toast.info(`Draft #${post.id} loaded into composer.`);
        }
      } catch (err) {
        console.error('Failed to load draft:', err);
      }
    };
    void fetchDraft();
  }, [editPostId]);

  const videoMedia = media.find((m) => m.media_type === 'video');
  const hasVideo = !!videoMedia;
  const imageCount = media.filter((m) => m.media_type === 'image').length;
  const videoCount = media.filter((m) => m.media_type === 'video').length;

  const selectedAccounts = accounts.filter((a) => selectedAccountIds.includes(a.id));
  const hasFacebook = selectedAccounts.some((a) => a.platform === 'facebook');
  const hasInstagram = selectedAccounts.some((a) => a.platform === 'instagram');
  const fbCount = selectedAccounts.filter((a) => a.platform === 'facebook').length;
  const igCount = selectedAccounts.filter((a) => a.platform === 'instagram').length;
  const hasTikTokPosting = selectedTikTokPostingIds.length > 0;
  const hasTikTokBusiness = selectedTikTokIds.length > 0;
  const hasAnyTikTok = hasTikTokPosting || hasTikTokBusiness;
  const activeTikTokPostingAccount = tiktokPostingAccounts.find(
    (a) => a.id === selectedTikTokPostingIds[0],
  );
  const activeTikTokBusinessAccount = tiktokAccounts.find(
    (a) => a.id === selectedTikTokIds[0],
  );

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
      .get(`/v1/social/tiktok/${targetId}/creator`, {
        headers: { 'X-Skip-Loader': 'true', 'X-Skip-Toast': 'true' },
      })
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
    if (!videoMedia) setTtVideoDuration(undefined);
  }, [videoMedia?.url]);

  useEffect(() => {
    if (!hasVideo && reelCover.type !== 'default') {
      setReelCover({ type: 'default', thumb_offset_ms: 0 });
    }
  }, [hasVideo, reelCover.type]);

  useEffect(() => {
    if (hasAnyTikTok && !hasFacebook && !hasInstagram) setPreviewPlatform('tiktok');
    else if (hasInstagram && !hasFacebook) setPreviewPlatform('instagram');
    else if (hasFacebook && !hasInstagram) setPreviewPlatform('facebook');
  }, [hasFacebook, hasInstagram, hasAnyTikTok]);

  const previewAccount =
    selectedAccounts.find((a) => a.platform === previewPlatform) || selectedAccounts[0];

  const ttDurationLimit = ttWorkflow === 'direct' ? Math.min(ttCreator?.max_duration ?? 600, 600) : 600;
  const ttValidMp4 = Boolean(
    videoMedia &&
      (videoMedia.mime_type === 'video/mp4' || videoMedia.filename?.toLowerCase().endsWith('.mp4')),
  );
  const ttValidSize = Boolean(videoMedia && (videoMedia.file_size ?? 0) <= 32 * 1024 * 1024);
  const ttValidDuration =
    ttVideoDuration === undefined || (ttVideoDuration >= 3 && ttVideoDuration <= ttDurationLimit);

  const maxChars = hasAnyTikTok ? 2200 : hasInstagram ? 2200 : hasFacebook ? 63206 : 5000;
  const isOverCharLimit = caption.length > maxChars;

  const summaryWarnings = useMemo(() => {
    const w: string[] = [];
    if (
      selectedAccountIds.length === 0 &&
      selectedTikTokIds.length === 0 &&
      selectedTikTokPostingIds.length === 0
    ) {
      w.push('Select at least one target account.');
    }
    if (!caption.trim() && media.length === 0) {
      w.push('Add a caption or upload media.');
    }
    if (isOverCharLimit) {
      w.push(`Caption exceeds ${maxChars.toLocaleString()} character limit.`);
    }
    if (hasInstagram && media.length === 0) {
      w.push('Instagram requires at least one image or video.');
    }
    if (hasTikTokBusiness && media.length === 0) {
      w.push('TikTok Business requires at least one video or image.');
    }
    if (hasTikTokPosting) {
      if (!videoMedia || !ttValidMp4 || !ttValidSize || !ttValidDuration) {
        w.push('TikTok requires an H.264 MP4 video (≤ 32 MiB, 3s–10m).');
      }
      if (ttWorkflow === 'direct' && !ttPrivacy) {
        w.push('Select a TikTok privacy setting.');
      }
      if (!ttConfirmed) {
        w.push('Confirm TikTok Music Usage / posting agreement.');
      }
    }
    if (isScheduled && !scheduledAt) {
      w.push('Select a scheduled date and time.');
    }
    return w;
  }, [
    selectedAccountIds.length,
    selectedTikTokIds.length,
    selectedTikTokPostingIds.length,
    caption,
    media.length,
    isOverCharLimit,
    maxChars,
    hasInstagram,
    hasTikTokBusiness,
    hasTikTokPosting,
    videoMedia,
    ttValidMp4,
    ttValidSize,
    ttValidDuration,
    ttWorkflow,
    ttPrivacy,
    ttConfirmed,
    isScheduled,
    scheduledAt,
  ]);

  const validateForm = (isDraft = false): boolean => {
    if (
      selectedAccountIds.length === 0 &&
      selectedTikTokIds.length === 0 &&
      selectedTikTokPostingIds.length === 0
    ) {
      toast.error('Please select at least one social media account.');
      return false;
    }
    if (isDraft) return true;
    if (!caption.trim() && media.length === 0) {
      toast.error('Please provide a caption or upload media to publish.');
      return false;
    }
    if (hasTikTokBusiness && media.length === 0) {
      toast.error('TikTok Business publishing requires at least one video or image.');
      return false;
    }
    if (hasTikTokPosting && !videoMedia) {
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
          toast.error('Sandbox posts are private. Branded content is unavailable.');
          return false;
        }
      }
      if (!ttConfirmed) {
        toast.error('Please confirm the TikTok Music Usage / posting confirmation.');
        return false;
      }
    }
    if (isOverCharLimit) {
      toast.error(`Caption exceeds the ${maxChars.toLocaleString()} character limit.`);
      return false;
    }
    if (hasInstagram && media.length === 0) {
      toast.error('Instagram requires at least one image or video.');
      return false;
    }
    if (isScheduled) {
      if (!scheduledAt) {
        toast.error('Please select a valid scheduled date and time.');
        return false;
      }
      if (new Date(scheduledAt).getTime() <= Date.now() + 60000) {
        toast.error('Scheduled time must be at least 2 minutes in the future.');
        return false;
      }
    }
    return true;
  };

  const handleSubmit = async (action: 'publish_now' | 'schedule' | 'draft') => {
    if (!validateForm(action === 'draft')) return;

    setSubmitting(true);
    setPublishResults([]);
    setPublishStatusMessage(
      action === 'publish_now'
        ? 'Publishing post across selected accounts…'
        : action === 'schedule'
          ? 'Scheduling post for automated publication…'
          : 'Saving draft…',
    );

    const results: AccountPublishResult[] = [];
    let anyFailure = false;

    try {
      if (selectedAccountIds.length > 0 || selectedTikTokIds.length > 0 || action !== 'publish_now') {
        try {
          const payload = {
            account_ids: selectedAccountIds,
            tiktok_connection_ids: action !== 'publish_now' ? selectedTikTokPostingIds : [],
            tiktok_business_connection_ids: selectedTikTokIds,
            content: caption,
            media: media.map((m, idx) => ({ ...m, order: idx })),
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
                    branded: ttBranded,
                  }
                : undefined,
              tiktok_business: hasTikTokBusiness
                ? {
                    comment: ttBizSettings.comment,
                    duet: ttBizSettings.duet,
                    stitch: ttBizSettings.stitch,
                    auto_add_music: ttBizSettings.auto_add_music,
                    privacy_level: ttBizSettings.privacy_level,
                  }
                : undefined,
            },
          };

          const res = await socialPlannerApi.createPost(payload);
          if (res.success) {
            if (selectedAccountIds.length > 0) {
              results.push({
                label: `Meta (${fbCount} Facebook, ${igCount} Instagram)`,
                success: true,
                message:
                  action === 'publish_now'
                    ? 'Submitted for publication.'
                    : action === 'schedule'
                      ? 'Scheduled successfully.'
                      : 'Draft saved.',
              });
            }
            if (selectedTikTokIds.length > 0) {
              results.push({
                label: `TikTok Business (${selectedTikTokIds.length})`,
                success: true,
                message:
                  action === 'publish_now'
                    ? 'Submitted to TikTok Business API.'
                    : action === 'schedule'
                      ? 'Scheduled for TikTok Business.'
                      : 'Draft saved.',
              });
            }
          } else {
            anyFailure = true;
            results.push({
              label: 'Meta Accounts',
              success: false,
              message: res.message || 'Meta submission failed.',
            });
          }
        } catch (err: any) {
          anyFailure = true;
          results.push({
            label: 'Meta Accounts',
            success: false,
            message: err?.response?.data?.message || err?.message || 'Meta publishing failed.',
          });
        }
      }

      if (action === 'publish_now' && selectedTikTokPostingIds.length > 0 && videoMedia?.file_path) {
        for (const ttId of selectedTikTokPostingIds) {
          const ttAcc = tiktokPostingAccounts.find((t) => t.id === ttId);
          try {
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
            results.push({
              label: `TikTok (@${ttAcc?.name || ttId})`,
              success: true,
              message: ttWorkflow === 'draft' ? 'Sent to TikTok Draft.' : 'Submitted to TikTok.',
            });
          } catch (err: any) {
            anyFailure = true;
            results.push({
              label: `TikTok (@${ttAcc?.name || ttId})`,
              success: false,
              message: err?.response?.data?.message || err?.message || 'TikTok upload failed.',
            });
          }
        }
      }

      setPublishResults(results);

      const anySuccess = results.some((r) => r.success);
      if (anySuccess && !anyFailure) {
        if (action === 'publish_now') {
          toast.success('Post submitted successfully!');
        } else if (action === 'schedule') {
          toast.success(`Post scheduled for ${new Date(scheduledAt).toLocaleString()}!`);
        } else {
          toast.success('Draft saved successfully!');
        }
        navigate('/social-planner/calendar');
      } else if (anySuccess && anyFailure) {
        toast.error('Some accounts failed to publish. Review the per-account results below.');
      } else if (anyFailure) {
        toast.error(results[0]?.message || 'Failed to publish post.');
      }
    } finally {
      setSubmitting(false);
      setPublishStatusMessage(null);
    }
  };

  const handleQuickRewrite = async (
    action: 'shorter' | 'longer' | 'professional' | 'engaging' | 'cta' | 'fix_grammar' | 'rewrite',
  ) => {
    if (!caption.trim()) {
      toast.error('Please write some caption text first or open AI Copilot.');
      return;
    }
    setIsQuickRewriting(true);
    setQuickRewritingAction(action);
    try {
      const res = await socialPlannerApi.rewriteWithAi({ text: caption.trim(), action });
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

  const publishDisabled =
    (hasInstagram && media.length === 0) ||
    (isScheduled && hasTikTokPosting && tiktokSandbox) ||
    isOverCharLimit;

  return (
    <div className="mx-auto max-w-7xl space-y-5 pb-12">
      <CreatePostHeader
        isScheduled={isScheduled}
        submitting={submitting}
        publishDisabled={publishDisabled}
        onSaveDraft={() => void handleSubmit('draft')}
        onPublish={() => void handleSubmit(isScheduled ? 'schedule' : 'publish_now')}
        onOpenHelp={() => setHelpOpen(true)}
      />

      {publishResults.length > 0 && (
        <div className="space-y-2 rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs">
          <div className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            Publishing Results
          </div>
          <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
            {publishResults.map((res, idx) => (
              <div
                key={idx}
                className={`flex items-start gap-2 rounded-lg border p-2.5 text-xs ${
                  res.success
                    ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                    : 'border-red-200 bg-red-50 text-[#DC2626]'
                }`}
              >
                {res.success ? (
                  <CheckCircle2 size={14} className="mt-0.5 shrink-0" />
                ) : (
                  <XCircle size={14} className="mt-0.5 shrink-0" />
                )}
                <div className="min-w-0">
                  <div className="font-semibold">{res.label}</div>
                  <div className="text-[11px] opacity-90">{res.message}</div>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      <div className="grid grid-cols-1 items-start gap-6 lg:grid-cols-12">
        {/* Left Column (~60%, 7 Cols) */}
        <div className="min-w-0 space-y-5 lg:col-span-7">
          <TargetAccountsCard
            loading={loadingAccounts}
            disabled={submitting}
            channelTab={channelTab}
            setChannelTab={setChannelTab}
            accounts={accounts}
            selectedAccountIds={selectedAccountIds}
            onChangeAccountIds={setSelectedAccountIds}
            tiktokPostingAccounts={tiktokPostingAccounts}
            selectedTikTokPostingIds={selectedTikTokPostingIds}
            onChangeTikTokPostingIds={setSelectedTikTokPostingIds}
            tiktokBusinessAccounts={tiktokAccounts}
            selectedTikTokBusinessIds={selectedTikTokIds}
            onChangeTikTokBusinessIds={setSelectedTikTokIds}
            tiktokSandbox={tiktokSandbox}
          />

          <CaptionEditorCard
            caption={caption}
            onChangeCaption={setCaption}
            firstComment={firstComment}
            onChangeFirstComment={setFirstComment}
            isFirstCommentOpen={isFirstCommentOpen}
            onToggleFirstComment={() => setIsFirstCommentOpen((v) => !v)}
            maxChars={maxChars}
            isOverCharLimit={isOverCharLimit}
            hasFacebook={hasFacebook}
            hasInstagram={hasInstagram}
            hasTikTok={hasAnyTikTok}
            submitting={submitting}
            isQuickRewriting={isQuickRewriting}
            quickRewritingAction={quickRewritingAction}
            onQuickRewrite={(a) => void handleQuickRewrite(a)}
            onOpenCopilot={() => setIsCopilotOpen(true)}
          />

          {/* 3. Photos & Videos */}
          <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-3">
            <div className="flex items-center justify-between">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                {tr('3. Photos & videos', '3. الصور ومقاطع الفيديو')}
              </h2>
              <span className="text-[11px] text-[#64748B]">JPG, PNG, WEBP, GIF, MP4, MOV</span>
            </div>

            <MediaUploader media={media} onChange={setMedia} maxFiles={10} disabled={submitting} />

            {hasInstagram && media.length === 0 && (
              <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[#D97706]">
                <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                <div>
                  <p className="font-semibold text-[#172033]">{tr('Instagram media requirement', 'متطلب وسائط إنستغرام')}</p>
                  <p className="mt-0.5 text-[11px]">
                    {tr(
                      'Instagram Graph API requires at least one image or video per post.',
                      'يتطلب إنستغرام وجود صورة واحدة أو مقطع فيديو واحد على الأقل لكل منشور.',
                    )}
                  </p>
                </div>
              </div>
            )}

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
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-3 text-xs text-[#D97706]">
                    <AlertTriangle size={15} className="mt-0.5 shrink-0" />
                    <div>
                      <p className="font-semibold text-[#172033]">TikTok Video Requirements</p>
                      <p className="mt-0.5 text-[11px]">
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
          </section>

          {/* TikTok Publishing Settings */}
          {hasTikTokPosting && (
            <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2.5">
                  <span className="inline-flex h-7 w-7 items-center justify-center rounded-lg bg-[#172033] text-[10px] font-black text-white">
                    TT
                  </span>
                  <div>
                    <h2 className="text-xs font-semibold uppercase tracking-wider text-[#172033]">
                      TikTok Publishing Settings
                    </h2>
                    <p className="text-[11px] text-[#64748B]">
                      @{ttCreator?.nickname || activeTikTokPostingAccount?.name || 'tiktok'}
                    </p>
                  </div>
                </div>
                {tiktokSandbox && (
                  <span className="rounded-md border border-amber-200 bg-amber-50 px-2 py-0.5 text-[10px] font-semibold text-[#D97706]">
                    Sandbox · Private Only
                  </span>
                )}
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  disabled={submitting || activeTikTokPostingAccount?.direct_post !== 'available'}
                  onClick={() => {
                    setTtWorkflow('direct');
                    setTtConfirmed(false);
                  }}
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                    ttWorkflow === 'direct'
                      ? 'border-[#172033] bg-[#172033] text-white'
                      : 'border-[#E5EAF0] bg-white text-[#172033] hover:bg-[#F8FAFC]'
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
                  className={`flex-1 rounded-xl border px-3 py-2 text-xs font-semibold transition disabled:opacity-50 ${
                    ttWorkflow === 'draft'
                      ? 'border-[#172033] bg-[#172033] text-white'
                      : 'border-[#E5EAF0] bg-white text-[#172033] hover:bg-[#F8FAFC]'
                  }`}
                >
                  Send to TikTok Draft
                </button>
              </div>

              {ttWorkflow === 'direct' ? (
                ttCreatorError ? (
                  <p className="text-xs font-medium text-[#DC2626]">{ttCreatorError}</p>
                ) : !ttCreator ? (
                  <p className="text-xs text-[#64748B]">Loading TikTok creator settings…</p>
                ) : (
                  <div className="space-y-3 text-xs">
                    <div>
                      <label className="mb-1 block font-semibold text-[#172033]">
                        Who can view this video?
                      </label>
                      <select
                        value={ttPrivacy}
                        disabled={submitting}
                        onChange={(e) => {
                          setTtPrivacy(e.target.value);
                          setTtConfirmed(false);
                        }}
                        className="w-full rounded-lg border border-[#E5EAF0] bg-white px-3 py-2 text-xs font-medium text-[#172033] outline-none focus:border-[#059669] sm:w-64"
                      >
                        <option value="">Choose privacy</option>
                        {ttCreator.privacy.map((opt) => (
                          <option key={opt} value={opt}>
                            {opt === 'SELF_ONLY' ? 'Only me (Private Test)' : opt}
                          </option>
                        ))}
                      </select>
                    </div>

                    <div className="flex flex-wrap gap-4 pt-1">
                      {(['comment', 'duet', 'stitch'] as const).map((setting) => (
                        <label
                          key={setting}
                          className="inline-flex items-center gap-1.5 font-medium text-[#172033]"
                        >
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

                    <div className="space-y-2 border-t border-[#E5EAF0] pt-2">
                      <label className="inline-flex items-center gap-2 font-semibold text-[#172033]">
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
                      </label>
                      {ttDisclosure && (
                        <div className="space-y-1.5 pl-5">
                          <label className="flex items-center gap-2 text-[#172033]">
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
                          <label className="flex items-center gap-2 text-[#172033]">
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
                            <p className="text-[11px] text-[#DC2626]">
                              Branded content cannot use private visibility. Unavailable in Sandbox.
                            </p>
                          )}
                        </div>
                      )}
                    </div>
                  </div>
                )
              ) : (
                <p className="text-xs text-[#64748B]">
                  Sends the video to your TikTok inbox notifications as a draft to finish editing.
                </p>
              )}

              <label className="flex items-start gap-2 border-t border-[#E5EAF0] pt-2.5 text-xs text-[#172033]">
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
                        className="text-[#059669] underline"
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
            </section>
          )}

          {hasTikTokBusiness && !hasTikTokPosting && (
            <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-3">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div className="flex items-center gap-2">
                  <span className="grid h-6 w-6 place-items-center rounded bg-[#172033] text-[10px] font-black text-white">
                    TT
                  </span>
                  <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                    TikTok Business Settings
                  </h2>
                </div>
                <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
                  {activeTikTokBusinessAccount?.username
                    ? `@${activeTikTokBusinessAccount.username}`
                    : activeTikTokBusinessAccount?.name || 'Business Account'}
                </span>
              </div>

              <p className="text-xs text-[#64748B]">
                Supports MP4/MOV/WebM videos or JPG/WEBP photo carousels (up to 2,200 caption characters).
              </p>

              {!hasVideo && imageCount > 0 && (
                <div>
                  <label className="mb-1 block text-xs font-semibold text-[#172033]">
                    Photo Post Privacy
                  </label>
                  <select
                    value={ttBizSettings.privacy_level}
                    disabled={submitting}
                    onChange={(e) =>
                      setTtBizSettings((prev) => ({ ...prev, privacy_level: e.target.value }))
                    }
                    className="w-full rounded-lg border border-[#E5EAF0] bg-white px-3 py-2 text-xs font-medium text-[#172033] outline-none focus:border-[#059669] sm:w-64"
                  >
                    <option value="PUBLIC_TO_EVERYONE">Public to Everyone</option>
                    <option value="MUTUAL_FOLLOW_FRIENDS">Friends (Mutual Followers)</option>
                    <option value="FOLLOWER_OF_CREATOR">Followers</option>
                    <option value="SELF_ONLY">Only Me (Private)</option>
                  </select>
                </div>
              )}

              <div className="flex flex-wrap gap-4 pt-1 text-xs">
                <label className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
                  <input
                    type="checkbox"
                    checked={ttBizSettings.comment}
                    disabled={submitting}
                    onChange={(e) =>
                      setTtBizSettings((prev) => ({ ...prev, comment: e.target.checked }))
                    }
                  />
                  <span>Allow Comments</span>
                </label>

                {hasVideo || imageCount === 0 ? (
                  <>
                    <label className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
                      <input
                        type="checkbox"
                        checked={ttBizSettings.duet}
                        disabled={submitting}
                        onChange={(e) =>
                          setTtBizSettings((prev) => ({ ...prev, duet: e.target.checked }))
                        }
                      />
                      <span>Allow Duet</span>
                    </label>
                    <label className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
                      <input
                        type="checkbox"
                        checked={ttBizSettings.stitch}
                        disabled={submitting}
                        onChange={(e) =>
                          setTtBizSettings((prev) => ({ ...prev, stitch: e.target.checked }))
                        }
                      />
                      <span>Allow Stitch</span>
                    </label>
                  </>
                ) : (
                  <label className="inline-flex items-center gap-1.5 font-medium text-[#172033]">
                    <input
                      type="checkbox"
                      checked={ttBizSettings.auto_add_music}
                      disabled={submitting}
                      onChange={(e) =>
                        setTtBizSettings((prev) => ({ ...prev, auto_add_music: e.target.checked }))
                      }
                    />
                    <span>Auto-add Music</span>
                  </label>
                )}
              </div>
            </section>
          )}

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

          {/* 5. Publishing Schedule */}
          <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
                {tr('5. Publishing schedule', '5. جدولة النشر')}
              </h2>
              <div className="flex items-center gap-1 rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-2 py-0.5 text-[11px] text-[#64748B]">
                <Globe size={11} />
                <span>
                  {userTimezone} ({getTimezoneOffsetString()})
                </span>
              </div>
            </div>

            <div className="grid grid-cols-1 gap-2.5 sm:grid-cols-2">
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsScheduled(false)}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                  !isScheduled
                    ? 'border-[#059669] bg-emerald-50/60 text-[#059669]'
                    : 'border-[#E5EAF0] bg-white text-[#64748B] hover:bg-[#F8FAFC]'
                }`}
              >
                <Send size={14} />
                <span>{tr('Publish immediately', 'النشر فوراً')}</span>
              </button>
              <button
                type="button"
                disabled={submitting}
                onClick={() => setIsScheduled(true)}
                className={`flex items-center justify-center gap-2 rounded-xl border p-3 text-xs font-semibold transition ${
                  isScheduled
                    ? 'border-[#059669] bg-emerald-50/60 text-[#059669]'
                    : 'border-[#E5EAF0] bg-white text-[#64748B] hover:bg-[#F8FAFC]'
                }`}
              >
                <Clock size={14} />
                <span>{tr('Schedule for later', 'الجدولة لوقت لاحق')}</span>
              </button>
            </div>

            {isScheduled && (
              <div className="space-y-1.5 pt-1">
                <label className="block text-xs font-semibold text-[#172033]">
                  Publication Date &amp; Time
                </label>
                <input
                  type="datetime-local"
                  min={getMinDateTime()}
                  value={scheduledAt}
                  onChange={(e) => setScheduledAt(e.target.value)}
                  disabled={submitting}
                  className="w-full rounded-xl border border-[#E5EAF0] bg-white px-3 py-2 text-xs text-[#172033] outline-none focus:border-[#059669]"
                />
                {hasTikTokPosting && tiktokSandbox && (
                  <div className="flex items-start gap-2 rounded-xl border border-amber-200 bg-amber-50 p-2.5 text-[11px] text-[#D97706]">
                    <AlertTriangle size={14} className="mt-0.5 shrink-0" />
                    <span>
                      TikTok Sandbox supports immediate private test posts only. Scheduled public
                      publishing is unavailable in Sandbox.
                    </span>
                  </div>
                )}
              </div>
            )}
          </section>

          {/* Bottom Action Bar */}
          <div className="space-y-3 pt-1">
            {publishStatusMessage && (
              <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50 p-3 text-xs font-semibold text-[#059669]">
                <Loader2 size={14} className="animate-spin" />
                <span>{publishStatusMessage}</span>
              </div>
            )}

            <div className="flex flex-wrap items-center justify-between gap-3">
              <button
                type="button"
                disabled={submitting}
                onClick={() => void handleSubmit('draft')}
                className="inline-flex h-10 items-center gap-1.5 rounded-xl border border-[#E5EAF0] bg-white px-4 text-xs font-semibold text-[#172033] transition hover:bg-[#F8FAFC] disabled:opacity-50"
              >
                <Save size={14} />
                <span>{tr('Save as draft', 'حفظ كمسودة')}</span>
              </button>

              <button
                type="button"
                disabled={submitting || publishDisabled}
                onClick={() => void handleSubmit(isScheduled ? 'schedule' : 'publish_now')}
                className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#059669] px-5 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
              >
                {submitting ? (
                  <Loader2 size={15} className="animate-spin" />
                ) : isScheduled ? (
                  <Calendar size={15} />
                ) : (
                  <Send size={15} />
                )}
                <span>{isScheduled ? tr('Schedule post', 'جدولة المنشور') : tr('Publish now', 'نشر الآن')}</span>
              </button>
            </div>
          </div>
        </div>

        {/* Right Column: Live Post Preview + Post Summary (~40%, 5 Cols) */}
        <div className="min-w-0 space-y-4 lg:sticky lg:top-6 lg:col-span-5">
          <div className="rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs">
            <div className="mb-4 space-y-3">
              <div className="flex items-center gap-1.5">
                <Eye size={15} className="text-[#059669]" />
                <span className="text-xs font-semibold text-[#172033]">{tr('Live post preview', 'معاينة المنشور المباشرة')}</span>
              </div>

              <div className="grid grid-cols-3 border-b border-[#E5EAF0]">
                <button
                  type="button"
                  onClick={() => setPreviewPlatform('facebook')}
                  className={`flex items-center justify-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
                    previewPlatform === 'facebook'
                      ? 'border-[#1877F2] text-[#1877F2]'
                      : 'border-transparent text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  <Facebook size={13} />
                  <span>{tr('Facebook', 'فيسبوك')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPlatform('instagram')}
                  className={`flex items-center justify-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
                    previewPlatform === 'instagram'
                      ? 'border-[#E4405F] text-[#E4405F]'
                      : 'border-transparent text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  <Instagram size={13} />
                  <span>{tr('Instagram', 'إنستغرام')}</span>
                </button>
                <button
                  type="button"
                  onClick={() => setPreviewPlatform('tiktok')}
                  className={`flex items-center justify-center gap-1.5 border-b-2 pb-2.5 text-xs font-semibold transition ${
                    previewPlatform === 'tiktok'
                      ? 'border-[#172033] text-[#172033]'
                      : 'border-transparent text-[#64748B] hover:text-[#172033]'
                  }`}
                >
                  <span className="inline-flex h-4 w-4 items-center justify-center rounded bg-[#172033] text-[8px] font-black text-white">
                    TT
                  </span>
                  <span>{tr('TikTok', 'تيك توك')}</span>
                </button>
              </div>
            </div>

            <div className="py-1">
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
                  accountName={
                    ttCreator?.nickname ||
                    activeTikTokPostingAccount?.name ||
                    activeTikTokBusinessAccount?.username ||
                    activeTikTokBusinessAccount?.name ||
                    'your_tiktok'
                  }
                  content={caption}
                  media={media}
                  coverUrl={reelCover?.preview_url}
                  privacy={hasTikTokBusiness && !hasTikTokPosting ? ttBizSettings.privacy_level : ttPrivacy}
                  workflow={ttWorkflow}
                  allowComment={hasTikTokBusiness && !hasTikTokPosting ? ttBizSettings.comment : ttInteractions.comment}
                  allowDuet={hasTikTokBusiness && !hasTikTokPosting ? ttBizSettings.duet : ttInteractions.duet}
                  allowStitch={hasTikTokBusiness && !hasTikTokPosting ? ttBizSettings.stitch : ttInteractions.stitch}
                  isPromotional={ttDisclosure && ttOwnBrand}
                />
              )}
            </div>

            <div className="mt-4 flex items-center gap-1.5 border-t border-[#E5EAF0] pt-3 text-[11px] text-[#64748B]">
              <Info size={13} className="shrink-0" />
              <span>
                {previewPlatform === 'tiktok'
                  ? "Simulated TikTok preview for layout review — not an exact replica of TikTok's live UI."
                  : 'Previews approximate Meta feed rendering and may vary slightly across devices.'}
              </span>
            </div>
          </div>

          <PostSummaryCard
            fbCount={fbCount}
            igCount={igCount}
            ttCount={selectedTikTokPostingIds.length + selectedTikTokIds.length}
            mediaCount={media.length}
            videoCount={videoCount}
            imageCount={imageCount}
            isScheduled={isScheduled}
            scheduledAt={scheduledAt}
            timezone={`${userTimezone} (${getTimezoneOffsetString()})`}
            warnings={summaryWarnings}
          />
        </div>
      </div>

      {/* Help Modal */}
      {helpOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#172033]">Publishing Guidelines</h3>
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
                <strong className="text-[#172033]">Facebook:</strong> Supports text, images, videos,
                and up to 10 carousel items (max 63,206 chars).
              </li>
              <li>
                <strong className="text-[#172033]">Instagram:</strong> Requires at least one image or
                video (max 2,200 chars).
              </li>
              <li>
                <strong className="text-[#172033]">TikTok:</strong> Requires an H.264 MP4 video (≤ 32
                MiB, 3s–10m). Sandbox mode publishes privately or as a draft.
              </li>
            </ul>
            <div className="flex justify-end pt-1">
              <button
                type="button"
                onClick={() => setHelpOpen(false)}
                className="h-8 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white"
              >
                Close
              </button>
            </div>
          </div>
        </div>
      )}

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
        platform={
          hasInstagram && !hasFacebook
            ? 'instagram'
            : hasFacebook && !hasInstagram
              ? 'facebook'
              : 'all'
        }
      />
    </div>
  );
}
