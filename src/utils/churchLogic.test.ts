import test from 'node:test';
import assert from 'node:assert/strict';
import {
  getYouTubeEmbedUrl,
  getYouTubeThumbnailUrl,
  isValidYouTubeUrl,
  parseYouTubeId,
} from './youtube.ts';
import {
  getAlternateLanguagePaths,
  resolveTranslation,
  switchLanguagePath,
} from './bilingual.ts';
import {
  canAccessAdminModule,
  contactFormSchema,
  eventInputSchema,
  isSafeHttpOrRelativeUrl,
  isSafeImageSource,
  isUuid,
  pageInputSchema,
  prayerRequestSchema,
  sermonInputSchema,
  siteSettingsSchema,
} from './validation.ts';
import { buildSitemapXml, escapeXml, resolveRequestBaseUrl } from './sitemap.ts';
import {
  extractMapsGroundingSources,
  normalizeImageAspectRatio,
  normalizeImageSize,
  normalizeVideoAspectRatio,
  parseUpstreamGeminiError,
  resolveChatModel,
} from './aiHelpers.ts';
import { buildSecurityHeaders, buildSecurityTxt } from './securityHeaders.ts';
import {
  clampComparePercent,
  getNextSanctuaryViewMode,
  SANCTUARY_HOTSPOTS,
  SANCTUARY_PHOTO_URL,
  SANCTUARY_RENDER_URL,
} from '../three/sanctuaryHotspots.ts';

test('YouTube URL parsing supports watch, short, live, and nocookie formats', () => {
  assert.equal(parseYouTubeId('https://www.youtube.com/watch?v=dQw4w9WgXcQ'), 'dQw4w9WgXcQ');
  assert.equal(parseYouTubeId('https://youtu.be/dQw4w9WgXcQ?si=abc'), 'dQw4w9WgXcQ');
  assert.equal(parseYouTubeId('https://www.youtube.com/live/abcdefghijk'), 'abcdefghijk');
  assert.equal(isValidYouTubeUrl('https://vimeo.com/123456'), false);
  assert.equal(
    getYouTubeEmbedUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://www.youtube-nocookie.com/embed/dQw4w9WgXcQ?rel=0&modestbranding=1'
  );
  assert.equal(
    getYouTubeThumbnailUrl('https://youtu.be/dQw4w9WgXcQ'),
    'https://img.youtube.com/vi/dQw4w9WgXcQ/hqdefault.jpg'
  );
});

test('Bilingual translation resolution returns exact match or explicit fallback', () => {
  const translations = [
    { languageCode: 'en', title: 'Walking in Grace' },
  ];
  const taResult = resolveTranslation(translations, 'ta');
  assert.equal(taResult.item?.title, 'Walking in Grace');
  assert.equal(taResult.isFallback, true);
  assert.equal(taResult.availableLang, 'en');

  const enResult = resolveTranslation(translations, 'en');
  assert.equal(enResult.item?.title, 'Walking in Grace');
  assert.equal(enResult.isFallback, false);
});

test('Language switcher preserves current page path across /ta and /en', () => {
  assert.equal(switchLanguagePath('/ta', 'en'), '/en');
  assert.equal(switchLanguagePath('/ta/sermons/42', 'en'), '/en/sermons/42');
  assert.equal(switchLanguagePath('/en/prayer-request', 'ta'), '/ta/prayer-request');
  assert.deepEqual(getAlternateLanguagePaths('/ta/events'), {
    ta: '/ta/events',
    en: '/en/events',
  });
});

test('Prayer request and contact schemas enforce validation and honeypot spam trap', () => {
  const missingConsent = prayerRequestSchema.safeParse({
    name: 'Arun',
    requestText: 'Please pray for my family peace and health.',
    consent: false,
    website: '',
  });
  assert.equal(missingConsent.success, false);

  const spamFilled = prayerRequestSchema.safeParse({
    requestText: 'Please pray for our church youth ministry.',
    consent: true,
    website: 'https://spam.example',
  });
  assert.equal(spamFilled.success, false);

  const validPrayer = prayerRequestSchema.safeParse({
    requestText: 'Please pray for our Sunday School children.',
    consent: true,
    website: '',
  });
  assert.equal(validPrayer.success, true);

  const validContact = contactFormSchema.safeParse({
    name: 'Priya',
    email: 'priya@example.com',
    subject: 'Sunday service timing',
    message: 'Could you please confirm the English worship timing?',
    website: '',
  });
  assert.equal(validContact.success, true);
});

