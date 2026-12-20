import { useEffect } from 'react';
import { useLocation } from 'react-router-dom';
import { LangCode, getAlternateLanguagePaths } from '../utils/bilingual.ts';

interface SeoSyncProps {
  lang: LangCode;
  title: string;
  description: string;
}

export function SeoSync({ lang, title, description }: SeoSyncProps) {
  const { pathname } = useLocation();

  useEffect(() => {
    document.documentElement.lang = lang;
    document.title = title;

    const setMeta = (selector: string, attr: 'name' | 'property', key: string, content: string) => {
      let el = document.head.querySelector<HTMLMetaElement>(selector);
      if (!el) {
        el = document.createElement('meta');
        el.setAttribute(attr, key);
        document.head.appendChild(el);
      }
      el.setAttribute('content', content);
    };

    setMeta('meta[name="description"]', 'name', 'description', description);
    setMeta('meta[property="og:title"]', 'property', 'og:title', title);
    setMeta('meta[property="og:description"]', 'property', 'og:description', description);
    setMeta('meta[name="twitter:title"]', 'name', 'twitter:title', title);
    setMeta('meta[name="twitter:description"]', 'name', 'twitter:description', description);

    const origin = window.location.origin;
    const canonicalUrl = `${origin}${pathname}`;
    const alternates = getAlternateLanguagePaths(pathname);

    const setLink = (rel: string, href: string, hreflang?: string) => {
      const selector = hreflang
        ? `link[rel="${rel}"][hreflang="${hreflang}"]`
        : `link[rel="${rel}"]:not([hreflang])`;
      let link = document.head.querySelector<HTMLLinkElement>(selector);
      if (!link) {
        link = document.createElement('link');
        link.setAttribute('rel', rel);
        if (hreflang) link.setAttribute('hreflang', hreflang);
        document.head.appendChild(link);
      }
      link.setAttribute('href', href);
    };

    setLink('canonical', canonicalUrl);
    setLink('alternate', `${origin}${alternates.ta}`, 'ta');
    setLink('alternate', `${origin}${alternates.en}`, 'en');
    setLink('alternate', `${origin}${alternates.ta}`, 'x-default');
  }, [lang, title, description, pathname]);

  return null;
}
