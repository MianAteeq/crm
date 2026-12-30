import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  Clock,
  Coins,
  CreditCard,
  Filter,
  RefreshCw,
  Search,
  Wallet,
} from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommercePayment } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

function paymentBadgeStyle(status: string): { box: string; dot: string } {
  const s = (status || '').toLowerCase();
  if (s === 'paid' || s === 'completed' || s === 'settled' || s === 'captured') {
    return { box: 'bg-emerald-50 text-[#166534] border-emerald-200', dot: 'bg-[#166534]' };
  }
  if (s === 'pending' || s === 'authorized') {
    return { box: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' };
  }
  if (s === 'failed') {
    return { box: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' };
  }
  if (s === 'refunded' || s === 'partially_refunded') {
    return { box: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500' };
  }
  if (s === 'partially_paid') {
    return { box: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' };
  }
  return { box: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' };
}

export default function EcommercePaymentsPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  const [payments, setPayments] = useState<EcommercePayment[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [methodFilter, setMethodFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<'all' | 'salla' | 'zid'>('all');
  const [filterOpen, setFilterOpen] = useState(false);

  const [page, setPage] = useState(1);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    from: 0,
    to: 0,
  });

  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const load = async (targetPage = page) => {
    try {
      setLoading(true);
      setError(null);
      const res = await ecommerceApi.getPayments({
        payment_status: statusFilter !== 'all' ? statusFilter : undefined,
        provider: providerFilter !== 'all' ? providerFilter : undefined,
        page: targetPage,
        per_page: 15,
      });
      if (res.success && res.data) {
        const pager = res.data;
        setPayments(pager.data || []);
        setPagination({
          current_page: pager.current_page || 1,
          last_page: pager.last_page || 1,
          total: pager.total ?? (pager.data?.length || 0),
          from: pager.from ?? (pager.data?.length ? 1 : 0),
          to: pager.to ?? (pager.data?.length || 0),
        });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || tr('Failed to load payment transactions', 'تعذر تحميل معاملات الدفع');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, statusFilter, providerFilter]);

  const availableMethods = useMemo(() => {
    const set = new Set<string>();
    payments.forEach((p) => {
      if (p.payment_method) set.add(p.payment_method);
    });
    return Array.from(set);
  }, [payments]);

  const visiblePayments = useMemo(() => {
    const q = search.trim().toLowerCase();
    return payments.filter((p) => {
      if (methodFilter !== 'all' && (p.payment_method || '').toLowerCase() !== methodFilter.toLowerCase()) {
        return false;
      }
      if (!q) return true;
      const tx = (p.external_payment_id || '').toLowerCase();
      const ord = (p.order?.order_number || '').toLowerCase();
      const method = (p.payment_method || '').toLowerCase();
      return tx.includes(q) || ord.includes(q) || method.includes(q);
    });
  }, [payments, search, methodFilter]);

  const kpis = useMemo(() => {
    const totalPayments = pagination.total || visiblePayments.length;
    const totalAmount = visiblePayments.reduce((sum, p) => sum + Number(p.transaction_amount || 0), 0);
    const currency = visiblePayments[0]?.currency || 'SAR';
    const completed = visiblePayments.filter((p) =>
      ['completed', 'paid', 'settled', 'captured'].includes((p.payment_status || '').toLowerCase()),
    ).length;
    const pending = visiblePayments.filter((p) =>
      ['pending', 'authorized'].includes((p.payment_status || '').toLowerCase()),
    ).length;
    return { totalPayments, totalAmount, currency, completed, pending };
  }, [visiblePayments, pagination.total]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#166534] border border-emerald-100">
              <CreditCard size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {tr('Payments & Transactions', 'المدفوعات والمعاملات')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {tr('Payment transactions retrieved from Salla Admin v2.', 'معاملات الدفع المستردة تلقائياً من سلة.')}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => load(page)}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-[#166534]' : 'text-slate-500'} />
            <span>{tr('Refresh', 'تحديث')}</span>
          </button>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <Coins size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Total Payments', 'إجمالي المدفوعات')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">{kpis.totalPayments.toLocaleString()}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <Wallet size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Total Amount', 'إجمالي المبلغ')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">
              {kpis.totalAmount.toLocaleString(undefined, { maximumFractionDigits: 2 })} {kpis.currency}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-emerald-200/70 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Completed', 'مكتملة')}</p>
            <p className="mt-0.5 text-2xl font-black text-[#166534]">{kpis.completed.toLocaleString()}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/30 p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <Clock size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600">{tr('Pending', 'معلقة')}</p>
            <p className="mt-0.5 text-2xl font-black text-amber-700">{kpis.pending.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Transactions Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-visible">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 p-5">
          <h2 className="text-base font-bold text-slate-900">{tr('Transactions', 'المعاملات')}</h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('Search by transaction ID, order #...', 'بحث برقم العملية أو رقم الطلب...')}
                className="h-9 w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-[#166534] focus:bg-white"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  methodFilter !== 'all'
                    ? 'border-[#166534] bg-emerald-50 text-[#166534]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Filter size={14} />
              </button>

              {filterOpen && (
                <div className="absolute right-0 z-30 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl space-y-3 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">{tr('Payment Method', 'وسيلة الدفع')}</label>
                    <select
                      value={methodFilter}
                      onChange={(e) => setMethodFilter(e.target.value)}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none"
                    >
                      <option value="all">{tr('All Methods', 'كل الوسائل')}</option>
                      {availableMethods.map((m) => (
                        <option key={m} value={m}>
                          {m.toUpperCase()}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div className="flex justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setMethodFilter('all');
                        setFilterOpen(false);
                      }}
                      className="text-slate-500 hover:text-slate-800 font-semibold cursor-pointer"
                    >
                      {tr('Reset', 'إعادة ضبط')}
                    </button>
                    <button
                      type="button"
                      onClick={() => setFilterOpen(false)}
                      className="rounded-lg bg-[#166534] px-3 py-1 font-bold text-white cursor-pointer"
                    >
                      {tr('Done', 'تم')}
                    </button>
                  </div>
                </div>
              )}
            </div>

            <select
              value={providerFilter}
              onChange={(e) => {
                setProviderFilter(e.target.value as any);
                setPage(1);
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#166534]"
            >
              <option value="all">{tr('All Providers', 'كل المزودين')}</option>
              <option value="salla">Salla</option>
              <option value="zid">Zid</option>
              <option value="shopify">Shopify</option>
            </select>

            <select
              value={statusFilter}
              onChange={(e) => {
                setStatusFilter(e.target.value);
                setPage(1);
              }}
              className="h-9 rounded-xl border border-slate-200 bg-white px-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#166534]"
            >
              <option value="all">{tr('All Statuses', 'كل الحالات')}</option>
              <option value="completed">{tr('Completed', 'مكتمل')}</option>
              <option value="paid">{tr('Paid', 'مدفوع')}</option>
              <option value="pending">{tr('Pending', 'معلق')}</option>
              <option value="partially_paid">{tr('Partially Paid', 'مدفوع جزئياً')}</option>
              <option value="failed">{tr('Failed', 'فشل')}</option>
              <option value="refunded">{tr('Refunded', 'مسترد')}</option>
            </select>
          </div>
        </div>

        {/* Table + Empty State */}
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3.5 px-4">{tr('Transaction ID', 'مرجع العملية')}</th>
                <th className="py-3.5 px-4">{tr('Order', 'الطلب')}</th>
                <th className="py-3.5 px-4">{tr('Method', 'الوسيلة')}</th>
                <th className="py-3.5 px-4">{tr('Amount', 'المبلغ')}</th>
                <th className="py-3.5 px-4">{tr('Status', 'الحالة')}</th>
                <th className="py-3.5 px-4">{tr('Date', 'التاريخ')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <RefreshCw size={22} className="animate-spin text-[#166534]" />
                      <span>{tr('Loading payment transactions...', 'جاري تحميل معاملات الدفع...')}</span>
                    </div>
                  </td>
                </tr>
              ) : error ? (
                <tr>
                  <td colSpan={6} className="py-12 text-center space-y-2">
                    <p className="font-semibold text-rose-600">{error}</p>
                    <button
                      type="button"
                      onClick={() => load(page)}
                      className="rounded-lg border border-slate-200 px-3 py-1.5 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {tr('Retry', 'إعادة المحاولة')}
                    </button>
                  </td>
                </tr>
              ) : visiblePayments.length > 0 ? (
                visiblePayments.map((p) => {
                  const badge = paymentBadgeStyle(p.payment_status);
                  return (
                    <tr key={p.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4 font-mono font-bold text-slate-900">
                        {p.external_payment_id}
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">
                        {p.order?.order_number ? `#${p.order.order_number}` : '—'}
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-0.5 text-[11px] font-semibold uppercase text-slate-700">
                          {p.payment_method || '—'}
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {Number(p.transaction_amount).toLocaleString()} {p.currency}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${badge.box}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          <span>{p.payment_status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {p.transaction_date ? new Date(p.transaction_date).toLocaleString() : '—'}
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 px-6 text-center">
                    <div className="mx-auto max-w-sm space-y-3">
                      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-50 border border-emerald-100 text-[#166534]">
                        <Wallet size={36} strokeWidth={1.6} />
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {tr('No payments synced yet', 'لا توجد مدفوعات متزامنة بعد')}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-500">
                        {tr(
                          'Payment transactions will appear here after they are synced from Salla Admin v2.',
                          'ستظهر معاملات الدفع هنا تلقائياً بعد مزامنتها من سلة.',
                        )}
                      </p>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {visiblePayments.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
            <span>
              {tr(
                `Showing ${pagination.from} to ${pagination.to} of ${pagination.total} transaction(s)`,
                `عرض ${pagination.from} إلى ${pagination.to} من أصل ${pagination.total}`,
              )}
            </span>

            <div className="flex items-center gap-1.5">
              <button
                type="button"
                disabled={pagination.current_page <= 1}
                onClick={() => setPage((p) => Math.max(1, p - 1))}
                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                aria-label={tr('Previous page', 'الصفحة السابقة')}
              >
                <ChevronLeft size={14} className={isRtl ? 'rotate-180' : ''} />
              </button>
              <span className="grid h-8 min-w-8 place-items-center rounded-lg bg-emerald-50 px-2.5 font-bold text-[#166534]">
                {pagination.current_page}
              </span>
              <button
                type="button"
                disabled={pagination.current_page >= pagination.last_page}
                onClick={() => setPage((p) => Math.min(pagination.last_page, p + 1))}
                className="grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                aria-label={tr('Next page', 'الصفحة التالية')}
              >
                <ChevronRight size={14} className={isRtl ? 'rotate-180' : ''} />
              </button>
            </div>
          </div>
        )}
      </div>
    </div>
  );
}
