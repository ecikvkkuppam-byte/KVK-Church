import React from 'react';
import { Link } from 'react-router-dom';
import { LangCode } from '../../utils/bilingual.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { SeoSync } from '../../components/SeoSync.tsx';

export function NotFoundPage({ lang = 'ta' }: { lang?: LangCode }) {
  const t = UI_STRINGS[lang].common;
  return (
    <>
      <SeoSync lang={lang} title={`${t.notFoundTitle} | E.C.I St. Matthew's Church`} description={t.notFoundBody} />
      <div className="max-w-xl mx-auto px-4 py-24 text-center space-y-5">
        <p className="font-mono text-sm text-[#C8A45D] tabular-nums">404</p>
        <h1 className="font-display text-3xl font-semibold text-[#17365D]">{t.notFoundTitle}</h1>
        <p className="text-sm text-[#6B7280]">{t.notFoundBody}</p>
        <Link
          to={`/${lang}`}
          className="inline-flex items-center justify-center px-6 py-3 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] min-h-[44px]"
        >
          {t.backHome}
        </Link>
      </div>
    </>
  );
}
