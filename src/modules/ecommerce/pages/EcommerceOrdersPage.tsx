import { useEffect, useState } from 'react';
import { RefreshCw, Search } from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceOrder } from '../types/ecommerce';
import { useI18n } from '../../../i18n';

export default function EcommerceOrdersPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [orders, setOrders] = useState<EcommerceOrder[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await ecommerceApi.getOrders({ search: search.trim() || undefined });
      if (res.success && res.data) setOrders(res.data.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900">{tr('Orders', 'الطلبات')}</h1>
          <p className="text-xs text-slate-500">{tr('Synchronized orders with separated order status and payment status.', 'الطلبات المتزامنة مع فصل حالة الطلب عن حالة الدفع.')}</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Order # or customer...', 'رقم الطلب أو العميل...')}
              className="pl-8 pr-3 py-2 rounded-xl border border-slate-200 text-xs bg-slate-50"
            />
          </div>
          <button type="submit" className="px-3 py-2 rounded-xl bg-[#166534] text-white text-xs font-bold cursor-pointer">
            {tr('Search', 'بحث')}
          </button>
        </form>
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        {loading ? (
          <div className="p-10 flex justify-center"><RefreshCw size={20} className="animate-spin text-[#166534]" /></div>
        ) : (
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[11px]">
              <tr>
                <th className="py-3 px-4">{tr('Order #', 'رقم الطلب')}</th>
                <th className="py-3 px-4">{tr('Customer', 'العميل')}</th>
                <th className="py-3 px-4">{tr('Total', 'الإجمالي')}</th>
                <th className="py-3 px-4">{tr('Order Status', 'حالة الطلب')}</th>
                <th className="py-3 px-4">{tr('Payment Status', 'حالة الدفع')}</th>
                <th className="py-3 px-4">{tr('Items', 'المنتجات')}</th>
                <th className="py-3 px-4">{tr('Date', 'التاريخ')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {orders.map((o) => (
                <tr key={o.id}>
                  <td className="py-3 px-4 font-bold text-slate-900">#{o.order_number || o.external_order_id}</td>
                  <td className="py-3 px-4">
                    <div className="font-semibold text-slate-800">{o.customer?.name || 'Guest'}</div>
                    <div className="text-slate-400">{o.customer?.phone || o.customer?.email || ''}</div>
                  </td>
                  <td className="py-3 px-4 font-bold">{Number(o.total_amount).toLocaleString()} {o.currency}</td>
                  <td className="py-3 px-4"><span className="px-2 py-0.5 rounded-full bg-slate-100 text-slate-700 font-semibold uppercase text-[10px]">{o.order_status}</span></td>
                  <td className="py-3 px-4">
                    <span className={`px-2 py-0.5 rounded-full font-semibold uppercase text-[10px] ${o.payment_status === 'paid' ? 'bg-emerald-50 text-[#166534]' : 'bg-amber-50 text-amber-700'}`}>
                      {o.payment_status}
                    </span>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{o.items?.length ?? 0}</td>
                  <td className="py-3 px-4 text-slate-400">{o.order_date ? new Date(o.order_date).toLocaleDateString() : '—'}</td>
                </tr>
              ))}
              {orders.length === 0 && (
                <tr><td colSpan={7} className="py-8 text-center text-slate-400">{tr('No orders synced yet.', 'لا توجد طلبات متزامنة بعد.')}</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
