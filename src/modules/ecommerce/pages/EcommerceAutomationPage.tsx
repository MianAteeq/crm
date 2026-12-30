import { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  CheckCircle2,
  Info,
  Layers,
  PauseCircle,
  RefreshCw,
  Workflow,
  X,
  Zap,
} from 'lucide-react';
import { apiClient } from '../../../services/apiClient';
import { ecommerceApi } from '../services/ecommerceApi';
import { EcommerceWebhookLog } from '../types/ecommerce';
import { useI18n } from '../../../i18n';

interface TriggerMeta {
  key: string;
  category: 'Order' | 'Payment' | 'Cart' | 'Customer' | 'Product' | 'Fulfillment';
  descriptionEn: string;
  descriptionAr: string;
  payloadFields: string[];
}

const REGISTERED_TRIGGERS: TriggerMeta[] = [
  {
    key: 'ecommerce.order.created',
    category: 'Order',
    descriptionEn: 'Fires when a new order is synchronized from a connected Salla store.',
    descriptionAr: 'ينطلق عند مزامنة طلب جديد من متجر سلة المرتبط.',
    payloadFields: ['contact', 'integration', 'order', 'order_total', 'order_status', 'payment_status'],
  },
  {
    key: 'ecommerce.order.updated',
    category: 'Order',
    descriptionEn: 'Fires when an existing store order is updated via sync or webhook.',
    descriptionAr: 'ينطلق عند تحديث طلب حالي عبر المزامنة أو الويب هوك.',
    payloadFields: ['contact', 'integration', 'order', 'order_total', 'order_status', 'payment_status'],
  },
  {
    key: 'ecommerce.order.paid',
    category: 'Order',
    descriptionEn: 'Fires when an order transitions to paid payment status.',
    descriptionAr: 'ينطلق عندما تتغير حالة دفع الطلب إلى مدفوع.',
    payloadFields: ['contact', 'integration', 'order', 'order_total', 'payment_status'],
  },
  {
    key: 'ecommerce.order.cancelled',
    category: 'Order',
    descriptionEn: 'Fires when an order is cancelled in the connected store.',
    descriptionAr: 'ينطلق عند إلغاء طلب في المتجر المرتبط.',
    payloadFields: ['contact', 'integration', 'order', 'order_status'],
  },
  {
    key: 'ecommerce.order.fulfilled',
    category: 'Order',
    descriptionEn: 'Fires when an order fulfillment status becomes shipped, fulfilled, or delivered.',
    descriptionAr: 'ينطلق عند شحن الطلب أو تسليمه.',
    payloadFields: ['contact', 'integration', 'order', 'fulfillment_status'],
  },
  {
    key: 'ecommerce.payment.pending',
    category: 'Payment',
    descriptionEn: 'Fires when a payment transaction is awaiting confirmation.',
    descriptionAr: 'ينطلق عندما تكون معاملة الدفع بانتظار التأكيد.',
    payloadFields: ['contact', 'integration', 'payment', 'order', 'payment_status'],
  },
  {
    key: 'ecommerce.payment.completed',
    category: 'Payment',
    descriptionEn: 'Fires when a payment transaction is completed or settled.',
    descriptionAr: 'ينطلق عند اكتمال أو تسوية معاملة الدفع.',
    payloadFields: ['contact', 'integration', 'payment', 'order', 'payment_status'],
  },
  {
    key: 'ecommerce.payment.refunded',
    category: 'Payment',
    descriptionEn: 'Fires when a payment transaction is refunded or partially refunded.',
    descriptionAr: 'ينطلق عند استرداد مبلغ معاملة الدفع كلياً أو جزئياً.',
    payloadFields: ['contact', 'integration', 'payment', 'order', 'payment_status'],
  },
  {
    key: 'ecommerce.payment.failed',
    category: 'Payment',
    descriptionEn: 'Fires when a payment attempt fails in the connected store.',
    descriptionAr: 'ينطلق عند فشل محاولة الدفع في المتجر المرتبط.',
    payloadFields: ['contact', 'integration', 'payment', 'order', 'payment_status'],
  },
  {
    key: 'ecommerce.cart.abandoned',
    category: 'Cart',
    descriptionEn: 'Fires when a new abandoned cart is detected from Salla.',
    descriptionAr: 'ينطلق عند رصد سلة متروكة جديدة من سلة.',
    payloadFields: ['contact', 'integration', 'abandoned_cart', 'cart_value', 'cart_status'],
  },
  {
    key: 'ecommerce.cart.recovered',
    category: 'Cart',
    descriptionEn: 'Fires when a previously abandoned cart is recovered.',
    descriptionAr: 'ينطلق عند استرداد سلة متروكة بنجاح.',
    payloadFields: ['contact', 'integration', 'abandoned_cart', 'cart_value', 'cart_status'],
  },
  {
    key: 'ecommerce.customer.created',
    category: 'Customer',
    descriptionEn: 'Fires when a new e-commerce customer is imported and normalized.',
    descriptionAr: 'ينطلق عند استيراد عميل متجر جديد.',
    payloadFields: ['contact', 'integration', 'ecommerce_customer', 'customer_type'],
  },
  {
    key: 'ecommerce.customer.updated',
    category: 'Customer',
    descriptionEn: 'Fires when an existing e-commerce customer record is updated.',
    descriptionAr: 'ينطلق عند تحديث بيانات عميل متجر حالي.',
    payloadFields: ['contact', 'integration', 'ecommerce_customer', 'customer_type'],
  },
  {
    key: 'ecommerce.order.refunded',
    category: 'Order',
    descriptionEn: 'Fires when an order is refunded in the connected store.',
    descriptionAr: 'ينطلق عند استرجاع مبلغ طلب في المتجر.',
    payloadFields: ['contact', 'integration', 'order', 'payment_status'],
  },
  {
    key: 'ecommerce.product.created',
    category: 'Product',
    descriptionEn: 'Fires when a new product is synced from Shopify.',
    descriptionAr: 'ينطلق عند مزامنة منتج جديد من شوبيفاي.',
    payloadFields: ['provider', 'integration_id', 'product_id', 'title'],
  },
  {
    key: 'ecommerce.product.updated',
    category: 'Product',
    descriptionEn: 'Fires when an existing product is updated in Shopify.',
    descriptionAr: 'ينطلق عند تحديث منتج في شوبيفاي.',
    payloadFields: ['provider', 'integration_id', 'product_id', 'title'],
  },
  {
    key: 'ecommerce.fulfillment.created',
    category: 'Fulfillment',
    descriptionEn: 'Fires when a new shipment/fulfillment is created for an order.',
    descriptionAr: 'ينطلق عند إنشاء شحنة جديدة للطلب.',
    payloadFields: ['contact', 'order_number', 'tracking_number', 'tracking_url', 'shipping_company'],
  },
  {
    key: 'ecommerce.fulfillment.updated',
    category: 'Fulfillment',
    descriptionEn: 'Fires when fulfillment or tracking status is updated.',
    descriptionAr: 'ينطلق عند تحديث حالة الشحنة أو التتبع.',
    payloadFields: ['contact', 'order_number', 'status', 'tracking_number', 'tracking_url'],
  },
];

