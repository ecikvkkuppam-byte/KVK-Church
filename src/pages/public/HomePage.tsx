import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, BookOpen, Calendar, MapPin, Play, HeartHandshake } from 'lucide-react';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { useSite } from '../../contexts/SiteContext.tsx';
import { SeoSync } from '../../components/SeoSync.tsx';
import { ResilientImage } from '../../components/ResilientImage.tsx';

export function HomePage({ lang }: { lang: LangCode }) {
  const { data, loading, error, reload } = useSite();
  const t = UI_STRINGS[lang];
  const s = data?.settings;

  const churchName =
    lang === 'ta'
      ? s?.churchNameTa || 'இ.சி.ஐ தூய மத்தேயு தேவாலயம்'
      : s?.churchNameEn || "E.C.I St. Matthew's Church";
  const secondaryName =
    lang === 'ta'
      ? s?.churchNameEn || "E.C.I St. Matthew's Church"
      : s?.churchNameTa || 'இ.சி.ஐ தூய மத்தேயு தேவாலயம்';
  const tagline =
    lang === 'ta'
      ? s?.taglineTa || 'விசுவாசத்தில் வளர்ந்து, அவருடைய அன்பைப் பகிர்வோம்'
      : s?.taglineEn || 'Growing in Faith, Sharing His Love';

  const seoTitle =
    lang === 'ta'
      ? s?.seoTitleTa || "இ.சி.ஐ தூய மத்தேயு தேவாலயம் | E.C.I St. Matthew's Church"
      : s?.seoTitleEn || "E.C.I St. Matthew's Church | Growing in Faith, Sharing His Love";
  const seoDesc =
    lang === 'ta'
      ? s?.seoDescriptionTa || tagline
      : s?.seoDescriptionEn || tagline;

  const latestSermon = data?.latestSermon;
  const sermonTrans = resolveTranslation(latestSermon?.translations, lang);
  const dailyVerse = data?.dailyVerse;
  const verseTrans = resolveTranslation(dailyVerse?.translations, lang);

  return (
    <>
      <SeoSync lang={lang} title={seoTitle} description={seoDesc} />

      {/* Hero Section: Full-width Sanctuary Focal Anchor */}
      <section className="relative bg-[#17365D] text-white overflow-hidden">
        <div className="absolute inset-0">
          <img
            src="/src/assets/images/church_sanctuary_hero_1796538913140.jpg"
            alt={churchName}
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover object-center opacity-50"
          />
          <div className="absolute inset-0 bg-gradient-to-t from-[#17365D] via-[#17365D]/70 to-[#17365D]/50" />
        </div>

        <div className="relative max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-20 sm:py-28 lg:py-32">
          <div className="max-w-3xl space-y-6">
            <p className="text-sm font-medium text-[#C8A45D] tracking-wide">
              {secondaryName}
            </p>
            <h1 className="font-display text-3xl sm:text-5xl lg:text-6xl font-semibold text-white leading-[1.15] tracking-tight">
              {churchName}
            </h1>
            <p className="text-lg sm:text-xl text-white/90 leading-relaxed max-w-2xl">
              {tagline}
            </p>

            <div className="pt-2 flex flex-wrap items-center gap-4">
              <Link
                to={`/${lang}/contact`}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-[#C8A45D] text-[#17365D] font-semibold text-sm sm:text-base hover:bg-[#d6b676] transition-colors min-h-[44px]"
              >
                <span>{t.hero.planVisit}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
              <Link
                to={`/${lang}/sermons`}
                className="inline-flex items-center gap-2 px-6 py-3.5 rounded-xl bg-white/10 text-white border border-white/25 font-semibold text-sm sm:text-base hover:bg-white/20 transition-colors min-h-[44px]"
              >
                <Play className="w-4 h-4" />
                <span>{t.hero.watchSermons}</span>
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Weekly Worship Schedule Strip */}
      <section className="bg-[#FFFFFF] border-b border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-8">
          <div className="flex flex-wrap items-center justify-between gap-2 sm:gap-4 mb-6">
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#17365D]">
              {t.sections.worshipSchedule}
            </h2>
            <Link
              to={`/${lang}/contact`}
              className="text-sm font-medium text-[#17365D] hover:underline sm:whitespace-nowrap"
            >
              {t.hero.planVisit} →
            </Link>
          </div>

          {loading ? (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {[0, 1, 2, 3].map((i) => (
                <div key={i} className="h-24 rounded-xl bg-[#FAF9F6] animate-pulse border border-[#E5E7EB]" />
              ))}
            </div>
          ) : error ? (
            <div className="rounded-xl border border-red-200 bg-red-50 p-4 flex items-center justify-between text-sm text-red-700">
              <span>{t.common.errorLoad}</span>
              <button
                type="button"
                onClick={reload}
                className="px-3 py-1.5 rounded-lg bg-white border border-red-200 font-medium cursor-pointer"
              >
                {t.common.retry}
              </button>
            </div>
          ) : (
            <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4">
              {(s?.worshipSchedule || []).map((item, idx) => (
                <div
                  key={idx}
                  className="rounded-xl border border-[#E5E7EB] bg-[#FAF9F6] p-4 space-y-1.5"
                >
                  <p className="text-sm font-semibold text-[#17365D]">
                    {lang === 'ta' ? item.dayTa : item.dayEn}
                  </p>
                  <p className="text-sm font-mono tabular-nums text-[#202938]">{item.time}</p>
                  <p className="text-xs text-[#6B7280]">
                    {lang === 'ta' ? item.locationTa : item.locationEn}
                  </p>
                </div>
              ))}
            </div>
          )}
        </div>
      </section>

      {/* Latest Sermon & Upcoming Events Grid */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
          {/* Latest Sermon (7 cols) */}
          <div className="lg:col-span-7 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17365D]">
                {t.sections.latestSermon}
              </h2>
              <Link
                to={`/${lang}/sermons`}
                className="text-sm font-medium text-[#17365D] hover:underline sm:whitespace-nowrap"
              >
                {t.sections.viewAllSermons} →
              </Link>
            </div>

            {latestSermon ? (
              <div className="flex-1 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col">
                <ResilientImage
                  src={latestSermon.thumbnailUrl}
                  alt={sermonTrans.item?.title || 'Latest sermon'}
                  aspectClass="aspect-[16/9]"
                />
                <div className="p-6 flex-1 flex flex-col justify-between space-y-4">
                  <div className="space-y-2.5">
                    <div className="text-xs text-[#6B7280] flex flex-wrap items-center gap-2 tabular-nums">
                      <span>{latestSermon.sermonDate}</span>
                      <span aria-hidden="true">·</span>
                      <span>{latestSermon.speaker}</span>
                      <span aria-hidden="true">·</span>
                      <span>{latestSermon.bibleReference}</span>
                    </div>
                    <h3 className="font-display text-xl sm:text-2xl font-semibold text-[#202938]">
                      {sermonTrans.item?.title}
                    </h3>
                    <p className="text-sm text-[#6B7280] line-clamp-3 leading-relaxed">
                      {sermonTrans.item?.description}
                    </p>
                  </div>

                  <div className="pt-2 flex flex-wrap items-center gap-3">
                    <Link
                      to={`/${lang}/sermons/${latestSermon.id}`}
                      className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] transition-colors min-h-[44px]"
                    >
                      <Play className="w-4 h-4" />
                      <span>{t.hero.watchSermons}</span>
                    </Link>
                    <a
                      href={latestSermon.youtubeUrl}
                      target="_blank"
                      rel="noopener noreferrer"
                      className="inline-flex items-center gap-1.5 px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-medium text-[#202938] hover:bg-[#FAF9F6] min-h-[44px]"
                    >
                      {t.sections.watchOnYoutube}
                    </a>
                  </div>
                </div>
              </div>
            ) : (
              <div className="flex-1 rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-8 flex items-center justify-center text-sm text-[#6B7280]">
                {t.sermons.noResults}
              </div>
            )}
          </div>

          {/* Upcoming Events (5 cols) */}
          <div className="lg:col-span-5 flex flex-col">
            <div className="flex flex-wrap items-center justify-between gap-2 mb-5">
              <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17365D]">
                {t.sections.upcomingEvents}
              </h2>
              <Link
                to={`/${lang}/events`}
                className="text-sm font-medium text-[#17365D] hover:underline sm:whitespace-nowrap"
              >
                {t.sections.viewAllEvents} →
              </Link>
            </div>

            <div className="flex-1 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl divide-y divide-[#E5E7EB] flex flex-col">
              {(data?.upcomingEvents || []).length === 0 ? (
                <div className="p-8 text-sm text-[#6B7280] flex-1 flex items-center justify-center">
                  {t.events.noUpcoming}
                </div>
              ) : (
                data!.upcomingEvents.map((ev) => {
                  const evTrans = resolveTranslation(ev.translations, lang);
                  const dt = new Date(ev.startAt);
                  const dateLabel = dt.toLocaleDateString(lang === 'ta' ? 'ta-IN' : 'en-IN', {
                    day: 'numeric',
                    month: 'short',
                    year: 'numeric',
                  });
                  return (
                    <Link
                      key={ev.id}
                      to={`/${lang}/events/${ev.id}`}
                      className="p-5 hover:bg-[#FAF9F6] transition-colors flex flex-col gap-2"
                    >
                      <div className="flex items-center gap-2 text-xs text-[#6B7280] tabular-nums">
                        <Calendar className="w-3.5 h-3.5 text-[#C8A45D]" aria-hidden="true" />
                        <span>{dateLabel}</span>
                        <span aria-hidden="true">·</span>
                        <span className="truncate">{ev.venue}</span>
                      </div>
                      <h3 className="font-display text-lg font-semibold text-[#202938]">
                        {evTrans.item?.title}
                      </h3>
                      <p className="text-sm text-[#6B7280] line-clamp-2">
                        {evTrans.item?.description}
                      </p>
                    </Link>
                  );
                })
              )}
            </div>
          </div>
        </div>
      </section>

      {/* About & Pastor's Welcome Split */}
      <section className="bg-[#FFFFFF] border-y border-[#E5E7EB]">
        <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-10 items-stretch">
            <div className="lg:col-span-5">
              <ResilientImage
                src="/src/assets/images/fellowship_hall_gathering_1795321491103.jpg"
                alt={t.sections.aboutChurch}
                aspectClass="aspect-[4/3] lg:h-full w-full rounded-2xl"
              />
            </div>

            <div className="lg:col-span-7 flex flex-col justify-center space-y-6">
              <div>
                <p className="text-xs font-semibold text-[#C8A45D] tracking-wide mb-2">
                  {t.sections.pastorWelcome}
                </p>
                <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17365D]">
                  {t.sections.aboutChurch}
                </h2>
              </div>

              <p className="text-base text-[#202938] leading-relaxed">
                {lang === 'ta' ? s?.pastorMessageTa : s?.pastorMessageEn}
              </p>

              <p className="text-sm font-medium text-[#6B7280]">
                — {lang === 'ta' ? s?.pastorNameTa : s?.pastorNameEn}
              </p>

              <div className="pt-2">
                <Link
                  to={`/${lang}/about`}
                  className="inline-flex items-center gap-2 px-5 py-2.5 rounded-xl border border-[#17365D] text-[#17365D] text-sm font-semibold hover:bg-[#17365D] hover:text-white transition-colors min-h-[44px]"
                >
                  <span>{t.sections.readMore}</span>
                  <ArrowRight className="w-4 h-4" />
                </Link>
              </div>
            </div>
          </div>
        </div>
      </section>

      {/* Ministry Highlights */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-16">
        <div className="flex flex-col sm:flex-row sm:items-end justify-between gap-4 mb-8">
          <div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold text-[#17365D]">
              {t.sections.ministriesHighlight}
            </h2>
            <p className="text-sm text-[#6B7280] mt-1">{t.ministries.subtitle}</p>
          </div>
          <Link
            to={`/${lang}/ministries`}
            className="text-sm font-medium text-[#17365D] hover:underline whitespace-nowrap"
          >
            {t.sections.exploreMinistries} →
          </Link>
        </div>

        <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-6">
          {(data?.ministries || []).slice(0, 4).map((m) => {
            const mt = resolveTranslation(m.translations, lang);
            return (
              <div
                key={m.id}
                className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col"
              >
                <ResilientImage
                  src={m.imageUrl}
                  alt={mt.item?.title || m.category}
                  aspectClass="aspect-[4/3]"
                />
                <div className="p-5 space-y-2 flex-1 flex flex-col justify-between">
                  <div className="space-y-2">
                    <p className="text-xs text-[#6B7280]">
                      {lang === 'ta' ? m.scheduleTa || m.category : m.scheduleEn || m.category}
                    </p>
                    <h3 className="font-display text-lg font-semibold text-[#202938]">
                      {mt.item?.title}
                    </h3>
                    <p className="text-sm text-[#6B7280] line-clamp-3 leading-relaxed">
                      {mt.item?.description}
                    </p>
                  </div>
                </div>
              </div>
            );
          })}
        </div>
      </section>

      {/* Daily Bible Verse & Prayer CTA */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pb-8">
        <div className="grid grid-cols-1 lg:grid-cols-2 gap-6 items-stretch">
          {/* Daily Verse */}
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-8 flex flex-col justify-between space-y-5">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C8A45D]">
                <BookOpen className="w-4 h-4" aria-hidden="true" />
                <span>{t.sections.dailyVerse}</span>
              </div>
              {dailyVerse ? (
                <>
                  <h2 className="font-display text-2xl font-semibold text-[#17365D]">
                    {verseTrans.item?.title}
                  </h2>
                  <p className="text-xs font-medium text-[#6B7280]">
                    {dailyVerse.bibleReference}
                  </p>
                  <p className="text-sm text-[#202938] leading-relaxed whitespace-pre-line">
                    {verseTrans.item?.content}
                  </p>
                </>
              ) : (
                <p className="text-sm text-[#6B7280]">{t.devotion.empty}</p>
              )}
            </div>
            {dailyVerse && (
              <div>
                <Link
                  to={`/${lang}/devotion/${dailyVerse.id}`}
                  className="text-sm font-semibold text-[#17365D] hover:underline"
                >
                  {t.sections.readMore} →
                </Link>
              </div>
            )}
          </div>

          {/* Prayer Request Callout */}
          <div className="bg-[#17365D] text-white rounded-2xl p-8 flex flex-col justify-between space-y-6">
            <div className="space-y-3">
              <div className="flex items-center gap-2 text-xs font-semibold text-[#C8A45D]">
                <HeartHandshake className="w-4 h-4" aria-hidden="true" />
                <span>{t.nav.prayer}</span>
              </div>
              <h2 className="font-display text-2xl font-semibold text-white">
                {t.sections.prayerCtaTitle}
              </h2>
              <p className="text-sm text-white/85 leading-relaxed">{t.sections.prayerCtaBody}</p>
            </div>
            <div>
              <Link
                to={`/${lang}/prayer-request`}
                className="inline-flex items-center gap-2 px-5 py-3 rounded-xl bg-[#C8A45D] text-[#17365D] font-semibold text-sm hover:bg-[#d6b676] transition-colors min-h-[44px]"
              >
                <span>{t.sections.prayerCtaButton}</span>
                <ArrowRight className="w-4 h-4" />
              </Link>
            </div>
          </div>
        </div>
      </section>

      {/* Member Study & Notes */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-12">
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] hover:border-[#C8A45D] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6 transition-colors">
          <div className="space-y-2">
            <p className="text-xs font-semibold text-[#C8A45D]">
              {lang === 'ta' ? 'தனிப்பட்ட குறிப்பேடு' : 'Member Account'}
            </p>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#17365D]">
              {lang === 'ta' ? 'உறுப்பினர் குறிப்பேடு & வேத தியானம்' : 'Saved Study & Devotional Notes'}
            </h2>
            <p className="text-sm text-[#6B7280] max-w-2xl leading-relaxed">
              {lang === 'ta'
                ? 'பிரசங்கங்களைச் சேமித்து, உங்கள் தனிப்பட்ட வேத தியானக் குறிப்புகளைப் பாதுகாப்பாக எழுதுங்கள்.'
                : 'Bookmark sermons and devotionals and keep private reflection notes synced to your Google account.'}
            </p>
          </div>
          <Link
            to={`/${lang}/member`}
            className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] min-h-[44px] shrink-0"
          >
            {lang === 'ta' ? 'உறுப்பினர் குறிப்பேடு →' : 'Open Member Notebook →'}
          </Link>
        </div>
      </section>

      {/* Location & Contact Preview */}
      <section className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 pt-10">
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 flex flex-col md:flex-row items-start md:items-center justify-between gap-6">
          <div className="space-y-2">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C8A45D]">
              <MapPin className="w-4 h-4" aria-hidden="true" />
              <span>{t.sections.locationAndContact}</span>
            </div>
            <h2 className="font-display text-xl sm:text-2xl font-semibold text-[#17365D]">
              {churchName}
            </h2>
            <p className="text-sm text-[#6B7280] max-w-2xl">
              {lang === 'ta' ? s?.addressTa : s?.addressEn}
            </p>
          </div>
          <div className="flex flex-wrap items-center gap-3 shrink-0">
            <Link
              to={`/${lang}/contact`}
              className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] min-h-[44px]"
            >
              {t.nav.contact}
            </Link>
            {s?.googleMapsUrl && (
              <a
                href={s.googleMapsUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center justify-center px-5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm font-semibold text-[#202938] hover:bg-[#FAF9F6] min-h-[44px]"
              >
                {t.contact.mapsCta}
              </a>
            )}
          </div>
        </div>
      </section>
    </>
  );
}
