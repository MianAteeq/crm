import { useEffect, useState } from 'react';
import {
  EyeOff,
  Heart,
  Loader2,
  MessageSquare,
  Pin,
  RefreshCw,
  Search,
  Send,
  Trash2,
  UserPlus,
} from 'lucide-react';
import { tiktokBusinessApi } from '../../services/tiktokBusinessApi';
import { toast } from '../ui/Toast';

interface TikTokCommentDashboardProps {
  connectionId?: number;
  videos?: Array<{ item_id: string; caption?: string; thumbnail_url?: string }>;
}

export function TikTokCommentDashboard({ connectionId, videos = [] }: TikTokCommentDashboardProps) {
  const [comments, setComments] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [syncing, setSyncing] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | 'unanswered' | 'replied' | 'hidden'>('all');
  const [videoFilter, setVideoFilter] = useState('');
  const [search, setSearch] = useState('');
  const [replyOpenId, setReplyOpenId] = useState<number | null>(null);
  const [replyText, setReplyText] = useState('');
  const [newCommentText, setNewCommentText] = useState('');
  const [repliesByComment, setRepliesByComment] = useState<Record<number, any[]>>({});
  const [likedIds, setLikedIds] = useState<Record<number, boolean>>({});
  const [pinnedIds, setPinnedIds] = useState<Record<number, boolean>>({});
  const [busyId, setBusyId] = useState<number | null>(null);

  const loadComments = async () => {
    setLoading(true);
    try {
      const apiStatus =
        statusFilter === 'unanswered'
          ? 'unanswered'
          : statusFilter === 'replied'
            ? 'answered'
            : undefined;
      const res = await tiktokBusinessApi.listComments({
        status: apiStatus,
        search: search.trim() || undefined,
        video_id: videoFilter || undefined,
      });
      const rows = res?.data?.data || res?.data || [];
      const list = Array.isArray(rows) ? rows : [];
      setComments(
        statusFilter === 'hidden'
          ? list.filter((c: any) => c.metadata?.status === 'HIDDEN')
          : list,
      );
    } catch {
      setComments([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadComments();
  }, [statusFilter, videoFilter]);

  const handleSyncVideo = async () => {
    if (!connectionId) return;
    const targets = videoFilter ? [videoFilter] : videos.map((v) => v.item_id).filter(Boolean);
    if (targets.length === 0) {
      toast.info('Load or select a TikTok video first to sync its comments.');
      return;
    }
    setSyncing(true);
    try {
      let totalSynced = 0;
      for (const vid of targets) {
        const res = await tiktokBusinessApi.syncComments(connectionId, vid);
        totalSynced += Number(res?.synced ?? 0);
      }
      toast.success(
        totalSynced > 0
          ? `Synced ${totalSynced} TikTok comment(s).`
          : 'Checked TikTok: 0 comments found on the selected video(s).',
      );
      await loadComments();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to sync TikTok comments.');
    } finally {
      setSyncing(false);
    }
  };

  const handleReply = async (commentId: number) => {
    if (!replyText.trim()) return;
    setBusyId(commentId);
    try {
      await tiktokBusinessApi.replyComment(commentId, replyText.trim());
      toast.success('Reply posted to TikTok');
      setReplyOpenId(null);
      setReplyText('');
      await loadComments();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'TikTok rejected comment reply.');
    } finally {
      setBusyId(null);
    }
  };

  const handleLoadReplies = async (commentId: number) => {
    setBusyId(commentId);
    try {
      const res = await tiktokBusinessApi.listCommentReplies(commentId);
      setRepliesByComment((prev) => ({ ...prev, [commentId]: res?.data?.replies || [] }));
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not load replies.');
    } finally {
      setBusyId(null);
    }
  };

  const handleLike = async (commentId: number) => {
    setBusyId(commentId);
    const nextAction = likedIds[commentId] ? 'UNLIKE' : 'LIKE';
    try {
      await tiktokBusinessApi.likeComment(commentId, nextAction);
      setLikedIds((prev) => ({ ...prev, [commentId]: nextAction === 'LIKE' }));
      toast.success(nextAction === 'LIKE' ? 'Comment liked' : 'Like removed');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Like action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePin = async (commentId: number) => {
    setBusyId(commentId);
    const nextAction = pinnedIds[commentId] ? 'UNPIN' : 'PIN';
    try {
      await tiktokBusinessApi.pinComment(commentId, nextAction);
      setPinnedIds((prev) => ({ ...prev, [commentId]: nextAction === 'PIN' }));
      toast.success(nextAction === 'PIN' ? 'Comment pinned' : 'Comment unpinned');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Pin action failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCreateComment = async () => {
    const targetVideo = videoFilter || videos[0]?.item_id;
    if (!connectionId || !targetVideo || !newCommentText.trim()) return;
    setSyncing(true);
    try {
      await tiktokBusinessApi.createComment(connectionId, targetVideo, newCommentText.trim());
      toast.success('Comment posted to TikTok video.');
      setNewCommentText('');
      await loadComments();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not post comment.');
    } finally {
      setSyncing(false);
    }
  };

  const handleModerate = async (commentId: number, action: 'hide' | 'unhide' | 'delete') => {
    if (action === 'delete' && !window.confirm('Delete this TikTok comment permanently?')) return;
    setBusyId(commentId);
    try {
      await tiktokBusinessApi.moderateComment(commentId, action);
      toast.success(
        action === 'delete'
          ? 'Comment deleted'
          : action === 'hide'
            ? 'Comment hidden'
            : 'Comment unhidden',
      );
      await loadComments();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Moderation failed.');
    } finally {
      setBusyId(null);
    }
  };

  const handlePromoteToLead = async (commentId: number) => {
    setBusyId(commentId);
    try {
      const res = await tiktokBusinessApi.promoteCommentToLead(commentId);
      toast.success(res?.duplicate ? 'Comment inquiry already linked in TikTok Leads.' : 'Comment saved to TikTok Leads.');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not save comment as lead.');
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-1 rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-0.5">
          {(['all', 'unanswered', 'replied', 'hidden'] as const).map((tab) => (
            <button
              key={tab}
              type="button"
              onClick={() => setStatusFilter(tab)}
              className={`rounded-md px-2.5 py-1 text-xs font-semibold capitalize transition ${
                statusFilter === tab
                  ? 'bg-white text-[#172033] shadow-2xs'
                  : 'text-[#64748B] hover:text-[#172033]'
              }`}
            >
              {tab}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-2.5 text-[#64748B]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void loadComments()}
              placeholder="Search comments…"
              className="h-8 min-w-[200px] rounded-lg border border-[#E5EAF0] bg-white pl-8 pr-2.5 text-xs text-[#172033] outline-none focus:border-[#059669]"
            />
          </div>

          {videos.length > 0 && (
            <select
              value={videoFilter}
              onChange={(e) => setVideoFilter(e.target.value)}
              className="h-8 max-w-44 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033] outline-none"
            >
              <option value="">All Videos</option>
              {videos.map((v) => (
                <option key={v.item_id} value={v.item_id}>
                  {v.caption ? v.caption.slice(0, 32) : v.item_id}
                </option>
              ))}
            </select>
          )}

          {connectionId && (
            <button
              type="button"
              disabled={syncing}
              onClick={() => void handleSyncVideo()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <RefreshCw size={12} className={syncing ? 'animate-spin' : ''} />
              <span>Sync Comments</span>
            </button>
          )}
        </div>
      </div>

      {connectionId && videos.length > 0 && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-2.5">
          <input
            value={newCommentText}
            onChange={(e) => setNewCommentText(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void handleCreateComment()}
            placeholder={`Post a public comment on ${
              videos.find((v) => v.item_id === (videoFilter || videos[0]?.item_id))?.caption?.slice(0, 32) ||
              'selected video'
            }…`}
            className="h-8 flex-1 min-w-52 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs outline-none focus:border-[#059669]"
          />
          <button
            type="button"
            disabled={syncing || !newCommentText.trim()}
            onClick={() => void handleCreateComment()}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#172033] px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-45"
          >
            <Send size={12} />
            <span>Post Comment</span>
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-8 text-xs text-[#64748B]">
          <Loader2 size={15} className="mr-2 animate-spin text-[#059669]" />
          Loading TikTok comments…
        </div>
      ) : comments.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] py-8 text-center">
          <MessageSquare size={20} className="mx-auto text-[#64748B]" />
          <p className="mt-2 text-xs font-medium text-[#64748B]">
            No TikTok comments found for this filter.
          </p>
        </div>
      ) : (
        <div className="divide-y divide-[#E5EAF0] rounded-xl border border-[#E5EAF0] bg-white">
          {comments.map((comment) => {
            const isHidden = comment.metadata?.status === 'HIDDEN';
            const isLiked = !!likedIds[comment.id];
            const isPinned = !!pinnedIds[comment.id];
            const replies = repliesByComment[comment.id];
            const videoMatch = videos.find((v) => v.item_id === comment.video_id || v.item_id === comment.metadata?.video_id);
            return (
              <div key={comment.id} className="space-y-2 p-3.5 text-xs">
                <div className="flex items-start justify-between gap-3">
                  <div className="flex items-start gap-2.5 min-w-0">
                    <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-[#172033] text-[11px] font-bold text-white">
                      {(comment.commenter_name || 'T').charAt(0).toUpperCase()}
                    </div>
                    <div className="min-w-0">
                      <div className="flex flex-wrap items-center gap-2">
                        <span className="font-semibold text-[#172033]">
                          {comment.commenter_name || 'TikTok User'}
                        </span>
                        <span className="text-[11px] text-[#64748B]">
                          {comment.created_time
                            ? new Date(comment.created_time).toLocaleString()
                            : ''}
                        </span>
                        {isPinned && (
                          <span className="rounded bg-indigo-50 px-1.5 py-0.5 text-[10px] font-semibold text-indigo-700">
                            Pinned
                          </span>
                        )}
                        {isHidden && (
                          <span className="rounded bg-amber-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#D97706]">
                            Hidden
                          </span>
                        )}
                        {comment.is_answered && (
                          <span className="rounded bg-emerald-50 px-1.5 py-0.5 text-[10px] font-semibold text-[#059669]">
                            Replied
                          </span>
                        )}
                      </div>
                      <p className="mt-1 text-[13px] text-[#172033]">{comment.message}</p>
                      {videoMatch && (
                        <div className="mt-1.5 inline-flex items-center gap-1.5 rounded-md border border-[#E5EAF0] bg-[#F8FAFC] px-2 py-0.5 text-[10px] text-[#64748B]">
                          {videoMatch.thumbnail_url && (
                            <img src={videoMatch.thumbnail_url} alt="" className="h-3.5 w-3.5 rounded object-cover" />
                          )}
                          <span className="max-w-52 truncate">
                            {videoMatch.caption || videoMatch.item_id}
                          </span>
                        </div>
                      )}
                      {comment.reply_message && (
                        <div className="mt-1.5 rounded-lg border border-emerald-200/70 bg-emerald-50/60 px-2.5 py-1.5 text-xs text-[#172033]">
                          <span className="font-semibold text-[#059669]">Your reply: </span>
                          {comment.reply_message}
                        </div>
                      )}
                    </div>
                  </div>

                  <div className="flex shrink-0 items-center gap-1">
                    <button
                      type="button"
                      disabled={busyId === comment.id}
                      onClick={() => setReplyOpenId(replyOpenId === comment.id ? null : comment.id)}
                      title="Reply"
                      className="rounded-lg border border-[#E5EAF0] px-2 py-1 text-[11px] font-medium text-[#172033] hover:bg-[#F8FAFC]"
                    >
                      Reply
                    </button>
                    <button
                      type="button"
                      disabled={busyId === comment.id}
                      onClick={() => void handleLoadReplies(comment.id)}
                      title="Load replies"
                      className="rounded-lg border border-[#E5EAF0] px-2 py-1 text-[11px] font-medium text-[#64748B] hover:bg-[#F8FAFC]"
                    >
                      Replies ({comment.metadata?.replies ?? 0})
                    </button>
                    <button
                      type="button"
                      disabled={busyId === comment.id}
                      onClick={() => void handleLike(comment.id)}
                      title={isLiked ? 'Unlike' : 'Like'}
                      className={`grid h-7 w-7 place-items-center rounded-lg border transition ${
                        isLiked
                          ? 'border-rose-200 bg-rose-50 text-[#E4405F]'
                          : 'border-[#E5EAF0] text-[#64748B] hover:text-[#E4405F]'
                      }`}
                    >
                      <Heart size={12} className={isLiked ? 'fill-current' : ''} />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === comment.id}
                      onClick={() => void handlePin(comment.id)}
                      title={isPinned ? 'Unpin' : 'Pin'}
                      className={`grid h-7 w-7 place-items-center rounded-lg border transition ${
                        isPinned
                          ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                          : 'border-[#E5EAF0] text-[#64748B] hover:text-[#059669]'
                      }`}
                    >
                      <Pin size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === comment.id}
                      onClick={() => void handleModerate(comment.id, isHidden ? 'unhide' : 'hide')}
                      title={isHidden ? 'Unhide' : 'Hide'}
                      className="grid h-7 w-7 place-items-center rounded-lg border border-[#E5EAF0] text-[#64748B] hover:text-[#D97706]"
                    >
                      <EyeOff size={12} />
                    </button>
                    <button
                      type="button"
                      disabled={busyId === comment.id}
                      onClick={() => void handlePromoteToLead(comment.id)}
                      title="Save inquiry as CRM Lead"
                      className="inline-flex h-7 items-center gap-1 rounded-lg border border-[#E5EAF0] px-2 text-[11px] font-medium text-[#059669] hover:bg-emerald-50"
                    >
                      <UserPlus size={12} />
                      <span>Lead</span>
                    </button>
                    <button
                      type="button"
                      disabled={busyId === comment.id}
                      onClick={() => void handleModerate(comment.id, 'delete')}
                      title="Delete"
                      className="grid h-7 w-7 place-items-center rounded-lg border border-[#E5EAF0] text-[#64748B] hover:text-[#DC2626]"
                    >
                      <Trash2 size={12} />
                    </button>
                  </div>
                </div>

                {replyOpenId === comment.id && (
                  <div className="flex gap-2 pt-1">
                    <input
                      value={replyText}
                      onChange={(e) => setReplyText(e.target.value)}
                      placeholder="Write a reply…"
                      className="h-8 flex-1 rounded-lg border border-[#E5EAF0] px-2.5 text-xs outline-none focus:border-[#059669]"
                    />
                    <button
                      type="button"
                      disabled={busyId === comment.id || !replyText.trim()}
                      onClick={() => void handleReply(comment.id)}
                      className="inline-flex h-8 items-center gap-1 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white disabled:opacity-50"
                    >
                      <Send size={12} />
                      <span>Send</span>
                    </button>
                  </div>
                )}

                {replies && (
                  <div className="space-y-1 border-l-2 border-[#E5EAF0] pl-3">
                    {replies.length === 0 ? (
                      <p className="text-[11px] text-[#64748B]">No replies on TikTok yet.</p>
                    ) : (
                      replies.map((r: any, idx: number) => (
                        <div key={r.comment_id || idx} className="text-[11px] text-[#172033]">
                          <strong className="mr-1.5">{r.display_name || r.username || 'User'}:</strong>
                          <span>{r.text}</span>
                        </div>
                      ))
                    )}
                  </div>
                )}
              </div>
            );
          })}
        </div>
      )}
    </div>
  );
}
