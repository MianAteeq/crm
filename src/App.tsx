import { useEffect } from 'react';
import { BrowserRouter as Router, Routes, Route, Navigate, useLocation } from 'react-router-dom';
import { QueryClient, QueryClientProvider } from '@tanstack/react-query';
import { useBrandingStore } from './store/brandingStore';
import { Layout } from './components/layout/DashboardLayout';
import Dashboard from './pages/Dashboard';
import CampaignsPage from './pages/campaigns/CampaignsPage';
import CampaignBuilderPage from './pages/campaigns/CampaignBuilderPage';
import CampaignDetailPage from './pages/campaigns/CampaignDetailPage';
import InboxPage from './pages/inbox/InboxPage';
import Contacts from './pages/Contacts';
import ContactEditorPage from './pages/contacts/ContactEditorPage';
import TemplatesPage from './pages/whatsapp/TemplatesPage';
import TemplateBuilderPage from './pages/whatsapp/TemplateBuilderPage';
import WhatsAppSettingsPage from './pages/settings/WhatsAppSettingsPage';
import BusinessScraperPage from './pages/scraper/BusinessScraperPage';
import EmailCampaignsPage from './pages/campaigns/EmailCampaignsPage';
import EmailCampaignBuilderPage from './pages/campaigns/EmailCampaignBuilderPage';
import EmailCampaignReportPage from './pages/campaigns/EmailCampaignReportPage';
import EmailTemplatesPage from './pages/campaigns/EmailTemplatesPage';
import EmailSettingsPage from './pages/settings/EmailSettingsPage';
import BusinessProfilePage from './pages/settings/BusinessProfilePage';
import WorkspaceGovernancePage from './pages/settings/WorkspaceGovernancePage';
import AiMarketingAgentPage from './pages/campaigns/AiMarketingAgentPage';

// Public Pages
import LandingPage from './pages/public/LandingPage';
import FeaturesPage from './pages/public/FeaturesPage';
import SolutionsPage from './pages/public/SolutionsPage';
import PricingPage from './pages/public/PricingPage';
import IntegrationsPage from './pages/public/IntegrationsPage';
import ResourcesPage from './pages/public/ResourcesPage';
import ContactPage from './pages/public/ContactPage';
import { 
  WhatsAppCampaignsPage, RetargetingPage, AutomationPage, SocialMediaPage, 
  LeadFormsPage, AIResponsesPage, PageBuilderPage, MediaStoragePage,
  WhatsAppAnalyticsPage
} from './pages/public/ServicePages';

// Auth Pages
import LoginPage from './pages/auth/LoginPage';
import SignupPage from './pages/auth/SignupPage';
import OnboardingPage from './pages/auth/OnboardingPage';
import ProtectedRoute from './components/auth/ProtectedRoute';
import {
  AccountDataDeletionPage,
  LocalizedLegalRedirect,
  PrivacyPage,
  SubprocessorsPage,
  SupportPage,
  TermsPage,
} from './pages/public/LegalPages';

// New Enhanced Pages
import WhatsAppConnectPage from './pages/whatsapp/WhatsAppConnectPage';
import WhatsAppBillingPage from './pages/whatsapp/WhatsAppBillingPage';
import InboxPageEnhanced from './pages/inbox/InboxPageEnhanced';

// Toast Notifications
import { ToastContainer } from './components/ui/Toast';

// Chatbot Widget
import ChatbotWidget from './components/public/ChatbotWidget';

// Admin Pages & Layout
import AdminLayout from './components/layout/AdminLayout';
import AdminDashboard from './pages/admin/AdminDashboard';
import AdminTenants from './pages/admin/AdminTenants';
import AdminUsers from './pages/admin/AdminUsers';
import AdminPlans from './pages/admin/AdminPlans';
import AdminSettings from './pages/admin/AdminSettings';
import AdminSendingDomains from './pages/admin/AdminSendingDomains';

// E-commerce Integration Module
import EcommerceOverviewPage from './modules/ecommerce/pages/EcommerceOverviewPage';
import ConnectedStoresPage from './modules/ecommerce/pages/ConnectedStoresPage';
import EcommerceCustomersPage from './modules/ecommerce/pages/EcommerceCustomersPage';
import EcommerceOrdersPage from './modules/ecommerce/pages/EcommerceOrdersPage';
import EcommercePaymentsPage from './modules/ecommerce/pages/EcommercePaymentsPage';
import EcommerceAbandonedCartsPage from './modules/ecommerce/pages/EcommerceAbandonedCartsPage';
import EcommerceAutomationPage from './modules/ecommerce/pages/EcommerceAutomationPage';
import EcommerceSyncHistoryPage from './modules/ecommerce/pages/EcommerceSyncHistoryPage';
import EcommerceSettingsPage from './modules/ecommerce/pages/EcommerceSettingsPage';
import AdminEcommercePage from './modules/ecommerce/pages/AdminEcommercePage';
import InteractiveMenuBuilderPage from './modules/interactiveMenus/pages/InteractiveMenuBuilderPage';

