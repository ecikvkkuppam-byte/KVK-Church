import React, { useEffect, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, Check, ExternalLink, Share2 } from 'lucide-react';
import { LangCode, resolveTranslation } from '../../utils/bilingual.ts';
import { getYouTubeEmbedUrl } from '../../utils/youtube.ts';
import { UI_STRINGS } from '../../lib/i18n.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { TranslationFallbackNotice } from '../../components/TranslationFallbackNotice.tsx';
import { useAuth } from '../../contexts/AuthContext.tsx';
import { MemberBookmarkRecord } from '../../lib/supabase.ts';

export function SermonDetailPage({ lang }: { lang: LangCode }) {
  const { id } = useParams();
  const navigate = useNavigate();
  const { user, getIdToken } = useAuth();
  const t = UI_STRINGS[lang];
  const [sermon, setSermon] = useState<any | null>(null);
  const [loading, setLoading] = useState(true);
  const [copied, setCopied] = useState(false);
  const [savedId, setSavedId] = useState<string | null>(null);
  const [savingBookmark, setSavingBookmark] = useState(false);

  useEffect(() => {
    setLoading(true);
    fetch(`/api/public/sermons/${id}`)
      .then((r) => (r.ok ? r.json() : null))
      .then(setSermon)
      .finally(() => setLoading(false));
  }, [id]);

  useEffect(() => {
    if (!user || !id) {
      setSavedId(null);
      return;
    }
    void getIdToken().then(async (token) => {
      if (!token) return;
      try {
        const res = await fetch('/api/member/bookmarks', {
          headers: { Authorization: `Bearer ${token}` },
        });
        if (!res.ok) return;
        const bms: MemberBookmarkRecord[] = await res.json();
        const match = bms.find((b) => b.targetType === 'sermon' && b.targetId === id);
        setSavedId(match ? match.id : null);
      } catch {
        // Ignore non-fatal bookmark lookup errors
      }
    });
  }, [user, id, getIdToken]);

  const tr = resolveTranslation(sermon?.translations, lang);
  const embedUrl = sermon ? getYouTubeEmbedUrl(sermon.youtubeUrl) : null;

  const handleShare = async () => {
    await navigator.clipboard.writeText(window.location.href);
    setCopied(true);
    setTimeout(() => setCopied(false), 2000);
  };

  const handleToggleBookmark = async () => {
    if (!sermon || !id || savingBookmark) return;
    if (!user) {
      navigate(`/${lang}/member`);
      return;
    }
    setSavingBookmark(true);
    try {
      const token = await getIdToken();
      if (!token) {
        navigate(`/${lang}/member`);
        return;
      }
      if (savedId) {
        const res = await fetch(`/api/member/bookmarks/${savedId}`, {
          method: 'DELETE',
          headers: { Authorization: `Bearer ${token}` },
        });
        if (res.ok) setSavedId(null);
      } else {
        const res = await fetch('/api/member/bookmarks', {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Authorization: `Bearer ${token}`,
          },
          body: JSON.stringify({
            targetType: 'sermon',
            targetId: id,
            title: tr.item?.title || 'Sermon',
            subtitle: `${sermon.speaker} · ${sermon.bibleReference}`,
            url: `/${lang}/sermons/${id}`,
          }),
        });
        if (res.ok) {
          const saved: MemberBookmarkRecord = await res.json();
          setSavedId(saved.id);
        }
      }
    } finally {
      setSavingBookmark(false);
    }
  };

  if (loading) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16">
        <div className="h-96 rounded-2xl bg-white border border-[#E5E7EB] animate-pulse" />
      </div>
    );
  }

  if (!sermon) {
    return (
      <div className="max-w-4xl mx-auto px-4 py-16 text-center space-y-4">
        <h1 className="font-display text-2xl font-semibold text-[#17365D]">
          {t.common.notFoundTitle}
        </h1>
        <Link to={`/${lang}/sermons`} className="text-sm font-semibold text-[#17365D] hover:underline">
          {t.sermons.backToSermons}
        </Link>
      </div>
    );
  }

  return (
    <>
      <SeoSync
        lang={lang}
        title={`${tr.item?.title || 'Sermon'} | E.C.I St. Matthew's Church`}
        description={tr.item?.description || sermon.bibleReference}
      />

      <div className="max-w-4xl mx-auto px-4 sm:px-6 lg:px-8 py-12 space-y-6">
        <Link
          to={`/${lang}/sermons`}
          className="inline-flex items-center gap-1.5 text-sm font-medium text-[#17365D] hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          <span>{t.sermons.backToSermons}</span>
        </Link>

        <TranslationFallbackNotice lang={lang} visible={tr.isFallback} />

        <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden">
          {embedUrl ? (
            <div className="aspect-video w-full bg-black">
              <iframe
                src={embedUrl}
                title={tr.item?.title || 'Church Sermon Video'}
                loading="lazy"
                allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                allowFullScreen
                className="w-full h-full border-0"
              />
            </div>
          ) : null}

          <div className="p-6 sm:p-8 space-y-5">
            <div className="flex flex-wrap items-center justify-between gap-4">
              <div className="text-xs text-[#6B7280] flex flex-wrap items-center gap-2 tabular-nums">
                <span>{sermon.sermonDate}</span>
                <span aria-hidden="true">·</span>
                <span>{sermon.speaker}</span>
                <span aria-hidden="true">·</span>
                <span>{sermon.bibleReference}</span>
                <span aria-hidden="true">·</span>
                <span>{sermon.category}</span>
              </div>

              <div className="flex items-center gap-2">
                <button
                  type="button"
                  onClick={handleToggleBookmark}
                  disabled={savingBookmark}
                  className={`inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border text-xs font-medium cursor-pointer ${
                    savedId
                      ? 'bg-[#17365D] text-white border-[#17365D]'
                      : 'border-[#E5E7EB] text-[#202938] hover:bg-[#FAF9F6]'
                  }`}
                >
                  <Bookmark className={`w-3.5 h-3.5 ${savedId ? 'fill-current text-[#C8A45D]' : ''}`} />
                  <span>
                    {savedId
                      ? lang === 'ta'
                        ? 'சேமிக்கப்பட்டது'
                        : 'Saved'
                      : lang === 'ta'
                        ? 'சேமி'
                        : 'Save'}
                  </span>
                </button>

                <button
                  type="button"
                  onClick={handleShare}
                  className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-medium text-[#202938] hover:bg-[#FAF9F6] cursor-pointer"
                >
                  {copied ? (
                    <Check className="w-3.5 h-3.5 text-[#287D54]" />
                  ) : (
                    <Share2 className="w-3.5 h-3.5" />
                  )}
                  <span>{copied ? t.sections.linkCopied : t.sections.shareLink}</span>
                </button>
              </div>
            </div>

            <h1 className="font-display text-2xl sm:text-3xl font-semibold text-[#17365D]">
              {tr.item?.title}
            </h1>

            <p className="text-base text-[#202938] leading-relaxed whitespace-pre-line">
              {tr.item?.description}
            </p>

            <div className="pt-4 border-t border-[#E5E7EB]">
              <a
                href={sermon.youtubeUrl}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#17365D] text-[#17365D] text-sm font-semibold hover:bg-[#17365D] hover:text-white transition-colors min-h-[44px]"
              >
                <ExternalLink className="w-4 h-4" />
                <span>{t.sections.watchOnYoutube}</span>
              </a>
            </div>
          </div>
        </div>
      </div>
    </>
  );
}
