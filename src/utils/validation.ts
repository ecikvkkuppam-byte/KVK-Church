import { z } from 'zod';
import { isValidYouTubeUrl } from './youtube.ts';

export type UserRole = 'super_admin' | 'content_editor' | 'prayer_manager' | 'viewer';

export type AdminModule =
  | 'overview'
  | 'pages'
  | 'sermons'
  | 'events'
  | 'ministries'
  | 'devotionals'
  | 'prayer_requests'
  | 'contact_messages'
  | 'media'
  | 'settings'
  | 'users';

const ROLE_PERMISSIONS: Record<UserRole, Set<AdminModule>> = {
  super_admin: new Set([
    'overview',
    'pages',
    'sermons',
    'events',
    'ministries',
    'devotionals',
    'prayer_requests',
    'contact_messages',
    'media',
    'settings',
    'users',
  ]),
  content_editor: new Set([
    'overview',
    'pages',
    'sermons',
    'events',
    'ministries',
    'devotionals',
    'media',
  ]),
  prayer_manager: new Set(['overview', 'prayer_requests']),
  viewer: new Set([]),
};

export function canAccessAdminModule(role: string | undefined | null, module: AdminModule): boolean {
  if (!role || !(role in ROLE_PERMISSIONS)) return false;
  return ROLE_PERMISSIONS[role as UserRole].has(module);
}

export const prayerRequestSchema = z.object({
  name: z.string().trim().max(120).optional().or(z.literal('')),
  contact: z.string().trim().max(120).optional().or(z.literal('')),
  requestText: z
    .string()
    .trim()
    .min(10, 'Prayer request must be at least 10 characters.')
    .max(2000, 'Prayer request cannot exceed 2000 characters.'),
  consent: z.literal(true, {
    message: 'Consent is required to submit a prayer request.',
  }),
  website: z.string().max(0, 'Spam detected.').optional().or(z.literal('')),
});

export const contactFormSchema = z.object({
  name: z.string().trim().min(2, 'Name is required.').max(120),
  email: z
    .string()
    .trim()
    .email('Please enter a valid email address.')
    .optional()
    .or(z.literal('')),
  phone: z.string().trim().max(30).optional().or(z.literal('')),
  subject: z.string().trim().min(3, 'Subject is required.').max(160),
  message: z
    .string()
    .trim()
    .min(10, 'Message must be at least 10 characters.')
    .max(3000),
  website: z.string().max(0, 'Spam detected.').optional().or(z.literal('')),
});

const UUID_REGEX = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;
const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const DATA_IMAGE_REGEX = /^data:image\/(png|jpeg|jpg|webp);base64,[A-Za-z0-9+/=]+$/i;

export function isUuid(value: string | undefined | null): boolean {
  return typeof value === 'string' && UUID_REGEX.test(value.trim());
}

export function isSafeHttpOrRelativeUrl(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (trimmed.startsWith('/') && !trimmed.startsWith('//')) {
    return !/[\r\n\0]/.test(trimmed);
  }
  try {
    const parsed = new URL(trimmed);
    return parsed.protocol === 'https:' || parsed.protocol === 'http:';
  } catch {
    return false;
  }
}

export function isSafeImageSource(value: string): boolean {
  const trimmed = value.trim();
  if (!trimmed) return true;
  if (DATA_IMAGE_REGEX.test(trimmed)) return true;
  return isSafeHttpOrRelativeUrl(trimmed);
}

const optionalSafeUrl = z
  .string()
  .trim()
  .max(500)
  .refine(isSafeHttpOrRelativeUrl, {
    message: 'URL must use https://, http://, or a relative / path.',
  })
  .optional()
  .or(z.literal(''));

const optionalSafeImageUrl = z
  .string()
  .trim()
  .max(2000000)
  .refine(isSafeImageSource, {
    message: 'Image must be an https://, http://, / path, or PNG/JPG/WebP base64 image.',
  })
  .optional()
  .or(z.literal(''));

export const sermonInputSchema = z.object({
  speaker: z.string().trim().min(2).max(120),
  sermonDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'Date must be YYYY-MM-DD.'),
  bibleReference: z.string().trim().min(2).max(120),
  youtubeUrl: z
    .string()
    .trim()
    .refine((val) => isValidYouTubeUrl(val), {
      message: 'Please provide a valid YouTube video or livestream URL.',
    }),
  thumbnailUrl: optionalSafeImageUrl,
  category: z.string().trim().min(2).max(80),
  primaryLanguage: z.enum(['ta', 'en', 'bilingual']),
  isFeatured: z.boolean().default(false),
  status: z.enum(['draft', 'published']),
  translations: z
    .array(
      z.object({
        languageCode: z.enum(['ta', 'en']),
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().max(5000).default(''),
      })
    )
    .min(1, 'At least one language translation is required.'),
});

export const eventInputSchema = z.object({
  startAt: z.string().min(1).refine((v) => !Number.isNaN(new Date(v).getTime()), {
    message: 'Invalid event start date.',
  }),
  endAt: z
    .string()
    .optional()
    .or(z.literal(''))
    .refine((v) => !v || !Number.isNaN(new Date(v).getTime()), {
      message: 'Invalid event end date.',
    }),
  venue: z.string().trim().min(2).max(200),
  mapsUrl: optionalSafeUrl,
  bannerUrl: optionalSafeImageUrl,
  registrationUrl: optionalSafeUrl,
  status: z.enum(['draft', 'published', 'archived']),
  translations: z
    .array(
      z.object({
        languageCode: z.enum(['ta', 'en']),
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().max(5000).default(''),
      })
    )
    .min(1),
});