test('Sermon validation rejects invalid YouTube URLs', () => {
  const invalid = sermonInputSchema.safeParse({
    speaker: 'Pastor',
    sermonDate: '2026-11-22',
    bibleReference: 'Matthew 5:14',
    youtubeUrl: 'https://not-youtube.com/video',
    category: 'Sunday Worship',
    primaryLanguage: 'ta',
    status: 'published',
    translations: [{ languageCode: 'ta', title: 'ஒளியின் பிள்ளைகள்', description: 'செய்தி' }],
  });
  assert.equal(invalid.success, false);
});

test('RBAC role matrix strictly isolates prayer requests, settings, and user management', () => {
  assert.equal(canAccessAdminModule('super_admin', 'users'), true);
  assert.equal(canAccessAdminModule('super_admin', 'prayer_requests'), true);
  assert.equal(canAccessAdminModule('content_editor', 'sermons'), true);
  assert.equal(canAccessAdminModule('content_editor', 'prayer_requests'), false);
  assert.equal(canAccessAdminModule('content_editor', 'users'), false);
  assert.equal(canAccessAdminModule('prayer_manager', 'prayer_requests'), true);
  assert.equal(canAccessAdminModule('prayer_manager', 'sermons'), false);
  assert.equal(canAccessAdminModule('viewer', 'overview'), false);
});

test('Sitemap builder includes active pages/sermons/events/devotionals, excludes drafts, and emits hreflang alternates', () => {
  const xml = buildSitemapXml({
    baseUrl: 'https://stmatthews.example.org/',
    now: new Date('2026-11-21T00:00:00Z'),
    settingsUpdatedAt: new Date('2026-11-20T12:00:00Z'),
    pages: [
      { slug: 'about', pageType: 'about', status: 'published', updatedAt: '2026-11-18T10:00:00Z' },
      { slug: 'privacy-policy', pageType: 'policy', status: 'draft', updatedAt: '2026-11-18T10:00:00Z' },
      { slug: 'christmas-schedule', pageType: 'standard', status: 'published', updatedAt: '2026-11-19T08:00:00Z' },
      { slug: 'internal-notes', pageType: 'standard', status: 'draft', updatedAt: '2026-11-19T08:00:00Z' },
    ],
    sermons: [
      { id: 'sermon-1', status: 'published', updatedAt: '2026-11-15T09:00:00Z' },
      { id: 'sermon-draft', status: 'draft', updatedAt: '2026-11-15T09:00:00Z' },
    ],
    events: [
      { id: 'event-upcoming', status: 'published', startAt: '2026-12-25T10:00:00Z', updatedAt: '2026-11-16T09:00:00Z' },
      { id: 'event-past', status: 'published', startAt: '2026-10-01T10:00:00Z', updatedAt: '2026-10-02T09:00:00Z' },
      { id: 'event-archived', status: 'archived', startAt: '2026-12-01T10:00:00Z', updatedAt: '2026-11-16T09:00:00Z' },
    ],
    devotionals: [
      { id: 'devo-1', status: 'published', updatedAt: '2026-11-21T06:00:00Z' },
      { id: 'devo-draft', status: 'draft', updatedAt: '2026-11-21T06:00:00Z' },
    ],
  });

  // XML header, sitemap namespace, and xhtml hreflang namespace
  assert.match(xml, /^<\?xml version="1\.0" encoding="UTF-8"\?>/);
  assert.ok(xml.includes('xmlns:xhtml="http://www.w3.org/1999/xhtml"'));

  // Active custom & core pages included
  assert.ok(xml.includes('<loc>https://stmatthews.example.org/ta/about</loc>'));
  assert.ok(xml.includes('<loc>https://stmatthews.example.org/en/christmas-schedule</loc>'));
  // Draft pages & items excluded
  assert.ok(!xml.includes('privacy-policy'));
  assert.ok(!xml.includes('internal-notes'));
  assert.ok(!xml.includes('sermon-draft'));
  assert.ok(!xml.includes('event-archived'));
  assert.ok(!xml.includes('devo-draft'));

  // Active sermons, events, devotionals included with proper hreflang alternates and lastmod tags
  assert.ok(xml.includes('<loc>https://stmatthews.example.org/ta/sermons/sermon-1</loc>'));
  assert.ok(xml.includes('<lastmod>2026-11-15T09:00:00.000Z</lastmod>'));
  assert.ok(xml.includes('<lastmod>2026-11-21T06:00:00.000Z</lastmod>'));
  assert.ok(xml.includes('<xhtml:link rel="alternate" hreflang="en" href="https://stmatthews.example.org/en/sermons/sermon-1" />'));
  assert.ok(xml.includes('<xhtml:link rel="alternate" hreflang="x-default" href="https://stmatthews.example.org/ta/sermons/sermon-1" />'));
  assert.ok(xml.includes('<loc>https://stmatthews.example.org/ta/events/event-upcoming</loc>'));
  assert.ok(xml.includes('<loc>https://stmatthews.example.org/en/devotion/devo-1</loc>'));

  // Priority differentiation between upcoming and past event
  const upcomingIdx = xml.indexOf('/ta/events/event-upcoming');
  const upcomingBlock = xml.slice(upcomingIdx, xml.indexOf('</url>', upcomingIdx));
  assert.ok(upcomingBlock.includes('<priority>0.8</priority>'));
  assert.ok(upcomingBlock.includes('<changefreq>weekly</changefreq>'));

  const pastIdx = xml.indexOf('/ta/events/event-past');
  const pastBlock = xml.slice(pastIdx, xml.indexOf('</url>', pastIdx));
  assert.ok(pastBlock.includes('<priority>0.5</priority>'));
  assert.ok(pastBlock.includes('<changefreq>monthly</changefreq>'));

  // Base URL resolver skips placeholder MY_APP_URL
  assert.equal(
    resolveRequestBaseUrl({ host: 'church.local:3000', 'x-forwarded-proto': 'https' }, 'http', 'MY_APP_URL'),
    'https://church.local:3000'
  );
  assert.equal(
    resolveRequestBaseUrl({ host: 'church.local:3000' }, 'http', 'https://ecichurch.org/'),
    'https://ecichurch.org'
  );
});

