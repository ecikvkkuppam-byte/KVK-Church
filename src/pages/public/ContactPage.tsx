import React, { useState } from 'react';
import { CheckCircle2, Mail, MapPin, MessageCircle, Phone } from 'lucide-react';
import { LangCode } from '../../utils/bilingual.ts';
import { contactFormSchema } from '../../utils/validation.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { useSite } from '../../contexts/SiteContext.tsx';
import { SeoSync } from '../../components/SeoSync.tsx';
import { ChurchLocationMap } from '../../components/ChurchLocationMap.tsx';

export function ContactPage({ lang }: { lang: LangCode }) {
  const { data } = useSite();
  const s = data?.settings;
  const t = UI_STRINGS[lang];

  const [name, setName] = useState('');
  const [email, setEmail] = useState('');
  const [phone, setPhone] = useState('');
  const [subject, setSubject] = useState('');
  const [message, setMessage] = useState('');
  const [website, setWebsite] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [sent, setSent] = useState(false);

  const whatsappHref = s?.whatsappNumber
    ? `https://wa.me/${s.whatsappNumber.replace(/[^0-9]/g, '')}`
    : null;

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);
    const parsed = contactFormSchema.safeParse({
      name,
      email,
      phone,
      subject,
      message,
      website,
    });
    if (!parsed.success) {
      setError(parsed.error.issues[0]?.message || 'Please check your input.');
      return;
    }

    setSubmitting(true);
    try {
      const res = await fetch('/api/public/contact', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify(parsed.data),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Failed to send message.');
      setSent(true);
      setName('');
      setEmail('');
      setPhone('');
      setSubject('');
      setMessage('');
    } catch (err: any) {
      setError(err.message || 'Unable to send message.');
    } finally {
      setSubmitting(false);
    }
  };

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${t.contact.title} | E.C.I St. Matthew's Church`}
        description={t.contact.subtitle}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="space-y-2 border-b border-[#E5E7EB] pb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17365D]">
            {t.contact.title}
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280]">{t.contact.subtitle}</p>
        </div>

        <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
          {/* Official Administrator-Configured Contact Info */}
          <div className="lg:col-span-5 space-y-6">
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 space-y-5">
              <div className="flex items-start gap-3">
                <MapPin className="w-5 h-5 text-[#C8A45D] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-[#17365D]">
                    {t.contact.addressLabel}
                  </h2>
                  <p className="text-sm text-[#202938] mt-1">
                    {(lang === 'ta' ? s?.addressTa : s?.addressEn) || t.contact.notConfigured}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Phone className="w-5 h-5 text-[#C8A45D] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-[#17365D]">
                    {t.contact.phoneLabel}
                  </h2>
                  <p className="text-sm text-[#202938] mt-1 tabular-nums">
                    {s?.phone ? (
                      <a href={`tel:${s.phone}`} className="hover:underline">
                        {s.phone}
                      </a>
                    ) : (
                      <span className="text-[#6B7280]">{t.contact.notConfigured}</span>
                    )}
                  </p>
                </div>
              </div>

              <div className="flex items-start gap-3">
                <Mail className="w-5 h-5 text-[#C8A45D] shrink-0 mt-0.5" />
                <div>
                  <h2 className="text-sm font-semibold text-[#17365D]">
                    {t.contact.emailLabel}
                  </h2>
                  <p className="text-sm text-[#202938] mt-1">
                    {s?.email ? (
                      <a href={`mailto:${s.email}`} className="hover:underline">
                        {s.email}
                      </a>
                    ) : (
                      <span className="text-[#6B7280]">{t.contact.notConfigured}</span>
                    )}
                  </p>
                </div>
              </div>

              {(whatsappHref || s?.googleMapsUrl) && (
                <div className="pt-3 border-t border-[#E5E7EB] flex flex-wrap gap-3">
                  {whatsappHref && (
                    <a
                      href={whatsappHref}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl bg-[#287D54] text-white text-xs sm:text-sm font-semibold hover:opacity-95 min-h-[44px]"
                    >
                      <MessageCircle className="w-4 h-4" />
                      <span>{t.contact.whatsappCta}</span>
                    </a>
                  )}
                  {s?.googleMapsUrl && (
                    <a
                      href={s.googleMapsUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#17365D] text-[#17365D] text-xs sm:text-sm font-semibold hover:bg-[#17365D]/5 min-h-[44px]"
                    >
                      <MapPin className="w-4 h-4" />
                      <span>{t.contact.mapsCta}</span>
                    </a>
                  )}
                </div>
              )}
            </div>

            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
              <h2 className="font-display text-xl font-semibold text-[#17365D]">
                {t.sections.worshipSchedule}
              </h2>
              <div className="divide-y divide-[#E5E7EB] text-sm">
                {(s?.worshipSchedule || []).map((item, idx) => (
                  <div key={idx} className="py-2.5 flex items-center justify-between gap-3">
                    <span className="font-medium text-[#202938]">
                      {lang === 'ta' ? item.dayTa : item.dayEn}
                    </span>
                    <span className="font-mono text-xs text-[#17365D] tabular-nums shrink-0">
                      {item.time}
                    </span>
                  </div>
                ))}
              </div>
            </div>
          </div>

          {/* Contact Form */}
          <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8">
            <h2 className="font-display text-2xl font-semibold text-[#17365D] mb-6">
              {t.contact.formTitle}
            </h2>

            {sent ? (
              <div className="rounded-xl border border-[#287D54]/40 bg-[#FAF9F6] p-6 text-center space-y-3">
                <CheckCircle2 className="w-8 h-8 text-[#287D54] mx-auto" />
                <p className="text-sm font-medium text-[#202938]">{t.contact.sentSuccess}</p>
                <button
                  type="button"
                  onClick={() => setSent(false)}
                  className="px-4 py-2 rounded-lg bg-[#17365D] text-white text-xs font-semibold cursor-pointer"
                >
                  OK
                </button>
              </div>
            ) : (
              <form onSubmit={handleSubmit} noValidate className="space-y-4">
                <div className="hidden" aria-hidden="true">
                  <input
                    type="text"
                    tabIndex={-1}
                    autoComplete="off"
                    value={website}
                    onChange={(e) => setWebsite(e.target.value)}
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-name"
                    className="block text-sm font-medium text-[#202938] mb-1"
                  >
                    {t.contact.nameLabel} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-name"
                    type="text"
                    required
                    value={name}
                    onChange={(e) => setName(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
                  />
                </div>

                <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                  <div>
                    <label
                      htmlFor="contact-email"
                      className="block text-sm font-medium text-[#202938] mb-1"
                    >
                      {t.contact.emailOrPhoneLabel}
                    </label>
                    <input
                      id="contact-email"
                      type="email"
                      value={email}
                      onChange={(e) => setEmail(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
                    />
                  </div>
                  <div>
                    <label
                      htmlFor="contact-phone"
                      className="block text-sm font-medium text-[#202938] mb-1"
                    >
                      {t.contact.phoneInputLabel}
                    </label>
                    <input
                      id="contact-phone"
                      type="tel"
                      value={phone}
                      onChange={(e) => setPhone(e.target.value)}
                      className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
                    />
                  </div>
                </div>

                <div>
                  <label
                    htmlFor="contact-subject"
                    className="block text-sm font-medium text-[#202938] mb-1"
                  >
                    {t.contact.subjectLabel} <span className="text-red-600">*</span>
                  </label>
                  <input
                    id="contact-subject"
                    type="text"
                    required
                    value={subject}
                    onChange={(e) => setSubject(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
                  />
                </div>

                <div>
                  <label
                    htmlFor="contact-message"
                    className="block text-sm font-medium text-[#202938] mb-1"
                  >
                    {t.contact.messageLabel} <span className="text-red-600">*</span>
                  </label>
                  <textarea
                    id="contact-message"
                    required
                    rows={4}
                    value={message}
                    onChange={(e) => setMessage(e.target.value)}
                    className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D]"
                  />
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
                  className="px-6 py-3 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[44px] cursor-pointer"
                >
                  {submitting ? t.contact.sending : t.contact.send}
                </button>
              </form>
            )}
          </div>
        </div>

        {/* Interactive Google Maps Platform & Gemini Maps Grounding Section */}
        <ChurchLocationMap
          lang={lang}
          churchName={
            (lang === 'ta' ? s?.churchNameTa : s?.churchNameEn) || "E.C.I St. Matthew's Church"
          }
          addressText={(lang === 'ta' ? s?.addressTa : s?.addressEn) || t.contact.notConfigured}
          configuredLat={s?.latitude}
          configuredLng={s?.longitude}
          googleMapsUrl={s?.googleMapsUrl}
        />
      </div>
    </>
  );
}
