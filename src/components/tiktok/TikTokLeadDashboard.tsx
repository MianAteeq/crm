import { useEffect, useMemo, useRef, useState } from 'react';
import {
  AlertCircle,
  Building2,
  CheckCircle2,
  ChevronDown,
  ChevronLeft,
  ChevronRight,
  Download,
  Eye,
  FileText,
  Filter,
  LayoutGrid,
  Link2,
  Loader2,
  RefreshCw,
  Search,
  Settings,
  ShieldCheck,
  Sparkles,
  Trash2,
  UserCheck,
  Users,
  X,
} from 'lucide-react';
import { tiktokBusinessApi } from '../../services/tiktokBusinessApi';
import { toast } from '../ui/Toast';

export interface LeadFormItem {
  id: number;
  name: string;
  page_id: string;
  advertiser_id: string;
  status?: string | null;
  submissions_count?: number;
  last_synced_at?: string | null;
}

export interface AdvertiserSummaryItem {
  connection_id: number;
  advertiser_id: string;
  name: string;
  forms_count: number;
  leads_count: number;
  campaigns_count?: number;
  last_synced_at?: string | null;
  status: string;
}

interface TikTokLeadDashboardProps {
  advertiserConnectionId?: number;
  activeAdvertiserId?: string;
  businessAccount?: {
    id: number;
    name: string;
    username?: string | null;
    avatar_url?: string | null;
    status?: string | null;
  } | null;
  advertiserAccount?: {
    id: number;
    name: string;
    status?: string | null;
    advertiser_ids?: string[] | null;
  } | null;
  forms: LeadFormItem[];
  onRefreshParent: () => Promise<void>;
  onManageAccounts?: () => void;
}

type DashboardTab = 'overview' | 'advertisers' | 'forms' | 'leads' | 'settings';

const LEAD_STATUS_OPTIONS = [
  { value: 'new', label: 'New', pill: 'bg-blue-50 text-blue-700' },
  { value: 'contacted', label: 'Contacted', pill: 'bg-purple-50 text-purple-700' },
  { value: 'interested', label: 'Interested', pill: 'bg-sky-50 text-sky-700' },
  { value: 'qualified', label: 'Qualified', pill: 'bg-emerald-50 text-[#059669]' },
  { value: 'follow_up', label: 'Follow Up', pill: 'bg-amber-50 text-amber-700' },
  { value: 'converted', label: 'Converted', pill: 'bg-emerald-100 text-emerald-800' },
  { value: 'lost', label: 'Lost', pill: 'bg-slate-100 text-slate-600' },
];

function formatFormStatus(raw?: string | null): { label: string; isEdited: boolean } {
  const s = String(raw || 'PUBLISHED').toUpperCase();
  if (s === 'EDITED') return { label: 'Edited', isEdited: true };
  return { label: 'Published', isEdited: false };
}

function getInitials(name?: string | null): string {
  const parts = String(name || 'L')
    .trim()
    .split(/\s+/)
    .filter(Boolean);
  if (parts.length === 0) return 'L';
  if (parts.length === 1) return parts[0].slice(0, 2).toUpperCase();
  return (parts[0][0] + parts[1][0]).toUpperCase();
}