test('Sitemap filters URLs by available translations per record and supports optional filterLocale', () => {
  const xmlAll = buildSitemapXml({
    baseUrl: 'https://stmatthews.example.org',
    pages: [
      {
        slug: 'tamil-special',
        status: 'published',
        updatedAt: '2026-11-21T08:00:00Z',
        translations: [{ languageCode: 'ta' }],
      },
    ],
    sermons: [
      {
        id: 'en-only-sermon',
        status: 'published',
        updatedAt: '2026-11-21T08:00:00Z',
        translations: [{ languageCode: 'en' }],
      },
    ],
    events: [],
    devotionals: [],
  });

  // Tamil-only page emits /ta/tamil-special but not /en/tamil-special
  assert.ok(xmlAll.includes('<loc>https://stmatthews.example.org/ta/tamil-special</loc>'));
  assert.ok(!xmlAll.includes('<loc>https://stmatthews.example.org/en/tamil-special</loc>'));

  // English-only sermon emits /en/sermons/en-only-sermon (with x-default pointing to /en) and not /ta
  assert.ok(xmlAll.includes('<loc>https://stmatthews.example.org/en/sermons/en-only-sermon</loc>'));
  assert.ok(!xmlAll.includes('<loc>https://stmatthews.example.org/ta/sermons/en-only-sermon</loc>'));
  assert.ok(
    xmlAll.includes(
      '<xhtml:link rel="alternate" hreflang="x-default" href="https://stmatthews.example.org/en/sermons/en-only-sermon" />'
    )
  );

  // Optional filterLocale filters <loc> entries to only the requested locale while retaining hreflang alternates
  const xmlTaOnly = buildSitemapXml({
    baseUrl: 'https://stmatthews.example.org',
    pages: [],
    sermons: [
      {
        id: 'bilingual-sermon',
        status: 'published',
        updatedAt: '2026-11-21T08:00:00Z',
        translations: [{ languageCode: 'ta' }, { languageCode: 'en' }],
      },
    ],
    events: [],
    devotionals: [],
    filterLocale: 'ta',
  });
  assert.ok(xmlTaOnly.includes('<loc>https://stmatthews.example.org/ta/sermons/bilingual-sermon</loc>'));
  assert.ok(!xmlTaOnly.includes('<loc>https://stmatthews.example.org/en/sermons/bilingual-sermon</loc>'));
  assert.ok(
    xmlTaOnly.includes(
      '<xhtml:link rel="alternate" hreflang="en" href="https://stmatthews.example.org/en/sermons/bilingual-sermon" />'
    )
  );
});