export default function EcommerceAutomationPage() {
  const { isRtl } = useI18n();
  const tr = (en: string, ar: string) => (isRtl ? ar : en);

  const [webhookLogs, setWebhookLogs] = useState<EcommerceWebhookLog[]>([]);
  const [workflows, setWorkflows] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [selectedTrigger, setSelectedTrigger] = useState<TriggerMeta | null>(null);
  const [howItWorksOpen, setHowItWorksOpen] = useState(false);

  const load = async () => {
    try {
      setLoading(true);
      const [whRes, wfRes] = await Promise.all([
        ecommerceApi.getWebhookLogs({ per_page: 50 }).catch(() => null),
        apiClient.get('/workflows').catch(() => null),
      ]);
      if (whRes?.success && whRes.data) {
        setWebhookLogs(whRes.data.data || []);
      }
      const wfList = wfRes?.data?.data || wfRes?.data || [];
      if (Array.isArray(wfList)) {
        setWorkflows(wfList);
      }
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    load();
  }, []);

  const eventsProcessedToday = useMemo(() => {
    const todayStr = new Date().toISOString().slice(0, 10);
    return webhookLogs.filter((w) => {
      if (w.processing_status !== 'processed') return false;
      const dateStr = (w.processed_at || w.received_at || '').slice(0, 10);
      return dateStr === todayStr;
    }).length;
  }, [webhookLogs]);

  return (
    <div className="p-4 sm:p-6 lg:p-8 max-w-7xl mx-auto space-y-6" dir={isRtl ? 'rtl' : 'ltr'}>
      {/* Header */}
      <div className="relative overflow-hidden rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs">
        <div className="pointer-events-none absolute -right-12 -top-12 h-40 w-40 rounded-full bg-emerald-500/10 blur-2xl" />
        <div className="relative flex flex-col sm:flex-row sm:items-center justify-between gap-4">
          <div className="flex items-center gap-4">
            <div className="grid h-12 w-12 shrink-0 place-items-center rounded-2xl bg-emerald-50 text-[#166534] border border-emerald-100">
              <Workflow size={22} />
            </div>
            <div>
              <h1 className="text-xl sm:text-2xl font-black tracking-tight text-slate-900">
                {tr('E-commerce Automation Triggers', 'محفزات أتمتة التجارة الإلكترونية')}
              </h1>
              <p className="text-xs sm:text-sm text-slate-500 mt-0.5">
                {tr(
                  'All Salla events route directly into the existing THROBTECH Workflow Engine.',
                  'تتصل جميع أحداث سلة مباشرة بمحرك مسارات العمل الحالي.',
                )}
              </p>
            </div>
          </div>

          <div className="flex items-center gap-2 self-start sm:self-auto">
            <button
              type="button"
              onClick={load}
              disabled={loading}
              className="grid h-10 w-10 place-items-center rounded-xl border border-slate-200 bg-white text-slate-600 hover:bg-slate-50 cursor-pointer disabled:opacity-50"
              title={tr('Refresh', 'تحديث')}
            >
              <RefreshCw size={15} className={loading ? 'animate-spin text-[#166534]' : ''} />
            </button>

            <Link
              to="/automation"
              className="inline-flex h-10 items-center gap-2 rounded-xl bg-[#166534] hover:bg-[#14532d] px-4 text-xs font-bold text-white shadow-xs transition-colors"
            >
              <Workflow size={15} />
              <span>{tr('Open Workflow Builder', 'فتح منشئ مسارات العمل')}</span>
            </Link>
          </div>
        </div>
      </div>

      {/* KPI Cards */}
      <div className="grid grid-cols-1 sm:grid-cols-2 xl:grid-cols-4 gap-4">
        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <Zap size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Total Triggers', 'إجمالي المحفزات')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">{REGISTERED_TRIGGERS.length}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <Layers size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Active Triggers', 'المحفزات النشطة')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">{REGISTERED_TRIGGERS.length}</p>
          </div>
        </div>

        <div className="rounded-2xl border border-amber-200/80 bg-amber-50/30 p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-amber-100 text-amber-700">
            <PauseCircle size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-600">{tr('Paused Triggers', 'المحفزات المتوقفة')}</p>
            <p className="mt-0.5 text-2xl font-black text-slate-900">0</p>
          </div>
        </div>

        <div className="rounded-2xl border border-slate-200/80 bg-white p-5 shadow-2xs flex items-center gap-3.5">
          <div className="grid h-11 w-11 shrink-0 place-items-center rounded-xl bg-emerald-50 text-[#166534]">
            <CheckCircle2 size={20} />
          </div>
          <div>
            <p className="text-xs font-medium text-slate-500">{tr('Events Processed', 'الأحداث المعالجة')}</p>
            <div className="flex items-baseline gap-1.5">
              <p className="mt-0.5 text-2xl font-black text-slate-900">{eventsProcessedToday}</p>
              <span className="text-[11px] font-medium text-slate-400">({tr('Today', 'اليوم')})</span>
            </div>
          </div>
        </div>
      </div>

      {/* Registered Automation Triggers Grid */}
      <div className="rounded-2xl border border-slate-200/80 bg-white p-6 shadow-xs space-y-5">
        <div className="flex flex-wrap items-center justify-between gap-3">
          <h2 className="text-base font-bold text-slate-900">
            {tr('Registered Automation Triggers', 'المحفزات المسجلة')}
          </h2>

          <button
            type="button"
            onClick={() => setHowItWorksOpen(true)}
            className="inline-flex items-center gap-1.5 text-xs font-bold text-[#166534] hover:underline cursor-pointer"
          >
            <Info size={14} />
            <span>{tr('How it works?', 'كيف يعمل؟')}</span>
          </button>
        </div>

        <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-3.5">
          {REGISTERED_TRIGGERS.map((trigger) => (
            <button
              key={trigger.key}
              type="button"
              onClick={() => setSelectedTrigger(trigger)}
              className="group flex items-center justify-between gap-3 rounded-xl border border-slate-200/90 bg-slate-50/70 p-3.5 text-start transition-all hover:border-[#166534]/50 hover:bg-white hover:shadow-xs cursor-pointer"
            >
              <div className="flex items-center gap-3 min-w-0">
                <div className="grid h-8 w-8 shrink-0 place-items-center rounded-lg bg-emerald-100/80 text-[#166534]">
                  <Zap size={15} />
                </div>
                <span className="truncate font-mono text-xs font-semibold text-slate-800 group-hover:text-slate-950">
                  {trigger.key}
                </span>
              </div>

              <span className="inline-flex shrink-0 items-center gap-1.5 rounded-full bg-emerald-50 border border-emerald-200 px-2.5 py-0.5 text-[10px] font-bold text-[#166534]">
                <span className="h-1.5 w-1.5 rounded-full bg-[#166534]" />
                <span>{tr('Active', 'نشط')}</span>
              </span>
            </button>
          ))}
        </div>
      </div>

      {/* Trigger Details Modal */}
      {selectedTrigger && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <div className="w-full max-w-lg rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <div className="flex items-center gap-2.5">
                <div className="grid h-9 w-9 place-items-center rounded-lg bg-emerald-50 text-[#166534]">
                  <Zap size={16} />
                </div>
                <div>
                  <h3 className="font-mono text-sm font-bold text-slate-900">{selectedTrigger.key}</h3>
                  <span className="text-[11px] font-semibold text-slate-500">
                    {selectedTrigger.category} {tr('Event', 'حدث')} · {tr('Active', 'نشط')}
                  </span>
                </div>
              </div>
              <button
                type="button"
                onClick={() => setSelectedTrigger(null)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <p className="text-xs leading-relaxed text-slate-600">
              {isRtl ? selectedTrigger.descriptionAr : selectedTrigger.descriptionEn}
            </p>

            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-2">
                {tr('Event Payload Context', 'بيانات الحدث المتاحة')}
              </h4>
              <div className="flex flex-wrap gap-1.5">
                {selectedTrigger.payloadFields.map((field) => (
                  <span
                    key={field}
                    className="rounded-md border border-slate-200 bg-slate-50 px-2 py-0.5 font-mono text-[11px] text-slate-700"
                  >
                    {field}
                  </span>
                ))}
              </div>
            </div>

            <div>
              <h4 className="text-xs font-bold text-slate-800 mb-1.5">
                {tr('Workspace Workflows', 'مسارات العمل في مساحة العمل')}
              </h4>
              <p className="text-[11px] text-slate-500">
                {tr(
                  `${workflows.filter((w) => w.status === 'active').length} active workflow(s) configured in this workspace.`,
                  `يوجد ${workflows.filter((w) => w.status === 'active').length} مسار عمل نشط في مساحة العمل هذه.`,
                )}
              </p>
            </div>

            <div className="flex justify-end gap-2 border-t border-slate-100 pt-3">
              <button
                type="button"
                onClick={() => setSelectedTrigger(null)}
                className="rounded-xl border border-slate-200 px-3.5 py-2 text-xs font-semibold text-slate-700 hover:bg-slate-50 cursor-pointer"
              >
                {tr('Close', 'إغلاق')}
              </button>
              <Link
                to="/automation"
                className="inline-flex items-center gap-1.5 rounded-xl bg-[#166534] px-4 py-2 text-xs font-bold text-white hover:bg-[#14532d]"
              >
                <Workflow size={13} />
                <span>{tr('Open Workflow Builder', 'فتح منشئ مسارات العمل')}</span>
              </Link>
            </div>
          </div>
        </div>
      )}

      {/* How It Works Modal */}
      {howItWorksOpen && (
        <div className="fixed inset-0 z-50 grid place-items-center bg-slate-900/40 p-4">
          <div className="w-full max-w-md rounded-2xl border border-slate-200 bg-white p-6 shadow-xl space-y-4">
            <div className="flex items-center justify-between border-b border-slate-100 pb-3">
              <h3 className="text-sm font-bold text-slate-900">
                {tr('How E-commerce Automation Works', 'كيف تعمل أتمتة التجارة الإلكترونية')}
              </h3>
              <button
                type="button"
                onClick={() => setHowItWorksOpen(false)}
                className="rounded-lg p-1.5 text-slate-400 hover:bg-slate-100 hover:text-slate-700 cursor-pointer"
              >
                <X size={16} />
              </button>
            </div>

            <ol className="list-decimal ps-5 space-y-2 text-xs text-slate-600 leading-relaxed">
              <li>{tr('Salla generates an e-commerce event (order, payment, cart, or customer).', 'يُصدر متجر سلة حدثاً (طلب، دفع، سلة، أو عميل).')}</li>
              <li>{tr('THROBTECH receives and verifies the event via webhook or scheduled sync.', 'يستقبل THROBTECH الحدث ويتحقق منه عبر الويب هوك أو المزامنة.')}</li>
              <li>{tr('The event is mapped to its registered trigger.', 'يتم ربط الحدث بالمحفز المسجل المطابق.')}</li>
              <li>{tr('The existing Workflow Engine evaluates matching active workflows.', 'يقوم محرك مسارات العمل بتقييم المسارات النشطة المطابقة.')}</li>
              <li>{tr('Matching workflows execute their configured WhatsApp or CRM actions.', 'تنفذ المسارات المطابقة إجراءات واتساب أو إدارة العملاء المحددة.')}</li>
            </ol>

            <div className="flex justify-end pt-2">
              <button
                type="button"
                onClick={() => setHowItWorksOpen(false)}
                className="rounded-xl bg-[#166534] px-4 py-2 text-xs font-bold text-white cursor-pointer"
              >
                {tr('Got it', 'حسناً')}
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
