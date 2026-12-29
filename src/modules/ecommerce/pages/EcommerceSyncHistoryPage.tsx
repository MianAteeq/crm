import { useEffect, useMemo, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Database,
  History,
  RefreshCw,
  RotateCcw,
  Search,
  ShieldAlert,
  ShieldCheck,
  Webhook,
  X,
} from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceSyncLog, EcommerceWebhookLog } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

function syncStatusBadge(status: string): { box: string; dot: string } {
  const s = (status || '').toLowerCase();
  if (s === 'completed') return { box: 'bg-emerald-50 text-[#166534] border-emerald-200', dot: 'bg-[#166534]' };
  if (s === 'running' || s === 'processing') return { box: 'bg-blue-50 text-blue-700 border-blue-200', dot: 'bg-blue-500' };
  if (s === 'pending') return { box: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' };
  if (s === 'failed') return { box: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' };
  return { box: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' };
}

function webhookStatusBadge(status: string): { box: string; dot: string } {
  const s = (status || '').toLowerCase();
  if (s === 'processed') return { box: 'bg-emerald-50 text-[#166534] border-emerald-200', dot: 'bg-[#166534]' };
  if (s === 'pending') return { box: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' };
  if (s === 'failed') return { box: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' };
  return { box: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' };
}

export default function EcommerceSyncHistoryPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  // Sync Logs State
  const [syncLogs, setSyncLogs] = useState<EcommerceSyncLog[]>([]);
  const [syncLoading, setSyncLoading] = useState(true);
  const [syncError, setSyncError] = useState<string | null>(null);
  const [syncPage, setSyncPage] = useState(1);
  const [syncPerPage, setSyncPerPage] = useState(25);
  const [syncPager, setSyncPager] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [syncSearch, setSyncSearch] = useState('');
  const [syncStatusFilter, setSyncStatusFilter] = useState('all');
  const [syncModeFilter, setSyncModeFilter] = useState('all');
  const [syncDateFilter, setSyncDateFilter] = useState<'all' | '7' | '30'>('all');

  // Webhook Logs State
  const [webhookLogs, setWebhookLogs] = useState<EcommerceWebhookLog[]>([]);
  const [webhookLoading, setWebhookLoading] = useState(true);
  const [webhookError, setWebhookError] = useState<string | null>(null);
  const [webhookPage, setWebhookPage] = useState(1);
  const [webhookPerPage, setWebhookPerPage] = useState(25);
  const [webhookPager, setWebhookPager] = useState({ current_page: 1, last_page: 1, total: 0 });
  const [webhookSearch, setWebhookSearch] = useState('');
  const [webhookStatusFilter, setWebhookStatusFilter] = useState('all');
  const [webhookSigFilter, setWebhookSigFilter] = useState<'all' | 'valid' | 'invalid'>('all');
  const [webhookDateFilter, setWebhookDateFilter] = useState<'all' | '7' | '30'>('all');

  const [retryingId, setRetryingId] = useState<number | null>(null);
  const [errorModal, setErrorModal] = useState<{ title: string; message: string } | null>(null);

  const loadSyncLogs = async (targetPage = syncPage, perPage = syncPerPage) => {
    try {
      setSyncLoading(true);
      setSyncError(null);
      const res = await ecommerceApi.getSyncLogs({ page: targetPage, per_page: perPage });
      if (res.success && res.data) {
        const pager = res.data;
        setSyncLogs(pager.data || []);
        setSyncPager({
          current_page: pager.current_page || 1,
          last_page: pager.last_page || 1,
          total: pager.total ?? (pager.data?.length || 0),
        });
      }
    } catch (err: any) {
      setSyncError(err?.response?.data?.message || tr('Failed to load sync logs', 'تعذر تحميل سجلات المزامنة'));
    } finally {
      setSyncLoading(false);
    }
  };

  const loadWebhookLogs = async (targetPage = webhookPage, perPage = webhookPerPage) => {
    try {
      setWebhookLoading(true);
      setWebhookError(null);
      const res = await ecommerceApi.getWebhookLogs({ page: targetPage, per_page: perPage });
      if (res.success && res.data) {
        const pager = res.data;
        setWebhookLogs(pager.data || []);
        setWebhookPager({
          current_page: pager.current_page || 1,
          last_page: pager.last_page || 1,
          total: pager.total ?? (pager.data?.length || 0),
        });
      }
    } catch (err: any) {
      setWebhookError(err?.response?.data?.message || tr('Failed to load webhook logs', 'تعذر تحميل سجلات الويب هوك'));
    } finally {
      setWebhookLoading(false);
    }
  };

  useEffect(() => {
    loadSyncLogs(syncPage, syncPerPage);
  }, [syncPage, syncPerPage]);

  useEffect(() => {
    loadWebhookLogs(webhookPage, webhookPerPage);
  }, [webhookPage, webhookPerPage]);

  const handleRefreshAll = () => {
    if (syncLoading || webhookLoading) return;
    loadSyncLogs(syncPage, syncPerPage);
    loadWebhookLogs(webhookPage, webhookPerPage);
  };

  const handleRetryWebhook = async (id: number) => {
    if (retryingId === id) return;
    const confirmed = window.confirm(
      tr('Retry processing this failed webhook event?', 'هل تريد إعادة معالجة حدث الويب هوك الفاشل؟'),
    );
    if (!confirmed) return;

    try {
      setRetryingId(id);
      await ecommerceApi.retryWebhook(id);
      toast.success(tr('Webhook queued for retry', 'تمت إعادة جدولة الحدث'));
      await loadWebhookLogs(webhookPage, webhookPerPage);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Retry failed', 'فشلت إعادة المحاولة'));
    } finally {
      setRetryingId(null);
    }
  };

  const visibleSyncLogs = useMemo(() => {
    const q = syncSearch.trim().toLowerCase();
    const cutoff = syncDateFilter === 'all' ? null : Date.now() - Number(syncDateFilter) * 86400000;
    return syncLogs.filter((l) => {
      if (syncStatusFilter !== 'all' && (l.status || '').toLowerCase() !== syncStatusFilter) return false;
      if (syncModeFilter !== 'all' && (l.sync_type || '').toLowerCase() !== syncModeFilter) return false;
      if (cutoff && l.started_at) {
        const ts = new Date(l.started_at).getTime();
        if (!Number.isNaN(ts) && ts < cutoff) return false;
      }
      if (!q) return true;
      return (
        (l.entity_type || '').toLowerCase().includes(q) ||
        (l.error_message || '').toLowerCase().includes(q)
      );
    });
  }, [syncLogs, syncSearch, syncStatusFilter, syncModeFilter, syncDateFilter]);

  const visibleWebhookLogs = useMemo(() => {
    const q = webhookSearch.trim().toLowerCase();
    const cutoff = webhookDateFilter === 'all' ? null : Date.now() - Number(webhookDateFilter) * 86400000;
    return webhookLogs.filter((w) => {
      if (webhookStatusFilter !== 'all' && (w.processing_status || '').toLowerCase() !== webhookStatusFilter) return false;
      if (webhookSigFilter === 'valid' && !w.signature_valid) return false;
      if (webhookSigFilter === 'invalid' && w.signature_valid) return false;
      if (cutoff && w.received_at) {
        const ts = new Date(w.received_at).getTime();
        if (!Number.isNaN(ts) && ts < cutoff) return false;
      }
      if (!q) return true;
      return (
        (w.event_name || '').toLowerCase().includes(q) ||
        (w.external_event_id || '').toLowerCase().includes(q)
      );
    });
  }, [webhookLogs, webhookSearch, webhookStatusFilter, webhookSigFilter, webhookDateFilter]);

  const kpis = useMemo(() => {
    const totalJobs = syncPager.total || syncLogs.length;
    const successfulJobs = syncLogs.filter((l) => l.status === 'completed').length;
    const failedJobs = syncLogs.filter((l) => l.status === 'failed').length;
    const recordsUpdated = syncLogs.reduce(
      (sum, l) => sum + Number(l.records_created || 0) + Number(l.records_updated || 0),
      0,
    );
    return { totalJobs, successfulJobs, failedJobs, recordsUpdated };
  }, [syncLogs, syncPager.total]);

  const isRefreshing = syncLoading || webhookLoading;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#166534] border border-emerald-100">
              <History size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {tr('Sync & Webhook History', 'سجل المزامنة والويب هوك')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {tr('Monitor background synchronization jobs and Salla webhook deliveries.', 'مراقبة مهام المزامنة في الخلفية ووصول أحداث ويب هوك سلة.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={handleRefreshAll}
            disabled={isRefreshing}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={isRefreshing ? 'animate-spin text-[#166534]' : 'text-slate-500'} />
            <span>{tr('Refresh', 'تحديث')}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <Database size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Total Sync Jobs', 'إجمالي مهام المزامنة')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">{kpis.totalJobs.toLocaleString()}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/70 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Successful Jobs', 'المهام الناجحة')}</p>
            <p className="mt-0.5 text-2xl font-black text-[#166534]">{kpis.successfulJobs.toLocaleString()}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-rose-200/70 bg-rose-50/20 p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-rose-100 text-rose-700">
            <AlertCircle size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600">{tr('Failed Jobs', 'المهام الفاشلة')}</p>
            <p className="mt-0.5 text-2xl font-black text-rose-700">{kpis.failedJobs.toLocaleString()}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <RefreshCw size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Records Updated', 'السجلات المحدثة')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">{kpis.recordsUpdated.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Sync Logs Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900">{tr('Sync Logs', 'سجلات المزامنة')}</h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#166534]">
              {syncPager.total}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={syncSearch}
                onChange={(e) => setSyncSearch(e.target.value)}
                placeholder={tr('Search entity...', 'بحث بالنوع...')}
                className="h-9 w-44 rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs outline-none focus:border-[#166534] focus:bg-white"
              />
            </div>

            <select
              value={syncStatusFilter}
              onChange={(e) => setSyncStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{tr('All Statuses', 'كل الحالات')}</option>
              <option value="completed">{tr('Completed', 'مكتمل')}</option>
              <option value="running">{tr('Running', 'قيد التشغيل')}</option>
              <option value="pending">{tr('Pending', 'معلق')}</option>
              <option value="failed">{tr('Failed', 'فشل')}</option>
            </select>

            <select
              value={syncModeFilter}
              onChange={(e) => setSyncModeFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{tr('All Modes', 'كل الأوضاع')}</option>
              <option value="manual">{tr('Manual', 'يدوي')}</option>
              <option value="scheduled">{tr('Scheduled', 'مجدول')}</option>
              <option value="initial">{tr('Initial', 'أولي')}</option>
            </select>

            <select
              value={syncDateFilter}
              onChange={(e) => setSyncDateFilter(e.target.value as any)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{tr('All Time', 'كل الأوقات')}</option>
              <option value="7">{tr('Last 7 Days', 'آخر 7 أيام')}</option>
              <option value="30">{tr('Last 30 Days', 'آخر 30 يوماً')}</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">{tr('Entity', 'الكيان')}</th>
                <th className="py-3 px-4">{tr('Mode', 'الوضع')}</th>
                <th className="py-3 px-4">{tr('Processed', 'المعالج')}</th>
                <th className="py-3 px-4">{tr('Status', 'الحالة')}</th>
                <th className="py-3 px-4">{tr('Details / Error', 'التفاصيل / الخطأ')}</th>
                <th className="py-3 px-4">{tr('Started', 'البدء')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {syncLoading ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center text-slate-400">
                    <RefreshCw size={20} className="animate-spin text-[#166534] mx-auto" />
                  </td>
                </tr>
              ) : syncError ? (
                <tr>
                  <td colSpan={6} className="py-10 text-center text-rose-600 font-semibold">{syncError}</td>
                </tr>
              ) : visibleSyncLogs.length > 0 ? (
                visibleSyncLogs.map((l) => {
                  const badge = syncStatusBadge(l.status);
                  return (
                    <tr key={l.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-bold text-slate-900">{l.entity_type}</td>
                      <td className="py-3.5 px-4 text-slate-600">{l.sync_type}</td>
                      <td className="py-3.5 px-4 font-medium text-slate-700">
                        {l.records_processed} ({l.records_created} new, {l.records_updated} upd, {l.records_failed} err)
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${badge.box}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          <span>{l.status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 max-w-xs">
                        {l.error_message ? (
                          <button
                            type="button"
                            onClick={() => setErrorModal({ title: `${l.entity_type} (${l.sync_type})`, message: l.error_message! })}
                            title={l.error_message}
                            className="truncate max-w-[260px] block text-rose-600 font-medium hover:underline text-start cursor-pointer"
                          >
                            {l.error_message}
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {l.started_at ? new Date(l.started_at).toLocaleString() : '—'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-12 px-6 text-center">
                    <p className="text-sm font-bold text-slate-800">{tr('No synchronization history available.', 'لا يوجد سجل مزامنة متاح.')}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {tr(
                        'Synchronization jobs will appear here after your connected stores execute their scheduled or manual synchronization.',
                        'ستظهر مهام المزامنة هنا بعد تنفيذ المزامنة المجدولة أو اليدوية لمتاجرك المرتبطة.',
                      )}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Sync Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>{tr('Total:', 'الإجمالي:')} {syncPager.total}</span>
            <select
              value={syncPerPage}
              onChange={(e) => {
                setSyncPerPage(Number(e.target.value));
                setSyncPage(1);
              }}
              className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
            >
              {[10, 25, 50].map((n) => (
                <option key={n} value={n}>{n} / {tr('page', 'صفحة')}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={syncPager.current_page <= 1}
              onClick={() => setSyncPage((p) => Math.max(1, p - 1))}
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={14} className={isRtl ? 'rotate-180' : ''} />
            </button>
            <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-emerald-50 px-2.5 font-bold text-[#166534]">
              {syncPager.current_page} / {syncPager.last_page}
            </span>
            <button
              type="button"
              disabled={syncPager.current_page >= syncPager.last_page}
              onClick={() => setSyncPage((p) => Math.min(syncPager.last_page, p + 1))}
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={14} className={isRtl ? 'rotate-180' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Webhook Logs Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-hidden">
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div className="flex items-center gap-2.5">
            <Webhook size={18} className="text-[#166534]" />
            <h2 className="text-base font-bold text-slate-900">{tr('Webhook Logs', 'سجلات الويب هوك')}</h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#166534]">
              {webhookPager.total}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2">
            <div className="relative">
              <Search size={13} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={webhookSearch}
                onChange={(e) => setWebhookSearch(e.target.value)}
                placeholder={tr('Search event name...', 'بحث باسم الحدث...')}
                className="h-9 w-44 rounded-xl border border-slate-200 bg-slate-50/70 pl-8 pr-3 text-xs outline-none focus:border-[#166534] focus:bg-white"
              />
            </div>

            <select
              value={webhookStatusFilter}
              onChange={(e) => setWebhookStatusFilter(e.target.value)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{tr('All Statuses', 'كل الحالات')}</option>
              <option value="processed">{tr('Processed', 'تمت المعالجة')}</option>
              <option value="pending">{tr('Pending', 'معلق')}</option>
              <option value="failed">{tr('Failed', 'فشل')}</option>
            </select>

            <select
              value={webhookSigFilter}
              onChange={(e) => setWebhookSigFilter(e.target.value as any)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{tr('All Signatures', 'كل التواقيع')}</option>
              <option value="valid">{tr('Valid', 'صالح')}</option>
              <option value="invalid">{tr('Invalid', 'غير صالح')}</option>
            </select>

            <select
              value={webhookDateFilter}
              onChange={(e) => setWebhookDateFilter(e.target.value as any)}
              className="h-9 rounded-xl border border-slate-200 bg-white px-2.5 text-xs font-semibold text-slate-700 outline-none"
            >
              <option value="all">{tr('All Time', 'كل الأوقات')}</option>
              <option value="7">{tr('Last 7 Days', 'آخر 7 أيام')}</option>
              <option value="30">{tr('Last 30 Days', 'آخر 30 يوماً')}</option>
            </select>
          </div>
        </div>

        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3 px-4">{tr('Event', 'الحدث')}</th>
                <th className="py-3 px-4">{tr('Signature', 'التوقيع')}</th>
                <th className="py-3 px-4">{tr('Status', 'الحالة')}</th>
                <th className="py-3 px-4">{tr('Received', 'الاستلام')}</th>
                <th className="py-3 px-4 text-end">{tr('Retry', 'إعادة')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {webhookLoading ? (
                <tr>
                  <td colSpan={5} className="py-12 text-center text-slate-400">
                    <RefreshCw size={20} className="animate-spin text-[#166534] mx-auto" />
                  </td>
                </tr>
              ) : webhookError ? (
                <tr>
                  <td colSpan={5} className="py-10 text-center text-rose-600 font-semibold">{webhookError}</td>
                </tr>
              ) : visibleWebhookLogs.length > 0 ? (
                visibleWebhookLogs.map((w) => {
                  const badge = webhookStatusBadge(w.processing_status);
                  return (
                    <tr key={w.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">{w.event_name}</td>
                      <td className="py-3.5 px-4">
                        {w.signature_valid ? (
                          <span className="inline-flex items-center gap-1 text-emerald-700 font-semibold">
                            <ShieldCheck size={13} /> {tr('Valid', 'صالح')}
                          </span>
                        ) : (
                          <span className="inline-flex items-center gap-1 text-rose-600 font-semibold">
                            <ShieldAlert size={13} /> {tr('Invalid', 'غير صالح')}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${badge.box}`}>
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          <span>{w.processing_status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {w.received_at ? new Date(w.received_at).toLocaleString() : '—'}
                      </td>
                      <td className="py-3.5 px-4 text-end">
                        {w.processing_status === 'failed' && w.signature_valid ? (
                          <button
                            type="button"
                            disabled={retryingId === w.id}
                            onClick={() => handleRetryWebhook(w.id)}
                            className="inline-flex items-center gap-1 rounded-lg border border-slate-200 px-2.5 py-1 text-[11px] font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-40"
                          >
                            <RotateCcw size={12} className={retryingId === w.id ? 'animate-spin' : ''} />
                            <span>{tr('Retry', 'إعادة')}</span>
                          </button>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={5} className="py-12 px-6 text-center">
                    <p className="text-sm font-bold text-slate-800">{tr('No webhook deliveries available.', 'لا توجد أحداث ويب هوك متاحة.')}</p>
                    <p className="mt-1 text-xs text-slate-500">
                      {tr(
                        'Webhook events will appear here when Salla sends events to your connected THROBTECH integration.',
                        'ستظهر أحداث الويب هوك هنا عندما يرسل متجر سلة الأحداث إلى تكامل THROBTECH المرتبط.',
                      )}
                    </p>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Webhook Pagination */}
        <div className="flex flex-wrap items-center justify-between gap-3 border-t border-slate-100 px-5 py-3 text-xs text-slate-500">
          <div className="flex items-center gap-2">
            <span>{tr('Total:', 'الإجمالي:')} {webhookPager.total}</span>
            <select
              value={webhookPerPage}
              onChange={(e) => {
                setWebhookPerPage(Number(e.target.value));
                setWebhookPage(1);
              }}
              className="h-7 rounded-lg border border-slate-200 bg-white px-2 text-xs text-slate-700"
            >
              {[10, 25, 50].map((n) => (
                <option key={n} value={n}>{n} / {tr('page', 'صفحة')}</option>
              ))}
            </select>
          </div>
          <div className="flex items-center gap-1.5">
            <button
              type="button"
              disabled={webhookPager.current_page <= 1}
              onClick={() => setWebhookPage((p) => Math.max(1, p - 1))}
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronLeft size={14} className={isRtl ? 'rotate-180' : ''} />
            </button>
            <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-emerald-50 px-2.5 font-bold text-[#166534]">
              {webhookPager.current_page} / {webhookPager.last_page}
            </span>
            <button
              type="button"
              disabled={webhookPager.current_page >= webhookPager.last_page}
              onClick={() => setWebhookPage((p) => Math.min(webhookPager.last_page, p + 1))}
              className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white disabled:opacity-40 cursor-pointer"
            >
              <ChevronRight size={14} className={isRtl ? 'rotate-180' : ''} />
            </button>
          </div>
        </div>
      </div>

      {/* Full Error Details Modal */}
      {errorModal && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">{errorModal.title}</h3>
              <button
                type="button"
                onClick={() => setErrorModal(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>
            <pre className="whitespace-pre-wrap rounded-xl border border-rose-200 bg-rose-50 p-4 text-xs text-rose-800">
              {errorModal.message}
            </pre>
            <div className="flex justify-end">
              <button
                type="button"
                onClick={() => setErrorModal(null)}
                className="rounded-xl bg-slate-900 px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {tr('Close', 'إغلاق')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
