export type SitemapChangeFreq =
  | 'always'
  | 'hourly'
  | 'daily'
  | 'weekly'
  | 'monthly'
  | 'yearly'
  | 'never';

export type SitemapLocale = 'ta' | 'en';

export interface SitemapTranslationRef {
  languageCode: string;
}

export interface SitemapPageRecord {
  slug: string;
  pageType?: string | null;
  status: string;
  updatedAt?: Date | string | null;
  publishedAt?: Date | string | null;
  translations?: SitemapTranslationRef[];
}

export interface SitemapSermonRecord {
  id: string;
  status: string;
  updatedAt?: Date | string | null;
  sermonDate?: string | null;
  translations?: SitemapTranslationRef[];
}

export interface SitemapEventRecord {
  id: string;
  status: string;
  updatedAt?: Date | string | null;
  startAt?: Date | string | null;
  translations?: SitemapTranslationRef[];
}

export interface SitemapDevotionalRecord {
  id: string;
  status: string;
  updatedAt?: Date | string | null;
  publicationDate?: string | null;
  translations?: SitemapTranslationRef[];
}

export interface SitemapBuildInput {
  baseUrl: string;
  pages: SitemapPageRecord[];
  sermons: SitemapSermonRecord[];
  events: SitemapEventRecord[];
  devotionals: SitemapDevotionalRecord[];
  settingsUpdatedAt?: Date | string | null;
  ministriesUpdatedAt?: Date | string | null;
  filterLocale?: SitemapLocale;
  now?: Date;
}

interface SitemapRouteSpec {
  subPath: string;
  locales: SitemapLocale[];
  lastmod?: string;
  changefreq: SitemapChangeFreq;
  priority: string;
}

const CORE_ROUTES: Array<{
  slug: string;
  subPath: string;
  changefreq: SitemapChangeFreq;
  priority: string;
}> = [
  { slug: 'home', subPath: '', changefreq: 'daily', priority: '1.0' },
  { slug: 'about', subPath: '/about', changefreq: 'monthly', priority: '0.7' },
  { slug: 'sermons', subPath: '/sermons', changefreq: 'weekly', priority: '0.8' },
  { slug: 'events', subPath: '/events', changefreq: 'weekly', priority: '0.8' },
  { slug: 'ministries', subPath: '/ministries', changefreq: 'monthly', priority: '0.8' },
  { slug: 'devotion', subPath: '/devotion', changefreq: 'daily', priority: '0.8' },
  { slug: 'prayer-request', subPath: '/prayer-request', changefreq: 'monthly', priority: '0.7' },
  { slug: 'contact', subPath: '/contact', changefreq: 'monthly', priority: '0.7' },
  { slug: 'privacy-policy', subPath: '/privacy-policy', changefreq: 'yearly', priority: '0.3' },
  { slug: 'terms-of-use', subPath: '/terms-of-use', changefreq: 'yearly', priority: '0.3' },
];

export function escapeXml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&apos;');
}

export function normalizeBaseUrl(rawUrl: string): string {
  return rawUrl.trim().replace(/\/+$/, '');
}

export function resolveRequestBaseUrl(
  headers: { 'x-forwarded-proto'?: string | string[]; 'x-forwarded-host'?: string | string[]; host?: string },
  protocol: string,
  configuredAppUrl?: string
): string {
  const envUrl = configuredAppUrl?.trim();
  if (envUrl && !envUrl.includes('MY_APP_URL') && /^https?:\/\/[a-zA-Z0-9.-]+(:\d{1,5})?(\/|$)/.test(envUrl)) {
    return normalizeBaseUrl(envUrl);
  }
  const forwardedProto = Array.isArray(headers['x-forwarded-proto'])
    ? headers['x-forwarded-proto'][0]
    : headers['x-forwarded-proto'];
  const rawProto = (forwardedProto?.split(',')[0]?.trim() || protocol || 'http').toLowerCase();
  const proto = rawProto === 'https' ? 'https' : 'http';

  const forwardedHost = Array.isArray(headers['x-forwarded-host'])
    ? headers['x-forwarded-host'][0]
    : headers['x-forwarded-host'];
  const rawHost = (forwardedHost?.split(',')[0]?.trim() || headers.host || '').trim();
  const safeHost = /^[a-zA-Z0-9.-]+(:\d{1,5})?$/.test(rawHost) ? rawHost : 'localhost:3000';
  return normalizeBaseUrl(`${proto}://${safeHost}`);
}

