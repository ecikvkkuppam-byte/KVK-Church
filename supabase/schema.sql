-- E.C.I St. Matthew's Church — Supabase PostgreSQL Schema
-- Mirrors src/db/schema.ts exactly and enables Row Level Security (RLS) on all tables
-- so Supabase's public PostgREST Data API cannot expose private church records.
-- Run this in Supabase Dashboard -> SQL Editor on a new project.

CREATE EXTENSION IF NOT EXISTS "pgcrypto";

CREATE TABLE IF NOT EXISTS "profiles" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "uid" text NOT NULL UNIQUE,
  "email" text NOT NULL,
  "display_name" text NOT NULL,
  "role" text DEFAULT 'viewer' NOT NULL,
  "is_active" boolean DEFAULT true NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "pages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "page_type" text DEFAULT 'standard' NOT NULL,
  "status" text DEFAULT 'draft' NOT NULL,
  "created_by" uuid REFERENCES "profiles"("id") ON DELETE SET NULL,
  "published_at" timestamp,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "pages_status_idx" ON "pages" ("status");

CREATE TABLE IF NOT EXISTS "page_translations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "page_id" uuid NOT NULL REFERENCES "pages"("id") ON DELETE CASCADE,
  "language_code" text NOT NULL,
  "title" text NOT NULL,
  "content" text NOT NULL,
  "seo_title" text,
  "seo_description" text
);
CREATE UNIQUE INDEX IF NOT EXISTS "page_translations_page_lang_uidx"
  ON "page_translations" ("page_id", "language_code");

CREATE TABLE IF NOT EXISTS "sermons" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "speaker" text NOT NULL,
  "sermon_date" text NOT NULL,
  "bible_reference" text NOT NULL,
  "youtube_url" text NOT NULL,
  "thumbnail_url" text,
  "category" text DEFAULT 'Sunday Worship' NOT NULL,
  "primary_language" text DEFAULT 'ta' NOT NULL,
  "is_featured" boolean DEFAULT false NOT NULL,
  "status" text DEFAULT 'draft' NOT NULL,
  "created_by" uuid REFERENCES "profiles"("id") ON DELETE SET NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "sermons_status_date_idx" ON "sermons" ("status", "sermon_date");
CREATE INDEX IF NOT EXISTS "sermons_category_idx" ON "sermons" ("category");

CREATE TABLE IF NOT EXISTS "sermon_translations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "sermon_id" uuid NOT NULL REFERENCES "sermons"("id") ON DELETE CASCADE,
  "language_code" text NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "sermon_translations_sermon_lang_uidx"
  ON "sermon_translations" ("sermon_id", "language_code");

CREATE TABLE IF NOT EXISTS "events" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "start_at" timestamp NOT NULL,
  "end_at" timestamp,
  "venue" text NOT NULL,
  "maps_url" text,
  "banner_url" text,
  "registration_url" text,
  "status" text DEFAULT 'draft' NOT NULL,
  "created_by" uuid REFERENCES "profiles"("id") ON DELETE SET NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "events_status_start_idx" ON "events" ("status", "start_at");

CREATE TABLE IF NOT EXISTS "event_translations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "event_id" uuid NOT NULL REFERENCES "events"("id") ON DELETE CASCADE,
  "language_code" text NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "event_translations_event_lang_uidx"
  ON "event_translations" ("event_id", "language_code");

CREATE TABLE IF NOT EXISTS "ministries" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "slug" text NOT NULL UNIQUE,
  "category" text NOT NULL,
  "image_url" text,
  "schedule_en" text,
  "schedule_ta" text,
  "status" text DEFAULT 'published' NOT NULL,
  "sort_order" integer DEFAULT 0 NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "ministry_translations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "ministry_id" uuid NOT NULL REFERENCES "ministries"("id") ON DELETE CASCADE,
  "language_code" text NOT NULL,
  "title" text NOT NULL,
  "description" text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "ministry_translations_ministry_lang_uidx"
  ON "ministry_translations" ("ministry_id", "language_code");

