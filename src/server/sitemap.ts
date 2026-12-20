import type { Express, Request, Response } from 'express';
import { desc, eq } from 'drizzle-orm';
import { db } from '../db/index.ts';
import {
  devotionals,
  events,
  ministries,
  sermons,
  siteSettings,
} from '../db/schema.ts';
import { ensureSeeded } from '../db/seed.ts';
import {
  buildSitemapXml,
  resolveRequestBaseUrl,
  SitemapLocale,
} from '../utils/sitemap.ts';

export const SUPPORTED_LOCALES: readonly SitemapLocale[] = ['ta', 'en'] as const;

export function handleRobotsRequest(req: Request, res: Response): void {
  const baseUrl = resolveRequestBaseUrl(req.headers, req.protocol, process.env.APP_URL);
  res
    .type('text/plain; charset=utf-8')
    .set('Cache-Control', 'public, max-age=3600')
    .send(
      `User-agent: *\nAllow: /\nDisallow: /admin\nDisallow: /api/admin\n\nSitemap: ${baseUrl}/sitemap.xml\n`
    );
}

export async function handleSitemapRequest(req: Request, res: Response): Promise<void> {
  try {
    await ensureSeeded();
    const baseUrl = resolveRequestBaseUrl(req.headers, req.protocol, process.env.APP_URL);

    const rawLang = typeof req.query.lang === 'string' ? req.query.lang.trim().toLowerCase() : '';
    const filterLocale: SitemapLocale | undefined =
      rawLang === 'ta' || rawLang === 'en' ? rawLang : undefined;

    // Fetch published pages, sermons, events, and devotionals with their language translations
    // from Cloud SQL PostgreSQL via Drizzle ORM
    const [
      allPages,
      publishedSermons,
      publishedEvents,
      publishedDevos,
      settingsRows,
      ministriesRows,
    ] = await Promise.all([
      db.query.pages.findMany({
        columns: {
          slug: true,
          pageType: true,
          status: true,
          updatedAt: true,
          publishedAt: true,
        },
        with: {
          translations: {
            columns: { languageCode: true },
          },
        },
      }),
      db.query.sermons.findMany({
        where: eq(sermons.status, 'published'),
        columns: {
          id: true,
          status: true,
          sermonDate: true,
          updatedAt: true,
        },
        with: {
          translations: {
            columns: { languageCode: true },
          },
        },
      }),
      db.query.events.findMany({
        where: eq(events.status, 'published'),
        columns: {
          id: true,
          status: true,
          startAt: true,
          updatedAt: true,
        },
        with: {
          translations: {
            columns: { languageCode: true },
          },
        },
      }),
      db.query.devotionals.findMany({
        where: eq(devotionals.status, 'published'),
        columns: {
          id: true,
          status: true,
          publicationDate: true,
          updatedAt: true,
        },
        with: {
          translations: {
            columns: { languageCode: true },
          },
        },
      }),
      db
        .select({ updatedAt: siteSettings.updatedAt })
        .from(siteSettings)
        .where(eq(siteSettings.settingKey, 'church_profile'))
        .limit(1),
      db
        .select({ updatedAt: ministries.updatedAt })
        .from(ministries)
        .where(eq(ministries.status, 'published'))
        .orderBy(desc(ministries.updatedAt))
        .limit(1),
    ]);

    const xml = buildSitemapXml({
      baseUrl,
      pages: allPages,
      sermons: publishedSermons,
      events: publishedEvents,
      devotionals: publishedDevos,
      settingsUpdatedAt: settingsRows[0]?.updatedAt || null,
      ministriesUpdatedAt: ministriesRows[0]?.updatedAt || null,
      filterLocale,
    });

    res
      .status(200)
      .set('Content-Type', 'application/xml; charset=utf-8')
      .set('Cache-Control', 'public, max-age=300, stale-while-revalidate=600')
      .send(xml);
  } catch (error) {
    console.error('Sitemap generation failed:', error);
    res.status(500).type('text/plain').send('Unable to generate sitemap');
  }
}

export default function registerSitemapRoutes(app: Express): void {
  app.get('/robots.txt', handleRobotsRequest);
  app.get('/sitemap.xml', handleSitemapRequest);
}
