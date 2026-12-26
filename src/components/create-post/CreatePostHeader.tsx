import { ArrowLeft, Calendar, HelpCircle, Loader2, Save, Send } from 'lucide-react';
import { useI18n } from '../../i18n';

interface CreatePostHeaderProps {
  isScheduled: boolean;
  submitting: boolean;
  publishDisabled: boolean;
  onSaveDraft: () => void;
  onPublish: () => void;
  onOpenHelp: () => void;
}

export function CreatePostHeader({
  isScheduled,
  submitting,
  publishDisabled,
  onSaveDraft,
  onPublish,
  onOpenHelp,
}: CreatePostHeaderProps) {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  return (
    <header className="space-y-3" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="flex items-center justify-between gap-3">
        <div className="flex items-center gap-1.5 text-xs font-medium text-[#64748B]">
          <ArrowLeft size={13} className={isRtl ? 'rotate-180' : ''} />
          <span>{tr('Social Media', 'وسائل التواصل الاجتماعي')}</span>
          <span>›</span>
          <span>{tr('Posts', 'المنشورات')}</span>
          <span>›</span>
          <span className="text-[#172033]">{tr('Create post', 'إنشاء منشور')}</span>
        </div>

        <button
          type="button"
          onClick={onOpenHelp}
          className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs font-medium text-[#64748B] transition hover:bg-[#F8FAFC] hover:text-[#172033]"
        >
          <HelpCircle size={13} />
          <span>{tr('Help', 'مساعدة')}</span>
        </button>
      </div>

      <div className="flex flex-col justify-between gap-3 sm:flex-row sm:items-end">
        <div>
          <h1 className="text-2xl font-semibold tracking-tight text-[#172033]">
            {tr('Create post', 'إنشاء منشور')}
          </h1>
          <p className="mt-1 text-[13px] text-[#64748B]">
            {tr(
              'Craft engaging content, choose your channels, and publish or schedule your post.',
              'أنشئ محتوى جذاباً، واختر قنوات النشر، ثم انشره فوراً أو جدوله لوقت لاحق.',
            )}
          </p>
        </div>

        <div className="flex flex-wrap items-center gap-2.5 shrink-0">
          <button
            type="button"
            disabled={submitting}
            onClick={onSaveDraft}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3.5 text-xs font-semibold text-[#172033] transition hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <Save size={14} />
            <span>{tr('Save as draft', 'حفظ كمسودة')}</span>
          </button>

          <button
            type="button"
            disabled={submitting || publishDisabled}
            onClick={onPublish}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#059669] px-4 text-xs font-semibold text-white shadow-2xs transition hover:bg-emerald-700 disabled:cursor-not-allowed disabled:opacity-50"
          >
            {submitting ? (
              <Loader2 size={14} className="animate-spin" />
            ) : isScheduled ? (
              <Calendar size={14} />
            ) : (
              <Send size={14} />
            )}
            <span>{isScheduled ? tr('Schedule post', 'جدولة المنشور') : tr('Publish now', 'نشر الآن')}</span>
          </button>
        </div>
      </div>
    </header>
  );
}
