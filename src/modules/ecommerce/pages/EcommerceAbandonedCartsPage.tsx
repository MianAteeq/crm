import { useEffect, useState } from 'react';
import { ExternalLink, RefreshCw, Send } from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceAbandonedCart } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

export default function EcommerceAbandonedCartsPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [carts, setCarts] = useState<EcommerceAbandonedCart[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await ecommerceApi.getAbandonedCarts();
      if (res.success && res.data) setCarts(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleRecover = async (id: number) => {
    try {
      await ecommerceApi.recoverCart(id);
      toast.success(tr('WhatsApp recovery message queued!', 'تمت جدولة رسالة استرداد السلة عبر واتساب!'));
      await load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Failed to queue recovery', 'فشلت جدولة الاسترداد'));
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h1 className="text-xl font-black text-slate-900">{tr('Abandoned Carts', 'السلات المتروكة')}</h1>
        <p className="text-xs text-slate-500">{tr('Recover abandoned Salla carts via approved WhatsApp templates and Salla checkout links.', 'استرداد السلات المتروكة عبر قوالب واتساب المعتمدة وروابط سلة.')}</p>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-10 flex justify-center"><RefreshCw size={20} className="animate-spin text-[#166534]" /></div>
        ) : (
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">{tr('Customer', 'العميل')}</th>
                <th className="py-3 px-4">{tr('Cart Value', 'قيمة السلة')}</th>
                <th className="py-3 px-4">{tr('Status', 'الحالة')}</th>
                <th className="py-3 px-4">{tr('WhatsApp Follow-up', 'متابعة واتساب')}</th>
                <th className="py-3 px-4">{tr('Recovery URL', 'رابط الاسترداد')}</th>
                <th className="py-3 px-4 text-end">{tr('Actions', 'الإجراءات')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {carts.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{c.customer?.name || tr('Anonymous Cart', 'سلة غير مسجلة')}</div>
                    <div className="text-slate-400">{c.customer_phone || c.customer_email || '—'}</div>
                  </td>
                  <td className="py-3 px-4 font-bold">{Number(c.cart_total).toLocaleString()} {c.currency}</td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full font-bold uppercase text-[10px] ${c.cart_status === 'recovered' ? 'bg-emerald-50 text-[#166534]' : 'bg-amber-50 text-amber-700'}`}>
                      {c.cart_status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{c.recovery_message_status || tr('Not sent', 'لم تُرسل')}</td>
                  <td className="py-3 px-4">
                    {c.recovery_url ? (
                      <a href={c.recovery_url} target="_blank" rel="noreferrer" className="inline-flex items-center gap-1 text-[#166534] font-semibold hover:underline">
                        {tr('Checkout Link', 'رابط الدفع')} <ExternalLink size={12} />
                      </a>
                    ) : '—'}
                  </td>
                  <td className="py-3 px-4 text-end">
                    <button
                      type="button"
                      disabled={c.cart_status !== 'abandoned'}
                      onClick={() => handleRecover(c.id)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg bg-[#166534] text-white font-bold text-[11px] disabled:opacity-40 cursor-pointer"
                    >
                      <Send size={11} /> {tr('Send Recovery', 'إرسال استرداد')}
                    </button>
                  </td>
                </tr>
              ))}
              {carts.length === 0 && (
                <tr><td colSpan={6} className="py-8 text-center text-slate-400">{tr('No abandoned carts synced yet.', 'لا توجد سلات متروكة متزامنة بعد.')}</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