CREATE TABLE IF NOT EXISTS "devotionals" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "publication_date" text NOT NULL,
  "bible_reference" text NOT NULL,
  "is_daily_verse" boolean DEFAULT false NOT NULL,
  "status" text DEFAULT 'draft' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "devotionals_status_date_idx" ON "devotionals" ("status", "publication_date");

CREATE TABLE IF NOT EXISTS "devotional_translations" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "devotional_id" uuid NOT NULL REFERENCES "devotionals"("id") ON DELETE CASCADE,
  "language_code" text NOT NULL,
  "title" text NOT NULL,
  "content" text NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "devotional_translations_devo_lang_uidx"
  ON "devotional_translations" ("devotional_id", "language_code");

CREATE TABLE IF NOT EXISTS "prayer_requests" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text,
  "contact" text,
  "request_text" text NOT NULL,
  "consent" boolean DEFAULT false NOT NULL,
  "status" text DEFAULT 'received' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "delete_after" timestamp
);
CREATE INDEX IF NOT EXISTS "prayer_requests_status_idx" ON "prayer_requests" ("status");

CREATE TABLE IF NOT EXISTS "contact_messages" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "name" text NOT NULL,
  "email" text,
  "phone" text,
  "subject" text NOT NULL,
  "message" text NOT NULL,
  "status" text DEFAULT 'new' NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "media_assets" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "title" text NOT NULL,
  "url" text NOT NULL,
  "alt_en" text NOT NULL,
  "alt_ta" text NOT NULL,
  "attribution" text,
  "usage_permission" text DEFAULT 'Church Authorized' NOT NULL,
  "mime_type" text,
  "file_size_bytes" integer,
  "uploaded_by" uuid REFERENCES "profiles"("id") ON DELETE SET NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "site_settings" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "setting_key" text NOT NULL UNIQUE,
  "setting_value" jsonb NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "audit_logs" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "actor_uid" text NOT NULL,
  "actor_email" text,
  "action" text NOT NULL,
  "target_type" text NOT NULL,
  "target_id" text,
  "details" jsonb,
  "created_at" timestamp DEFAULT now() NOT NULL
);

CREATE TABLE IF NOT EXISTS "member_bookmarks" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_uid" text NOT NULL,
  "target_type" text NOT NULL,
  "target_id" text NOT NULL,
  "title" text NOT NULL,
  "subtitle" text,
  "url" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL
);
CREATE UNIQUE INDEX IF NOT EXISTS "member_bookmarks_user_target_uidx"
  ON "member_bookmarks" ("user_uid", "target_type", "target_id");
CREATE INDEX IF NOT EXISTS "member_bookmarks_user_idx" ON "member_bookmarks" ("user_uid");

CREATE TABLE IF NOT EXISTS "member_notes" (
  "id" uuid PRIMARY KEY DEFAULT gen_random_uuid() NOT NULL,
  "user_uid" text NOT NULL,
  "title" text NOT NULL,
  "bible_reference" text,
  "content" text NOT NULL,
  "created_at" timestamp DEFAULT now() NOT NULL,
  "updated_at" timestamp DEFAULT now() NOT NULL
);
CREATE INDEX IF NOT EXISTS "member_notes_user_idx" ON "member_notes" ("user_uid");

-- Security Safeguard: Enable RLS on all tables with default-deny for anon/authenticated
-- PostgREST clients. The Express server connects via the privileged PostgreSQL role.
ALTER TABLE "profiles" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "pages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "page_translations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sermons" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "sermon_translations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "events" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "event_translations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ministries" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "ministry_translations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "devotionals" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "devotional_translations" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "prayer_requests" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "contact_messages" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "media_assets" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "site_settings" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "audit_logs" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "member_bookmarks" ENABLE ROW LEVEL SECURITY;
ALTER TABLE "member_notes" ENABLE ROW LEVEL SECURITY;
