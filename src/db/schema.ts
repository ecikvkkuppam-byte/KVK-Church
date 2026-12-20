import { relations } from 'drizzle-orm';
import {
  boolean,
  index,
  integer,
  jsonb,
  pgTable,
  text,
  timestamp,
  uniqueIndex,
  uuid,
} from 'drizzle-orm/pg-core';

export const profiles = pgTable('profiles', {
  id: uuid('id').defaultRandom().primaryKey(),
  uid: text('uid').notNull().unique(),
  email: text('email').notNull(),
  displayName: text('display_name').notNull(),
  role: text('role').notNull().default('viewer'), // super_admin | content_editor | prayer_manager | viewer
  isActive: boolean('is_active').notNull().default(true),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const pages = pgTable(
  'pages',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    slug: text('slug').notNull().unique(),
    pageType: text('page_type').notNull().default('standard'), // standard | about | policy
    status: text('status').notNull().default('draft'), // draft | published
    createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
    publishedAt: timestamp('published_at'),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('pages_status_idx').on(table.status)]
);

export const pageTranslations = pgTable(
  'page_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    pageId: uuid('page_id')
      .notNull()
      .references(() => pages.id, { onDelete: 'cascade' }),
    languageCode: text('language_code').notNull(), // ta | en
    title: text('title').notNull(),
    content: text('content').notNull(),
    seoTitle: text('seo_title'),
    seoDescription: text('seo_description'),
  },
  (table) => [
    uniqueIndex('page_translations_page_lang_uidx').on(table.pageId, table.languageCode),
  ]
);

export const sermons = pgTable(
  'sermons',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    speaker: text('speaker').notNull(),
    sermonDate: text('sermon_date').notNull(), // YYYY-MM-DD
    bibleReference: text('bible_reference').notNull(),
    youtubeUrl: text('youtube_url').notNull(),
    thumbnailUrl: text('thumbnail_url'),
    category: text('category').notNull().default('Sunday Worship'),
    primaryLanguage: text('primary_language').notNull().default('ta'), // ta | en | bilingual
    isFeatured: boolean('is_featured').notNull().default(false),
    status: text('status').notNull().default('draft'), // draft | published
    createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [
    index('sermons_status_date_idx').on(table.status, table.sermonDate),
    index('sermons_category_idx').on(table.category),
  ]
);

export const sermonTranslations = pgTable(
  'sermon_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    sermonId: uuid('sermon_id')
      .notNull()
      .references(() => sermons.id, { onDelete: 'cascade' }),
    languageCode: text('language_code').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
  },
  (table) => [
    uniqueIndex('sermon_translations_sermon_lang_uidx').on(table.sermonId, table.languageCode),
  ]
);

export const events = pgTable(
  'events',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    startAt: timestamp('start_at').notNull(),
    endAt: timestamp('end_at'),
    venue: text('venue').notNull(),
    mapsUrl: text('maps_url'),
    bannerUrl: text('banner_url'),
    registrationUrl: text('registration_url'),
    status: text('status').notNull().default('draft'), // draft | published | archived
    createdBy: uuid('created_by').references(() => profiles.id, { onDelete: 'set null' }),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('events_status_start_idx').on(table.status, table.startAt)]
);

export const eventTranslations = pgTable(
  'event_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    eventId: uuid('event_id')
      .notNull()
      .references(() => events.id, { onDelete: 'cascade' }),
    languageCode: text('language_code').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
  },
  (table) => [
    uniqueIndex('event_translations_event_lang_uidx').on(table.eventId, table.languageCode),
  ]
);

export const ministries = pgTable('ministries', {
  id: uuid('id').defaultRandom().primaryKey(),
  slug: text('slug').notNull().unique(),
  category: text('category').notNull(),
  imageUrl: text('image_url'),
  scheduleEn: text('schedule_en'),
  scheduleTa: text('schedule_ta'),
  status: text('status').notNull().default('published'), // draft | published
  sortOrder: integer('sort_order').notNull().default(0),
  createdAt: timestamp('created_at').defaultNow().notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const ministryTranslations = pgTable(
  'ministry_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    ministryId: uuid('ministry_id')
      .notNull()
      .references(() => ministries.id, { onDelete: 'cascade' }),
    languageCode: text('language_code').notNull(),
    title: text('title').notNull(),
    description: text('description').notNull(),
  },
  (table) => [
    uniqueIndex('ministry_translations_ministry_lang_uidx').on(
      table.ministryId,
      table.languageCode
    ),
  ]
);

export const devotionals = pgTable(
  'devotionals',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    publicationDate: text('publication_date').notNull(), // YYYY-MM-DD
    bibleReference: text('bible_reference').notNull(),
    isDailyVerse: boolean('is_daily_verse').notNull().default(false),
    status: text('status').notNull().default('draft'), // draft | published
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('devotionals_status_date_idx').on(table.status, table.publicationDate)]
);

