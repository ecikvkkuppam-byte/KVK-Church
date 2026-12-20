import React, { useEffect, useMemo, useState } from 'react';
import { Link } from 'react-router-dom';
import { Play, Search } from 'lucide-react';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { ResilientImage } from '../../components/ResilientImage.tsx';

const PAGE_SIZE = 6;

export function SermonsPage({ lang }: { lang: LangCode }) {
  const t = UI_STRINGS[lang];
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const [query, setQuery] = useState('');
  const [langFilter, setLangFilter] = useState('all');
  const [speakerFilter, setSpeakerFilter] = useState('all');
  const [categoryFilter, setCategoryFilter] = useState('all');
  const [bookFilter, setBookFilter] = useState('all');
  const [dateFilter, setDateFilter] = useState('');
  const [page, setPage] = useState(1);

  useEffect(() => {
    setLoading(true);
    fetch('/api/public/sermons')
      .then((r) => {
        if (!r.ok) throw new Error('Failed to load sermons');
        return r.json();
      })
      .then(setItems)
      .catch((e) => setError(e.message))
      .finally(() => setLoading(false));
  }, []);

  const speakers = useMemo(
    () => Array.from(new Set(items.map((i) => i.speaker).filter(Boolean))),
    [items]
  );
  const categories = useMemo(
    () => Array.from(new Set(items.map((i) => i.category).filter(Boolean))),
    [items]
  );
  const bibleBooks = useMemo(
    () =>
      Array.from(
        new Set(
          items
            .map((i) => (i.bibleReference || '').split(/\s+\d/)[0]?.trim())
            .filter(Boolean)
        )
      ),
    [items]
  );

  const filtered = useMemo(() => {
    return items.filter((item) => {
      const tr = resolveTranslation(item.translations, lang).item;
      const hay = `${tr?.title || ''} ${tr?.description || ''} ${item.speaker} ${
        item.bibleReference
      }`.toLowerCase();
      if (query.trim() && !hay.includes(query.toLowerCase())) return false;
      if (langFilter !== 'all' && item.primaryLanguage !== langFilter) return false;
      if (speakerFilter !== 'all' && item.speaker !== speakerFilter) return false;
      if (categoryFilter !== 'all' && item.category !== categoryFilter) return false;
      if (
        bookFilter !== 'all' &&
        !(item.bibleReference || '').toLowerCase().startsWith(bookFilter.toLowerCase())
      ) {
        return false;
      }
      if (dateFilter && item.sermonDate !== dateFilter) return false;
      return true;
    });
  }, [items, query, langFilter, speakerFilter, categoryFilter, bookFilter, dateFilter, lang]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const paged = filtered.slice((page - 1) * PAGE_SIZE, page * PAGE_SIZE);

  useEffect(() => {
    setPage(1);
  }, [query, langFilter, speakerFilter, categoryFilter, bookFilter, dateFilter]);

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${t.sermons.title} | E.C.I St. Matthew's Church`}
        description={t.sermons.subtitle}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-2 border-b border-[#E5E7EB] pb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17365D]">
            {t.sermons.title}
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280]">{t.sermons.subtitle}</p>
        </div>

        {/* Search & Filters */}
        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-6 gap-3">
          <div className="lg:col-span-2 relative">
            <Search
              className="w-4 h-4 text-[#6B7280] absolute left-3.5 top-1/2 -translate-y-1/2"
              aria-hidden="true"
            />
            <input
              type="search"
              value={query}
              onChange={(e) => setQuery(e.target.value)}
              placeholder={t.sermons.searchPlaceholder}
              aria-label={t.sermons.searchPlaceholder}
              className="w-full pl-10 pr-3 py-2.5 rounded-lg border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[42px]"
            />
          </div>

          <select
            value={langFilter}
            onChange={(e) => setLangFilter(e.target.value)}
            aria-label={t.sermons.allLanguages}
            className="px-3 py-2.5 rounded-lg border border-[#E5E7EB] text-sm bg-white min-h-[42px]"
          >
            <option value="all">{t.sermons.allLanguages}</option>
            <option value="ta">தமிழ்</option>
            <option value="en">English</option>
            <option value="bilingual">Bilingual</option>
          </select>

          <select
            value={speakerFilter}
            onChange={(e) => setSpeakerFilter(e.target.value)}
            aria-label={t.sermons.allSpeakers}
            className="px-3 py-2.5 rounded-lg border border-[#E5E7EB] text-sm bg-white min-h-[42px]"
          >
            <option value="all">{t.sermons.allSpeakers}</option>
            {speakers.map((sp) => (
              <option key={sp} value={sp}>
                {sp}
              </option>
            ))}
          </select>

          <select
            value={categoryFilter}
            onChange={(e) => setCategoryFilter(e.target.value)}
            aria-label={t.sermons.allCategories}
            className="px-3 py-2.5 rounded-lg border border-[#E5E7EB] text-sm bg-white min-h-[42px]"
          >
            <option value="all">{t.sermons.allCategories}</option>
            {categories.map((c) => (
              <option key={c} value={c}>
                {c}
              </option>
            ))}
          </select>

          <select
            value={bookFilter}
            onChange={(e) => setBookFilter(e.target.value)}
            aria-label={t.sermons.allBooks}
            className="px-3 py-2.5 rounded-lg border border-[#E5E7EB] text-sm bg-white min-h-[42px]"
          >
            <option value="all">{t.sermons.allBooks}</option>
            {bibleBooks.map((b) => (
              <option key={b} value={b}>
                {b}
              </option>
            ))}
          </select>

          <div className="sm:col-span-2 lg:col-span-6 flex flex-wrap items-center justify-between gap-3 pt-1">
            <div className="flex items-center gap-2">
              <label htmlFor="sermon-date-filter" className="text-xs text-[#6B7280]">
                {lang === 'ta' ? 'தேதி:' : 'Date:'}
              </label>
              <input
                id="sermon-date-filter"
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="px-2.5 py-1.5 rounded-lg border border-[#E5E7EB] text-xs"
              />
              {dateFilter && (
                <button
                  type="button"
                  onClick={() => setDateFilter('')}
                  className="text-xs text-[#17365D] hover:underline cursor-pointer"
                >
                  {lang === 'ta' ? 'அழி' : 'Clear'}
                </button>
              )}
            </div>
            <span className="text-xs text-[#6B7280] tabular-nums">
              {filtered.length} {lang === 'ta' ? 'பிரசங்கங்கள்' : 'sermons'}
            </span>
          </div>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {[0, 1, 2].map((i) => (
              <div key={i} className="h-80 rounded-2xl bg-[#FFFFFF] border border-[#E5E7EB] animate-pulse" />
            ))}
          </div>
        ) : error ? (
          <div className="rounded-xl border border-red-200 bg-red-50 p-6 text-sm text-red-700">
            {error}
          </div>
        ) : paged.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-12 text-center text-sm text-[#6B7280]">
            {t.sermons.noResults}
          </div>
        ) : (
          <>
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {paged.map((item) => {
                const tr = resolveTranslation(item.translations, lang);
                return (
                  <Link
                    key={item.id}
                    to={`/${lang}/sermons/${item.id}`}
                    className="group bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden hover:border-[#17365D]/40 transition-colors flex flex-col"
                  >
                    <ResilientImage
                      src={item.thumbnailUrl}
                      alt={tr.item?.title || 'Sermon thumbnail'}
                      aspectClass="aspect-[16/9]"
                    />
                    <div className="p-5 flex-1 flex flex-col justify-between space-y-3">
                      <div className="space-y-2">
                        <div className="text-xs text-[#6B7280] flex flex-wrap items-center gap-1.5 tabular-nums">
                          {item.isFeatured && (
                            <>
                              <span className="font-semibold text-[#C8A45D]">
                                {t.sermons.featured}
                              </span>
                              <span aria-hidden="true">·</span>
                            </>
                          )}
                          <span>{item.sermonDate}</span>
                          <span aria-hidden="true">·</span>
                          <span>{item.category}</span>
                        </div>
                        <h2 className="font-display text-lg font-semibold text-[#202938] group-hover:text-[#17365D] transition-colors">
                          {tr.item?.title}
                        </h2>
                        <p className="text-xs font-medium text-[#17365D]">
                          {item.speaker} · {item.bibleReference}
                        </p>
                      </div>
                      <div className="pt-2 inline-flex items-center gap-1.5 text-xs font-semibold text-[#17365D]">
                        <Play className="w-3.5 h-3.5" aria-hidden="true" />
                        <span>{t.hero.watchSermons}</span>
                      </div>
                    </div>
                  </Link>
                );
              })}
            </div>

            {totalPages > 1 && (
              <div className="flex items-center justify-center gap-3 pt-4">
                <button
                  type="button"
                  disabled={page <= 1}
                  onClick={() => setPage((p) => p - 1)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium disabled:opacity-40 cursor-pointer min-h-[40px]"
                >
                  {t.sermons.previous}
                </button>
                <span className="text-sm text-[#6B7280] tabular-nums">
                  {t.sermons.pageLabel} {page} / {totalPages}
                </span>
                <button
                  type="button"
                  disabled={page >= totalPages}
                  onClick={() => setPage((p) => p + 1)}
                  className="px-4 py-2 rounded-lg border border-[#E5E7EB] bg-white text-sm font-medium disabled:opacity-40 cursor-pointer min-h-[40px]"
                >
                  {t.sermons.next}
                </button>
              </div>
            )}
          </>
        )}
      </div>
    </>
  );
}
