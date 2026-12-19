import { AlertTriangle, CheckCircle2, Facebook, Instagram } from 'lucide-react';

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
  const totalAccounts = fbCount + igCount + ttCount;

  return (
    <section className="rounded-xl border border-[#E5EAF0] bg-white p-4 shadow-2xs space-y-3">
      <div className="flex items-center justify-between border-b border-[#E5EAF0] pb-2.5">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Post Summary
        </h3>
        {warnings.length === 0 ? (
          <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-semibold text-[#059669]">
            <CheckCircle2 size={11} />
            Ready
          </span>
        ) : (
          <span className="inline-flex items-center gap-1 rounded-full bg-amber-50 px-2 py-0.5 text-[11px] font-semibold text-[#D97706]">
            <AlertTriangle size={11} />
            {warnings.length} {warnings.length === 1 ? 'Check' : 'Checks'}
          </span>
        )}
      </div>

      <dl className="space-y-2 text-xs">
        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">Selected Channels</dt>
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
            {totalAccounts === 0 && <span className="text-[#64748B]">None</span>}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">Selected Accounts</dt>
          <dd className="font-semibold text-[#172033] tabular-nums">{totalAccounts}</dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">Media</dt>
          <dd className="font-medium text-[#172033]">
            {mediaCount === 0
              ? 'Text only'
              : [
                  imageCount > 0 ? `${imageCount} image${imageCount > 1 ? 's' : ''}` : null,
                  videoCount > 0 ? `${videoCount} video${videoCount > 1 ? 's' : ''}` : null,
                ]
                  .filter(Boolean)
                  .join(', ')}
          </dd>
        </div>

        <div className="flex items-center justify-between gap-2">
          <dt className="text-[#64748B]">Publishing Method</dt>
          <dd className="font-medium text-[#172033]">
            {isScheduled ? 'Schedule for Later' : 'Publish Immediately'}
          </dd>
        </div>

        {isScheduled && (
          <div className="flex items-center justify-between gap-2">
            <dt className="text-[#64748B]">Scheduled For</dt>
            <dd className="font-medium text-[#172033]">
              {scheduledAt ? new Date(scheduledAt).toLocaleString() : 'Not set'}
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
