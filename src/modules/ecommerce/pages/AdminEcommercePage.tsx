import { useEffect, useState } from 'react';
import { RefreshCw, RotateCcw, ShieldAlert } from 'lucide-react';
import { ecommerceApi } from '../services/ecommerceApi';
import { toast } from '../../../components/ui/Toast';

export default function AdminEcommercePage() {
  const [overview, setOverview] = useState<any>(null);
  const [integrations, setIntegrations] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  const load = async () => {
    try {
      setLoading(true);
      const [ov, ints] = await Promise.all([ecommerceApi.adminOverview(), ecommerceApi.adminIntegrations()]);
      if (ov.success) setOverview(ov.data);
      if (ints.success) setIntegrations(ints.data?.data || []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  return (
    <div className="space-y-6">
      <div className="bg-white p-6 rounded-2xl border border-slate-200 flex items-center justify-between">
        <div>
          <h1 className="text-xl font-black text-slate-900">E-commerce Integrations (Superadmin)</h1>
          <p className="text-xs text-slate-500">Monitor connected tenant stores, sync health, and add-on subscriptions.</p>
        </div>
        <button type="button" onClick={load} className="p-2 rounded-xl border border-slate-200 cursor-pointer">
          <RefreshCw size={15} className={loading ? 'animate-spin' : ''} />
        </button>
      </div>

      {overview && (
        <div className="grid grid-cols-2 md:grid-cols-5 gap-4">
          {[
            { label: 'Total Stores', val: overview.total_integrations },
            { label: 'Connected', val: overview.connected_integrations },
            { label: 'Active Add-ons', val: overview.active_addons },
            { label: 'Failed Syncs (24h)', val: overview.failed_syncs_24h },
            { label: 'Failed Webhooks (24h)', val: overview.failed_webhooks_24h },
          ].map((k) => (
            <div key={k.label} className="bg-white p-4 rounded-2xl border border-slate-200">
              <div className="text-[11px] font-bold uppercase text-slate-400">{k.label}</div>
              <div className="text-xl font-black text-slate-900 mt-1">{k.val}</div>
            </div>
          ))}
        </div>
      )}

      <div className="bg-white rounded-2xl border border-slate-200 overflow-x-auto">
        <table className="w-full text-left text-xs">
          <thead className="bg-slate-50 border-b border-slate-100 text-slate-500 uppercase text-[11px]">
            <tr>
              <th className="py-3 px-4">Tenant</th>
              <th className="py-3 px-4">Store</th>
              <th className="py-3 px-4">Provider</th>
              <th className="py-3 px-4">Status</th>
              <th className="py-3 px-4">Last Sync</th>
              <th className="py-3 px-4 text-right">Actions</th>
            </tr>
          </thead>
          <tbody className="divide-y divide-slate-100">
            {integrations.map((i) => (
              <tr key={i.id}>
                <td className="py-3 px-4 font-bold">{i.tenant?.name || `Tenant #${i.tenant_id}`}</td>
                <td className="py-3 px-4">{i.store_name || i.store_id}</td>
                <td className="py-3 px-4 uppercase">{i.provider}</td>
                <td className="py-3 px-4"><span className="px-2 py-0.5 rounded-full bg-slate-100 font-bold text-[10px] uppercase">{i.connection_status}</span></td>
                <td className="py-3 px-4 text-slate-400">{i.last_synced_at ? new Date(i.last_synced_at).toLocaleString() : 'Never'}</td>
                <td className="py-3 px-4 text-right space-x-2">
                  <button
                    type="button"
                    onClick={async () => { await ecommerceApi.adminRetrySync(i.id); toast.success('Retry sync queued'); }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-slate-200 hover:bg-slate-50 cursor-pointer"
                  >
                    <RotateCcw size={12} /> Retry
                  </button>
                  <button
                    type="button"
                    onClick={async () => { await ecommerceApi.adminSuspend(i.id); toast.success('Store suspended'); load(); }}
                    className="inline-flex items-center gap-1 px-2.5 py-1 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                  >
                    <ShieldAlert size={12} /> Suspend
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </div>
  );
}
