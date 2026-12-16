import React, { useEffect } from 'react';
import Navbar from '../../components/public/Navbar';
import Footer from '../../components/public/Footer';
import { OmnichannelInbox, FinalCTA } from '../../components/public/LandingSections';
import { CheckCircle2, ArrowRight } from 'lucide-react';
import { useI18n } from '../../i18n';

export default function IntegrationsPage() {
  const { isRtl } = useI18n();
  const copy = isRtl ? {
    eyebrow: 'منظومة قابلة للتوسع',
    title: 'تكاملات مترابطة',
    description: 'اربط أدوات جمع العملاء المحتملين، واستورد جداول بيانات جهات الاتصال، أو أنشئ إجراءات تشغيل خارجية باستخدام منظومة Webhook المتقدمة لدينا.',
    suite: 'حزمة المطورين',
    platforms: 'المنصات والقنوات المدعومة',
    platformsDescription: 'تزامن ثروب ملفات العملاء والصفقات مباشرة مع مسار مبيعاتك دون الحاجة إلى كتابة أي كود.',
    status: 'حالة التكامل: واجهة API موثقة',
    docs: 'التوثيق',
  } : {
    eyebrow: 'Extensible Ecosystem',
    title: 'Connected Integrations',
    description: 'Map lead capture tools, import contact spreadsheets, or build external trigger actions using our robust webhook suite.',
    suite: 'Developer Suite',
    platforms: 'Supported Platforms & Channels',
    platformsDescription: 'Throb syncs customer profiles and deals directly with your sales pipeline without code.',
    status: 'Integration status: Verified API',
    docs: 'Docs',
  };
  useEffect(() => {
    window.scrollTo(0, 0);
  }, []);

  const integrations = isRtl ? [
    { name: 'واجهة Meta السحابية', type: 'محرك واتساب الرسمي', desc: 'اتصال آمن ومباشر بخوادم Meta دون الحاجة إلى استضافة محلية.' },
    { name: 'HubSpot CRM', type: 'مزامنة الملفات في الاتجاهين', desc: 'أرسل سجلات محادثات واتساب النشطة فورًا إلى قوائم جهات الاتصال في HubSpot.' },
    { name: 'Salesforce Connect', type: 'مزامنة مراحل مسار المبيعات', desc: 'اربط الصفقات وجهات الاتصال بمراحل مسار إدارة العملاء بصورة ديناميكية.' },
    { name: 'تطبيق Zapier', type: 'أتمتة متعددة الأنظمة', desc: 'شغّل مسارات الرسائل النصية استنادًا إلى أكثر من 5000 تطبيق خارجي.' },
    { name: 'متجر Shopify', type: 'استعادة السلات المتروكة', desc: 'استرجع عمليات الدفع وشغّل رسائل متابعة آلية عبر واتساب.' },
    { name: 'تنبيهات Slack', type: 'مركز إشعارات الموظفين', desc: 'نبّه فرق الدعم عند وصول استفسارات واتساب ذات أولوية عالية.' }
  ] : [
    { name: 'Meta Cloud API', type: 'Official WhatsApp Engine', desc: 'Secure connection directly to Meta servers with zero local hosting requirements.' },
    { name: 'HubSpot CRM', type: 'Two-way Profile Syncing', desc: 'Instantly push active WhatsApp conversation logs to HubSpot contact lists.' },
    { name: 'Salesforce Connect', type: 'Pipeline Progression Sync', desc: 'Map sales deals and contacts to CRM pipeline stages dynamically.' },
    { name: 'Zapier App', type: 'Multi-system Automation', desc: 'Trigger text messaging workflows based on 5000+ external apps.' },
    { name: 'Shopify Store', type: 'Abandoned Cart recovery', desc: 'Retrieve checkouts and trigger automated follow-ups via WhatsApp.' },
    { name: 'Slack Alerts', type: 'Agent Notification Center', desc: 'Ping support groups when high-priority WhatsApp queries arrive.' }
  ];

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
            <span className="text-[10px] font-black text-[#F0FDF4] uppercase tracking-[0.2em] bg-[#166534]/30 px-3.5 py-1.5 rounded-full border border-[#22C55E]/30">{copy.eyebrow}</span>
            <h1 className="font-display font-[800] text-4xl md:text-6xl tracking-tight text-white">{copy.title}</h1>
            <p className="font-sans font-normal text-stone-300 text-sm md:text-base max-w-xl mx-auto leading-relaxed">{copy.description}</p>
          </div>
        </section>

        <OmnichannelInbox />

        {/* Custom Integration grid */}
        <section className="py-32 px-6 bg-slate-50/50">
          <div className="max-w-7xl mx-auto space-y-16">
            <div className="text-center max-w-xl mx-auto space-y-4">
              <span className="text-[10px] font-black text-indigo-650 uppercase tracking-[0.2em] bg-indigo-50 px-3.5 py-1.5 rounded-full border border-indigo-100/50">{copy.suite}</span>
              <h2 className="text-3xl md:text-4xl font-extrabold text-slate-900 tracking-tight">{copy.platforms}</h2>
              <p className="text-slate-500 font-medium text-sm">{copy.platformsDescription}</p>
            </div>

            <div className="grid grid-cols-1 md:grid-cols-3 gap-8">
              {integrations.map((int) => (
                <div key={int.name} className="p-8 bg-white border border-slate-150 rounded-3xl hover:border-slate-350 transition-colors flex flex-col justify-between">
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-black text-indigo-650 uppercase tracking-wider bg-indigo-50 border border-indigo-100 px-3 py-1 rounded-full">{int.type}</span>
                    </div>
                    <h3 className="text-lg font-bold text-slate-905 tracking-tight">{int.name}</h3>
                    <p className="text-slate-500 font-medium text-xs leading-relaxed">{int.desc}</p>
                  </div>
                  <div className="pt-6 mt-6 border-t border-slate-100 flex justify-between items-center text-[10px] text-slate-400 font-bold">
                    <span>{copy.status}</span>
                    <a href="#contact" className="text-indigo-655 hover:underline flex items-center gap-1">{copy.docs} <ArrowRight size={10} className={isRtl ? 'rotate-180' : ''} /></a>
                  </div>
                </div>
              ))}
            </div>
          </div>
        </section>

        <FinalCTA />
      </main>
      <Footer />
    </div>
  );
}
