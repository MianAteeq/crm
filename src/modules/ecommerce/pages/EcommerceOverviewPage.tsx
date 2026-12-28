import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  AlertCircle,
  CreditCard,
  RefreshCw,
  ShoppingBag,
  ShoppingCart,
  Store,
  Users,
} from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceOverviewData } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

export default function EcommerceOverviewPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [data, setData] = useState<EcommerceOverviewData | null>(null);
  const [loading, setLoading] = useState(true);
  const [activating, setActivating] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const res = await ecommerceApi.getOverview();
      if (res.success) setData(res.data);
    } catch {
      toast.error(tr('Failed to load e-commerce overview', 'تعذر تحميل نظرة عامة على التجارة الإلكترونية'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleActivate = async () => {
    try {
      setActivating(true);
      await ecommerceApi.activateAddon({ store_limit: 1, billing_cycle: 'monthly' });
      toast.success(tr('E-commerce Integration add-on activated!', 'تم تفعيل إضافة التجارة الإلكترونية!'));
      await load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Activation failed', 'فشل التفعيل'));
    } finally {
      setActivating(false);
    }
  };

  if (loading) {
    return (
      <div className="p-8 flex items-center justify-center text-slate-400">
        <RefreshCw size={22} className="animate-spin text-[#166534]" />
      </div>
    );
  }

  const m = data?.metrics;

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <div>
          <h1 className="text-xl sm:text-2xl font-black text-slate-900">
            {tr('E-commerce Integrations', 'تكاملات التجارة الإلكترونية')}
          </h1>
          <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
            {tr(
              'Connect Salla stores to sync customers, orders, payments, abandoned carts, and WhatsApp automations.',
              'اربط متاجر سلة لمزامنة العملاء والطلبات والمدفوعات والسلات المتروكة وأتمتة واتساب.',
            )}
          </p>
        </div>

        <div className="flex items-center gap-2">
          {!data?.addon.active ? (
            <button
              type="button"
              onClick={handleActivate}
              disabled={activating}
              className="px-4 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold cursor-pointer disabled:opacity-50"
            >
              {activating ? tr('Activating...', 'جاري التفعيل...') : tr('Activate Add-on', 'تفعيل الإضافة')}
            </button>
          ) : (
            <Link
              to="/integrations/ecommerce/stores"
              className="px-4 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold"
            >
              {tr('Manage Connected Stores', 'إدارة المتاجر المرتبطة')}
            </Link>
          )}
        </div>
      </div>

      {!data?.addon.active && (
        <div className="p-4 rounded-2xl border border-amber-200 bg-amber-50 flex items-center justify-between gap-3 text-xs text-amber-900">
          <div className="flex items-center gap-2">
            <AlertCircle size={16} className="shrink-0 text-amber-600" />
            <span>
              {tr(
                'E-commerce Integration add-on is currently inactive. Activate it to connect Salla stores.',
                'إضافة التجارة الإلكترونية غير مفعلة حالياً. قم بتفعيلها لربط متاجر سلة.',
              )}
            </span>
          </div>
          <Link to="/integrations/ecommerce/settings" className="font-bold underline shrink-0">
            {tr('Billing & Add-on Settings', 'إعدادات الإضافة')}
          </Link>
        </div>
      )}

      <div className="grid grid-cols-2 lg:grid-cols-5 gap-4">
        {[
          { label: tr('Connected Stores', 'المتاجر المرتبطة'), value: m?.connected_stores ?? 0, icon: Store, to: '/integrations/ecommerce/stores' },
          { label: tr('Customers', 'العملاء'), value: m?.total_customers ?? 0, icon: Users, to: '/integrations/ecommerce/customers' },
          { label: tr('Orders', 'الطلبات'), value: m?.total_orders ?? 0, icon: ShoppingBag, to: '/integrations/ecommerce/orders' },
          { label: tr('Paid Revenue', 'إيرادات مدفوعة'), value: `${Number(m?.total_revenue ?? 0).toLocaleString()} SAR`, icon: CreditCard, to: '/integrations/ecommerce/payments' },
          { label: tr('Abandoned Carts', 'السلات المتروكة'), value: m?.abandoned_carts ?? 0, icon: ShoppingCart, to: '/integrations/ecommerce/abandoned-carts' },
        ].map((kpi) => (
          <Link
            key={kpi.label}
            to={kpi.to}
            className="bg-white p-5 rounded-2xl border border-slate-200 hover:border-[#166534]/40 transition-colors shadow-2xs space-y-2"
          >
            <div className="flex items-center justify-between text-slate-400">
              <span className="text-[11px] font-bold uppercase">{kpi.label}</span>
              <kpi.icon size={16} className="text-[#166534]" />
            </div>
            <div className="text-xl font-black text-slate-900">{kpi.value}</div>
          </Link>
        ))}
      </div>

      <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
        <div className="flex items-center justify-between">
          <h2 className="text-sm font-bold text-slate-900">{tr('Connected Stores', 'المتاجر المرتبطة')}</h2>
          <Link to="/integrations/ecommerce/sync-history" className="text-xs font-bold text-[#166534] hover:underline">
            {tr('View Sync History', 'سجل المزامنة')}
          </Link>
        </div>

        {data?.stores?.length ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
            {data.stores.map((store) => (
              <div key={store.id} className="p-4 rounded-xl border border-slate-200 flex items-center justify-between gap-3">
                <div>
                  <div className="font-bold text-sm text-slate-900">{store.store_name || store.store_id}</div>
                  <div className="text-xs text-slate-500">{store.store_domain || store.provider.toUpperCase()}</div>
                  <div className="text-[11px] text-slate-400 mt-1">
                    {tr('Last sync:', 'آخر مزامنة:')}{' '}
                    {store.last_synced_at ? new Date(store.last_synced_at).toLocaleString() : tr('Never', 'لم تتم')}
                  </div>
                </div>
                <span
                  className={`px-2.5 py-1 rounded-full text-[10px] font-bold uppercase ${
                    store.connection_status === 'connected'
                      ? 'bg-emerald-50 text-[#166534]'
                      : 'bg-slate-100 text-slate-600'
                  }`}
                >
                  {store.connection_status}
                </span>
              </div>
            ))}
          </div>
        ) : (
          <p className="text-xs text-slate-500">
            {tr('No stores connected yet. Visit Connected Stores to connect Salla.', 'لا توجد متاجر مرتبطة بعد. انتقل إلى المتاجر المرتبطة لربط سلة.')}
          </p>
        )}
      </div>
    </div>
  );
}
