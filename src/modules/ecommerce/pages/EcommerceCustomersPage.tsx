import { useEffect, useState } from 'react';
import { RefreshCw, Search, UserCheck } from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceCustomer } from '../types/ecommerce';
import { useI18n } from '../../../i18n';

export default function EcommerceCustomersPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [customers, setCustomers] = useState<EcommerceCustomer[]>([]);
  const [search, setSearch] = useState('');
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const res = await ecommerceApi.getCustomers({ search: search.trim() || undefined });
      if (res.success && res.data) setCustomers(res.data.data || []);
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
          <h1 className="text-xl font-black text-slate-900">{tr('E-commerce Customers', 'عملاء المتجر')}</h1>
          <p className="text-xs text-slate-500">{tr('Synchronized store customers and linked CRM contacts.', 'العملاء المتزامنون وربطهم بجهات الاتصال في النظام.')}</p>
        </div>
        <form onSubmit={(e) => { e.preventDefault(); load(); }} className="flex gap-2">
          <div className="relative">
            <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              placeholder={tr('Search name, email, phone...', 'بحث بالاسم أو البريد أو الجوال...')}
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
                <th className="py-3 px-4">{tr('Customer', 'العميل')}</th>
                <th className="py-3 px-4">{tr('Store', 'المتجر')}</th>
                <th className="py-3 px-4">{tr('Orders', 'الطلبات')}</th>
                <th className="py-3 px-4">{tr('Total Spent', 'إجمالي المشتريات')}</th>
                <th className="py-3 px-4">{tr('CRM Contact', 'جهة الاتصال')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {customers.map((c) => (
                <tr key={c.id}>
                  <td className="py-3 px-4">
                    <div className="font-bold text-slate-900">{c.name || c.external_customer_id}</div>
                    <div className="text-slate-500">{c.phone || c.email || '—'}</div>
                  </td>
                  <td className="py-3 px-4 text-slate-600">{c.integration?.store_name || 'Salla'}</td>
                  <td className="py-3 px-4 font-bold">{c.orders_count}</td>
                  <td className="py-3 px-4 font-bold">{Number(c.total_spent).toLocaleString()} SAR</td>
                  <td className="py-3 px-4">
                    {c.contact_id ? (
                      <span className="inline-flex items-center gap-1 px-2 py-0.5 rounded-full bg-emerald-50 text-[#166534] font-bold text-[10px]">
                        <UserCheck size={11} /> #{c.contact_id}
                      </span>
                    ) : (
                      <span className="text-slate-400">{tr('Unlinked', 'غير مرتبط')}</span>
                    )}
                  </td>
                </tr>
              ))}
              {customers.length === 0 && (
                <tr><td colSpan={5} className="py-8 text-center text-slate-400">{tr('No customers synced yet.', 'لا يوجد عملاء متزامنون بعد.')}</td></tr>
              )}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
