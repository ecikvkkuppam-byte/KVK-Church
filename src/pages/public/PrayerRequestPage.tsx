import React, { useState } from 'react';
import { CheckCircle2, Lock } from 'lucide-react';
import { LangCode } from '../../utils/bilingual.ts';
import { prayerRequestSchema } from '../../utils/validation.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { SeoSync } from '../../components/SeoSync.tsx';

export function PrayerRequestPage({ lang }: { lang: LangCode }) {
  const t = UI_STRINGS[lang].prayer;
  const [name, setName] = useState('');
  const [contact, setContact] = useState('');
  const [requestText, setRequestText] = useState('');
  const [consent, setConsent] = useState(false);
  const [website, setWebsite] = useState(''); // Honeypot spam protection
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [submitted, setSubmitted] = useState(false);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const parsed = prayerRequestSchema.safeParse({
      name,
      contact,
      requestText,
      consent,
      website,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your input.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/prayer-requests', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Submission failed.');
      setSubmitted(true);
      setName('');
      setContact('');
      setRequestText('');
      setConsent(false);
    } catch (err: any) {
      setError(err.message || 'Unable to submit prayer request.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${t.title} | E.C.I St. Matthew's Church`}
        description={t.subtitle}
      />

      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-2 border-b border-[#E5E7EB] pb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17365D]">
            {t.title}
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280] leading-relaxed">{t.subtitle}</p>
        </div>

        {submitted ? (
          <div className="bg-[#FFFFFF] border border-[#287D54]/40 rounded-2xl p-8 text-center space-y-4">
            <CheckCircle2 className="w-10 h-10 text-[#287D54] mx-auto" />
            <h2 className="font-display text-2xl font-semibold text-[#17365D]">
              {t.successTitle}
            </h2>
            <p className="text-sm text-[#6B7280] max-w-md mx-auto">{t.successBody}</p>
            <button
              type="button"
              onClick={() => setSubmitted(false)}
              className="px-5 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] min-h-[44px] cursor-pointer"
            >
              {t.sendAnother}
            </button>
          </div>
        ) : (
          <form
            onSubmit={handleSubmit}
            noValidate
            className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 space-y-5"
          >
            {/* Honeypot anti-spam field */}
            <div className="hidden" aria-hidden="true">
              <label htmlFor="prayer-website">Website</label>
              <input
                id="prayer-website"
                type="text"
                tabIndex={-1}
                autoComplete="off"
                value={website}
                onChange={(e) => setWebsite(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
              <div>
                <label
                  htmlFor="prayer-name"
                  className="block text-sm font-medium text-[#202938] mb-1.5"
                >
                  {t.nameLabel}
                </label>
                <input
                  id="prayer-name"
                  type="text"
                  value={name}
                  onChange={(e) => setName(e.target.value)}
                  placeholder={t.namePlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
                />
              </div>

              <div>
                <label
                  htmlFor="prayer-contact"
                  className="block text-sm font-medium text-[#202938] mb-1.5"
                >
                  {t.contactLabel}
                </label>
                <input
                  id="prayer-contact"
                  type="text"
                  value={contact}
                  onChange={(e) => setContact(e.target.value)}
                  placeholder={t.contactPlaceholder}
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
                />
              </div>
            </div>

            <div>
              <label
                htmlFor="prayer-request-text"
                className="block text-sm font-medium text-[#202938] mb-1.5"
              >
                {t.requestLabel} <span className="text-red-600">*</span>
              </label>
              <textarea
                id="prayer-request-text"
                required
                rows={5}
                value={requestText}
                onChange={(e) => setRequestText(e.target.value)}
                placeholder={t.requestPlaceholder}
                className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D]"
              />
            </div>

            <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E7EB] p-4 space-y-3">
              <div className="flex items-start gap-2.5 text-xs text-[#6B7280]">
                <Lock className="w-4 h-4 text-[#17365D] shrink-0 mt-0.5" aria-hidden="true" />
                <span>{t.privacyNote}</span>
              </div>

              <label className="flex items-start gap-3 cursor-pointer">
                <input
                  type="checkbox"
                  checked={consent}
                  onChange={(e) => setConsent(e.target.checked)}
                  className="mt-1 w-4 h-4 accent-[#17365D]"
                />
                <span className="text-sm text-[#202938]">{t.consentLabel}</span>
              </label>
            </div>

            {error && (
              <div
                role="alert"
                className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-sm text-red-700"
              >
                {error}
              </div>
            )}

            <button
              type="submit"
              disabled={submitting}
              className="w-full sm:w-auto px-6 py-3 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 transition-colors min-h-[44px] cursor-pointer"
            >
              {submitting ? t.submitting : t.submit}
            </button>
          </form>
        )}
      </div>
    </>
  );
}
