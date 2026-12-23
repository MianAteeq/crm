import { useEffect, useRef, useState } from 'react';
import {
  CheckCircle2,
  ChevronDown,
  ChevronUp,
  Download,
  FileText,
  Loader2,
  RefreshCw,
  Search,
  ShieldCheck,
  Sparkles,
  Trash2,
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
  submissions_count?: number;
  last_synced_at?: string | null;
}

interface TikTokLeadDashboardProps {
  advertiserConnectionId?: number;
  activeAdvertiserId?: string;
  forms: LeadFormItem[];
  onRefreshParent: () => Promise<void>;
}

const LEAD_STATUS_OPTIONS = [
  { value: 'new', label: 'New' },
  { value: 'contacted', label: 'Contacted' },
  { value: 'interested', label: 'Interested' },
  { value: 'qualified', label: 'Qualified' },
  { value: 'follow_up', label: 'Follow-up' },
  { value: 'converted', label: 'Converted' },
  { value: 'lost', label: 'Lost' },
];

export function TikTokLeadDashboard({
  advertiserConnectionId,
  activeAdvertiserId,
  forms,
  onRefreshParent,
}: TikTokLeadDashboardProps) {
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);
  const [showCapabilities, setShowCapabilities] = useState(false);
  const [pipelineDiag, setPipelineDiag] = useState<any | null>(null);
  const [formSearch, setFormSearch] = useState('');
  const [formDropdownOpen, setFormDropdownOpen] = useState(false);
  const formDropdownRef = useRef<HTMLDivElement | null>(null);
  const csvInputRef = useRef<HTMLInputElement | null>(null);

  // Filters
  const [search, setSearch] = useState('');
  const [formFilter, setFormFilter] = useState('');
  const [sourceFilter, setSourceFilter] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [accountFilter, setAccountFilter] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  const [qualifiedFilter, setQualifiedFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');

  // Modal & tasks
  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [showRawPayload, setShowRawPayload] = useState(false);
  const [activeTaskId, setActiveTaskId] = useState<string>('');
  const [taskStatus, setTaskStatus] = useState<string>('');

  const loadAll = async (liveCheck = false) => {
    setLoading(true);
    try {
      const [dashRes, subRes, diagRes] = await Promise.all([
        tiktokBusinessApi.getLeadsDashboard(liveCheck).catch(() => null),
        tiktokBusinessApi.listLeadSubmissions({
          search: search.trim() || undefined,
          form_id: formFilter ? Number(formFilter) : undefined,
          source_type: sourceFilter || undefined,
          lead_status: statusFilter || undefined,
          account_id: accountFilter || undefined,
          campaign: campaignFilter || undefined,
          assigned_user_id: agentFilter ? Number(agentFilter) : undefined,
          qualified: (qualifiedFilter as 'yes' | 'no') || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
        }),
        liveCheck
          ? tiktokBusinessApi.diagnoseLeads(advertiserConnectionId).catch(() => null)
          : Promise.resolve(null),
      ]);
      if (dashRes?.success) setDashboard(dashRes);
      if (diagRes?.diagnostics) setPipelineDiag(diagRes.diagnostics);
      setSubmissions(subRes?.data?.data || []);
    } catch {
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setFormFilter('');
    setFormSearch('');
  }, [activeAdvertiserId, accountFilter]);

  useEffect(() => {
    const handleClickOutside = (e: MouseEvent) => {
      if (formDropdownRef.current && !formDropdownRef.current.contains(e.target as Node)) {
        setFormDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', handleClickOutside);
    return () => document.removeEventListener('mousedown', handleClickOutside);
  }, []);

  useEffect(() => {
    void loadAll();
  }, [formFilter, sourceFilter, statusFilter, accountFilter, campaignFilter, agentFilter, qualifiedFilter, dateFrom, dateTo]);

  const scopedAdvertiserId = accountFilter || activeAdvertiserId;
  const visibleForms = scopedAdvertiserId
    ? forms.filter((f) => String(f.advertiser_id) === String(scopedAdvertiserId))
    : forms;
  const filteredForms = formSearch.trim()
    ? visibleForms.filter((f) => {
        const q = formSearch.trim().toLowerCase();
        return f.name.toLowerCase().includes(q) || String(f.page_id).toLowerCase().includes(q);
      })
    : visibleForms;
  const selectedFormObj = visibleForms.find((f) => String(f.id) === String(formFilter)) || null;
  const totalVisibleFormLeads = visibleForms.reduce((sum, f) => sum + (f.submissions_count ?? 0), 0);

  const handleSyncAll = async () => {
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.syncAllLeads();
      toast.success(
        `Synced ${res?.forms_synced ?? 0} form(s), imported ${res?.leads_created ?? 0} new lead(s).`,
      );
      if (Array.isArray(res?.errors) && res.errors.length > 0) {
        toast.info(res.errors[0]);
      }
      await loadAll();
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'TikTok lead sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncForms = async () => {
    if (!advertiserConnectionId) return;
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.syncForms(advertiserConnectionId, activeAdvertiserId);
      if (res?.status === 'zero_available_data') {
        toast.info(res.message || 'Advertiser authorized, but TikTok returned 0 Instant Forms.');
      } else {
        toast.success(
          res?.message || `Synced ${res?.synced ?? 0} Instant Form(s) and ${res?.leads_synced ?? 0} lead(s).`,
        );
      }
      await loadAll(true);
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to sync TikTok Instant Forms.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncLeads = async (formId: number) => {
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.syncLeads(formId);
      toast.success(`Imported ${res?.created ?? 0} new lead(s) (${res?.duplicates ?? 0} duplicates skipped).`);
      await loadAll();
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

  const handleCheckTaskStatus = async (form: LeadFormItem) => {
    if (!advertiserConnectionId || !activeTaskId) return;
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.getLeadTaskStatus(
        advertiserConnectionId,
        form.advertiser_id,
        activeTaskId,
      );
      const st = String(res?.data?.status || res?.status || 'UNKNOWN');
      setTaskStatus(st);
      toast.info(`Export task status: ${st}`);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not check task status.');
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
      await loadAll();
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to download lead task.');
    } finally {
      setBusy(false);
    }
  };

  const handleUpdateLead = async (id: number, patch: { lead_status?: string; assigned_user_id?: number | null }) => {
    try {
      const res = await tiktokBusinessApi.updateLeadSubmission(id, patch);
      if (res?.data) {
        setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, ...res.data } : s)));
        if (selectedLead?.id === id) setSelectedLead((prev: any) => ({ ...prev, ...res.data }));
        toast.success('Lead updated.');
      }
      const dashRes = await tiktokBusinessApi.getLeadsDashboard().catch(() => null);
      if (dashRes?.success) setDashboard(dashRes);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not update lead.');
    }
  };

  const handleQualifyLead = async (id: number) => {
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.qualifyLeadSubmission(id);
      if (res?.data) {
        setSubmissions((prev) => prev.map((s) => (s.id === id ? { ...s, ...res.data } : s)));
        if (selectedLead?.id === id) setSelectedLead((prev: any) => ({ ...prev, ...res.data }));
        toast.success(`AI Score: ${res.data.ai_score ?? 0}/100`);
      }
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'AI qualification failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteLead = async (id: number) => {
    if (!window.confirm('Delete this TikTok lead record?')) return;
    setBusy(true);
    try {
      await tiktokBusinessApi.deleteLeadSubmission(id);
      setSubmissions((prev) => prev.filter((s) => s.id !== id));
      if (selectedLead?.id === id) setSelectedLead(null);
      toast.success('Lead deleted.');
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to delete lead.');
    } finally {
      setBusy(false);
    }
  };

  const parseLeadFields = (lead: any): Array<{ label: string; value: string }> => {
    const entries: Array<{ label: string; value: string }> = [];
    if (lead?.custom_fields && typeof lead.custom_fields === 'object') {
      Object.entries(lead.custom_fields).forEach(([k, v]) => {
        if (v !== null && v !== undefined && v !== '') {
          entries.push({ label: k.replaceAll('_', ' '), value: String(v) });
        }
      });
    }
    if (entries.length > 0) return entries;
    const payload = lead?.payload;
    if (!payload || typeof payload !== 'object') return [];
    const fieldList = payload.field_data || payload.fields || payload.answers;
    if (Array.isArray(fieldList)) {
      fieldList.forEach((item: any) => {
        const label = String(item?.field_name || item?.name || item?.key || 'Field');
        const val = Array.isArray(item?.values)
          ? item.values.join(', ')
          : String(item?.value ?? item?.field_value ?? '');
        if (val) entries.push({ label, value: val });
      });
    }
    return entries;
  };

  const metrics = dashboard?.metrics || {
    total: submissions.length,
    instant_form: 0,
    direct_message: 0,
    messaging_ad: 0,
    organic: 0,
    new: 0,
    qualified: 0,
    converted: 0,
  };

  return (
    <div className="space-y-4">
      {/* KPI Dashboard Cards */}
      <div className="grid grid-cols-2 gap-2.5 sm:grid-cols-5">
        {[
          { label: 'Total Leads', value: metrics.total, accent: 'text-[#172033]' },
          { label: 'Instant Forms', value: metrics.instant_form, accent: 'text-[#172033]' },
          { label: 'New', value: metrics.new, accent: 'text-[#D97706]' },
          { label: 'Qualified', value: metrics.qualified, accent: 'text-[#059669]' },
          { label: 'Converted', value: metrics.converted, accent: 'text-emerald-700' },
        ].map((card) => (
          <div
            key={card.label}
            className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/70 px-3 py-2.5"
          >
            <div className="truncate text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
              {card.label}
            </div>
            <div className={`mt-0.5 text-lg font-bold tabular-nums ${card.accent}`}>
              {card.value}
            </div>
          </div>
        ))}
      </div>

      {/* Sync Controls & Capability Toggle */}
      <div className="flex flex-wrap items-center justify-between gap-2">
        <div className="flex flex-wrap items-center gap-2 text-xs text-[#64748B]">
          <button
            type="button"
            onClick={() => setShowCapabilities((v) => !v)}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
          >
            <ShieldCheck size={13} className="text-[#059669]" />
            <span>API Capabilities</span>
            {showCapabilities ? <ChevronUp size={12} /> : <ChevronDown size={12} />}
          </button>
          <button
            type="button"
            disabled={busy || loading}
            onClick={() => {
              setShowCapabilities(true);
              void loadAll(true);
            }}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
            <span>Diagnose API</span>
          </button>
          {dashboard?.last_synced_at && (
            <span>
              Last sync: <strong className="text-[#172033]">{new Date(dashboard.last_synced_at).toLocaleString()}</strong>
            </span>
          )}
        </div>

        {advertiserConnectionId && (
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSyncAll()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#172033] px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
            >
              <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
              <span>Sync All Leads</span>
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSyncForms()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
            >
              <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
              <span>Sync Forms</span>
            </button>
            {visibleForms[0] && (
              <>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSyncLeads(Number(formFilter) || visibleForms[0].id)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <Download size={12} />
                  <span>Sync Form Leads</span>
                </button>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() =>
                    void handleCreateTask(
                      visibleForms.find((f) => f.id === Number(formFilter)) || visibleForms[0],
                    )
                  }
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
                >
                  <FileText size={12} />
                  <span>Export Task</span>
                </button>
                <input
                  ref={csvInputRef}
                  type="file"
                  accept=".csv,text/csv"
                  className="hidden"
                  onChange={async (e) => {
                    const file = e.target.files?.[0];
                    e.target.value = '';
                    if (!file) return;
                    const targetFormId = Number(formFilter) || visibleForms[0].id;
                    setBusy(true);
                    try {
                      const res = await tiktokBusinessApi.importLeadCsv(targetFormId, file);
                      toast.success(
                        `Imported ${res?.created ?? 0} lead(s) (${res?.duplicates ?? 0} duplicate(s) skipped).`,
                      );
                      await loadAll();
                      await onRefreshParent();
                    } catch (err: any) {
                      toast.error(err?.response?.data?.message || 'Failed to import CSV leads.');
                    } finally {
                      setBusy(false);
                    }
                  }}
                />
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => csvInputRef.current?.click()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-medium text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
                >
                  <Download size={12} />
                  <span>Import CSV</span>
                </button>
              </>
            )}
          </div>
        )}
      </div>

      {/* Capability Status Screen */}
      {showCapabilities && Array.isArray(dashboard?.capabilities) && (
        <div className="overflow-x-auto rounded-xl border border-[#E5EAF0] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAF0] bg-[#F8FAFC] text-[10px] font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="px-3.5 py-2">Feature</th>
                <th className="px-3.5 py-2">API Access</th>
                <th className="px-3.5 py-2">Permission Status</th>
                <th className="px-3.5 py-2">Account Eligibility</th>
                <th className="px-3.5 py-2">Diagnostics / Error Code</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0]">
              {dashboard.capabilities
                .filter((cap: any) => cap.feature === 'Instant Lead Generation Forms')
                .map((cap: any) => (
                <tr key={cap.feature}>
                  <td className="px-3.5 py-2 font-semibold text-[#172033]">{cap.feature}</td>
                  <td className="px-3.5 py-2 whitespace-nowrap">
                    <span
                      className={`inline-block whitespace-nowrap rounded-md px-2 py-0.5 text-[10px] font-semibold ${
                        cap.api_access === 'connected'
                          ? 'bg-emerald-50 text-[#059669]'
                          : cap.api_access === 'zero_available_data'
                            ? 'bg-sky-50 text-sky-700'
                            : cap.api_access === 'pending_app_approval' || cap.api_access === 'authorization_required'
                              ? 'bg-amber-50 text-[#D97706]'
                              : cap.api_access === 'permission_missing' || cap.api_access === 'account_ineligible' || cap.api_access === 'token_expired' || cap.api_access === 'api_error'
                                ? 'bg-red-50 text-[#DC2626]'
                                : 'bg-slate-100 text-[#64748B]'
                      }`}
                    >
                      {String(cap.api_access || 'unavailable').replaceAll('_', ' ')}
                    </span>
                  </td>
                  <td className="px-3.5 py-2 text-[#172033]">{cap.permission_status}</td>
                  <td className="px-3.5 py-2 text-[#64748B]">{cap.account_eligibility}</td>
                  <td className="px-3.5 py-2 text-[#64748B]">
                    <div className="space-y-0.5">
                      {cap.api_code !== null && cap.api_code !== undefined && (
                        <span className="mr-1.5 inline-block rounded bg-slate-100 px-1.5 py-0.5 font-mono text-[10px] text-[#172033]">
                          code {cap.api_code}
                        </span>
                      )}
                      <span>{cap.api_message || cap.missing_approval || '—'}</span>
                      {cap.request_id && (
                        <div className="font-mono text-[10px] text-slate-400">
                          req: {cap.request_id}
                        </div>
                      )}
                    </div>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pipelineDiag && (
            <div className="border-t border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="font-semibold text-[#172033]">
                  Lead Pipeline Probe — Advertiser {pipelineDiag.advertiser_id || 'N/A'} (Role: {pipelineDiag.role || 'Unknown'})
                </div>
                <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${pipelineDiag.ok ? 'bg-emerald-50 text-[#059669]' : 'bg-amber-50 text-[#D97706]'}`}>
                  {pipelineDiag.ok ? 'OK' : 'Blockers Found'}
                </span>
              </div>
              {Array.isArray(pipelineDiag.blockers) && pipelineDiag.blockers.length > 0 && (
                <ul className="mb-2 list-disc pl-4 text-red-600 space-y-0.5">
                  {pipelineDiag.blockers.map((b: string, i: number) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
              {Array.isArray(pipelineDiag.requests) && pipelineDiag.requests.length > 0 && (
                <div className="space-y-1 font-mono text-[11px] text-[#475569]">
                  {pipelineDiag.requests.map((r: any, idx: number) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2 rounded border border-[#E5EAF0] bg-white px-2.5 py-1">
                      <span className="font-semibold text-[#172033]">{r.endpoint}</span>
                      {r.query_mode && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">{r.query_mode}</span>}
                      <span>HTTP {r.http_status}</span>
                      <span>code {r.tiktok_code ?? 'null'}</span>
                      <span>records: {r.record_count ?? 0}</span>
                      {r.tiktok_message && <span className="text-[#64748B] truncate max-w-md">{r.tiktok_message}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Filters Bar */}
      <div className="flex flex-wrap items-center gap-2 rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/60 p-2.5">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-2.5 text-[#64748B]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => e.key === 'Enter' && void loadAll()}
            placeholder="Search name, email, phone, campaign, or ID…"
            className="h-8 w-full rounded-lg border border-[#E5EAF0] bg-white pl-8 pr-2.5 text-xs text-[#172033] outline-none focus:border-[#059669]"
          />
        </div>

        <select
          value={statusFilter}
          onChange={(e) => setStatusFilter(e.target.value)}
          className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
        >
          <option value="">All Statuses</option>
          {LEAD_STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>{o.label}</option>
          ))}
        </select>

        <div ref={formDropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setFormDropdownOpen((o) => !o)}
            className="inline-flex h-8 min-w-[200px] max-w-[280px] items-center justify-between gap-2 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033] hover:bg-[#F8FAFC]"
          >
            <span className="truncate">
              {selectedFormObj
                ? `${selectedFormObj.name} (${selectedFormObj.submissions_count ?? 0})`
                : `All Forms (${visibleForms.length})`}
            </span>
            <ChevronDown size={13} className="shrink-0 text-[#64748B]" />
          </button>

          {formDropdownOpen && (
            <div className="absolute left-0 top-9 z-30 w-72 rounded-xl border border-[#E5EAF0] bg-white shadow-lg">
              <div className="border-b border-[#E5EAF0] p-2">
                <div className="relative">
                  <Search size={12} className="pointer-events-none absolute left-2.5 top-2 text-[#64748B]" />
                  <input
                    type="text"
                    value={formSearch}
                    onChange={(e) => setFormSearch(e.target.value)}
                    placeholder="Search instant form…"
                    autoFocus
                    className="h-7 w-full rounded-md border border-[#E5EAF0] bg-[#F8FAFC] pl-7 pr-6 text-xs text-[#172033] outline-none focus:border-[#059669] focus:bg-white"
                  />
                  {formSearch && (
                    <button
                      type="button"
                      onClick={() => setFormSearch('')}
                      className="absolute right-2 top-1.5 text-[#64748B] hover:text-[#172033]"
                    >
                      <X size={12} />
                    </button>
                  )}
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto p-1">
                <button
                  type="button"
                  onClick={() => {
                    setFormFilter('');
                    setFormDropdownOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-1.5 text-left text-xs ${
                    formFilter === '' ? 'bg-emerald-50 font-semibold text-[#059669]' : 'text-[#172033] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span>All Forms ({visibleForms.length})</span>
                  <span className="rounded-full bg-slate-100 px-2 py-0.5 text-[10px] font-semibold text-[#475569]">
                    {totalVisibleFormLeads} leads
                  </span>
                </button>
                {filteredForms.length === 0 ? (
                  <div className="px-2.5 py-3 text-center text-xs text-[#64748B]">
                    No forms match "{formSearch}"
                  </div>
                ) : (
                  filteredForms.map((f) => {
                    const count = f.submissions_count ?? 0;
                    const active = String(formFilter) === String(f.id);
                    return (
                      <button
                        key={f.id}
                        type="button"
                        onClick={() => {
                          setFormFilter(String(f.id));
                          setFormDropdownOpen(false);
                        }}
                        className={`flex w-full items-center justify-between gap-2 rounded-lg px-2.5 py-1.5 text-left text-xs ${
                          active ? 'bg-emerald-50 font-semibold text-[#059669]' : 'text-[#172033] hover:bg-[#F8FAFC]'
                        }`}
                      >
                        <span className="truncate">{f.name}</span>
                        <span
                          className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                            count > 0 ? 'bg-emerald-100 text-[#059669]' : 'bg-slate-100 text-[#64748B]'
                          }`}
                        >
                          {count} {count === 1 ? 'lead' : 'leads'}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        {Array.isArray(dashboard?.accounts) && dashboard.accounts.length > 0 && (
          <select
            value={accountFilter}
            onChange={(e) => setAccountFilter(e.target.value)}
            className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
          >
            <option value="">All TikTok Accounts</option>
            {dashboard.accounts.map((a: any) => (
              <option key={a.account_id} value={a.account_id}>{a.name}</option>
            ))}
          </select>
        )}

        {Array.isArray(dashboard?.campaigns) && dashboard.campaigns.length > 0 && (
          <select
            value={campaignFilter}
            onChange={(e) => setCampaignFilter(e.target.value)}
            className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
          >
            <option value="">All Campaigns</option>
            {dashboard.campaigns.map((c: string) => (
              <option key={c} value={c}>{c}</option>
            ))}
          </select>
        )}

        {Array.isArray(dashboard?.agents) && dashboard.agents.length > 0 && (
          <select
            value={agentFilter}
            onChange={(e) => setAgentFilter(e.target.value)}
            className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
          >
            <option value="">All Agents</option>
            {dashboard.agents.map((ag: any) => (
              <option key={ag.id} value={ag.id}>{ag.name}</option>
            ))}
          </select>
        )}

        <select
          value={qualifiedFilter}
          onChange={(e) => setQualifiedFilter(e.target.value)}
          className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
        >
          <option value="">All Qualification</option>
          <option value="yes">Qualified (70+)</option>
          <option value="no">Unqualified (&lt;70)</option>
        </select>

        <input
          type="date"
          value={dateFrom}
          onChange={(e) => setDateFrom(e.target.value)}
          className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs text-[#172033]"
          title="From date"
        />
        <input
          type="date"
          value={dateTo}
          onChange={(e) => setDateTo(e.target.value)}
          className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2 text-xs text-[#172033]"
          title="To date"
        />
      </div>

      {activeTaskId && visibleForms[0] && (
        <div className="flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3.5 py-2 text-xs">
          <span>
            Task <strong className="font-mono">{activeTaskId}</strong> · Status:{' '}
            <strong>{taskStatus}</strong>
          </span>
          <div className="flex items-center gap-2">
            <button
              type="button"
              disabled={busy}
              onClick={() =>
                void handleCheckTaskStatus(
                  visibleForms.find((f) => f.id === Number(formFilter)) || visibleForms[0],
                )
              }
              className="rounded-lg border border-emerald-200 bg-white px-2.5 py-1 text-xs font-semibold text-[#059669]"
            >
              Check Status
            </button>
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleDownloadTask(Number(formFilter) || visibleForms[0].id)}
              className="rounded-lg bg-[#059669] px-2.5 py-1 text-xs font-semibold text-white"
            >
              Download Task Leads
            </button>
          </div>
        </div>
      )}

      {/* Leads Listing */}
      {loading ? (
        <div className="flex items-center justify-center py-8 text-xs text-[#64748B]">
          <Loader2 size={15} className="mr-2 animate-spin text-[#059669]" />
          Loading TikTok Leads…
        </div>
      ) : submissions.length === 0 ? (
        <div className="rounded-xl border border-dashed border-[#E5EAF0] bg-[#F8FAFC] py-8 text-center">
          <Users size={20} className="mx-auto text-[#64748B]" />
          <p className="mt-2 text-xs font-medium text-[#64748B]">
            No TikTok leads found matching the current filters.
          </p>
        </div>
      ) : (
        <div className="overflow-x-auto rounded-xl border border-[#E5EAF0] bg-white">
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAF0] bg-[#F8FAFC] text-[10px] font-semibold uppercase text-[#64748B]">
              <tr>
                <th className="px-3 py-2.5">Lead Name</th>
                <th className="px-3 py-2.5">Phone / Email</th>
                <th className="px-3 py-2.5">Lead Source</th>
                <th className="px-3 py-2.5">Campaign / Form</th>
                <th className="px-3 py-2.5">TikTok Account</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Agent</th>
                <th className="px-3 py-2.5">AI Score</th>
                <th className="px-3 py-2.5">Created</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0]">
              {submissions.map((sub) => (
                <tr key={sub.id} className="hover:bg-[#F8FAFC]">
                  <td className="px-3 py-2.5 font-semibold text-[#172033]">
                    {sub.full_name || sub.contact?.name || 'TikTok Lead'}
                  </td>
                  <td className="px-3 py-2.5 text-[#64748B]">
                    <div>{sub.phone || sub.contact?.phone || '—'}</div>
                    <div className="text-[11px]">{sub.email || sub.contact?.email || '—'}</div>
                  </td>
                  <td className="px-3 py-2.5">
                    <span className="inline-block rounded-md bg-emerald-50 px-2 py-0.5 text-[11px] font-medium text-[#059669]">
                      {sub.lead_source || 'TikTok → Instant Form'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[#172033]">
                    <div className="max-w-36 truncate">{sub.campaign_name || '—'}</div>
                    <div className="max-w-36 truncate text-[11px] text-[#64748B]">
                      {sub.form_name || sub.form?.name || sub.page_id || '—'}
                    </div>
                  </td>
                  <td className="px-3 py-2.5 font-mono text-[11px] text-[#64748B]">
                    {sub.platform_account_id || sub.advertiser_id || '—'}
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      value={sub.lead_status || 'new'}
                      onChange={(e) => void handleUpdateLead(sub.id, { lead_status: e.target.value })}
                      className="h-7 rounded-md border border-[#E5EAF0] bg-white px-1.5 text-[11px] font-medium text-[#172033]"
                    >
                      {LEAD_STATUS_OPTIONS.map((o) => (
                        <option key={o.value} value={o.value}>{o.label}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2.5">
                    <select
                      value={sub.assigned_user_id || ''}
                      onChange={(e) =>
                        void handleUpdateLead(sub.id, {
                          assigned_user_id: e.target.value ? Number(e.target.value) : null,
                        })
                      }
                      className="h-7 max-w-28 rounded-md border border-[#E5EAF0] bg-white px-1.5 text-[11px] text-[#172033]"
                    >
                      <option value="">Unassigned</option>
                      {(dashboard?.agents || []).map((ag: any) => (
                        <option key={ag.id} value={ag.id}>{ag.name}</option>
                      ))}
                    </select>
                  </td>
                  <td className="px-3 py-2.5">
                    <span
                      className={`rounded-md px-2 py-0.5 text-[11px] font-semibold ${
                        (sub.ai_score ?? 0) >= 70
                          ? 'bg-emerald-50 text-[#059669]'
                          : (sub.ai_score ?? 0) >= 45
                            ? 'bg-amber-50 text-[#D97706]'
                            : 'bg-slate-100 text-[#64748B]'
                      }`}
                    >
                      {sub.ai_score !== null && sub.ai_score !== undefined ? `${sub.ai_score}/100` : '—'}
                    </span>
                  </td>
                  <td className="px-3 py-2.5 text-[#64748B] whitespace-nowrap">
                    {new Date(sub.created_at).toLocaleDateString()}
                  </td>
                  <td className="px-3 py-2.5 text-right whitespace-nowrap space-x-2">
                    <button
                      type="button"
                      onClick={() => {
                        setShowRawPayload(false);
                        setSelectedLead(sub);
                      }}
                      className="font-semibold text-[#059669] hover:underline"
                    >
                      View
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleQualifyLead(sub.id)}
                      title="Run AI Qualification"
                      className="text-[#172033] hover:text-[#059669]"
                    >
                      <Sparkles size={13} className="inline" />
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => void handleDeleteLead(sub.id)}
                      title="Delete Lead"
                      className="text-[#64748B] hover:text-[#DC2626]"
                    >
                      <Trash2 size={13} className="inline" />
                    </button>
                  </td>
                </tr>
              ))}
            </tbody>
          </table>

          {pipelineDiag && (
            <div className="border-t border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs">
              <div className="flex flex-wrap items-center justify-between gap-2 mb-2">
                <div className="font-semibold text-[#172033]">
                  Lead Pipeline Probe — Advertiser {pipelineDiag.advertiser_id || 'N/A'} (Role: {pipelineDiag.role || 'Unknown'})
                </div>
                <span className={`rounded px-2 py-0.5 text-[10px] font-semibold ${pipelineDiag.ok ? 'bg-emerald-50 text-[#059669]' : 'bg-amber-50 text-[#D97706]'}`}>
                  {pipelineDiag.ok ? 'OK' : 'Blockers Found'}
                </span>
              </div>
              {Array.isArray(pipelineDiag.blockers) && pipelineDiag.blockers.length > 0 && (
                <ul className="mb-2 list-disc pl-4 text-red-600 space-y-0.5">
                  {pipelineDiag.blockers.map((b: string, i: number) => (
                    <li key={i}>{b}</li>
                  ))}
                </ul>
              )}
              {Array.isArray(pipelineDiag.requests) && pipelineDiag.requests.length > 0 && (
                <div className="space-y-1 font-mono text-[11px] text-[#475569]">
                  {pipelineDiag.requests.map((r: any, idx: number) => (
                    <div key={idx} className="flex flex-wrap items-center gap-2 rounded border border-[#E5EAF0] bg-white px-2.5 py-1">
                      <span className="font-semibold text-[#172033]">{r.endpoint}</span>
                      {r.query_mode && <span className="rounded bg-slate-100 px-1.5 py-0.5 text-[10px]">{r.query_mode}</span>}
                      <span>HTTP {r.http_status}</span>
                      <span>code {r.tiktok_code ?? 'null'}</span>
                      <span>records: {r.record_count ?? 0}</span>
                      {r.tiktok_message && <span className="text-[#64748B] truncate max-w-md">{r.tiktok_message}</span>}
                    </div>
                  ))}
                </div>
              )}
            </div>
          )}
        </div>
      )}

      {/* Lead Details Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-950/40 p-4 backdrop-blur-[1px]">
          <div className="max-h-[90vh] w-full max-w-2xl space-y-4 overflow-y-auto rounded-xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <div className="flex items-center justify-between border-b border-[#E5EAF0] pb-3">
              <div>
                <h3 className="text-sm font-semibold text-[#172033]">
                  {selectedLead.full_name || selectedLead.contact?.name || 'TikTok Lead Details'}
                </h3>
                <p className="text-[11px] text-[#64748B]">
                  {selectedLead.lead_source || 'TikTok → Instant Form'} ·{' '}
                  {new Date(selectedLead.created_at).toLocaleString()}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-lg p-1 text-[#64748B] hover:bg-[#F8FAFC]"
              >
                <X size={16} />
              </button>
            </div>

            <dl className="grid grid-cols-2 gap-2.5 rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs sm:grid-cols-3">
              <div>
                <dt className="text-[10px] uppercase text-[#64748B]">Lead ID</dt>
                <dd className="truncate font-mono text-[#172033]">{selectedLead.lead_id}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-[#64748B]">Phone</dt>
                <dd className="text-[#172033]">{selectedLead.phone || selectedLead.contact?.phone || '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-[#64748B]">Email</dt>
                <dd className="truncate text-[#172033]">{selectedLead.email || selectedLead.contact?.email || '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-[#64748B]">Campaign</dt>
                <dd className="text-[#172033]">{selectedLead.campaign_name || selectedLead.campaign_id || '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-[#64748B]">Ad / Group</dt>
                <dd className="text-[#172033]">{selectedLead.ad_name || selectedLead.ad_id || '—'}</dd>
              </div>
              <div>
                <dt className="text-[10px] uppercase text-[#64748B]">Location</dt>
                <dd className="text-[#172033]">
                  {[selectedLead.city, selectedLead.state, selectedLead.country].filter(Boolean).join(', ') || '—'}
                </dd>
              </div>
            </dl>

            {selectedLead.ai_analysis && (
              <div className="space-y-2 rounded-xl border border-emerald-200 bg-emerald-50/50 p-3 text-xs">
                <div className="flex items-center justify-between">
                  <span className="inline-flex items-center gap-1.5 font-semibold text-[#059669]">
                    <CheckCircle2 size={13} />
                    AI Qualification ({selectedLead.ai_score ?? 0}/100)
                  </span>
                  <span className="rounded bg-white px-2 py-0.5 text-[10px] font-semibold uppercase text-[#172033]">
                    Intent: {selectedLead.ai_analysis.purchase_intent || 'unknown'} · Urgency:{' '}
                    {selectedLead.ai_analysis.urgency || 'unknown'}
                  </span>
                </div>
                {selectedLead.ai_analysis.summary && (
                  <p className="text-[#172033]">{selectedLead.ai_analysis.summary}</p>
                )}
                <div className="grid grid-cols-3 gap-2 text-[11px] text-[#64748B]">
                  <div>Service: <strong className="text-[#172033]">{selectedLead.ai_analysis.required_service || '—'}</strong></div>
                  <div>Budget: <strong className="text-[#172033]">{selectedLead.ai_analysis.budget || '—'}</strong></div>
                  <div>Location: <strong className="text-[#172033]">{selectedLead.ai_analysis.location || '—'}</strong></div>
                </div>
              </div>
            )}

            {selectedLead.message && (
              <div className="space-y-1">
                <div className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Customer Message / Inquiry
                </div>
                <div className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs text-[#172033]">
                  {selectedLead.message}
                </div>
              </div>
            )}

            <div className="space-y-1.5">
              <div className="flex items-center justify-between">
                <span className="text-[11px] font-semibold uppercase tracking-wide text-[#64748B]">
                  Submitted Answers &amp; Custom Fields
                </span>
                <button
                  type="button"
                  onClick={() => setShowRawPayload((v) => !v)}
                  className="text-[11px] font-medium text-[#059669] hover:underline"
                >
                  {showRawPayload ? 'Formatted View' : 'Raw JSON'}
                </button>
              </div>
              {showRawPayload ? (
                <div className="max-h-48 overflow-y-auto rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-2.5 text-[11px]">
                  <pre className="whitespace-pre-wrap text-[#172033]">
                    {JSON.stringify(selectedLead.payload, null, 2)}
                  </pre>
                </div>
              ) : (
                <div className="max-h-48 divide-y divide-[#E5EAF0] overflow-y-auto rounded-lg border border-[#E5EAF0] bg-white text-xs">
                  {parseLeadFields(selectedLead).length === 0 ? (
                    <div className="p-3 text-center text-[#64748B]">No custom fields recorded.</div>
                  ) : (
                    parseLeadFields(selectedLead).map((f, idx) => (
                      <div key={idx} className="flex items-center justify-between gap-3 px-3 py-2">
                        <span className="capitalize text-[#64748B]">{f.label}</span>
                        <span className="text-right font-medium text-[#172033]">{f.value}</span>
                      </div>
                    ))
                  )}
                </div>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
