import { useEffect, useMemo, useState } from 'react';
import {
  Calendar,
  ChevronLeft,
  ChevronRight,
  Copy,
  ExternalLink,
  Filter,
  Info,
  Layers,
  MessageCircle,
  RefreshCw,
  RotateCcw,
  Search,
  Send,
  ShoppingCart,
} from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceAbandonedCart } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

function cartStatusBadge(status: string): { box: string; dot: string } {
  const s = (status || '').toLowerCase();
  if (s === 'recovered') {
    return { box: 'bg-emerald-50 text-[#166534] border-emerald-200', dot: 'bg-[#166534]' };
  }
  if (s === 'abandoned') {
    return { box: 'bg-amber-50 text-amber-700 border-amber-200', dot: 'bg-amber-500' };
  }
  if (s === 'expired') {
    return { box: 'bg-slate-100 text-slate-600 border-slate-200', dot: 'bg-slate-400' };
  }
  return { box: 'bg-slate-100 text-slate-700 border-slate-200', dot: 'bg-slate-500' };
}

export default function EcommerceAbandonedCartsPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  const [carts, setCarts] = useState<EcommerceAbandonedCart[]>([]);
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<'all' | 'salla' | 'zid'>('all');
  const [followupFilter, setFollowupFilter] = useState<'all' | 'sent' | 'pending'>('all');
  const [dateRange, setDateRange] = useState<'all' | '7' | '30' | '90'>('all');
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
  const [recoveringId, setRecoveringId] = useState<number | null>(null);

  const load = async (targetPage = page) => {
    try {
      setLoading(true);
      setError(null);
      const res = await ecommerceApi.getAbandonedCarts({
        cart_status: statusFilter !== 'all' ? statusFilter : undefined,
        provider: providerFilter !== 'all' ? providerFilter : undefined,
        page: targetPage,
        per_page: 15,
      });
      if (res.success && res.data) {
        const pager = res.data;
        setCarts(pager.data || []);
        setPagination({
          current_page: pager.current_page || 1,
          last_page: pager.last_page || 1,
          total: pager.total ?? (pager.data?.length || 0),
          from: pager.from ?? (pager.data?.length ? 1 : 0),
          to: pager.to ?? (pager.data?.length || 0),
        });
      }
    } catch (err: any) {
      const msg = err?.response?.data?.message || tr('Failed to load abandoned carts', 'تعذر تحميل السلات المتروكة');
      setError(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load(page);
  }, [page, statusFilter, providerFilter]);

  const visibleCarts = useMemo(() => {
    const q = search.trim().toLowerCase();
    const nowMs = Date.now();
    const cutoffMs = dateRange === 'all' ? null : nowMs - Number(dateRange) * 86400000;

    return carts.filter((c) => {
      if (followupFilter === 'sent' && !c.recovery_message_sent_at) return false;
      if (followupFilter === 'pending' && Boolean(c.recovery_message_sent_at)) return false;

      if (cutoffMs && c.abandoned_at) {
        const ts = new Date(c.abandoned_at).getTime();
        if (!Number.isNaN(ts) && ts < cutoffMs) return false;
      }

      if (!q) return true;
      const name = (c.customer?.name || '').toLowerCase();
      const phone = (c.customer_phone || c.customer?.phone || '').toLowerCase();
      const email = (c.customer_email || c.customer?.email || '').toLowerCase();
      const cartId = (c.external_cart_id || '').toLowerCase();
      return name.includes(q) || phone.includes(q) || email.includes(q) || cartId.includes(q);
    });
  }, [carts, search, followupFilter, dateRange]);

  const kpis = useMemo(() => {
    const totalCarts = pagination.total || visibleCarts.length;
    const totalValue = visibleCarts.reduce((sum, c) => sum + Number(c.cart_total || 0), 0);
    const currency = visibleCarts[0]?.currency || 'SAR';
    const followups = visibleCarts.filter((c) => Boolean(c.recovery_message_sent_at)).length;
    const recovered = visibleCarts.filter((c) => (c.cart_status || '').toLowerCase() === 'recovered').length;
    return { totalCarts, totalValue, currency, followups, recovered };
  }, [visibleCarts, pagination.total]);

  const handleRecover = async (cart: EcommerceAbandonedCart) => {
    if (cart.cart_status !== 'abandoned' || cart.recovery_message_sent_at) return;
    try {
      setRecoveringId(cart.id);
      await ecommerceApi.recoverCart(cart.id);
      toast.success(tr('WhatsApp recovery message queued!', 'تمت جدولة رسالة استرداد السلة عبر واتساب!'));
      await load(page);
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Failed to queue recovery', 'فشلت جدولة الاسترداد'));
    } finally {
      setRecoveringId(null);
    }
  };

  const handleCopyUrl = (url: string) => {
    navigator.clipboard.writeText(url);
    toast.success(tr('Recovery link copied', 'تم نسخ رابط الاسترداد'));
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
                {tr('Abandoned Carts', 'السلات المتروكة')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {tr(
                  'Recover abandoned Salla carts via approved WhatsApp templates and Salla checkout links.',
                  'استرداد السلات المتروكة عبر قوالب واتساب المعتمدة وروابط سلة.',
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
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <ShoppingCart size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Abandoned Carts', 'السلات المتروكة')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">{kpis.totalCarts.toLocaleString()}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <Layers size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Total Cart Value', 'إجمالي قيمة السلات')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">
              {kpis.totalValue.toLocaleString(undefined, { maximumFractionDigits: 2 })} {kpis.currency}
            </p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <MessageCircle size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('WhatsApp Follow-ups', 'متابعات واتساب')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">{kpis.followups.toLocaleString()}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/30 p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <RotateCcw size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600">{tr('Recovered Carts', 'السلات المستردة')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">{kpis.recovered.toLocaleString()}</p>
          </div>
        </div>
      </div>

      {/* Abandoned Carts Table Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-visible">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 p-5">
          <h2 className="text-base font-bold text-slate-900">{tr('Abandoned Carts', 'السلات المتروكة')}</h2>

          <div className="flex flex-wrap items-center gap-2.5">
            <div className="relative flex-1 sm:flex-initial">
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('Search by customer, phone or cart ID...', 'بحث بالعميل أو الجوال أو رقم السلة...')}
                className="h-9 w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-[#166534] focus:bg-white"
              />
            </div>

            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  followupFilter !== 'all'
                    ? 'border-[#166534] bg-emerald-50 text-[#166534]'
                    : 'border-slate-200 bg-white text-slate-700 hover:bg-slate-50'
                }`}
              >
                <Filter size={14} />
              </button>

              {filterOpen && (
                <div className="absolute right-0 z-30 mt-2 w-56 rounded-2xl border border-slate-200 bg-white p-4 shadow-xl space-y-3 text-xs">
                  <div>
                    <label className="mb-1 block font-bold text-slate-700">{tr('WhatsApp Follow-up', 'متابعة واتساب')}</label>
                    <select
                      value={followupFilter}
                      onChange={(e) => setFollowupFilter(e.target.value as any)}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none"
                    >
                      <option value="all">{tr('All', 'الكل')}</option>
                      <option value="sent">{tr('Follow-up Sent', 'تم الإرسال')}</option>
                      <option value="pending">{tr('Pending Follow-up', 'بانتظار الإرسال')}</option>
                    </select>
                  </div>
                  <div className="flex justify-between">
                    <button
                      type="button"
                      onClick={() => {
                        setFollowupFilter('all');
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
              <option value="abandoned">{tr('Abandoned', 'متروكة')}</option>
              <option value="recovered">{tr('Recovered', 'مستردة')}</option>
              <option value="expired">{tr('Expired', 'منتهية')}</option>
            </select>

            <div className="relative inline-flex items-center">
              <Calendar size={13} className="pointer-events-none absolute left-3 text-slate-400" />
              <select
                value={dateRange}
                onChange={(e) => setDateRange(e.target.value as any)}
                className="h-9 rounded-xl border border-slate-200 bg-white pl-8 pr-3 text-xs font-semibold text-slate-700 outline-none focus:border-[#166534]"
              >
                <option value="all">{tr('All Time', 'كل الأوقات')}</option>
                <option value="7">{tr('Last 7 Days', 'آخر 7 أيام')}</option>
                <option value="30">{tr('Last 30 Days', 'آخر 30 يوماً')}</option>
                <option value="90">{tr('Last 90 Days', 'آخر 90 يوماً')}</option>
              </select>
            </div>
          </div>
        </div>

        {/* Table + Empty State */}
        <div className="overflow-x-auto">
          <table className="w-full text-start text-xs">
            <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
              <tr>
                <th className="py-3.5 px-4">{tr('Customer', 'العميل')}</th>
                <th className="py-3.5 px-4">{tr('Cart Value', 'قيمة السلة')}</th>
                <th className="py-3.5 px-4">{tr('Status', 'الحالة')}</th>
                <th className="py-3.5 px-4">{tr('WhatsApp Follow-up', 'متابعة واتساب')}</th>
                <th className="py-3.5 px-4">{tr('Recovery URL', 'رابط الاسترداد')}</th>
                <th className="py-3.5 px-4 text-end">{tr('Actions', 'الإجراءات')}</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-slate-100">
              {loading ? (
                <tr>
                  <td colSpan={6} className="py-14 text-center text-slate-400">
                    <div className="flex flex-col items-center gap-2">
                      <RefreshCw size={22} className="animate-spin text-[#166534]" />
                      <span>{tr('Loading abandoned carts...', 'جاري تحميل السلات المتروكة...')}</span>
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
              ) : visibleCarts.length > 0 ? (
                visibleCarts.map((c) => {
                  const badge = cartStatusBadge(c.cart_status);
                  const sent = Boolean(c.recovery_message_sent_at);
                  const canRecover = c.cart_status === 'abandoned' && !sent;
                  return (
                    <tr key={c.id} className="hover:bg-slate-50/80 transition-colors">
                      <td className="py-3.5 px-4">
                        <div className="font-bold text-slate-900">
                          {c.customer?.name || tr('Anonymous Cart', 'سلة غير مسجلة')}
                        </div>
                        <div className="text-[11px] text-slate-500">
                          {c.customer_phone || c.customer?.phone || c.customer_email || c.external_cart_id}
                        </div>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {Number(c.cart_total).toLocaleString()} {c.currency}
                      </td>
                      <td className="py-3.5 px-4">
                        <span
                          className={`inline-flex items-center gap-1.5 rounded-full border px-2.5 py-0.5 text-[10px] font-bold uppercase ${badge.box}`}
                        >
                          <span className={`h-1.5 w-1.5 rounded-full ${badge.dot}`} />
                          <span>{c.cart_status}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="font-semibold text-slate-700">
                          {c.recovery_message_status || tr('Pending', 'معلق')}
                        </div>
                        {c.recovery_message_sent_at && (
                          <div className="text-[10px] text-slate-400">
                            {new Date(c.recovery_message_sent_at).toLocaleString()}
                          </div>
                        )}
                      </td>
                      <td className="py-3.5 px-4">
                        {c.recovery_url ? (
                          <div className="inline-flex items-center gap-2">
                            <a
                              href={c.recovery_url}
                              target="_blank"
                              rel="noreferrer"
                              className="inline-flex items-center gap-1 text-[#166534] font-semibold hover:underline"
                            >
                              {tr('Checkout Link', 'رابط الدفع')} <ExternalLink size={12} />
                            </a>
                            <button
                              type="button"
                              onClick={() => handleCopyUrl(c.recovery_url!)}
                              title={tr('Copy link', 'نسخ الرابط')}
                              className="rounded p-1 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
                            >
                              <Copy size={12} />
                            </button>
                          </div>
                        ) : (
                          <span className="text-slate-400">—</span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-end">
                        <button
                          type="button"
                          disabled={!canRecover || recoveringId === c.id}
                          onClick={() => handleRecover(c)}
                          className="inline-flex items-center gap-1.5 rounded-lg bg-[#166534] hover:bg-[#14532d] px-3 py-1.5 text-[11px] font-bold text-white disabled:opacity-40 cursor-pointer transition-colors"
                        >
                          <Send size={11} />
                          <span>
                            {recoveringId === c.id
                              ? tr('Sending...', 'جاري الإرسال...')
                              : sent
                                ? tr('Sent', 'تم الإرسال')
                                : tr('Send Recovery', 'إرسال استرداد')}
                          </span>
                        </button>
                      </td>
                    </tr>
                  );
                })
              ) : (
                <tr>
                  <td colSpan={6} className="py-16 px-6 text-center">
                    <div className="mx-auto max-w-lg space-y-3">
                      <div className="mx-auto grid h-20 w-20 place-items-center rounded-full bg-emerald-50 border border-emerald-100 text-[#166534]">
                        <ShoppingCart size={36} strokeWidth={1.6} />
                      </div>
                      <h3 className="text-base font-bold text-slate-900">
                        {tr('No abandoned carts synced yet', 'لا توجد سلات متروكة متزامنة بعد')}
                      </h3>
                      <p className="text-xs leading-relaxed text-slate-500">
                        {tr(
                          'Abandoned carts from your connected stores will appear here once they are synchronized.',
                          'ستظهر السلات المتروكة من متاجرك المرتبطة هنا فور مزامنتها.',
                        )}
                      </p>
                      <div className="inline-flex items-center gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-4 py-2 text-xs font-medium text-[#166534]">
                        <Info size={14} className="shrink-0" />
                        <span>
                          {tr(
                            'Make sure your Salla integration and WhatsApp templates are configured correctly to sync abandoned carts.',
                            'تأكد من إعداد تكامل سلة وقوالب واتساب بشكل صحيح لمزامنة السلات المتروكة.',
                          )}
                        </span>
                      </div>
                    </div>
                  </td>
                </tr>
              )}
            </tbody>
          </table>
        </div>

        {/* Pagination Footer */}
        {visibleCarts.length > 0 && (
          <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3 border-t border-slate-100 px-5 py-3.5 text-xs text-slate-500">
            <span>
              {tr(
                `Showing ${pagination.from} to ${pagination.to} of ${pagination.total} cart(s)`,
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
