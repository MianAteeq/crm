import { Link } from 'react-router-dom';
import { Workflow, Zap } from 'lucide-react';
import { useI18n } from '../../../i18n';

const TRIGGERS = [
  'ecommerce.order.created',
  'ecommerce.order.updated',
  'ecommerce.order.paid',
  'ecommerce.order.cancelled',
  'ecommerce.order.fulfilled',
  'ecommerce.payment.pending',
  'ecommerce.payment.completed',
  'ecommerce.payment.refunded',
  'ecommerce.cart.abandoned',
  'ecommerce.cart.recovered',
  'ecommerce.customer.created',
  'ecommerce.customer.updated',
];

export default function EcommerceAutomationPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-5xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      <div className="bg-white p-6 rounded-2xl border border-slate-200 shadow-xs flex flex-col sm:flex-row sm:items-center justify-between gap-4">
        <div>
          <h1 className="text-xl font-black text-slate-900">{tr('E-commerce Automation Triggers', 'محفزات أتمتة التجارة الإلكترونية')}</h1>
          <p className="text-xs text-slate-500">{tr('All Salla events route directly into the existing THROBTECH Workflow Engine.', 'تتصل جميع أحداث سلة مباشرة بمحرك الأتمتة الحالي.')}</p>
        </div>
        <Link to="/automation" className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#166534] text-white text-xs font-bold">
          <Workflow size={15} /> {tr('Open Workflow Builder', 'فتح منشئ مسارات العمل')}
        </Link>
      </div>

      <div className="bg-white p-6 rounded-2xl border border-slate-200 space-y-4">
        <h2 className="text-sm font-bold text-slate-900">{tr('Registered Automation Triggers', 'المحفزات المسجلة')}</h2>
        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
          {TRIGGERS.map((trigger) => (
            <div key={trigger} className="p-3 rounded-xl border border-slate-200 bg-slate-50 flex items-center gap-2 text-xs font-mono text-slate-800">
              <Zap size={14} className="text-[#166534] shrink-0" />
              <span>{trigger}</span>
            </div>
          ))}
        </div>
      </div>
    </div>
  );
}
