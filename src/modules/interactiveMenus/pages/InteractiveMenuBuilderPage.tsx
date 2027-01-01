import { useEffect, useMemo, useState } from 'react';
import {
  BarChart3,
  Copy,
  FolderKanban,
  GripVertical,
  ListTree,
  Plus,
  Power,
  RefreshCw,
  Save,
  Search,
  Send,
  Settings2,
  Sparkles,
  Trash2,
} from 'lucide-react';
import { interactiveMenuApi } from '../services/interactiveMenuApi';
import {
  InteractiveMenu,
  InteractiveMenuCategory,
  InteractiveMenuOption,
  MenuActionType,
  MenuAnalyticsData,
  MenuStatus,
  MenuType,
} from '../types/interactiveMenu';
import { WhatsAppMenuPreview } from '../components/WhatsAppMenuPreview';
import { toast } from '../../../components/ui/Toast';
import { useI18n } from '../../../i18n';

type TabKey = 'menus' | 'builder' | 'categories' | 'analytics' | 'settings';

const ACTION_OPTIONS: Array<{ value: MenuActionType; label: string }> = [
  { value: 'send_text', label: 'Send Text Message' },
  { value: 'open_submenu', label: 'Open Submenu' },
  { value: 'send_interactive_list', label: 'Send Interactive List' },
  { value: 'send_reply_buttons', label: 'Send Reply Buttons' },
  { value: 'assign_agent', label: 'Assign to Agent' },
  { value: 'transfer_to_human', label: 'Transfer to Human Support' },
  { value: 'add_customer_tag', label: 'Add Customer Tag' },
  { value: 'update_customer_field', label: 'Update Customer Field' },
  { value: 'create_lead', label: 'Create Lead' },
  { value: 'trigger_workflow', label: 'Trigger Existing CRM Workflow' },
  { value: 'end_conversation', label: 'End Conversation' },
];

const emptyOption = (idx: number): InteractiveMenuOption => ({
  option_id: `opt_${Date.now()}_${idx}`,
  title: '',
  description: '',
  action_type: 'send_text',
  action_configuration: { message: '' },
});

const createBlankMenu = (): InteractiveMenu => ({
  name: '',
  description: '',
  category_id: null,
  menu_type: 'list',
  welcome_message: '',
  header_text: '',
  body_text: 'How can we help you today?',
  footer_text: 'Reply by selecting an option below',
  button_label: 'View Options',
  trigger_keywords: ['menu', 'hi', 'hello'],
  is_default: false,
  status: 'draft',
  sections: [
    {
      title: 'Main Options',
      options: [emptyOption(1)],
    },
  ],
  buttons: [emptyOption(1)],
});

export default function InteractiveMenuBuilderPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  const [activeTab, setActiveTab] = useState<TabKey>('menus');
  const [menus, setMenus] = useState<InteractiveMenu[]>([]);
  const [categories, setCategories] = useState<InteractiveMenuCategory[]>([]);
  const [analytics, setAnalytics] = useState<MenuAnalyticsData | null>(null);
  const [loading, setLoading] = useState(true);
  const [saving, setSaving] = useState(false);

  const [search, setSearch] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | MenuStatus>('all');
  const [form, setForm] = useState<InteractiveMenu>(createBlankMenu());
  const [keywordsText, setKeywordsText] = useState('menu, hi, hello');
  const [dragInfo, setDragInfo] = useState<{ sIdx: number; oIdx: number } | null>(null);

  const [newCategoryName, setNewCategoryName] = useState('');
  const [newCategoryDesc, setNewCategoryDesc] = useState('');
  const [sessionTimeoutHours, setSessionTimeoutHours] = useState('24');

  const [aiPrompt, setAiPrompt] = useState('');
  const [aiLanguage, setAiLanguage] = useState<'auto' | 'en' | 'ar'>('auto');
  const [aiGenerating, setAiGenerating] = useState(false);

  const loadAll = async () => {
    try {
      setLoading(true);
      const [menusRes, catRes, anRes] = await Promise.all([
        interactiveMenuApi.list(),
        interactiveMenuApi.listCategories(),
        interactiveMenuApi.getAnalytics().catch(() => null),
      ]);
      if (menusRes?.success) setMenus(menusRes.data || []);
      if (catRes?.success) setCategories(catRes.data || []);
      if (anRes?.success) setAnalytics(anRes.data);
    } catch {
      toast.error(tr('Failed to load interactive menus', 'تعذر تحميل القوائم التفاعلية'));
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
  }, []);

  const filteredMenus = useMemo(() => {
    return menus.filter((m) => {
      if (statusFilter !== 'all' && m.status !== statusFilter) return false;
      if (search.trim()) {
        const q = search.trim().toLowerCase();
        return m.name.toLowerCase().includes(q) || (m.description || '').toLowerCase().includes(q);
      }
      return true;
    });
  }, [menus, statusFilter, search]);

  const startCreate = () => {
    const blank = createBlankMenu();
    setForm(blank);
    setKeywordsText(blank.trigger_keywords.join(', '));
    setActiveTab('builder');
  };

  const startEdit = (menu: InteractiveMenu) => {
    const normalized: InteractiveMenu = {
      ...menu,
      sections:
        menu.sections && menu.sections.length > 0
          ? menu.sections
          : [{ title: 'Main Options', options: [emptyOption(1)] }],
      buttons:
        menu.menu_type === 'buttons' && menu.options && menu.options.length > 0
          ? menu.options
          : menu.buttons && menu.buttons.length > 0
            ? menu.buttons
            : [emptyOption(1)],
      trigger_keywords: menu.trigger_keywords || [],
    };
    setForm(normalized);
    setKeywordsText((normalized.trigger_keywords || []).join(', '));
    setActiveTab('builder');
  };

  const handleSave = async (targetStatus: MenuStatus) => {
    if (!form.name.trim()) {
      toast.error(tr('Menu name is required', 'اسم القائمة مطلوب'));
      return;
    }
    if (!form.body_text.trim()) {
      toast.error(tr('Menu body text is required', 'نص الرسالة مطلوب'));
      return;
    }

    const keywords = keywordsText
      .split(',')
      .map((k) => k.trim())
      .filter(Boolean);

    const payload: Partial<InteractiveMenu> = {
      ...form,
      status: targetStatus,
      trigger_keywords: keywords,
      sections: form.menu_type === 'list' ? form.sections : [],
      buttons: form.menu_type === 'buttons' ? form.buttons : [],
    };

    try {
      setSaving(true);
      if (form.id) {
        await interactiveMenuApi.update(form.id, payload);
        toast.success(targetStatus === 'active' ? tr('Menu published!', 'تم نشر القائمة!') : tr('Draft saved!', 'تم حفظ المسودة!'));
      } else {
        await interactiveMenuApi.create(payload);
        toast.success(targetStatus === 'active' ? tr('Menu created & published!', 'تم إنشاء القائمة ونشرها!') : tr('Menu draft created!', 'تم إنشاء المسودة!'));
      }
      await loadAll();
      setActiveTab('menus');
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('Failed to save menu', 'تعذر حفظ القائمة'));
    } finally {
      setSaving(false);
    }
  };

  const handleDuplicate = async (id: number) => {
    try {
      await interactiveMenuApi.duplicate(id);
      toast.success(tr('Menu duplicated', 'تم نسخ القائمة'));
      await loadAll();
    } catch {
      toast.error(tr('Could not duplicate menu', 'تعذر نسخ القائمة'));
    }
  };

  const handleDelete = async (id: number) => {
    if (!window.confirm(tr('Delete this interactive menu?', 'هل تريد حذف هذه القائمة؟'))) return;
    try {
      await interactiveMenuApi.remove(id);
      toast.success(tr('Menu deleted', 'تم حذف القائمة'));
      await loadAll();
    } catch {
      toast.error(tr('Could not delete menu', 'تعذر حذف القائمة'));
    }
  };

  const handleToggleStatus = async (menu: InteractiveMenu) => {
    if (!menu.id) return;
    const next: MenuStatus = menu.status === 'active' ? 'inactive' : 'active';
    try {
      await interactiveMenuApi.toggleStatus(menu.id, next);
      toast.success(next === 'active' ? tr('Menu activated', 'تم تفعيل القائمة') : tr('Menu deactivated', 'تم إيقاف القائمة'));
      await loadAll();
    } catch {
      toast.error(tr('Failed to update status', 'تعذر تحديث الحالة'));
    }
  };

  const updateOption = (sIdx: number, oIdx: number, patch: Partial<InteractiveMenuOption>) => {
    setForm((prev) => {
      const nextSections = [...prev.sections];
      const opts = [...nextSections[sIdx].options];
      opts[oIdx] = { ...opts[oIdx], ...patch };
      nextSections[sIdx] = { ...nextSections[sIdx], options: opts };
      return { ...prev, sections: nextSections };
    });
  };

  const handleDropOption = (targetSIdx: number, targetOIdx: number) => {
    if (!dragInfo || dragInfo.sIdx !== targetSIdx || dragInfo.oIdx === targetOIdx) return;
    setForm((prev) => {
      const nextSections = [...prev.sections];
      const opts = [...nextSections[targetSIdx].options];
      const [moved] = opts.splice(dragInfo.oIdx, 1);
      opts.splice(targetOIdx, 0, moved);
      nextSections[targetSIdx] = { ...nextSections[targetSIdx], options: opts };
      return { ...prev, sections: nextSections };
    });
    setDragInfo(null);
  };

  const handleCreateCategory = async () => {
    if (!newCategoryName.trim()) return;
    try {
      await interactiveMenuApi.createCategory({ name: newCategoryName.trim(), description: newCategoryDesc.trim() || undefined });
      setNewCategoryName('');
      setNewCategoryDesc('');
      toast.success(tr('Category added', 'تمت إضافة التصنيف'));
      await loadAll();
    } catch {
      toast.error(tr('Failed to add category', 'تعذر إضافة التصنيف'));
    }
  };

  const handleGenerateWithAi = async () => {
    if (!aiPrompt.trim() || aiPrompt.trim().length < 5) {
      toast.error(tr('Please enter a prompt describing the menu you want.', 'يرجى إدخال وصف للقائمة المطلوبة.'));
      return;
    }
    try {
      setAiGenerating(true);
      const res = await interactiveMenuApi.generateWithAi({
        prompt: aiPrompt.trim(),
        menu_type: form.menu_type === 'buttons' ? 'buttons' : 'list',
        language: aiLanguage,
      });
      if (res.success && res.data) {
        const g = res.data;
        setForm((prev) => ({
          ...prev,
          name: g.name || prev.name,
          description: g.description || prev.description,
          menu_type: (g.menu_type as MenuType) || prev.menu_type,
          welcome_message: g.welcome_message ?? prev.welcome_message,
          header_text: g.header_text ?? prev.header_text,
          body_text: g.body_text || prev.body_text,
          footer_text: g.footer_text ?? prev.footer_text,
          button_label: g.button_label ?? prev.button_label,
          trigger_keywords: g.trigger_keywords || prev.trigger_keywords,
          sections: g.sections && g.sections.length > 0 ? g.sections : prev.sections,
          buttons: g.buttons && g.buttons.length > 0 ? g.buttons : prev.buttons,
        }));
        if (g.trigger_keywords && g.trigger_keywords.length > 0) {
          setKeywordsText(g.trigger_keywords.join(', '));
        }
        toast.success(tr('Menu generated with DeepSeek AI! Review and publish when ready.', 'تم إنشاء القائمة بالذكاء الاصطناعي! راجعها ثم انشرها.'));
      }
    } catch (err: any) {
      toast.error(err?.response?.data?.message || tr('AI menu generation failed', 'فشل إنشاء القائمة بالذكاء الاصطناعي'));
    } finally {
      setAiGenerating(false);
    }
  };

  const renderActionConfig = (
    opt: InteractiveMenuOption,
    onChange: (cfg: Record<string, any>) => void
  ) => {
    const cfg = opt.action_configuration || {};
    if (['open_submenu', 'send_interactive_list', 'send_reply_buttons'].includes(opt.action_type)) {
      return (
        <select
          value={cfg.target_menu_id || ''}
          onChange={(e) => onChange({ ...cfg, target_menu_id: Number(e.target.value) || undefined })}
          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
        >
          <option value="">{tr('Select target menu / submenu...', 'اختر القائمة الفرعية...')}</option>
          {menus
            .filter((m) => m.id !== form.id)
            .map((m) => (
              <option key={m.id} value={m.id}>
                {m.name} ({m.menu_type})
              </option>
            ))}
        </select>
      );
    }

    if (opt.action_type === 'add_customer_tag') {
      return (
        <input
          type="text"
          value={cfg.tag || ''}
          onChange={(e) => onChange({ ...cfg, tag: e.target.value })}
          placeholder="e.g. vip-inquiry"
          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
        />
      );
    }

    if (opt.action_type === 'update_customer_field') {
      return (
        <div className="grid grid-cols-2 gap-2">
          <select
            value={cfg.field || 'city'}
            onChange={(e) => onChange({ ...cfg, field: e.target.value })}
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
          >
            <option value="city">City</option>
            <option value="country">Country</option>
            <option value="email">Email</option>
            <option value="notes">Notes</option>
          </select>
          <input
            type="text"
            value={cfg.value || ''}
            onChange={(e) => onChange({ ...cfg, value: e.target.value })}
            placeholder="Field value"
            className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
          />
        </div>
      );
    }

    if (opt.action_type === 'trigger_workflow') {
      return (
        <input
          type="text"
          value={cfg.workflow_event || ''}
          onChange={(e) => onChange({ ...cfg, workflow_event: e.target.value })}
          placeholder="Workflow event (e.g. incoming_message)"
          className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
        />
      );
    }

    if (opt.action_type === 'assign_agent' || opt.action_type === 'transfer_to_human') {
      return (
        <div className="space-y-1.5">
          <input
            type="number"
            value={cfg.agent_id || ''}
            onChange={(e) => onChange({ ...cfg, agent_id: e.target.value ? Number(e.target.value) : undefined })}
            placeholder="Agent User ID (optional)"
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
          />
          <input
            type="text"
            value={cfg.message || ''}
            onChange={(e) => onChange({ ...cfg, message: e.target.value })}
            placeholder="Confirmation message..."
            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
          />
        </div>
      );
    }

    return (
      <textarea
        rows={2}
        value={cfg.message || ''}
        onChange={(e) => onChange({ ...cfg, message: e.target.value })}
        placeholder="Reply text (supports {{name}}, {{phone}}, {{email}})..."
        className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
      />
    );
  };

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div className="flex items-center gap-3">
          <div className="w-11 h-11 rounded-2xl bg-emerald-50 text-[#166534] flex items-center justify-center">
            <ListTree size={22} />
          </div>
          <div>
            <h1 className="text-xl sm:text-2xl font-black text-slate-900">
              {tr('WhatsApp Interactive Menu Builder', 'منشئ القوائم التفاعلية لواتساب')}
            </h1>
            <p className="text-xs sm:text-sm text-slate-500">
              {tr('Build native WhatsApp Cloud API list menus, reply buttons, submenus, and CRM actions.', 'أنشئ قوائم واتساب التفاعلية وأزرار الرد السريع وإجراءات CRM بدون برمجة.')}
            </p>
          </div>
        </div>
        <button
          type="button"
          onClick={startCreate}
          className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold cursor-pointer"
        >
          <Plus size={15} /> {tr('Create Menu', 'إنشاء قائمة')}
        </button>
      </div>

      {/* Navigation Tabs */}
      <div className="flex flex-wrap gap-2 bg-white p-2 rounded-2xl border border-slate-200">
        {([
          ['menus', tr('All Menus', 'كل القوائم'), ListTree],
          ['builder', form.id ? tr('Edit Menu', 'تعديل القائمة') : tr('Create Menu', 'إنشاء قائمة'), Plus],
          ['categories', tr('Menu Categories', 'تصنيفات القوائم'), FolderKanban],
          ['analytics', tr('Menu Analytics', 'تحليلات القوائم'), BarChart3],
          ['settings', tr('Menu Settings', 'إعدادات القوائم'), Settings2],
        ] as const).map(([key, label, Icon]) => (
          <button
            key={key}
            type="button"
            onClick={() => setActiveTab(key)}
            className={`inline-flex items-center gap-2 px-3.5 py-2 rounded-xl text-xs font-bold cursor-pointer transition-colors ${
              activeTab === key
                ? 'bg-[#166534] text-white'
                : 'text-slate-600 hover:bg-slate-100'
            }`}
          >
            <Icon size={14} /> {label}
          </button>
        ))}
      </div>

      {/* Tab 1: All Menus */}
      {activeTab === 'menus' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <div className="flex flex-col sm:flex-row gap-3 justify-between">
            <div className="relative flex-1 max-w-sm">
              <Search size={14} className="absolute left-3 top-1/2 -translate-y-1/2 text-slate-400" />
              <input
                type="text"
                value={search}
                onChange={(e) => setSearch(e.target.value)}
                placeholder={tr('Search menus...', 'بحث في القوائم...')}
                className="w-full pl-9 pr-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <select
              value={statusFilter}
              onChange={(e) => setStatusFilter(e.target.value as any)}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
            >
              <option value="all">{tr('All Statuses', 'كل الحالات')}</option>
              <option value="active">{tr('Active', 'نشط')}</option>
              <option value="draft">{tr('Draft', 'مسودة')}</option>
              <option value="inactive">{tr('Inactive', 'متوقف')}</option>
            </select>
          </div>

          {loading ? (
            <div className="p-10 flex justify-center">
              <RefreshCw size={20} className="animate-spin text-[#166534]" />
            </div>
          ) : filteredMenus.length === 0 ? (
            <div className="p-10 text-center text-xs text-slate-500">
              {tr('No interactive menus yet. Click "Create Menu" to build your first WhatsApp menu.', 'لا توجد قوائم تفاعلية بعد.')}
            </div>
          ) : (
            <div className="divide-y divide-slate-100">
              {filteredMenus.map((m) => (
                <div key={m.id} className="py-4 flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div className="space-y-1">
                    <div className="flex items-center gap-2 flex-wrap">
                      <span className="text-sm font-bold text-slate-900">{m.name}</span>
                      <span className="px-2 py-0.5 rounded-full text-[10px] font-bold uppercase bg-slate-100 text-slate-600">
                        {m.menu_type}
                      </span>
                      <span
                        className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                          m.status === 'active'
                            ? 'bg-emerald-50 text-[#166534]'
                            : m.status === 'draft'
                              ? 'bg-amber-50 text-amber-700'
                              : 'bg-slate-100 text-slate-500'
                        }`}
                      >
                        {m.status}
                      </span>
                      {m.is_default && (
                        <span className="px-2 py-0.5 rounded-full text-[10px] font-bold bg-sky-50 text-sky-700">
                          Default Welcome
                        </span>
                      )}
                    </div>
                    <p className="text-xs text-slate-500">{m.description || m.body_text}</p>
                  </div>
                  <div className="flex items-center gap-2 flex-wrap">
                    <button
                      type="button"
                      onClick={() => handleToggleStatus(m)}
                      className="inline-flex items-center gap-1 px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      <Power size={13} /> {m.status === 'active' ? tr('Deactivate', 'إيقاف') : tr('Activate', 'تفعيل')}
                    </button>
                    <button
                      type="button"
                      onClick={() => startEdit(m)}
                      className="px-3 py-1.5 rounded-lg border border-slate-200 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
                    >
                      {tr('Edit', 'تعديل')}
                    </button>
                    <button
                      type="button"
                      onClick={() => m.id && handleDuplicate(m.id)}
                      className="p-1.5 rounded-lg border border-slate-200 text-slate-600 hover:bg-slate-50 cursor-pointer"
                      title="Duplicate"
                    >
                      <Copy size={14} />
                    </button>
                    <button
                      type="button"
                      onClick={() => m.id && handleDelete(m.id)}
                      className="p-1.5 rounded-lg border border-rose-200 text-rose-600 hover:bg-rose-50 cursor-pointer"
                      title="Delete"
                    >
                      <Trash2 size={14} />
                    </button>
                  </div>
                </div>
              ))}
            </div>
          )}
        </div>
      )}

      {/* Tab 2: Create / Edit Menu + Live WhatsApp Preview */}
      {activeTab === 'builder' && (
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
          <div className="lg:col-span-7 bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
            {/* DeepSeek AI Menu Assistant */}
            <div className="p-4 rounded-2xl bg-gradient-to-br from-emerald-50/80 to-white border border-emerald-200 space-y-3">
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex items-center gap-2">
                  <div className="w-7 h-7 rounded-lg bg-[#166534] text-white flex items-center justify-center">
                    <Sparkles size={14} />
                  </div>
                  <div>
                    <div className="text-xs font-black text-slate-900">
                      {tr('AI Menu Assistant (DeepSeek)', 'مساعد إنشاء القوائم بالذكاء الاصطناعي (DeepSeek)')}
                    </div>
                    <div className="text-[11px] text-slate-500">
                      {tr('Describe your menu and DeepSeek will build sections, rows, and replies within WhatsApp limits.', 'صف القائمة المطلوبة وسيقوم DeepSeek ببناء الأقسام والخيارات والردود تلقائياً.')}
                    </div>
                  </div>
                </div>
                <select
                  value={aiLanguage}
                  onChange={(e) => setAiLanguage(e.target.value as 'auto' | 'en' | 'ar')}
                  className="px-2.5 py-1 text-xs rounded-lg border border-emerald-200 bg-white font-semibold"
                >
                  <option value="auto">{tr('Auto Language', 'لغة تلقائية')}</option>
                  <option value="en">English</option>
                  <option value="ar">العربية</option>
                </select>
              </div>
              <textarea
                rows={2}
                value={aiPrompt}
                onChange={(e) => setAiPrompt(e.target.value)}
                placeholder={tr(
                  'e.g. Create a dermatology clinic WhatsApp menu with Book Appointment, Our Services, Monthly Offers, Our Branches (Riyadh, Jeddah), and Transfer to Human Support.',
                  'مثال: أنشئ قائمة واتساب لعيادة تجميل تتضمن حجز موعد، خدماتنا، العروض الشهرية، فروعنا، والتحدث مع موظف.'
                )}
                className="w-full px-3 py-2 text-xs rounded-xl border border-emerald-200 bg-white focus:outline-none focus:ring-2 focus:ring-emerald-500/20"
              />
              <div className="flex items-center justify-between gap-2 flex-wrap">
                <div className="flex flex-wrap gap-1.5">
                  {[
                    'Clinic main menu with booking, services, offers & branches',
                    'E-commerce support menu with order status, returns & agent handover',
                  ].map((sample) => (
                    <button
                      key={sample}
                      type="button"
                      onClick={() => setAiPrompt(sample)}
                      className="px-2 py-1 rounded-lg bg-white border border-emerald-200 text-[10px] font-semibold text-emerald-800 hover:bg-emerald-50 cursor-pointer"
                    >
                      {sample}
                    </button>
                  ))}
                </div>
                <button
                  type="button"
                  disabled={aiGenerating}
                  onClick={handleGenerateWithAi}
                  className="inline-flex items-center gap-1.5 px-3.5 py-2 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold disabled:opacity-60 cursor-pointer"
                >
                  <Sparkles size={13} />
                  {aiGenerating ? tr('Generating...', 'جاري الإنشاء...') : tr('Generate with DeepSeek AI', 'إنشاء بالذكاء الاصطناعي')}
                </button>
              </div>
            </div>
            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('Menu Name', 'اسم القائمة')}</label>
                <input
                  type="text"
                  value={form.name}
                  onChange={(e) => setForm({ ...form, name: e.target.value })}
                  placeholder="e.g. Clinic Main Menu"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('Menu Type', 'نوع القائمة')}</label>
                <select
                  value={form.menu_type}
                  onChange={(e) => setForm({ ...form, menu_type: e.target.value as MenuType })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="list">Interactive List (up to 10 rows)</option>
                  <option value="buttons">Reply Buttons (up to 3 buttons)</option>
                  <option value="text">Text Response</option>
                </select>
              </div>
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('Category', 'التصنيف')}</label>
                <select
                  value={form.category_id || ''}
                  onChange={(e) => setForm({ ...form, category_id: e.target.value ? Number(e.target.value) : null })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200 bg-white"
                >
                  <option value="">{tr('None', 'بدون')}</option>
                  {categories.map((c) => (
                    <option key={c.id} value={c.id}>{c.name}</option>
                  ))}
                </select>
              </div>
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">{tr('Trigger Keywords (comma-separated)', 'كلمات التشغيل')}</label>
                <input
                  type="text"
                  value={keywordsText}
                  onChange={(e) => setKeywordsText(e.target.value)}
                  placeholder="menu, hi, help"
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">{tr('Welcome Message (optional)', 'رسالة الترحيب')}</label>
              <textarea
                rows={2}
                value={form.welcome_message || ''}
                onChange={(e) => setForm({ ...form, welcome_message: e.target.value })}
                placeholder="Welcome to our clinic. How can we help you?"
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label className="block text-xs font-bold text-slate-700 mb-1">
                  Header ({(form.header_text || '').length}/60)
                </label>
                <input
                  type="text"
                  maxLength={60}
                  value={form.header_text || ''}
                  onChange={(e) => setForm({ ...form, header_text: e.target.value })}
                  className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                />
              </div>
              {form.menu_type === 'list' && (
                <div>
                  <label className="block text-xs font-bold text-slate-700 mb-1">
                    List Button Label ({(form.button_label || '').length}/20)
                  </label>
                  <input
                    type="text"
                    maxLength={20}
                    value={form.button_label || ''}
                    onChange={(e) => setForm({ ...form, button_label: e.target.value })}
                    className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
                  />
                </div>
              )}
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Body Text ({form.body_text.length}/1024)
              </label>
              <textarea
                rows={3}
                maxLength={1024}
                value={form.body_text}
                onChange={(e) => setForm({ ...form, body_text: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                Footer ({(form.footer_text || '').length}/60)
              </label>
              <input
                type="text"
                maxLength={60}
                value={form.footer_text || ''}
                onChange={(e) => setForm({ ...form, footer_text: e.target.value })}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>

            <label className="flex items-center gap-2 text-xs font-semibold text-slate-700 cursor-pointer">
              <input
                type="checkbox"
                checked={form.is_default}
                onChange={(e) => setForm({ ...form, is_default: e.target.checked })}
                className="rounded border-slate-300"
              />
              {tr('Set as Default Welcome Menu for new conversations', 'تعيين كقائمة ترحيب افتراضية للمحادثات الجديدة')}
            </label>

            {/* List Sections & Options */}
            {form.menu_type === 'list' && (
              <div className="space-y-4 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Sections & Rows (Drag rows to reorder)
                  </h3>
                  <button
                    type="button"
                    onClick={() =>
                      setForm({
                        ...form,
                        sections: [...form.sections, { title: `Section ${form.sections.length + 1}`, options: [emptyOption(1)] }],
                      })
                    }
                    className="text-xs font-bold text-[#166534] hover:underline cursor-pointer"
                  >
                    + Add Section
                  </button>
                </div>

                {form.sections.map((sec, sIdx) => (
                  <div key={sIdx} className="p-4 rounded-xl border border-slate-200 bg-slate-50/50 space-y-3">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={24}
                        value={sec.title}
                        onChange={(e) => {
                          const next = [...form.sections];
                          next[sIdx] = { ...next[sIdx], title: e.target.value };
                          setForm({ ...form, sections: next });
                        }}
                        placeholder="Section title (max 24 chars)"
                        className="flex-1 px-3 py-1.5 text-xs font-bold rounded-lg border border-slate-200 bg-white"
                      />
                      <button
                        type="button"
                        onClick={() => {
                          const next = [...form.sections];
                          next[sIdx] = {
                            ...next[sIdx],
                            options: [...next[sIdx].options, emptyOption(next[sIdx].options.length + 1)],
                          };
                          setForm({ ...form, sections: next });
                        }}
                        className="px-2.5 py-1.5 rounded-lg bg-emerald-50 text-[#166534] text-xs font-bold cursor-pointer"
                      >
                        + Row
                      </button>
                    </div>

                    <div className="space-y-2.5">
                      {sec.options.map((opt, oIdx) => (
                        <div
                          key={opt.option_id + oIdx}
                          draggable
                          onDragStart={() => setDragInfo({ sIdx, oIdx })}
                          onDragOver={(e) => e.preventDefault()}
                          onDrop={() => handleDropOption(sIdx, oIdx)}
                          className="p-3 rounded-xl bg-white border border-slate-200 space-y-2"
                        >
                          <div className="flex items-center gap-2">
                            <GripVertical size={14} className="text-slate-400 cursor-grab shrink-0" />
                            <input
                              type="text"
                              maxLength={24}
                              value={opt.title}
                              onChange={(e) => updateOption(sIdx, oIdx, { title: e.target.value })}
                              placeholder="Row Title (max 24)"
                              className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                            />
                            <input
                              type="text"
                              value={opt.option_id}
                              onChange={(e) => updateOption(sIdx, oIdx, { option_id: e.target.value })}
                              placeholder="Unique ID"
                              className="w-32 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 font-mono"
                            />
                            <button
                              type="button"
                              onClick={() => {
                                const next = [...form.sections];
                                next[sIdx].options.splice(oIdx, 1);
                                setForm({ ...form, sections: next });
                              }}
                              className="p-1 text-rose-500 hover:bg-rose-50 rounded cursor-pointer"
                            >
                              <Trash2 size={13} />
                            </button>
                          </div>
                          <input
                            type="text"
                            maxLength={72}
                            value={opt.description || ''}
                            onChange={(e) => updateOption(sIdx, oIdx, { description: e.target.value })}
                            placeholder="Description (optional, max 72 chars)"
                            className="w-full px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                          />
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                            <select
                              value={opt.action_type}
                              onChange={(e) => updateOption(sIdx, oIdx, { action_type: e.target.value as MenuActionType })}
                              className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                            >
                              {ACTION_OPTIONS.map((a) => (
                                <option key={a.value} value={a.value}>{a.label}</option>
                              ))}
                            </select>
                            <div>
                              {renderActionConfig(opt, (cfg) => updateOption(sIdx, oIdx, { action_configuration: cfg }))}
                            </div>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                ))}
              </div>
            )}

            {/* Reply Buttons */}
            {form.menu_type === 'buttons' && (
              <div className="space-y-3 pt-2 border-t border-slate-100">
                <div className="flex items-center justify-between">
                  <h3 className="text-xs font-bold uppercase tracking-wider text-slate-700">
                    Reply Buttons (max 3)
                  </h3>
                  {(form.buttons || []).length < 3 && (
                    <button
                      type="button"
                      onClick={() =>
                        setForm({
                          ...form,
                          buttons: [...(form.buttons || []), emptyOption((form.buttons || []).length + 1)],
                        })
                      }
                      className="text-xs font-bold text-[#166534] hover:underline cursor-pointer"
                    >
                      + Add Button
                    </button>
                  )}
                </div>
                {(form.buttons || []).map((btn, bIdx) => (
                  <div key={bIdx} className="p-3 rounded-xl border border-slate-200 space-y-2">
                    <div className="flex items-center gap-2">
                      <input
                        type="text"
                        maxLength={20}
                        value={btn.title}
                        onChange={(e) => {
                          const next = [...(form.buttons || [])];
                          next[bIdx] = { ...next[bIdx], title: e.target.value };
                          setForm({ ...form, buttons: next });
                        }}
                        placeholder="Button Title (max 20)"
                        className="flex-1 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200"
                      />
                      <input
                        type="text"
                        value={btn.option_id}
                        onChange={(e) => {
                          const next = [...(form.buttons || [])];
                          next[bIdx] = { ...next[bIdx], option_id: e.target.value };
                          setForm({ ...form, buttons: next });
                        }}
                        placeholder="Button ID"
                        className="w-32 px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 font-mono"
                      />
                    </div>
                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-2">
                      <select
                        value={btn.action_type}
                        onChange={(e) => {
                          const next = [...(form.buttons || [])];
                          next[bIdx] = { ...next[bIdx], action_type: e.target.value as MenuActionType };
                          setForm({ ...form, buttons: next });
                        }}
                        className="px-2.5 py-1.5 text-xs rounded-lg border border-slate-200 bg-white"
                      >
                        {ACTION_OPTIONS.map((a) => (
                          <option key={a.value} value={a.value}>{a.label}</option>
                        ))}
                      </select>
                      <div>
                        {renderActionConfig(btn, (cfg) => {
                          const next = [...(form.buttons || [])];
                          next[bIdx] = { ...next[bIdx], action_configuration: cfg };
                          setForm({ ...form, buttons: next });
                        })}
                      </div>
                    </div>
                  </div>
                ))}
              </div>
            )}

            <div className="flex items-center justify-end gap-3 pt-4 border-t border-slate-100">
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('draft')}
                className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-slate-200 text-xs font-bold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                <Save size={14} /> {tr('Save Draft', 'حفظ كمسودة')}
              </button>
              <button
                type="button"
                disabled={saving}
                onClick={() => handleSave('active')}
                className="inline-flex items-center gap-1.5 px-5 py-2.5 rounded-xl bg-[#166534] hover:bg-[#14532d] text-white text-xs font-bold cursor-pointer"
              >
                <Send size={14} /> {saving ? tr('Saving...', 'جاري الحفظ...') : tr('Publish Menu', 'نشر القائمة')}
              </button>
            </div>
          </div>

          <div className="lg:col-span-5 lg:sticky lg:top-6 space-y-3">
            <div className="bg-white rounded-2xl border border-slate-200 p-5 space-y-3">
              <h3 className="text-xs font-bold uppercase tracking-wider text-slate-500 text-center">
                {tr('Live WhatsApp Preview', 'معاينة واتساب المباشرة')}
              </h3>
              <WhatsAppMenuPreview menu={form} />
            </div>
          </div>
        </div>
      )}

      {/* Tab 3: Menu Categories */}
      {activeTab === 'categories' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-5">
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-3">
            <input
              type="text"
              value={newCategoryName}
              onChange={(e) => setNewCategoryName(e.target.value)}
              placeholder={tr('Category name', 'اسم التصنيف')}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <input
              type="text"
              value={newCategoryDesc}
              onChange={(e) => setNewCategoryDesc(e.target.value)}
              placeholder={tr('Description (optional)', 'الوصف')}
              className="px-3 py-2 text-xs rounded-xl border border-slate-200"
            />
            <button
              type="button"
              onClick={handleCreateCategory}
              className="px-4 py-2 rounded-xl bg-[#166534] text-white text-xs font-bold cursor-pointer"
            >
              {tr('Add Category', 'إضافة تصنيف')}
            </button>
          </div>
          <div className="divide-y divide-slate-100">
            {categories.map((c) => (
              <div key={c.id} className="py-3 flex items-center justify-between">
                <div>
                  <div className="text-xs font-bold text-slate-900">{c.name}</div>
                  {c.description && <div className="text-[11px] text-slate-500">{c.description}</div>}
                </div>
                <button
                  type="button"
                  onClick={async () => {
                    await interactiveMenuApi.deleteCategory(c.id);
                    await loadAll();
                  }}
                  className="p-1.5 text-rose-500 hover:bg-rose-50 rounded-lg cursor-pointer"
                >
                  <Trash2 size={14} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* Tab 4: Menu Analytics */}
      {activeTab === 'analytics' && (
        <div className="space-y-5">
          <div className="grid grid-cols-2 lg:grid-cols-6 gap-4">
            {[
              ['Total Interactions', analytics?.kpis.total_interactions ?? 0],
              ['Unique Customers', analytics?.kpis.unique_customers ?? 0],
              ['Submenu Navigations', analytics?.kpis.submenu_navigations ?? 0],
              ['Completed', analytics?.kpis.completed_interactions ?? 0],
              ['Human Handovers', analytics?.kpis.human_handovers ?? 0],
              ['Failed Deliveries', analytics?.kpis.failed_deliveries ?? 0],
            ].map(([label, val]) => (
              <div key={String(label)} className="bg-white p-4 rounded-2xl border border-slate-200">
                <div className="text-[11px] font-semibold text-slate-500">{label}</div>
                <div className="text-xl font-black text-slate-900 mt-1">{val}</div>
              </div>
            ))}
          </div>

          <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-3">
            <h3 className="text-sm font-bold text-slate-900">{tr('Recent Menu Executions', 'سجل التفاعلات الأخيرة')}</h3>
            <div className="divide-y divide-slate-100 text-xs">
              {(analytics?.recent_logs || []).map((log) => (
                <div key={log.id} className="py-2.5 flex items-center justify-between gap-2">
                  <div>
                    <span className="font-bold text-slate-800">{log.menu?.name || 'Menu'}</span>
                    {' · '}
                    <span className="font-mono text-slate-600">{log.selected_option_id || log.action_type}</span>
                    {log.contact?.phone && <span className="text-slate-400"> ({log.contact.phone})</span>}
                  </div>
                  <span className={`px-2 py-0.5 rounded-full text-[10px] font-bold uppercase ${
                    log.execution_status === 'success' ? 'bg-emerald-50 text-[#166534]' : 'bg-rose-50 text-rose-600'
                  }`}>
                    {log.execution_status}
                  </span>
                </div>
              ))}
            </div>
          </div>
        </div>
      )}

      {/* Tab 5: Menu Settings */}
      {activeTab === 'settings' && (
        <div className="bg-white rounded-2xl border border-slate-200 p-6 space-y-4">
          <h3 className="text-sm font-bold text-slate-900">{tr('Interactive Menu Settings', 'إعدادات القوائم التفاعلية')}</h3>
          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label className="block text-xs font-bold text-slate-700 mb-1">
                {tr('Session Expiry Window (Hours)', 'مدة صلاحية الجلسة (بالساعات)')}
              </label>
              <input
                type="number"
                value={sessionTimeoutHours}
                onChange={(e) => setSessionTimeoutHours(e.target.value)}
                className="w-full px-3 py-2 text-xs rounded-xl border border-slate-200"
              />
            </div>
            <div className="p-4 rounded-xl bg-slate-50 border border-slate-200 text-xs text-slate-600 space-y-1">
              <div className="font-bold text-slate-800">WhatsApp Cloud API Limits Enforced</div>
              <div>Header: 60 chars · Body: 1024 chars · Footer: 60 chars</div>
              <div>List Button: 20 chars · Max 10 sections / 10 rows total · Reply Buttons: max 3</div>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
