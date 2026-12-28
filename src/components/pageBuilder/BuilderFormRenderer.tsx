import React, { useMemo, useState } from 'react';
import {
  CheckCircle2,
  ChevronLeft,
  ChevronRight,
  RefreshCw,
  Send,
  Star,
} from 'lucide-react';
import { BuilderForm, FormField, FormStep } from '../../types/pageBuilder';
import { pageBuilderApi } from '../../services/pageBuilderApi';
import { useI18n } from '../../i18n';

interface BuilderFormRendererProps {
  form: BuilderForm;
  pageSlug?: string;
  primaryColor?: string;
  isTestMode?: boolean;
  submitButtonOverride?: string;
}

const hasArabicText = (value?: string) => Boolean(value && /[\u0600-\u06FF]/.test(value));

export function resolveFormSteps(form: BuilderForm): FormStep[] {
  const rawSteps = form.schema?.steps || [];
  if (rawSteps.length > 0) return rawSteps;
  const legacyFields = (form.schema as any)?.fields;
  if (Array.isArray(legacyFields) && legacyFields.length > 0) {
    return [{ id: 'step-1', title: form.title, fields: legacyFields }];
  }
  return [];
}

export function isFieldConditionallyVisible(
  field: FormField,
  fieldsById: Record<string, FormField>,
  values: Record<string, any>,
): boolean {
  const rule = field.conditional_rule;
  if (!rule || !rule.field_id) return true;
  const target = fieldsById[rule.field_id];
  if (!target) return true;

  const raw = values[target.name];
  const actual = Array.isArray(raw) ? raw.join(',') : String(raw ?? '');
  const expected = String(rule.value ?? '');

  switch (rule.operator) {
    case 'not_equals':
      return actual.trim().toLowerCase() !== expected.trim().toLowerCase();
    case 'contains':
      return actual.toLowerCase().includes(expected.toLowerCase());
    case 'equals':
    default:
      return actual.trim().toLowerCase() === expected.trim().toLowerCase();
  }
}

