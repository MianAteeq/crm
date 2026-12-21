import { useEffect, useState } from 'react';
import {
  CheckCircle2,
  Hash,
  Image as ImageIcon,
  Loader2,
  Plus,
  RefreshCw,
  Send,
  Sparkles,
  Trash2,
  Video,
} from 'lucide-react';
import { tiktokBusinessApi } from '../../services/tiktokBusinessApi';
import { toast } from '../ui/Toast';

interface TikTokPublishPanelProps {
  connectionId?: number;
  accountName?: string;
  onPublished?: () => Promise<void>;
}

export function TikTokPublishPanel({
  connectionId,
  accountName,
  onPublished,
}: TikTokPublishPanelProps) {
  const [mode, setMode] = useState<'video' | 'photo'>('video');
  const [videoUrl, setVideoUrl] = useState('');
  const [photoUrls, setPhotoUrls] = useState<string[]>(['']);
  const [caption, setCaption] = useState('');
  const [disableComment, setDisableComment] = useState(false);
  const [disableDuet, setDisableDuet] = useState(false);
  const [disableStitch, setDisableStitch] = useState(false);
  const [autoAddMusic, setAutoAddMusic] = useState(true);
  const [privacyLevel, setPrivacyLevel] = useState('PUBLIC_TO_EVERYONE');
  const [privacyOptions, setPrivacyOptions] = useState<string[]>([
    'PUBLIC_TO_EVERYONE',
    'MUTUAL_FOLLOW_FRIENDS',
    'FOLLOWER_OF_CREATOR',
    'SELF_ONLY',
  ]);

  const [hashtagQuery, setHashtagQuery] = useState('');
  const [suggestedTags, setSuggestedTags] = useState<string[]>([]);
  const [loadingTags, setLoadingTags] = useState(false);

  const [publishing, setPublishing] = useState(false);
  const [publishId, setPublishId] = useState('');
  const [publishStatus, setPublishStatus] = useState<string>('');
  const [checkingStatus, setCheckingStatus] = useState(false);

  useEffect(() => {
    if (!connectionId) return;
    tiktokBusinessApi
      .getVideoSettings(connectionId)
      .then((res) => {
        const opts = res?.data?.privacy_level_options || res?.privacy_level_options;
        if (Array.isArray(opts) && opts.length > 0) {
          setPrivacyOptions(opts);
          setPrivacyLevel(opts[0]);
        }
      })
      .catch(() => {
        // Use default privacy options if settings endpoint is unavailable
      });
  }, [connectionId]);

  if (!connectionId) {
    return (
      <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] py-8 text-center text-xs text-[#64748B]">
        Connect your TikTok Business Account above to publish videos or photo carousels directly.
      </div>
    );
  }

  const handleSuggestHashtags = async () => {
    const kw = hashtagQuery.trim();
    if (!kw) return;
    setLoadingTags(true);
    try {
      const res = await tiktokBusinessApi.suggestHashtags(connectionId, kw);
      const raw = res?.data?.suggestions || res?.data?.hashtags || res?.hashtags || [];
      const tags = (Array.isArray(raw) ? raw : [])
        .map((item: any) => (typeof item === 'string' ? item : item?.hashtag_name || item?.name || ''))
        .filter(Boolean);
      setSuggestedTags(tags);
      if (tags.length === 0) toast.info('No hashtag suggestions returned for that keyword.');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not fetch TikTok hashtag suggestions.');
    } finally {
      setLoadingTags(false);
    }
  };

  const appendHashtag = (tag: string) => {
    const clean = tag.startsWith('#') ? tag : `#${tag}`;
    setCaption((prev) => (prev.trim() ? `${prev.trim()} ${clean}` : clean));
  };

  const handlePublish = async () => {
    if (mode === 'video' && !videoUrl.trim()) {
      toast.error('Enter a publicly accessible MP4 video URL.');
      return;
    }
    const cleanPhotos = photoUrls.map((u) => u.trim()).filter(Boolean);
    if (mode === 'photo' && cleanPhotos.length === 0) {
      toast.error('Add at least one publicly accessible image URL.');
      return;
    }

    setPublishing(true);
    try {
      const res =
        mode === 'video'
          ? await tiktokBusinessApi.publishVideo(connectionId, {
              video_url: videoUrl.trim(),
              caption: caption.trim() || undefined,
              disable_comment: disableComment,
              disable_duet: disableDuet,
              disable_stitch: disableStitch,
            })
          : await tiktokBusinessApi.publishPhoto(connectionId, {
              photo_urls: cleanPhotos,
              caption: caption.trim() || undefined,
              disable_comment: disableComment,
              auto_add_music: autoAddMusic,
              privacy_level: privacyLevel,
            });

      const pid = String(res?.publish_id || res?.data?.publish_id || '');
      setPublishId(pid);
      setPublishStatus(res?.status || 'PROCESSING_UPLOAD');
      toast.success('Post submitted to TikTok for publishing.');
      if (onPublished) await onPublished();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'TikTok rejected the publish request.');
    } finally {
      setPublishing(false);
    }
  };

  const handleCheckStatus = async () => {
    if (!publishId) return;
    setCheckingStatus(true);
    try {
      const res = await tiktokBusinessApi.getPublishStatus(connectionId, publishId);
      const st = String(res?.data?.status || res?.status || 'UNKNOWN');
      setPublishStatus(st);
      toast.info(`TikTok publish status: ${st}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not check publish status.');
    } finally {
      setCheckingStatus(false);
    }
  };

  return (
    <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
      {/* Left: Media & Caption */}
      <div className="space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-4 lg:col-span-7">
        <div className="flex flex-wrap items-center justify-between gap-2">
          <div>
            <h3 className="text-xs font-semibold text-[#172033]">
              Publish to {accountName || 'TikTok Business'}
            </h3>
            <p className="text-[11px] text-[#64748B]">
              Submit videos or photo carousels directly via TikTok Business Publishing API.
            </p>
          </div>
          <div className="inline-flex rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-0.5 text-xs">
            <button
              type="button"
              onClick={() => setMode('video')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition ${
                mode === 'video' ? 'bg-white text-[#172033] shadow-2xs' : 'text-[#64748B]'
              }`}
            >
              <Video size={12} />
              <span>Video</span>
            </button>
            <button
              type="button"
              onClick={() => setMode('photo')}
              className={`inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 font-semibold transition ${
                mode === 'photo' ? 'bg-white text-[#172033] shadow-2xs' : 'text-[#64748B]'
              }`}
            >
              <ImageIcon size={12} />
              <span>Photo Carousel</span>
            </button>
          </div>
        </div>

        {mode === 'video' ? (
          <div className="space-y-1.5">
            <label className="block text-[11px] font-semibold text-[#172033]">
              Public Video URL (MP4 / H.264)
            </label>
            <input
              value={videoUrl}
              onChange={(e) => setVideoUrl(e.target.value)}
              placeholder="https://cdn.example.com/videos/promo.mp4"
              className="h-9 w-full rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs text-[#172033] outline-none focus:border-[#059669]"
            />
          </div>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center justify-between">
              <label className="text-[11px] font-semibold text-[#172033]">
                Public Image URLs (JPG / WebP)
              </label>
              <button
                type="button"
                onClick={() => setPhotoUrls((prev) => [...prev, ''])}
                className="inline-flex items-center gap-1 text-[11px] font-semibold text-[#059669] hover:underline"
              >
                <Plus size={12} />
                Add Image
              </button>
            </div>
            <div className="space-y-1.5">
              {photoUrls.map((url, idx) => (
                <div key={idx} className="flex gap-1.5">
                  <input
                    value={url}
                    onChange={(e) =>
                      setPhotoUrls((prev) => prev.map((v, i) => (i === idx ? e.target.value : v)))
                    }
                    placeholder={`https://cdn.example.com/slide-${idx + 1}.jpg`}
                    className="h-8 flex-1 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033] outline-none focus:border-[#059669]"
                  />
                  {photoUrls.length > 1 && (
                    <button
                      type="button"
                      onClick={() => setPhotoUrls((prev) => prev.filter((_, i) => i !== idx))}
                      className="grid h-8 w-8 place-items-center rounded-lg border border-[#E5EAF0] text-[#64748B] hover:text-[#DC2626]"
                    >
                      <Trash2 size={12} />
                    </button>
                  )}
                </div>
              ))}
            </div>
          </div>
        )}

        <div className="space-y-1.5">
          <div className="flex items-center justify-between">
            <label className="text-[11px] font-semibold text-[#172033]">Caption & Hashtags</label>
            <span className="text-[11px] text-[#64748B]">{caption.length} / 2200</span>
          </div>
          <textarea
            rows={4}
            maxLength={2200}
            value={caption}
            onChange={(e) => setCaption(e.target.value)}
            placeholder="Write an engaging TikTok caption with #hashtags…"
            className="w-full rounded-lg border border-[#E5EAF0] bg-white p-3 text-xs text-[#172033] outline-none focus:border-[#059669]"
          />
        </div>

        {/* Hashtag Suggestions */}
        <div className="space-y-2 rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3">
          <div className="flex items-center gap-1.5 text-[11px] font-semibold text-[#172033]">
            <Sparkles size={12} className="text-[#059669]" />
            <span>TikTok Hashtag Suggestions</span>
          </div>
          <div className="flex gap-2">
            <div className="relative flex-1">
              <Hash size={12} className="pointer-events-none absolute left-2.5 top-2.5 text-[#64748B]" />
              <input
                value={hashtagQuery}
                onChange={(e) => setHashtagQuery(e.target.value)}
                onKeyDown={(e) => e.key === 'Enter' && void handleSuggestHashtags()}
                placeholder="Search topic (e.g. marketing, crm, saas)…"
                className="h-8 w-full rounded-lg border border-[#E5EAF0] bg-white pl-7 pr-2.5 text-xs outline-none focus:border-[#059669]"
              />
            </div>
            <button
              type="button"
              disabled={loadingTags || !hashtagQuery.trim()}
              onClick={() => void handleSuggestHashtags()}
              className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-slate-50 disabled:opacity-50"
            >
              {loadingTags ? 'Searching…' : 'Suggest'}
            </button>
          </div>
          {suggestedTags.length > 0 && (
            <div className="flex flex-wrap gap-1.5 pt-1">
              {suggestedTags.slice(0, 12).map((tag) => (
                <button
                  key={tag}
                  type="button"
                  onClick={() => appendHashtag(tag)}
                  className="rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-medium text-[#059669] hover:bg-emerald-100"
                >
                  #{tag.replace(/^#/, '')}
                </button>
              ))}
            </div>
          )}
        </div>
      </div>

      {/* Right: Publishing Settings & Status */}
      <div className="space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-4 lg:col-span-5">
        <h3 className="text-xs font-semibold text-[#172033]">Publishing Settings</h3>

        {mode === 'photo' && (
          <div className="space-y-1.5">
            <label className="block text-[11px] font-medium text-[#64748B]">Privacy Level</label>
            <select
              value={privacyLevel}
              onChange={(e) => setPrivacyLevel(e.target.value)}
              className="h-8 w-full rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033] outline-none"
            >
              {privacyOptions.map((opt) => (
                <option key={opt} value={opt}>
                  {opt.replaceAll('_', ' ')}
                </option>
              ))}
            </select>
          </div>
        )}

        <div className="divide-y divide-[#E5EAF0] rounded-lg border border-[#E5EAF0] px-3 text-xs">
          <label className="flex cursor-pointer items-center justify-between py-2.5">
            <span className="text-[#172033]">Allow Comments</span>
            <input
              type="checkbox"
              checked={!disableComment}
              onChange={(e) => setDisableComment(!e.target.checked)}
              className="h-4 w-4 accent-[#059669]"
            />
          </label>

          {mode === 'video' ? (
            <>
              <label className="flex cursor-pointer items-center justify-between py-2.5">
                <span className="text-[#172033]">Allow Duet</span>
                <input
                  type="checkbox"
                  checked={!disableDuet}
                  onChange={(e) => setDisableDuet(!e.target.checked)}
                  className="h-4 w-4 accent-[#059669]"
                />
              </label>
              <label className="flex cursor-pointer items-center justify-between py-2.5">
                <span className="text-[#172033]">Allow Stitch</span>
                <input
                  type="checkbox"
                  checked={!disableStitch}
                  onChange={(e) => setDisableStitch(!e.target.checked)}
                  className="h-4 w-4 accent-[#059669]"
                />
              </label>
            </>
          ) : (
            <label className="flex cursor-pointer items-center justify-between py-2.5">
              <span className="text-[#172033]">Auto-add Music</span>
              <input
                type="checkbox"
                checked={autoAddMusic}
                onChange={(e) => setAutoAddMusic(e.target.checked)}
                className="h-4 w-4 accent-[#059669]"
              />
            </label>
          )}
        </div>

        <button
          type="button"
          disabled={publishing}
          onClick={() => void handlePublish()}
          className="inline-flex h-9 w-full items-center justify-center gap-2 rounded-lg bg-[#059669] px-4 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
        >
          {publishing ? <Loader2 size={14} className="animate-spin" /> : <Send size={13} />}
          <span>{publishing ? 'Submitting to TikTok…' : `Publish ${mode === 'video' ? 'Video' : 'Photos'}`}</span>
        </button>

        {publishId && (
          <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/70 p-3 text-xs">
            <div className="flex items-center justify-between">
              <span className="inline-flex items-center gap-1.5 font-semibold text-[#059669]">
                <CheckCircle2 size={13} />
                Submitted
              </span>
              <span className="rounded bg-white px-2 py-0.5 font-mono text-[10px] text-[#172033]">
                {publishStatus}
              </span>
            </div>
            <div className="truncate font-mono text-[11px] text-[#64748B]">
              ID: {publishId}
            </div>
            <button
              type="button"
              disabled={checkingStatus}
              onClick={() => void handleCheckStatus()}
              className="inline-flex h-7 items-center gap-1.5 rounded-lg border border-emerald-200 bg-white px-2.5 text-[11px] font-semibold text-[#059669] hover:bg-emerald-50"
            >
              <RefreshCw size={11} className={checkingStatus ? 'animate-spin' : ''} />
              <span>Check Publish Status</span>
            </button>
          </div>
        )}
      </div>
    </div>
  );
}
