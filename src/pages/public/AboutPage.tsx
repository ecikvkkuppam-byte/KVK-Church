import React, { useEffect, useState } from 'react';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { useSite } from '../../contexts/SiteContext.tsx';
import { SeoSync } from '../../components/SeoSync.tsx';
import { ResilientImage } from '../../components/ResilientImage.tsx';
import { TranslationFallbackNotice } from '../../components/TranslationFallbackNotice.tsx';

export function AboutPage({ lang }: { lang: LangCode }) {
  const { data } = useSite();
  const t = UI_STRINGS[lang];
  const s = data?.settings;
  const [pageData, setPageData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    fetch('/api/public/pages/about')
      .then((r) => (r.ok ? r.json() : null))
      .then((json) => {
        if (active) setPageData(json);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const resolved = resolveTranslation(pageData?.translations, lang);
  const pageTitle =
    resolved.item?.seoTitle ||
    resolved.item?.title ||
    (lang === 'ta' ? 'எங்களைப் பற்றி | ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்' : "About Us | E.C.I St. Matthew's Church");

  return (
    <>
      <SeoSync
        lang={lang}
        title={pageTitle}
        description={
          resolved.item?.seoDescription ||
          (lang === 'ta' ? s?.taglineTa || '' : s?.taglineEn || '')
        }
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 sm:py-16 space-y-12">
        <div className="space-y-3 border-b border-[#E5E7EB] pb-8">
          <p className="text-xs font-semibold text-[#C8A45D]">
            {lang === 'ta' ? s?.churchNameTa : s?.churchNameEn}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17365D]">
            {resolved.item?.title || t.nav.about}
          </h1>
        </div>

        <TranslationFallbackNotice lang={lang} visible={resolved.isFallback} />

        {loading ? (
          <div className="h-48 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] animate-pulse" />
        ) : (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-10 space-y-6">
            <div className="text-base text-[#202938] leading-relaxed whitespace-pre-line max-w-prose">
              {resolved.item?.content}
            </div>
          </div>
        )}

        {/* Pastor & Leadership */}
        <section className="grid grid-cols-1 md:grid-cols-12 gap-8 items-stretch">
          <div className="md:col-span-5">
            <ResilientImage
              src="/src/assets/images/worship_bible_lectern_1795321417616.jpg"
              alt={t.sections.pastorWelcome}
              aspectClass="aspect-[4/3] md:h-full w-full rounded-2xl"
            />
          </div>
          <div className="md:col-span-7 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 flex flex-col justify-center space-y-4">
            <h2 className="font-display text-2xl font-semibold text-[#17365D]">
              {t.sections.pastorWelcome}
            </h2>
            <p className="text-sm font-semibold text-[#C8A45D]">
              {lang === 'ta' ? s?.pastorNameTa : s?.pastorNameEn}
            </p>
            <p className="text-sm sm:text-base text-[#202938] leading-relaxed">
              {lang === 'ta' ? s?.pastorMessageTa : s?.pastorMessageEn}
            </p>
          </div>
        </section>

        {/* Sanctuary Gallery */}
        <section className="space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#17365D]">
            {lang === 'ta' ? 'தேவாலயப் புகைப்படங்கள்' : 'Sanctuary Photographs'}
          </h2>
          <div className="grid grid-cols-1 sm:grid-cols-3 gap-4">
            <ResilientImage
              src="/src/assets/images/church_sanctuary_hero_1796538913140.jpg"
              alt={lang === 'ta' ? 'ஆலய உட்புறம்' : 'Church sanctuary interior'}
              className="rounded-xl w-full"
            />
            <ResilientImage
              src="/src/assets/images/fellowship_hall_gathering_1795321491103.jpg"
              alt={lang === 'ta' ? 'ஐக்கிய முற்றம்' : 'Church fellowship courtyard'}
              className="rounded-xl w-full"
            />
            <ResilientImage
              src="/src/assets/images/devotional_morning_light_1795321418538.jpg"
              alt={lang === 'ta' ? 'ஜெப அறை' : 'Quiet prayer chapel'}
              className="rounded-xl w-full"
            />
          </div>
        </section>

        {/* Worship Timings */}
        <section className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 space-y-4">
          <h2 className="font-display text-2xl font-semibold text-[#17365D]">
            {t.sections.worshipSchedule}
          </h2>
          <div className="divide-y divide-[#E5E7EB]">
            {(s?.worshipSchedule || []).map((row, idx) => (
              <div
                key={idx}
                className="py-3.5 flex flex-col sm:flex-row sm:items-center justify-between gap-2"
              >
                <div>
                  <p className="font-semibold text-[#202938]">
                    {lang === 'ta' ? row.dayTa : row.dayEn}
                  </p>
                  <p className="text-xs text-[#6B7280]">
                    {lang === 'ta' ? row.locationTa : row.locationEn}
                  </p>
                </div>
                <span className="font-mono text-sm text-[#17365D] tabular-nums">{row.time}</span>
              </div>
            ))}
          </div>
        </section>
      </div>
    </>
  );
}
