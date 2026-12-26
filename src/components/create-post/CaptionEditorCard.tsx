import { useEffect, useRef, useState } from 'react';
import { AtSign, Hash, Loader2, Smile, Sparkles } from 'lucide-react';
import { useI18n } from '../../i18n';

const EMOJIS = ['🚀', '✨', '🔥', '💡', '📣', '✅', '❤️', '👏', '🎯', '📈', '💬', '🎉'];

type QuickAction =
  | 'shorter'
  | 'longer'
  | 'professional'
  | 'engaging'
  | 'cta'
  | 'fix_grammar'
  | 'rewrite';

interface CaptionEditorCardProps {
  caption: string;
  onChangeCaption: (val: string) => void;
  firstComment: string;
  onChangeFirstComment: (val: string) => void;
  isFirstCommentOpen: boolean;
  onToggleFirstComment: () => void;
  maxChars: number;
  isOverCharLimit: boolean;
  hasFacebook: boolean;
  hasInstagram: boolean;
  hasTikTok: boolean;
  submitting: boolean;
  isQuickRewriting: boolean;
  quickRewritingAction: string;
  onQuickRewrite: (action: QuickAction) => void;
  onOpenCopilot: () => void;
}

export function CaptionEditorCard({
  caption,
  onChangeCaption,
  firstComment,
  onChangeFirstComment,
  isFirstCommentOpen,
  onToggleFirstComment,
  maxChars,
  isOverCharLimit,
  hasFacebook,
  hasInstagram,
  hasTikTok,
  submitting,
  isQuickRewriting,
  quickRewritingAction,
  onQuickRewrite,
  onOpenCopilot,
}: CaptionEditorCardProps) {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [emojiOpen, setEmojiOpen] = useState(false);
  const safeCaption = typeof caption === 'string' ? caption : String(caption ?? '');
  const trimmedCaption = safeCaption.trim();
  const emojiRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const onOutside = (e: MouseEvent) => {
      if (emojiRef.current && !emojiRef.current.contains(e.target as Node)) setEmojiOpen(false);
    };
    if (emojiOpen) document.addEventListener('mousedown', onOutside);
    return () => document.removeEventListener('mousedown', onOutside);
  }, [emojiOpen]);

  const actions: { id: QuickAction; label: string }[] = [
    { id: 'shorter', label: tr('Make shorter', 'تقصير النص') },
    { id: 'longer', label: tr('Make longer', 'تطويل النص') },
    { id: 'professional', label: tr('Professional', 'أسلوب رسمي') },
    { id: 'engaging', label: tr('More engaging', 'أسلوب تفاعلي') },
    { id: 'cta', label: tr('Stronger CTA', 'دعوة أقوى للإجراء') },
    { id: 'fix_grammar', label: tr('Fix grammar', 'تصحيح القواعد') },
    { id: 'rewrite', label: tr('Rewrite', 'إعادة الصياغة') },
  ];

  const activeLimitLabel = hasTikTok
    ? tr('TikTok limit: 2,200', 'الحد الأقصى لتيك توك: 2,200')
    : hasInstagram
      ? tr('Instagram limit: 2,200', 'الحد الأقصى لإنستغرام: 2,200')
      : hasFacebook
        ? tr('Facebook limit: 63,206', 'الحد الأقصى لفيسبوك: 63,206')
        : null;

  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-2xs space-y-3">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex items-center gap-2.5">
          <h2 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
            {tr('2. Caption & content', '2. النص والمحتوى')}
          </h2>
          <button
            type="button"
            onClick={onOpenCopilot}
            disabled={submitting}
            className="inline-flex h-7 items-center gap-1.5 rounded-lg bg-[#059669] px-2.5 text-[11px] font-semibold text-white transition hover:bg-emerald-700 disabled:opacity-50"
          >
            <Sparkles size={12} />
            <span>{tr('AI Copilot', 'المساعد الذكي')}</span>
          </button>
        </div>

        <div className="flex items-center gap-2 text-[11px]">
          {activeLimitLabel && <span className="text-[#64748B]">({activeLimitLabel})</span>}
          <span
            className={`font-mono font-semibold tabular-nums ${
              isOverCharLimit ? 'text-[#DC2626]' : 'text-[#64748B]'
            }`}
          >
            {caption.length.toLocaleString()} / {maxChars.toLocaleString()}
          </span>
        </div>
      </div>

      <div className="relative">
        <textarea
          rows={5}
          value={caption}
          onChange={(e) => onChangeCaption(e.target.value)}
          disabled={submitting}
          placeholder={tr(
            'Write your post caption, add hashtags (#growth #launch), or use AI Copilot to draft copy…',
            'اكتب نص المنشور، وأضف الوسوم (#نمو #إطلاق)، أو استخدم المساعد الذكي لصياغة المحتوى…',
          )}
          className={`w-full resize-y rounded-xl border p-3.5 text-[13.5px] leading-relaxed text-[#172033] placeholder:text-[#64748B] outline-none transition focus:ring-2 ${
            isOverCharLimit
              ? 'border-[#DC2626] bg-red-50/20 focus:ring-red-200'
              : 'border-[#E5EAF0] bg-white focus:border-[#059669] focus:ring-emerald-500/15'
          }`}
        />

        {isQuickRewriting && (
          <div className="absolute inset-0 flex items-center justify-center gap-2 rounded-xl bg-white/85 text-xs font-semibold text-[#059669] backdrop-blur-[1px]">
            <Loader2 size={15} className="animate-spin" />
            <span>Refining caption ({quickRewritingAction})…</span>
          </div>
        )}
      </div>

      {/* Formatting & Quick AI Polish Toolbar */}
      <div className="flex flex-wrap items-center justify-between gap-2 border-t border-[#E5EAF0]/80 pt-2.5">
        <div className="flex flex-wrap items-center gap-1.5">
          <div className="relative" ref={emojiRef}>
            <button
              type="button"
              disabled={submitting}
              onClick={() => setEmojiOpen((v) => !v)}
              title="Insert emoji"
              className="grid h-7 w-7 place-items-center rounded-lg border border-[#E5EAF0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
            >
              <Smile size={13} />
            </button>
            {emojiOpen && (
              <div className="absolute bottom-8 left-0 z-30 grid w-48 grid-cols-6 gap-1 rounded-xl border border-[#E5EAF0] bg-white p-2 shadow-lg">
                {EMOJIS.map((emoji) => (
                  <button
                    key={emoji}
                    type="button"
                    onClick={() => {
                      onChangeCaption(`${caption}${emoji}`);
                      setEmojiOpen(false);
                    }}
                    className="grid h-7 w-7 place-items-center rounded-md text-base hover:bg-[#F8FAFC]"
                  >
                    {emoji}
                  </button>
                ))}
              </div>
            )}
          </div>

          <button
            type="button"
            disabled={submitting}
            onClick={() => onChangeCaption(`${caption}${caption && !caption.endsWith(' ') ? ' ' : ''}#`)}
            title="Insert hashtag"
            className="grid h-7 w-7 place-items-center rounded-lg border border-[#E5EAF0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <Hash size={13} />
          </button>

          <button
            type="button"
            disabled={submitting}
            onClick={() => onChangeCaption(`${caption}${caption && !caption.endsWith(' ') ? ' ' : ''}@`)}
            title="Mention account"
            className="grid h-7 w-7 place-items-center rounded-lg border border-[#E5EAF0] bg-white text-[#64748B] hover:bg-[#F8FAFC] hover:text-[#172033]"
          >
            <AtSign size={13} />
          </button>

          <span className="mx-1 h-4 w-px bg-[#E5EAF0]" />

          {actions.map((act) => (
            <button
              key={act.id}
              type="button"
              disabled={isQuickRewriting || !trimmedCaption || submitting}
              onClick={() => onQuickRewrite(act.id)}
              className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] px-2.5 py-1 text-[11px] font-medium text-[#64748B] transition hover:border-emerald-200 hover:bg-emerald-50 hover:text-[#059669] disabled:opacity-40"
            >
              {act.label}
            </button>
          ))}
        </div>

        <button
          type="button"
          onClick={onToggleFirstComment}
          className="text-xs font-semibold text-[#059669] hover:underline"
        >
          {isFirstCommentOpen ? tr('Hide first comment', 'إخفاء التعليق الأول') : tr('+ Automated first comment', '+ تعليق أول تلقائي')}
        </button>
      </div>

      {isFirstCommentOpen && (
        <div className="space-y-1.5 rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] p-3">
          <div className="flex items-center justify-between">
            <label className="text-xs font-semibold text-[#172033]">
              {tr('Automated first comment', 'التعليق الأول التلقائي')}{' '}
              <span className="font-normal text-[#64748B]">({tr('Facebook & Instagram', 'فيسبوك وإنستغرام')})</span>
            </label>
            <span className="font-mono text-[11px] text-[#64748B]">{firstComment.length} / 500</span>
          </div>
          <textarea
            rows={2}
            value={firstComment}
            onChange={(e) => onChangeFirstComment(e.target.value)}
            disabled={submitting}
            placeholder="e.g. #Marketing #Growth — posted automatically right after publishing"
            className="w-full resize-none rounded-lg border border-[#E5EAF0] bg-white p-2.5 text-xs text-[#172033] outline-none focus:border-[#059669]"
          />
        </div>
      )}
    </section>
  );
}