export const devotionalTranslations = pgTable(
  'devotional_translations',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    devotionalId: uuid('devotional_id')
      .notNull()
      .references(() => devotionals.id, { onDelete: 'cascade' }),
    languageCode: text('language_code').notNull(),
    title: text('title').notNull(),
    content: text('content').notNull(),
  },
  (table) => [
    uniqueIndex('devotional_translations_devo_lang_uidx').on(
      table.devotionalId,
      table.languageCode
    ),
  ]
);

export const prayerRequests = pgTable(
  'prayer_requests',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    name: text('name'),
    contact: text('contact'),
    requestText: text('request_text').notNull(),
    consent: boolean('consent').notNull().default(false),
    status: text('status').notNull().default('received'), // received | praying | handled | archived
    createdAt: timestamp('created_at').defaultNow().notNull(),
    deleteAfter: timestamp('delete_after'),
  },
  (table) => [index('prayer_requests_status_idx').on(table.status)]
);

export const contactMessages = pgTable('contact_messages', {
  id: uuid('id').defaultRandom().primaryKey(),
  name: text('name').notNull(),
  email: text('email'),
  phone: text('phone'),
  subject: text('subject').notNull(),
  message: text('message').notNull(),
  status: text('status').notNull().default('new'), // new | reviewed | archived
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const mediaAssets = pgTable('media_assets', {
  id: uuid('id').defaultRandom().primaryKey(),
  title: text('title').notNull(),
  url: text('url').notNull(),
  altEn: text('alt_en').notNull(),
  altTa: text('alt_ta').notNull(),
  attribution: text('attribution'),
  usagePermission: text('usage_permission').notNull().default('Church Authorized'),
  mimeType: text('mime_type'),
  fileSizeBytes: integer('file_size_bytes'),
  uploadedBy: uuid('uploaded_by').references(() => profiles.id, { onDelete: 'set null' }),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const siteSettings = pgTable('site_settings', {
  id: uuid('id').defaultRandom().primaryKey(),
  settingKey: text('setting_key').notNull().unique(),
  settingValue: jsonb('setting_value').notNull(),
  updatedAt: timestamp('updated_at').defaultNow().notNull(),
});

export const auditLogs = pgTable('audit_logs', {
  id: uuid('id').defaultRandom().primaryKey(),
  actorUid: text('actor_uid').notNull(),
  actorEmail: text('actor_email'),
  action: text('action').notNull(),
  targetType: text('target_type').notNull(),
  targetId: text('target_id'),
  details: jsonb('details'),
  createdAt: timestamp('created_at').defaultNow().notNull(),
});

export const memberBookmarks = pgTable(
  'member_bookmarks',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userUid: text('user_uid').notNull(),
    targetType: text('target_type').notNull(), // sermon | devotional | event
    targetId: text('target_id').notNull(),
    title: text('title').notNull(),
    subtitle: text('subtitle'),
    url: text('url').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
  },
  (table) => [
    uniqueIndex('member_bookmarks_user_target_uidx').on(
      table.userUid,
      table.targetType,
      table.targetId
    ),
    index('member_bookmarks_user_idx').on(table.userUid),
  ]
);

export const memberNotes = pgTable(
  'member_notes',
  {
    id: uuid('id').defaultRandom().primaryKey(),
    userUid: text('user_uid').notNull(),
    title: text('title').notNull(),
    bibleReference: text('bible_reference'),
    content: text('content').notNull(),
    createdAt: timestamp('created_at').defaultNow().notNull(),
    updatedAt: timestamp('updated_at').defaultNow().notNull(),
  },
  (table) => [index('member_notes_user_idx').on(table.userUid)]
);

// Drizzle Relations
export const pagesRelations = relations(pages, ({ many }) => ({
  translations: many(pageTranslations),
}));

export const pageTranslationsRelations = relations(pageTranslations, ({ one }) => ({
  page: one(pages, { fields: [pageTranslations.pageId], references: [pages.id] }),
}));

export const sermonsRelations = relations(sermons, ({ many }) => ({
  translations: many(sermonTranslations),
}));

export const sermonTranslationsRelations = relations(sermonTranslations, ({ one }) => ({
  sermon: one(sermons, { fields: [sermonTranslations.sermonId], references: [sermons.id] }),
}));

export const eventsRelations = relations(events, ({ many }) => ({
  translations: many(eventTranslations),
}));

export const eventTranslationsRelations = relations(eventTranslations, ({ one }) => ({
  event: one(events, { fields: [eventTranslations.eventId], references: [events.id] }),
}));

export const ministriesRelations = relations(ministries, ({ many }) => ({
  translations: many(ministryTranslations),
}));

export const ministryTranslationsRelations = relations(ministryTranslations, ({ one }) => ({
  ministry: one(ministries, {
    fields: [ministryTranslations.ministryId],
    references: [ministries.id],
  }),
}));

export const devotionalsRelations = relations(devotionals, ({ many }) => ({
  translations: many(devotionalTranslations),
}));

export const devotionalTranslationsRelations = relations(devotionalTranslations, ({ one }) => ({
  devotional: one(devotionals, {
    fields: [devotionalTranslations.devotionalId],
    references: [devotionals.id],
  }),
}));
