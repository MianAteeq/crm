import { AlertTriangle, CheckCircle2, Facebook, Instagram } from 'lucide-react';
import { useI18n } from '../../i18n';

interface PostSummaryCardProps {
  fbCount: number;
  igCount: number;
  ttCount: number;
  mediaCount: number;
  videoCount: number;
  imageCount: number;
  isScheduled: boolean;
  scheduledAt: string;
  timezone: string;
  warnings: string[];
}

export function PostSummaryCard({
  fbCount,
  igCount,
  ttCount,
  mediaCount,
  videoCount,
  imageCount,
  isScheduled,
  scheduledAt,
  timezone,
  warnings,
}: PostSummaryCardProps) {
  const { isRtl, locale } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const totalAccounts = fbCount + igCount + ttCount;

  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs space-y-3">
      <div className="flex items-center justify-between border-b border-[#E5EAF0] pb-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          {tr('Post summary', 'ملخص المنشور')}
        </h3>
        {warnings.length === 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
            <CheckCircle2 size={11} />
            {tr('Ready', 'جاهز')}
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-[#D97706]">
            <AlertTriangle size={11} />
            {warnings.length} {tr(warnings.length === 1 ? 'Check' : 'Checks', 'تنبيه')}
          </span>
        )}
      </div>

      <dl className="space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">{tr('Selected channels', 'القنوات المختارة')}</dt>
          <dd className="flex items-center gap-1.5 font-medium text-[#172033]">
            {fbCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-blue-50 px-1.5 py-0.5 text-[11px] text-[#1877F2]">
                <Facebook size={11} /> {fbCount}
              </span>
            )}
            {igCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-rose-50 px-1.5 py-0.5 text-[11px] text-[#E4405F]">
                <Instagram size={11} /> {igCount}
              </span>
            )}
            {ttCount > 0 && (
              <span className="inline-flex items-center gap-1 rounded-md bg-[#172033] px-1.5 py-0.5 text-[10px] font-bold text-white">
                TT {ttCount}
              </span>
            )}
            {totalAccounts === 0 && <span className="text-[#64748B]">{tr('None', 'لا يوجد')}</span>}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">{tr('Selected accounts', 'الحسابات المختارة')}</dt>
          <dd className="font-semibold text-[#172033] tabular-nums">{totalAccounts}</dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">{tr('Media', 'الوسائط')}</dt>
          <dd className="font-medium text-[#172033]">
            {mediaCount === 0
              ? tr('Text only', 'نص فقط')
              : [
                  imageCount > 0 ? (isRtl ? `${imageCount} صورة` : `${imageCount} image${imageCount > 1 ? 's' : ''}`) : null,
                  videoCount > 0 ? (isRtl ? `${videoCount} فيديو` : `${videoCount} video${videoCount > 1 ? 's' : ''}`) : null,
                ]
                  .filter(Boolean)
                  .join(', ')}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">{tr('Publishing method', 'طريقة النشر')}</dt>
          <dd className="font-medium text-[#172033]">
            {isScheduled ? tr('Schedule for later', 'الجدولة لوقت لاحق') : tr('Publish immediately', 'النشر فوراً')}
          </dd>
        </div>

        {isScheduled && (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#64748B]">{tr('Scheduled for', 'موعد النشر')}</dt>
            <dd className="font-medium text-[#172033]">
              {scheduledAt ? new Date(scheduledAt).toLocaleString(locale) : tr('Not set', 'غير محدد')}
            </dd>
          </div>
        )}

        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">Timezone</dt>
          <dd className="font-mono text-[11px] font-medium text-[#172033]">{timezone}</dd>
        </div>
      </dl>

      {warnings.length > 0 && (
        <div className="space-y-1 rounded-lg border border-amber-200 bg-amber-50/80 p-2.5 text-[11px] text-[#D97706]">
          {warnings.map((w, idx) => (
            <div key={idx} className="flex items-start gap-1.5">
              <AlertTriangle size={12} className="mt-0.5 shrink-0" />
              <span>{w}</span>
            </div>
          ))}
        </div>
      )}
    </section>
  );
}
