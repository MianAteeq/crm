import { useEffect, useMemo, useState } from 'react';
import {
  CheckCircle2,
  ExternalLink,
  Info,
  Layers,
  MessageCircle,
  Power,
  RefreshCw,
  Save,
  Settings,
  SlidersHorizontal,
  Store,
  Webhook,
} from 'lucide-react';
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
  const [togglingAddon, setTogglingAddon] = useState(false);
  const [savingStoreId, setSavingStoreId] = useState<number | null>(null);
  const [registeringId, setRegisteringId] = useState<number | null>(null);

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
      const allTemplates = Array.isArray(tList) ? tList : [];
      const approved = allTemplates.filter(
        (t: any) => !t.status || String(t.status).toUpperCase() === 'APPROVED',
      );
      setTemplates(approved);
    } catch {
      toast.error(tr('Failed to load e-commerce settings', 'تعذر تحميل إعدادات التجارة الإلكترونية'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const summary = useMemo(() => {
    const connectedStores = stores.filter((s) => s.connection_status === 'connected').length;
    const anyRecoveryEnabled = stores.some((s) => Boolean(s.settings?.abandoned_cart_auto_recovery));
    const anyTemplateConfigured = stores.some((s) => Boolean(s.settings?.abandoned_cart_template_id));
    return { connectedStores, anyRecoveryEnabled, anyTemplateConfigured };
  }, [stores]);

  const handleToggleAddon = async () => {
    if (togglingAddon) return;
    const isActive = addon?.status === 'active';
    if (isActive) {
      const confirmed = window.confirm(
        tr(
          'Are you sure you want to disable the E-commerce Integration add-on? Store syncs will pause until reactivated.',
          'هل أنت متأكد من تعطيل إضافة التجارة الإلكترونية؟ ستتوقف المزامنة حتى إعادة التفعيل.',
        ),
      );
      if (!confirmed) return;
    }

    try {
      setTogglingAddon(true);
      if (isActive) {
        await ecommerceApi.deactivateAddon();
        toast.success(tr('Add-on deactivated', 'تم تعطيل الإضافة'));
      } else {
        await ecommerceApi.activateAddon({ store_limit: addon?.store_limit || 1 });
        toast.success(tr('Add-on activated', 'تم تفعيل الإضافة'));
      }
      await load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Action failed', 'فشل تنفيذ الإجراء'));
    } finally {
      setTogglingAddon(false);
    }
  };

  const handleSaveStore = async (store: EcommerceIntegration) => {
    if (savingStoreId === store.id) return;
    if (store.settings?.abandoned_cart_auto_recovery && !store.settings?.abandoned_cart_template_id) {
      toast.error(
        tr(
          'Please select an approved WhatsApp recovery template before enabling automatic recovery.',
          'يرجى اختيار قالب واتساب معتمد قبل تفعيل الاسترداد التلقائي.',
        ),
      );
      return;
    }

    try {
      setSavingStoreId(store.id);
      await ecommerceApi.updateSettings(store.id, store.settings || {});
      toast.success(tr('Store settings saved', 'تم حفظ إعدادات المتجر'));
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Failed to save settings', 'فشل حفظ الإعدادات'));
    } finally {
      setSavingStoreId(null);
    }
  };

  const handleRegisterWebhooks = async (id: number) => {
    if (registeringId === id) return;
    try {
      setRegisteringId(id);
      await ecommerceApi.registerWebhooks(id);
      toast.success(tr('Webhooks registered with Salla!', 'تم تسجيل الويب هوك في سلة!'));
      await load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Webhook registration failed', 'فشل تسجيل الويب هوك'));
    } finally {
      setRegisteringId(null);
    }
  };

  if (loading) {
    return (
      <div className="p-12 flex flex-col items-center justify-center text-slate-400 space-y-2">
        <RefreshCw size={24} className="animate-spin text-[#166534]" />
        <span className="text-xs font-medium">{tr('Loading e-commerce settings...', 'جاري تحميل الإعدادات...')}</span>
      </div>
    );
  }

  const isAddonActive = addon?.status === 'active';

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-6xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Page Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#166534] border border-emerald-100">
              <Settings size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {tr('E-commerce Settings & Add-on Billing', 'إعدادات التجارة الإلكترونية والاشتراك')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {tr(
                  'Manage your E-commerce Integration add-on, store sync settings, and WhatsApp abandoned-cart templates.',
                  'إدارة اشتراك الإضافة وإعدادات مزامنة المتجر وقوالب واتساب للسلات المتروكة.',
                )}
              </p>
            </div>
          </div>

          <button
            type="button"
            onClick={load}
            className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
          >
            <RefreshCw size={14} className="text-slate-500" />
            <span>{tr('Refresh', 'تحديث')}</span>
          </button>
        </div>
      </div>

      {/* Add-on Subscription Card */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-b border-slate-100 pb-5">
          <div className="flex items-center gap-3.5">
            <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534] border border-emerald-100">
              <Layers size={20} />
            </div>
            <div>
              <h2 className="text-base font-bold text-slate-900">
                {tr('E-commerce Integration Add-on', 'إضافة تكامل التجارة الإلكترونية')}
              </h2>
              <div className="mt-1 flex flex-wrap items-center gap-2 text-xs text-slate-500">
                <span>{tr('Status:', 'الحالة:')}</span>
                <span
                  className={`inline-flex items-center rounded-full px-2.5 py-0.5 text-[11px] font-bold uppercase ${
                    isAddonActive
                      ? 'bg-emerald-50 text-[#166534] border border-emerald-200'
                      : 'bg-slate-100 text-slate-600 border border-slate-200'
                  }`}
                >
                  {addon?.status || 'inactive'}
                </span>
                <span>·</span>
                <span>
                  {tr('Store Limit:', 'حد المتاجر:')} <strong className="text-slate-800">{addon?.store_limit ?? 0}</strong>
                </span>
              </div>
            </div>
          </div>

          <button
            type="button"
            disabled={togglingAddon}
            onClick={handleToggleAddon}
            className={`inline-flex items-center gap-2 self-start sm:self-auto rounded-xl px-4 py-2 text-xs font-bold transition-colors cursor-pointer disabled:opacity-50 ${
              isAddonActive
                ? 'border border-rose-200 bg-white text-rose-600 hover:bg-rose-50'
                : 'bg-[#166534] text-white hover:bg-[#14532d]'
            }`}
          >
            <Power size={14} />
            <span>
              {togglingAddon
                ? tr('Updating...', 'جاري التحديث...')
                : isAddonActive
                  ? tr('Disable Add-on', 'تعطيل الإضافة')
                  : tr('Activate Add-on', 'تفعيل الإضافة')}
            </span>
          </button>
        </div>

        {/* 4 Summary Indicators */}
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#166534]">
              <Store size={17} />
            </div>
            <div>
              <span className="block text-[11px] font-medium text-slate-500">{tr('Connected Stores', 'المتاجر المرتبطة')}</span>
              <span className="text-base font-black text-slate-900">{summary.connectedStores}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#166534]">
              <RefreshCw size={17} />
            </div>
            <div>
              <span className="block text-[11px] font-medium text-slate-500">{tr('Sync Interval', 'تكرار المزامنة')}</span>
              <span className="text-sm font-bold text-slate-900">{tr('Every 15 minutes', 'كل 15 دقيقة')}</span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#166534]">
              <MessageCircle size={17} />
            </div>
            <div>
              <span className="block text-[11px] font-medium text-slate-500">{tr('Abandoned Cart Recovery', 'استرداد السلات المتروكة')}</span>
              <span
                className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  summary.anyRecoveryEnabled
                    ? 'bg-emerald-50 text-[#166534]'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {summary.anyRecoveryEnabled ? tr('Enabled', 'مفعل') : tr('Disabled', 'معطل')}
              </span>
            </div>
          </div>

          <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/70 p-3.5">
            <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#166534]">
              <CheckCircle2 size={17} />
            </div>
            <div>
              <span className="block text-[11px] font-medium text-slate-500">{tr('WhatsApp Template', 'قالب واتساب')}</span>
              <span
                className={`inline-block mt-0.5 rounded-full px-2 py-0.5 text-[11px] font-bold ${
                  summary.anyTemplateConfigured
                    ? 'bg-emerald-50 text-[#166534]'
                    : 'bg-amber-100 text-amber-800'
                }`}
              >
                {summary.anyTemplateConfigured ? tr('Configured', 'مُعد') : tr('Not Configured', 'غير مُعد')}
              </span>
            </div>
          </div>
        </div>
      </div>

      {/* Connected Stores & Settings */}
      {stores.length === 0 ? (
        <div className="rounded-2xl border border-slate-200/80 bg-white p-8 text-center text-xs text-slate-500">
          {tr(
            'No stores connected yet. Connect a Salla store in Connected Stores to configure sync and recovery settings.',
            'لا توجد متاجر مرتبطة بعد. اربط متجر سلة من صفحة المتاجر المرتبطة لضبط الإعدادات.',
          )}
        </div>
      ) : (
        stores.map((store) => {
          const domainHref = store.store_domain
            ? store.store_domain.startsWith('http')
              ? store.store_domain
              : `https://${store.store_domain}`
            : null;
          return (
            <div key={store.id} className="space-y-4">
              {/* Store Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                <div className="flex items-center gap-3.5">
                  <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534] border border-emerald-100">
                    <Store size={20} />
                  </div>
                  <div>
                    <h3 className="text-base font-bold text-slate-900">{store.store_name || store.store_id}</h3>
                    {domainHref ? (
                      <a
                        href={domainHref}
                        target="_blank"
                        rel="noreferrer"
                        className="inline-flex items-center gap-1.5 text-xs text-slate-500 hover:text-[#166534]"
                      >
                        <span>{domainHref}</span>
                        <ExternalLink size={12} />
                      </a>
                    ) : (
                      <span className="text-xs text-slate-400">{store.provider.toUpperCase()}</span>
                    )}
                  </div>
                </div>

                <button
                  type="button"
                  disabled={registeringId === store.id}
                  onClick={() => handleRegisterWebhooks(store.id)}
                  className="inline-flex items-center gap-2 self-start sm:self-auto rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
                >
                  <Webhook size={14} className="text-[#166534]" />
                  <span>
                    {registeringId === store.id
                      ? tr('Registering...', 'جاري التسجيل...')
                      : tr('Register Salla Webhooks', 'تسجيل ويب هوك سلة')}
                  </span>
                </button>
              </div>

              {/* Sync & Automation Settings Card */}
              <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5 text-xs">
                <div className="flex items-center gap-3 border-b border-slate-100 pb-4">
                  <div className="grid h-9 w-9 shrink-0 place-items-center rounded-lg bg-emerald-50 text-[#166534]">
                    <SlidersHorizontal size={17} />
                  </div>
                  <div>
                    <h4 className="text-sm font-bold text-slate-900">
                      {tr('Sync & Automation Settings', 'إعدادات المزامنة والأتمتة')}
                    </h4>
                    <p className="text-[11px] text-slate-500">
                      {tr('Configure store synchronization and abandoned cart recovery.', 'إعداد مزامنة المتجر واسترداد السلات المتروكة.')}
                    </p>
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
                  <label className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={store.settings?.auto_sync ?? true}
                      onChange={(e) => {
                        const next = stores.map((s) =>
                          s.id === store.id
                            ? { ...s, settings: { ...s.settings, auto_sync: e.target.checked } }
                            : s,
                        );
                        setStores(next);
                      }}
                      className="mt-0.5 rounded border-slate-300 text-[#166534] focus:ring-[#166534]"
                    />
                    <div>
                      <span className="font-bold text-slate-900 block">
                        {tr('Enable scheduled incremental sync (every 15m)', 'تفعيل المزامنة التلقائية (كل 15 دقيقة)')}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {tr('Automatically sync new and updated data from Salla.', 'مزامنة البيانات الجديدة والمحدثة تلقائياً من سلة.')}
                      </span>
                    </div>
                  </label>

                  <label className="flex items-start gap-3 rounded-xl border border-slate-200/80 bg-slate-50/50 p-4 cursor-pointer">
                    <input
                      type="checkbox"
                      checked={Boolean(store.settings?.abandoned_cart_auto_recovery)}
                      onChange={(e) => {
                        const next = stores.map((s) =>
                          s.id === store.id
                            ? { ...s, settings: { ...s.settings, abandoned_cart_auto_recovery: e.target.checked } }
                            : s,
                        );
                        setStores(next);
                      }}
                      className="mt-0.5 rounded border-slate-300 text-[#166534] focus:ring-[#166534]"
                    />
                    <div>
                      <span className="font-bold text-slate-900 block">
                        {tr('Enable automatic WhatsApp abandoned-cart recovery', 'تفعيل استرداد السلات المتروكة عبر واتساب')}
                      </span>
                      <span className="text-[11px] text-slate-500">
                        {tr(
                          'Automatically send WhatsApp recovery messages to customers for abandoned carts.',
                          'إرسال رسائل استرداد واتساب تلقائياً للعملاء أصحاب السلات المتروكة.',
                        )}
                      </span>
                    </div>
                  </label>
                </div>

                <div>
                  <label className="block font-bold text-slate-800 mb-1.5">
                    {tr('WhatsApp Recovery Template', 'قالب واتساب لاسترداد السلة')}
                  </label>
                  <select
                    value={store.settings?.abandoned_cart_template_id || ''}
                    onChange={(e) => {
                      const val = e.target.value ? Number(e.target.value) : null;
                      const next = stores.map((s) =>
                        s.id === store.id
                          ? { ...s, settings: { ...s.settings, abandoned_cart_template_id: val } }
                          : s,
                      );
                      setStores(next);
                    }}
                    className="h-10 w-full rounded-xl border border-slate-200 bg-slate-50 px-3 text-xs text-slate-800 outline-none focus:border-[#166534] focus:bg-white"
                  >
                    <option value="">{tr('Select approved WhatsApp template...', 'اختر قالب واتساب معتمد...')}</option>
                    {templates.map((t) => (
                      <option key={t.id} value={t.id}>
                        {t.name} ({t.language || 'ar'})
                      </option>
                    ))}
                  </select>
                  {templates.length === 0 ? (
                    <p className="mt-1.5 text-[11px] font-medium text-amber-700">
                      {tr(
                        'No approved WhatsApp templates found. Create and approve a template in WhatsApp Templates first.',
                        'لا توجد قوالب واتساب معتمدة. أنشئ قالباً واعتمده في قسم قوالب واتساب أولاً.',
                      )}
                    </p>
                  ) : (
                    <p className="mt-1.5 inline-flex items-center gap-1.5 text-[11px] text-slate-500">
                      <Info size={12} className="shrink-0 text-slate-400" />
                      <span>
                        {tr(
                          'Only approved WhatsApp templates can be used for abandoned cart recovery.',
                          'لا يمكن استخدام سوى قوالب واتساب المعتمدة لاسترداد السلات المتروكة.',
                        )}
                      </span>
                    </p>
                  )}
                </div>

                <div>
                  <button
                    type="button"
                    disabled={savingStoreId === store.id}
                    onClick={() => handleSaveStore(store)}
                    className="inline-flex items-center gap-2 rounded-xl bg-[#166534] hover:bg-[#14532d] px-5 py-2.5 text-xs font-bold text-white shadow-xs transition-colors cursor-pointer disabled:opacity-50"
                  >
                    <Save size={14} />
                    <span>
                      {savingStoreId === store.id
                        ? tr('Saving...', 'جاري الحفظ...')
                        : tr('Save Settings', 'حفظ الإعدادات')}
                    </span>
                  </button>
                </div>
              </div>
            </div>
          );
        })
      )}
    </div>
  );
}
