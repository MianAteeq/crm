import { useEffect, useState } from 'react';
import { RefreshCw, RotateCcw } from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceSyncLog, EcommerceWebhookLog } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

export default function EcommerceSyncHistoryPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [syncLogs, setSyncLogs] = useState<EcommerceSyncLog[]>([]);
  const [webhookLogs, setWebhookLogs] = useState<EcommerceWebhookLog[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [sRes, wRes] = await Promise.all([ecommerceApi.getSyncLogs(), ecommerceApi.getWebhookLogs()]);
      if (sRes.success && sRes.data) setSyncLogs(sRes.data.data || []);
      if (wRes.success && wRes.data) setWebhookLogs(wRes.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRetryWebhook = async (id: number) => {
    try {
      await ecommerceApi.retryWebhook(id);
      toast.success(tr('Webhook queued for retry', 'تمت إعادة جدولة الحدث'));
      await load();
    } catch {
      toast.error(tr('Retry failed', 'فشلت إعادة المحاولة'));
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-slate-900">{tr('Sync & Webhook History', 'سجل المزامنة والويب هوك')}</h1>
          <p className="text-xs text-slate-500">{tr('Monitor background synchronization jobs and Salla webhook deliveries.', 'مراقبة مهام المزامنة وأحداث الويب هوك.')}</p>
        </div>
        <button type="button" onClick={load} className="p-2 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer">
          <RefreshCw size={15} className={loading ? 'animate-spin text-[#166534]' : 'text-slate-600'} />
        </button>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 overflow-x-auto">
        <h2 className="text-sm font-bold text-slate-900">{tr('Sync Logs', 'سجلات المزامنة')}</h2>
        <table className="w-full text-start text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="py-2.5 px-3">{tr('Entity', 'النوع')}</th>
              <th className="py-2.5 px-3">{tr('Mode', 'الوضع')}</th>
              <th className="py-2.5 px-3">{tr('Processed', 'المعالج')}</th>
              <th className="py-2.5 px-3">{tr('Status', 'الحالة')}</th>
              <th className="py-2.5 px-3">{tr('Details / Error', 'التفاصيل / الخطأ')}</th>
              <th className="py-2.5 px-3">{tr('Started', 'البدء')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {syncLogs.map((l) => (
              <tr key={l.id}>
                <td className="py-2.5 px-3 font-bold">{l.entity_type}</td>
                <td className="py-2.5 px-3">{l.sync_type}</td>
                <td className="py-2.5 px-3">{l.records_processed} ({l.records_created} new, {l.records_updated} upd, {l.records_failed} err)</td>
                <td className="py-2.5 px-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px] uppercase">{l.status}</span></td>
                <td className="py-2.5 px-3 text-rose-600 max-w-xs truncate" title={l.error_message || ''}>{l.error_message || '—'}</td>
                <td className="py-2.5 px-3 text-slate-400">{l.started_at ? new Date(l.started_at).toLocaleString() : '—'}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3 overflow-x-auto">
        <h2 className="text-sm font-bold text-slate-900">{tr('Webhook Logs', 'سجلات الويب هوك')}</h2>
        <table className="w-full text-start text-xs">
          <thead className="bg-slate-50 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="py-2.5 px-3">{tr('Event', 'الحدث')}</th>
              <th className="py-2.5 px-3">{tr('Signature', 'التوقيع')}</th>
              <th className="py-2.5 px-3">{tr('Status', 'الحالة')}</th>
              <th className="py-2.5 px-3">{tr('Received', 'الاستلام')}</th>
              <th className="py-2.5 px-3 text-end">{tr('Retry', 'إعادة')}</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {webhookLogs.map((w) => (
              <tr key={w.id}>
                <td className="py-2.5 px-3 font-mono font-bold">{w.event_name}</td>
                <td className="py-2.5 px-3">{w.signature_valid ? 'Valid' : 'Invalid'}</td>
                <td className="py-2.5 px-3"><span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px] uppercase">{w.processing_status}</span></td>
                <td className="py-2.5 px-3 text-slate-400">{w.received_at ? new Date(w.received_at).toLocaleString() : '—'}</td>
                <td className="py-2.5 px-3 text-end">
                  {w.processing_status === 'failed' && w.signature_valid && (
                    <button type="button" onClick={() => handleRetryWebhook(w.id)} className="p-1.5 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer">
                      <RotateCcw size={13} />
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
