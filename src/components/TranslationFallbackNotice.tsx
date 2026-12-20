import React from 'react';
import { Info } from 'lucide-react';
import { LangCode } from '../utils/bilingual.ts';
import { UI_STRINGS } from '../lib/i18n.ts';

export function TranslationFallbackNotice({
  lang,
  visible,
}: {
  lang: LangCode;
  visible: boolean;
}) {
  if (!visible) return null;
  return (
    <div
      role="status"
      className="mb-6 rounded-xl border border-[#C8A45D]/50 bg-[#FFFFFF] px-4 py-3 flex items-start gap-3 text-sm text-[#202938]"
    >
      <Info className="w-4 h-4 text-[#C8A45D] shrink-0 mt-0.5" aria-hidden="true" />
      <span>{UI_STRINGS[lang].common.translationFallbackBanner}</span>
    </div>
  );
}