// Automation Pages & Layout
import AutomationLayout from './pages/automation/AutomationLayout';
import AutomationDashboard from './pages/automation/AutomationDashboard';
import WorkflowsPage from './pages/automation/WorkflowsPage';
import ExecutionsPage from './pages/automation/ExecutionsPage';
import WorkflowBuilderPage from './pages/automation/WorkflowBuilderPage';
import AutomationTemplatesPage from './pages/automation/AutomationTemplatesPage';
import AutomationSettingsPage from './pages/automation/AutomationSettingsPage';

// Page & Form Builder Pages
import PageBuilderDashboard from './pages/pageBuilder/PageBuilderDashboard';
import LandingPagesListPage from './pages/pageBuilder/LandingPagesListPage';
import LandingPageEditor from './pages/pageBuilder/LandingPageEditor';
import FormsListPage from './pages/pageBuilder/FormsListPage';
import FormEditorPage from './pages/pageBuilder/FormEditorPage';
import SubmissionsListPage from './pages/pageBuilder/SubmissionsListPage';
import PublicPageView from './pages/pageBuilder/PublicPageView';
import PublicFormView from './pages/pageBuilder/PublicFormView';

// Social Media Planner Pages
import SocialOverviewPage from './pages/social/SocialOverviewPage';
import SocialCalendarPage from './pages/social/SocialCalendarPage';
import SocialCreatePostPage from './pages/social/SocialCreatePostPage';
import SocialAccountsPage from './pages/social/SocialAccountsPage';
import SocialInboxPage from './pages/social/SocialInboxPage';
import SocialAnalyticsPage from './pages/social/SocialAnalyticsPage';
import SocialLeadAdsPage from './pages/social/SocialLeadAdsPage';
import SocialPostsPage from './pages/social/SocialPostsPage';
import MediaLibraryPage from './pages/media/MediaLibraryPage';
import AdvancedReportingPage from './pages/reporting/AdvancedReportingPage';
import SalesWorkspacePage from './pages/sales/SalesWorkspacePage';

const queryClient = new QueryClient({
  defaultOptions: {
    queries: {
      refetchOnWindowFocus: false,
      retry: 1,
    },
  },
});

// Show chatbot only on public-facing pages
function PublicChatbot() {
  const { pathname } = useLocation();
  const isPublicPage = !pathname.startsWith('/dashboard') && 
                       !pathname.startsWith('/inbox') && 
                       !pathname.startsWith('/campaigns') && 
                       !pathname.startsWith('/contacts') && 
                       !pathname.startsWith('/sales') &&
                       !pathname.startsWith('/templates') && 
                       !pathname.startsWith('/settings') && 
                       !pathname.startsWith('/whatsapp') && 
                       !pathname.startsWith('/automation') && 
                       !pathname.startsWith('/social-planner') && !pathname.startsWith('/media-library') && !pathname.startsWith('/reporting') && 
                       !pathname.startsWith('/integrations/ecommerce') &&
                       !pathname.startsWith('/page-builder') && 
                       !pathname.startsWith('/p/') && 
                       !pathname.startsWith('/f/') && 
                       !pathname.startsWith('/scraper') && 
                       !pathname.startsWith('/admin') && 
                       !pathname.startsWith('/onboarding');
  if (!isPublicPage) return null;
  return <ChatbotWidget />;
}

