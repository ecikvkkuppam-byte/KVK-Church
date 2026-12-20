import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Calendar, MapPin } from 'lucide-react';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { ResilientImage } from '../../components/ResilientImage.tsx';

export function EventsPage({ lang }: { lang: LangCode }) {
  const t = UI_STRINGS[lang];
  const [events, setEvents] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);
  const [tab, setTab] = useState<'upcoming' | 'past'>('upcoming');

  const loadEvents = () => {
    setLoading(true);
    setError(null);
    fetch('/api/public/events', { cache: 'no-store' })
      .then(async (r) => {
        if (!r.ok) {
          throw new Error(
            lang === 'ta'
              ? 'நிகழ்வுகளைப் பதிவேற்ற முடியவில்லை. சிறிது நேரம் கழித்து மீண்டும் முயற்சிக்கவும்.'
              : 'Unable to load events right now. Please try again shortly.'
          );
        }
        return r.json();
      })
      .then((data) => setEvents(Array.isArray(data) ? data : []))
      .catch((err: any) => {
        setEvents([]);
        setError(
          err?.message ||
            (lang === 'ta'
              ? 'நிகழ்வுகளைப் பதிவேற்ற முடியவில்லை.'
              : 'Unable to load events right now.')
        );
      })
      .finally(() => setLoading(false));
  };

  useEffect(() => {
    loadEvents();
  }, [lang]);

  const upcoming = useMemo(
    () => events.filter((e) => e.status === 'published'),
    [events]
  );
  const past = useMemo(
    () => events.filter((e) => e.status === 'archived'),
    [events]
  );

  const visible = tab === 'upcoming' ? upcoming : past;

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${t.events.title} | E.C.I St. Matthew's Church`}
        description={t.events.subtitle}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 border-b border-[#E5E7EB] pb-6">
          <div className="space-y-2">
            <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17365D]">
              {t.events.title}
            </h1>
            <p className="text-sm sm:text-base text-[#6B7280]">{t.events.subtitle}</p>
          </div>

          <div className="flex items-center gap-1 p-1 bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl shrink-0">
            <button
              type="button"
              onClick={() => setTab('upcoming')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'upcoming'
                  ? 'bg-[#17365D] text-white'
                  : 'text-[#6B7280] hover:text-[#202938]'
              }`}
            >
              {t.events.upcomingTab}
            </button>
            <button
              type="button"
              onClick={() => setTab('past')}
              className={`px-4 py-2 rounded-lg text-xs sm:text-sm font-semibold transition-colors whitespace-nowrap cursor-pointer ${
                tab === 'past'
                  ? 'bg-[#17365D] text-white'
                  : 'text-[#6B7280] hover:text-[#202938]'
              }`}
            >
              {t.events.pastTab}
            </button>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {[0, 1].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-2xl border border-red-200 bg-red-50 p-10 text-center space-y-4">
            <p className="text-sm text-red-700">{error}</p>
            <button
              type="button"
              onClick={loadEvents}
              className="px-4 py-2 rounded-lg bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] cursor-pointer"
            >
              {lang === 'ta' ? 'மீண்டும் முயற்சிக்கவும்' : 'Retry'}
            </button>
          </div>
        ) : visible.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-12 text-center text-sm text-[#6B7280]">
            {tab === 'upcoming' ? t.events.noUpcoming : t.events.noPast}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
            {visible.map((ev) => {
              const tr = resolveTranslation(ev.translations, lang);
              const dt = new Date(ev.startAt);
              const formattedDate = dt.toLocaleString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
                dateStyle: 'medium',
                timeStyle: 'short',
              });
              return (
                <Link
                  key={ev.id}
                  to={`/${lang}/events/${ev.id}`}
                  className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden hover:border-[#17365D]/40 transition-colors flex flex-col"
                >
                  <ResilientImage
                    src={ev.bannerUrl}
                    alt={tr.item?.title || 'Event banner'}
                    aspectClass="aspect-[16/9]"
                  />
                  <div className="p-6 space-y-3 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <div className="flex flex-wrap items-center gap-2 text-xs text-[#6B7280] tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-[#C8A45D]" aria-hidden="true" />
                        <span>{formattedDate}</span>
                        <span aria-hidden="true">·</span>
                        <MapPin className="w-3.5 h-3.5 text-[#C8A45D]" aria-hidden="true" />
                        <span>{ev.venue}</span>
                      </div>
                      <h2 className="font-display text-xl font-semibold text-[#202938]">
                        {tr.item?.title}
                      </h2>
                      <p className="text-sm text-[#6B7280] line-clamp-3 leading-relaxed">
                        {tr.item?.description}
                      </p>
                    </div>
                    <span className="text-xs font-semibold text-[#17365D]">
                      {t.sections.readMore} →
                    </span>
                  </div>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
