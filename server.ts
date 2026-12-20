import 'dotenv/config';
import express, { Request, Response } from 'express';
import path from 'path';
import fs from 'fs';
import { GoogleGenAI, Type } from '@google/genai';
import { and, desc, eq, asc, sql } from 'drizzle-orm';
import { db } from './src/db/index.ts';
import {
  auditLogs,
  contactMessages,
  devotionals,
  devotionalTranslations,
  events,
  eventTranslations,
  mediaAssets,
  memberBookmarks,
  memberNotes,
  ministries,
  ministryTranslations,
  pages,
  pageTranslations,
  prayerRequests,
  profiles,
  sermons,
  sermonTranslations,
  siteSettings,
} from './src/db/schema.ts';
import { DEFAULT_CHURCH_SETTINGS, ensureSeeded } from './src/db/seed.ts';
import {
  AuthRequest,
  requireAuth,
  requireModulePermission,
} from './src/middleware/auth.ts';
import {
  contactFormSchema,
  devotionalInputSchema,
  eventInputSchema,
  isUuid,
  mediaInputSchema,
  ministryInputSchema,
  pageInputSchema,
  prayerRequestSchema,
  sermonInputSchema,
  siteSettingsSchema,
  userRoleUpdateSchema,
} from './src/utils/validation.ts';
import { getYouTubeThumbnailUrl } from './src/utils/youtube.ts';
import registerSitemapRoutes from './src/server/sitemap.ts';
import {
  extractMapsGroundingSources,
  normalizeImageAspectRatio,
  normalizeImageSize,
  normalizeVideoAspectRatio,
  parseUpstreamGeminiError,
  resolveChatModel,
} from './src/utils/aiHelpers.ts';
import { buildSecurityHeaders, buildSecurityTxt } from './src/utils/securityHeaders.ts';
import { resolveRequestBaseUrl } from './src/utils/sitemap.ts';

const PORT = Number(process.env.PORT) || 3000;

