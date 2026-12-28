import React, { useEffect, useState } from 'react';
import { useParams, useSearchParams } from 'react-router-dom';
import { AlertTriangle, Edit, RefreshCw } from 'lucide-react';
import { pageBuilderApi } from '../../services/pageBuilderApi';
import { BuilderForm } from '../../types/pageBuilder';
import BuilderFormRenderer from '../../components/pageBuilder/BuilderFormRenderer';
import { useI18n } from '../../i18n';

export default function PublicFormView() {
  const { slug } = useParams<{ slug: string }>();
  const [searchParams] = useSearchParams();
  const isTestParam = searchParams.get('test') === 'true' || searchParams.get('test') === '1';
  const { locale } = useI18n();

  const [form, setForm] = useState<BuilderForm | null>(null);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    if (!slug) return;
    const fetchForm = async () => {
      try {
        setLoading(true);
        setError(null);
        const res = await pageBuilderApi.getPublicForm(slug, true);
        if (res.success && res.data) {
          setForm(res.data);
          document.title = res.data.title;
        }
      } catch (err: any) {
        setError(err.response?.data?.message || null);
      } finally {
        setLoading(false);
      }
    };
    fetchForm();
  }, [slug]);

  const isArabic = (() => {
    const langSetting = form?.settings?.language;
    if (langSetting === 'ar') return true;
    if (langSetting === 'en') return false;
    const qLang = searchParams.get('lang');
    if (qLang === 'ar') return true;
    if (qLang === 'en') return false;
    if (form?.title && /[\u0600-\u06FF]/.test(form.title)) return true;
    return locale === 'ar-SA';
  })();

  const tr = (en: string, ar: string) => (isArabic ? ar : en);

  if (loading) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50" dir={isArabic ? 'rtl' : 'ltr'}>
        <div className="text-center space-y-2">
          <RefreshCw size={28} className="animate-spin text-[#166534] mx-auto" />
          <p className="text-xs font-bold text-slate-600">{tr('Loading form...', 'جاري تحميل النموذج...')}</p>
        </div>
      </div>
    );
  }

  if (error || !form) {
    return (
      <div className="min-h-screen flex items-center justify-center bg-slate-50 p-4" dir={isArabic ? 'rtl' : 'ltr'}>
        <div className="max-w-md w-full bg-white p-8 rounded-2xl border border-slate-200 shadow-md text-center space-y-3">
          <div className="w-12 h-12 rounded-full bg-rose-50 text-rose-600 flex items-center justify-center mx-auto">
            <AlertTriangle size={24} />
          </div>
          <h2 className="text-base font-bold text-slate-800">{tr('Form Not Available', 'النموذج غير متاح')}</h2>
          <p className="text-xs text-slate-500">
            {error || tr('This form could not be found or is currently unpublished.', 'تعذر العثور على هذا النموذج أو أنه غير منشور حالياً.')}
          </p>
          <a
            href="/page-builder/forms"
            className="inline-block mt-2 px-4 py-2 bg-[#166534] hover:bg-[#14532d] text-white rounded-xl text-xs font-bold transition-all"
          >
            {tr('Go to Forms & Surveys', 'الانتقال إلى النماذج والاستبيانات')}
          </a>
        </div>
      </div>
    );
  }

  const isDraft = form.status !== 'published';
  const isTestMode = isTestParam || Boolean(form.settings?.test_mode) || isDraft;

  return (
    <div className="min-h-screen bg-slate-50 flex flex-col items-center justify-center p-4 sm:p-6 font-sans" dir={isArabic ? 'rtl' : 'ltr'}>
      {isDraft && (
        <div className="w-full max-w-xl mb-4 bg-amber-500 text-white px-4 py-2.5 rounded-2xl text-xs font-semibold flex flex-col sm:flex-row items-center justify-between gap-2 shadow-md">
          <div className="flex items-center gap-2">
            <span className="px-2 py-0.5 rounded bg-black/25 text-[10px] uppercase font-black tracking-wide">
              {tr('Draft Preview', 'معاينة المسودة')}
            </span>
            <span>
              {tr(
                'This form is unpublished. Submissions here are recorded in test mode only.',
                'هذا النموذج غير منشور. تُسجل الإرسالات هنا في وضع الاختبار فقط.',
              )}
            </span>
          </div>
          <a
            href={`/page-builder/forms/edit/${form.id}`}
            className="px-3 py-1 bg-white hover:bg-slate-100 text-slate-800 rounded-lg text-xs font-bold transition-colors shadow-2xs shrink-0 flex items-center gap-1.5"
          >
            <Edit size={12} />
            <span>{tr('Edit Form', 'تعديل النموذج')}</span>
          </a>
        </div>
      )}

      {!isDraft && isTestMode && (
        <div className="w-full max-w-xl mb-4 bg-indigo-600 text-white px-4 py-2 rounded-2xl text-xs font-semibold text-center shadow-md">
          {tr(
            'Test Mode Active: submissions are isolated from live reports, CRM contacts, and follow-up workflows.',
            'وضع الاختبار مفعل: يتم عزل الإرسالات عن التقارير الحية وجهات الاتصال وسير العمل.',
          )}
        </div>
      )}

      <div className="max-w-xl w-full bg-white rounded-3xl border border-slate-200 shadow-xl overflow-hidden">
        <div className="p-6 sm:p-8 border-b border-slate-100 bg-slate-50/50 text-start">
          <h1 className="text-xl sm:text-2xl font-black text-slate-900 tracking-tight">{form.title}</h1>
          {form.schema?.steps?.[0]?.description && (
            <p className="text-xs sm:text-sm text-slate-500 mt-1">{form.schema.steps[0].description}</p>
          )}
        </div>

        <div className="p-6 sm:p-8">
          <BuilderFormRenderer form={form} isTestMode={isTestMode} />
        </div>
      </div>
    </div>
  );
}