test('AI helpers resolve chat model tiers, normalize media presets, and extract Maps grounding chunks', () => {
  assert.deepEqual(resolveChatModel(), {
    mode: 'general',
    model: 'gemini-4-hydrogen',
    requiresPaidTier: false,
  });
  assert.deepEqual(resolveChatModel('fast'), {
    mode: 'fast',
    model: 'gemini-3.1-flash-lite',
    requiresPaidTier: false,
  });
  assert.deepEqual(resolveChatModel('interactive'), {
    mode: 'interactive',
    model: 'gemini-4-neon',
    requiresPaidTier: true,
  });
  assert.deepEqual(resolveChatModel('reasoning'), {
    mode: 'reasoning',
    model: 'gemini-4-carbon',
    requiresPaidTier: true,
  });

  assert.equal(normalizeImageAspectRatio('16:9'), '16:9');
  assert.equal(normalizeImageAspectRatio('invalid'), '1:1');
  assert.equal(normalizeImageSize('2K'), '2K');
  assert.equal(normalizeImageSize('4K'), '1K');
  assert.equal(normalizeVideoAspectRatio('9:16'), '9:16');
  assert.equal(normalizeVideoAspectRatio('4:3'), '16:9');

  const sources = extractMapsGroundingSources({
    candidates: [
      {
        groundingMetadata: {
          groundingChunks: [
            {
              maps: {
                title: 'Koyambedu Metro Station',
                uri: 'https://maps.google.com/?cid=123',
                placeId: 'places/ChIJ123',
                placeAnswerSources: {
                  reviewSnippets: [{ author: 'Ravi', text: 'Clean station exit', uri: 'https://maps.google.com/?cid=123#r1' }],
                },
              },
            },
            {
              maps: {
                title: 'Duplicate Station',
                uri: 'https://maps.google.com/?cid=123',
              },
            },
            { web: { title: 'Ignored non-maps chunk' } },
          ],
        },
      },
    ],
  });
  assert.equal(sources.length, 1);
  assert.equal(sources[0].title, 'Koyambedu Metro Station');
  assert.equal(sources[0].placeId, 'places/ChIJ123');
  assert.equal(sources[0].reviewSnippets?.length, 1);

  const errParsed = parseUpstreamGeminiError({
    status: 403,
    message: JSON.stringify({ error: { code: 403, message: 'Billing account required for this model' } }),
  });
  assert.equal(errParsed.status, 403);
  assert.equal(errParsed.requiresPaidKey, true);
  assert.ok(errParsed.message.includes('Billing account required'));
});

test('Security headers enforce HSTS, nosniff, Referrer-Policy, Permissions-Policy, and iframe-safe CSP', () => {
  const prodHeaders = buildSecurityHeaders({ isProduction: true });
  assert.equal(prodHeaders['Strict-Transport-Security'], 'max-age=31536000; includeSubDomains');
  assert.equal(prodHeaders['X-Content-Type-Options'], 'nosniff');
  assert.equal(prodHeaders['Referrer-Policy'], 'strict-origin-when-cross-origin');
  assert.ok(prodHeaders['Permissions-Policy'].includes('camera=()'));
  assert.equal(prodHeaders['Cross-Origin-Opener-Policy'], 'same-origin-allow-popups');

  const csp = prodHeaders['Content-Security-Policy'];
  assert.ok(csp.includes("object-src 'none'"));
  assert.ok(csp.includes('frame-ancestors'));
  assert.ok(csp.includes('https://aistudio.google.com'));
  assert.ok(!csp.includes("'unsafe-eval'"));

  const txt = buildSecurityTxt({
    baseUrl: 'https://stmatthews.example.org/',
    contactEmail: 'invalid-email',
    now: new Date('2026-12-05T00:00:00Z'),
  });
  assert.ok(txt.includes('Contact: mailto:ecikvkkuppam@gmail.com'));
  assert.ok(txt.includes('Preferred-Languages: ta, en'));
  assert.ok(txt.includes('Canonical: https://stmatthews.example.org/.well-known/security.txt'));
  assert.ok(txt.includes('Expires: 2027-06-'));
});