// Bounded in-memory rate limiter for public form & AI endpoints
const rateLimitBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(key: string, maxRequests: number, windowMs: number): boolean {
  const now = Date.now();
  if (rateLimitBuckets.size >= 1000) {
    for (const [entryKey, entryBucket] of rateLimitBuckets.entries()) {
      if (entryBucket.resetAt < now) {
        rateLimitBuckets.delete(entryKey);
      }
    }
    if (rateLimitBuckets.size >= 5000) {
      rateLimitBuckets.clear();
    }
  }
  const bucket = rateLimitBuckets.get(key);
  if (!bucket || bucket.resetAt < now) {
    rateLimitBuckets.set(key, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (bucket.count >= maxRequests) {
    return false;
  }
  bucket.count += 1;
  return true;
}

function getGeminiClient() {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) {
    throw new Error('GEMINI_API_KEY is not configured in server secrets.');
  }
  return new GoogleGenAI({
    apiKey,
    httpOptions: {
      headers: {
        'User-Agent': 'aistudio-build',
      },
    },
  });
}

async function getChurchSettings() {
  await ensureSeeded();
  const rows = await db
    .select()
    .from(siteSettings)
    .where(eq(siteSettings.settingKey, 'church_profile'))
    .limit(1);
  if (rows.length === 0) return DEFAULT_CHURCH_SETTINGS;
  return { ...DEFAULT_CHURCH_SETTINGS, ...(rows[0].settingValue as Record<string, unknown>) };
}

async function recordAuditLog(
  req: AuthRequest,
  action: string,
  targetType: string,
  targetId?: string,
  details?: Record<string, unknown>
) {
  try {
    await db.insert(auditLogs).values({
      actorUid: req.profile?.uid || req.user?.uid || 'system',
      actorEmail: req.profile?.email || req.user?.email || null,
      action,
      targetType,
      targetId: targetId || null,
      details: details || null,
    });
  } catch (err) {
    console.error('Failed to record audit log:', err);
  }
}

export async function createExpressApp(options?: { serveFrontend?: boolean }) {
  const serveFrontend = options?.serveFrontend ?? process.env.VERCEL !== '1';
  const app = express();
  app.disable('x-powered-by');
  app.set('trust proxy', 1);

  const securityHeaders = buildSecurityHeaders({
    isProduction: process.env.NODE_ENV === 'production',
  });
  app.use((req: Request, res: Response, next) => {
    for (const [headerName, headerValue] of Object.entries(securityHeaders)) {
      res.setHeader(headerName, headerValue);
    }
    if (
      req.path.startsWith('/api/admin') ||
      req.path.startsWith('/api/ai') ||
      req.path.startsWith('/api/member')
    ) {
      res.setHeader('Cache-Control', 'no-store');
    }
    next();
  });

  app.use(express.json({ limit: '10mb' }));

  // =========================================================================
  // SECURITY & SEO: security.txt, robots.txt & sitemap.xml
  // =========================================================================
  const handleSecurityTxt = async (req: Request, res: Response) => {
    try {
      const settings = await getChurchSettings().catch(() => DEFAULT_CHURCH_SETTINGS);
      const baseUrl = resolveRequestBaseUrl(
        req.headers as Record<string, string | string[] | undefined>,
        req.protocol,
        process.env.APP_URL
      );
      const body = buildSecurityTxt({
        baseUrl,
        contactEmail:
          typeof settings.email === 'string' && settings.email.trim()
            ? settings.email.trim()
            : 'ecikvkkuppam@gmail.com',
      });
      res
        .status(200)
        .set({
          'Content-Type': 'text/plain; charset=utf-8',
          'Cache-Control': 'public, max-age=3600',
        })
        .send(body);
    } catch {
      res.status(200).type('text/plain').send('Contact: mailto:ecikvkkuppam@gmail.com\nPreferred-Languages: ta, en\n');
    }
  };
  app.get('/.well-known/security.txt', handleSecurityTxt);
  app.get('/security.txt', handleSecurityTxt);

  registerSitemapRoutes(app);

  // =========================================================================
  // PUBLIC API ROUTES
  // =========================================================================
  app.get('/api/public/bootstrap', async (_req: Request, res: Response) => {
    try {
      const settings = await getChurchSettings();

      const latestSermons = await db.query.sermons.findMany({
        where: eq(sermons.status, 'published'),
        orderBy: [desc(sermons.isFeatured), desc(sermons.sermonDate)],
        limit: 3,
        with: { translations: true },
      });

      const startOfToday = new Date();
      startOfToday.setUTCHours(0, 0, 0, 0);

      const allPublishedEvents = await db.query.events.findMany({
        where: eq(events.status, 'published'),
        orderBy: [asc(events.startAt)],
        with: { translations: true },
      });

      const futurePublishedEvents = allPublishedEvents.filter(
        (ev) => new Date(ev.startAt).getTime() >= startOfToday.getTime()
      );
      const pastPublishedEvents = allPublishedEvents
        .filter((ev) => new Date(ev.startAt).getTime() < startOfToday.getTime())
        .sort((a, b) => new Date(b.startAt).getTime() - new Date(a.startAt).getTime());

      const upcomingEvents = [...futurePublishedEvents, ...pastPublishedEvents].slice(0, 3);

      const publishedMinistries = await db.query.ministries.findMany({
        where: eq(ministries.status, 'published'),
        orderBy: [asc(ministries.sortOrder)],
        with: { translations: true },
      });

      const dailyVerses = await db.query.devotionals.findMany({
        where: and(eq(devotionals.status, 'published'), eq(devotionals.isDailyVerse, true)),
        orderBy: [desc(devotionals.publicationDate)],
        limit: 1,
        with: { translations: true },
      });

      const publishedDevos = await db.query.devotionals.findMany({
        where: eq(devotionals.status, 'published'),
        orderBy: [desc(devotionals.publicationDate)],
        limit: 3,
        with: { translations: true },
      });

      res.set('Cache-Control', 'no-store');
      res.json({
        settings,
        latestSermon: latestSermons[0] || null,
        recentSermons: latestSermons,
        upcomingEvents,
        ministries: publishedMinistries,
        dailyVerse: dailyVerses[0] || publishedDevos[0] || null,
      });
    } catch (error) {
      console.error('Public bootstrap failed:', error);
      res.status(500).json({ error: 'Unable to load church site data.' });
    }
  });

  app.get('/api/public/pages/:slug', async (req: Request, res: Response) => {
    try {
      await ensureSeeded();
      const page = await db.query.pages.findFirst({
        where: and(eq(pages.slug, req.params.slug), eq(pages.status, 'published')),
        with: { translations: true },
      });
      if (!page) {
        return res.status(404).json({ error: 'Page not found' });
      }
      res.json(page);
    } catch (error) {
      console.error('Fetch page failed:', error);
      res.status(500).json({ error: 'Failed to load page' });
    }
  });

  app.get('/api/public/sermons', async (_req: Request, res: Response) => {
    try {
      await ensureSeeded();
      const list = await db.query.sermons.findMany({
        where: eq(sermons.status, 'published'),
        orderBy: [desc(sermons.isFeatured), desc(sermons.sermonDate)],
        with: { translations: true },
      });
      res.json(list);
    } catch (error) {
      console.error('Fetch sermons failed:', error);
      res.status(500).json({ error: 'Failed to load sermons' });
    }
  });

  app.get('/api/public/sermons/:id', async (req: Request, res: Response) => {
    if (!isUuid(req.params.id)) {
      return res.status(404).json({ error: 'Sermon not found' });
    }
    try {
      await ensureSeeded();
      const item = await db.query.sermons.findFirst({
        where: and(eq(sermons.id, req.params.id), eq(sermons.status, 'published')),
        with: { translations: true },
      });
      if (!item) return res.status(404).json({ error: 'Sermon not found' });
      res.json(item);
    } catch (error) {
      console.error('Fetch sermon detail failed:', error);
      res.status(500).json({ error: 'Failed to load sermon' });
    }
  });

  app.get('/api/public/events', async (_req: Request, res: Response) => {
    try {
      await ensureSeeded();
      const list = await db.query.events.findMany({
        where: sql`${events.status} IN ('published', 'archived')`,
        orderBy: [asc(events.startAt)],
        with: { translations: true },
      });
      const startOfToday = new Date();
      startOfToday.setUTCHours(0, 0, 0, 0);
      const sorted = [...list].sort((a, b) => {
        const aTime = new Date(a.startAt).getTime();
        const bTime = new Date(b.startAt).getTime();
        const aUpcoming = a.status === 'published' && aTime >= startOfToday.getTime();
        const bUpcoming = b.status === 'published' && bTime >= startOfToday.getTime();
        if (aUpcoming !== bUpcoming) return aUpcoming ? -1 : 1;
        return aUpcoming ? aTime - bTime : bTime - aTime;
      });
      res.set('Cache-Control', 'no-store');
      res.json(sorted);
    } catch (error) {
      console.error('Fetch events failed:', error);
      res.status(500).json({ error: 'Failed to load events' });
    }
  });

  app.get('/api/public/events/:id', async (req: Request, res: Response) => {
    if (!isUuid(req.params.id)) {
      return res.status(404).json({ error: 'Event not found' });
    }
    try {
      await ensureSeeded();
      const item = await db.query.events.findFirst({
        where: and(
          eq(events.id, req.params.id),
          sql`${events.status} IN ('published', 'archived')`
        ),
        with: { translations: true },
      });
      if (!item) return res.status(404).json({ error: 'Event not found' });
      res.json(item);
    } catch (error) {
      console.error('Fetch event detail failed:', error);
      res.status(500).json({ error: 'Failed to load event' });
    }
  });

  app.get('/api/public/ministries', async (_req: Request, res: Response) => {
    try {
      await ensureSeeded();
      const list = await db.query.ministries.findMany({
        where: eq(ministries.status, 'published'),
        orderBy: [asc(ministries.sortOrder)],
        with: { translations: true },
      });
      res.json(list);
    } catch (error) {
      console.error('Fetch ministries failed:', error);
      res.status(500).json({ error: 'Failed to load ministries' });
    }
  });

  app.get('/api/public/devotionals', async (_req: Request, res: Response) => {
    try {
      await ensureSeeded();
      const list = await db.query.devotionals.findMany({
        where: eq(devotionals.status, 'published'),
        orderBy: [desc(devotionals.publicationDate)],
        with: { translations: true },
      });
      res.json(list);
    } catch (error) {
      console.error('Fetch devotionals failed:', error);
      res.status(500).json({ error: 'Failed to load devotionals' });
    }
  });

  app.get('/api/public/devotionals/:id', async (req: Request, res: Response) => {
    if (!isUuid(req.params.id)) {
      return res.status(404).json({ error: 'Devotional not found' });
    }
    try {
      await ensureSeeded();
      const item = await db.query.devotionals.findFirst({
        where: and(eq(devotionals.id, req.params.id), eq(devotionals.status, 'published')),
        with: { translations: true },
      });
      if (!item) return res.status(404).json({ error: 'Devotional not found' });
      res.json(item);
    } catch (error) {
      console.error('Fetch devotional detail failed:', error);
      res.status(500).json({ error: 'Failed to load devotional' });
    }
  });

  app.post('/api/public/prayer-requests', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`prayer:${ip}`, 5, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many requests. Please try again later.' });
    }

    const parsed = prayerRequestSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid prayer request submission.',
      });
    }

    try {
      const deleteAfter = new Date(Date.now() + 90 * 24 * 60 * 60 * 1000); // 90-day retention policy
      const [inserted] = await db
        .insert(prayerRequests)
        .values({
          name: parsed.data.name || null,
          contact: parsed.data.contact || null,
          requestText: parsed.data.requestText,
          consent: parsed.data.consent,
          status: 'received',
          deleteAfter,
        })
        .returning({ id: prayerRequests.id, createdAt: prayerRequests.createdAt });

      res.status(201).json({
        success: true,
        id: inserted.id,
        message: 'Prayer request received confidentially.',
      });
    } catch (error) {
      console.error('Save prayer request failed:', error);
      res.status(500).json({ error: 'Failed to submit prayer request.' });
    }
  });

  app.post('/api/public/contact', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`contact:${ip}`, 5, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Too many messages. Please wait a few minutes.' });
    }

    const parsed = contactFormSchema.safeParse(req.body);
    if (!parsed.success) {
      return res.status(400).json({
        error: parsed.error.issues[0]?.message || 'Invalid contact form input.',
      });
    }

    try {
      const [inserted] = await db
        .insert(contactMessages)
        .values({
          name: parsed.data.name,
          email: parsed.data.email || null,
          phone: parsed.data.phone || null,
          subject: parsed.data.subject,
          message: parsed.data.message,
          status: 'new',
        })
        .returning({ id: contactMessages.id });

      res.status(201).json({ success: true, id: inserted.id });
    } catch (error) {
      console.error('Save contact message failed:', error);
      res.status(500).json({ error: 'Failed to send message.' });
    }
  });

  // =========================================================================
  // GEMINI AI ROUTES (Server-side only using @google/genai)
  // =========================================================================
  app.post('/api/ai/chat', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`ai-chat:${ip}`, 20, 5 * 60 * 1000)) {
      return res.status(429).json({ error: 'Rate limit reached. Please pause briefly.' });
    }

    const { message, history = [], lang = 'ta', modelMode = 'general' } = req.body || {};
    if (!message || typeof message !== 'string' || !message.trim()) {
      return res.status(400).json({ error: 'Message is required.' });
    }

    const { model, requiresPaidTier } = resolveChatModel(
      typeof modelMode === 'string' ? modelMode : 'general'
    );

    try {
      const settings = await getChurchSettings();
      const scheduleSummary = Array.isArray(settings.worshipSchedule)
        ? settings.worshipSchedule
            .map((s: any) => `- ${s.dayEn} / ${s.dayTa}: ${s.time} (${s.locationEn})`)
            .join('\n')
        : '';

      const systemInstruction = `You are the warm, respectful bilingual Church Companion Assistant for E.C.I St. Matthew's Church (இ.சி.ஐ தூய மத்தேயு தேவாலயம்).
Respond in ${lang === 'ta' ? 'natural, respectful Tamil (தமிழ்) unless the user writes in English' : 'clear, welcoming English unless the user writes in Tamil'}.
Help visitors and congregation members with worship timings, ministries (Sunday School, VBS, Youth, Women's & Men's Fellowship, Family Worship, Prayer Meetings, Evangelism), how to submit a prayer request, and Bible scripture questions.
Strict honesty rules:
- Never fabricate a church address, phone number, pastor's name, or historical date.
- Current church address setting: ${settings.addressEn}
- Current phone setting: ${settings.phone || 'Not yet configured by church admin'}
- Current worship schedule:\n${scheduleSummary}
Keep answers concise, compassionate, and grounded.`;

      const ai = getGeminiClient();
      const formattedHistory = Array.isArray(history)
        ? history
            .filter(
              (m: any) =>
                m &&
                (m.role === 'user' || m.role === 'model') &&
                typeof m.text === 'string' &&
                m.text.trim()
            )
            .slice(-16)
            .map((m: any) => ({
              role: m.role,
              parts: [{ text: m.text }],
            }))
        : [];

      const chat = ai.chats.create({
        model,
        config: { systemInstruction },
        history: formattedHistory,
      });

      const response = await chat.sendMessage({ message: message.trim() });
      res.json({ reply: response.text || '', model, requiresPaidTier });
    } catch (error: any) {
      console.error('Gemini chat failed:', error);
      const parsed = parseUpstreamGeminiError(error);
      res.status(parsed.status).json({
        error: parsed.message,
        requiresPaidKey: parsed.requiresPaidKey || requiresPaidTier,
        model,
      });
    }
  });

  app.post('/api/ai/maps-grounding', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`ai-maps:${ip}`, 15, 5 * 60 * 1000)) {
      return res.status(429).json({ error: 'Rate limit reached. Please pause briefly.' });
    }

    const { prompt, lat, lng, lang = 'ta' } = req.body || {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'A location or neighborhood question is required.' });
    }

    try {
      const settings = await getChurchSettings();
      const validLat =
        typeof lat === 'number' && Number.isFinite(lat)
          ? lat
          : typeof settings.latitude === 'number'
            ? settings.latitude
            : undefined;
      const validLng =
        typeof lng === 'number' && Number.isFinite(lng)
          ? lng
          : typeof settings.longitude === 'number'
            ? settings.longitude
            : undefined;

      const ai = getGeminiClient();
      const config: Record<string, any> = {
        tools: [{ googleMaps: {} }],
      };
      if (validLat !== undefined && validLng !== undefined) {
        config.toolConfig = {
          retrievalConfig: {
            latLng: { latitude: validLat, longitude: validLng },
          },
        };
      }

      const languageNote =
        lang === 'ta'
          ? 'Answer in clear, helpful Tamil (தமிழ்) while keeping real place names recognizable.'
          : 'Answer in clear, helpful English.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: `${languageNote}\nOnly cite verified places returned by Google Maps grounding. Question: ${prompt.trim()}`,
        config,
      });

      const sources = extractMapsGroundingSources(response);
      res.json({
        answer: response.text || '',
        sources,
        model: 'gemini-4-hydrogen',
      });
    } catch (error: any) {
      console.error('Gemini Maps grounding failed:', error);
      const parsed = parseUpstreamGeminiError(error);
      res.status(parsed.status).json({ error: parsed.message, requiresPaidKey: parsed.requiresPaidKey });
    }
  });

  app.post('/api/ai/images', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`ai-gen-img:${ip}`, 8, 5 * 60 * 1000)) {
      return res.status(429).json({ error: 'Rate limit reached. Please pause briefly.' });
    }

    const { prompt, imageBase64, mimeType, aspectRatio, imageSize } = req.body || {};
    if (!prompt || typeof prompt !== 'string' || !prompt.trim()) {
      return res.status(400).json({ error: 'Please describe the image you want to create or edit.' });
    }

    const safeRatio = normalizeImageAspectRatio(aspectRatio);
    const safeSize = normalizeImageSize(imageSize);
    const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const safeMime = allowedMime.has(mimeType) ? mimeType : 'image/jpeg';

    try {
      const ai = getGeminiClient();
      const parts: any[] = [];
      if (typeof imageBase64 === 'string' && imageBase64.trim()) {
        const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
        parts.push({ inlineData: { mimeType: safeMime, data: cleanBase64 } });
      }
      parts.push({ text: prompt.trim() });

      const response = await ai.models.generateContent({
        model: 'gemini-nano-banana-2.1',
        contents: [{ parts }],
        config: {
          responseModalities: ['TEXT', 'IMAGE'],
          imageConfig: {
            aspectRatio: safeRatio,
            imageSize: safeSize,
          },
        },
      });

      let outImageBase64: string | null = null;
      let outMimeType = 'image/png';
      let caption = '';

      const respParts = response.candidates?.[0]?.content?.parts || [];
      for (const part of respParts) {
        if (part.text) {
          caption += part.text;
        } else if (part.inlineData?.data) {
          outImageBase64 = part.inlineData.data;
          outMimeType = part.inlineData.mimeType || 'image/png';
        }
      }

      if (!outImageBase64) {
        return res.status(502).json({
          error: caption || 'Model completed without returning an image.',
        });
      }

      res.json({
        imageDataUrl: `data:${outMimeType};base64,${outImageBase64}`,
        mimeType: outMimeType,
        caption: caption.trim(),
        model: 'gemini-nano-banana-2.1',
        aspectRatio: safeRatio,
      });
    } catch (error: any) {
      console.error('Gemini image generation/edit failed:', error);
      const parsed = parseUpstreamGeminiError(error);
      res.status(parsed.status).json({
        error: parsed.message,
        requiresPaidKey: true,
        model: 'gemini-nano-banana-2.1',
      });
    }
  });

  app.post('/api/ai/video', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`ai-video:${ip}`, 4, 10 * 60 * 1000)) {
      return res.status(429).json({ error: 'Video generation limit reached. Please pause briefly.' });
    }

    const { imageBase64, mimeType, prompt, aspectRatio } = req.body || {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'A source photo is required to animate into video.' });
    }

    const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const safeMime = allowedMime.has(mimeType) ? mimeType : 'image/jpeg';
    const safeRatio = normalizeVideoAspectRatio(aspectRatio);
    const motionPrompt =
      typeof prompt === 'string' && prompt.trim()
        ? prompt.trim()
        : 'Gentle, reverent camera pan with warm sunlit rays drifting slowly across the scene.';

    try {
      const cleanBase64 = imageBase64.includes(',') ? imageBase64.split(',')[1] : imageBase64;
      const ai = getGeminiClient();

      const interaction: any = await ai.interactions.create(
        {
          model: 'gemini-omni-1.2-flash',
          input: [
            { type: 'text', text: motionPrompt },
            { type: 'image', data: cleanBase64, mime_type: safeMime },
          ],
          response_format: {
            type: 'video',
            aspect_ratio: safeRatio,
          },
        },
        { timeout: 300000 }
      );

      const outputVideo = interaction?.output_video;
      const rawData = outputVideo?.data || outputVideo;
      if (!rawData) {
        return res.status(502).json({ error: 'Video generation completed without returning video bytes.' });
      }

      const outMime = outputVideo?.mime_type || 'video/mp4';
      const base64Video =
        typeof rawData === 'string'
          ? rawData
          : Buffer.from(rawData).toString('base64');

      res.json({
        videoDataUrl: base64Video.startsWith('data:')
          ? base64Video
          : `data:${outMime};base64,${base64Video}`,
        mimeType: outMime,
        aspectRatio: safeRatio,
        model: 'gemini-omni-1.2-flash',
      });
    } catch (error: any) {
      console.error('Gemini photo-to-video failed:', error);
      const parsed = parseUpstreamGeminiError(error);
      res.status(parsed.status).json({
        error: parsed.message,
        requiresPaidKey: true,
        model: 'gemini-omni-1.2-flash',
      });
    }
  });

  app.post('/api/ai/analyze-image', async (req: Request, res: Response) => {
    const ip = req.ip || 'unknown';
    if (!checkRateLimit(`ai-img:${ip}`, 10, 5 * 60 * 1000)) {
      return res.status(429).json({ error: 'Rate limit reached. Please try again shortly.' });
    }

    const { imageBase64, mimeType, prompt, lang = 'en' } = req.body || {};
    if (!imageBase64 || typeof imageBase64 !== 'string') {
      return res.status(400).json({ error: 'Image data is required.' });
    }
    const allowedMime = new Set(['image/jpeg', 'image/png', 'image/webp']);
    const safeMime = allowedMime.has(mimeType) ? mimeType : 'image/jpeg';

    try {
      const cleanBase64 = imageBase64.includes(',')
        ? imageBase64.split(',')[1]
        : imageBase64;

      const ai = getGeminiClient();
      const userGuidance =
        typeof prompt === 'string' && prompt.trim()
          ? prompt.trim()
          : 'Analyze this church photo, bulletin, or scripture note. Describe what is shown, extract any visible announcement or Bible reference, and write accessible bilingual (English and Tamil) alt text.';

      const response = await ai.models.generateContent({
        model: 'gemini-4-hydrogen',
        contents: {
          parts: [
            { inlineData: { mimeType: safeMime, data: cleanBase64 } },
            {
              text: `${userGuidance}\nPrimary UI language preference: ${lang === 'ta' ? 'Tamil' : 'English'}. Never invent names or addresses not visible in the image.`,
            },
          ],
        },
        config: {
          responseMimeType: 'application/json',
          responseSchema: {
            type: Type.OBJECT,
            properties: {
              summaryEn: {
                type: Type.STRING,
                description: 'Detailed English analysis of the image and any visible text.',
              },
              summaryTa: {
                type: Type.STRING,
                description: 'Natural Tamil summary of the image and any visible text.',
              },
              altTextEn: {
                type: Type.STRING,
                description: 'Concise accessible English alt text under 140 characters.',
              },
              altTextTa: {
                type: Type.STRING,
                description: 'Concise accessible Tamil alt text under 140 characters.',
              },
              tags: {
                type: Type.ARRAY,
                items: { type: Type.STRING },
                description: 'Up to 5 relevant church/topic keywords.',
              },
            },
          },
        },
      });

      const parsed = JSON.parse((response.text || '{}').trim());
      res.json(parsed);
    } catch (error: any) {
      console.error('Gemini image analysis failed:', error);
      const parsedErr = parseUpstreamGeminiError(error);
      res.status(parsedErr.status).json({ error: parsedErr.message });
    }
  });

  // =========================================================================
  // MEMBER PORTAL API ROUTES (Protected by Supabase Auth, owner-scoped)
  // =========================================================================
  app.get('/api/member/bookmarks', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.profile!.uid;
      const rows = await db
        .select()
        .from(memberBookmarks)
        .where(eq(memberBookmarks.userUid, uid))
        .orderBy(desc(memberBookmarks.createdAt))
        .limit(50);
      res.json(rows);
    } catch (error) {
      console.error('Fetch member bookmarks failed:', error);
      res.status(500).json({ error: 'Unable to load saved bookmarks.' });
    }
  });

  app.post('/api/member/bookmarks', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.profile!.uid;
      const body = req.body || {};
      const targetType =
        body.targetType === 'sermon' ||
        body.targetType === 'devotional' ||
        body.targetType === 'event'
          ? body.targetType
          : null;
      const targetId = typeof body.targetId === 'string' ? body.targetId.trim().slice(0, 128) : '';
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 220) : '';
      const subtitle =
        typeof body.subtitle === 'string' && body.subtitle.trim()
          ? body.subtitle.trim().slice(0, 260)
          : null;
      const rawUrl = typeof body.url === 'string' ? body.url.trim().slice(0, 300) : '';
      const safeUrl = rawUrl.startsWith('/') && !rawUrl.startsWith('//') ? rawUrl : '';

      if (!targetType || !targetId || !title || !safeUrl) {
        return res.status(400).json({ error: 'Invalid bookmark payload.' });
      }

      const [saved] = await db
        .insert(memberBookmarks)
        .values({
          userUid: uid,
          targetType,
          targetId,
          title,
          subtitle,
          url: safeUrl,
        })
        .onConflictDoUpdate({
          target: [memberBookmarks.userUid, memberBookmarks.targetType, memberBookmarks.targetId],
          set: { title, subtitle, url: safeUrl },
        })
        .returning();

      res.status(201).json(saved);
    } catch (error) {
      console.error('Save member bookmark failed:', error);
      res.status(500).json({ error: 'Unable to save bookmark.' });
    }
  });

  app.delete('/api/member/bookmarks/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id;
      if (!isUuid(id)) {
        return res.status(400).json({ error: 'Invalid bookmark ID.' });
      }
      const uid = req.profile!.uid;
      await db
        .delete(memberBookmarks)
        .where(and(eq(memberBookmarks.id, id), eq(memberBookmarks.userUid, uid)));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete member bookmark failed:', error);
      res.status(500).json({ error: 'Unable to delete bookmark.' });
    }
  });

  app.get('/api/member/notes', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.profile!.uid;
      const rows = await db
        .select()
        .from(memberNotes)
        .where(eq(memberNotes.userUid, uid))
        .orderBy(desc(memberNotes.updatedAt))
        .limit(50);
      res.json(rows);
    } catch (error) {
      console.error('Fetch member notes failed:', error);
      res.status(500).json({ error: 'Unable to load reflection notes.' });
    }
  });

  app.post('/api/member/notes', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const uid = req.profile!.uid;
      const body = req.body || {};
      const title = typeof body.title === 'string' ? body.title.trim().slice(0, 180) : '';
      const content = typeof body.content === 'string' ? body.content.trim().slice(0, 5000) : '';
      const bibleReference =
        typeof body.bibleReference === 'string' && body.bibleReference.trim()
          ? body.bibleReference.trim().slice(0, 120)
          : null;

      if (!title || !content) {
        return res.status(400).json({ error: 'Title and note content are required.' });
      }

      const [saved] = await db
        .insert(memberNotes)
        .values({
          userUid: uid,
          title,
          bibleReference,
          content,
        })
        .returning();

      res.status(201).json(saved);
    } catch (error) {
      console.error('Create member note failed:', error);
      res.status(500).json({ error: 'Unable to save reflection note.' });
    }
  });

  app.delete('/api/member/notes/:id', requireAuth, async (req: AuthRequest, res: Response) => {
    try {
      const id = req.params.id;
      if (!isUuid(id)) {
        return res.status(400).json({ error: 'Invalid note ID.' });
      }
      const uid = req.profile!.uid;
      await db
        .delete(memberNotes)
        .where(and(eq(memberNotes.id, id), eq(memberNotes.userUid, uid)));
      res.json({ deleted: true });
    } catch (error) {
      console.error('Delete member note failed:', error);
      res.status(500).json({ error: 'Unable to delete reflection note.' });
    }
  });

  // =========================================================================
  // ADMIN API ROUTES (Protected by Supabase Auth + PostgreSQL RBAC)
  // =========================================================================
  app.get('/api/admin/me', requireAuth, async (req: AuthRequest, res: Response) => {
    res.json({ profile: req.profile });
  });

  app.get(
    '/api/admin/overview',
    requireAuth,
    requireModulePermission('overview'),
    async (req: AuthRequest, res: Response) => {
      try {
        await ensureSeeded();
        const [
          publishedSermonsCount,
          upcomingEventsCount,
          publishedPagesCount,
          draftPagesCount,
          draftSermonsCount,
          prayerCount,
          recentLogs,
        ] = await Promise.all([
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(sermons)
            .where(eq(sermons.status, 'published')),
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(events)
            .where(eq(events.status, 'published')),
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(pages)
            .where(eq(pages.status, 'published')),
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(pages)
            .where(eq(pages.status, 'draft')),
          db
            .select({ count: sql<number>`count(*)::int` })
            .from(sermons)
            .where(eq(sermons.status, 'draft')),
          req.profile?.role === 'super_admin' || req.profile?.role === 'prayer_manager'
            ? db.select({ count: sql<number>`count(*)::int` }).from(prayerRequests)
            : Promise.resolve([{ count: null }]),
          db.select().from(auditLogs).orderBy(desc(auditLogs.createdAt)).limit(8),
        ]);

        res.json({
          publishedSermons: publishedSermonsCount[0]?.count ?? 0,
          upcomingEvents: upcomingEventsCount[0]?.count ?? 0,
          publishedPages: publishedPagesCount[0]?.count ?? 0,
          draftContent:
            (draftPagesCount[0]?.count ?? 0) + (draftSermonsCount[0]?.count ?? 0),
          prayerRequests: prayerCount[0]?.count ?? null,
          recentUpdates: recentLogs,
        });
      } catch (error) {
        console.error('Admin overview failed:', error);
        res.status(500).json({ error: 'Failed to load dashboard overview' });
      }
    }
  );

  // --- Pages ---
  app.get(
    '/api/admin/pages',
    requireAuth,
    requireModulePermission('pages'),
    async (_req, res) => {
      try {
        const list = await db.query.pages.findMany({
          orderBy: [desc(pages.updatedAt)],
          with: { translations: true },
        });
        res.json(list);
      } catch (error) {
        console.error('Admin fetch pages failed:', error);
        res.status(500).json({ error: 'Failed to load pages' });
      }
    }
  );

  app.post(
    '/api/admin/pages',
    requireAuth,
    requireModulePermission('pages'),
    async (req: AuthRequest, res: Response) => {
      const parsed = pageInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid page input.' });
      }
      const d = parsed.data;
      try {
        const [created] = await db
          .insert(pages)
          .values({
            slug: d.slug,
            pageType: d.pageType,
            status: d.status,
            createdBy: req.profile?.id,
            publishedAt: d.status === 'published' ? new Date() : null,
          })
          .returning();

        for (const t of d.translations) {
          await db.insert(pageTranslations).values({
            pageId: created.id,
            languageCode: t.languageCode,
            title: t.title,
            content: t.content,
            seoTitle: t.seoTitle || null,
            seoDescription: t.seoDescription || null,
          });
        }
        await recordAuditLog(req, 'CREATE_PAGE', 'pages', created.id, { slug: created.slug });
        const full = await db.query.pages.findFirst({
          where: eq(pages.id, created.id),
          with: { translations: true },
        });
        res.status(201).json(full);
      } catch (error: any) {
        if (error?.code === '23505') {
          return res.status(409).json({ error: 'A page with this slug already exists.' });
        }
        console.error('Create page failed:', error);
        res.status(500).json({ error: 'Failed to create page.' });
      }
    }
  );

  app.put(
    '/api/admin/pages/:id',
    requireAuth,
    requireModulePermission('pages'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Page not found' });
      }
      const parsed = pageInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid page input.' });
      }
      const d = parsed.data;
      try {
        const [updated] = await db
          .update(pages)
          .set({
            slug: d.slug,
            pageType: d.pageType,
            status: d.status,
            publishedAt: d.status === 'published' ? new Date() : null,
            updatedAt: new Date(),
          })
          .where(eq(pages.id, req.params.id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Page not found' });

        await db.delete(pageTranslations).where(eq(pageTranslations.pageId, updated.id));
        for (const t of d.translations) {
          await db.insert(pageTranslations).values({
            pageId: updated.id,
            languageCode: t.languageCode,
            title: t.title,
            content: t.content,
            seoTitle: t.seoTitle || null,
            seoDescription: t.seoDescription || null,
          });
        }
        await recordAuditLog(req, 'UPDATE_PAGE', 'pages', updated.id, { status: d.status });
        const full = await db.query.pages.findFirst({
          where: eq(pages.id, updated.id),
          with: { translations: true },
        });
        res.json(full);
      } catch (error: any) {
        if (error?.code === '23505') {
          return res.status(409).json({ error: 'A page with this slug already exists.' });
        }
        console.error('Update page failed:', error);
        res.status(500).json({ error: 'Failed to update page.' });
      }
    }
  );

  app.delete(
    '/api/admin/pages/:id',
    requireAuth,
    requireModulePermission('pages'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Page not found' });
      }
      try {
        await db.delete(pages).where(eq(pages.id, req.params.id));
        await recordAuditLog(req, 'DELETE_PAGE', 'pages', req.params.id);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete page failed:', error);
        res.status(500).json({ error: 'Failed to delete page.' });
      }
    }
  );

  // --- Sermons ---
  app.get(
    '/api/admin/sermons',
    requireAuth,
    requireModulePermission('sermons'),
    async (_req, res) => {
      try {
        const list = await db.query.sermons.findMany({
          orderBy: [desc(sermons.sermonDate)],
          with: { translations: true },
        });
        res.json(list);
      } catch (error) {
        console.error('Admin fetch sermons failed:', error);
        res.status(500).json({ error: 'Failed to load sermons.' });
      }
    }
  );

  app.post(
    '/api/admin/sermons',
    requireAuth,
    requireModulePermission('sermons'),
    async (req: AuthRequest, res: Response) => {
      const parsed = sermonInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      }
      const d = parsed.data;
      try {
        const thumb = d.thumbnailUrl || getYouTubeThumbnailUrl(d.youtubeUrl) || null;
        const [created] = await db
          .insert(sermons)
          .values({
            speaker: d.speaker,
            sermonDate: d.sermonDate,
            bibleReference: d.bibleReference,
            youtubeUrl: d.youtubeUrl,
            thumbnailUrl: thumb,
            category: d.category,
            primaryLanguage: d.primaryLanguage,
            isFeatured: d.isFeatured,
            status: d.status,
            createdBy: req.profile?.id,
          })
          .returning();

        for (const t of d.translations) {
          await db.insert(sermonTranslations).values({
            sermonId: created.id,
            languageCode: t.languageCode,
            title: t.title,
            description: t.description,
          });
        }
        await recordAuditLog(req, 'CREATE_SERMON', 'sermons', created.id, { speaker: d.speaker });
        const full = await db.query.sermons.findFirst({
          where: eq(sermons.id, created.id),
          with: { translations: true },
        });
        res.status(201).json(full);
      } catch (error) {
        console.error('Create sermon failed:', error);
        res.status(500).json({ error: 'Failed to create sermon.' });
      }
    }
  );

  app.put(
    '/api/admin/sermons/:id',
    requireAuth,
    requireModulePermission('sermons'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Sermon not found' });
      }
      const parsed = sermonInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      }
      const d = parsed.data;
      try {
        const thumb = d.thumbnailUrl || getYouTubeThumbnailUrl(d.youtubeUrl) || null;
        const [updated] = await db
          .update(sermons)
          .set({
            speaker: d.speaker,
            sermonDate: d.sermonDate,
            bibleReference: d.bibleReference,
            youtubeUrl: d.youtubeUrl,
            thumbnailUrl: thumb,
            category: d.category,
            primaryLanguage: d.primaryLanguage,
            isFeatured: d.isFeatured,
            status: d.status,
            updatedAt: new Date(),
          })
          .where(eq(sermons.id, req.params.id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Sermon not found' });

        await db.delete(sermonTranslations).where(eq(sermonTranslations.sermonId, updated.id));
        for (const t of d.translations) {
          await db.insert(sermonTranslations).values({
            sermonId: updated.id,
            languageCode: t.languageCode,
            title: t.title,
            description: t.description,
          });
        }
        await recordAuditLog(req, 'UPDATE_SERMON', 'sermons', updated.id, { status: d.status });
        const full = await db.query.sermons.findFirst({
          where: eq(sermons.id, updated.id),
          with: { translations: true },
        });
        res.json(full);
      } catch (error) {
        console.error('Update sermon failed:', error);
        res.status(500).json({ error: 'Failed to update sermon.' });
      }
    }
  );

  app.delete(
    '/api/admin/sermons/:id',
    requireAuth,
    requireModulePermission('sermons'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Sermon not found' });
      }
      try {
        await db.delete(sermons).where(eq(sermons.id, req.params.id));
        await recordAuditLog(req, 'DELETE_SERMON', 'sermons', req.params.id);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete sermon failed:', error);
        res.status(500).json({ error: 'Failed to delete sermon.' });
      }
    }
  );

  // --- Events ---
  app.get(
    '/api/admin/events',
    requireAuth,
    requireModulePermission('events'),
    async (_req, res) => {
      try {
        const list = await db.query.events.findMany({
          orderBy: [desc(events.startAt)],
          with: { translations: true },
        });
        res.json(list);
      } catch (error) {
        console.error('Admin fetch events failed:', error);
        res.status(500).json({ error: 'Failed to load events.' });
      }
    }
  );

  app.post(
    '/api/admin/events',
    requireAuth,
    requireModulePermission('events'),
    async (req: AuthRequest, res: Response) => {
      const parsed = eventInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event' });
      }
      const d = parsed.data;
      try {
        const [created] = await db
          .insert(events)
          .values({
            startAt: new Date(d.startAt),
            endAt: d.endAt ? new Date(d.endAt) : null,
            venue: d.venue,
            mapsUrl: d.mapsUrl || null,
            bannerUrl: d.bannerUrl || null,
            registrationUrl: d.registrationUrl || null,
            status: d.status,
            createdBy: req.profile?.id,
          })
          .returning();

        for (const t of d.translations) {
          await db.insert(eventTranslations).values({
            eventId: created.id,
            languageCode: t.languageCode,
            title: t.title,
            description: t.description,
          });
        }
        await recordAuditLog(req, 'CREATE_EVENT', 'events', created.id, { venue: d.venue });
        const full = await db.query.events.findFirst({
          where: eq(events.id, created.id),
          with: { translations: true },
        });
        res.status(201).json(full);
      } catch (error) {
        console.error('Create event failed:', error);
        res.status(500).json({ error: 'Failed to create event.' });
      }
    }
  );

  app.put(
    '/api/admin/events/:id',
    requireAuth,
    requireModulePermission('events'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Event not found' });
      }
      const parsed = eventInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid event' });
      }
      const d = parsed.data;
      try {
        const [updated] = await db
          .update(events)
          .set({
            startAt: new Date(d.startAt),
            endAt: d.endAt ? new Date(d.endAt) : null,
            venue: d.venue,
            mapsUrl: d.mapsUrl || null,
            bannerUrl: d.bannerUrl || null,
            registrationUrl: d.registrationUrl || null,
            status: d.status,
            updatedAt: new Date(),
          })
          .where(eq(events.id, req.params.id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Event not found' });

        await db.delete(eventTranslations).where(eq(eventTranslations.eventId, updated.id));
        for (const t of d.translations) {
          await db.insert(eventTranslations).values({
            eventId: updated.id,
            languageCode: t.languageCode,
            title: t.title,
            description: t.description,
          });
        }
        await recordAuditLog(req, 'UPDATE_EVENT', 'events', updated.id, { status: d.status });
        const full = await db.query.events.findFirst({
          where: eq(events.id, updated.id),
          with: { translations: true },
        });
        res.json(full);
      } catch (error) {
        console.error('Update event failed:', error);
        res.status(500).json({ error: 'Failed to update event.' });
      }
    }
  );

  app.delete(
    '/api/admin/events/:id',
    requireAuth,
    requireModulePermission('events'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Event not found' });
      }
      try {
        await db.delete(events).where(eq(events.id, req.params.id));
        await recordAuditLog(req, 'DELETE_EVENT', 'events', req.params.id);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete event failed:', error);
        res.status(500).json({ error: 'Failed to delete event.' });
      }
    }
  );

  // --- Ministries ---
  app.get(
    '/api/admin/ministries',
    requireAuth,
    requireModulePermission('ministries'),
    async (_req, res) => {
      try {
        const list = await db.query.ministries.findMany({
          orderBy: [asc(ministries.sortOrder)],
          with: { translations: true },
        });
        res.json(list);
      } catch (error) {
        console.error('Admin fetch ministries failed:', error);
        res.status(500).json({ error: 'Failed to load ministries.' });
      }
    }
  );

  app.post(
    '/api/admin/ministries',
    requireAuth,
    requireModulePermission('ministries'),
    async (req: AuthRequest, res: Response) => {
      const parsed = ministryInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message || 'Invalid ministry input.' });
      }
      const d = parsed.data;
      try {
        const [created] = await db
          .insert(ministries)
          .values({
            slug: d.slug,
            category: d.category,
            imageUrl: d.imageUrl || null,
            scheduleEn: d.scheduleEn || null,
            scheduleTa: d.scheduleTa || null,
            status: d.status,
            sortOrder: d.sortOrder,
          })
          .returning();
        for (const t of d.translations) {
          await db.insert(ministryTranslations).values({
            ministryId: created.id,
            languageCode: t.languageCode,
            title: t.title,
            description: t.description,
          });
        }
        await recordAuditLog(req, 'CREATE_MINISTRY', 'ministries', created.id);
        const full = await db.query.ministries.findFirst({
          where: eq(ministries.id, created.id),
          with: { translations: true },
        });
        res.status(201).json(full);
      } catch (error: any) {
        if (error?.code === '23505') {
          return res.status(409).json({ error: 'A ministry with this slug already exists.' });
        }
        console.error('Create ministry failed:', error);
        res.status(500).json({ error: 'Failed to create ministry.' });
      }
    }
  );

  app.put(
    '/api/admin/ministries/:id',
    requireAuth,
    requireModulePermission('ministries'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Ministry not found' });
      }
      const parsed = ministryInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message || 'Invalid ministry input.' });
      }
      const d = parsed.data;
      try {
        const [updated] = await db
          .update(ministries)
          .set({
            slug: d.slug,
            category: d.category,
            imageUrl: d.imageUrl || null,
            scheduleEn: d.scheduleEn || null,
            scheduleTa: d.scheduleTa || null,
            status: d.status,
            sortOrder: d.sortOrder,
            updatedAt: new Date(),
          })
          .where(eq(ministries.id, req.params.id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Ministry not found' });

        await db
          .delete(ministryTranslations)
          .where(eq(ministryTranslations.ministryId, updated.id));
        for (const t of d.translations) {
          await db.insert(ministryTranslations).values({
            ministryId: updated.id,
            languageCode: t.languageCode,
            title: t.title,
            description: t.description,
          });
        }
        await recordAuditLog(req, 'UPDATE_MINISTRY', 'ministries', updated.id);
        const full = await db.query.ministries.findFirst({
          where: eq(ministries.id, updated.id),
          with: { translations: true },
        });
        res.json(full);
      } catch (error: any) {
        if (error?.code === '23505') {
          return res.status(409).json({ error: 'A ministry with this slug already exists.' });
        }
        console.error('Update ministry failed:', error);
        res.status(500).json({ error: 'Failed to update ministry.' });
      }
    }
  );

  app.delete(
    '/api/admin/ministries/:id',
    requireAuth,
    requireModulePermission('ministries'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Ministry not found' });
      }
      try {
        await db.delete(ministries).where(eq(ministries.id, req.params.id));
        await recordAuditLog(req, 'DELETE_MINISTRY', 'ministries', req.params.id);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete ministry failed:', error);
        res.status(500).json({ error: 'Failed to delete ministry.' });
      }
    }
  );

  // --- Devotionals ---
  app.get(
    '/api/admin/devotionals',
    requireAuth,
    requireModulePermission('devotionals'),
    async (_req, res) => {
      try {
        const list = await db.query.devotionals.findMany({
          orderBy: [desc(devotionals.publicationDate)],
          with: { translations: true },
        });
        res.json(list);
      } catch (error) {
        console.error('Admin fetch devotionals failed:', error);
        res.status(500).json({ error: 'Failed to load devotionals.' });
      }
    }
  );

  app.post(
    '/api/admin/devotionals',
    requireAuth,
    requireModulePermission('devotionals'),
    async (req: AuthRequest, res: Response) => {
      const parsed = devotionalInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      }
      const d = parsed.data;
      try {
        const [created] = await db
          .insert(devotionals)
          .values({
            publicationDate: d.publicationDate,
            bibleReference: d.bibleReference,
            isDailyVerse: d.isDailyVerse,
            status: d.status,
          })
          .returning();
        for (const t of d.translations) {
          await db.insert(devotionalTranslations).values({
            devotionalId: created.id,
            languageCode: t.languageCode,
            title: t.title,
            content: t.content,
          });
        }
        await recordAuditLog(req, 'CREATE_DEVOTIONAL', 'devotionals', created.id);
        const full = await db.query.devotionals.findFirst({
          where: eq(devotionals.id, created.id),
          with: { translations: true },
        });
        res.status(201).json(full);
      } catch (error) {
        console.error('Create devotional failed:', error);
        res.status(500).json({ error: 'Failed to create devotional.' });
      }
    }
  );

  app.put(
    '/api/admin/devotionals/:id',
    requireAuth,
    requireModulePermission('devotionals'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Devotional not found' });
      }
      const parsed = devotionalInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res.status(400).json({ error: parsed.error.issues[0]?.message || 'Invalid input' });
      }
      const d = parsed.data;
      try {
        const [updated] = await db
          .update(devotionals)
          .set({
            publicationDate: d.publicationDate,
            bibleReference: d.bibleReference,
            isDailyVerse: d.isDailyVerse,
            status: d.status,
            updatedAt: new Date(),
          })
          .where(eq(devotionals.id, req.params.id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Devotional not found' });

        await db
          .delete(devotionalTranslations)
          .where(eq(devotionalTranslations.devotionalId, updated.id));
        for (const t of d.translations) {
          await db.insert(devotionalTranslations).values({
            devotionalId: updated.id,
            languageCode: t.languageCode,
            title: t.title,
            content: t.content,
          });
        }
        await recordAuditLog(req, 'UPDATE_DEVOTIONAL', 'devotionals', updated.id);
        const full = await db.query.devotionals.findFirst({
          where: eq(devotionals.id, updated.id),
          with: { translations: true },
        });
        res.json(full);
      } catch (error) {
        console.error('Update devotional failed:', error);
        res.status(500).json({ error: 'Failed to update devotional.' });
      }
    }
  );

  app.delete(
    '/api/admin/devotionals/:id',
    requireAuth,
    requireModulePermission('devotionals'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Devotional not found' });
      }
      try {
        await db.delete(devotionals).where(eq(devotionals.id, req.params.id));
        await recordAuditLog(req, 'DELETE_DEVOTIONAL', 'devotionals', req.params.id);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete devotional failed:', error);
        res.status(500).json({ error: 'Failed to delete devotional.' });
      }
    }
  );

  // --- Prayer Requests (Strictly Restricted: super_admin & prayer_manager) ---
  app.get(
    '/api/admin/prayer-requests',
    requireAuth,
    requireModulePermission('prayer_requests'),
    async (_req, res) => {
      try {
        const list = await db
          .select()
          .from(prayerRequests)
          .orderBy(desc(prayerRequests.createdAt));
        res.json(list);
      } catch (error) {
        console.error('Fetch prayer requests failed:', error);
        res.status(500).json({ error: 'Failed to load prayer requests.' });
      }
    }
  );

  app.patch(
    '/api/admin/prayer-requests/:id',
    requireAuth,
    requireModulePermission('prayer_requests'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Prayer request not found' });
      }
      const { status } = req.body || {};
      if (!['received', 'praying', 'handled', 'archived'].includes(status)) {
        return res.status(400).json({ error: 'Invalid status' });
      }
      try {
        const [updated] = await db
          .update(prayerRequests)
          .set({ status })
          .where(eq(prayerRequests.id, req.params.id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'Prayer request not found' });
        await recordAuditLog(req, 'UPDATE_PRAYER_STATUS', 'prayer_requests', updated.id, { status });
        res.json(updated);
      } catch (error) {
        console.error('Update prayer status failed:', error);
        res.status(500).json({ error: 'Failed to update prayer request.' });
      }
    }
  );

  app.delete(
    '/api/admin/prayer-requests/:id',
    requireAuth,
    requireModulePermission('prayer_requests'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Prayer request not found' });
      }
      try {
        await db.delete(prayerRequests).where(eq(prayerRequests.id, req.params.id));
        await recordAuditLog(req, 'DELETE_PRAYER_REQUEST', 'prayer_requests', req.params.id);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete prayer request failed:', error);
        res.status(500).json({ error: 'Failed to delete prayer request.' });
      }
    }
  );

  // --- Contact Messages ---
  app.get(
    '/api/admin/contact-messages',
    requireAuth,
    requireModulePermission('contact_messages'),
    async (_req, res) => {
      try {
        const list = await db
          .select()
          .from(contactMessages)
          .orderBy(desc(contactMessages.createdAt));
        res.json(list);
      } catch (error) {
        console.error('Fetch contact messages failed:', error);
        res.status(500).json({ error: 'Failed to load contact messages.' });
      }
    }
  );

  app.delete(
    '/api/admin/contact-messages/:id',
    requireAuth,
    requireModulePermission('contact_messages'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Message not found' });
      }
      try {
        await db.delete(contactMessages).where(eq(contactMessages.id, req.params.id));
        await recordAuditLog(req, 'DELETE_CONTACT_MESSAGE', 'contact_messages', req.params.id);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete contact message failed:', error);
        res.status(500).json({ error: 'Failed to delete contact message.' });
      }
    }
  );

  // --- Media Assets ---
  app.get(
    '/api/admin/media',
    requireAuth,
    requireModulePermission('media'),
    async (_req, res) => {
      try {
        const list = await db.select().from(mediaAssets).orderBy(desc(mediaAssets.createdAt));
        res.json(list);
      } catch (error) {
        console.error('Fetch media assets failed:', error);
        res.status(500).json({ error: 'Failed to load media library.' });
      }
    }
  );

  app.post(
    '/api/admin/media',
    requireAuth,
    requireModulePermission('media'),
    async (req: AuthRequest, res: Response) => {
      const parsed = mediaInputSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message || 'Invalid media asset input.' });
      }
      const d = parsed.data;
      try {
        const [created] = await db
          .insert(mediaAssets)
          .values({
            title: d.title,
            url: d.url,
            altEn: d.altEn,
            altTa: d.altTa,
            attribution: d.attribution || null,
            usagePermission: d.usagePermission,
            mimeType: d.mimeType || null,
            fileSizeBytes: d.fileSizeBytes ?? null,
            uploadedBy: req.profile?.id,
          })
          .returning();
        await recordAuditLog(req, 'ADD_MEDIA_ASSET', 'media_assets', created.id, { title: d.title });
        res.status(201).json(created);
      } catch (error) {
        console.error('Add media asset failed:', error);
        res.status(500).json({ error: 'Failed to save media asset.' });
      }
    }
  );

  app.delete(
    '/api/admin/media/:id',
    requireAuth,
    requireModulePermission('media'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'Media asset not found' });
      }
      try {
        await db.delete(mediaAssets).where(eq(mediaAssets.id, req.params.id));
        await recordAuditLog(req, 'DELETE_MEDIA_ASSET', 'media_assets', req.params.id);
        res.json({ success: true });
      } catch (error) {
        console.error('Delete media asset failed:', error);
        res.status(500).json({ error: 'Failed to delete media asset.' });
      }
    }
  );

  // --- Website Settings ---
  app.get(
    '/api/admin/settings',
    requireAuth,
    requireModulePermission('settings'),
    async (_req, res) => {
      try {
        const settings = await getChurchSettings();
        res.json(settings);
      } catch (error) {
        console.error('Fetch admin settings failed:', error);
        res.status(500).json({ error: 'Failed to load website settings.' });
      }
    }
  );

  app.put(
    '/api/admin/settings',
    requireAuth,
    requireModulePermission('settings'),
    async (req: AuthRequest, res: Response) => {
      const parsed = siteSettingsSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message || 'Invalid website settings.' });
      }
      const nextValue = { ...DEFAULT_CHURCH_SETTINGS, ...parsed.data };
      try {
        await db
          .insert(siteSettings)
          .values({
            settingKey: 'church_profile',
            settingValue: nextValue,
            updatedAt: new Date(),
          })
          .onConflictDoUpdate({
            target: siteSettings.settingKey,
            set: {
              settingValue: nextValue,
              updatedAt: new Date(),
            },
          });
        await recordAuditLog(req, 'UPDATE_SITE_SETTINGS', 'site_settings', 'church_profile');
        res.json(nextValue);
      } catch (error) {
        console.error('Save settings failed:', error);
        res.status(500).json({ error: 'Failed to update website settings.' });
      }
    }
  );

  // --- Users & Roles (super_admin only) ---
  app.get(
    '/api/admin/users',
    requireAuth,
    requireModulePermission('users'),
    async (_req, res) => {
      try {
        const list = await db.select().from(profiles).orderBy(asc(profiles.createdAt));
        res.json(list);
      } catch (error) {
        console.error('Fetch users failed:', error);
        res.status(500).json({ error: 'Failed to load user profiles.' });
      }
    }
  );

  app.patch(
    '/api/admin/users/:id',
    requireAuth,
    requireModulePermission('users'),
    async (req: AuthRequest, res: Response) => {
      if (!isUuid(req.params.id)) {
        return res.status(404).json({ error: 'User not found' });
      }
      const parsed = userRoleUpdateSchema.safeParse(req.body);
      if (!parsed.success) {
        return res
          .status(400)
          .json({ error: parsed.error.issues[0]?.message || 'Invalid role update.' });
      }
      const { role, isActive } = parsed.data;
      if (
        req.params.id === req.profile?.id &&
        (isActive === false || (role !== undefined && role !== 'super_admin'))
      ) {
        return res
          .status(400)
          .json({ error: 'You cannot deactivate yourself or remove your own super_admin role.' });
      }
      const updates: Partial<typeof profiles.$inferInsert> = { updatedAt: new Date() };
      if (role !== undefined) {
        updates.role = role;
      }
      if (typeof isActive === 'boolean') {
        updates.isActive = isActive;
      }
      try {
        const [updated] = await db
          .update(profiles)
          .set(updates)
          .where(eq(profiles.id, req.params.id))
          .returning();
        if (!updated) return res.status(404).json({ error: 'User not found' });
        await recordAuditLog(req, 'UPDATE_USER_ROLE', 'profiles', updated.id, updates);
        res.json(updated);
      } catch (error) {
        console.error('Update user role failed:', error);
        res.status(500).json({ error: 'Failed to update user.' });
      }
    }
  );

  app.get(
    '/api/admin/audit-logs',
    requireAuth,
    requireModulePermission('users'),
    async (_req, res) => {
      try {
        const logs = await db
          .select()
          .from(auditLogs)
          .orderBy(desc(auditLogs.createdAt))
          .limit(50);
        res.json(logs);
      } catch (error) {
        console.error('Fetch audit logs failed:', error);
        res.status(500).json({ error: 'Failed to load audit logs.' });
      }
    }
  );

  app.use((err: any, _req: Request, res: Response, next: express.NextFunction) => {
    if (err instanceof SyntaxError && 'body' in err) {
      return res.status(400).json({ error: 'Invalid JSON request body.' });
    }
    if (err) {
      console.error('Unhandled request error:', err);
      return res.status(err.status || 500).json({ error: 'Unexpected server error.' });
    }
    next();
  });

  // =========================================================================
  // VITE DEV MIDDLEWARE / PRODUCTION STATIC HANDLER
  // =========================================================================
  if (serveFrontend) {
    if (process.env.NODE_ENV !== 'production') {
      const { createServer: createViteServer } = await import('vite');
      const vite = await createViteServer({
        server: { middlewareMode: true },
        appType: 'spa',
      });
      app.use(vite.middlewares);
    } else {
      const distDir = path.resolve(process.cwd(), 'dist');
      app.use(express.static(distDir));
      app.get('*', (_req, res) => {
        const indexFile = path.join(distDir, 'index.html');
        if (fs.existsSync(indexFile)) {
          res.sendFile(indexFile);
        } else {
          res.status(404).send('Build output not found.');
        }
      });
    }
  }

  return app;
}

async function startServer() {
  const app = await createExpressApp({ serveFrontend: true });
  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://0.0.0.0:${PORT}`);
  });
}

if (process.env.VERCEL !== '1') {
  void startServer();
}