export function TikTokLeadDashboard({
  advertiserConnectionId,
  activeAdvertiserId,
  businessAccount,
  advertiserAccount,
  forms,
  onRefreshParent,
  onManageAccounts,
}: TikTokLeadDashboardProps) {
  const [activeTab, setActiveTab] = useState<DashboardTab>('overview');
  const [submissions, setSubmissions] = useState<any[]>([]);
  const [pagination, setPagination] = useState({
    current_page: 1,
    last_page: 1,
    total: 0,
    per_page: 20,
    from: 0,
    to: 0,
  });
  const [dashboard, setDashboard] = useState<any>(null);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Multi-advertiser selector state (empty array = All Authorized Accounts)
  const [selectedAdvertisers, setSelectedAdvertisers] = useState<string[]>([]);
  const [advDropdownOpen, setAdvDropdownOpen] = useState(false);
  const [advSearch, setAdvSearch] = useState('');
  const advDropdownRef = useRef<HTMLDivElement | null>(null);

  // Form searchable selector state
  const [formFilter, setFormFilter] = useState('');
  const [formSearch, setFormSearch] = useState('');
  const [formDropdownOpen, setFormDropdownOpen] = useState(false);
  const formDropdownRef = useRef<HTMLDivElement | null>(null);

  // Lead table filters & pagination
  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState('');
  const [campaignFilter, setCampaignFilter] = useState('');
  const [agentFilter, setAgentFilter] = useState('');
  const [qualifiedFilter, setQualifiedFilter] = useState('');
  const [dateFrom, setDateFrom] = useState('');
  const [dateTo, setDateTo] = useState('');
  const [page, setPage] = useState(1);
  const [perPage, setPerPage] = useState(20);

  // Bulk selection
  const [selectedLeadIds, setSelectedLeadIds] = useState<number[]>([]);
  const [selectedAdvRows, setSelectedAdvRows] = useState<string[]>([]);

  // Modals & diagnostics
  const [selectedLead, setSelectedLead] = useState<any | null>(null);
  const [showRawPayload, setShowRawPayload] = useState(false);
  const [viewingForm, setViewingForm] = useState<LeadFormItem | null>(null);
  const [formFields, setFormFields] = useState<any[]>([]);
  const [loadingFields, setLoadingFields] = useState(false);
  const [viewingAdvertiser, setViewingAdvertiser] = useState<AdvertiserSummaryItem | null>(null);
  const [pipelineDiag, setPipelineDiag] = useState<any | null>(null);

  useEffect(() => {
    const onDocClick = (e: MouseEvent) => {
      if (advDropdownRef.current && !advDropdownRef.current.contains(e.target as Node)) {
        setAdvDropdownOpen(false);
      }
      if (formDropdownRef.current && !formDropdownRef.current.contains(e.target as Node)) {
        setFormDropdownOpen(false);
      }
    };
    document.addEventListener('mousedown', onDocClick);
    return () => document.removeEventListener('mousedown', onDocClick);
  }, []);

  const loadAll = async (liveCheck = false) => {
    setLoading(true);
    try {
      const accountIdsParam = selectedAdvertisers.length > 0 ? selectedAdvertisers.join(',') : undefined;
      const [dashRes, subRes, diagRes] = await Promise.all([
        tiktokBusinessApi.getLeadsDashboard(liveCheck, selectedAdvertisers).catch(() => null),
        tiktokBusinessApi.listLeadSubmissions({
          search: search.trim() || undefined,
          form_id: formFilter ? Number(formFilter) : undefined,
          lead_status: statusFilter || undefined,
          account_ids: accountIdsParam,
          campaign: campaignFilter || undefined,
          assigned_user_id: agentFilter ? Number(agentFilter) : undefined,
          qualified: (qualifiedFilter as 'yes' | 'no') || undefined,
          date_from: dateFrom || undefined,
          date_to: dateTo || undefined,
          page,
          per_page: perPage,
        }),
        liveCheck
          ? tiktokBusinessApi.diagnoseLeads(advertiserConnectionId).catch(() => null)
          : Promise.resolve(null),
      ]);
      if (dashRes?.success) setDashboard(dashRes);
      if (diagRes?.diagnostics) setPipelineDiag(diagRes.diagnostics);

      const pageData = subRes?.data;
      setSubmissions(pageData?.data || []);
      setPagination({
        current_page: pageData?.current_page ?? 1,
        last_page: pageData?.last_page ?? 1,
        total: pageData?.total ?? 0,
        per_page: pageData?.per_page ?? perPage,
        from: pageData?.from ?? 0,
        to: pageData?.to ?? 0,
      });
    } catch {
      setSubmissions([]);
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    setFormFilter('');
    setPage(1);
  }, [selectedAdvertisers]);

  useEffect(() => {
    void loadAll();
  }, [
    selectedAdvertisers,
    formFilter,
    statusFilter,
    campaignFilter,
    agentFilter,
    qualifiedFilter,
    dateFrom,
    dateTo,
    page,
    perPage,
  ]);

  const advertisers: AdvertiserSummaryItem[] = useMemo(() => {
    if (Array.isArray(dashboard?.advertisers) && dashboard.advertisers.length > 0) {
      return dashboard.advertisers;
    }
    const ids = (advertiserAccount?.advertiser_ids || []).map(String);
    return ids.map((id) => ({
      connection_id: advertiserConnectionId || 0,
      advertiser_id: id,
      name: id === activeAdvertiserId && advertiserAccount?.name ? advertiserAccount.name : `Advertiser ${id}`,
      forms_count: forms.filter((f) => String(f.advertiser_id) === id).length,
      leads_count: 0,
      campaigns_count: 0,
      last_synced_at: null,
      status: advertiserAccount?.status || 'connected',
    }));
  }, [dashboard?.advertisers, advertiserAccount, advertiserConnectionId, activeAdvertiserId, forms]);

  const advertiserNameMap = useMemo(() => {
    const map = new Map<string, string>();
    advertisers.forEach((a) => map.set(String(a.advertiser_id), a.name));
    return map;
  }, [advertisers]);

  const visibleForms = useMemo(() => {
    if (selectedAdvertisers.length === 0) return forms;
    return forms.filter((f) => selectedAdvertisers.includes(String(f.advertiser_id)));
  }, [forms, selectedAdvertisers]);

  const filteredForms = useMemo(() => {
    const q = formSearch.trim().toLowerCase();
    if (!q) return visibleForms;
    return visibleForms.filter(
      (f) => f.name.toLowerCase().includes(q) || String(f.page_id).toLowerCase().includes(q),
    );
  }, [visibleForms, formSearch]);

  const filteredAdvertisers = useMemo(() => {
    const q = advSearch.trim().toLowerCase();
    if (!q) return advertisers;
    return advertisers.filter(
      (a) => a.name.toLowerCase().includes(q) || String(a.advertiser_id).toLowerCase().includes(q),
    );
  }, [advertisers, advSearch]);

  const selectedFormObj = visibleForms.find((f) => String(f.id) === String(formFilter)) || null;
  const totalVisibleFormLeads = visibleForms.reduce((sum, f) => sum + (f.submissions_count ?? 0), 0);

  const handleSyncAll = async (targetAdvIds?: string[]) => {
    setBusy(true);
    try {
      const ids = targetAdvIds ?? (selectedAdvertisers.length > 0 ? selectedAdvertisers : undefined);
      const res = await tiktokBusinessApi.syncAllLeads(ids);
      toast.success(
        `Synced ${res?.forms_synced ?? 0} form(s), imported ${res?.leads_created ?? 0} new lead(s).`,
      );
      if (Array.isArray(res?.errors) && res.errors.length > 0) {
        toast.error(res.errors[0]);
      }
      await loadAll();
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Lead sync failed.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncForms = async () => {
    if (!advertiserConnectionId) return;
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.syncLeadForms(advertiserConnectionId);
      toast.success(res?.message || `Synced ${res?.synced ?? 0} Instant Form(s).`);
      await onRefreshParent();
      await loadAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to sync Instant Forms.');
    } finally {
      setBusy(false);
    }
  };

  const handleSyncFormLeads = async (formId: number) => {
    setBusy(true);
    try {
      const res = await tiktokBusinessApi.syncLeads(formId);
      toast.success(
        `Imported ${res?.created ?? 0} new lead(s) (${res?.duplicates ?? 0} duplicate(s) skipped).`,
      );
      await loadAll();
      await onRefreshParent();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Failed to sync form leads.');
    } finally {
      setBusy(false);
    }
  };

  const handleViewForm = async (form: LeadFormItem) => {
    setViewingForm(form);
    setFormFields([]);
    if (!advertiserConnectionId) return;
    setLoadingFields(true);
    try {
      const res = await tiktokBusinessApi.getLeadFields(advertiserConnectionId, form.advertiser_id, form.page_id);
      const list = Array.isArray(res?.data?.list) ? res.data.list : Array.isArray(res?.data) ? res.data : [];
      setFormFields(list);
    } catch {
      setFormFields([]);
    } finally {
      setLoadingFields(false);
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
      const dashRes = await tiktokBusinessApi.getLeadsDashboard(false, selectedAdvertisers).catch(() => null);
      if (dashRes?.success) setDashboard(dashRes);
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Could not update lead.');
    }
  };

  const handleBulkUpdate = async (patch: { lead_status?: string; assigned_user_id?: number | null }) => {
    if (selectedLeadIds.length === 0) return;
    setBusy(true);
    try {
      await Promise.all(selectedLeadIds.map((id) => tiktokBusinessApi.updateLeadSubmission(id, patch)));
      toast.success(`Updated ${selectedLeadIds.length} lead(s).`);
      setSelectedLeadIds([]);
      await loadAll();
    } catch (e: any) {
      toast.error(e?.response?.data?.message || 'Bulk update failed.');
    } finally {
      setBusy(false);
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

  const handleExportCsv = () => {
    if (submissions.length === 0) {
      toast.error('No leads to export.');
      return;
    }
    const headers = [
      'Lead ID',
      'Lead Name',
      'Phone',
      'Email',
      'Form Name',
      'Form ID',
      'Advertiser ID',
      'Campaign',
      'Ad Group',
      'Ad',
      'Status',
      'AI Score',
      'Submitted On',
    ];
    const escapeCsv = (val: unknown) => `"${String(val ?? '').replaceAll('"', '""')}"`;
    const rows = submissions.map((s) => [
      s.lead_id,
      s.full_name || s.contact?.name || '',
      s.phone || s.contact?.phone || '',
      s.email || s.contact?.email || '',
      s.form?.name || s.form_name || '',
      s.form?.page_id || s.page_id || '',
      s.platform_account_id || s.advertiser_id || '',
      s.campaign_name || s.campaign_id || '',
      s.ad_group_id || '',
      s.ad_name || s.ad_id || '',
      s.lead_status || 'new',
      s.ai_score ?? 0,
      s.created_at || '',
    ]);
    const csv = '\uFEFF' + [headers.map(escapeCsv).join(','), ...rows.map((r) => r.map(escapeCsv).join(','))].join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = `tiktok-leads-${new Date().toISOString().slice(0, 10)}.csv`;
    a.click();
    URL.revokeObjectURL(url);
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
    total_forms: visibleForms.length,
    total: pagination.total,
    new: 0,
    qualified: 0,
    converted: 0,
  };

  const overallConnected = Boolean(advertiserConnectionId && advertiserAccount?.status === 'connected');
  const instantFormCap = Array.isArray(dashboard?.capabilities)
    ? dashboard.capabilities.find((c: any) => c.feature === 'Instant Lead Generation Forms')
    : null;

  const toggleAdvertiserSelection = (advId: string) => {
    setSelectedAdvertisers((prev) =>
      prev.includes(advId) ? prev.filter((id) => id !== advId) : [...prev, advId],
    );
  };

  const renderLeadFiltersAndTable = (title: string, subtitle: string) => (
    <div className="rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs">
      <div className="flex flex-wrap items-center justify-between gap-3 mb-3">
        <div className="flex items-center gap-2.5">
          <div className="flex h-8 w-8 items-center justify-center rounded-lg bg-emerald-50 text-[#059669]">
            <Users size={16} />
          </div>
          <div>
            <h3 className="text-sm font-bold text-[#172033]">{title}</h3>
            <p className="text-xs text-[#64748B]">{subtitle}</p>
          </div>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          {advertiserConnectionId && (
            <button
              type="button"
              disabled={busy}
              onClick={() => void handleSyncAll()}
              className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
            >
              <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
              <span>Sync All Leads</span>
            </button>
          )}
          <button
            type="button"
            onClick={handleExportCsv}
            className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC]"
          >
            <Download size={12} />
            <span>Export</span>
          </button>
        </div>
      </div>

      {/* Filters Row */}
      <div className="flex flex-wrap items-center gap-2 mb-3">
        <div className="relative flex-1 min-w-[200px]">
          <Search size={13} className="pointer-events-none absolute left-2.5 top-2.5 text-[#64748B]" />
          <input
            value={search}
            onChange={(e) => setSearch(e.target.value)}
            onKeyDown={(e) => {
              if (e.key === 'Enter') {
                setPage(1);
                void loadAll();
              }
            }}
            placeholder="Search leads by name, email, phone, ID…"
            className="h-8 w-full rounded-lg border border-[#E5EAF0] bg-white pl-8 pr-2.5 text-xs text-[#172033] outline-none focus:border-[#059669]"
          />
        </div>

        {/* All Advertisers quick select */}
        <select
          value={selectedAdvertisers.length === 1 ? selectedAdvertisers[0] : ''}
          onChange={(e) => setSelectedAdvertisers(e.target.value ? [e.target.value] : [])}
          className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
        >
          <option value="">All Advertisers ({advertisers.length})</option>
          {advertisers.map((a) => (
            <option key={a.advertiser_id} value={a.advertiser_id}>
              {a.name}
            </option>
          ))}
        </select>

        {/* Searchable Instant Form Dropdown */}
        <div ref={formDropdownRef} className="relative">
          <button
            type="button"
            onClick={() => setFormDropdownOpen((o) => !o)}
            className="inline-flex h-8 min-w-[170px] max-w-[240px] items-center justify-between gap-2 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033] hover:bg-[#F8FAFC]"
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
                          {count}
                        </span>
                      </button>
                    );
                  })
                )}
              </div>
            </div>
          )}
        </div>

        <select
          value={campaignFilter}
          onChange={(e) => {
            setCampaignFilter(e.target.value);
            setPage(1);
          }}
          className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
        >
          <option value="">All Campaigns</option>
          {(dashboard?.campaigns || []).map((c: string) => (
            <option key={c} value={c}>
              {c}
            </option>
          ))}
        </select>

        <select
          value={statusFilter}
          onChange={(e) => {
            setStatusFilter(e.target.value);
            setPage(1);
          }}
          className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
        >
          <option value="">All Statuses</option>
          {LEAD_STATUS_OPTIONS.map((o) => (
            <option key={o.value} value={o.value}>
              {o.label}
            </option>
          ))}
        </select>

        <select
          value={qualifiedFilter}
          onChange={(e) => {
            setQualifiedFilter(e.target.value);
            setPage(1);
          }}
          className="h-8 rounded-lg border border-[#E5EAF0] bg-white px-2.5 text-xs text-[#172033]"
        >
          <option value="">All Qualification</option>
          <option value="yes">Qualified</option>
          <option value="no">Unqualified</option>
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

      {/* Bulk Action Bar */}
      {selectedLeadIds.length > 0 && (
        <div className="mb-3 flex flex-wrap items-center justify-between gap-2 rounded-xl border border-emerald-200 bg-emerald-50/70 px-3 py-2 text-xs">
          <span className="font-semibold text-[#172033]">
            {selectedLeadIds.length} lead(s) selected
          </span>
          <div className="flex flex-wrap items-center gap-2">
            <select
              defaultValue=""
              onChange={(e) => {
                if (e.target.value) void handleBulkUpdate({ lead_status: e.target.value });
                e.target.value = '';
              }}
              className="h-7 rounded-md border border-[#E5EAF0] bg-white px-2 text-xs text-[#172033]"
            >
              <option value="">Bulk Set Status…</option>
              {LEAD_STATUS_OPTIONS.map((o) => (
                <option key={o.value} value={o.value}>
                  {o.label}
                </option>
              ))}
            </select>
            {Array.isArray(dashboard?.agents) && dashboard.agents.length > 0 && (
              <select
                defaultValue=""
                onChange={(e) => {
                  if (e.target.value) void handleBulkUpdate({ assigned_user_id: Number(e.target.value) });
                  e.target.value = '';
                }}
                className="h-7 rounded-md border border-[#E5EAF0] bg-white px-2 text-xs text-[#172033]"
              >
                <option value="">Bulk Assign Agent…</option>
                {dashboard.agents.map((ag: any) => (
                  <option key={ag.id} value={ag.id}>
                    {ag.name}
                  </option>
                ))}
              </select>
            )}
            <button
              type="button"
              onClick={() => setSelectedLeadIds([])}
              className="text-xs font-medium text-[#64748B] hover:text-[#172033]"
            >
              Clear
            </button>
          </div>
        </div>
      )}

      {/* Leads Table */}
      <div className="overflow-x-auto rounded-xl border border-[#E5EAF0]">
        {loading ? (
          <div className="flex items-center justify-center py-10 text-xs text-[#64748B]">
            <Loader2 size={15} className="mr-2 animate-spin" /> Loading TikTok leads…
          </div>
        ) : submissions.length === 0 ? (
          <div className="flex flex-col items-center justify-center py-10 text-center">
            <Users size={22} className="mb-1.5 text-slate-300" />
            <p className="text-xs font-medium text-[#64748B]">
              No TikTok leads found matching the current filters.
            </p>
          </div>
        ) : (
          <table className="w-full text-left text-xs">
            <thead className="border-b border-[#E5EAF0] bg-[#F8FAFC] text-[10px] font-semibold uppercase tracking-wide text-[#64748B]">
              <tr>
                <th className="w-8 px-3 py-2.5">
                  <input
                    type="checkbox"
                    checked={submissions.length > 0 && selectedLeadIds.length === submissions.length}
                    onChange={(e) =>
                      setSelectedLeadIds(e.target.checked ? submissions.map((s) => s.id) : [])
                    }
                    className="rounded border-slate-300 text-[#059669] focus:ring-[#059669]"
                  />
                </th>
                <th className="px-3 py-2.5">Lead Name</th>
                <th className="px-3 py-2.5">Phone / Email</th>
                <th className="px-3 py-2.5">Form</th>
                <th className="px-3 py-2.5">Advertiser Account</th>
                <th className="px-3 py-2.5">Campaign</th>
                <th className="px-3 py-2.5">Submitted On</th>
                <th className="px-3 py-2.5">Status</th>
                <th className="px-3 py-2.5">Qualification</th>
                <th className="px-3 py-2.5">Agent</th>
                <th className="px-3 py-2.5 text-right">Actions</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-[#E5EAF0]">
              {submissions.map((s) => {
                const name = s.full_name || s.contact?.name || `Lead ${s.lead_id}`;
                const phone = s.phone || s.contact?.phone || '';
                const email = s.email || s.contact?.email || '';
                const advId = String(s.platform_account_id || s.advertiser_id || '');
                const advLabel = advertiserNameMap.get(advId) || (advId ? `Advertiser ${advId}` : '—');
                const statusMeta =
                  LEAD_STATUS_OPTIONS.find((o) => o.value === (s.lead_status || 'new')) || LEAD_STATUS_OPTIONS[0];
                const isQualified = s.lead_status === 'qualified' || (s.ai_score ?? 0) >= 70;
                return (
                  <tr key={s.id} className="hover:bg-[#F8FAFC]/80">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedLeadIds.includes(s.id)}
                        onChange={(e) =>
                          setSelectedLeadIds((prev) =>
                            e.target.checked ? [...prev, s.id] : prev.filter((id) => id !== s.id),
                          )
                        }
                        className="rounded border-slate-300 text-[#059669] focus:ring-[#059669]"
                      />
                    </td>
                    <td className="px-3 py-2.5">
                      <button
                        type="button"
                        onClick={() => {
                          setSelectedLead(s);
                          setShowRawPayload(false);
                        }}
                        className="flex items-center gap-2 text-left"
                      >
                        <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-full bg-emerald-50 text-[10px] font-bold text-[#059669]">
                          {getInitials(name)}
                        </span>
                        <span className="font-semibold text-[#172033] hover:text-[#059669]">{name}</span>
                      </button>
                    </td>
                    <td className="px-3 py-2.5 text-[#475569]">
                      <div>{phone || '—'}</div>
                      {email && <div className="text-[10px] text-[#64748B]">{email}</div>}
                    </td>
                    <td className="px-3 py-2.5 text-[#172033]">
                      {s.form?.name || s.form_name || s.page_id || '—'}
                    </td>
                    <td className="px-3 py-2.5 text-[#475569]">{advLabel}</td>
                    <td className="px-3 py-2.5 text-[#475569]">{s.campaign_name || s.campaign_id || '—'}</td>
                    <td className="px-3 py-2.5 whitespace-nowrap text-[#64748B]">
                      {s.created_at ? new Date(s.created_at).toLocaleString() : '—'}
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={s.lead_status || 'new'}
                        onChange={(e) => void handleUpdateLead(s.id, { lead_status: e.target.value })}
                        className={`h-6 rounded-full border-0 px-2 text-[11px] font-semibold outline-none ${statusMeta.pill}`}
                      >
                        {LEAD_STATUS_OPTIONS.map((o) => (
                          <option key={o.value} value={o.value} className="bg-white text-[#172033]">
                            {o.label}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          isQualified ? 'bg-emerald-50 text-[#059669]' : 'bg-slate-100 text-[#64748B]'
                        }`}
                      >
                        {isQualified ? 'Qualified' : 'Unqualified'}
                      </span>
                    </td>
                    <td className="px-3 py-2.5">
                      <select
                        value={s.assigned_user_id ?? ''}
                        onChange={(e) =>
                          void handleUpdateLead(s.id, {
                            assigned_user_id: e.target.value ? Number(e.target.value) : null,
                          })
                        }
                        className="h-7 rounded-md border border-[#E5EAF0] bg-white px-2 text-[11px] text-[#172033]"
                      >
                        <option value="">Unassigned</option>
                        {(dashboard?.agents || []).map((ag: any) => (
                          <option key={ag.id} value={ag.id}>
                            {ag.name}
                          </option>
                        ))}
                      </select>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1">
                        <button
                          type="button"
                          onClick={() => {
                            setSelectedLead(s);
                            setShowRawPayload(false);
                          }}
                          title="View Lead"
                          className="rounded-md p-1.5 text-[#64748B] hover:bg-slate-100 hover:text-[#172033]"
                        >
                          <Eye size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleQualifyLead(s.id)}
                          title="AI Qualify"
                          className="rounded-md p-1.5 text-[#059669] hover:bg-emerald-50 disabled:opacity-40"
                        >
                          <Sparkles size={13} />
                        </button>
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleDeleteLead(s.id)}
                          title="Delete"
                          className="rounded-md p-1.5 text-[#DC2626] hover:bg-red-50 disabled:opacity-40"
                        >
                          <Trash2 size={13} />
                        </button>
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        )}
      </div>

      {/* Pagination Footer */}
      <div className="mt-3 flex flex-wrap items-center justify-between gap-2 text-xs text-[#64748B]">
        <div>
          Showing {pagination.from || 0}–{pagination.to || 0} of {pagination.total} leads
        </div>
        <div className="flex items-center gap-2">
          <div className="flex items-center gap-1">
            <button
              type="button"
              disabled={pagination.current_page <= 1}
              onClick={() => setPage((p) => Math.max(1, p - 1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E5EAF0] bg-white text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <ChevronLeft size={13} />
            </button>
            <span className="inline-flex h-7 min-w-[28px] items-center justify-center rounded-md bg-[#059669] px-2 font-semibold text-white">
              {pagination.current_page}
            </span>
            <span className="px-1 text-[11px]">/ {pagination.last_page}</span>
            <button
              type="button"
              disabled={pagination.current_page >= pagination.last_page}
              onClick={() => setPage((p) => Math.min(pagination.last_page, p + 1))}
              className="inline-flex h-7 w-7 items-center justify-center rounded-md border border-[#E5EAF0] bg-white text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-40"
            >
              <ChevronRight size={13} />
            </button>
          </div>
          <select
            value={perPage}
            onChange={(e) => {
              setPerPage(Number(e.target.value));
              setPage(1);
            }}
            className="h-7 rounded-md border border-[#E5EAF0] bg-white px-2 text-xs text-[#172033]"
          >
            <option value={20}>20 / page</option>
            <option value={50}>50 / page</option>
            <option value={100}>100 / page</option>
          </select>
        </div>
      </div>
    </div>
  );

  return (
    <div className="space-y-4">
      {/* Top Header */}
      <div className="flex flex-wrap items-start justify-between gap-3">
        <div className="flex items-center gap-3">
          <div className="flex h-11 w-11 shrink-0 items-center justify-center rounded-xl bg-[#0F172A] text-white shadow-xs">
            <span className="text-lg font-black">♪</span>
          </div>
          <div>
            <h2 className="text-xl font-bold tracking-tight text-[#172033]">TikTok Lead Ads</h2>
            <p className="text-xs text-[#64748B]">
              Manage multiple TikTok advertiser accounts, existing lead forms, and synchronize leads to your CRM.
            </p>
          </div>
        </div>
        <div className="flex items-center gap-2">
          <span
            className={`inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-xs font-semibold ${
              overallConnected
                ? 'border-emerald-200 bg-emerald-50 text-[#059669]'
                : 'border-amber-200 bg-amber-50 text-amber-700'
            }`}
          >
            <span
              className={`h-2 w-2 rounded-full ${overallConnected ? 'bg-[#059669]' : 'bg-amber-500'}`}
            />
            <span>{overallConnected ? 'Connected' : 'Authorization Required'}</span>
          </span>
          <button
            type="button"
            disabled={loading || busy}
            onClick={() => void loadAll(true)}
            title="Refresh & Diagnose"
            className="inline-flex h-8 w-8 items-center justify-center rounded-lg border border-[#E5EAF0] bg-white text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
          >
            <RefreshCw size={14} className={loading ? 'animate-spin' : ''} />
          </button>
        </div>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap items-center gap-1 border-b border-[#E5EAF0]">
        {[
          { id: 'overview', label: 'Overview', icon: LayoutGrid },
          { id: 'advertisers', label: 'Advertiser Accounts', icon: Building2 },
          { id: 'forms', label: 'Lead Forms', icon: FileText },
          { id: 'leads', label: 'Leads', icon: Users },
          { id: 'settings', label: 'Settings', icon: Settings },
        ].map((t) => {
          const Icon = t.icon;
          const active = activeTab === t.id;
          return (
            <button
              key={t.id}
              type="button"
              onClick={() => setActiveTab(t.id as DashboardTab)}
              className={`inline-flex items-center gap-1.5 border-b-2 px-3.5 py-2.5 text-xs font-semibold transition-colors ${
                active
                  ? 'border-[#059669] text-[#059669]'
                  : 'border-transparent text-[#64748B] hover:text-[#172033]'
              }`}
            >
              <Icon size={14} />
              <span>{t.label}</span>
            </button>
          );
        })}
      </div>

      {/* Two Separate Selectors: Business Account + Advertiser Account + Manage Accounts */}
      <div className="grid grid-cols-1 gap-3 lg:grid-cols-12">
        {/* A. Business Account */}
        <div className="lg:col-span-5 flex items-center justify-between gap-3 rounded-2xl border border-[#E5EAF0] bg-white px-4 py-3 shadow-xs">
          <div className="flex items-center gap-3 min-w-0">
            {businessAccount?.avatar_url ? (
              <img
                src={businessAccount.avatar_url}
                alt={businessAccount.name}
                className="h-9 w-9 rounded-full object-cover border border-[#E5EAF0]"
              />
            ) : (
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-[#0F172A] text-xs font-bold text-white">
                ♪
              </div>
            )}
            <div className="min-w-0">
              <div className="text-[11px] font-medium text-[#64748B]">Business Account</div>
              <div className="truncate text-xs font-bold text-[#172033]">
                {businessAccount
                  ? `${businessAccount.name}${businessAccount.username ? ` (@${businessAccount.username.replace(/^@/, '')})` : ''}`
                  : 'Not connected'}
              </div>
            </div>
          </div>
          <span
            className={`shrink-0 rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
              businessAccount?.status === 'connected'
                ? 'bg-emerald-50 text-[#059669]'
                : 'bg-slate-100 text-[#64748B]'
            }`}
          >
            {businessAccount?.status === 'connected' ? '● Connected' : 'Not Connected'}
          </span>
        </div>

        {/* B. Advertiser Account Multi-Select */}
        <div ref={advDropdownRef} className="lg:col-span-5 relative">
          <button
            type="button"
            onClick={() => setAdvDropdownOpen((o) => !o)}
            className="flex h-full w-full items-center justify-between gap-3 rounded-2xl border border-[#E5EAF0] bg-white px-4 py-3 text-left shadow-xs hover:bg-[#F8FAFC]"
          >
            <div className="flex items-center gap-3 min-w-0">
              <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-[#172033]">
                <Building2 size={16} />
              </div>
              <div className="min-w-0">
                <div className="text-[11px] font-medium text-[#64748B]">Advertiser Account</div>
                <div className="truncate text-xs font-bold text-[#172033]">
                  {selectedAdvertisers.length === 0
                    ? `All Authorized Accounts (${advertisers.length})`
                    : selectedAdvertisers.length === 1
                      ? advertiserNameMap.get(selectedAdvertisers[0]) || selectedAdvertisers[0]
                      : `${selectedAdvertisers.length} Advertisers Selected`}
                </div>
              </div>
            </div>
            <ChevronDown size={15} className="shrink-0 text-[#64748B]" />
          </button>

          {advDropdownOpen && (
            <div className="absolute left-0 right-0 top-[calc(100%+6px)] z-30 rounded-xl border border-[#E5EAF0] bg-white shadow-xl">
              <div className="border-b border-[#E5EAF0] p-2">
                <div className="relative">
                  <Search size={12} className="pointer-events-none absolute left-2.5 top-2 text-[#64748B]" />
                  <input
                    type="text"
                    value={advSearch}
                    onChange={(e) => setAdvSearch(e.target.value)}
                    placeholder="Search advertiser name or ID…"
                    autoFocus
                    className="h-7 w-full rounded-md border border-[#E5EAF0] bg-[#F8FAFC] pl-7 pr-6 text-xs text-[#172033] outline-none focus:border-[#059669] focus:bg-white"
                  />
                </div>
              </div>
              <div className="max-h-64 overflow-y-auto p-1.5 space-y-0.5">
                <button
                  type="button"
                  onClick={() => {
                    setSelectedAdvertisers([]);
                    setAdvDropdownOpen(false);
                  }}
                  className={`flex w-full items-center justify-between rounded-lg px-2.5 py-2 text-left text-xs ${
                    selectedAdvertisers.length === 0
                      ? 'bg-emerald-50 font-semibold text-[#059669]'
                      : 'text-[#172033] hover:bg-[#F8FAFC]'
                  }`}
                >
                  <span>All Authorized Accounts ({advertisers.length})</span>
                  {selectedAdvertisers.length === 0 && <CheckCircle2 size={13} />}
                </button>
                {filteredAdvertisers.map((a) => {
                  const checked = selectedAdvertisers.includes(a.advertiser_id);
                  return (
                    <label
                      key={a.advertiser_id}
                      className="flex cursor-pointer items-center justify-between gap-2 rounded-lg px-2.5 py-2 text-xs hover:bg-[#F8FAFC]"
                    >
                      <div className="flex items-center gap-2 min-w-0">
                        <input
                          type="checkbox"
                          checked={checked}
                          onChange={() => toggleAdvertiserSelection(a.advertiser_id)}
                          className="rounded border-slate-300 text-[#059669] focus:ring-[#059669]"
                        />
                        <div className="min-w-0">
                          <div className="truncate font-semibold text-[#172033]">{a.name}</div>
                          <div className="font-mono text-[10px] text-[#64748B]">{a.advertiser_id}</div>
                        </div>
                      </div>
                      <span
                        className={`shrink-0 rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                          a.status === 'connected'
                            ? 'bg-emerald-50 text-[#059669]'
                            : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {a.status === 'connected' ? 'Connected' : a.status.replaceAll('_', ' ')}
                      </span>
                    </label>
                  );
                })}
              </div>
            </div>
          )}
        </div>

        {/* Manage Accounts Action */}
        <div className="lg:col-span-2">
          <button
            type="button"
            onClick={() => {
              if (onManageAccounts) {
                onManageAccounts();
              } else {
                setActiveTab('advertisers');
              }
            }}
            className="flex h-full w-full items-center justify-center gap-2 rounded-2xl border border-[#E5EAF0] bg-white px-4 py-3 text-xs font-semibold text-[#172033] shadow-xs hover:bg-[#F8FAFC]"
          >
            <UserCheck size={14} />
            <span>Manage Accounts</span>
          </button>
        </div>
      </div>

      {/* OVERVIEW TAB */}
      {activeTab === 'overview' && (
        <div className="space-y-4">
          {/* 5 Dynamic KPI Cards */}
          <div className="grid grid-cols-2 gap-3 sm:grid-cols-3 lg:grid-cols-5">
            {[
              { label: 'Total Forms', value: metrics.total_forms ?? visibleForms.length, icon: FileText, tint: 'bg-emerald-50 text-[#059669]' },
              { label: 'Total Leads', value: metrics.total ?? 0, icon: Users, tint: 'bg-blue-50 text-blue-600' },
              { label: 'New Leads', value: metrics.new ?? 0, icon: Sparkles, tint: 'bg-purple-50 text-purple-600' },
              { label: 'Qualified Leads', value: metrics.qualified ?? 0, icon: CheckCircle2, tint: 'bg-amber-50 text-amber-600' },
              { label: 'Converted Leads', value: metrics.converted ?? 0, icon: ShieldCheck, tint: 'bg-emerald-50 text-[#059669]' },
            ].map((card) => {
              const Icon = card.icon;
              return (
                <div
                  key={card.label}
                  className="flex items-center gap-3 rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs"
                >
                  <div className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-xl ${card.tint}`}>
                    <Icon size={18} />
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-[11px] font-medium text-[#64748B]">{card.label}</div>
                    <div className="text-xl font-bold tabular-nums text-[#172033]">
                      {Number(card.value).toLocaleString()}
                    </div>
                  </div>
                </div>
              );
            })}
          </div>

          {/* Middle Section: Advertiser Accounts (left) + Lead Forms (right) */}
          <div className="grid grid-cols-1 gap-4 xl:grid-cols-12">
            {/* Advertiser Accounts Left Card */}
            <div className="xl:col-span-6 rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#172033]">Advertiser Accounts</h3>
                  <p className="text-xs text-[#64748B]">Your authorized TikTok Ads Manager accounts.</p>
                </div>
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSyncAll()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
                >
                  <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
                  <span>Sync Accounts</span>
                </button>
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5EAF0] text-[10px] font-semibold uppercase text-[#64748B]">
                    <tr>
                      <th className="py-2 pr-2">Advertiser Account</th>
                      <th className="py-2 px-2">Account ID</th>
                      <th className="py-2 px-2 text-right">Forms</th>
                      <th className="py-2 px-2 text-right">Leads</th>
                      <th className="py-2 px-2">Last Sync</th>
                      <th className="py-2 pl-2">Status</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF0]">
                    {advertisers.length === 0 ? (
                      <tr>
                        <td colSpan={6} className="py-6 text-center text-xs text-[#64748B]">
                          No authorized TikTok Advertiser accounts found.
                        </td>
                      </tr>
                    ) : (
                      advertisers.slice(0, 5).map((a) => (
                        <tr key={a.advertiser_id} className="hover:bg-[#F8FAFC]">
                          <td className="py-2.5 pr-2">
                            <div className="font-semibold text-[#172033]">{a.name}</div>
                            {typeof a.campaigns_count === 'number' && a.campaigns_count > 0 && (
                              <div className="text-[10px] text-[#64748B]">Campaigns: {a.campaigns_count}</div>
                            )}
                          </td>
                          <td className="py-2.5 px-2 font-mono text-[11px] text-[#475569]">{a.advertiser_id}</td>
                          <td className="py-2.5 px-2 text-right font-semibold text-[#172033]">{a.forms_count}</td>
                          <td className="py-2.5 px-2 text-right font-semibold text-[#172033]">{a.leads_count}</td>
                          <td className="py-2.5 px-2 text-[11px] text-[#64748B] whitespace-nowrap">
                            {a.last_synced_at ? new Date(a.last_synced_at).toLocaleString() : '—'}
                          </td>
                          <td className="py-2.5 pl-2">
                            <span
                              className={`inline-block whitespace-nowrap rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                a.status === 'connected'
                                  ? 'bg-emerald-50 text-[#059669]'
                                  : 'bg-amber-50 text-amber-700'
                              }`}
                            >
                              {a.status === 'connected' ? '● Connected' : a.status.replaceAll('_', ' ')}
                            </span>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

            {/* Lead Forms Right Card */}
            <div className="xl:col-span-6 rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs">
              <div className="mb-3 flex items-center justify-between gap-2">
                <div>
                  <h3 className="text-sm font-bold text-[#172033]">Lead Forms</h3>
                  <p className="text-xs text-[#64748B]">Existing TikTok Instant Forms from your advertiser accounts.</p>
                </div>
                {advertiserConnectionId && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => void handleSyncForms()}
                    className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#E5EAF0] bg-white px-3 text-xs font-semibold text-[#172033] hover:bg-[#F8FAFC] disabled:opacity-50"
                  >
                    <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
                    <span>Sync Forms</span>
                  </button>
                )}
              </div>
              <div className="overflow-x-auto">
                <table className="w-full text-left text-xs">
                  <thead className="border-b border-[#E5EAF0] text-[10px] font-semibold uppercase text-[#64748B]">
                    <tr>
                      <th className="py-2 pr-2">Form Name</th>
                      <th className="py-2 px-2">Advertiser Account</th>
                      <th className="py-2 px-2">Status</th>
                      <th className="py-2 px-2 text-right">Leads</th>
                      <th className="py-2 pl-2 text-right">View</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-[#E5EAF0]">
                    {visibleForms.length === 0 ? (
                      <tr>
                        <td colSpan={5} className="py-6 text-center text-xs text-[#64748B]">
                          No Instant Forms synchronized yet. Click Sync Forms to retrieve existing forms.
                        </td>
                      </tr>
                    ) : (
                      visibleForms.slice(0, 6).map((f) => {
                        const st = formatFormStatus(f.status);
                        return (
                          <tr key={f.id} className="hover:bg-[#F8FAFC]">
                            <td className="py-2.5 pr-2 font-semibold text-[#172033]">{f.name}</td>
                            <td className="py-2.5 px-2 text-[#475569]">
                              {advertiserNameMap.get(String(f.advertiser_id)) || f.advertiser_id}
                            </td>
                            <td className="py-2.5 px-2">
                              <span
                                className={`inline-block rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                                  st.isEdited ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-[#059669]'
                                }`}
                              >
                                ● {st.label}
                              </span>
                            </td>
                            <td className="py-2.5 px-2 text-right font-semibold text-[#172033]">
                              {f.submissions_count ?? 0}
                            </td>
                            <td className="py-2.5 pl-2 text-right">
                              <button
                                type="button"
                                onClick={() => void handleViewForm(f)}
                                className="rounded-md p-1 text-[#64748B] hover:bg-slate-100 hover:text-[#172033]"
                                title="View Form Fields"
                              >
                                <Eye size={14} />
                              </button>
                            </td>
                          </tr>
                        );
                      })
                    )}
                  </tbody>
                </table>
              </div>
            </div>
          </div>

          {/* Bottom Section: Recent Leads */}
          {renderLeadFiltersAndTable('Recent Leads', 'Latest leads from all advertiser accounts and forms.')}
        </div>
      )}

      {/* ADVERTISER ACCOUNTS TAB */}
      {activeTab === 'advertisers' && (
        <div className="rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#172033]">Authorized Advertiser Accounts</h3>
              <p className="text-xs text-[#64748B]">
                Synchronize individual, selected, or all authorized TikTok Ads Manager accounts.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              {selectedAdvRows.length > 0 && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSyncAll(selectedAdvRows)}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg border border-[#059669] bg-emerald-50 px-3 text-xs font-semibold text-[#059669] hover:bg-emerald-100 disabled:opacity-50"
                >
                  <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
                  <span>Sync Selected ({selectedAdvRows.length})</span>
                </button>
              )}
              <button
                type="button"
                disabled={busy}
                onClick={() => void handleSyncAll()}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
              >
                <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
                <span>Sync All Advertisers</span>
              </button>
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E5EAF0]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5EAF0] bg-[#F8FAFC] text-[10px] font-semibold uppercase text-[#64748B]">
                <tr>
                  <th className="w-8 px-3 py-2.5">
                    <input
                      type="checkbox"
                      checked={advertisers.length > 0 && selectedAdvRows.length === advertisers.length}
                      onChange={(e) =>
                        setSelectedAdvRows(e.target.checked ? advertisers.map((a) => a.advertiser_id) : [])
                      }
                      className="rounded border-slate-300 text-[#059669] focus:ring-[#059669]"
                    />
                  </th>
                  <th className="px-3 py-2.5">Advertiser Account</th>
                  <th className="px-3 py-2.5">Advertiser ID</th>
                  <th className="px-3 py-2.5 text-right">Total Forms</th>
                  <th className="px-3 py-2.5 text-right">Total Leads</th>
                  <th className="px-3 py-2.5">Last Synchronization</th>
                  <th className="px-3 py-2.5">Authorization Status</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0]">
                {advertisers.map((a) => (
                  <tr key={a.advertiser_id} className="hover:bg-[#F8FAFC]">
                    <td className="px-3 py-2.5">
                      <input
                        type="checkbox"
                        checked={selectedAdvRows.includes(a.advertiser_id)}
                        onChange={(e) =>
                          setSelectedAdvRows((prev) =>
                            e.target.checked ? [...prev, a.advertiser_id] : prev.filter((id) => id !== a.advertiser_id),
                          )
                        }
                        className="rounded border-slate-300 text-[#059669] focus:ring-[#059669]"
                      />
                    </td>
                    <td className="px-3 py-2.5 font-semibold text-[#172033]">{a.name}</td>
                    <td className="px-3 py-2.5 font-mono text-[11px] text-[#475569]">{a.advertiser_id}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#172033]">{a.forms_count}</td>
                    <td className="px-3 py-2.5 text-right font-semibold text-[#172033]">{a.leads_count}</td>
                    <td className="px-3 py-2.5 text-[#64748B]">
                      {a.last_synced_at ? new Date(a.last_synced_at).toLocaleString() : 'Never'}
                    </td>
                    <td className="px-3 py-2.5">
                      <span
                        className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                          a.status === 'connected' ? 'bg-emerald-50 text-[#059669]' : 'bg-amber-50 text-amber-700'
                        }`}
                      >
                        {a.status === 'connected' ? '● Connected' : a.status.replaceAll('_', ' ')}
                      </span>
                    </td>
                    <td className="px-3 py-2.5 text-right whitespace-nowrap">
                      <div className="inline-flex items-center gap-1.5">
                        <button
                          type="button"
                          disabled={busy}
                          onClick={() => void handleSyncAll([a.advertiser_id])}
                          className="rounded-md bg-[#059669] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                        >
                          Sync Leads
                        </button>
                        <button
                          type="button"
                          onClick={() => setViewingAdvertiser(a)}
                          className="rounded-md border border-[#E5EAF0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#172033] hover:bg-[#F8FAFC]"
                        >
                          View Details
                        </button>
                      </div>
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LEAD FORMS TAB (Read-Only Fetch Only) */}
      {activeTab === 'forms' && (
        <div className="rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div>
              <h3 className="text-sm font-bold text-[#172033]">Existing TikTok Instant Forms</h3>
              <p className="text-xs text-[#64748B]">
                Fetched from TikTok Marketing API (/page/get/). Read-only form metadata and fields.
              </p>
            </div>
            <div className="flex flex-wrap items-center gap-2">
              <div className="relative">
                <Search size={12} className="pointer-events-none absolute left-2.5 top-2.5 text-[#64748B]" />
                <input
                  value={formSearch}
                  onChange={(e) => setFormSearch(e.target.value)}
                  placeholder="Search form name or ID…"
                  className="h-8 w-56 rounded-lg border border-[#E5EAF0] bg-white pl-8 pr-2.5 text-xs text-[#172033] outline-none focus:border-[#059669]"
                />
              </div>
              {advertiserConnectionId && (
                <button
                  type="button"
                  disabled={busy}
                  onClick={() => void handleSyncForms()}
                  className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#059669] px-3 text-xs font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                >
                  <RefreshCw size={12} className={busy ? 'animate-spin' : ''} />
                  <span>Sync Forms</span>
                </button>
              )}
            </div>
          </div>

          <div className="overflow-x-auto rounded-xl border border-[#E5EAF0]">
            <table className="w-full text-left text-xs">
              <thead className="border-b border-[#E5EAF0] bg-[#F8FAFC] text-[10px] font-semibold uppercase text-[#64748B]">
                <tr>
                  <th className="px-3 py-2.5">Form Name</th>
                  <th className="px-3 py-2.5">Form ID (page_id)</th>
                  <th className="px-3 py-2.5">Advertiser Account</th>
                  <th className="px-3 py-2.5">Form Status</th>
                  <th className="px-3 py-2.5 text-right">Synchronized Leads</th>
                  <th className="px-3 py-2.5">Last Synchronization</th>
                  <th className="px-3 py-2.5 text-right">Actions</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-[#E5EAF0]">
                {filteredForms.length === 0 ? (
                  <tr>
                    <td colSpan={7} className="py-8 text-center text-xs text-[#64748B]">
                      No Instant Forms found.
                    </td>
                  </tr>
                ) : (
                  filteredForms.map((f) => {
                    const st = formatFormStatus(f.status);
                    return (
                      <tr key={f.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-3 py-2.5 font-semibold text-[#172033]">{f.name}</td>
                        <td className="px-3 py-2.5 font-mono text-[11px] text-[#475569]">{f.page_id}</td>
                        <td className="px-3 py-2.5 text-[#475569]">
                          {advertiserNameMap.get(String(f.advertiser_id)) || f.advertiser_id}
                        </td>
                        <td className="px-3 py-2.5">
                          <span
                            className={`inline-block rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                              st.isEdited ? 'bg-amber-50 text-amber-700' : 'bg-emerald-50 text-[#059669]'
                            }`}
                          >
                            ● {st.label}
                          </span>
                        </td>
                        <td className="px-3 py-2.5 text-right font-semibold text-[#172033]">
                          {f.submissions_count ?? 0}
                        </td>
                        <td className="px-3 py-2.5 text-[#64748B]">
                          {f.last_synced_at ? new Date(f.last_synced_at).toLocaleString() : 'Never'}
                        </td>
                        <td className="px-3 py-2.5 text-right whitespace-nowrap">
                          <div className="inline-flex items-center gap-1.5">
                            <button
                              type="button"
                              onClick={() => void handleViewForm(f)}
                              className="rounded-md border border-[#E5EAF0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#172033] hover:bg-[#F8FAFC]"
                            >
                              View Form
                            </button>
                            <button
                              type="button"
                              onClick={() => {
                                setFormFilter(String(f.id));
                                setActiveTab('leads');
                              }}
                              className="rounded-md border border-[#E5EAF0] bg-white px-2.5 py-1 text-[11px] font-semibold text-[#172033] hover:bg-[#F8FAFC]"
                            >
                              View Leads
                            </button>
                            <button
                              type="button"
                              disabled={busy}
                              onClick={() => void handleSyncFormLeads(f.id)}
                              className="rounded-md bg-[#059669] px-2.5 py-1 text-[11px] font-semibold text-white hover:bg-emerald-700 disabled:opacity-50"
                            >
                              Sync Leads
                            </button>
                          </div>
                        </td>
                      </tr>
                    );
                  })
                )}
              </tbody>
            </table>
          </div>
        </div>
      )}

      {/* LEADS TAB */}
      {activeTab === 'leads' &&
        renderLeadFiltersAndTable('All Synchronized Leads', 'Search, filter, qualify, assign, and export TikTok leads.')}

      {/* SETTINGS & MONITORING TAB */}
      {activeTab === 'settings' && (
        <div className="space-y-4">
          <div className="rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs space-y-3">
            <div className="flex flex-wrap items-center justify-between gap-2">
              <div>
                <h3 className="text-sm font-bold text-[#172033]">API Permission & Diagnostics</h3>
                <p className="text-xs text-[#64748B]">
                  Live verification of TikTok Lead Management authorization and endpoint pipeline.
                </p>
              </div>
              <button
                type="button"
                disabled={loading || busy}
                onClick={() => void loadAll(true)}
                className="inline-flex h-8 items-center gap-1.5 rounded-lg bg-[#172033] px-3 text-xs font-semibold text-white hover:bg-slate-800 disabled:opacity-50"
              >
                <RefreshCw size={12} className={loading ? 'animate-spin' : ''} />
                <span>Diagnose API</span>
              </button>
            </div>

            {instantFormCap && (
              <div className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs space-y-1">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#172033]">{instantFormCap.feature}</span>
                  <span
                    className={`rounded-full px-2.5 py-0.5 text-[10px] font-semibold ${
                      instantFormCap.api_access === 'connected'
                        ? 'bg-emerald-50 text-[#059669]'
                        : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {String(instantFormCap.api_access || 'unknown').replaceAll('_', ' ')}
                  </span>
                </div>
                <div className="text-[#475569]">{instantFormCap.permission_status} · {instantFormCap.account_eligibility}</div>
                <div className="text-[#64748B]">{instantFormCap.api_message}</div>
              </div>
            )}

            {pipelineDiag && (
              <div className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-xs space-y-2">
                <div className="flex items-center justify-between">
                  <span className="font-semibold text-[#172033]">
                    Lead Pipeline Probe — Advertiser {pipelineDiag.advertiser_id || 'N/A'} (Role: {pipelineDiag.role || 'Unknown'})
                  </span>
                  <span
                    className={`rounded px-2 py-0.5 text-[10px] font-semibold ${
                      pipelineDiag.ok ? 'bg-emerald-50 text-[#059669]' : 'bg-amber-50 text-amber-700'
                    }`}
                  >
                    {pipelineDiag.ok ? 'OK' : 'Blockers Found'}
                  </span>
                </div>
                {Array.isArray(pipelineDiag.blockers) && pipelineDiag.blockers.length > 0 && (
                  <ul className="list-disc pl-4 text-red-600 space-y-0.5">
                    {pipelineDiag.blockers.map((b: string, i: number) => (
                      <li key={i}>{b}</li>
                    ))}
                  </ul>
                )}
                {Array.isArray(pipelineDiag.requests) && (
                  <div className="space-y-1 font-mono text-[11px]">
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

          {/* Synchronization History */}
          <div className="rounded-2xl border border-[#E5EAF0] bg-white p-4 shadow-xs space-y-3">
            <h3 className="text-sm font-bold text-[#172033]">Synchronization History</h3>
            <div className="overflow-x-auto rounded-xl border border-[#E5EAF0]">
              <table className="w-full text-left text-xs">
                <thead className="border-b border-[#E5EAF0] bg-[#F8FAFC] text-[10px] font-semibold uppercase text-[#64748B]">
                  <tr>
                    <th className="px-3 py-2">Type</th>
                    <th className="px-3 py-2">Status</th>
                    <th className="px-3 py-2 text-right">Fetched</th>
                    <th className="px-3 py-2 text-right">Created</th>
                    <th className="px-3 py-2 text-right">Duplicates</th>
                    <th className="px-3 py-2">Error Details</th>
                    <th className="px-3 py-2">Finished</th>
                  </tr>
                </thead>
                <tbody className="divide-y divide-[#E5EAF0]">
                  {(!dashboard?.sync_logs || dashboard.sync_logs.length === 0) ? (
                    <tr>
                      <td colSpan={7} className="py-6 text-center text-xs text-[#64748B]">
                        No synchronization runs recorded yet.
                      </td>
                    </tr>
                  ) : (
                    dashboard.sync_logs.map((log: any) => (
                      <tr key={log.id} className="hover:bg-[#F8FAFC]">
                        <td className="px-3 py-2 font-medium text-[#172033]">{log.sync_type}</td>
                        <td className="px-3 py-2">
                          <span
                            className={`rounded-full px-2 py-0.5 text-[10px] font-semibold ${
                              log.status === 'success' ? 'bg-emerald-50 text-[#059669]' : 'bg-red-50 text-red-600'
                            }`}
                          >
                            {log.status}
                          </span>
                        </td>
                        <td className="px-3 py-2 text-right">{log.fetched_count ?? 0}</td>
                        <td className="px-3 py-2 text-right font-semibold text-[#059669]">{log.created_count ?? 0}</td>
                        <td className="px-3 py-2 text-right">{log.duplicate_count ?? 0}</td>
                        <td className="px-3 py-2 text-red-600 max-w-xs truncate">{log.error_message || '—'}</td>
                        <td className="px-3 py-2 text-[#64748B]">
                          {log.finished_at ? new Date(log.finished_at).toLocaleString() : '—'}
                        </td>
                      </tr>
                    ))
                  )}
                </tbody>
              </table>
            </div>
          </div>
        </div>
      )}

      {/* Read-Only Form Fields Modal */}
      {viewingForm && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[85vh] w-full max-w-xl overflow-y-auto rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5EAF0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#172033]">{viewingForm.name}</h3>
                <p className="text-xs text-[#64748B]">
                  Form ID: <span className="font-mono">{viewingForm.page_id}</span> · Advertiser: {advertiserNameMap.get(String(viewingForm.advertiser_id)) || viewingForm.advertiser_id}
                </p>
              </div>
              <button
                type="button"
                onClick={() => setViewingForm(null)}
                className="rounded-md p-1 text-[#64748B] hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>
            <div className="mt-4 space-y-2 text-xs">
              <div className="font-semibold text-[#172033]">Form Questions / Fields (Read-Only)</div>
              {loadingFields ? (
                <div className="flex items-center py-4 text-[#64748B]">
                  <Loader2 size={14} className="mr-2 animate-spin" /> Loading fields from TikTok…
                </div>
              ) : formFields.length === 0 ? (
                <div className="rounded-lg border border-[#E5EAF0] bg-[#F8FAFC] p-3 text-[#64748B]">
                  No field definitions returned by TikTok for this form.
                </div>
              ) : (
                <div className="divide-y divide-[#E5EAF0] rounded-xl border border-[#E5EAF0]">
                  {formFields.map((fld: any, idx: number) => (
                    <div key={idx} className="flex items-center justify-between px-3 py-2">
                      <span className="font-medium text-[#172033]">{fld.field_name || fld.label || fld.name}</span>
                      <span className="rounded bg-slate-100 px-2 py-0.5 text-[10px] text-[#64748B]">
                        {fld.field_type || fld.type || 'text'}
                      </span>
                    </div>
                  ))}
                </div>
              )}
            </div>
          </div>
        </div>
      )}

      {/* Advertiser Details Modal */}
      {viewingAdvertiser && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-xl space-y-3 text-xs">
            <div className="flex items-start justify-between border-b border-[#E5EAF0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#172033]">{viewingAdvertiser.name}</h3>
                <p className="font-mono text-[11px] text-[#64748B]">{viewingAdvertiser.advertiser_id}</p>
              </div>
              <button
                type="button"
                onClick={() => setViewingAdvertiser(null)}
                className="rounded-md p-1 text-[#64748B] hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>
            <div className="grid grid-cols-2 gap-2">
              <div className="rounded-lg bg-[#F8FAFC] p-2.5">
                <div className="text-[10px] text-[#64748B]">Forms</div>
                <div className="font-bold text-[#172033]">{viewingAdvertiser.forms_count}</div>
              </div>
              <div className="rounded-lg bg-[#F8FAFC] p-2.5">
                <div className="text-[10px] text-[#64748B]">Synchronized Leads</div>
                <div className="font-bold text-[#172033]">{viewingAdvertiser.leads_count}</div>
              </div>
            </div>
            <div className="flex justify-end gap-2 pt-2">
              <button
                type="button"
                disabled={busy}
                onClick={() => {
                  const id = viewingAdvertiser.advertiser_id;
                  setViewingAdvertiser(null);
                  void handleSyncAll([id]);
                }}
                className="rounded-lg bg-[#059669] px-3 py-1.5 font-semibold text-white hover:bg-emerald-700"
              >
                Sync This Advertiser
              </button>
            </div>
          </div>
        </div>
      )}

      {/* Lead Details Modal */}
      {selectedLead && (
        <div className="fixed inset-0 z-50 flex items-center justify-center bg-slate-900/40 p-4">
          <div className="max-h-[90vh] w-full max-w-2xl overflow-y-auto rounded-2xl border border-[#E5EAF0] bg-white p-5 shadow-xl">
            <div className="flex items-start justify-between gap-3 border-b border-[#E5EAF0] pb-3">
              <div>
                <h3 className="text-base font-bold text-[#172033]">
                  {selectedLead.full_name || selectedLead.contact?.name || `Lead ${selectedLead.lead_id}`}
                </h3>
                <p className="text-xs text-[#64748B]">
                  TikTok Lead ID: <span className="font-mono">{selectedLead.lead_id}</span>
                </p>
              </div>
              <button
                type="button"
                onClick={() => setSelectedLead(null)}
                className="rounded-md p-1 text-[#64748B] hover:bg-slate-100"
              >
                <X size={16} />
              </button>
            </div>

            <div className="mt-4 grid grid-cols-1 gap-3 sm:grid-cols-2 text-xs">
              <div className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/60 p-3 space-y-1.5">
                <div className="font-semibold text-[#172033]">Contact & CRM Fields</div>
                <div>Phone: <span className="font-medium">{selectedLead.phone || selectedLead.contact?.phone || '—'}</span></div>
                <div>Email: <span className="font-medium">{selectedLead.email || selectedLead.contact?.email || '—'}</span></div>
                <div>Status: <span className="font-semibold capitalize">{selectedLead.lead_status || 'new'}</span></div>
                <div>Qualification Score: <span className="font-semibold">{selectedLead.ai_score ?? 0}/100</span></div>
                <div>Agent: <span className="font-medium">{selectedLead.assigned_user?.name || 'Unassigned'}</span></div>
              </div>
              <div className="rounded-xl border border-[#E5EAF0] bg-[#F8FAFC]/60 p-3 space-y-1.5">
                <div className="font-semibold text-[#172033]">TikTok Attribution</div>
                <div>Advertiser ID: <span className="font-mono">{selectedLead.platform_account_id || selectedLead.advertiser_id || '—'}</span></div>
                <div>Form: <span className="font-medium">{selectedLead.form?.name || selectedLead.form_name || '—'}</span></div>
                <div>Campaign: <span className="font-medium">{selectedLead.campaign_name || selectedLead.campaign_id || '—'}</span></div>
                <div>Ad Group: <span className="font-mono">{selectedLead.ad_group_id || '—'}</span></div>
                <div>Ad: <span className="font-medium">{selectedLead.ad_name || selectedLead.ad_id || '—'}</span></div>
              </div>
            </div>

            <div className="mt-3 rounded-xl border border-[#E5EAF0] p-3 text-xs">
              <div className="mb-2 font-semibold text-[#172033]">Retrieved Form Answers</div>
              {parseLeadFields(selectedLead).length === 0 ? (
                <div className="text-[#64748B]">No custom answers captured.</div>
              ) : (
                <div className="grid grid-cols-1 gap-2 sm:grid-cols-2">
                  {parseLeadFields(selectedLead).map((item, idx) => (
                    <div key={idx} className="rounded-lg bg-[#F8FAFC] px-2.5 py-1.5">
                      <div className="text-[10px] font-semibold uppercase text-[#64748B]">{item.label}</div>
                      <div className="font-medium text-[#172033]">{item.value}</div>
                    </div>
                  ))}
                </div>
              )}
            </div>

            <div className="mt-3">
              <button
                type="button"
                onClick={() => setShowRawPayload((v) => !v)}
                className="text-xs font-semibold text-[#059669] hover:underline"
              >
                {showRawPayload ? 'Hide Raw TikTok Payload' : 'Show Raw TikTok Payload'}
              </button>
              {showRawPayload && (
                <pre className="mt-2 max-h-48 overflow-auto rounded-xl bg-slate-900 p-3 font-mono text-[10px] text-slate-100">
                  {JSON.stringify(selectedLead.payload || {}, null, 2)}
                </pre>
              )}
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