test('Input security schemas block javascript:/data: XSS URLs, reserved slugs, invalid UUIDs, Host injection, and mass assignment', () => {
  // Protocol & Image URL safety
  assert.equal(isSafeHttpOrRelativeUrl('https://maps.google.com/?q=chennai'), true);
  assert.equal(isSafeHttpOrRelativeUrl('/ta/events'), true);
  assert.equal(isSafeHttpOrRelativeUrl('javascript:alert(1)'), false);
  assert.equal(isSafeHttpOrRelativeUrl('vbscript:msgbox(1)'), false);
  assert.equal(isSafeHttpOrRelativeUrl('data:text/html,<script>alert(1)</script>'), false);
  assert.equal(isSafeHttpOrRelativeUrl('//evil.example.com'), false);

  assert.equal(isSafeImageSource('data:image/png;base64,iVBORw0KGgo='), true);
  assert.equal(isSafeImageSource('data:image/svg+xml;base64,PHN2Zz4='), false);
  assert.equal(isSafeImageSource('javascript:alert(1)'), false);

  // Event registrationUrl blocks javascript: XSS links
  const badEvent = eventInputSchema.safeParse({
    startAt: '2026-12-25T09:00:00Z',
    venue: 'Main Sanctuary',
    registrationUrl: 'javascript:alert(document.cookie)',
    status: 'published',
    translations: [{ languageCode: 'en', title: 'Christmas Worship', description: '' }],
  });
  assert.equal(badEvent.success, false);

  // Page slug blocks traversal / reserved prefixes
  const badPage = pageInputSchema.safeParse({
    slug: 'admin',
    status: 'published',
    translations: [{ languageCode: 'en', title: 'Admin', content: 'Test' }],
  });
  assert.equal(badPage.success, false);

  const traversalPage = pageInputSchema.safeParse({
    slug: '../etc/passwd',
    status: 'published',
    translations: [{ languageCode: 'en', title: 'Bad', content: 'Test' }],
  });
  assert.equal(traversalPage.success, false);

  // Settings schema strips unknown/mass-assigned properties
  const settingsRes = siteSettingsSchema.safeParse({
    churchNameEn: "E.C.I St. Matthew's Church",
    churchNameTa: 'ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்',
    __maliciousExtra: 'should-be-stripped',
    role: 'super_admin',
  });
  assert.equal(settingsRes.success, true);
  if (settingsRes.success) {
    assert.equal('__maliciousExtra' in settingsRes.data, false);
    assert.equal('role' in settingsRes.data, false);
  }

  // UUID guard rejects SQL/non-UUID junk cleanly
  assert.equal(isUuid('550e8400-e29b-41d4-a716-446655440000'), true);
  assert.equal(isUuid("1' OR '1'='1"), false);

  // Host header injection guard & XML escaping
  assert.equal(
    resolveRequestBaseUrl({ host: 'evil.com\r\nSet-Cookie: a=b', 'x-forwarded-proto': 'javascript' }, 'http'),
    'http://localhost:3000'
  );
  assert.equal(escapeXml('<tag attr="1&2">'), '&lt;tag attr=&quot;1&amp;2&quot;&gt;');
});

test('Sanctuary 3D hotspots cover all KVK Kuppam architectural zones and clamp compare slider bounds', () => {
  assert.equal(SANCTUARY_HOTSPOTS.length, 5);
  assert.deepEqual(
    SANCTUARY_HOTSPOTS.map((h) => h.id),
    ['overview', 'crossArch', 'altarChairs', 'pulpitRailing', 'ceilingMusic']
  );
  for (const spot of SANCTUARY_HOTSPOTS) {
    assert.ok(spot.titleEn.length > 0 && spot.titleTa.length > 0);
    assert.ok(spot.descriptionEn.length > 10 && spot.descriptionTa.length > 10);
    assert.equal(spot.cameraPos.length, 3);
    assert.equal(spot.targetPos.length, 3);
  }
  assert.ok(SANCTUARY_PHOTO_URL.includes('90ee1ffa'));
  assert.ok(SANCTUARY_RENDER_URL.includes('church_sanctuary_hero_1796538913140'));

  assert.equal(clampComparePercent(-15), 0);
  assert.equal(clampComparePercent(49.6), 50);
  assert.equal(clampComparePercent(140), 100);
  assert.equal(clampComparePercent(Number.NaN), 50);

  assert.equal(getNextSanctuaryViewMode('interactive'), 'render');
  assert.equal(getNextSanctuaryViewMode('render'), 'compare');
  assert.equal(getNextSanctuaryViewMode('compare'), 'interactive');
});

