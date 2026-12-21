import { useEffect, useState } from 'react';
import {
  AlertCircle,
  CheckCircle2,
  Loader2,
  RefreshCw,
  RotateCcw,
  Users,
  Webhook,
} from 'lucide-react';
import { apiClient } from '../../services/apiClient';
import { toast } from '../ui/Toast';

export function SnapchatLeadAdsSection() {
  const [accounts, setAccounts] = useState<any[]>([]);
  const [metrics, setMetrics] = useState<any>(null);
  const [forms, setForms] = useState<any[]>([]);
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  const load = async () => {
    setLoading(true);
    try {
      const [accRes, metRes, formsRes, subRes] = await Promise.all([
        apiClient.get('/v1/social/snapchat').catch(() => null),
        apiClient.get('/v1/social/snapchat/lead-ads/metrics').catch(() => null),
        apiClient.get('/v1/social/snapchat/lead-ads/forms').catch(() => null),
        apiClient.get('/v1/social/snapchat/lead-ads/submissions').catch(() => null),
      ]);
      setAccounts(accRes?.data?.accounts || []);
      setMetrics(metRes?.data?.data || null);
      setForms(formsRes?.data?.data || []);
      const subRows = subRes?.data?.data?.data || subRes?.data?.data || [];
      setSubmissions(Array.isArray(subRows) ? subRows : []);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void load();
  }, []);

  const primaryAccount = accounts[0];

  const handleSyncForms = async () => {
    if (!primaryAccount) return;
    setBusy(true);
    try {
      await apiClient.post('/v1/social/snapchat/lead-ads/forms/sync', {
        connection_id: primaryAccount.id,
      });
      toast.success('Snapchat Lead Forms synced');
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to sync Snapchat Lead Forms.');
    } finally {
      setBusy(false);
    }
  };

  const handleRegisterWebhook = async (formId: number) => {
    setBusy(true);
    try {
      await apiClient.post(`/v1/social/snapchat/lead-ads/forms/${formId}/webhook`);
      toast.success('Snapchat Lead webhook registered');
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to register webhook.');
    } finally {
      setBusy(false);
    }
  };

  const handleReprocess = async (submissionId: number) => {
    setBusy(true);
    try {
      await apiClient.post(`/v1/social/snapchat/lead-ads/submissions/${submissionId}/reprocess`);
      toast.success('Lead reprocessed');
      await load();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to reprocess lead.');
    } finally {
      setBusy(false);
    }
  };

  if (loading) {
    return (
      <div className="flex items-center justify-center rounded-xl border border-[#E5EAF0] bg-white py-12 text-xs text-[#64748B]">
        <Loader2 size={16} className="mr-2 animate-spin text-[#059669]" />
        Loading Snapchat Lead Ads…
      </div>
    );
  }

  return (
    <div className="space-y-5">
      {/* Header & Sync */}
      <div className="flex flex-wrap items-center justify-between gap-3 rounded-xl border border-[#E5EAF0] bg-white p-4">
        <div className="flex items-center gap-3">
          <div className="flex h-9 w-9 items-center justify-center rounded-xl border border-[#E5EAF0] bg-[#FFFC00]">
            <Users size={16} className="text-[#172033]" />
          </div>
          <div>
            <h2 className="text-sm font-semibold text-[#172033]">Snapchat Lead Ads</h2>
            <p className="text-xs text-[#64748B]">
              {primaryAccount
                ? `Connected as ${primaryAccount.name} · Automatically syncs Lead Ad submissions into CRM`
                : 'Connect your Snapchat Business account in Social Accounts to sync Lead Forms.'}
            </p>
          </div>
        </div>

        {primaryAccount && (
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleSyncForms()}
            className="inline-flex h-9 items-center gap-1.5 rounded-lg bg-[#059669] px-3.5 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
          >
            <RefreshCw size={13} className={busy ? 'animate-spin' : ''} />
            <span>Sync Snapchat Forms</span>
          </button>
        )}
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-2 gap-3 sm:grid-cols-4">
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-3.5">
          <div className="text-[11px] font-semibold uppercase text-[#64748B]">Total Forms</div>
          <div className="mt-1 text-xl font-semibold text-[#172033]">{metrics?.total_forms ?? forms.length}</div>
        </div>
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-3.5">
          <div className="text-[11px] font-semibold uppercase text-[#64748B]">Active Forms</div>
          <div className="mt-1 text-xl font-semibold text-[#059669]">{metrics?.active_forms ?? 0}</div>
        </div>
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-3.5">
          <div className="text-[11px] font-semibold uppercase text-[#64748B]">Total Leads</div>
          <div className="mt-1 text-xl font-semibold text-[#172033]">{metrics?.total_leads ?? submissions.length}</div>
        </div>
        <div className="rounded-xl border border-[#E5EAF0] bg-white p-3.5">
          <div className="text-[11px] font-semibold uppercase text-[#64748B]">Synced to CRM</div>
          <div className="mt-1 text-xl font-semibold text-[#059669]">{metrics?.synced_leads ?? 0}</div>
        </div>
      </div>

      {/* Lead Forms */}
      <div className="rounded-xl border border-[#E5EAF0] bg-white p-4 space-y-3">
        <h3 className="text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Snapchat Lead Forms ({forms.length})
        </h3>
        {forms.length === 0 ? (
          <p className="py-4 text-center text-xs text-[#64748B]">
            No Snapchat Lead Forms synced yet. Click &ldquo;Sync Snapchat Forms&rdquo; above.
          </p>
        ) : (
          <div className="divide-y divide-[#E5EAF0]">
            {forms.map((form) => (
              <div key={form.id} className="flex flex-wrap items-center justify-between gap-3 py-2.5 text-xs">
                <div>
                  <div className="font-semibold text-[#172033]">{form.name}</div>
                  <div className="text-[11px] text-[#64748B]">
                    Form ID: <span className="font-mono">{form.form_id || form.external_form_id || form.id}</span>
                  </div>
                </div>
                <div className="flex items-center gap-2">
                  {form.webhook_integration_id ? (
                    <span className="inline-flex items-center gap-1 rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#059669]">
                      <CheckCircle2 size={11} />
                      Lead Sync Active
                    </span>
                  ) : (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleRegisterWebhook(form.id)}
                      className="inline-flex items-center gap-1 rounded-lg border border-[#E5EAF0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#172033] hover:bg-[#F8FAFC]"
                    >
                      <Webhook size={11} />
                      <span>Enable Lead Sync</span>
                    </button>
                  )}
                </div>
              </div>
            ))}
          </div>
        )}
      </div>

      {/* Lead Submissions */}
      <div className="overflow-x-auto rounded-xl border border-[#E5EAF0] bg-white">
        <div className="border-b border-[#E5EAF0] px-4 py-3 text-xs font-semibold uppercase tracking-wider text-[#64748B]">
          Snapchat Lead Submissions ({submissions.length})
        </div>
        {submissions.length === 0 ? (
          <div className="py-8 text-center text-xs text-[#64748B]">
            No Snapchat leads received yet. New submissions will appear here automatically.
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAF0] bg-[#F8FAFC] text-[11px] font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="px-4 py-2.5">Lead</th>
                <th className="px-4 py-2.5">Form</th>
                <th className="px-4 py-2.5">Status</th>
                <th className="px-4 py-2.5">Received</th>
                <th className="px-4 py-2.5 text-right">Action</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0]">
              {submissions.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-4 py-2.5 font-semibold text-[#172033]">
                    {sub.contact?.name || sub.external_lead_id || `Lead #${sub.id}`}
                    {sub.contact?.email && (
                      <div className="text-[11px] font-normal text-[#64748B]">{sub.contact.email}</div>
                    )}
                  </td>
                  <td className="px-4 py-2.5 text-[#64748B]">{sub.form?.name || '—'}</td>
                  <td className="px-4 py-2.5">
                    <span
                      className={`inline-flex items-center gap-1 rounded-md px-2 py-0.5 text-[11px] font-medium ${
                        sub.sync_status === 'synced'
                          ? 'bg-emerald-50 text-[#059669]'
                          : 'bg-amber-50 text-[#D97706]'
                      }`}
                    >
                      {sub.sync_status === 'synced' ? <CheckCircle2 size={11} /> : <AlertCircle size={11} />}
                      {sub.sync_status || 'pending'}
                    </span>
                  </td>
                  <td className="px-4 py-2.5 text-[#64748B]">
                    {sub.created_at ? new Date(sub.created_at).toLocaleString() : '—'}
                  </td>
                  <td className="px-4 py-2.5 text-right">
                    {sub.sync_status !== 'synced' && (
                      <button
                        type="button"
                        disabled={busy}
                        onClick={() => void handleReprocess(sub.id)}
                        className="inline-flex items-center gap-1 text-xs font-semibold text-[#059669] hover:underline"
                      >
                        <RotateCcw size={11} />
                        <span>Retry</span>
                      </button>
                    )}
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        )}
      </div>
    </div>
  );
}