function toIsoTimestamp(value?: Date | string | null): string | undefined {
  if (!value) return undefined;
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return undefined;
  return date.toISOString();
}

function normalizePageSlug(slug: string): string {
  return slug.trim().replace(/^\/+|\/+$/g, '').toLowerCase();
}

function pageSlugToSubPath(cleanSlug: string): string {
  if (!cleanSlug || cleanSlug === 'home' || cleanSlug === 'index') {
    return '';
  }
  return `/${cleanSlug}`;
}

function latestIsoTimestamp(
  values: Array<Date | string | null | undefined>
): string | undefined {
  let maxMs = -Infinity;
  for (const val of values) {
    if (!val) continue;
    const ms = new Date(val).getTime();
    if (!Number.isNaN(ms) && ms > maxMs) {
      maxMs = ms;
    }
  }
  return maxMs > -Infinity ? new Date(maxMs).toISOString() : undefined;
}

function extractAvailableLocales(translations?: SitemapTranslationRef[]): SitemapLocale[] {
  if (!translations || translations.length === 0) {
    return ['ta', 'en'];
  }
  const available: SitemapLocale[] = [];
  if (translations.some((t) => t.languageCode === 'ta')) {
    available.push('ta');
  }
  if (translations.some((t) => t.languageCode === 'en')) {
    available.push('en');
  }
  return available.length > 0 ? available : ['ta', 'en'];
}

export function buildSitemapEntries(input: SitemapBuildInput): SitemapRouteSpec[] {
  const now = input.now ?? new Date();
  const settingsLastMod = toIsoTimestamp(input.settingsUpdatedAt);
  const latestSermonMod = latestIsoTimestamp(
    input.sermons.filter((s) => s.status === 'published').map((s) => s.updatedAt || s.sermonDate)
  );
  const latestEventMod = latestIsoTimestamp(
    input.events.filter((e) => e.status === 'published').map((e) => e.updatedAt || e.startAt)
  );
  const latestDevoMod = latestIsoTimestamp(
    input.devotionals
      .filter((d) => d.status === 'published')
      .map((d) => d.updatedAt || d.publicationDate)
  );
  const ministriesLastMod = toIsoTimestamp(input.ministriesUpdatedAt) || settingsLastMod;
  const routeMap = new Map<string, SitemapRouteSpec>();

  // Index DB pages by normalized slug so DB status controls active vs draft visibility
  const dbPagesBySlug = new Map<string, SitemapPageRecord>();
  for (const page of input.pages) {
    const clean = normalizePageSlug(page.slug);
    dbPagesBySlug.set(clean, page);
  }

  // 1. Core public church routes (respect DB page status & available translations if a DB page record exists)
  for (const core of CORE_ROUTES) {
    const dbMatch = dbPagesBySlug.get(core.slug);
    if (dbMatch && dbMatch.status !== 'published') {
      continue;
    }
    let fallbackLastMod = settingsLastMod;
    if (core.slug === 'home') {
      fallbackLastMod = latestIsoTimestamp([
        settingsLastMod,
        latestSermonMod,
        latestEventMod,
        latestDevoMod,
      ]);
    } else if (core.slug === 'sermons') {
      fallbackLastMod = latestSermonMod || settingsLastMod;
    } else if (core.slug === 'events') {
      fallbackLastMod = latestEventMod || settingsLastMod;
    } else if (core.slug === 'devotion') {
      fallbackLastMod = latestDevoMod || settingsLastMod;
    } else if (core.slug === 'ministries') {
      fallbackLastMod = ministriesLastMod;
    }

    const lastmod =
      toIsoTimestamp(dbMatch?.updatedAt || dbMatch?.publishedAt) || fallbackLastMod;

    routeMap.set(core.subPath, {
      subPath: core.subPath,
      locales: extractAvailableLocales(dbMatch?.translations),
      lastmod,
      changefreq: core.changefreq,
      priority: core.priority,
    });
  }

  // 2. Additional active custom CMS pages created in Admin
  for (const page of input.pages) {
    if (page.status !== 'published') continue;
    const cleanSlug = normalizePageSlug(page.slug);
    if (!cleanSlug || cleanSlug === 'admin' || cleanSlug.startsWith('api/')) continue;
    const subPath = pageSlugToSubPath(cleanSlug);
    if (routeMap.has(subPath)) continue;

    const isPolicy = page.pageType === 'policy';
    routeMap.set(subPath, {
      subPath,
      locales: extractAvailableLocales(page.translations),
      lastmod: toIsoTimestamp(page.updatedAt || page.publishedAt),
      changefreq: isPolicy ? 'yearly' : 'monthly',
      priority: isPolicy ? '0.3' : '0.7',
    });
  }

  // 3. Active published sermons
  for (const sermon of input.sermons) {
    if (sermon.status !== 'published' || !sermon.id) continue;
    const subPath = `/sermons/${encodeURIComponent(sermon.id)}`;
    routeMap.set(subPath, {
      subPath,
      locales: extractAvailableLocales(sermon.translations),
      lastmod: toIsoTimestamp(sermon.updatedAt || sermon.sermonDate),
      changefreq: 'monthly',
      priority: '0.7',
    });
  }

  // 4. Active published events (upcoming events prioritized higher than archived/past ones)
  for (const event of input.events) {
    if (event.status !== 'published' || !event.id) continue;
    const subPath = `/events/${encodeURIComponent(event.id)}`;
    const startMs = event.startAt ? new Date(event.startAt).getTime() : NaN;
    const isUpcoming = !Number.isNaN(startMs) && startMs >= now.getTime();
    routeMap.set(subPath, {
      subPath,
      locales: extractAvailableLocales(event.translations),
      lastmod: toIsoTimestamp(event.updatedAt || event.startAt),
      changefreq: isUpcoming ? 'weekly' : 'monthly',
      priority: isUpcoming ? '0.8' : '0.5',
    });
  }

  // 5. Active published devotionals
  for (const devo of input.devotionals) {
    if (devo.status !== 'published' || !devo.id) continue;
    const subPath = `/devotion/${encodeURIComponent(devo.id)}`;
    routeMap.set(subPath, {
      subPath,
      locales: extractAvailableLocales(devo.translations),
      lastmod: toIsoTimestamp(devo.updatedAt || devo.publicationDate),
      changefreq: 'monthly',
      priority: '0.7',
    });
  }

  return Array.from(routeMap.values());
}

