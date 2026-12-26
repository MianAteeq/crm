import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Navbar from '../../components/public/Navbar';
import Footer from '../../components/public/Footer';
import { FAQ } from '../../components/public/LandingSections';
import { Mail, MessageCircle, Phone, ArrowRight, ShieldCheck } from 'lucide-react';
import { toast } from '../../components/ui/Toast';
import { useI18n } from '../../i18n';
import { cn } from '../../lib/utils';

export default function ContactPage() {
  const { t, isRtl } = useI18n();
  const [searchParams] = useSearchParams();

  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const initialType = searchParams.get('type');
  const [requestType, setRequestType] = useState<'quote' | 'demo' | 'support' | ''>(
    initialType === 'quote' || initialType === 'demo' || initialType === 'support' ? initialType : '',
  );
  const [form, setForm] = useState({ name: '', email: '', company: '', message: '' });
  const [loading, setLoading] = useState(false);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (!requestType) {
      toast.error(
        isRtl ? 'نوع الطلب' : 'Request type',
        isRtl ? 'فضلا، اختر نوع الطلب.' : 'Please select a request type.',
      );
      return;
    }
    if (!form.name || !form.email || !form.message) {
      toast.error(isRtl ? 'حقول مطلوبة' : 'Required Fields', isRtl ? 'يرجى إكمال النموذج قبل الإرسال.' : 'Please complete the form before submitting.');
      return;
    }

    setLoading(true);
    setTimeout(() => {
      setLoading(false);
      toast.success(
        isRtl ? 'تم استلام طلبك' : 'Request sent',
        isRtl
          ? 'شكرا لتواصلك معنا. وصلنا طلبك.'
          : 'Thanks for getting in touch. We’ve received your request.',
      );
      setForm({ name: '', email: '', company: '', message: '' });
    }, 1000);
  };

  const messagePlaceholder =
    requestType === 'demo'
      ? isRtl
        ? 'حاب أشوف كيف يتابع فريقنا المحادثات من أكثر من قناة.'
        : 'I’d like to see how our team can manage conversations across channels.'
      : requestType === 'support'
        ? isRtl
          ? 'أحتاج مساعدة في ربط حساب واتساب بثروبتك.'
          : 'I need help connecting my WhatsApp account to ThrobTech.'
        : isRtl
          ? 'فريقنا من خمسة أشخاص، ونحتاج نتابع رسائل واتساب وإنستغرام من صندوق واحد.'
          : 'Five of us need to manage WhatsApp and Instagram messages in one inbox.';

  const submitLabel = loading
    ? isRtl
      ? 'نعمل على إرسال طلبك…'
      : 'Sending your request…'
    : requestType === 'quote'
      ? isRtl
        ? 'إرسال طلب عرض السعر'
        : 'Send quote request'
      : requestType === 'demo'
        ? isRtl
          ? 'إرسال طلب العرض التوضيحي'
          : 'Send demo request'
        : requestType === 'support'
          ? isRtl
            ? 'إرسال طلب الدعم'
            : 'Send support request'
          : isRtl
            ? 'إرسال الرسالة'
            : 'Send message';

  return (
    <div className="bg-white text-slate-900 min-h-screen selection:bg-brand/20 selection:text-brand-dark overflow-x-hidden">
      <Navbar />
      <main>
        {/* Header decoration */}
        <section className="pt-48 pb-36 px-6 bg-[#12263A] text-white text-center relative overflow-hidden">
          {/* Background Tech Mesh & Gradients */}
          <div className="absolute inset-0 bg-[linear-gradient(to_right,rgba(255,255,255,0.03)_1px,transparent_1px),linear-gradient(to_bottom,rgba(255,255,255,0.03)_1px,transparent_1px)] bg-[size:32px_32px] pointer-events-none z-0" />
          <div className="absolute top-1/4 left-1/4 w-96 h-96 bg-[#166534]/25 rounded-full blur-[120px] pointer-events-none z-0 mix-blend-screen" />
          <div className="absolute bottom-1/4 right-1/4 w-96 h-96 bg-[#22C55E]/15 rounded-full blur-[120px] pointer-events-none z-0 mix-blend-screen" />
          <div className="absolute inset-0 bg-[radial-gradient(circle_at_center,rgba(34,197,94,0.1),transparent_70%)] pointer-events-none z-0" />

          <div className="max-w-4xl mx-auto space-y-6 relative z-10">
            <span className="text-[10px] font-black text-[#F0FDF4] uppercase tracking-[0.2em] bg-[#166534]/30 px-3.5 py-1.5 rounded-full border border-[#22C55E]/30">{t('contact.hero.eyebrow')}</span>
            <h1 className="font-display font-[800] text-4xl md:text-6xl tracking-tight text-white">{t('contact.hero.title')}</h1>
            <p className="font-sans font-normal text-stone-300 text-sm md:text-base max-w-xl mx-auto leading-relaxed">{t('contact.hero.description')}</p>
          </div>
        </section>

        {/* Contact panel layout */}
        <section className="py-32 px-6 relative">
          {/* Subtle background decoration */}
          <div className="absolute top-0 right-0 w-1/2 h-full bg-indigo-50/40 -skew-x-12 transform origin-top-right pointer-events-none" />

          <div className="max-w-7xl mx-auto grid grid-cols-1 lg:grid-cols-12 gap-16 relative z-10 items-center">

            {/* Left Column: Support Cards */}
            <div className="lg:col-span-5 space-y-10 text-start">
              <div>
                <span className="text-[11px] font-bold text-indigo-600 uppercase tracking-widest bg-indigo-50 px-4 py-2 rounded-full inline-block mb-6 shadow-sm border border-indigo-100/50">{t('contact.channels.eyebrow')}</span>
                <h2 className="text-4xl md:text-5xl font-extrabold text-slate-900 tracking-tight leading-[1.1]">
                  {t('contact.channels.title')}
                </h2>
                <p className="text-slate-500 font-medium text-base mt-5 leading-relaxed">
                  {t('contact.channels.description')}
                </p>
              </div>

              <div className="space-y-4 pt-2">
                <a href="mailto:admin@throbtech.com" className="group flex items-center gap-5 p-5 rounded-2xl border border-slate-200/60 bg-white/60 backdrop-blur-sm hover:bg-white hover:border-indigo-200 transition-all duration-300 hover:shadow-xl hover:shadow-indigo-900/5 cursor-pointer">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 bg-indigo-50 text-indigo-600 group-hover:bg-indigo-600 group-hover:text-white transition-all duration-300">
                    <Mail size={24} strokeWidth={2} />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block mb-1">{t('contact.channels.email')}</span>
                    <span className="text-[15px] font-extrabold text-slate-800 transition-colors"><bdi dir="ltr">admin@throbtech.com</bdi></span>
                  </div>
                </a>

                <a href="https://wa.me/966545903269" target="_blank" rel="noreferrer" className="group flex items-center gap-5 p-5 rounded-2xl border border-slate-200/60 bg-white/60 backdrop-blur-sm hover:bg-white hover:border-emerald-200 transition-all duration-300 hover:shadow-xl hover:shadow-emerald-900/5 cursor-pointer">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 bg-emerald-50 text-emerald-600 group-hover:bg-emerald-500 group-hover:text-white transition-all duration-300">
                    <MessageCircle size={24} strokeWidth={2} />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block mb-1">{t('contact.channels.whatsapp')}</span>
                    <span className="text-[15px] font-extrabold text-slate-800 transition-colors"><bdi dir="ltr">+966 54 590 3269</bdi></span>
                  </div>
                </a>

                <div className="flex items-center gap-5 p-5 rounded-2xl border border-slate-200/60 bg-white/60 backdrop-blur-sm">
                  <div className="w-14 h-14 rounded-2xl flex items-center justify-center shrink-0 bg-purple-50 text-purple-600">
                    <ShieldCheck size={24} strokeWidth={2} />
                  </div>
                  <div>
                    <span className="text-[10px] uppercase tracking-widest text-slate-400 font-bold block mb-1">{t('contact.channels.sla')}</span>
                    <span className="text-[15px] font-extrabold text-slate-800">{t('contact.channels.uptime')}</span>
                  </div>
                </div>
              </div>
            </div>

            {/* Right Column: Contact form */}
            <div className="lg:col-span-7 relative group">
              {/* Form background glow */}
              <div className="absolute -inset-1 bg-gradient-to-r from-[#12263A] via-[#166534] to-[#22C55E] rounded-[3rem] blur-xl opacity-20 group-hover:opacity-40 transition duration-1000 group-hover:duration-200"></div>

              <form onSubmit={handleSubmit} className="relative p-8 md:p-12 bg-white/90 backdrop-blur-xl ring-1 ring-slate-900/5 shadow-2xl rounded-[2.5rem] space-y-8">
                <div>
                  <h3 className="text-2xl font-extrabold text-slate-900 tracking-tight">{t('contact.form.title')}</h3>
                  <p className="text-slate-500 text-sm mt-2 font-medium">{t('contact.form.description')}</p>
                </div>

                <div className="space-y-2.5 text-start">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">
                    {isRtl ? 'نوع الطلب' : 'Request type'}
                  </label>
                  <div className="grid grid-cols-1 sm:grid-cols-3 gap-2.5">
                    {[
                      { id: 'quote' as const, en: 'Quote request', ar: 'طلب عرض السعر' },
                      { id: 'demo' as const, en: 'Demo request', ar: 'طلب العرض التوضيحي' },
                      { id: 'support' as const, en: 'Technical support', ar: 'دعم فني' },
                    ].map((opt) => (
                      <button
                        key={opt.id}
                        type="button"
                        onClick={() => setRequestType(opt.id)}
                        className={cn(
                          'h-11 rounded-xl border px-3 text-xs font-bold transition-all cursor-pointer',
                          requestType === opt.id
                            ? 'border-[#166534] bg-[#F0FDF4] text-[#166534]'
                            : 'border-slate-200 bg-white text-slate-700 hover:border-slate-300',
                        )}
                      >
                        {isRtl ? opt.ar : opt.en}
                      </button>
                    ))}
                  </div>
                </div>

                <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                  <div className="space-y-2.5 text-start">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">{t('contact.form.full_name')}</label>
                    <input
                      type="text"
                      placeholder={t('contact.form.name_placeholder')}
                      value={form.name}
                      onChange={(e) => setForm({ ...form, name: e.target.value })}
                      className="w-full h-12 px-4 bg-white border border-slate-200/80 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400 shadow-sm"
                    />
                  </div>
                  <div className="space-y-2.5 text-start">
                    <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">{t('contact.form.work_email')}</label>
                    <input
                      type="email"
                      placeholder="name@company.com"
                      value={form.email}
                      onChange={(e) => setForm({ ...form, email: e.target.value })}
                      className="w-full h-12 px-4 bg-white border border-slate-200/80 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400 shadow-sm"
                    />
                  </div>
                </div>

                <div className="space-y-2.5 text-start">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">{t('contact.form.company_optional')}</label>
                  <input
                    type="text"
                    placeholder="ThrobTech LLC"
                    value={form.company}
                    onChange={(e) => setForm({ ...form, company: e.target.value })}
                    className="w-full h-12 px-4 bg-white border border-slate-200/80 rounded-xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all placeholder:text-slate-400 shadow-sm"
                  />
                </div>

                <div className="space-y-2.5 text-start">
                  <label className="text-[11px] font-bold text-slate-700 uppercase tracking-wider block">{t('contact.form.message')}</label>
                  <textarea
                    rows={4}
                    placeholder={messagePlaceholder}
                    value={form.message}
                    onChange={(e) => setForm({ ...form, message: e.target.value })}
                    className="w-full p-4 bg-white border border-slate-200/80 rounded-2xl text-sm font-medium text-slate-900 focus:outline-none focus:ring-2 focus:ring-indigo-500/20 focus:border-indigo-500 transition-all resize-none leading-relaxed placeholder:text-slate-400 shadow-sm"
                  />
                </div>

                <button
                  type="submit"
                  disabled={loading}
                  className="w-full h-14 bg-gradient-to-r from-[#12263A] to-[#166534] hover:from-[#0a1826] hover:to-[#14532d] text-white font-bold rounded-xl transition-all active:scale-95 text-sm uppercase tracking-widest flex items-center justify-center gap-2 cursor-pointer disabled:opacity-50 shadow-lg shadow-[#12263A]/25"
                >
                  {submitLabel} <ArrowRight size={16} className={cn(isRtl && "rotate-180")} />
                </button>
              </form>
            </div>

          </div>
        </section>

        <FAQ />
      </main>
      <Footer />
    </div>
  );
}
