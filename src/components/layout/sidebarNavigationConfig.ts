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
  Layers,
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
  ShoppingBag,
  ShoppingCart,
  Smartphone,
  Sparkles,
  Store,
  Users,
  Workflow,
  CreditCard,
  History,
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
    label: label('Customers and sales', 'العملاء والمبيعات'),
    items: [
      { id: 'sales-overview', label: label('Sales overview', 'ملخص المبيعات'), icon: CircleDollarSign, route: '/sales' },
      { id: 'contacts', label: t('app.dashboard.contacts_b45064', undefined, 'Contacts'), icon: Users, route: '/contacts' },
      { id: 'companies', label: label('Companies', 'الشركات'), icon: Building2, route: '/sales/companies' },
      { id: 'opportunities', label: label('Opportunities', 'فرص البيع'), icon: Columns3, route: '/sales/opportunities' },
      { id: 'tasks', label: label('Tasks', 'المهام'), icon: ListTodo, route: '/sales/tasks' },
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
          { id: 'email-campaigns', label: label('Email campaigns', 'حملات البريد الإلكتروني'), icon: Mail, route: '/email-campaigns' },
          { id: 'whatsapp-campaigns', label: label('WhatsApp campaigns', 'حملات واتساب'), icon: Send, route: '/campaigns' },
        ],
      },
      {
        id: 'email-marketing',
        label: label('Email', 'البريد الإلكتروني'),
        icon: Mail,
        route: '/email-templates',
        children: [
          { id: 'email-templates', label: label('Email templates', 'قوالب البريد الإلكتروني'), icon: FileText, route: '/email-templates' },
          { id: 'sending-domains', label: label('Sending domains', 'نطاقات الإرسال'), icon: Globe2, route: '/settings/email' },
        ],
      },
      {
        id: 'whatsapp-marketing',
        label: label('WhatsApp', 'واتساب'),
        icon: Smartphone,
        route: '/templates',
        children: [
          { id: 'whatsapp-templates', label: label('WhatsApp templates', 'قوالب واتساب'), icon: FileText, route: '/templates' },
          { id: 'whatsapp-interactive-menus', label: label('Interactive Menu Builder', 'منشئ القوائم التفاعلية'), icon: Layers, route: '/whatsapp/menus' },
          { id: 'whatsapp-numbers', label: label('WhatsApp numbers', 'أرقام واتساب'), icon: Smartphone, route: '/whatsapp/connect' },
          { id: 'whatsapp-billing', label: label('WhatsApp billing and payment methods on Meta', 'فوترة واتساب وطرق الدفع في Meta'), icon: CircleDollarSign, route: '/whatsapp/billing' },
          { id: 'whatsapp-settings', label: label('WhatsApp settings', 'إعدادات واتساب'), icon: Settings2, route: '/settings/whatsapp' },
        ],
      },
      {
        id: 'social-media',
        label: label('Social media', 'وسائل التواصل الاجتماعي'),
        icon: Share2,
        route: '/social-planner',
        children: [
          { id: 'social-overview', label: label('Overview', 'نظرة عامة'), icon: PanelsTopLeft, route: '/social-planner' },
          { id: 'social-accounts', label: label('Social media accounts', 'حسابات التواصل الاجتماعي'), icon: Instagram, route: '/social-planner/accounts' },
          { id: 'create-post', label: label('Create post', 'إنشاء منشور'), icon: Send, route: '/social-planner/create' },
          { id: 'social-posts', label: label('Posts', 'المنشورات'), icon: FileText, route: '/social-planner/posts' },
          { id: 'content-calendar', label: label('Content calendar', 'تقويم المحتوى'), icon: CalendarDays, route: '/social-planner/calendar' },
          { id: 'lead-ads', label: label('Ad forms', 'نماذج الإعلانات'), icon: FormInput, route: '/social-planner/lead-ads' },
        ],
      },
      {
        id: 'ecommerce-integrations',
        label: label('E-commerce', 'التجارة الإلكترونية'),
        icon: Store,
        route: '/integrations/ecommerce',
        children: [
          { id: 'ecommerce-overview', label: label('Overview', 'نظرة عامة'), icon: PanelsTopLeft, route: '/integrations/ecommerce' },
          { id: 'ecommerce-stores', label: label('Connected Stores', 'المتاجر المرتبطة'), icon: Store, route: '/integrations/ecommerce/stores' },
          { id: 'ecommerce-customers', label: label('Customers', 'العملاء'), icon: Users, route: '/integrations/ecommerce/customers' },
          { id: 'ecommerce-orders', label: label('Orders', 'الطلبات'), icon: ShoppingBag, route: '/integrations/ecommerce/orders' },
          { id: 'ecommerce-payments', label: label('Payments', 'المدفوعات'), icon: CreditCard, route: '/integrations/ecommerce/payments' },
          { id: 'ecommerce-carts', label: label('Abandoned Carts', 'السلات المتروكة'), icon: ShoppingCart, route: '/integrations/ecommerce/abandoned-carts' },
          { id: 'ecommerce-automation', label: label('Automation', 'الأتمتة'), icon: Workflow, route: '/integrations/ecommerce/automation' },
          { id: 'ecommerce-sync-history', label: label('Sync History', 'سجل المزامنة'), icon: History, route: '/integrations/ecommerce/sync-history' },
          { id: 'ecommerce-settings', label: label('Settings', 'الإعدادات'), icon: Settings2, route: '/integrations/ecommerce/settings' },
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
    label: label('Content', 'المحتوى'),
    items: [
      {
        id: 'business-scraper',
        label: t('app.dashboard.business_scraper_198a88', undefined, 'Business search'),
        icon: Compass,
        route: '/scraper',
      },
      {
        id: 'page-form-builder',
        label: label('Page and form builder', 'منشئ الصفحات والنماذج'),
        icon: Layers3,
        route: '/page-builder',
        children: [
          { id: 'builder-overview', label: label('Overview', 'نظرة عامة'), icon: PanelsTopLeft, route: '/page-builder' },
          { id: 'landing-pages', label: label('Landing pages', 'صفحات الهبوط'), icon: FolderKanban, route: '/page-builder/pages' },
          { id: 'forms-surveys', label: label('Forms & surveys', 'النماذج والاستبيانات'), icon: FormInput, route: '/page-builder/forms' },
          { id: 'submissions', label: label('Form and survey submissions', 'ردود النماذج والاستبيانات'), icon: Inbox, route: '/page-builder/submissions' },
        ],
      },
      { id: 'content-calendar', label: label('Content calendar', 'تقويم المحتوى'), icon: CalendarDays, route: '/social-planner/calendar' },
      { id: 'media-storage', label: label('Media library', 'مكتبة الوسائط'), icon: HardDrive, route: '/media-library' },
    ],
  },
  {
    id: 'insights',
    label: label('Reports', 'التقارير'),
    items: [
      { id: 'analytics', label: label('Social media analytics', 'تحليلات التواصل الاجتماعي'), icon: BarChart3, route: '/social-planner/analytics' },
      { id: 'advanced-reporting', label: label('Advanced reports', 'التقارير المتقدمة'), icon: FileBarChart, route: '/reporting' },
    ],
  },
  {
    id: 'administration',
    label: label('Settings', 'الإعدادات'),
    items: [
      { id: 'crm-configuration', label: label('CRM settings', 'إعدادات إدارة علاقات العملاء'), icon: Settings2, route: '/sales/configuration' },
      {
        id: 'business-profile',
        label: label('Business profile', 'ملف المنشأة'),
        icon: BriefcaseBusiness,
        route: '/settings/business-profile',
      },
      { id: 'team-roles-audit', label: label('Workspace management', 'إدارة مساحة العمل'), icon: ShieldCheck, route: '/settings/governance' },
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
  '/integrations/ecommerce',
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