export function buildSitemapXml(input: SitemapBuildInput): string {
  const baseUrl = normalizeBaseUrl(input.baseUrl);
  const specs = buildSitemapEntries(input);
  const urlBlocks: string[] = [];

  for (const spec of specs) {
    const emitLocales = input.filterLocale
      ? spec.locales.filter((loc) => loc === input.filterLocale)
      : spec.locales;
    if (emitLocales.length === 0) continue;

    const defaultLocale: SitemapLocale = spec.locales.includes('ta') ? 'ta' : spec.locales[0];
    const defaultHref = escapeXml(`${baseUrl}/${defaultLocale}${spec.subPath}`);

    const alternateLinks = spec.locales.map((locale) => {
      const href = escapeXml(`${baseUrl}/${locale}${spec.subPath}`);
      return `    <xhtml:link rel="alternate" hreflang="${locale}" href="${href}" />`;
    });
    alternateLinks.push(
      `    <xhtml:link rel="alternate" hreflang="x-default" href="${defaultHref}" />`
    );
    const alternatesBlock = alternateLinks.join('\n');

    for (const locale of emitLocales) {
      const locUrl = escapeXml(`${baseUrl}/${locale}${spec.subPath}`);
      const parts = [
        `  <url>`,
        `    <loc>${locUrl}</loc>`,
        alternatesBlock,
        spec.lastmod ? `    <lastmod>${escapeXml(spec.lastmod)}</lastmod>` : null,
        `    <changefreq>${spec.changefreq}</changefreq>`,
        `    <priority>${spec.priority}</priority>`,
        `  </url>`,
      ].filter(Boolean);
      urlBlocks.push(parts.join('\n'));
    }
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9" xmlns:xhtml="http://www.w3.org/1999/xhtml">',
    ...urlBlocks,
    '</urlset>',
    '',
  ].join('\n');
}
