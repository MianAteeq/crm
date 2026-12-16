import React from 'react';
import { Heart, MessageCircle, Share2, Lock, Music2, Film } from 'lucide-react';
import { SocialPostMedia } from '../../types/socialPlanner';

interface TikTokPostPreviewProps {
  accountName: string;
  content: string;
  media: SocialPostMedia[];
  coverUrl?: string;
  privacy?: string;
  workflow?: 'direct' | 'draft';
  allowComment?: boolean;
  allowDuet?: boolean;
  allowStitch?: boolean;
  isPromotional?: boolean;
}

export function TikTokPostPreview({
  accountName,
  content,
  media,
  coverUrl,
  privacy,
  workflow = 'direct',
  allowComment = false,
  allowDuet = false,
  allowStitch = false,
  isPromotional = false,
}: TikTokPostPreviewProps) {
  const video = media.find((m) => m.media_type === 'video');
  const videoSrc = video ? video.blob_url || video.stream_url || video.url : '';

  return (
    <div className="bg-slate-950 border border-slate-800 rounded-2xl shadow-sm overflow-hidden max-w-[300px] w-full mx-auto font-sans text-white select-none">
      {/* Top Status Bar */}
      <div className="px-3.5 py-2.5 flex items-center justify-between bg-slate-950/90 border-b border-slate-800/80">
        <div className="flex items-center gap-1.5 text-[11px] font-semibold text-slate-200">
          <span className="inline-flex items-center justify-center w-4 h-4 rounded bg-white text-slate-950 text-[9px] font-black">
            TT
          </span>
          <span className="truncate max-w-[140px]">@{accountName}</span>
        </div>
        <span className="inline-flex items-center gap-1 rounded-full bg-slate-800 px-2 py-0.5 text-[10px] font-semibold text-slate-300">
          <Lock size={10} />
          {workflow === 'draft' ? 'TikTok Draft' : privacy === 'SELF_ONLY' ? 'Only me' : 'Privacy unset'}
        </span>
      </div>

      {/* 9:16 Video Frame */}
      <div className="relative aspect-[9/16] max-h-[380px] w-full bg-slate-900 flex items-center justify-center">
        {videoSrc ? (
          <video
            src={videoSrc}
            poster={coverUrl}
            controls
            playsInline
            className="w-full h-full object-cover"
          />
        ) : (
          <div className="text-center px-6 space-y-2 text-slate-400">
            <Film size={28} className="mx-auto text-slate-500" />
            <p className="text-xs font-semibold text-slate-300">Upload an H.264 MP4 video</p>
            <p className="text-[11px] text-slate-500">Up to 32 MiB · 3s to 10m</p>
          </div>
        )}

        {/* Right Action Rail */}
        <div className="absolute right-2.5 bottom-16 flex flex-col items-center gap-3 text-white/90 pointer-events-none">
          <div className="flex flex-col items-center gap-0.5">
            <Heart size={18} />
            <span className="text-[10px]">0</span>
          </div>
          <div className={`flex flex-col items-center gap-0.5 ${allowComment ? 'opacity-100' : 'opacity-35'}`}>
            <MessageCircle size={18} />
            <span className="text-[10px]">{allowComment ? 'On' : 'Off'}</span>
          </div>
          <div className="flex flex-col items-center gap-0.5">
            <Share2 size={18} />
            <span className="text-[10px]">Share</span>
          </div>
        </div>

        {/* Bottom Caption & Sound Overlay */}
        <div className="absolute inset-x-0 bottom-0 bg-gradient-to-t from-black/90 via-black/55 to-transparent p-3.5 space-y-1.5 pointer-events-none">
          <div className="flex items-center gap-1.5">
            <span className="text-xs font-bold">@{accountName}</span>
            {isPromotional && (
              <span className="rounded bg-amber-400/20 border border-amber-300/30 px-1.5 py-0.5 text-[9px] font-semibold text-amber-200">
                Promotional content
              </span>
            )}
          </div>
          <p className="text-[11px] text-slate-100 line-clamp-3 whitespace-pre-wrap">
            {content || 'Your TikTok caption will appear here...'}
          </p>
          <div className="flex items-center justify-between text-[10px] text-slate-300 pt-0.5">
            <span className="inline-flex items-center gap-1">
              <Music2 size={10} /> Original sound
            </span>
            <span>
              Duet: {allowDuet ? 'On' : 'Off'} · Stitch: {allowStitch ? 'On' : 'Off'}
            </span>
          </div>
        </div>
      </div>
    </div>
  );
}
