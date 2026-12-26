import React, { useState, useEffect } from 'react';
import { NavLink, Link, useLocation } from 'react-router-dom';
import {
  Menu,
  X,
  ChevronDown,
  Send,
  Sparkles,
  Clock,
  Database,
  Users,
  Globe,
  FileText,
  BarChart3,
  MessageCircle
} from 'lucide-react';
import { cn } from '../../lib/utils';
import { useAuthStore } from '../../store/authStore';
import { useBrandingStore } from '../../store/brandingStore';
import { useI18n } from '../../i18n';
import { LanguageSwitcher } from '../common/LanguageSwitcher';
import lightLogoImg from '../../assets/throbtech-logo.svg';

export default function Navbar() {
  const [isScrolled, setIsScrolled] = useState(false);
  const [isMobileMenuOpen, setIsMobileMenuOpen] = useState(false);
  const [isServicesOpen, setIsServicesOpen] = useState(false);
  const { user } = useAuthStore();
  const { websiteName, websiteLogo } = useBrandingStore();
  const { t, isRtl } = useI18n();
  const location = useLocation();

  useEffect(() => {
    const handleScroll = () => {
      setIsScrolled(window.scrollY > 20);
    };
    window.addEventListener('scroll', handleScroll);
    return () => window.removeEventListener('scroll', handleScroll);
  }, []);

  const isHomePage = location.pathname === '/';
  const showTransparent = isHomePage && !isScrolled;

  const servicesList = [
    { label: t('services.whatsapp_campaigns.title', 'Targeted WhatsApp Campaigns'), desc: t('shared.services_menu.campaigns_description', 'Personalized broadcasts with real-time tracking.'), href: '/services/whatsapp-campaigns', icon: Send },
    { label: t('shared.services_menu.automated_messaging_title', 'Automated WhatsApp Messaging'), desc: t('shared.services_menu.automated_messaging_description', 'Birthday greetings & automated follow-ups.'), href: '/services/automation', icon: Clock },
    { label: t('shared.services_menu.copilot_title', 'WhatsApp AI Copilot'), desc: t('shared.services_menu.copilot_description', 'Automate chat answers & resolve queries 24/7.'), href: '/services/ai-responses', icon: Sparkles },
    { label: t('shared.services_menu.retargeting_title', 'Contact List Retargeting'), desc: t('shared.services_menu.retargeting_description', 'Boost bookings and conversions via WhatsApp.'), href: '/services/retargeting', icon: Database },
    { label: t('services.analytics.title', 'WhatsApp Analytics'), desc: t('shared.services_menu.analytics_description', 'Track message delivery, open rates, and ROI.'), href: '/services/analytics', icon: BarChart3 }
  ];

  return (
    <nav className={cn(
      "fixed top-0 left-0 right-0 z-50 transition-colors duration-150",
      showTransparent
        ? "py-5 bg-transparent"
        : "py-3.5 bg-[#12263A]/95 border-b border-white/10"
    )}>
      <div className="max-w-7xl mx-auto px-6 flex items-center justify-between gap-4">

        {/* Logo & Brand */}
        <Link to="/" className="flex items-center shrink-0">
          <img
            src={websiteLogo || lightLogoImg}
            alt={websiteName || "ThrobTech"}
className={cn("h-9 md:h-10 w-auto max-w-[200px] object-contain shrink-0", (!websiteLogo || websiteLogo === lightLogoImg) && "brightness-0 invert")}
          />
        </Link>

        {/* Desktop Navigation Links */}
        <div className="hidden md:flex items-center gap-8">
          <Link
            to="/"
            className={cn(
              "text-sm font-medium transition-colors duration-150 py-1",
              location.pathname === '/'
                ? "text-white border-b-2 border-[#22C55E]"
                : "text-white/80 hover:text-white"
            )}
          >
            {isRtl ? t('shared.footer.home', 'الرئيسية') : 'Home'}
          </Link>

          {/* Services Mega Dropdown */}
          <div
            className="relative flex items-center"
            onMouseEnter={() => setIsServicesOpen(true)}
            onMouseLeave={() => setIsServicesOpen(false)}
          >
            <button className={cn(
              "text-sm font-medium transition-colors duration-150 flex items-center gap-1 focus:outline-none cursor-pointer py-1",
              location.pathname.startsWith('/services')
                ? "text-white border-b-2 border-[#22C55E]"
                : "text-white/80 hover:text-white"
            )}>
              {t('shared.nav.services', 'Services')} <ChevronDown size={14} strokeWidth={1.5} className={cn("transition-transform duration-150 opacity-75", isServicesOpen && "rotate-180")} />
            </button>

            {/* Megamenu layout */}
            {isServicesOpen && (
              <div className="absolute top-full left-1/2 -translate-x-1/2 pt-3 z-50 w-[380px]">
                <div className="bg-white rounded-xl p-2 shadow-md border border-[#e7e5e4] text-start flex flex-col gap-0.5">

                  {/* Services List */}
                  {servicesList.map((item) => (
                    <Link
                      key={item.label}
                      to={item.href}
                      onClick={() => setIsServicesOpen(false)}
                      className="flex items-start gap-3 p-3 rounded-lg hover:bg-[#f5f5f4] transition-colors duration-150 group/item"
                    >
                      <div className="w-9 h-9 rounded-lg bg-[#FAFAF9] border border-[#e7e5e4] text-[#57534E] flex items-center justify-center shrink-0 mt-0.5 group-hover/item:border-[#bbf7d0] group-hover/item:bg-[#F0FDF4] group-hover/item:text-[#166534] transition-colors duration-150">
                        <item.icon size={17} strokeWidth={1.5} />
                      </div>
                      <div>
                        <span className="block text-sm font-medium text-[#12263A] group-hover/item:text-[#166534] transition-colors">{item.label}</span>
                        <span className="block text-xs text-[#57534E] leading-snug mt-0.5">{item.desc}</span>
                      </div>
                    </Link>
                  ))}

                  {/* Bottom link inside services */}
                  <div className="mt-1 pt-2.5 border-t border-[#e7e5e4] px-3 pb-1 flex items-center justify-between">
                    <span className="text-xs font-normal text-[#57534E]">{t('shared.services_menu.custom_solution', 'Need a custom solution?')}</span>
                    <Link to="/pricing" className="text-xs font-medium text-[#166534] hover:text-[#14532d] flex items-center gap-1 group/custom">
                      {t('shared.services_menu.view_pricing', 'View Pricing')}
                      <span className={cn("transition-transform duration-300", isRtl ? "group-hover/custom:-translate-x-0.5" : "group-hover/custom:translate-x-0.5")}>{isRtl ? '←' : '→'}</span>
                    </Link>
                  </div>

                </div>
              </div>
            )}
          </div>

          <Link
            to="/pricing"
            className={cn(
              "text-sm font-medium transition-colors duration-150 py-1",
              location.pathname === '/pricing'
                ? "text-white border-b-2 border-[#22C55E]"
                : "text-white/80 hover:text-white"
            )}
          >
            {t('shared.nav.pricing', {}, 'Pricing')}
          </Link>

          <Link
            to="/contact"
            className={cn(
              "text-sm font-medium transition-colors duration-150 py-1",
              location.pathname === '/contact'
                ? "text-white border-b-2 border-[#22C55E]"
                : "text-white/80 hover:text-white"
            )}
          >
            {t('shared.nav.contact', {}, 'Contact')}
          </Link>
        </div>

        {/* CTA & Language Switcher */}
        <div className="hidden md:flex items-center gap-4 shrink-0">
          <LanguageSwitcher variant="navbar" />

          <Link
            to={user ? "/dashboard" : "/login"}
            className="text-sm font-medium text-white/90 hover:text-white transition-colors duration-150"
          >
            {t('shared.nav.login', {}, 'Login')}
          </Link>
          <Link
            to="/contact"
            className="h-10 px-5 rounded-lg bg-[#166534] hover:bg-[#14532d] text-white text-sm font-semibold inline-flex items-center justify-center transition-colors duration-150 active:scale-[0.98]"
          >
            {t('shared.actions.bookDemo', {}, 'Book Demo')}
          </Link>
        </div>

        {/* Mobile menu controls */}
        <div className="md:hidden flex items-center gap-2">
          <LanguageSwitcher variant="navbar" />
          {!user && (
            <Link
              to="/contact"
              className="px-3 py-1.5 bg-[#166534] text-white rounded-lg text-xs font-semibold"
            >
              {t('shared.actions.bookDemo', {}, 'Book Demo')}
            </Link>
          )}
          <button
            type="button"
            aria-label={isMobileMenuOpen ? t('shared.nav.closeMenu', 'Close menu') : t('shared.nav.menu', 'Menu')}
            className={cn("focus:outline-none cursor-pointer p-1", showTransparent ? "text-white" : "text-slate-200")}
            onClick={() => setIsMobileMenuOpen(!isMobileMenuOpen)}
          >
            {isMobileMenuOpen ? <X size={24} /> : <Menu size={24} />}
          </button>
        </div>
      </div>

      {/* Mobile Drawer Menu */}
      {isMobileMenuOpen && (
        <div className="absolute top-full left-0 right-0 bg-white border-b border-slate-200/50 p-6 flex flex-col gap-5 md:hidden animate-in slide-in-from-top-4 duration-300 shadow-xl text-start">

          <Link
            to="/"
            className="text-sm font-bold text-slate-800 pb-2 border-b border-slate-100"
            onClick={() => setIsMobileMenuOpen(false)}
          >
            {isRtl ? t('shared.footer.home', 'الرئيسية') : 'Home'}
          </Link>

          <div className="space-y-3">
            <span className="block text-[10px] font-black text-slate-400 uppercase tracking-widest">{t('shared.nav.services', 'Services')}</span>
            {servicesList.map((item) => (
              <Link
                key={item.label}
                to={item.href}
                onClick={() => setIsMobileMenuOpen(false)}
                className="block text-xs font-bold text-slate-800 hover:text-indigo-650 px-2"
              >
                {item.label}
              </Link>
            ))}
          </div>

          <Link to="/pricing" className="text-sm font-bold text-slate-800 border-t border-slate-100 pt-4" onClick={() => setIsMobileMenuOpen(false)}>
            {t('shared.nav.pricing', {}, 'Pricing')}
          </Link>
          <Link to="/contact" className="text-sm font-bold text-slate-800" onClick={() => setIsMobileMenuOpen(false)}>
            {t('shared.nav.contact', {}, 'Contact')}
          </Link>

          <div className="border-t border-slate-100 pt-4 flex flex-col gap-3">
            <Link
              to={user ? "/dashboard" : "/login"}
              className="w-full text-center py-3.5 rounded-xl bg-slate-50 border border-slate-200 font-bold text-xs text-slate-900"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              {t('shared.nav.login', {}, 'Login')}
            </Link>
            <Link
              to="/contact"
              className="w-full text-center py-3.5 rounded-xl border border-slate-200 font-bold text-xs text-slate-600"
              onClick={() => setIsMobileMenuOpen(false)}
            >
              {t('shared.actions.bookDemo', {}, 'Book Demo')}
            </Link>
          </div>
        </div>
      )}
    </nav>
  );
}
