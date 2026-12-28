import { useEffect, useState } from 'react';
import { RefreshCw, Save, Webhook } from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceAddonStatus, EcommerceIntegration } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';
import { whatsappApi } from '../../../services/whatsappApi';

export default function EcommerceSettingsPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [addon, setAddon] = useState<EcommerceAddonStatus | null>(null);
  const [stores, setStores] = useState<EcommerceIntegration[]>([]);
  const [templates, setTemplates] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [aRes, sRes, tList] = await Promise.all([
        ecommerceApi.getAddonStatus(),
        ecommerceApi.getIntegrations(),
        whatsappApi.fetchTemplates().catch(() => []),
      ]);
      if (aRes.success) setAddon(aRes.data);
      if (sRes.success) setStores(sRes.data || []);
      setTemplates(Array.isArray(tList) ? tList : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const handleSaveStore = async (store: EcommerceIntegration) => {
    try {
      await ecommerceApi.updateSettings(store.id, store.settings || {});
      toast.success(tr('Store settings saved', 'تم حفظ إعدادات المتجر'));
    } catch {
      toast.error(tr('Failed to save settings', 'فشل حفظ الإعدادات'));
    }
  };

  const handleRegisterWebhooks = async (id: number) => {
    try {
      await ecommerceApi.registerWebhooks(id);
      toast.success(tr('Webhooks registered with Salla!', 'تم تسجيل الويب هوك في سلة!'));
      await load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Webhook registration failed', 'فشل تسجيل الويب هوك'));
    }
  };

  if (loading) {
    return <div className="p-10 flex justify-center"><RefreshCw size={22} className="animate-spin text-[#166534]" /></div>;
  }

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h1 className="text-xl font-black text-slate-900">{tr('E-commerce Settings & Add-on Billing', 'إعدادات التجارة الإلكترونية والاشتراك')}</h1>
        <p className="text-xs text-slate-500">{tr('Manage your E-commerce Integration add-on, store sync settings, and WhatsApp abandoned-cart templates.', 'إدارة اشتراك الإضافة وإعدادات المزامنة وقوالب استرداد السلة.')}</p>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <div className="flex flex-wrap items-center justify-between gap-4">
          <div>
            <h2 className="text-sm font-bold text-slate-900">{tr('E-commerce Integration Add-on', 'إضافة تكامل التجارة الإلكترونية')}</h2>
            <p className="text-xs text-slate-500">
              {tr('Status:', 'الحالة:')} <strong>{addon?.status || 'inactive'}</strong> · {tr('Store limit:', 'حد المتاجر:')} <strong>{addon?.store_limit ?? 0}</strong>
            </p>
          </div>
          {addon?.status === 'active' ? (
            <button
              type="button"
              onClick={async () => { await ecommerceApi.deactivateAddon(); toast.success(tr('Add-on deactivated', 'تم تعطيل الإضافة')); load(); }}
              className="px-4 py-2 rounded-xl border border-rose-200 text-rose-600 text-xs font-bold cursor-pointer"
            >
              {tr('Disable Add-on', 'تعطيل الإضافة')}
            </button>
          ) : (
            <button
              type="button"
              onClick={async () => { await ecommerceApi.activateAddon({ store_limit: 1 }); toast.success(tr('Add-on activated', 'تم تفعيل الإضافة')); load(); }}
              className="px-4 py-2 rounded-xl bg-[#166534] text-white text-xs font-bold cursor-pointer"
            >
              {tr('Activate Add-on', 'تفعيل الإضافة')}
            </button>
          )}
        </div>
      </div>

      {stores.map((store) => (
        <div key={store.id} className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4 text-xs">
          <div className="flex items-center justify-between border-b border-slate-100 pb-3">
            <div>
              <h3 className="text-sm font-bold text-slate-900">{store.store_name || store.store_id}</h3>
              <p className="text-slate-500">{store.store_domain || store.provider}</p>
            </div>
            <button
              type="button"
              onClick={() => handleRegisterWebhooks(store.id)}
              className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-slate-200 font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
            >
              <Webhook size={13} /> {tr('Register Salla Webhooks', 'تسجيل ويب هوك سلة')}
            </button>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={store.settings?.auto_sync ?? true}
                onChange={(e) => {
                  const next = stores.map((s) => s.id === store.id ? { ...s, settings: { ...s.settings, auto_sync: e.target.checked } } : s);
                  setStores(next);
                }}
              />
              <span>{tr('Enable scheduled incremental sync (every 15m)', 'تفعيل المزامنة التلقائية المجدولة')}</span>
            </label>

            <label className="flex items-center gap-2 font-semibold text-slate-700">
              <input
                type="checkbox"
                checked={Boolean(store.settings?.abandoned_cart_auto_recovery)}
                onChange={(e) => {
                  const next = stores.map((s) => s.id === store.id ? { ...s, settings: { ...s.settings, abandoned_cart_auto_recovery: e.target.checked } } : s);
                  setStores(next);
                }}
              />
              <span>{tr('Enable automatic WhatsApp abandoned-cart recovery', 'تفعيل استرداد السلات المتروكة عبر واتساب')}</span>
            </label>
          </div>

          <div>
            <label className="block font-bold text-slate-700 mb-1">{tr('WhatsApp Recovery Template', 'قالب واتساب لاسترداد السلة')}</label>
            <select
              value={store.settings?.abandoned_cart_template_id || ''}
              onChange={(e) => {
                const val = e.target.value ? Number(e.target.value) : null;
                const next = stores.map((s) => s.id === store.id ? { ...s, settings: { ...s.settings, abandoned_cart_template_id: val } } : s);
                setStores(next);
              }}
              className="w-full px-3 py-2 rounded-xl border border-slate-200 bg-slate-50"
            >
              <option value="">{tr('Select approved WhatsApp template...', 'اختر قالب واتساب معتمد...')}</option>
              {templates.map((t) => (
                <option key={t.id} value={t.id}>{t.name} ({t.language || 'ar'})</option>
              ))}
            </select>
          </div>

          <button
            type="button"
            onClick={() => handleSaveStore(store)}
            className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#166534] text-white font-bold cursor-pointer"
          >
            <Save size={14} /> {tr('Save Settings', 'حفظ الإعدادات')}
          </button>
        </div>
      ))}
    </div>
  );
}
