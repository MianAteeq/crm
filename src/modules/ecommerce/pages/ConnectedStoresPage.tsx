import { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import { CheckCircle2, ExternalLink, RefreshCw, Store, Unplug } from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceIntegration, MarketplaceProvider } from '../types/ecommerce';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

export default function ConnectedStoresPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);
  const [searchParams, setSearchParams] = useSearchParams();
  const [providers, setProviders] = useState<MarketplaceProvider[]>([]);
  const [stores, setStores] = useState<EcommerceIntegration[]>([]);
  const [loading, setLoading] = useState(true);
  const [connectingProvider, setConnectingProvider] = useState<string | null>(null);
  const [shopifyDomain, setShopifyDomain] = useState('');

  const load = async () => {
    try {
      setLoading(true);
      const res = await ecommerceApi.getMarketplace();
      if (res.success && res.data) {
        setProviders(res.data.providers || []);
        setStores(res.data.stores || []);
      }
    } catch {
      toast.error(tr('Failed to load marketplace', 'تعذر تحميل المتاجر'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    if (searchParams.get('connected') === '1') {
      const pKey = searchParams.get('provider');
      const prov = pKey === 'zid' ? 'Zid' : pKey === 'shopify' ? 'Shopify' : 'Salla';
      toast.success(tr(`${prov} store connected and initial sync queued!`, `تم ربط متجر ${prov} وبدأت المزامنة!`));
      setSearchParams({});
    } else if (searchParams.get('error')) {
      toast.error(searchParams.get('error') || tr('OAuth connection failed', 'فشل ربط المتجر'));
      setSearchParams({});
    }
    load();
  }, []);

  const handleConnect = async (providerKey: string) => {
    if (providerKey === 'shopify' && !shopifyDomain.trim()) {
      toast.error(tr('Please enter your Shopify store domain (e.g. your-store.myshopify.com)', 'يرجى إدخال نطاق متجر شوبيفاي'));
      return;
    }
    try {
      setConnectingProvider(providerKey);
      const res = await ecommerceApi.connectProvider(
        providerKey,
        providerKey === 'shopify' ? { shop: shopifyDomain.trim() } : undefined
      );
      if (res.authorization_url) {
        window.location.href = res.authorization_url;
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr(`Could not start ${providerKey} OAuth`, 'تعذر بدء الربط'));
      setConnectingProvider(null);
    }
  };

  const handleSyncNow = async (storeId: number) => {
    try {
      const res = await ecommerceApi.triggerSync(storeId, 'all');
      if (res?.success === false) {
        toast.error(res.message || tr('Sync completed with errors', 'اكتملت المزامنة مع أخطاء'));
      } else {
        toast.success(res?.message || tr('Synchronization completed!', 'اكتملت المزامنة!'));
      }
      await load();
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Sync failed', 'فشلت المزامنة'));
    }
  };

  const handleDisconnect = async (storeId: number) => {
    if (!window.confirm(tr('Disconnect this store?', 'هل تريد فصل هذا المتجر؟'))) return;
    try {
      await ecommerceApi.disconnect(storeId);
      toast.success(tr('Store disconnected', 'تم فصل المتجر'));
      await load();
    } catch {
      toast.error(tr('Disconnect failed', 'فشل فصل المتجر'));
    }
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs">
        <h1 className="text-xl sm:text-2xl font-black text-slate-900">
          {tr('E-commerce Marketplace & Connected Stores', 'سوق التكاملات والمتاجر المرتبطة')}
        </h1>
        <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
          {tr('Connect your Salla, Zid, or Shopify store via official OAuth 2.0.', 'اربط متجر سلة أو زد أو شوبيفاي عبر تفويض OAuth الرسمي.')}
        </p>
      </div>

      {loading ? (
        <div className="p-10 flex justify-center">
          <RefreshCw size={22} className="animate-spin text-[#166534]" />
        </div>
      ) : (
        <>
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-5">
            {providers.map((p) => {
              const isComingSoon = !p.capabilities.available;
              const isConnectingThis = connectingProvider === p.key;
              const connectedCount = stores.filter((s) => s.provider === p.key && s.connection_status === 'connected').length;

              return (
                <div key={p.key} className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col justify-between gap-4">
                  <div className="space-y-2">
                    <div className="flex items-center justify-between">
                      <div className="flex items-center gap-2.5">
                        <div className="w-10 h-10 rounded-xl bg-emerald-50 text-[#166534] flex items-center justify-center font-black">
                          <Store size={20} />
                        </div>
                        <div>
                          <h2 className="text-base font-bold text-slate-900">{p.name}</h2>
                          <span className="text-[11px] text-slate-400 uppercase">{p.key}</span>
                        </div>
                      </div>
                      {isComingSoon ? (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-500">
                          {tr('Coming Soon', 'قريباً')}
                        </span>
                      ) : connectedCount > 0 ? (
                        <span className="inline-flex items-center gap-1 px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-emerald-50 text-[#166534]">
                          <CheckCircle2 size={12} /> {connectedCount} {tr('Connected', 'متصل')}
                        </span>
                      ) : (
                        <span className="px-2.5 py-1 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                          {tr('Not Connected', 'غير متصل')}
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-600">{p.description}</p>
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {(p.key === 'shopify'
                        ? ['Customers', 'Orders', 'Products', 'Fulfillments', 'Payments', 'Abandoned Checkouts', 'Webhooks']
                        : ['Customers', 'Orders', 'Payments', 'Abandoned Carts', 'Webhooks']
                      ).map((feat) => (
                        <span key={feat} className="px-2 py-0.5 rounded-md bg-slate-50 border border-slate-200 text-[10px] font-semibold text-slate-600">
                          {feat}
                        </span>
                      ))}
                    </div>
                    {p.key === 'shopify' && (
                      <div className="pt-2">
                        <input
                          type="text"
                          value={shopifyDomain}
                          onChange={(e) => setShopifyDomain(e.target.value)}
                          placeholder="your-store.myshopify.com"
                          className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 focus:outline-none focus:ring-2 focus:ring-emerald-500/30 focus:border-[#166534]"
                        />
                      </div>
                    )}
                  </div>

                  <button
                    type="button"
                    disabled={isComingSoon || Boolean(connectingProvider)}
                    onClick={() => handleConnect(p.key)}
                    className="w-full py-2.5 rounded-xl text-xs font-bold bg-[#166534] hover:bg-[#14532d] text-white disabled:bg-slate-200 disabled:text-slate-500 cursor-pointer transition-colors"
                  >
                    {isComingSoon
                      ? tr('Coming Soon', 'قريباً')
                      : isConnectingThis
                        ? tr(`Redirecting to ${p.name}...`, `جاري التحويل إلى ${p.name}...`)
                        : tr(`Connect ${p.name} Store`, `ربط متجر ${p.name}`)}
                  </button>
                </div>
              );
            })}
          </div>

          {stores.length > 0 && (
            <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
              <h2 className="text-sm font-bold text-slate-900">{tr('Your Connected Stores', 'متاجرك المرتبطة')}</h2>
              <div className="divide-y divide-slate-100">
                {stores.map((s) => (
                  <div key={s.id} className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                    <div>
                      <div className="font-bold text-sm text-slate-900 flex items-center gap-2">
                        <span>{s.store_name || s.store_id}</span>
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-emerald-50 text-[#166534] font-bold">{s.provider}</span>
                        <span className="text-[10px] uppercase px-2 py-0.5 rounded bg-slate-100 text-slate-600">{s.connection_status}</span>
                      </div>
                      <div className="text-xs text-slate-500 flex flex-wrap items-center gap-2">
                        <span>ID: {s.store_id}</span>
                        <span>·</span>
                        <span>{s.store_domain || s.provider}</span>
                        {s.store_domain && (
                          <a href={s.store_domain.startsWith('http') ? s.store_domain : `https://${s.store_domain}`} target="_blank" rel="noreferrer" className="text-[#166534]">
                            <ExternalLink size={12} />
                          </a>
                        )}
                      </div>
                    </div>
                    <div className="flex items-center gap-2">
                      <button
                        type="button"
                        onClick={() => handleSyncNow(s.id)}
                        disabled={s.connection_status !== 'connected'}
                        className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 disabled:opacity-40 cursor-pointer"
                      >
                        {tr('Sync Now', 'مزامنة الآن')}
                      </button>
                      <button
                        type="button"
                        onClick={() => handleDisconnect(s.id)}
                        className="px-3 py-1.5 rounded-lg border border-rose-200 text-xs font-semibold text-rose-600 hover:bg-rose-50 inline-flex items-center gap-1 cursor-pointer"
                      >
                        <Unplug size={12} /> {tr('Disconnect', 'فصل')}
                      </button>
                    </div>
                  </div>
                ))}
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
