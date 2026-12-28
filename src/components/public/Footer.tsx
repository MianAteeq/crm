import React, { useState } from 'react';
import { Twitter, Github, Linkedin, ArrowRight } from 'lucide-react';
import { useBrandingStore } from '../../store/brandingStore';
import { useI18n } from '../../i18n';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import { Link } from 'react-router-dom';
import { toast } from '../ui/Toast';
import logoImg from '../../assets/throbtech-logo.svg';

export default function Footer() {
  const { websiteName, websiteLogo } = useBrandingStore();
  const { t, isRtl } = useI18n();
  const [email, setEmail] = useState('');
  const [loading, setLoading] = useState(false);

  const handleSubscribe = (e: React.FormEvent) => {
    e.preventDefault();
    if (!email) return;

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success(
        t('home.hero.autopilot247', {}, 'Subscription Confirmed'),
        t('home.hero.description', {}, 'You have been registered for our weekly updates.')
      );
      setEmail('');
    }, 800);
  };

  return (
    <footer className="py-20 px-6 border-t border-white/10 bg-[#12263A] text-white">
      <div className="max-w-7xl mx-auto space-y-12">
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-12 gap-8 lg:gap-6 xl:gap-8">
          
          {/* Main Info */}
          <div className="sm:col-span-2 lg:col-span-3 space-y-5 text-start lg:pr-4">
            <Link to="/" className="flex items-center">
              <img
                src={websiteLogo || logoImg}
                alt={websiteName || "ThrobTech"}
className={`h-10 md:h-11 w-auto max-w-[240px] object-contain shrink-0 ${(!websiteLogo || websiteLogo === logoImg) ? "brightness-0 invert" : ""}`}
              />
            </Link>
            <p className="text-xs font-normal text-stone-300 leading-relaxed max-w-sm">
              {t('shared.footer.description', 'The enterprise-grade WhatsApp automation platform for teams who value speed, efficiency, and real-time customer engagement.')}
            </p>
            <div className="flex items-center gap-2">
              <a href="#" className="w-8 h-8 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-stone-300 hover:text-white hover:bg-white/10 transition-colors duration-150">
                <Twitter size={14} strokeWidth={1.5} />
              </a>
              <a href="#" className="w-8 h-8 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-stone-300 hover:text-white hover:bg-white/10 transition-colors duration-150">
                <Github size={14} strokeWidth={1.5} />
              </a>
              <a href="#" className="w-8 h-8 bg-white/5 border border-white/10 rounded-lg flex items-center justify-center text-stone-300 hover:text-white hover:bg-white/10 transition-colors duration-150">
                <Linkedin size={14} strokeWidth={1.5} />
              </a>
            </div>
            {/* Language Switcher in Footer */}
            <div className="pt-2">
              <LanguageSwitcher variant="footer" />
            </div>
          </div>
          
          {/* Company links */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-medium text-stone-400 mb-4">
              {t('shared.footer.companyHeading', 'Company')}
            </h4>
            <ul className="space-y-3 text-start">
              <li><Link to="/" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.home', 'Home Page')}</Link></li>
              <li><Link to="/pricing" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.pricingPlans', 'Pricing Plans')}</Link></li>
              <li><Link to="/contact" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.contactSales', 'Contact Sales')}</Link></li>
            </ul>
          </div>

          {/* Services list */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-medium text-stone-400 mb-4">
              {t('shared.footer.servicesHeading', 'Services')}
            </h4>
            <ul className="space-y-3 text-start">
              <li><Link to="/services/whatsapp-campaigns" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.whatsappCampaigns', 'WhatsApp Campaigns')}</Link></li>
              <li><Link to="/services/automation" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.automatedMessaging', 'Automated Messaging')}</Link></li>
              <li><Link to="/services/ai-responses" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.aiAutoResponse', 'AI Auto Response')}</Link></li>
              <li><Link to="/services/flow-builder" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.whatsappFlowBuilder', 'WhatsApp Flow Builder')}</Link></li>
              <li><Link to="/services/team-inbox" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.sharedInbox', 'Shared Team Inbox')}</Link></li>
            </ul>
          </div>

          {/* Legal & Trust */}
          <div className="lg:col-span-2">
            <h4 className="text-xs font-medium text-stone-400 mb-4">
              {t('shared.footer.trustLegalHeading', 'Trust & Legal')}
            </h4>
            <ul className="space-y-3 text-start">
              <li><Link to="/privacy" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.privacyPolicy', 'Privacy Policy')}</Link></li>
              <li><Link to="/subprocessors" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{isRtl ? 'المعالجون الفرعيون والأمن' : 'Subprocessors & Security'}</Link></li>
              <li><Link to="/terms" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{t('shared.footer.termsConditions', 'Terms & Conditions')}</Link></li>
              <li><Link to="/support" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{isRtl ? 'الدعم الفني' : 'Technical Support'}</Link></li>
              <li><Link to="/account-data-deletion" className="text-xs font-normal text-stone-300 hover:text-white transition-colors">{isRtl ? 'حذف الحساب والبيانات' : 'Account & Data Deletion'}</Link></li>
            </ul>
          </div>

          {/* Newsletter subscription form */}
          <div className="sm:col-span-2 lg:col-span-3 space-y-3 text-start">
            <h4 className="text-xs font-medium text-stone-400">{t('shared.footer.subscribeHeading', 'Subscribe to Updates')}</h4>
            <p className="text-xs font-normal text-stone-300 leading-normal">{t('shared.footer.subscribeDescription', 'Get the latest product features, updates, and SaaS benchmarks delivered directly to your inbox weekly.')}</p>
            <form onSubmit={handleSubscribe} className="flex gap-2">
              <input 
                type="email" 
                placeholder="name@company.com" 
                value={email}
                onChange={(e) => setEmail(e.target.value)}
                className="flex-1 h-9 px-3 bg-white/5 border border-white/15 rounded-lg text-xs text-white placeholder-stone-400 focus:outline-none focus:border-[#22C55E] transition-colors"
                required
              />
              <button 
                type="submit" 
                disabled={loading}
                className="w-9 h-9 bg-[#166534] hover:bg-[#14532d] text-white rounded-lg flex items-center justify-center transition-colors shrink-0 disabled:opacity-50 cursor-pointer"
              >
                <ArrowRight size={14} strokeWidth={1.5} className={isRtl ? "rotate-180" : ""} />
              </button>
            </form>
          </div>

        </div>

        <div className="pt-8 border-t border-white/10 flex flex-col md:flex-row items-center justify-between gap-4">
          <p className="text-xs font-normal text-stone-400">© {new Date().getFullYear()} {websiteName}. {isRtl ? 'مصمّم للعمل مع Meta Graph API.' : 'Built for Meta Graph API.'}</p>
          <div className="flex gap-6">
             <span className="text-xs font-mono text-stone-400">{t('shared.footer.secureBadge', 'Secure by Design')}</span>
             <span className="text-xs font-mono text-stone-400">{t('shared.footer.slaBadge', 'SLA Guarantee')}</span>
          </div>
        </div>
      </div>
    </footer>
  );
}