export default function App() {
  const loadBranding = useBrandingStore((state) => state.loadBranding);

  useEffect(() => {
    loadBranding();
  }, [loadBranding]);

  return (
    <QueryClientProvider client={queryClient}>
      <Router>
      <Routes>
        <Route path="/" element={<LandingPage />} />
        <Route path="/features" element={<FeaturesPage />} />
        <Route path="/services" element={<FeaturesPage />} />
        <Route path="/solutions" element={<SolutionsPage />} />
        <Route path="/pricing" element={<PricingPage />} />
        <Route path="/integrations" element={<IntegrationsPage />} />
        <Route path="/resources" element={<ResourcesPage />} />
        <Route path="/contact" element={<ContactPage />} />
        <Route path="/services/whatsapp-campaigns" element={<WhatsAppCampaignsPage />} />
        <Route path="/services/retargeting" element={<RetargetingPage />} />
        <Route path="/services/crm" element={<RetargetingPage />} />
        <Route path="/services/automation" element={<AutomationPage />} />
        <Route path="/services/social-media" element={<SocialMediaPage />} />
        <Route path="/services/lead-forms" element={<LeadFormsPage />} />
        <Route path="/services/ai-responses" element={<AIResponsesPage />} />
        <Route path="/services/page-builder" element={<PageBuilderPage />} />
        <Route path="/services/flow-builder" element={<AutomationPage />} />
        <Route path="/services/team-inbox" element={<RetargetingPage />} />
        <Route path="/services/media-storage" element={<MediaStoragePage />} />
        <Route path="/services/analytics" element={<WhatsAppAnalyticsPage />} />
        <Route path="/login" element={<LoginPage />} />
        <Route path="/signup" element={<SignupPage />} />
        <Route path="/privacy" element={<PrivacyPage />} />
        <Route path="/terms" element={<TermsPage />} />
        <Route path="/support" element={<SupportPage />} />
        <Route path="/account-data-deletion" element={<AccountDataDeletionPage />} />
        <Route path="/subprocessors" element={<SubprocessorsPage />} />
        <Route path="/en/privacy" element={<LocalizedLegalRedirect locale="en" slug="privacy" />} />
        <Route path="/en/terms" element={<LocalizedLegalRedirect locale="en" slug="terms" />} />
        <Route path="/en/support" element={<LocalizedLegalRedirect locale="en" slug="support" />} />
        <Route path="/en/account-data-deletion" element={<LocalizedLegalRedirect locale="en" slug="account-data-deletion" />} />
        <Route path="/en/subprocessors" element={<LocalizedLegalRedirect locale="en" slug="subprocessors" />} />
        <Route path="/ar/privacy" element={<LocalizedLegalRedirect locale="ar-SA" slug="privacy" />} />
        <Route path="/ar/terms" element={<LocalizedLegalRedirect locale="ar-SA" slug="terms" />} />
        <Route path="/ar/support" element={<LocalizedLegalRedirect locale="ar-SA" slug="support" />} />
        <Route path="/ar/account-data-deletion" element={<LocalizedLegalRedirect locale="ar-SA" slug="account-data-deletion" />} />
        <Route path="/ar/subprocessors" element={<LocalizedLegalRedirect locale="ar-SA" slug="subprocessors" />} />
        {/* Public Standalone Landing Page & Form Routes */}
        <Route path="/p/:slug" element={<PublicPageView />} />
        <Route path="/f/:slug" element={<PublicFormView />} />
        {/* Full-Screen Visual Studio Editors (Independent of CRM Sidebar) */}
        <Route path="/page-builder/pages/create" element={
          <ProtectedRoute>
            <LandingPageEditor />
          </ProtectedRoute>
        } />
        <Route path="/page-builder/pages/edit/:id" element={
          <ProtectedRoute>
            <LandingPageEditor />
          </ProtectedRoute>
        } />
        <Route path="/onboarding" element={
          <ProtectedRoute>
            <OnboardingPage />
          </ProtectedRoute>
        } />
        <Route path="/" element={
          <ProtectedRoute>
            <Layout />
          </ProtectedRoute>
        }>
          <Route path="dashboard" element={<Dashboard />} />
          <Route path="inbox" element={<InboxPage />} />
          <Route path="inbox-enhanced" element={<InboxPageEnhanced />} />
          <Route path="campaigns" element={<CampaignsPage />} />
          <Route path="campaigns/create" element={<CampaignBuilderPage />} />
          <Route path="campaigns/:id" element={<CampaignDetailPage />} />

          {/* Email Campaign Routes */}
          <Route path="email-campaigns/ai-agent" element={<AiMarketingAgentPage />} />
          <Route path="email-campaigns" element={<EmailCampaignsPage />} />
          <Route path="email-campaigns/create" element={<EmailCampaignBuilderPage />} />
          <Route path="email-campaigns/:id/report" element={<EmailCampaignReportPage />} />
          <Route path="email-templates" element={<EmailTemplatesPage />} />
          <Route path="settings/email" element={<EmailSettingsPage />} />
          <Route path="settings/business-profile" element={<BusinessProfilePage />} />
          <Route path="settings/governance" element={<WorkspaceGovernancePage />} />

          <Route path="contacts" element={<Contacts />} />
          <Route path="contacts/add" element={<ContactEditorPage />} />
          <Route path="contacts/edit/:id" element={<ContactEditorPage />} />
          <Route path="sales" element={<SalesWorkspacePage section="overview" />} />
          <Route path="sales/opportunities" element={<SalesWorkspacePage section="pipeline" />} />
          <Route path="sales/tasks" element={<SalesWorkspacePage section="tasks" />} />
          <Route path="sales/companies" element={<SalesWorkspacePage section="companies" />} />
          <Route path="sales/appointments" element={<SalesWorkspacePage section="appointments" />} />
          <Route path="sales/configuration" element={<SalesWorkspacePage section="configuration" />} />
          <Route path="scraper" element={<BusinessScraperPage />} />
          <Route path="templates" element={<TemplatesPage />} />
          <Route path="templates/builder" element={<TemplateBuilderPage />} />
          <Route path="settings/whatsapp" element={<WhatsAppSettingsPage />} />
          <Route path="whatsapp/connect" element={<WhatsAppConnectPage />} />
          <Route path="whatsapp/billing" element={<WhatsAppBillingPage />} />

          {/* Automation Routes */}
          <Route path="automation" element={<AutomationLayout />}>
            <Route index element={<AutomationDashboard />} />
            <Route path="workflows" element={<WorkflowsPage />} />
            <Route path="templates" element={<AutomationTemplatesPage />} />
            <Route path="executions" element={<ExecutionsPage />} />
            <Route path="settings" element={<AutomationSettingsPage />} />
            <Route path="controls" element={<Navigate to="/automation/settings" replace />} />
          </Route>
          <Route path="automation/workflows/builder/:id" element={<WorkflowBuilderPage />} />
          <Route path="automation/workflows/builder" element={<WorkflowBuilderPage />} />

          {/* Page & Form Builder Routes */}
          <Route path="page-builder" element={<PageBuilderDashboard />} />
          <Route path="page-builder/pages" element={<LandingPagesListPage />} />
          <Route path="page-builder/forms" element={<FormsListPage />} />
          <Route path="page-builder/forms/create" element={<FormEditorPage />} />
          <Route path="page-builder/forms/edit/:id" element={<FormEditorPage />} />
          <Route path="page-builder/submissions" element={<SubmissionsListPage />} />

          {/* Social Media Planner Routes */}
          <Route path="social-planner" element={<SocialOverviewPage />} />
          <Route path="social-planner/calendar" element={<SocialCalendarPage />} />
          <Route path="social-planner/create" element={<SocialCreatePostPage />} />
          <Route path="social-planner/posts" element={<SocialPostsPage />} />
          <Route path="social-planner/tiktok-posts" element={<Navigate to="/social-planner/posts" replace />} />
          <Route path="social-planner/accounts" element={<SocialAccountsPage />} />
          <Route path="social-planner/inbox" element={<Navigate to="/inbox" replace />} />
          <Route path="social-planner/analytics" element={<SocialAnalyticsPage />} />
          <Route path="social-planner/lead-ads" element={<SocialLeadAdsPage />} />

          {/* E-commerce Integration Routes */}
          <Route path="integrations/ecommerce" element={<EcommerceOverviewPage />} />
          <Route path="integrations/ecommerce/stores" element={<ConnectedStoresPage />} />
          <Route path="integrations/ecommerce/customers" element={<EcommerceCustomersPage />} />
          <Route path="integrations/ecommerce/orders" element={<EcommerceOrdersPage />} />
          <Route path="integrations/ecommerce/payments" element={<EcommercePaymentsPage />} />
          <Route path="integrations/ecommerce/abandoned-carts" element={<EcommerceAbandonedCartsPage />} />
          <Route path="integrations/ecommerce/automation" element={<EcommerceAutomationPage />} />
          <Route path="integrations/ecommerce/sync-history" element={<EcommerceSyncHistoryPage />} />
          <Route path="integrations/ecommerce/settings" element={<EcommerceSettingsPage />} />
          <Route path="whatsapp/menus" element={<InteractiveMenuBuilderPage />} />

          {/* Media Storage & Advanced Reporting Routes */}
          <Route path="media-library" element={<MediaLibraryPage />} />
          <Route path="media" element={<Navigate to="/media-library" replace />} />
          <Route path="reporting" element={<AdvancedReportingPage />} />
          <Route path="analytics/advanced" element={<AdvancedReportingPage />} />

          <Route path="*" element={<Navigate to="/dashboard" replace />} />
        </Route>
        <Route path="/admin" element={
          <ProtectedRoute>
            <AdminLayout />
          </ProtectedRoute>
        }>
          <Route index element={<AdminDashboard />} />
          <Route path="tenants" element={<AdminTenants />} />
          <Route path="users" element={<AdminUsers />} />
          <Route path="sending-domains" element={<AdminSendingDomains />} />
          <Route path="plans" element={<AdminPlans />} />
          <Route path="ecommerce" element={<AdminEcommercePage />} />
          <Route path="settings" element={<AdminSettings />} />
        </Route>
        <Route path="*" element={<Navigate to="/" replace />} />
      </Routes>
      <PublicChatbot />
    </Router>
    <ToastContainer />
    </QueryClientProvider>
  );
}
