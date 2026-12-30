import { useEffect, useMemo, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import {
  CheckSquare,
  ChevronLeft,
  ChevronRight,
  Copy,
  Download,
  ExternalLink,
  Eye,
  Filter,
  MoreHorizontal,
  RefreshCw,
  Search,
  ShoppingBag,
  ShoppingCart,
  Store,
  UserCheck,
  Users,
  Wallet,
  X,
} from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceCustomer, EcommerceIntegration } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

function getInitials(name?: string | null, fallback?: string): string {
  const src = (name || fallback || 'CU').trim();
  const parts = src.split(/\s+/).filter(Boolean);
  if (parts.length >= 2) {
    return `${parts[0][0]}${parts[1][0]}`.toUpperCase();
  }
  return src.slice(0, 2).toUpperCase();
}

export default function EcommerceCustomersPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const navigate = useNavigate();

  const [customers, setCustomers] = useState<EcommerceCustomer[]>([]);
  const [stores, setStores] = useState<EcommerceIntegration[]>([]);
  const [search, setSearch] = useState('');
  const [storeFilter, setStoreFilter] = useState<string>('all');
  const [providerFilter, setProviderFilter] = useState<'all' | 'salla' | 'zid'>('all');
  const [crmFilter, setCrmFilter] = useState<'all' | 'linked' | 'unlinked'>('all');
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
  const [selectedIds, setSelectedIds] = useState<number[]>([]);
  const [openMenuId, setOpenMenuId] = useState<number | null>(null);
  const [detailCustomer, setDetailCustomer] = useState<any | null>(null);
  const [detailLoading, setDetailLoading] = useState(false);

  const loadStores = async () => {
    try {
      const res = await ecommerceApi.getIntegrations();
      if (res.success && Array.isArray(res.data)) {
        setStores(res.data);
      }
    } catch {
      // Non-blocking
    }
  };

  const loadCustomers = async (targetPage = page) => {
    try {
      setLoading(true);
      const res = await ecommerceApi.getCustomers({
        search: search.trim() || undefined,
        integration_id: storeFilter !== 'all' ? Number(storeFilter) : undefined,
        provider: providerFilter !== 'all' ? providerFilter : undefined,
        page: targetPage,
        per_page: 15,
      });
      if (res.success && res.data) {
        const pager = res.data;
        setCustomers(pager.data || []);
        setPagination({
          current_page: pager.current_page || 1,
          last_page: pager.last_page || 1,
          total: pager.total ?? (pager.data?.length || 0),
          from: pager.from ?? (pager.data?.length ? 1 : 0),
          to: pager.to ?? (pager.data?.length || 0),
        });
      }
    } catch {
      toast.error(tr('Failed to load e-commerce customers', 'تعذر تحميل عملاء المتجر'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadStores();
  }, []);

  useEffect(() => {
    loadCustomers(page);
  }, [page, storeFilter, providerFilter]);

  const filteredCustomers = useMemo(() => {
    if (crmFilter === 'linked') return customers.filter((c) => Boolean(c.contact_id));
    if (crmFilter === 'unlinked') return customers.filter((c) => !c.contact_id);
    return customers;
  }, [customers, crmFilter]);

  const kpis = useMemo(() => {
    const totalCustomers = pagination.total || filteredCustomers.length;
    const totalOrders = filteredCustomers.reduce((sum, c) => sum + Number(c.orders_count || 0), 0);
    const totalSpent = filteredCustomers.reduce((sum, c) => sum + Number(c.total_spent || 0), 0);
    const crmLinked = filteredCustomers.filter((c) => Boolean(c.contact_id)).length;
    const linkedPct = filteredCustomers.length > 0 ? Math.round((crmLinked / filteredCustomers.length) * 100) : 0;
    return { totalCustomers, totalOrders, totalSpent, crmLinked, linkedPct };
  }, [filteredCustomers, pagination.total]);

  const allSelected =
    filteredCustomers.length > 0 && filteredCustomers.every((c) => selectedIds.includes(c.id));

  const toggleSelectAll = () => {
    if (allSelected) {
      setSelectedIds([]);
    } else {
      setSelectedIds(filteredCustomers.map((c) => c.id));
    }
  };

  const toggleRow = (id: number) => {
    setSelectedIds((prev) => (prev.includes(id) ? prev.filter((x) => x !== id) : [...prev, id]));
  };

  const handleOpenDetail = async (id: number) => {
    setOpenMenuId(null);
    try {
      setDetailLoading(true);
      const res = await ecommerceApi.getCustomer(id);
      if (res.success && res.data) {
        setDetailCustomer(res.data);
      }
    } catch {
      toast.error(tr('Failed to load customer details', 'تعذر تحميل تفاصيل العميل'));
    } finally {
      setDetailLoading(false);
    }
  };

  const handleExportCsv = () => {
    const rowsToExport =
      selectedIds.length > 0
        ? filteredCustomers.filter((c) => selectedIds.includes(c.id))
        : filteredCustomers;

    if (rowsToExport.length === 0) {
      toast.error(tr('No customers to export', 'لا يوجد عملاء للتصدير'));
      return;
    }

    const header = ['ID', 'External ID', 'Name', 'Phone', 'Email', 'Store', 'Orders', 'Total Spent (SAR)', 'CRM Contact ID'];
    const csvLines = [
      header.join(','),
      ...rowsToExport.map((c) =>
        [
          c.id,
          `"${(c.external_customer_id || '').replace(/"/g, '""')}"`,
          `"${(c.name || '').replace(/"/g, '""')}"`,
          `"${(c.phone || '').replace(/"/g, '""')}"`,
          `"${(c.email || '').replace(/"/g, '""')}"`,
          `"${(c.integration?.store_name || c.integration?.provider || '').replace(/"/g, '""')}"`,
          c.orders_count || 0,
          Number(c.total_spent || 0).toFixed(2),
          c.contact_id ?? '',
        ].join(','),
      ),
    ];

    const blob = new Blob([csvLines.join('\n')], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.setAttribute('download', `ecommerce_customers_${Date.now()}.csv`);
    document.body.appendChild(link);
    link.click();
    link.remove();
    URL.revokeObjectURL(url);
    toast.success(tr('Customers exported to CSV', 'تم تصدير العملاء إلى ملف CSV'));
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#166534] border border-emerald-100">
              <ShoppingCart size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {tr('E-commerce Customers', 'عملاء التجارة الإلكترونية')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {tr(
                  'Synchronized store customers and linked CRM contacts.',
                  'عملاء المتاجر المتزامنون تلقائياً وجهات الاتصال المرتبطة في النظام.',
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={() => loadCustomers(page)}
            disabled={loading}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin text-[#166534]' : 'text-slate-500'} />
            <span>{tr('Refresh', 'تحديث')}</span>
          </button>
        </div>
      </div>

      {/* KPI Summary Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
              <Users size={18} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{tr('Total Customers', 'إجمالي العملاء')}</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{kpis.totalCustomers.toLocaleString()}</p>
              <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                {tr('Auto-synced', 'مزامنة تلقائية')}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
              <ShoppingBag size={18} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{tr('Total Orders', 'إجمالي الطلبات')}</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{kpis.totalOrders.toLocaleString()}</p>
              <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                {tr('Across page results', 'ضمن النتائج الحالية')}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
              <Wallet size={18} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{tr('Total Spent', 'إجمالي الإنفاق')}</p>
              <p className="mt-1 text-2xl font-black text-slate-900">
                {kpis.totalSpent.toLocaleString(undefined, { maximumFractionDigits: 2 })} SAR
              </p>
              <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                {tr('Store revenue', 'مبيعات المتجر')}
              </span>
            </div>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-start justify-between gap-3">
          <div className="flex items-start gap-3.5">
            <div className="grid h-10 w-10 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
              <UserCheck size={18} />
            </div>
            <div>
              <p className="text-xs font-medium text-slate-500">{tr('CRM Linked', 'مرتبط بجهات الاتصال')}</p>
              <p className="mt-1 text-2xl font-black text-slate-900">{kpis.crmLinked.toLocaleString()}</p>
              <span className="mt-2 inline-flex items-center rounded-full bg-emerald-50 px-2 py-0.5 text-[11px] font-bold text-[#166534]">
                {kpis.linkedPct}% {tr('matched', 'متطابق')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Customers Table Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white shadow-xs overflow-visible">
        {/* Toolbar */}
        <div className="flex flex-col lg:flex-row lg:items-center justify-between gap-3 border-b border-slate-100 p-5">
          <div className="flex items-center gap-2.5">
            <h2 className="text-base font-bold text-slate-900">{tr('Customers', 'العملاء')}</h2>
            <span className="rounded-full bg-emerald-50 px-2.5 py-0.5 text-xs font-bold text-[#166534]">
              {pagination.total} {pagination.total === 1 ? tr('Customer', 'عميل') : tr('Customers', 'عملاء')}
            </span>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <form
              onSubmit={(e) => {
                e.preventDefault();
                setPage(1);
                loadCustomers(1);
              }}
              className="relative flex-1 sm:flex-initial"
            >
              <Search size={14} className="pointer-events-none absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('Search name, email, phone...', 'بحث بالاسم أو البريد أو الجوال...')}
                className="h-9 w-full sm:w-64 rounded-xl border border-slate-200 bg-slate-50/70 pl-9 pr-3 text-xs text-slate-800 outline-none transition focus:border-[#166534] focus:bg-white"
              />
            </form>

            <div className="relative">
              <button
                type="button"
                onClick={() => setFilterOpen((v) => !v)}
                className={`inline-flex h-9 items-center gap-1.5 rounded-xl border px-3 text-xs font-semibold transition-colors cursor-pointer ${
                  storeFilter !== 'all' || crmFilter !== 'all'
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
                    <label className="mb-1 block font-bold text-slate-700">{tr('Store', 'المتجر')}</label>
                    <select
                      value={storeFilter}
                      onChange={(e) => {
                        setStoreFilter(e.target.value);
                        setPage(1);
                      }}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none"
                    >
                      <option value="all">{tr('All Connected Stores', 'كل المتاجر المرتبطة')}</option>
                      {stores.map((s) => (
                        <option key={s.id} value={s.id}>
                          {s.store_name || s.store_id}
                        </option>
                      ))}
                    </select>
                  </div>

                  <div>
                    <label className="mb-1 block font-bold text-slate-700">{tr('CRM Link Status', 'حالة الربط')}</label>
                    <select
                      value={crmFilter}
                      onChange={(e) => setCrmFilter(e.target.value as any)}
                      className="h-9 w-full rounded-xl border border-slate-200 bg-slate-50 px-2.5 text-xs text-slate-800 outline-none"
                    >
                      <option value="all">{tr('All', 'الكل')}</option>
                      <option value="linked">{tr('CRM Linked', 'مرتبط بجهة اتصال')}</option>
                      <option value="unlinked">{tr('Unlinked', 'غير مرتبط')}</option>
                    </select>
                  </div>

                  <div className="flex justify-between pt-1">
                    <button
                      type="button"
                      onClick={() => {
                        setStoreFilter('all');
                        setCrmFilter('all');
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

            <button
              type="button"
              onClick={handleExportCsv}
              className="inline-flex h-9 items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-3.5 text-xs font-semibold text-slate-700 hover:bg-slate-50 transition-colors cursor-pointer"
            >
              <Download size={14} />
              <span>{tr('Export', 'تصدير')}</span>
            </button>
          </div>
        </div>

        {/* Table */}
        <div className="overflow-x-auto">
          {loading ? (
            <div className="flex flex-col items-center justify-center py-14 text-slate-400 space-y-2">
              <RefreshCw size={22} className="animate-spin text-[#166534]" />
              <span className="text-xs font-medium">{tr('Loading synchronized customers...', 'جاري تحميل العملاء المتزامنين...')}</span>
            </div>
          ) : (
            <table className="w-full text-start text-xs">
              <thead className="bg-slate-50/80 border-b border-slate-100 text-[11px] font-bold uppercase tracking-wider text-slate-500">
                <tr>
                  <th className="w-10 py-3.5 px-4">
                    <input
                      type="checkbox"
                      checked={allSelected}
                      onChange={toggleSelectAll}
                      aria-label={tr('Select all customers', 'تحديد جميع العملاء')}
                      className="rounded border-slate-300 text-[#166534] focus:ring-[#166534]"
                    />
                  </th>
                  <th className="py-3.5 px-4">{tr('Customer', 'العميل')}</th>
                  <th className="py-3.5 px-4">{tr('Store', 'المتجر')}</th>
                  <th className="py-3.5 px-4">{tr('Orders', 'الطلبات')}</th>
                  <th className="py-3.5 px-4">{tr('Total Spent', 'إجمالي الإنفاق')}</th>
                  <th className="py-3.5 px-4">{tr('CRM Contact', 'جهة الاتصال')}</th>
                  <th className="py-3.5 px-4 text-end">{tr('Actions', 'الإجراءات')}</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-slate-100">
                {filteredCustomers.map((c) => {
                  const initials = getInitials(c.name, c.external_customer_id);
                  return (
                    <tr
                      key={c.id}
                      className="group hover:bg-slate-50/80 transition-colors"
                    >
                      <td className="py-3.5 px-4">
                        <input
                          type="checkbox"
                          checked={selectedIds.includes(c.id)}
                          onChange={() => toggleRow(c.id)}
                          aria-label={c.name || c.external_customer_id}
                          className="rounded border-slate-300 text-[#166534] focus:ring-[#166534]"
                        />
                      </td>
                      <td className="py-3.5 px-4">
                        <div className="flex items-center gap-3">
                          <div className="grid h-9 w-9 shrink-0 place-items-center rounded-full bg-emerald-50 text-xs font-extrabold text-[#166534] border border-emerald-100">
                            {initials}
                          </div>
                          <div>
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(c.id)}
                              className="font-bold text-slate-900 hover:text-[#166534] text-start cursor-pointer"
                            >
                              {c.name || c.external_customer_id}
                            </button>
                            <div className="text-[11px] text-slate-500">
                              {c.phone || c.email || '—'}
                            </div>
                          </div>
                        </div>
                      </td>
                      <td className="py-3.5 px-4">
                        <span className="inline-flex items-center gap-1.5 rounded-lg border border-slate-200 bg-slate-50 px-2.5 py-1 text-[11px] font-semibold text-slate-700">
                          <Store size={12} className="text-slate-400" />
                          <span>{c.integration?.store_name || c.integration?.provider || 'Salla'}</span>
                        </span>
                      </td>
                      <td className="py-3.5 px-4 font-bold text-slate-800">{c.orders_count ?? 0}</td>
                      <td className="py-3.5 px-4 font-bold text-slate-900">
                        {Number(c.total_spent || 0).toLocaleString()} SAR
                      </td>
                      <td className="py-3.5 px-4">
                        {c.contact_id ? (
                          <button
                            type="button"
                            onClick={() => navigate('/contacts')}
                            className="inline-flex items-center gap-1 rounded-full bg-emerald-50 border border-emerald-100 px-2.5 py-1 text-[11px] font-bold text-[#166534] hover:bg-emerald-100 cursor-pointer"
                          >
                            <UserCheck size={12} />
                            <span>#{c.contact_id}</span>
                          </button>
                        ) : (
                          <span className="inline-flex items-center rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-medium text-slate-500">
                            {tr('Unlinked', 'غير مرتبط')}
                          </span>
                        )}
                      </td>
                      <td className="py-3.5 px-4 text-end relative">
                        <button
                          type="button"
                          onClick={() => setOpenMenuId((prev) => (prev === c.id ? null : c.id))}
                          aria-label={tr('Row actions', 'إجراءات الصف')}
                          className="inline-grid h-8 w-8 place-items-center rounded-lg border border-slate-200 bg-white text-slate-500 hover:bg-slate-50 hover:text-slate-800 cursor-pointer"
                        >
                          <MoreHorizontal size={15} />
                        </button>

                        {openMenuId === c.id && (
                          <div className="absolute right-4 z-30 mt-1 w-48 rounded-xl border border-slate-200 bg-white py-1.5 shadow-lg text-start text-xs">
                            <button
                              type="button"
                              onClick={() => handleOpenDetail(c.id)}
                              className="flex w-full items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
                            >
                              <Eye size={13} />
                              <span>{tr('View Customer & Orders', 'عرض التفاصيل والطلبات')}</span>
                            </button>
                            {c.contact_id && (
                              <button
                                type="button"
                                onClick={() => {
                                  setOpenMenuId(null);
                                  navigate('/contacts');
                                }}
                                className="flex w-full items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                <ExternalLink size={13} />
                                <span>{tr('Open in CRM Contacts', 'فتح في جهات الاتصال')}</span>
                              </button>
                            )}
                            {(c.phone || c.email) && (
                              <button
                                type="button"
                                onClick={() => {
                                  navigator.clipboard.writeText(c.phone || c.email || '');
                                  setOpenMenuId(null);
                                  toast.success(tr('Copied to clipboard', 'تم النسخ'));
                                }}
                                className="flex w-full items-center gap-2 px-3.5 py-2 text-slate-700 hover:bg-slate-50 cursor-pointer"
                              >
                                <Copy size={13} />
                                <span>{tr('Copy Contact Info', 'نسخ بيانات التواصل')}</span>
                              </button>
                            )}
                          </div>
                        )}
                      </td>
                    </tr>
                  );
                })}

                {filteredCustomers.length === 0 && (
                  <tr>
                    <td colSpan={7} className="py-12 text-center text-slate-400">
                      {tr(
                        'No synchronized customers found. Connect a store and run Sync to import customers.',
                        'لا يوجد عملاء متزامنون. اربط متجراً وقم بالمزامنة لاستيراد العملاء.',
                      )}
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
              `Showing ${pagination.from} to ${pagination.to} of ${pagination.total} customer(s)`,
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

      {/* Customer Detail Modal */}
      {(detailCustomer || detailLoading) && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <div className="w-full max-w-xl rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div>
                <h3 className="text-base font-bold text-slate-900">
                  {detailCustomer?.name || tr('Customer Details', 'تفاصيل العميل')}
                </h3>
                <p className="text-xs text-slate-500">
                  {detailCustomer?.phone || detailCustomer?.email || detailCustomer?.external_customer_id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setDetailCustomer(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            {detailLoading ? (
              <div className="py-10 flex justify-center">
                <RefreshCw size={20} className="animate-spin text-[#166534]" />
              </div>
            ) : detailCustomer ? (
              <div className="space-y-4 text-xs">
                <div className="grid grid-cols-2 sm:grid-cols-4 gap-3 rounded-xl bg-slate-50 p-3.5 border border-slate-100">
                  <div>
                    <span className="text-slate-400 block">{tr('Store', 'المتجر')}</span>
                    <span className="font-bold text-slate-800">{detailCustomer.integration?.store_name || 'Salla'}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tr('Orders', 'الطلبات')}</span>
                    <span className="font-bold text-slate-800">{detailCustomer.orders_count ?? 0}</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tr('Total Spent', 'الإنفاق')}</span>
                    <span className="font-bold text-slate-800">{Number(detailCustomer.total_spent || 0).toLocaleString()} SAR</span>
                  </div>
                  <div>
                    <span className="text-slate-400 block">{tr('CRM Contact', 'جهة الاتصال')}</span>
                    <span className="font-bold text-[#166534]">
                      {detailCustomer.contact_id ? `#${detailCustomer.contact_id}` : tr('Unlinked', 'غير مرتبط')}
                    </span>
                  </div>
                </div>

                <div>
                  <h4 className="font-bold text-slate-800 mb-2">{tr('Recent Orders', 'أحدث الطلبات')}</h4>
                  {detailCustomer.orders?.length ? (
                    <div className="divide-y divide-slate-100 rounded-xl border border-slate-200 max-h-56 overflow-y-auto">
                      {detailCustomer.orders.map((o: any) => (
                        <div key={o.id} className="flex items-center justify-between px-3.5 py-2.5">
                          <div>
                            <span className="font-bold text-slate-900">#{o.order_number || o.external_order_id}</span>
                            <span className="block text-[11px] text-slate-400">
                              {o.order_date ? new Date(o.order_date).toLocaleDateString() : '—'}
                            </span>
                          </div>
                          <div className="text-end">
                            <span className="font-bold text-slate-900">{Number(o.total_amount).toLocaleString()} {o.currency}</span>
                            <span className="block text-[10px] uppercase text-slate-500">{o.order_status} · {o.payment_status}</span>
                          </div>
                        </div>
                      ))}
                    </div>
                  ) : (
                    <p className="text-slate-400">{tr('No orders recorded for this customer yet.', 'لا توجد طلبات مسجلة لهذا العميل بعد.')}</p>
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