export default function BuilderFormRenderer({
  form,
  pageSlug,
  primaryColor = '#166534',
  isTestMode = false,
  submitButtonOverride,
}: BuilderFormRendererProps) {
  const { locale } = useI18n();
  const [activeStepIndex, setActiveStepIndex] = useState(0);
  const [formData, setFormData] = useState<Record<string, any>>({});
  const [ratings, setRatings] = useState<Record<string, number>>({});
  const [isSubmitting, setIsSubmitting] = useState(false);
  const [submitSuccess, setSubmitSuccess] = useState<string | null>(null);
  const [submitError, setSubmitError] = useState<string | null>(null);

  const steps = useMemo(() => resolveFormSteps(form), [form]);
  const isArabic = useMemo(() => {
    const langSetting = form.settings?.language;
    if (langSetting === 'ar') return true;
    if (langSetting === 'en') return false;
    if (typeof window !== 'undefined') {
      const qLang = new URLSearchParams(window.location.search).get('lang');
      if (qLang === 'ar') return true;
      if (qLang === 'en') return false;
    }
    if (hasArabicText(form.title) || hasArabicText(form.settings?.submit_button_text)) return true;
    const firstField = steps[0]?.fields?.[0];
    if (hasArabicText(firstField?.label)) return true;
    return locale === 'ar-SA';
  }, [form, steps, locale]);

  const tr = (en: string, ar: string) => (isArabic ? ar : en);

  const fieldsById = useMemo(() => {
    const map: Record<string, FormField> = {};
    steps.forEach((s) => (s.fields || []).forEach((f) => { map[f.id] = f; }));
    return map;
  }, [steps]);

  const currentStep = steps[activeStepIndex] || steps[0];
  const isMultiStep = Boolean(form.schema?.is_multi_step) && steps.length > 1;
  const isLastStep = activeStepIndex >= Math.max(0, steps.length - 1);

  const visibleFields = useMemo(
    () => (currentStep?.fields || []).filter((f) => isFieldConditionallyVisible(f, fieldsById, formData)),
    [currentStep, fieldsById, formData],
  );

  const handleInputChange = (name: string, val: any) => {
    setFormData((prev) => ({ ...prev, [name]: val }));
    if (submitError) setSubmitError(null);
  };

  const handleRatingChange = (name: string, stars: number) => {
    setRatings((prev) => ({ ...prev, [name]: stars }));
    setFormData((prev) => ({ ...prev, [name]: stars }));
    if (submitError) setSubmitError(null);
  };

  const validateCurrentStep = (): string | null => {
    for (const field of visibleFields) {
      const val = formData[field.name];
      const isEmpty =
        val === undefined ||
        val === null ||
        (typeof val === 'string' && val.trim() === '') ||
        (Array.isArray(val) && val.length === 0);

      if (field.required && isEmpty) {
        return tr(
          `Please answer the required field: "${field.label}".`,
          `يرجى تعبئة الحقل المطلوب: «${field.label}».`,
        );
      }

      if (!isEmpty && field.type === 'email') {
        const emailOk = /^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(String(val).trim());
        if (!emailOk) {
          return tr(
            `Please enter a valid email address for "${field.label}".`,
            `يرجى إدخال بريد إلكتروني صحيح في حقل «${field.label}».`,
          );
        }
      }

      if (!isEmpty && field.type === 'phone') {
        const digits = String(val).replace(/\D/g, '');
        if (digits.length < 7) {
          return tr(
            `Please enter a valid phone number for "${field.label}".`,
            `يرجى إدخال رقم هاتف صحيح في حقل «${field.label}».`,
          );
        }
      }
    }
    return null;
  };

  const handleNextOrSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    const validationErr = validateCurrentStep();
    if (validationErr) {
      setSubmitError(validationErr);
      return;
    }

    if (!isLastStep) {
      setActiveStepIndex((prev) => prev + 1);
      return;
    }

    try {
      setIsSubmitting(true);
      setSubmitError(null);

      const payload: Record<string, any> = {
        ...formData,
        ...ratings,
        form_id: form.id,
        ...(pageSlug ? { _page_slug: pageSlug } : {}),
        ...(isTestMode || form.settings?.test_mode ? { _is_test: true } : {}),
      };

      const targetSlug = form.slug || pageSlug || String(form.id);
      const res = await pageBuilderApi.submitPublicForm(targetSlug, payload);

      if (res.success) {
        const msg =
          res.data?.thank_you_message ||
          res.message ||
          form.settings?.thank_you_message ||
          tr('Thank you! Your response has been received.', 'شكراً لك! تم استلام إجابتك بنجاح.');
        setSubmitSuccess(msg);

        const redirect = res.data?.redirect_url || (!isTestMode && !form.settings?.test_mode ? form.settings?.redirect_url : null);
        if (redirect) {
          setTimeout(() => {
            window.location.href = redirect;
          }, 1500);
        }
      }
    } catch (err: any) {
      setSubmitError(
        err.response?.data?.message ||
          tr('Failed to submit form. Please check your answers.', 'تعذر إرسال النموذج. يرجى التحقق من إجاباتك.'),
      );
    } finally {
      setIsSubmitting(false);
    }
  };

  if (submitSuccess) {
    return (
      <div className="py-8 text-center space-y-3" dir={isArabic ? 'rtl' : 'ltr'}>
        <div className="w-14 h-14 rounded-full bg-emerald-50 text-[#166534] flex items-center justify-center mx-auto shadow-xs">
          <CheckCircle2 size={32} />
        </div>
        <h2 className="text-lg font-black text-slate-800">{tr('Thank You!', 'شكراً لك!')}</h2>
        <p className="text-xs text-slate-600 max-w-sm mx-auto leading-relaxed">{submitSuccess}</p>
        {(isTestMode || form.settings?.test_mode) && (
          <p className="text-[11px] font-bold text-amber-700 bg-amber-50 border border-amber-200 rounded-lg px-3 py-1.5 inline-block">
            {tr('Test mode submission recorded separately (no CRM contact or message sent).', 'تم تسجيل الإرسال التجريبي بشكل منفصل (دون إنشاء جهة اتصال أو إرسال رسائل).')}
          </p>
        )}
      </div>
    );
  }

  return (
    <form onSubmit={handleNextOrSubmit} noValidate className="space-y-5 text-xs" dir={isArabic ? 'rtl' : 'ltr'}>
      {isMultiStep && (
        <div className="space-y-1.5 pb-2 border-b border-slate-100">
          <div className="flex items-center justify-between text-[11px] font-bold text-slate-500">
            <span>
              {tr(`Step ${activeStepIndex + 1} of ${steps.length}`, `الخطوة ${activeStepIndex + 1} من ${steps.length}`)}
              {currentStep?.title ? `: ${currentStep.title}` : ''}
            </span>
            <span>{Math.round(((activeStepIndex + 1) / steps.length) * 100)}%</span>
          </div>
          <div className="w-full h-1.5 bg-slate-200 rounded-full overflow-hidden">
            <div
              className="h-full transition-all duration-300 rounded-full"
              style={{ width: `${((activeStepIndex + 1) / steps.length) * 100}%`, backgroundColor: primaryColor }}
            />
          </div>
        </div>
      )}

      {submitError && (
        <div className="p-3 rounded-xl bg-rose-50 border border-rose-200 text-rose-700 font-medium">
          {submitError}
        </div>
      )}

      <div className="space-y-4">
        {visibleFields.map((field: FormField) => (
          <div key={field.id} className="space-y-1.5 text-start">
            <label className="font-bold text-slate-700 block">
              {field.label} {field.required && <span className="text-rose-500">*</span>}
            </label>

            {['text', 'email', 'phone', 'number', 'date'].includes(field.type) && (
              <input
                type={field.type === 'phone' ? 'tel' : field.type}
                required={field.required}
                placeholder={field.placeholder || tr(`Enter ${field.label}...`, `أدخل ${field.label}...`)}
                value={formData[field.name] || ''}
                onChange={(e) => handleInputChange(field.name, e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#166534] focus:bg-white text-xs"
              />
            )}

            {field.type === 'textarea' && (
              <textarea
                rows={3}
                required={field.required}
                placeholder={field.placeholder || tr('Type here...', 'اكتب هنا...')}
                value={formData[field.name] || ''}
                onChange={(e) => handleInputChange(field.name, e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#166534] focus:bg-white text-xs"
              />
            )}

            {field.type === 'dropdown' && (
              <select
                required={field.required}
                value={formData[field.name] || ''}
                onChange={(e) => handleInputChange(field.name, e.target.value)}
                className="w-full px-3.5 py-2.5 bg-slate-50 border border-slate-200 rounded-xl text-slate-800 focus:outline-none focus:ring-1 focus:ring-[#166534] focus:bg-white text-xs"
              >
                <option value="">{tr('Select an option...', 'اختر خياراً...')}</option>
                {(field.options || []).map((opt, i) => (
                  <option key={i} value={opt}>
                    {opt}
                  </option>
                ))}
              </select>
            )}

            {field.type === 'radio' && (
              <div className="space-y-1.5 pt-1">
                {(field.options || []).map((opt, i) => (
                  <label
                    key={i}
                    className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer font-medium text-slate-700"
                  >
                    <input
                      type="radio"
                      name={field.name}
                      required={field.required}
                      checked={formData[field.name] === opt}
                      onChange={() => handleInputChange(field.name, opt)}
                      className="text-[#166534] focus:ring-[#166534]"
                    />
                    <span>{opt}</span>
                  </label>
                ))}
              </div>
            )}

            {field.type === 'checkbox' && (
              <div className="space-y-1.5 pt-1">
                {(field.options || []).map((opt, i) => {
                  const currentArr = (formData[field.name] as string[]) || [];
                  const isChecked = currentArr.includes(opt);
                  return (
                    <label
                      key={i}
                      className="flex items-center gap-2 p-2.5 rounded-xl border border-slate-200 hover:bg-slate-50 cursor-pointer font-medium text-slate-700"
                    >
                      <input
                        type="checkbox"
                        checked={isChecked}
                        onChange={(e) => {
                          if (e.target.checked) {
                            handleInputChange(field.name, [...currentArr, opt]);
                          } else {
                            handleInputChange(
                              field.name,
                              currentArr.filter((item) => item !== opt),
                            );
                          }
                        }}
                        className="rounded text-[#166534] focus:ring-[#166534]"
                      />
                      <span>{opt}</span>
                    </label>
                  );
                })}
              </div>
            )}

            {field.type === 'rating' && (
              <div className="flex items-center gap-2 pt-1">
                {[1, 2, 3, 4, 5].map((star) => (
                  <button
                    key={star}
                    type="button"
                    onClick={() => handleRatingChange(field.name, star)}
                    className="p-1 hover:scale-110 transition-transform cursor-pointer"
                  >
                    <Star
                      size={28}
                      className={
                        star <= (ratings[field.name] || 0) ? 'fill-amber-400 text-amber-400' : 'text-slate-300'
                      }
                    />
                  </button>
                ))}
                <span className="text-xs font-bold text-slate-600 px-2">
                  {ratings[field.name]
                    ? tr(`${ratings[field.name]} of 5 Stars`, `${ratings[field.name]} من 5 نجوم`)
                    : tr('Click to rate', 'اضغط للتقييم')}
                </span>
              </div>
            )}

            {field.type === 'yes_no' && (
              <div className="flex items-center gap-3 pt-1">
                {[
                  { value: 'Yes', label: tr('Yes', 'نعم') },
                  { value: 'No', label: tr('No', 'لا') },
                ].map((choice) => (
                  <button
                    key={choice.value}
                    type="button"
                    onClick={() => handleInputChange(field.name, choice.value)}
                    className={`flex-1 py-2.5 rounded-xl font-bold border transition-all cursor-pointer ${
                      formData[field.name] === choice.value
                        ? 'bg-emerald-50 border-[#166534] text-[#166534] shadow-xs'
                        : 'bg-slate-50 border-slate-200 text-slate-700 hover:bg-slate-100'
                    }`}
                  >
                    {choice.label}
                  </button>
                ))}
              </div>
            )}

            {field.help_text && <p className="text-[11px] text-slate-400">{field.help_text}</p>}
          </div>
        ))}
      </div>

      {/* Honeypot anti-spam field */}
      <input
        type="text"
        name="_hp_name"
        value={formData._hp_name || ''}
        onChange={(e) => handleInputChange('_hp_name', e.target.value)}
        className="hidden"
        tabIndex={-1}
        autoComplete="off"
      />

      <div className="flex items-center justify-between gap-3 pt-4 border-t border-slate-100">
        {isMultiStep && activeStepIndex > 0 ? (
          <button
            type="button"
            onClick={() => setActiveStepIndex((prev) => prev - 1)}
            className="px-4 py-2.5 bg-slate-100 hover:bg-slate-200 text-slate-700 font-bold rounded-xl flex items-center gap-1.5 transition-colors cursor-pointer"
          >
            <ChevronLeft size={16} className={isArabic ? 'rotate-180' : ''} />
            <span>{tr('Back', 'السابق')}</span>
          </button>
        ) : (
          <div />
        )}

        <button
          type="submit"
          disabled={isSubmitting}
          className="px-6 py-2.5 text-white font-bold rounded-xl shadow-md transition-all flex items-center gap-2 cursor-pointer disabled:opacity-50"
          style={{ backgroundColor: primaryColor }}
        >
          {isSubmitting ? (
            <>
              <RefreshCw size={14} className="animate-spin text-white" />
              <span>{tr('Submitting...', 'جاري الإرسال...')}</span>
            </>
          ) : isLastStep ? (
            <>
              <Send size={14} />
              <span>{submitButtonOverride || form.settings?.submit_button_text || tr('Submit', 'إرسال')}</span>
            </>
          ) : (
            <>
              <span>{tr('Continue', 'متابعة')}</span>
              <ChevronRight size={16} className={isArabic ? 'rotate-180' : ''} />
            </>
          )}
        </button>
      </div>
    </form>
  );
}
