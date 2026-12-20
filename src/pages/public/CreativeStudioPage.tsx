import React, { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { onAuthStateChanged, User } from 'firebase/auth';
import {
  Compass,
  Download,
  ExternalLink,
  Film,
  Image as ImageIcon,
  Info,
  MapPin,
  Sparkles,
  Upload,
  Wand2,
} from 'lucide-react';
import { LangCode } from '../../utils/bilingual.ts';
import {
  GroundedMapPlaceSource,
  ImageAspectRatio,
  ImageSizeOption,
  VideoAspectRatio,
} from '../../utils/aiHelpers.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { auth, logStudioCreation } from '../../lib/firebase.ts';

type StudioTab = 'image' | 'video' | 'maps';

export function CreativeStudioPage({ lang }: { lang: LangCode }) {
  const [tab, setTab] = useState<StudioTab>('image');
  const [firebaseUser, setFirebaseUser] = useState<User | null>(auth.currentUser);

  // Image Generation & Editing State
  const [imgPrompt, setImgPrompt] = useState('');
  const [imgSourceUrl, setImgSourceUrl] = useState<string | null>(null);
  const [imgSourceMime, setImgSourceMime] = useState('image/jpeg');
  const [imgAspectRatio, setImgAspectRatio] = useState<ImageAspectRatio>('16:9');
  const [imgSize, setImgSize] = useState<ImageSizeOption>('1K');
  const [imgLoading, setImgLoading] = useState(false);
  const [imgError, setImgError] = useState<{ message: string; requiresPaidKey?: boolean } | null>(null);
  const [imgResult, setImgResult] = useState<{
    imageDataUrl: string;
    caption: string;
    model: string;
  } | null>(null);

  // Photo-to-Video State
  const [vidSourceUrl, setVidSourceUrl] = useState<string | null>(null);
  const [vidSourceMime, setVidSourceMime] = useState('image/jpeg');
  const [vidPrompt, setVidPrompt] = useState('');
  const [vidAspectRatio, setVidAspectRatio] = useState<VideoAspectRatio>('16:9');
  const [vidLoading, setVidLoading] = useState(false);
  const [vidError, setVidError] = useState<{ message: string; requiresPaidKey?: boolean } | null>(null);
  const [vidResult, setVidResult] = useState<{
    videoDataUrl: string;
    model: string;
    aspectRatio: string;
  } | null>(null);

  // Maps Grounding State
  const [mapsPrompt, setMapsPrompt] = useState('');
  const [mapsLoading, setMapsLoading] = useState(false);
  const [mapsError, setMapsError] = useState<string | null>(null);
  const [mapsResult, setMapsResult] = useState<{
    answer: string;
    sources: GroundedMapPlaceSource[];
    model: string;
  } | null>(null);

  useEffect(() => {
    return onAuthStateChanged(auth, (u) => {
      setFirebaseUser(u);
    });
  }, []);

  const readFileAsDataUrl = (
    file: File,
    onLoaded: (dataUrl: string, mime: string) => void,
    onErr: (msg: string) => void
  ) => {
    if (!['image/jpeg', 'image/png', 'image/webp'].includes(file.type)) {
      onErr(
        lang === 'ta'
          ? 'JPG, PNG அல்லது WebP படத்தை மட்டுமே பதிவேற்றவும்.'
          : 'Please choose a JPG, PNG, or WebP image.'
      );
      return;
    }
    if (file.size > 6 * 1024 * 1024) {
      onErr(
        lang === 'ta'
          ? 'படத்தின் அளவு 6 MB-க்கு குறைவாக இருக்க வேண்டும்.'
          : 'Please choose an image under 6 MB.'
      );
      return;
    }
    const reader = new FileReader();
    reader.onload = () => {
      onLoaded(reader.result as string, file.type);
    };
    reader.readAsDataURL(file);
  };

  const handleGenerateOrEditImage = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!imgPrompt.trim() || imgLoading) return;
    setImgLoading(true);
    setImgError(null);

    try {
      const res = await fetch('/api/ai/images', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: imgPrompt.trim(),
          imageBase64: imgSourceUrl || undefined,
          mimeType: imgSourceUrl ? imgSourceMime : undefined,
          aspectRatio: imgAspectRatio,
          imageSize: imgSize,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setImgError({
          message: json.error || 'Image generation failed.',
          requiresPaidKey: Boolean(json.requiresPaidKey),
        });
        return;
      }
      setImgResult({
        imageDataUrl: json.imageDataUrl,
        caption: json.caption || '',
        model: json.model || 'gemini-nano-banana-2.1',
      });
      if (firebaseUser) {
        void logStudioCreation(firebaseUser, {
          kind: imgSourceUrl ? 'image_edit' : 'image_generate',
          prompt: imgPrompt.trim(),
          model: json.model || 'gemini-nano-banana-2.1',
          aspectRatio: imgAspectRatio,
        }).catch(() => {});
      }
    } catch (err: any) {
      setImgError({ message: err?.message || 'Network error while reaching image studio.' });
    } finally {
      setImgLoading(false);
    }
  };

  const handleAnimatePhoto = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!vidSourceUrl || vidLoading) return;
    setVidLoading(true);
    setVidError(null);

    try {
      const res = await fetch('/api/ai/video', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          imageBase64: vidSourceUrl,
          mimeType: vidSourceMime,
          prompt: vidPrompt.trim() || undefined,
          aspectRatio: vidAspectRatio,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setVidError({
          message: json.error || 'Photo-to-video animation failed.',
          requiresPaidKey: Boolean(json.requiresPaidKey),
        });
        return;
      }
      setVidResult({
        videoDataUrl: json.videoDataUrl,
        model: json.model || 'gemini-omni-1.2-flash',
        aspectRatio: json.aspectRatio || vidAspectRatio,
      });
      if (firebaseUser) {
        void logStudioCreation(firebaseUser, {
          kind: 'video_animate',
          prompt: vidPrompt.trim() || 'Sanctuary photo animation',
          model: json.model || 'gemini-omni-1.2-flash',
          aspectRatio: vidAspectRatio,
        }).catch(() => {});
      }
    } catch (err: any) {
      setVidError({ message: err?.message || 'Unable to complete video generation.' });
    } finally {
      setVidLoading(false);
    }
  };

  const handleMapsGrounding = async (e: React.FormEvent) => {
    e.preventDefault();
    if (!mapsPrompt.trim() || mapsLoading) return;
    setMapsLoading(true);
    setMapsError(null);

    try {
      const res = await fetch('/api/ai/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: mapsPrompt.trim(),
          lang,
        }),
      });
      const json = await res.json();
      if (!res.ok) {
        setMapsError(json.error || 'Maps grounding request failed.');
        return;
      }
      setMapsResult({
        answer: json.answer || '',
        sources: Array.isArray(json.sources) ? json.sources : [],
        model: json.model || 'gemini-4-hydrogen',
      });
      if (firebaseUser) {
        void logStudioCreation(firebaseUser, {
          kind: 'maps_grounding',
          prompt: mapsPrompt.trim(),
          model: json.model || 'gemini-4-hydrogen',
        }).catch(() => {});
      }
    } catch (err: any) {
      setMapsError(err?.message || 'Unable to query Google Maps grounding.');
    } finally {
      setMapsLoading(false);
    }
  };

  return (
    <>
      <SeoSync
        lang={lang}
        title={
          lang === 'ta'
            ? 'படைப்பகம் & ஊடகப் பணிமனை | ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்'
            : "Ministry Creative Studio | E.C.I St. Matthew's Church"
        }
        description={
          lang === 'ta'
            ? 'சபை நிகழ்வு சுவரொட்டிகள் உருவாக்கம், புகைப்படத்திலிருந்து வீடியோ மற்றும் Google Maps அடிப்படை வழிகாட்டி.'
            : 'Create church bulletin graphics, animate ministry photos into video, and explore neighborhood places with Google Maps grounding.'
        }
      />

      <section className="bg-[#17365D] text-white py-14 border-b border-[#C8A45D]/30">
        <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-3">
          <p className="text-xs font-semibold text-[#C8A45D] uppercase tracking-wider">
            {lang === 'ta' ? 'சபை ஊடகப் பணிமனை' : 'Parish Creative & Outreach Studio'}
          </p>
          <h1 className="font-display text-3xl sm:text-4xl font-semibold">
            {lang === 'ta' ? 'படைப்பகம் & வழிகாட்டி' : 'Creative Media & Local Guide Studio'}
          </h1>
          <p className="text-sm sm:text-base text-white/85 max-w-2xl leading-relaxed">
            {lang === 'ta'
              ? 'ஆராதனை சுவரொட்டிகள் உருவாக்க, புகைப்படங்களைக் குறும்படமாக மாற்ற மற்றும் சபை சுற்றுப்புற இடங்களை Google Maps மூலம் கண்டறியவும்.'
              : 'Design bilingual worship visuals, animate parish photographs into reverent short videos, and discover neighborhood landmarks grounded in Google Maps.'}
          </p>
        </div>
      </section>

      <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 py-10 space-y-6">
        {/* Segmented Studio Tabs */}
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[#E5E7EB] pb-4">
          <div className="flex flex-wrap items-center gap-2">
            <button
              type="button"
              onClick={() => setTab('image')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] cursor-pointer ${
                tab === 'image'
                  ? 'bg-[#17365D] text-white'
                  : 'bg-[#FFFFFF] border border-[#E5E7EB] text-[#202938] hover:border-[#C8A45D]'
              }`}
            >
              <Wand2 className="w-4 h-4" />
              <span>{lang === 'ta' ? 'படம் உருவாக்கம் & திருத்தம்' : 'Image Create & Edit'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('video')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] cursor-pointer ${
                tab === 'video'
                  ? 'bg-[#17365D] text-white'
                  : 'bg-[#FFFFFF] border border-[#E5E7EB] text-[#202938] hover:border-[#C8A45D]'
              }`}
            >
              <Film className="w-4 h-4" />
              <span>{lang === 'ta' ? 'புகைப்படம் -> வீடியோ' : 'Photo to Video'}</span>
            </button>

            <button
              type="button"
              onClick={() => setTab('maps')}
              className={`inline-flex items-center gap-2 px-4 py-2.5 rounded-xl text-sm font-semibold transition-colors min-h-[44px] cursor-pointer ${
                tab === 'maps'
                  ? 'bg-[#17365D] text-white'
                  : 'bg-[#FFFFFF] border border-[#E5E7EB] text-[#202938] hover:border-[#C8A45D]'
              }`}
            >
              <Compass className="w-4 h-4" />
              <span>{lang === 'ta' ? 'Google Maps வழிகாட்டி' : 'Maps Grounding'}</span>
            </button>
          </div>

          <Link
            to={`/${lang}/member`}
            className="text-xs font-semibold text-[#17365D] hover:underline"
          >
            {firebaseUser
              ? lang === 'ta'
                ? 'உங்கள் படைப்பு வரலாற்றைக் காண்க →'
                : 'View Saved Studio History →'
              : lang === 'ta'
                ? 'வரலாற்றைச் சேமிக்க உள்நுழையவும் →'
                : 'Sign in to save prompt history →'}
          </Link>
        </div>

        {/* Tab 1: Image Create & Edit (Nano Banana 2.1) */}
        {tab === 'image' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleGenerateOrEditImage}
              className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="font-display text-xl font-semibold text-[#17365D]">
                  {lang === 'ta'
                    ? 'ஆராதனை சுவரொட்டி & படத் திருத்தம்'
                    : 'Generate or Edit Worship Visuals'}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {lang === 'ta'
                    ? 'புதிய படத்தை விவரிக்கவும் அல்லது இருக்கும் படத்தைப் பதிவேற்றித் திருத்தவும் (gemini-nano-banana-2.1).'
                    : 'Describe a new parish illustration or upload a photo to restyle and edit (gemini-nano-banana-2.1).'}
                </p>
              </div>

              <div>
                <label htmlFor="studio-img-prompt" className="block text-xs font-semibold text-[#202938] mb-1.5">
                  {lang === 'ta' ? 'படத்திற்கான விவரணை (Prompt)' : 'Visual Description or Edit Instruction'}
                </label>
                <textarea
                  id="studio-img-prompt"
                  rows={4}
                  value={imgPrompt}
                  onChange={(e) => setImgPrompt(e.target.value)}
                  placeholder={
                    lang === 'ta'
                      ? 'எ.கா: காலை சூரிய ஒளியில் கிறிஸ்துமஸ் ஆராதனைக்கான அமைதியான ஆலயப் பின்னணி ஓவியம்...'
                      : 'e.g. Warm golden-hour sunlit church courtyard with stone archways prepared for Christmas carol service...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D]"
                />
              </div>

              <div className="grid grid-cols-2 gap-3">
                <div>
                  <label htmlFor="studio-img-ratio" className="block text-xs font-semibold text-[#202938] mb-1">
                    {lang === 'ta' ? 'விகிதம் (Aspect Ratio)' : 'Aspect Ratio'}
                  </label>
                  <select
                    id="studio-img-ratio"
                    value={imgAspectRatio}
                    onChange={(e) => setImgAspectRatio(e.target.value as ImageAspectRatio)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-sm bg-white"
                  >
                    <option value="16:9">16:9 (Wide Banner)</option>
                    <option value="1:1">1:1 (Square Card)</option>
                    <option value="4:3">4:3 (Standard)</option>
                    <option value="3:4">3:4 (Poster)</option>
                    <option value="9:16">9:16 (Vertical Story)</option>
                  </select>
                </div>

                <div>
                  <label htmlFor="studio-img-size" className="block text-xs font-semibold text-[#202938] mb-1">
                    {lang === 'ta' ? 'தரம் (Size)' : 'Output Resolution'}
                  </label>
                  <select
                    id="studio-img-size"
                    value={imgSize}
                    onChange={(e) => setImgSize(e.target.value as ImageSizeOption)}
                    className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-sm bg-white"
                  >
                    <option value="1K">1K Standard</option>
                    <option value="2K">2K High Detail</option>
                  </select>
                </div>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#202938]">
                  {lang === 'ta' ? 'திருத்த வேண்டிய படம் (விருப்பமானது)' : 'Source Photo to Edit (Optional)'}
                </label>
                <div className="flex flex-wrap items-center gap-2">
                  <label className="inline-flex items-center gap-2 px-3.5 py-2 rounded-xl border border-[#17365D] text-[#17365D] text-xs font-semibold hover:bg-[#17365D]/5 cursor-pointer min-h-[40px]">
                    <Upload className="w-4 h-4" />
                    <span>{lang === 'ta' ? 'படம் தேர்ந்தெடு' : 'Upload Reference Photo'}</span>
                    <input
                      type="file"
                      accept="image/jpeg,image/png,image/webp"
                      className="sr-only"
                      onChange={(e) => {
                        const file = e.target.files?.[0];
                        if (!file) return;
                        readFileAsDataUrl(
                          file,
                          (url, mime) => {
                            setImgSourceUrl(url);
                            setImgSourceMime(mime);
                            setImgError(null);
                          },
                          (msg) => setImgError({ message: msg })
                        );
                      }}
                    />
                  </label>
                  {imgSourceUrl && (
                    <button
                      type="button"
                      onClick={() => setImgSourceUrl(null)}
                      className="text-xs text-red-700 hover:underline cursor-pointer"
                    >
                      {lang === 'ta' ? 'நீக்கு' : 'Remove photo'}
                    </button>
                  )}
                </div>
                {imgSourceUrl && (
                  <img
                    src={imgSourceUrl}
                    alt="Source preview"
                    className="w-full max-h-40 object-contain rounded-xl border border-[#E5E7EB] bg-[#FAF9F6]"
                  />
                )}
              </div>

              <button
                type="submit"
                disabled={imgLoading || !imgPrompt.trim()}
                className="w-full py-3 px-4 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[44px] cursor-pointer"
              >
                {imgLoading
                  ? lang === 'ta'
                    ? 'உருவாக்கப்படுகிறது...'
                    : 'Generating artwork...'
                  : imgSourceUrl
                    ? lang === 'ta'
                      ? 'படத்தைத் திருத்து'
                      : 'Edit Uploaded Image'
                    : lang === 'ta'
                      ? 'படத்தை உருவாக்கு'
                      : 'Generate Image'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 min-h-[380px] flex flex-col justify-between space-y-4">
              {imgError ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-2 text-sm text-amber-950">
                  <div className="flex items-center gap-2 font-semibold">
                    <Info className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      {imgError.requiresPaidKey
                        ? lang === 'ta'
                          ? 'கட்டண Gemini பில்லிங் தேவைப்படுகிறது'
                          : 'Paid Gemini Billing Tier Required'
                        : lang === 'ta'
                          ? 'பட உருவாக்கம் தோல்வியடைந்தது'
                          : 'Image Request Notice'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-amber-900">{imgError.message}</p>
                  {imgError.requiresPaidKey && (
                    <p className="text-xs leading-relaxed text-amber-800 pt-1">
                      {lang === 'ta'
                        ? 'படம் மற்றும் வீடியோ உருவாக்க மாதிரிகள் (gemini-nano-banana-2.1) பில்லிங் செயல்படுத்தப்பட்ட திட்டத்தில் மட்டுமே இயங்கும். இலவச Google Maps வழிகாட்டி மற்றும் சபை உரையாடல் எப்போதும் போல செயல்படுகின்றன.'
                        : 'Image creation (gemini-nano-banana-2.1) requires an active billed Gemini API project. Maps Grounding and Church Guide chat remain active right now.'}
                    </p>
                  )}
                </div>
              ) : imgResult ? (
                <>
                  <div className="space-y-3">
                    <div className="flex items-center justify-between">
                      <span className="text-xs font-semibold text-[#C8A45D] uppercase">
                        {imgResult.model}
                      </span>
                      <a
                        href={imgResult.imageDataUrl}
                        download={`st-matthews-studio-${Date.now()}.png`}
                        className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#17365D] hover:bg-[#FAF9F6]"
                      >
                        <Download className="w-3.5 h-3.5" />
                        <span>{lang === 'ta' ? 'பதிவிறக்கு' : 'Download PNG'}</span>
                      </a>
                    </div>
                    <img
                      src={imgResult.imageDataUrl}
                      alt={imgResult.caption || 'Generated church artwork'}
                      className="w-full max-h-[460px] object-contain rounded-xl border border-[#E5E7EB] bg-[#FAF9F6]"
                    />
                    {imgResult.caption && (
                      <p className="text-xs text-[#6B7280] leading-relaxed">{imgResult.caption}</p>
                    )}
                  </div>
                </>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3 text-[#6B7280]">
                  <ImageIcon className="w-10 h-10 text-[#C8A45D]" />
                  <p className="text-sm max-w-md">
                    {lang === 'ta'
                      ? 'உங்கள் விவரணையை இடதுபுறத்தில் உள்ளிட்டு சபை அறிவிப்பு அல்லது திருவிழாப் படத்தை உருவாக்குங்கள்.'
                      : 'Enter a description on the left to generate a bilingual fellowship graphic or restyle an uploaded photograph.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 2: Photo-to-Video Animation (Gemini Omni 1.2 Flash) */}
        {tab === 'video' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <form
              onSubmit={handleAnimatePhoto}
              className="lg:col-span-5 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 space-y-5"
            >
              <div className="space-y-1">
                <h2 className="font-display text-xl font-semibold text-[#17365D]">
                  {lang === 'ta'
                    ? 'புகைப்படத்தை வீடியோவாக மாற்றுதல்'
                    : 'Animate Parish Photo into Video'}
                </h2>
                <p className="text-xs text-[#6B7280]">
                  {lang === 'ta'
                    ? 'தேவாலயப் புகைப்படம் ஒன்றைப் பதிவேற்றி அமைதியான அசைவு வீடியோவை உருவாக்குங்கள் (gemini-omni-1.2-flash).'
                    : 'Upload a sanctuary or event photograph to bring it to life with subtle cinematic motion (gemini-omni-1.2-flash).'}
                </p>
              </div>

              <div className="space-y-2">
                <label className="block text-xs font-semibold text-[#202938]">
                  {lang === 'ta' ? 'மூலப் புகைப்படம் (கட்டாயம்)' : 'Source Photograph (Required)'}
                </label>
                <label className="inline-flex items-center gap-2 px-4 py-2.5 rounded-xl border border-[#17365D] text-[#17365D] text-xs font-semibold hover:bg-[#17365D]/5 cursor-pointer min-h-[42px]">
                  <Upload className="w-4 h-4" />
                  <span>{lang === 'ta' ? 'புகைப்படம் தேர்ந்தெடு' : 'Select Photo'}</span>
                  <input
                    type="file"
                    accept="image/jpeg,image/png,image/webp"
                    className="sr-only"
                    onChange={(e) => {
                      const file = e.target.files?.[0];
                      if (!file) return;
                      readFileAsDataUrl(
                        file,
                        (url, mime) => {
                          setVidSourceUrl(url);
                          setVidSourceMime(mime);
                          setVidError(null);
                        },
                        (msg) => setVidError({ message: msg })
                      );
                    }}
                  />
                </label>
                {vidSourceUrl && (
                  <img
                    src={vidSourceUrl}
                    alt="Video source preview"
                    className="w-full max-h-44 object-contain rounded-xl border border-[#E5E7EB] bg-[#FAF9F6]"
                  />
                )}
              </div>

              <div>
                <label htmlFor="studio-vid-prompt" className="block text-xs font-semibold text-[#202938] mb-1">
                  {lang === 'ta' ? 'அசைவு வழிகாட்டுதல் (விருப்பமானது)' : 'Motion Guidance (Optional)'}
                </label>
                <textarea
                  id="studio-vid-prompt"
                  rows={3}
                  value={vidPrompt}
                  onChange={(e) => setVidPrompt(e.target.value)}
                  placeholder={
                    lang === 'ta'
                      ? 'எ.கா: மென்மையான சூரியக் கதிர்களுடன் கேமரா மெதுவாக முன்னேறும் காட்சி...'
                      : 'e.g. Gentle slow camera push with warm sunlight streaming through stained glass...'
                  }
                  className="w-full px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D]"
                />
              </div>

              <div>
                <label htmlFor="studio-vid-ratio" className="block text-xs font-semibold text-[#202938] mb-1">
                  {lang === 'ta' ? 'வீடியோ வடிவம் (Aspect Ratio)' : 'Video Orientation'}
                </label>
                <select
                  id="studio-vid-ratio"
                  value={vidAspectRatio}
                  onChange={(e) => setVidAspectRatio(e.target.value as VideoAspectRatio)}
                  className="w-full px-3 py-2 rounded-xl border border-[#E5E7EB] text-sm bg-white"
                >
                  <option value="16:9">16:9 (Landscape Worship Screen)</option>
                  <option value="9:16">9:16 (Portrait Mobile Story)</option>
                </select>
              </div>

              <button
                type="submit"
                disabled={vidLoading || !vidSourceUrl}
                className="w-full py-3 px-4 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[44px] cursor-pointer"
              >
                {vidLoading
                  ? lang === 'ta'
                    ? 'வீடியோ உருவாக்கப்படுகிறது (1–3 நிமிடங்கள் ஆகலாம்)...'
                    : 'Generating video (may take 1–3 minutes)...'
                  : lang === 'ta'
                    ? 'வீடியோவை உருவாக்கு'
                    : 'Animate Photo'}
              </button>
            </form>

            <div className="lg:col-span-7 bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 min-h-[380px] flex flex-col justify-between">
              {vidError ? (
                <div className="rounded-xl border border-amber-200 bg-amber-50 p-5 space-y-2 text-sm text-amber-950">
                  <div className="flex items-center gap-2 font-semibold">
                    <Info className="w-4 h-4 text-amber-700 shrink-0" />
                    <span>
                      {vidError.requiresPaidKey
                        ? lang === 'ta'
                          ? 'கட்டண Gemini பில்லிங் தேவைப்படுகிறது'
                          : 'Paid Gemini Billing Tier Required'
                        : lang === 'ta'
                          ? 'வீடியோ உருவாக்கம் தோல்வியடைந்தது'
                          : 'Video Generation Notice'}
                    </span>
                  </div>
                  <p className="text-xs leading-relaxed text-amber-900">{vidError.message}</p>
                  {vidError.requiresPaidKey && (
                    <p className="text-xs leading-relaxed text-amber-800 pt-1">
                      {lang === 'ta'
                        ? 'புகைப்படத்திலிருந்து வீடியோ உருவாக்கம் (gemini-omni-1.2-flash) பில்லிங் செயல்படுத்தப்பட்ட Gemini API திட்டத்தில் மட்டுமே இயங்கும்.'
                        : 'Photo-to-video animation (gemini-omni-1.2-flash) requires an active billed Gemini API project.'}
                    </p>
                  )}
                </div>
              ) : vidResult ? (
                <div className="space-y-4">
                  <div className="flex items-center justify-between">
                    <span className="text-xs font-semibold text-[#C8A45D]">
                      {vidResult.model} · {vidResult.aspectRatio}
                    </span>
                    <a
                      href={vidResult.videoDataUrl}
                      download={`st-matthews-video-${Date.now()}.mp4`}
                      className="inline-flex items-center gap-1.5 px-3 py-1.5 rounded-lg border border-[#E5E7EB] text-xs font-semibold text-[#17365D] hover:bg-[#FAF9F6]"
                    >
                      <Download className="w-3.5 h-3.5" />
                      <span>{lang === 'ta' ? 'பதிவிறக்கு' : 'Download MP4'}</span>
                    </a>
                  </div>
                  <video
                    controls
                    src={vidResult.videoDataUrl}
                    className="w-full max-h-[460px] rounded-xl bg-black border border-[#E5E7EB]"
                  />
                </div>
              ) : (
                <div className="flex-1 flex flex-col items-center justify-center text-center py-12 space-y-3 text-[#6B7280]">
                  <Film className="w-10 h-10 text-[#C8A45D]" />
                  <p className="text-sm max-w-md">
                    {lang === 'ta'
                      ? 'ஆலயப் புகைப்படம் ஒன்றை இடதுபுறத்தில் பதிவேற்றி 16:9 அல்லது 9:16 வடிவத்தில் குறும்படம் உருவாக்குங்கள்.'
                      : 'Upload a photograph on the left to animate it into a 16:9 worship screen loop or 9:16 mobile announcement.'}
                  </p>
                </div>
              )}
            </div>
          </div>
        )}

        {/* Tab 3: Google Maps Grounding (Gemini 4 Hydrogen) */}
        {tab === 'maps' && (
          <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 sm:p-8 space-y-6">
            <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-4">
              <div>
                <h2 className="font-display text-xl font-semibold text-[#17365D] flex items-center gap-2">
                  <Sparkles className="w-5 h-5 text-[#C8A45D]" />
                  <span>
                    {lang === 'ta'
                      ? 'Google Maps அடிப்படை உள்ளூர் வழிகாட்டி'
                      : 'Google Maps Grounded Parish Guide'}
                  </span>
                </h2>
                <p className="text-xs text-[#6B7280] mt-1">
                  {lang === 'ta'
                    ? 'உண்மையான Google Maps தரவு மற்றும் இணைப்புகளுடன் அருகிலுள்ள இடங்களைத் தேடுங்கள் (gemini-4-hydrogen).'
                    : 'Ask location, transit, or community fellowship venue questions answered directly with verified Google Maps grounding links (gemini-4-hydrogen).'}
                </p>
              </div>
              <Link
                to={`/${lang}/contact`}
                className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17365D] hover:underline shrink-0"
              >
                <MapPin className="w-3.5 h-3.5 text-[#C8A45D]" />
                <span>{lang === 'ta' ? 'நேரடி வரைபடத்தைக் காண்க →' : 'Open Interactive Map →'}</span>
              </Link>
            </div>

            <form onSubmit={handleMapsGrounding} className="flex flex-col sm:flex-row gap-3">
              <input
                type="text"
                value={mapsPrompt}
                onChange={(e) => setMapsPrompt(e.target.value)}
                placeholder={
                  lang === 'ta'
                    ? 'எ.கா: சென்னை கோயம்பேடு பேருந்து நிலையம் அருகிலுள்ள முக்கிய வழித்தடங்கள் யாவை?'
                    : 'e.g. What are major railway or metro stations near Chennai Koyambedu?'
                }
                className="flex-1 px-4 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
              />
              <button
                type="submit"
                disabled={mapsLoading || !mapsPrompt.trim()}
                className="px-6 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[44px] cursor-pointer"
              >
                {mapsLoading
                  ? lang === 'ta'
                    ? 'தேடப்படுகிறது...'
                    : 'Grounding with Maps...'
                  : lang === 'ta'
                    ? 'பதில் பெறுக'
                    : 'Ask Maps Grounding'}
              </button>
            </form>

            {mapsError && (
              <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
                {mapsError}
              </div>
            )}

            {mapsResult && (
              <div className="rounded-2xl bg-[#FAF9F6] border border-[#E5E7EB] p-5 space-y-5">
                <div className="text-sm text-[#202938] leading-relaxed whitespace-pre-wrap">
                  {mapsResult.answer}
                </div>

                {mapsResult.sources.length > 0 && (
                  <div className="pt-4 border-t border-[#E5E7EB] space-y-3">
                    <p className="text-xs font-semibold text-[#17365D]">
                      {lang === 'ta' ? 'சரிபார்க்கப்பட்ட Google Maps இடங்கள்:' : 'Google Maps Grounding Sources:'}
                    </p>
                    <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 gap-3">
                      {mapsResult.sources.map((src) => (
                        <div
                          key={src.uri}
                          className="bg-white border border-[#E5E7EB] rounded-xl p-3.5 space-y-1.5"
                        >
                          <a
                            href={src.uri}
                            target="_blank"
                            rel="noopener noreferrer"
                            className="inline-flex items-center gap-1.5 text-xs font-semibold text-[#17365D] hover:underline"
                          >
                            <MapPin className="w-3.5 h-3.5 text-[#C8A45D] shrink-0" />
                            <span>{src.title}</span>
                            <ExternalLink className="w-3 h-3 shrink-0" />
                          </a>
                          {src.reviewSnippets?.map((snip, idx) => (
                            <p key={idx} className="text-[11px] text-[#6B7280] line-clamp-2">
                              “{snip.text}”{' '}
                              {snip.uri && (
                                <a
                                  href={snip.uri}
                                  target="_blank"
                                  rel="noopener noreferrer"
                                  className="text-[#17365D] underline"
                                >
                                  Maps
                                </a>
                              )}
                            </p>
                          ))}
                        </div>
                      ))}
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}
      </div>
    </>
  );
}
