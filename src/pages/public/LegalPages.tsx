import { useEffect, useState } from 'react';
import { Navigate, useLocation } from 'react-router-dom';
import { FileText } from 'lucide-react';
import Navbar from '../../components/public/Navbar';
import Footer from '../../components/public/Footer';
import { SupportedLocale, useI18n } from '../../i18n';

export type LegalDocumentSlug = 'privacy' | 'terms' | 'support' | 'account-data-deletion' | 'subprocessors';

export function LegalDocumentPage({ slug }: { slug: LegalDocumentSlug }) {
  const { locale, isRtl } = useI18n();
  const [html, setHtml] = useState('');
  const [error, setError] = useState(false);
  const language = locale === 'ar-SA' ? 'ar' : 'en';

  useEffect(() => {
    window.scrollTo(0, 0);
    setHtml('');
    setError(false);
    const controller = new AbortController();
    fetch(`/legal/${language}/${slug}.html`, { signal: controller.signal })
      .then((response) => {
        if (!response.ok) throw new Error(`Unable to load legal document (${response.status})`);
        return response.text();
      })
      .then(setHtml)
      .catch((requestError) => {
        if (requestError.name !== 'AbortError') setError(true);
      });
    return () => controller.abort();
  }, [language, slug]);

  return (
    <div className="min-h-screen overflow-x-hidden bg-stone-50 text-slate-900" dir={isRtl ? 'rtl' : 'ltr'}>
      <Navbar />
      <main className="px-6 pb-20 pt-32 md:pt-40">
        <div className="mx-auto max-w-5xl">
          {error ? (
            <div className="rounded-2xl border border-red-200 bg-white p-10 text-center shadow-sm">
              <FileText className="mx-auto mb-4 text-red-600" size={28} />
              <h1 className="text-2xl font-bold">{isRtl ? 'تعذر تحميل المستند' : 'Document unavailable'}</h1>
              <p className="mt-2 text-sm text-slate-600">{isRtl ? 'يرجى المحاولة مرة أخرى أو التواصل مع الدعم.' : 'Please try again or contact support.'}</p>
            </div>
          ) : html ? (
            <div
              className="legal-document rounded-2xl border border-stone-200 bg-white p-6 shadow-sm sm:p-10 md:p-14 [&_.legal-page]:space-y-10 [&_h1]:text-3xl [&_h1]:font-extrabold [&_h1]:tracking-tight [&_h1]:text-[#12263A] sm:[&_h1]:text-5xl [&_.legal-meta]:!-mt-7 [&_.legal-meta]:text-sm [&_.legal-meta]:text-slate-500 [&_.legal-toc]:rounded-xl [&_.legal-toc]:border [&_.legal-toc]:border-emerald-100 [&_.legal-toc]:bg-emerald-50/60 [&_.legal-toc]:p-5 sm:[&_.legal-toc]:p-7 [&_.legal-toc_ol]:space-y-2 [&_.legal-toc_ol]:text-sm [&_section]:scroll-mt-28 [&_section]:space-y-4 [&_h2]:text-xl [&_h2]:font-bold [&_h2]:tracking-tight [&_h2]:text-[#12263A] sm:[&_h2]:text-2xl [&_h3]:text-base [&_h3]:font-semibold [&_h3]:text-[#12263A] sm:[&_h3]:text-lg [&_p]:text-[15px] [&_p]:leading-8 [&_p]:text-slate-600 [&_ul]:list-disc [&_ul]:space-y-2 [&_ul]:ps-6 [&_ul]:text-[15px] [&_ul]:leading-8 [&_ul]:text-slate-600 [&_ol]:list-decimal [&_ol]:space-y-2 [&_ol]:ps-6 [&_ol]:text-[15px] [&_ol]:leading-8 [&_ol]:text-slate-600 [&_a]:font-medium [&_a]:text-[#166534] [&_a]:underline [&_a]:decoration-emerald-300 [&_a]:underline-offset-4 hover:[&_a]:text-[#14532d] [&_strong]:font-semibold [&_strong]:text-slate-800 [&_.legal-table-wrap]:overflow-x-auto [&_.legal-table-wrap]:rounded-xl [&_.legal-table-wrap]:border [&_.legal-table-wrap]:border-stone-200 [&_table]:w-full [&_table]:border-collapse [&_table]:text-start [&_table]:text-sm [&_thead]:bg-stone-100 [&_th]:border-b [&_th]:border-stone-200 [&_th]:px-4 [&_th]:py-3 [&_th]:font-semibold [&_th]:text-[#12263A] [&_td]:border-b [&_td]:border-stone-100 [&_td]:px-4 [&_td]:py-3 [&_td]:align-top [&_td]:text-slate-600 [&_tr:last-child_td]:border-b-0 [&_.legal-callout]:rounded-xl [&_.legal-callout]:border [&_.legal-callout]:border-emerald-200 [&_.legal-callout]:bg-emerald-50/50 [&_.legal-callout]:p-5"
              dangerouslySetInnerHTML={{ __html: html }}
            />
          ) : (
            <div className="space-y-5 rounded-2xl border border-stone-200 bg-white p-10 shadow-sm" aria-live="polite">
              <div className="h-10 w-2/3 animate-pulse rounded bg-stone-200" />
              <div className="h-4 w-1/3 animate-pulse rounded bg-stone-100" />
              <div className="h-32 animate-pulse rounded-xl bg-stone-100" />
              <span className="sr-only">{isRtl ? 'جارٍ تحميل المستند' : 'Loading document'}</span>
            </div>
          )}
        </div>
      </main>
      <Footer />
    </div>
  );
}

export function LocalizedLegalRedirect({ locale, slug }: { locale: SupportedLocale; slug: LegalDocumentSlug }) {
  const setLocale = useI18n((state) => state.setLocale);
  const { hash } = useLocation();
  useEffect(() => setLocale(locale), [locale, setLocale]);
  return <Navigate to={`/${slug}${hash}`} replace />;
}

export const PrivacyPage = () => <LegalDocumentPage slug="privacy" />;
export const TermsPage = () => <LegalDocumentPage slug="terms" />;
export const SupportPage = () => <LegalDocumentPage slug="support" />;
export const AccountDataDeletionPage = () => <LegalDocumentPage slug="account-data-deletion" />;
export const SubprocessorsPage = () => <LegalDocumentPage slug="subprocessors" />;
