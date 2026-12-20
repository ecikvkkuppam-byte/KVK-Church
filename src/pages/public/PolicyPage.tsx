import React, { useEffect, useState } from 'react';
import { useParams } from 'react-router-dom';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { TranslationFallbackNotice } from '../../components/TranslationFallbackNotice.tsx';
import { NotFoundPage } from './NotFoundPage.tsx';

export function PolicyPage({ lang, slug }: { lang: LangCode; slug?: string }) {
  const params = useParams<{ slug?: string }>();
  const resolvedSlug = slug || params.slug || '';
  const [pageData, setPageData] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [notFound, setNotFound] = useState(false);

  useEffect(() => {
    if (!resolvedSlug) {
      setNotFound(true);
      setLoading(false);
      return;
    }
    setLoading(true);
    setNotFound(false);
    fetch(`/api/public/pages/${encodeURIComponent(resolvedSlug)}`)
      .then((r) => {
        if (r.status === 404) {
          setNotFound(true);
          return null;
        }
        return r.ok ? r.json() : null;
      })
      .then(setPageData)
      .catch(() => setNotFound(true))
      .finally(() => setLoading(false));
  }, [resolvedSlug]);

  if (!loading && (notFound || !pageData)) {
    return <NotFoundPage lang={lang} />;
  }

  const tr = resolveTranslation(pageData?.translations, lang);

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${tr.item?.title || resolvedSlug} | E.C.I St. Matthew's Church`}
        description={tr.item?.seoDescription || ''}
      />
      <div className="max-w-3xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <TranslationFallbackNotice lang={lang} visible={tr.isFallback} />
        {loading ? (
          <div className="h-48 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
        ) : (
          <article className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-10 space-y-4">
            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#17365D]">
              {tr.item?.title || resolvedSlug}
            </h1>
            <p className="text-base text-[#202938] leading-relaxed whitespace-pre-line">
              {tr.item?.content}
            </p>
          </article>
        )}
      </div>
    </>
  );
}
