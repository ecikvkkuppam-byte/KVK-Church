import React, { useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Calendar, ExternalLink, MapPin } from 'lucide-react';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { ResilientImage } from '../../components/ResilientImage.tsx';
import { TranslationFallbackNotice } from '../../components/TranslationFallbackNotice.tsx';

export function EventDetailPage({ lang }: { lang: LangCode }) {
  const { id } = useParams();
  const t = UI_STRINGS[lang];
  const [ev, setEv] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/public/events/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setEv)
      .finally(() => setLoading(false));
  }, [id]);

  const tr = resolveTranslation(ev?.translations, lang);

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="h-80 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
      </div>
    );
  }

  if (!ev) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#17365D]">
          {t.common.notFoundTitle}
        </h1>
        <Link to={`/${lang}/events`} className="text-sm font-semibold text-[#17365D] hover:underline">
          {t.events.backToEvents}
        </Link>
      </div>
    );
  }

  const startFormatted = new Date(ev.startAt).toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
    dateStyle: 'full',
    timeStyle: 'short',
  });

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${tr.item?.title || 'Event'} | E.C.I St. Matthew's Church`}
        description={tr.item?.description || ev.venue}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <Link
          to={`/${lang}/events`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#17365D] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.events.backToEvents}</span>
        </Link>

        <TranslationFallbackNotice lang={lang} visible={tr.isFallback} />

        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden">
          <ResilientImage
            src={ev.bannerUrl}
            alt={tr.item?.title || 'Event banner'}
            aspectClass="aspect-[16/9]"
          />
          <div className="p-6 sm:p-8 space-y-5">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#17365D]">
              {tr.item?.title}
            </h1>

            <div className="flex flex-col sm:flex-row sm:items-center gap-4 text-sm text-[#6B7280] tabular-nums">
              <div className="inline-flex items-center gap-2">
                <Calendar className="w-4 h-4 text-[#C8A45D]" />
                <span>{startFormatted}</span>
              </div>
              <div className="inline-flex items-center gap-2">
                <MapPin className="w-4 h-4 text-[#C8A45D]" />
                <span>{ev.venue}</span>
              </div>
            </div>

            <p className="text-base text-[#202938] leading-relaxed whitespace-pre-line">
              {tr.item?.description}
            </p>

            {(ev.registrationUrl || ev.mapsUrl) && (
              <div className="pt-4 border-t border-[#E5E7EB] flex flex-wrap items-center gap-3">
                {ev.registrationUrl && (
                  <a
                    href={ev.registrationUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] min-h-[44px]"
                  >
                    <span>{t.events.register}</span>
                    <ExternalLink className="w-4 h-4" />
                  </a>
                )}
                {ev.mapsUrl && (
                  <a
                    href={ev.mapsUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#E5E7EB] text-[#202938] text-sm font-semibold hover:bg-[#FAF9F6] min-h-[44px]"
                  >
                    <MapPin className="w-4 h-4" />
                    <span>{t.events.directions}</span>
                  </a>
                )}
              </div>
            )}
          </div>
        </div>
      </div>
    </>
  );
}
