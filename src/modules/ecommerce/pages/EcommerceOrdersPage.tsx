import { useEffect, useMemo, useState } from 'react';
import {
  ChevronLeft,
  ChevronRight,
  ClipboardList,
  Clock,
  Coins,
  Filter,
  Package,
  RefreshCw,
  Search,
  ShoppingCart,
  X,
} from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceOrder } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

function getInitials(name?: string | null): string {
  const src = (name || 'GU').trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

function orderStatusBadgeClass(status: string): string {
  const s = (status || '').toLowerCase();
  if (s === 'completed' || s === 'delivered') {
    return 'bg-emerald-50 text-[#166534] border-emerald-200';
  }
  if (s === 'processing' || s === 'in_progress' || s === 'shipped') {
    return 'bg-blue-50 text-blue-700 border-blue-200';
  }
  if (s === 'under_review' || s === 'pending' || s === 'awaiting_review') {
    return 'bg-slate-100 text-slate-700 border-slate-200';
  }
  if (s === 'cancelled' || s === 'canceled') {
    return 'bg-rose-50 text-rose-700 border-rose-200';
  }
  if (s === 'refunded') {
    return 'bg-purple-50 text-purple-700 border-purple-200';
  }
  return 'bg-slate-100 text-slate-700 border-slate-200';
}

function paymentStatusBadge(status: string): { box: string; dot: string } {
  const s = (status || '').toLowerCase();
  if (s === 'paid' || s === 'completed' || s === 'settled') {
    return { box: 'bg-emerald-50 text-[#166534] border-emerald-200', dot: 'bg-[#166534]' };
  }
  if (s === 'pending' || s === 'authorized') {
    return { box: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' };
  }
  if (s === 'partially_paid') {
    return { box: 'bg-sky-50 text-sky-700 border-sky-200', dot: 'bg-sky-500' };
  }
  if (s === 'failed') {
    return { box: 'bg-rose-50 text-rose-700 border-rose-200', dot: 'bg-rose-500' };
  }
  if (s === 'refunded') {
    return { box: 'bg-purple-50 text-purple-700 border-purple-200', dot: 'bg-purple-500' };
  }
  return { box: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' };
}

export default function EcommerceOrdersPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  const [orders, setOrders] = useState<EcommerceOrder[]>([]);
  const [search, setSearch] = useState('');
  const [orderStatus, setOrderStatus] = useState<string>('all');
  const [paymentStatus, setPaymentStatus] = useState<string>('all');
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
  const [detailOrder, setDetailOrder] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const load = async (targetPage = page) => {
    try {
      setLoading(true);
      setError(null);
      const res = await ecommerceApi.getOrders({
        search: search.trim() || undefined,
        order_status: orderStatus !== 'all' ? orderStatus : undefined,
        payment_status: paymentStatus !== 'all' ? paymentStatus : undefined,
        provider: providerFilter !== 'all' ? providerFilter : undefined,
        page: targetPage,
        per_page: 15,
      });
      if (res.success && res.data) {
        const pager = res.data;
        setOrders(pager.data || []);
        setPagination({
          current_page: pager.current_page || 1,
          last_page: pager.last_page || 1,
          total: pager.total ?? (pager.data?.length || 0),
          from: pager.from ?? (pager.data?.length ? 1 : 0),
          to: pager.to ?? (pager.data?.length || 0),
        });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || tr('Failed to load orders', 'تعذر تحميل الطلبات');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, orderStatus, paymentStatus, providerFilter]);

  const kpis = useMemo(() => {
    const totalOrders = pagination.total || orders.length;
    const totalSales = orders.reduce((sum, o) => sum + Number(o.total_amount || 0), 0);
    const currency = orders[0]?.currency || 'SAR';
    const totalItems = orders.reduce((sum, o) => {
      if (!o.items || o.items.length === 0) return sum;
      return sum + o.items.reduce((itemSum, item) => itemSum + Number(item.quantity || 1), 0);
    }, 0);
    const pendingPayments = orders.filter((o) => (o.payment_status || '').toLowerCase() === 'pending').length;
    const pendingPct = orders.length > 0 ? Math.round((pendingPayments / orders.length) * 100) : 0;
    return { totalOrders, totalSales, currency, totalItems, pendingPayments, pendingPct };
  }, [orders, pagination.total]);

  const handleOpenDetail = async (id: number) => {
    try {
      setDetailLoading(true);
      const res = await ecommerceApi.getOrder(id);
      if (res.success && res.data) {
        setDetailOrder(res.data);
      }
    } catch {
      toast.error(tr('Failed to load order details', 'تعذر تحميل تفاصيل الطلب'));
    } finally {
      setDetailLoading(false);
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#166534] border border-emerald-100">
              <ShoppingCart size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {tr('Orders', 'الطلبات')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {tr(
                  'Synchronized orders with separated order status and payment status.',
                  'الطلبات المتزامنة مع فصل حالة الطلب عن حالة الدفع.',
                )}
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
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-start gap-3.5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <ClipboardList size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Total Orders', 'إجمالي الطلبات')}</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{kpis.totalOrders.toLocaleString()}</p>
            <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#166534]">
              {tr('Auto-synced', 'مزامنة تلقائية')}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-start gap-3.5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <Coins size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Total Sales', 'إجمالي المبيعات')}</p>
            <p className="mt-1 text-2xl font-black text-slate-900">
              {kpis.totalSales.toLocaleString(undefined, { maximumFractionDigits: 2 })} {kpis.currency}
            </p>
            <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#166534]">
              {tr('Order value', 'قيمة الطلبات')}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-start gap-3.5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <Package size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Total Items', 'إجمالي المنتجات')}</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{kpis.totalItems.toLocaleString()}</p>
            <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#166534]">
              {tr('Ordered units', 'الكمية المطلوبة')}
            </span>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/30 p-5 shadow-2xs flex items-start gap-3.5">
          <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <Clock size={18} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600">{tr('Pending Payments', 'مدفوعات معلقة')}</p>
            <p className="mt-1 text-2xl font-black text-slate-900">{kpis.pendingPayments.toLocaleString()}</p>
            <span className="mt-2 inline-flex items-center gap-1 rounded-full bg-amber-100 px-2 py-0.5 text-[11px] font-bold text-amber-800">
              {kpis.pendingPct}% {tr('pending', 'معلق')}
            </span>
          </div>
        </div>
      </div>

      {/* Orders Table Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-visible">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900">{tr('Orders', 'الطلبات')}</h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#166534]">
              {pagination.total} {pagination.total === 1 ? tr('Order', 'طلب') : tr('Orders', 'طلبات')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                load(1);
              }}
              className="relative flex-1 sm:flex-initial"
            >
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('Order # or customer...', 'رقم الطلب أو العميل...')}
                className="h-9 w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-[#166534] focus:bg-white"
              />
            </form>

            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  orderStatus !== 'all' || paymentStatus !== 'all'
                    ? 'border-[#166534] bg-emerald-50 text-[#166534]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Filter size={14} />
                <span>{tr('Filter', 'تصفية')}</span>
              </button>

              {filterOpen && (
                <div className="absolute right-0 z-30 mt-2 w-64 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl space-y-3 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">{tr('Provider', 'المزود')}</label>
                    <select
                      value={providerFilter}
                      onChange={(e) => {
                        setProviderFilter(e.target.value as any);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none"
                    >
                      <option value="all">{tr('All Providers', 'كل المزودين')}</option>
                      <option value="salla">Salla</option>
                      <option value="zid">Zid</option>
                      <option value="shopify">Shopify</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-slate-700">{tr('Order Status', 'حالة الطلب')}</label>
                    <select
                      value={orderStatus}
                      onChange={(e) => {
                        setOrderStatus(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none"
                    >
                      <option value="all">{tr('All Order Statuses', 'كل حالات الطلب')}</option>
                      <option value="pending">{tr('Pending', 'قيد الانتظار')}</option>
                      <option value="under_review">{tr('Under Review', 'قيد المراجعة')}</option>
                      <option value="processing">{tr('Processing', 'قيد المعالجة')}</option>
                      <option value="completed">{tr('Completed', 'مكتمل')}</option>
                      <option value="cancelled">{tr('Cancelled', 'ملغي')}</option>
                      <option value="refunded">{tr('Refunded', 'مسترد')}</option>
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-slate-700">{tr('Payment Status', 'حالة الدفع')}</label>
                    <select
                      value={paymentStatus}
                      onChange={(e) => {
                        setPaymentStatus(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none"
                    >
                      <option value="all">{tr('All Payment Statuses', 'كل حالات الدفع')}</option>
                      <option value="pending">{tr('Pending', 'معلق')}</option>
                      <option value="paid">{tr('Paid', 'مدفوع')}</option>
                      <option value="partially_paid">{tr('Partially Paid', 'مدفوع جزئياً')}</option>
                      <option value="failed">{tr('Failed', 'فشل')}</option>
                      <option value="refunded">{tr('Refunded', 'مسترد')}</option>
                    </select>
                  </div>

                  <div className="flex justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setOrderStatus('all');
                        setPaymentStatus('all');
                        setPage(1);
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
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-14 text-slate-400 space-y-2">
              <RefreshCw size={22} className="animate-spin text-[#166534]" />
              <span className="text-xs font-medium">{tr('Loading synchronized orders...', 'جاري تحميل الطلبات المتزامنة...')}</span>
            </div>
          ) : error ? (
            <div className="py-12 text-center space-y-2">
              <p className="text-xs font-semibold text-rose-600">{error}</p>
              <button
                type="button"
                onClick={() => load(page)}
                className="rounded-lg border border-slate-200 px-3 py-1.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {tr('Retry', 'إعادة المحاولة')}
              </button>
            </div>
          ) : (
            <table className="w-full text-start text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="py-3.5 px-4">{tr('Order #', 'رقم الطلب')}</th>
                  <th className="py-3.5 px-4">{tr('Customer', 'العميل')}</th>
                  <th className="py-3.5 px-4">{tr('Total', 'الإجمالي')}</th>
                  <th className="py-3.5 px-4">{tr('Order Status', 'حالة الطلب')}</th>
                  <th className="py-3.5 px-4">{tr('Payment Status', 'حالة الدفع')}</th>
                  <th className="py-3.5 px-4">{tr('Items', 'المنتجات')}</th>
                  <th className="py-3.5 px-4">{tr('Date', 'التاريخ')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {orders.map((o) => {
                  const payStyle = paymentStatusBadge(o.payment_status);
                  const itemCount = o.items?.reduce((s, it) => s + Number(it.quantity || 1), 0) ?? 0;
                  return (
                    <tr
                      key={o.id}
                      onClick={() => handleOpenDetail(o.id)}
                      className="hover:bg-slate-50/80 transition-colors cursor-pointer"
                    >
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        #{o.order_number || o.external_order_id}
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-8 w-8 shrink-0 place-items-center rounded-full bg-emerald-50 text-[11px] font-extrabold text-[#166534] border border-emerald-100">
                            {getInitials(o.customer?.name)}
                          </div>
                          <div>
                            <div className="font-bold text-slate-900">{o.customer?.name || tr('Guest', 'زائر')}</div>
                            <div className="text-[11px] text-slate-500">
                              {o.customer?.phone || o.customer?.email || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {Number(o.total_amount).toLocaleString()} {o.currency}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${orderStatusBadgeClass(o.order_status)}`}
                        >
                          {o.order_status}
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${payStyle.box}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${payStyle.dot}`} />
                          <span>{o.payment_status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-semibold text-slate-700">{itemCount}</td>
                      <td className="py-3.5 px-4 text-slate-500">
                        {o.order_date ? new Date(o.order_date).toLocaleDateString() : '—'}
                      </td>
                    </tr>
                  );
                })}
                {orders.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      {tr('No orders synced yet.', 'لا توجد طلبات متزامنة بعد.')}
                    </td>
                  </tr>
                )}
              </tbody>
            </table>
          )}
        </div>

        {/* Pagination Footer */}
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
          <span>
            {tr(
              `Showing ${pagination.from} to ${pagination.to} of ${pagination.total} order(s)`,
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
      </div>

      {/* Order Detail Modal */}
      {(detailOrder || detailLoading) && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {detailOrder ? `#${detailOrder.order_number || detailOrder.external_order_id}` : tr('Order Details', 'تفاصيل الطلب')}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailOrder?.customer?.name || tr('Guest', 'زائر')} · {detailOrder?.customer?.phone || detailOrder?.customer?.email || ''}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailOrder(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-10 flex justify-center">
                <RefreshCw size={20} className="animate-spin text-[#166534]" />
              </div>
            ) : detailOrder ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <div>
                    <span className="text-slate-400 block">{tr('Order Status', 'حالة الطلب')}</span>
                    <span className="font-bold uppercase text-slate-800">{detailOrder.order_status}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tr('Payment Status', 'حالة الدفع')}</span>
                    <span className="font-bold uppercase text-slate-800">{detailOrder.payment_status}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tr('Subtotal', 'المجموع الفرعي')}</span>
                    <span className="font-bold text-slate-800">{Number(detailOrder.subtotal || 0).toLocaleString()} {detailOrder.currency}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tr('Total', 'الإجمالي')}</span>
                    <span className="font-bold text-[#166534]">{Number(detailOrder.total_amount || 0).toLocaleString()} {detailOrder.currency}</span>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-2">{tr('Ordered Items', 'المنتجات المطلوبة')}</h4>
                  {detailOrder.items?.length ? (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 max-h-56 overflow-y-auto">
                      {detailOrder.items.map((it: any) => (
                        <div key={it.id} className="flex items-center justify-between px-3.5 py-2.5">
                          <div>
                            <span className="font-bold text-slate-900">{it.product_name}</span>
                            {it.sku && <span className="block text-[10px] text-slate-400">SKU: {it.sku}</span>}
                          </div>
                          <div className="text-end">
                            <span className="font-bold text-slate-900">
                              {it.quantity} × {Number(it.unit_price).toLocaleString()} {detailOrder.currency}
                            </span>
                            <span className="block text-[11px] text-slate-500">
                              {Number(it.total_price).toLocaleString()} {detailOrder.currency}
                            </span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400">{tr('No line items recorded.', 'لا توجد تفاصيل منتجات.')}</p>
                  )}
                </div>
              </div>
            ) : null}
          </div>
        </div>
      )}
    </div>
  );
}
