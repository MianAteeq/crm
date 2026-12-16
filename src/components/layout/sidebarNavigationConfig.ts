import type { LucideIcon } from 'lucide-react';
import {
  BarChart3,
  BriefcaseBusiness,
  Building2,
  CalendarDays,
  CircleDollarSign,
  Columns3,
  Compass,
  FileBarChart,
  FileText,
  FolderKanban,
  FormInput,
  Globe2,
  HardDrive,
  Inbox,
  Instagram,
  LayoutDashboard,
  Layers3,
  ListTodo,
  Mail,
  Megaphone,
  MessageSquare,
  PanelsTopLeft,
  Send,
  Settings2,
  Share2,
  ShieldCheck,
  Smartphone,
  Sparkles,
  Users,
  Workflow,
} from 'lucide-react';

export interface SidebarNavigationItem {
  id: string;
  label: string;
  icon: LucideIcon;
  route?: string;
  children?: SidebarNavigationItem[];
  requiredPermissions?: string[];
  requiredRoles?: string[];
  feature?: string;
  badge?: string | number;
}

export interface SidebarNavigationSection {
  id: string;
  label: string;
  items: SidebarNavigationItem[];
}

type Translate = (key: string, params?: any, fallback?: string) => string;

export const buildSidebarNavigation = (t: Translate, isRtl = false): SidebarNavigationSection[] => {
  const label = (english: string, arabic: string) => isRtl ? arabic : english;
  return [
  {
    id: 'main',
    label: t('app.dashboard.main_eb814b', undefined, 'Main'),
    items: [
      {
        id: 'dashboard',
        label: t('app.dashboard.dashboard_67b696', undefined, 'Dashboard'),
        icon: LayoutDashboard,
        route: '/dashboard',
      },
      {
        id: 'conversations',
        label: t('app.dashboard.conversations_1d432f', undefined, 'Conversations'),
        icon: MessageSquare,
        route: '/inbox',
      },
    ],
  },
  {
    id: 'crm-sales',
    label: label('CRM & Sales', 'إدارة العملاء والمبيعات'),
    items: [
      { id: 'sales-overview', label: label('Sales Overview', 'نظرة عامة على المبيعات'), icon: CircleDollarSign, route: '/sales' },
      { id: 'contacts', label: t('app.dashboard.contacts_b45064', undefined, 'Contacts'), icon: Users, route: '/contacts' },
      { id: 'companies', label: label('Companies', 'الشركات'), icon: Building2, route: '/sales/companies' },
      { id: 'opportunities', label: label('Opportunities', 'الفرص'), icon: Columns3, route: '/sales/opportunities' },
      { id: 'tasks', label: label('Tasks & Follow-up', 'المهام والمتابعة'), icon: ListTodo, route: '/sales/tasks' },
      { id: 'appointments', label: label('Appointments', 'المواعيد'), icon: CalendarDays, route: '/sales/appointments' },
    ],
  },
  {
    id: 'marketing',
    label: label('Marketing', 'التسويق'),
    items: [
      {
        id: 'campaigns',
        label: label('Campaigns', 'الحملات'),
        icon: Megaphone,
        route: '/email-campaigns',
        children: [
          { id: 'email-campaigns', label: label('Email Campaigns', 'حملات البريد الإلكتروني'), icon: Mail, route: '/email-campaigns' },
          { id: 'whatsapp-campaigns', label: label('WhatsApp Campaigns', 'حملات واتساب'), icon: Send, route: '/campaigns' },
        ],
      },
      {
        id: 'email-marketing',
        label: label('Email Marketing', 'التسويق عبر البريد الإلكتروني'),
        icon: Mail,
        route: '/email-templates',
        children: [
          { id: 'email-templates', label: label('Email Templates', 'قوالب البريد الإلكتروني'), icon: FileText, route: '/email-templates' },
          { id: 'sending-domains', label: label('Sending Domains', 'نطاقات الإرسال'), icon: Globe2, route: '/settings/email' },
        ],
      },
      {
        id: 'whatsapp-marketing',
        label: label('WhatsApp Marketing', 'التسويق عبر واتساب'),
        icon: Smartphone,
        route: '/templates',
        children: [
          { id: 'whatsapp-templates', label: label('WhatsApp Templates', 'قوالب واتساب'), icon: FileText, route: '/templates' },
          { id: 'whatsapp-numbers', label: label('WhatsApp Numbers', 'أرقام واتساب'), icon: Smartphone, route: '/whatsapp/connect' },
          { id: 'whatsapp-billing', label: label('Billing & Payments', 'الفوترة والمدفوعات'), icon: CircleDollarSign, route: '/whatsapp/billing' },
          { id: 'whatsapp-settings', label: label('WhatsApp Settings', 'إعدادات واتساب'), icon: Settings2, route: '/settings/whatsapp' },
        ],
      },
      {
        id: 'social-media',
        label: label('Social Media', 'وسائل التواصل الاجتماعي'),
        icon: Share2,
        route: '/social-planner',
        children: [
          { id: 'social-overview', label: label('Overview', 'نظرة عامة'), icon: PanelsTopLeft, route: '/social-planner' },
          { id: 'social-accounts', label: label('Social Accounts', 'حسابات التواصل'), icon: Instagram, route: '/social-planner/accounts' },
          { id: 'create-post', label: label('Create Post', 'إنشاء منشور'), icon: Send, route: '/social-planner/create' },
          { id: 'social-posts', label: label('Posts', 'المنشورات'), icon: FileText, route: '/social-planner/posts' },
          { id: 'content-calendar', label: label('Content Calendar', 'تقويم المحتوى'), icon: CalendarDays, route: '/social-planner/calendar' },
          { id: 'social-inbox', label: label('Social Inbox', 'صندوق التواصل'), icon: Inbox, route: '/social-planner/inbox' },
          { id: 'lead-ads', label: label('Lead Ads (FB & IG)', 'إعلانات العملاء المحتملين'), icon: FormInput, route: '/social-planner/lead-ads' },
        ],
      },
      {
        id: 'ai-marketing-agent',
        label: t('app.dashboard.ai_marketing_agent_d02ae6', undefined, 'AI Marketing Agent'),
        icon: Sparkles,
        route: '/email-campaigns/ai-agent',
      },
      {
        id: 'automation',
        label: t('app.dashboard.workflows_automation_daecf7', undefined, 'Workflows & Automation'),
        icon: Workflow,
        route: '/automation',
      },
    ],
  },
  {
    id: 'growth-content',
    label: label('Growth & Content', 'النمو والمحتوى'),
    items: [
      {
        id: 'business-scraper',
        label: t('app.dashboard.business_scraper_198a88', undefined, 'Business Scraper'),
        icon: Compass,
        route: '/scraper',
      },
      {
        id: 'page-form-builder',
        label: t('app.dashboard.page_builder_title', undefined, 'Page & Form Builder'),
        icon: Layers3,
        route: '/page-builder',
        children: [
          { id: 'builder-overview', label: label('Overview', 'نظرة عامة'), icon: PanelsTopLeft, route: '/page-builder' },
          { id: 'landing-pages', label: label('Landing Pages', 'صفحات الهبوط'), icon: FolderKanban, route: '/page-builder/pages' },
          { id: 'forms-surveys', label: label('Forms & Surveys', 'النماذج والاستبيانات'), icon: FormInput, route: '/page-builder/forms' },
          { id: 'submissions', label: label('Submissions', 'الردود المستلمة'), icon: Inbox, route: '/page-builder/submissions' },
        ],
      },
      { id: 'content-calendar', label: label('Content Calendar', 'تقويم المحتوى'), icon: CalendarDays, route: '/social-planner/calendar' },
      { id: 'media-storage', label: label('Media Storage', 'مكتبة الوسائط'), icon: HardDrive, route: '/media-library' },
    ],
  },
  {
    id: 'insights',
    label: label('Insights', 'الرؤى والتقارير'),
    items: [
      { id: 'analytics', label: label('Analytics', 'التحليلات'), icon: BarChart3, route: '/social-planner/analytics' },
      { id: 'advanced-reporting', label: label('Advanced Reporting', 'التقارير المتقدمة'), icon: FileBarChart, route: '/reporting' },
    ],
  },
  {
    id: 'administration',
    label: label('Administration', 'الإدارة'),
    items: [
      { id: 'crm-configuration', label: label('CRM Configuration', 'إعدادات إدارة العملاء'), icon: Settings2, route: '/sales/configuration' },
      {
        id: 'business-profile',
        label: t('app.dashboard.business_profile', undefined, 'Business Profile'),
        icon: BriefcaseBusiness,
        route: '/settings/business-profile',
      },
      { id: 'team-roles-audit', label: label('Team, Roles & Audit', 'الفريق والصلاحيات والتدقيق'), icon: ShieldCheck, route: '/settings/governance' },
      {
        id: 'admin-panel',
        label: label('Admin Panel', 'لوحة الإدارة'),
        icon: LayoutDashboard,
        route: '/admin',
        requiredRoles: ['superadmin'],
      },
    ],
  },
  ];
};

const exactRoutes = new Set([
  '/sales',
  '/social-planner',
  '/page-builder',
]);

export function isNavigationRouteActive(pathname: string, route?: string): boolean {
  if (!route) return false;
  if (route === '/reporting' && pathname.startsWith('/analytics/advanced')) return true;
  if (route === '/email-campaigns') {
    return pathname.startsWith('/email-campaigns')
      && !pathname.startsWith('/email-campaigns/ai-agent');
  }
  if (exactRoutes.has(route)) return pathname === route;
  return pathname === route || pathname.startsWith(`${route}/`);
}

export function itemContainsActiveRoute(item: SidebarNavigationItem, pathname: string): boolean {
  return isNavigationRouteActive(pathname, item.route)
    || Boolean(item.children?.some((child) => isNavigationRouteActive(pathname, child.route)));
}

