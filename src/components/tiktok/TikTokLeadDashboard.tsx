import { useEffect, useState } from 'react';
import {
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  Users,
  X,
} from 'lucide-react';
import { tiktokBusinessApi } from '../../services/tiktokBusinessApi';
import { toast } from '../ui/Toast';

interface LeadFormItem {
  id: number;
  name: string;
  page_id: string;
  advertiser_id: string;
  last_synced_at?: string | null;
}

interface TikTokLeadDashboardProps {
  advertiserConnectionId?: number;
  forms: LeadFormItem[];
  onRefreshParent: () => Promise<void>;
}

export function TikTokLeadDashboard({
  advertiserConnectionId,
  forms,
  onRefreshParent,
}: TikTokLeadDashboardProps) {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [search, setSearch] = useState('');
  const [formFilter, setFormFilter] = useState('');
  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [activeTaskId, setActiveTaskId] = useState<string>('');
  const [taskStatus, setTaskStatus] = useState<string>('');
  const [manualPageId, setManualPageId] = useState('');
  const [manualFormOpen, setManualFormOpen] = useState(false);

  const loadSubmissions = async () => {
    setLoading(true);
    try {
      const res = await tiktokBusinessApi.listLeadSubmissions({
        search: search.trim() || undefined,
        form_id: formFilter ? Number(formFilter) : undefined,
      });
      setSubmissions(res?.data?.data || []);
    } catch {
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    void loadSubmissions();
  }, [formFilter]);

  const handleSyncForms = async () => {
    if (!advertiserConnectionId) return;
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.syncForms(advertiserConnectionId);
      toast.success(`Synced ${res?.synced ?? 0} Instant Form(s).`);
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to sync TikTok Instant Forms.');
    } finally {
      setBusy(false);
    }
  };

  const handleAddForm = async () => {
    if (!advertiserConnectionId || !manualPageId.trim()) return;
    setBusy(true);
    try {
      await tiktokBusinessApi.addLeadForm(advertiserConnectionId, manualPageId.trim());
      toast.success('Instant Form added.');
      setManualPageId('');
      setManualFormOpen(false);
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not add Instant Form ID.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncLeads = async (formId: number) => {
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.syncLeads(formId);
      toast.success(`Imported ${res?.created ?? 0} new lead(s) (${res?.duplicates ?? 0} duplicates skipped).`);
      await loadSubmissions();
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to sync leads.');
    } finally {
      setBusy(false);
    }
  };

  const handleCreateTask = async (form: LeadFormItem) => {
    if (!advertiserConnectionId) return;
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.createLeadTask(advertiserConnectionId, {
        advertiser_id: form.advertiser_id,
        page_id: form.page_id,
      });
      const tid = String(res?.data?.task_id || res?.task_id || '');
      setActiveTaskId(tid);
      setTaskStatus(res?.data?.status || 'CREATED');
      toast.success(tid ? `Download task created (${tid})` : 'Download task created.');
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not create lead download task.');
    } finally {
      setBusy(false);
    }
  };

  const handleDownloadTask = async (formId: number) => {
    if (!activeTaskId) return;
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.downloadLeadTask(formId, activeTaskId);
      toast.success(
        `Downloaded ${res?.data?.total ?? 0} row(s): ${res?.data?.created ?? 0} created, ${res?.data?.duplicates ?? 0} duplicates.`,
      );
      await loadSubmissions();
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to download lead task.');
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="space-y-4">
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2">
          <div className="relative">
            <Search size={13} className="pointer-events-none absolute left-2.5 top-2.5 text-[#64748B]" />
            <input
              value={search}
              onChange={(e) => setSearch(e.target.value)}
              onKeyDown={(e) => e.key === 'Enter' && void loadSubmissions()}
              placeholder="Search leads by name, email, or ID…"
              className="h-8 min-w-[240px] rounded-lg border border-[#E5EAF0] bg-white pl-8 pr-2.5 text-xs text-[#172033] outline-none focus:border-[#059669]"
            />
          </div>

          <select
            value={formFilter}
            onChange={(e) => setFormFilter(e.target.value)}
            className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033] outline-none"
          >
            <option value="">All Instant Forms ({forms.length})</option>
            {forms.map((f) => (
              <option key={f.id} value={f.id}>
                {f.name}
              </option>
            ))}
          </select>
        </div>

        {advertiserConnectionId && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSyncForms()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
            >
              <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
              <span>Sync Forms</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => setManualFormOpen((v) => !v)}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
            >
              <span>+ Add Form ID</span>
            </button>
            {forms[0] && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSyncLeads(Number(formFilter) || forms[0].id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Download size={12} />
                  <span>Sync Leads</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleCreateTask(forms.find((f) => f.id === Number(formFilter)) || forms[0])}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
                >
                  <FileText size={12} />
                  <span>Create Task</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {manualFormOpen && advertiserConnectionId && (
        <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs">
          <input
            value={manualPageId}
            onChange={(e) => setManualPageId(e.target.value)}
            placeholder="Paste TikTok Instant Form Page ID…"
            className="h-8 flex-1 min-w-48 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs outline-none focus:border-[#059669]"
          />
          <button
            type="button"
            disabled={busy || !manualPageId.trim()}
            onClick={() => void handleAddForm()}
            className="h-8 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white disabled:opacity-50"
          >
            Save Form ID
          </button>
        </div>
      )}

      {activeTaskId && forms[0] && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs">
          <span>
            Task <strong className="font-mono">{activeTaskId}</strong> · Status:{' '}
            <strong>{taskStatus}</strong>
          </span>
          <button
            type="button"
            disabled={busy}
            onClick={() => void handleDownloadTask(Number(formFilter) || forms[0].id)}
            className="rounded-lg bg-[#059669] px-2.5 py-1 text-xs font-semibold text-white"
          >
            Download Task Leads
          </button>
        </div>
      )}

      {loading ? (
        <div className="flex items-center justify-center py-8 text-xs text-[#64748B]">
          <Loader2 size={15} className="mr-2 animate-spin text-[#059669]" />
          Loading TikTok Lead Ads…
        </div>
      ) : submissions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] py-8 text-center">
          <Users size={20} className="mx-auto text-[#64748B]" />
          <p className="mt-2 text-xs font-medium text-[#64748B]">
            No TikTok leads synced yet. Sync Instant Forms and retrieve leads above.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5EAF0] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAF0] bg-[#F8FAFC] text-[11px] font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="px-3.5 py-2.5">Lead</th>
                <th className="px-3.5 py-2.5">Contact</th>
                <th className="px-3.5 py-2.5">Instant Form</th>
                <th className="px-3.5 py-2.5">Source</th>
                <th className="px-3.5 py-2.5">Date</th>
                <th className="px-3.5 py-2.5 text-right">Details</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0]">
              {submissions.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-3.5 py-2.5 font-semibold text-[#172033]">
                    {sub.contact?.name || 'TikTok Lead'}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#64748B]">
                    {[sub.contact?.email, sub.contact?.phone].filter(Boolean).join(' · ') || '—'}
                  </td>
                  <td className="px-3.5 py-2.5 text-[#172033]">
                    {sub.form?.name || sub.page_id || '—'}
                  </td>
                  <td className="px-3.5 py-2.5">
                    <span className="rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#059669]">
                      TikTok Lead Ads
                    </span>
                  </td>
                  <td className="px-3.5 py-2.5 text-[#64748B]">
                    {new Date(sub.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-3.5 py-2.5 text-right">
                    <button
                      type="button"
                      onClick={() => setSelectedLead(sub)}
                      className="font-semibold text-[#059669] hover:underline"
                    >
                      View
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>
        </div>
      )}

      {selectedLead && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="w-full max-w-md space-y-3 rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between">
              <h3 className="text-sm font-semibold text-[#172033]">TikTok Lead Details</h3>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F8FAFC]"
              >
                <X size={16} />
              </button>
            </div>
            <dl className="space-y-1.5 text-xs">
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Lead ID</dt>
                <dd className="font-mono text-[#172033]">{selectedLead.lead_id}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Advertiser ID</dt>
                <dd className="font-mono text-[#172033]">{selectedLead.advertiser_id}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Form / Page ID</dt>
                <dd className="font-mono text-[#172033]">{selectedLead.page_id}</dd>
              </div>
              <div className="flex justify-between">
                <dt className="text-[#64748B]">Source</dt>
                <dd className="font-semibold text-[#059669]">TikTok Lead Ads</dd>
              </div>
            </dl>
            <div className="max-h-48 overflow-y-auto rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-2.5 text-[11px]">
              <pre className="whitespace-pre-wrap text-[#172033]">
                {JSON.stringify(selectedLead.payload, null, 2)}
              </pre>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
