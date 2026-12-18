import { Download, FileText } from 'lucide-react';
import { InboxMessage } from '../../services/unifiedInboxApi';

interface MessageAttachmentProps {
  attachment: NonNullable<InboxMessage['attachment']>;
  type: string;
  outbound: boolean;
}

export function MessageAttachment({ attachment, type, outbound }: MessageAttachmentProps) {
  const mime = (attachment.mime_type || '').toLowerCase();
  const url = attachment.url;
  const isImage =
    type === 'image' || mime.startsWith('image/') || /\.(png|jpe?g|gif|webp)(\?|$)/i.test(url);
  const isVideo =
    type === 'video' || mime.startsWith('video/') || /\.(mp4|webm|mov)(\?|$)/i.test(url);
  const isAudio =
    type === 'audio' || mime.startsWith('audio/') || /\.(mp3|ogg|wav|m4a)(\?|$)/i.test(url);

  if (isImage) {
    return (
      <a href={url} target="_blank" rel="noreferrer" className="mb-1.5 block overflow-hidden rounded-lg">
        <img
          src={url}
          alt={attachment.file_name || 'Image attachment'}
          loading="lazy"
          className="max-h-60 w-full rounded-lg object-cover transition hover:opacity-95"
        />
      </a>
    );
  }

  if (isVideo) {
    return (
      <div className="mb-1.5 overflow-hidden rounded-lg bg-black/90">
        <video src={url} controls preload="metadata" className="max-h-64 w-full rounded-lg" />
      </div>
    );
  }

  if (isAudio) {
    return (
      <div className="mb-1.5">
        <audio src={url} controls preload="metadata" className="h-9 max-w-full" />
      </div>
    );
  }

  return (
    <a
      href={url}
      target="_blank"
      rel="noreferrer"
      className={`mb-1.5 flex items-center gap-2.5 rounded-lg border px-2.5 py-2 text-xs font-medium transition ${
        outbound
          ? 'border-white/20 bg-white/15 text-white hover:bg-white/20'
          : 'border-[#E5EAF0] bg-[#F8FAFC] text-[#172033] hover:bg-slate-100'
      }`}
    >
      <FileText size={15} className="shrink-0" />
      <span className="min-w-0 flex-1 truncate">
        {attachment.file_name || 'Attachment'}
      </span>
      <Download size={13} className="shrink-0 opacity-75" />
    </a>
  );
}
