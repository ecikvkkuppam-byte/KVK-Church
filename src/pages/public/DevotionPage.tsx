import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { BookOpen, Search } from 'lucide-react';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { SeoSync } from '../../components/SeoSync.tsx';

export function DevotionPage({ lang }: { lang: LangCode }) {
  const t = UI_STRINGS[lang];
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [query, setQuery] = useState('');

  useEffect(() => {
    fetch('/api/public/devotionals')
      .then((r) => (r.ok ? r.json() : []))
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  const dailyVerse = useMemo(
    () => items.find((d) => d.isDailyVerse) || items[0] || null,
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((d) => {
      if (!query.trim()) return true;
      const tr = resolveTranslation(d.translations, lang).item;
      const hay = `${tr?.title || ''} ${tr?.content || ''} ${d.bibleReference}`.toLowerCase();
      return hay.includes(query.toLowerCase());
    });
  }, [items, query, lang]);

  const dailyTr = resolveTranslation(dailyVerse?.translations, lang);

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${t.devotion.title} | E.C.I St. Matthew's Church`}
        description={t.devotion.subtitle}
      />

      <div className="max-w-5xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-10">
        <div className="space-y-2 border-b border-[#E5E7EB] pb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17365D]">
            {t.devotion.title}
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280]">{t.devotion.subtitle}</p>
        </div>

        {dailyVerse && (
          <section className="bg-[#17365D] text-white rounded-2xl p-6 sm:p-10 space-y-4">
            <div className="flex items-center gap-2 text-xs font-semibold text-[#C8A45D]">
              <BookOpen className="w-4 h-4" />
              <span>{t.devotion.dailyVerseLabel}</span>
              <span aria-hidden="true">·</span>
              <span className="tabular-nums">{dailyVerse.publicationDate}</span>
            </div>
            <h2 className="font-display text-2xl sm:text-3xl font-semibold">
              {dailyTr.item?.title}
            </h2>
            <p className="text-sm font-medium text-[#C8A45D]">{dailyVerse.bibleReference}</p>
            <p className="text-sm sm:text-base text-white/90 leading-relaxed whitespace-pre-line">
              {dailyTr.item?.content}
            </p>
          </section>
        )}

        <div className="relative">
          <Search
            className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2"
            aria-hidden="true"
          />
          <input
            type="search"
            value={query}
            onChange={(e) => setQuery(e.target.value)}
            placeholder={t.devotion.searchPlaceholder}
            aria-label={t.devotion.searchPlaceholder}
            className="w-full pl-10 pr-4 py-3 rounded-xl border border-[#E5E7EB] bg-[#FFFFFF] text-sm focus:outline-none focus:border-[#17365D]"
          />
        </div>

        {loading ? (
          <div className="space-y-4">
            {[0, 1].map((i) => (
              <div key={i} className="h-36 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
            ))}
          </div>
        ) : filtered.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-12 text-center text-sm text-[#6B7280]">
            {t.devotion.empty}
          </div>
        ) : (
          <div className="space-y-4">
            {filtered.map((item) => {
              const tr = resolveTranslation(item.translations, lang);
              return (
                <Link
                  key={item.id}
                  to={`/${lang}/devotion/${item.id}`}
                  className="block bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 hover:border-[#17365D]/40 transition-colors space-y-2"
                >
                  <div className="text-xs text-[#6B7280] flex items-center gap-2 tabular-nums">
                    <span>{item.publicationDate}</span>
                    <span aria-hidden="true">·</span>
                    <span>{item.bibleReference}</span>
                  </div>
                  <h3 className="font-display text-xl font-semibold text-[#17365D]">
                    {tr.item?.title}
                  </h3>
                  <p className="text-sm text-[#6B7280] line-clamp-3 leading-relaxed">
                    {tr.item?.content}
                  </p>
                </Link>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
