import React, { useEffect, useState } from 'react';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { ResilientImage } from '../../components/ResilientImage.tsx';

export function MinistriesPage({ lang }: { lang: LangCode }) {
  const t = UI_STRINGS[lang];
  const [items, setItems] = useState<any[]>([]);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    fetch('/api/public/ministries')
      .then((r) => (r.ok ? r.json() : []))
      .then(setItems)
      .finally(() => setLoading(false));
  }, []);

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${t.ministries.title} | E.C.I St. Matthew's Church`}
        description={t.ministries.subtitle}
      />

      <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-8">
        <div className="space-y-2 border-b border-[#E5E7EB] pb-6">
          <h1 className="font-display text-3xl sm:text-4xl font-semibold text-[#17365D]">
            {t.ministries.title}
          </h1>
          <p className="text-sm sm:text-base text-[#6B7280]">{t.ministries.subtitle}</p>
        </div>

        {loading ? (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {[0, 1, 2, 3].map((i) => (
              <div key={i} className="h-72 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
            ))}
          </div>
        ) : items.length === 0 ? (
          <div className="rounded-2xl border border-[#E5E7EB] bg-[#FFFFFF] p-12 text-center text-sm text-[#6B7280]">
            {t.ministries.empty}
          </div>
        ) : (
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-4 gap-6">
            {items.map((m) => {
              const tr = resolveTranslation(m.translations, lang);
              return (
                <article
                  key={m.id}
                  className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden flex flex-col"
                >
                  <ResilientImage
                    src={m.imageUrl}
                    alt={tr.item?.title || m.category}
                    aspectClass="aspect-[4/3]"
                  />
                  <div className="p-5 space-y-2.5 flex-1 flex flex-col justify-between">
                    <div className="space-y-2">
                      <p className="text-xs text-[#6B7280]">
                        {lang === 'ta' ? m.scheduleTa || m.category : m.scheduleEn || m.category}
                      </p>
                      <h2 className="font-display text-lg font-semibold text-[#17365D]">
                        {tr.item?.title}
                      </h2>
                      <p className="text-sm text-[#202938] leading-relaxed">
                        {tr.item?.description}
                      </p>
                    </div>
                  </div>
                </article>
              );
            })}
          </div>
        )}
      </div>
    </>
  );
}
