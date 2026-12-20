export type LangCode = 'ta' | 'en';

export interface TranslationRecord {
  languageCode: string;
  title?: string;
  description?: string;
  content?: string;
  seoTitle?: string;
  seoDescription?: string;
  [key: string]: any;
}

export interface ResolvedTranslation<T extends TranslationRecord> {
  item: T | null;
  isFallback: boolean;
  availableLang: LangCode | null;
}

export function normalizeLang(raw?: string | null): LangCode {
  return raw === 'en' ? 'en' : 'ta';
}

export function resolveTranslation<T extends TranslationRecord>(
  translations: T[] | undefined | null,
  preferredLang: LangCode
): ResolvedTranslation<T> {
  if (!translations || translations.length === 0) {
    return { item: null, isFallback: false, availableLang: null };
  }

  const exact = translations.find((t) => t.languageCode === preferredLang);
  if (exact) {
    return { item: exact, isFallback: false, availableLang: preferredLang };
  }

  const otherLang: LangCode = preferredLang === 'ta' ? 'en' : 'ta';
  const fallback = translations.find((t) => t.languageCode === otherLang);
  if (fallback) {
    return { item: fallback, isFallback: true, availableLang: otherLang };
  }

  return { item: translations[0], isFallback: true, availableLang: null };
}

export function switchLanguagePath(pathname: string, targetLang: LangCode): string {
  const cleanPath = pathname.startsWith('/') ? pathname : `/${pathname}`;
  const segments = cleanPath.split('/').filter(Boolean);

  if (segments.length === 0) {
    return `/${targetLang}`;
  }

  if (segments[0] === 'ta' || segments[0] === 'en') {
    const rest = segments.slice(1).join('/');
    return rest ? `/${targetLang}/${rest}` : `/${targetLang}`;
  }

  if (segments[0] === 'admin') {
    return cleanPath;
  }

  return `/${targetLang}/${segments.join('/')}`;
}

export function getAlternateLanguagePaths(pathname: string): { ta: string; en: string } {
  return {
    ta: switchLanguagePath(pathname, 'ta'),
    en: switchLanguagePath(pathname, 'en'),
  };
}