export const devotionalInputSchema = z.object({
  publicationDate: z.string().regex(/^\d{4}-\d{2}-\d{2}$/),
  bibleReference: z.string().trim().min(2).max(160),
  isDailyVerse: z.boolean().default(false),
  status: z.enum(['draft', 'published']),
  translations: z
    .array(
      z.object({
        languageCode: z.enum(['ta', 'en']),
        title: z.string().trim().min(1).max(200),
        content: z.string().trim().min(2).max(8000),
      })
    )
    .min(1),
});

export const pageInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(80)
    .regex(SLUG_REGEX, 'Slug may only contain lowercase letters, numbers, and hyphens.')
    .refine((s) => s !== 'admin' && !s.startsWith('api'), {
      message: 'Reserved slug cannot be used.',
    }),
  pageType: z.enum(['standard', 'about', 'policy']).default('standard'),
  status: z.enum(['draft', 'published']).default('draft'),
  translations: z
    .array(
      z.object({
        languageCode: z.enum(['ta', 'en']),
        title: z.string().trim().min(1).max(200),
        content: z.string().trim().max(25000).default(''),
        seoTitle: z.string().trim().max(160).optional().nullable().or(z.literal('')),
        seoDescription: z.string().trim().max(320).optional().nullable().or(z.literal('')),
      })
    )
    .min(1, 'At least one translation is required.'),
});

export const ministryInputSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .min(1)
    .max(80)
    .regex(SLUG_REGEX, 'Slug may only contain lowercase letters, numbers, and hyphens.'),
  category: z.string().trim().min(2).max(100),
  imageUrl: optionalSafeImageUrl,
  scheduleEn: z.string().trim().max(200).optional().nullable().or(z.literal('')),
  scheduleTa: z.string().trim().max(200).optional().nullable().or(z.literal('')),
  status: z.enum(['draft', 'published']).default('published'),
  sortOrder: z.coerce.number().int().min(0).max(9999).default(0),
  translations: z
    .array(
      z.object({
        languageCode: z.enum(['ta', 'en']),
        title: z.string().trim().min(1).max(200),
        description: z.string().trim().max(5000).default(''),
      })
    )
    .min(1),
});

export const mediaInputSchema = z.object({
  title: z.string().trim().min(1).max(160),
  url: z
    .string()
    .trim()
    .min(1)
    .max(4500000)
    .refine(isSafeImageSource, {
      message: 'Media URL must be https://, http://, a / path, or PNG/JPG/WebP base64 data.',
    }),
  altEn: z.string().trim().min(1).max(240),
  altTa: z.string().trim().min(1).max(240),
  attribution: z.string().trim().max(200).optional().nullable().or(z.literal('')),
  usagePermission: z.string().trim().min(1).max(120).default('Church Authorized'),
  mimeType: z
    .enum(['image/jpeg', 'image/png', 'image/webp'])
    .optional()
    .nullable()
    .or(z.literal('')),
  fileSizeBytes: z.coerce
    .number()
    .int()
    .min(0)
    .max(4 * 1024 * 1024)
    .optional()
    .nullable(),
});

const worshipScheduleItemSchema = z.object({
  dayEn: z.string().trim().max(120).default(''),
  dayTa: z.string().trim().max(120).default(''),
  time: z.string().trim().max(80).default(''),
  locationEn: z.string().trim().max(160).default(''),
  locationTa: z.string().trim().max(160).default(''),
});

export const siteSettingsSchema = z.object({
  churchNameEn: z.string().trim().min(1).max(160),
  churchNameTa: z.string().trim().min(1).max(160),
  taglineEn: z.string().trim().max(240).default(''),
  taglineTa: z.string().trim().max(240).default(''),
  logoUrl: optionalSafeImageUrl.default(''),
  defaultLanguage: z.enum(['ta', 'en']).default('ta'),
  addressEn: z.string().trim().max(400).default(''),
  addressTa: z.string().trim().max(400).default(''),
  phone: z.string().trim().max(40).default(''),
  email: z
    .string()
    .trim()
    .email('Please provide a valid church email address.')
    .optional()
    .or(z.literal(''))
    .default(''),
  whatsappNumber: z.string().trim().max(30).default(''),
  googleMapsUrl: optionalSafeUrl.default(''),
  latitude: z.number().min(-90).max(90).nullable().optional(),
  longitude: z.number().min(-180).max(180).nullable().optional(),
  placeId: z.string().trim().max(160).default(''),
  youtubeChannelUrl: optionalSafeUrl.default(''),
  facebookUrl: optionalSafeUrl.default(''),
  instagramUrl: optionalSafeUrl.default(''),
  pastorNameEn: z.string().trim().max(160).default(''),
  pastorNameTa: z.string().trim().max(160).default(''),
  pastorMessageEn: z.string().trim().max(2000).default(''),
  pastorMessageTa: z.string().trim().max(2000).default(''),
  seoTitleEn: z.string().trim().max(160).default(''),
  seoTitleTa: z.string().trim().max(160).default(''),
  seoDescriptionEn: z.string().trim().max(320).default(''),
  seoDescriptionTa: z.string().trim().max(320).default(''),
  worshipSchedule: z.array(worshipScheduleItemSchema).max(20).default([]),
});

export const userRoleUpdateSchema = z
  .object({
    role: z.enum(['super_admin', 'content_editor', 'prayer_manager', 'viewer']).optional(),
    isActive: z.boolean().optional(),
  })
  .refine((data) => data.role !== undefined || data.isActive !== undefined, {
    message: 'Provide role or active status to update.',
  });
