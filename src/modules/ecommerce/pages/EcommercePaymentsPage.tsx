import { useEffect, useState } from 'react';
import { RefreshCw } from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommercePayment } from '../types/ecommerce';
import { useI18n } from '../../../i18n';

export default function EcommercePaymentsPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [payments, setPayments] = useState<EcommercePayment[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    ecommerceApi
      .getPayments()
      .then((res) => {
        if (res.success && res.data) setPayments(res.data.data || []);
      })
      .finally(() => setLoading(false));
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h1 className="text-xl font-black text-slate-900">{tr('Payments & Transactions', 'المدفوعات والمعاملات')}</h1>
        <p className="text-xs text-slate-500">{tr('Payment transactions retrieved from Salla Admin v2.', 'المعاملات المالية المستردة من سلة.')}</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-10 flex justify-center"><RefreshCw size={20} className="animate-spin text-[#166534]" /></div>
        ) : (
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">{tr('Transaction ID', 'مرجع العملية')}</th>
                <th className="py-3 px-4">{tr('Order', 'الطلب')}</th>
                <th className="py-3 px-4">{tr('Method', 'الوسيلة')}</th>
                <th className="py-3 px-4">{tr('Amount', 'المبلغ')}</th>
                <th className="py-3 px-4">{tr('Status', 'الحالة')}</th>
                <th className="py-3 px-4">{tr('Date', 'التاريخ')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {payments.map((p) => (
                <tr key={p.id}>
                  <td className="py-3 px-4 font-mono font-bold text-slate-800">{p.external_payment_id}</td>
                  <td className="py-3 px-4">{p.order?.order_number ? `#${p.order.order_number}` : '—'}</td>
                  <td className="py-3 px-4 uppercase text-slate-600">{p.payment_method || '—'}</td>
                  <td className="py-3 px-4 font-bold">{Number(p.transaction_amount).toLocaleString()} {p.currency}</td>
                  <td className="py-3 px-4">
                    <span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-bold uppercase text-[10px]">
                      {p.payment_status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-400">{p.transaction_date ? new Date(p.transaction_date).toLocaleString() : '—'}</td>
                </tr>
              ))}
              {payments.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">{tr('No payments synced yet.', 'لا توجد مدفوعات متزامنة بعد.')}</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
