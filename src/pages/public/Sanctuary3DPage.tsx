import React, { useState } from 'react';
import {
  Box,
  ChevronDown,
  ChevronUp,
  Columns2,
  Image as ImageIcon,
  Moon,
  RotateCcw,
  Sun,
} from 'lucide-react';
import { LangCode } from '../../utils/bilingual.ts';
import { SeoSync } from '../../components/SeoSync.tsx';
import { LightingPreset, Sanctuary3DCanvas } from '../../components/Sanctuary3DCanvas.tsx';
import {
  clampComparePercent,
  SANCTUARY_HOTSPOTS,
  SANCTUARY_PHOTO_URL,
  SANCTUARY_RENDER_URL,
  SanctuaryHotspotId,
  SanctuaryViewMode,
} from '../../three/sanctuaryHotspots.ts';

export function Sanctuary3DPage({ lang }: { lang: LangCode }) {
  const [viewMode, setViewMode] = useState<SanctuaryViewMode>('interactive');
  const [activeHotspot, setActiveHotspot] = useState<SanctuaryHotspotId>('overview');
  const [lightingPreset, setLightingPreset] = useState<LightingPreset>('daylight');
  const [resetTrigger, setResetTrigger] = useState(0);
  const [dockExpanded, setDockExpanded] = useState(true);
  const [comparePercent, setComparePercent] = useState(50);

  const selected =
    SANCTUARY_HOTSPOTS.find((h) => h.id === activeHotspot) || SANCTUARY_HOTSPOTS[0];

  const handleReset = () => {
    setActiveHotspot('overview');
    setResetTrigger((n) => n + 1);
  };

  const handleComparePointer = (e: React.PointerEvent<HTMLDivElement>) => {
    if (e.buttons !== 1 && e.type === 'pointermove') return;
    const rect = e.currentTarget.getBoundingClientRect();
    if (rect.width <= 0) return;
    const pct = ((e.clientX - rect.left) / rect.width) * 100;
    setComparePercent(clampComparePercent(pct));
  };

  return (
    <>
      <SeoSync
        lang={lang}
        title={
          lang === 'ta'
            ? '3D ஆலயப் பார்வை | ஈ.சி.ஐ தூய மத்தேயு தேவாலயம்'
            : "3D Sanctuary Reconstruction & Tour | E.C.I St. Matthew's Church"
        }
        description={
          lang === 'ta'
            ? 'கே.வி.கே குப்பம் ஈ.சி.ஐ தூய மத்தேயு தேவாலயத்தின் முப்பரிமாண (3D) உட்புற மறுஉருவாக்கம் மற்றும் நேரடி 3D சுற்றுலா.'
            : "Interactive 3D architectural reconstruction and photorealistic render showcase of E.C.I St. Matthew's Church, KVK Kuppam."
        }
      />

      {/* Mode Switcher Bar (Positioned top-right in 3D view, cleanly aligned in Render/Compare views) */}
      <div
        className={
          viewMode === 'interactive'
            ? 'relative w-full h-[calc(100vh-4rem)] min-h-[560px] bg-[#EEF2F6] overflow-hidden'
            : 'min-h-[calc(100vh-4rem)] bg-[#FAF9F6] py-6 sm:py-8 pb-24'
        }
      >
        {viewMode === 'interactive' && (
          <Sanctuary3DCanvas
            activeHotspot={activeHotspot}
            lightingPreset={lightingPreset}
            resetTrigger={resetTrigger}
            onSelectHotspot={setActiveHotspot}
          />
        )}

        {/* Shared Top Overlay / Header Navigation Strip */}
        <div
          className={
            viewMode === 'interactive'
              ? 'pointer-events-none absolute top-4 left-4 right-4 z-20 flex flex-wrap items-start justify-between gap-3'
              : 'max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 mb-6 flex flex-wrap items-center justify-between gap-4'
          }
        >
          {/* Active Hotspot / Architectural Context Card */}
          <div className="pointer-events-auto max-w-md bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl px-4 py-3 shadow-sm">
            <p className="text-[11px] font-semibold text-[#C8A45D] uppercase tracking-wider">
              {lang === 'ta'
                ? 'கே.வி.கே குப்பம் · 3D ஆலய மறுஉருவாக்கம்'
                : 'KVK Kuppam · 3D Sanctuary Twin'}
            </p>
            <h1 className="font-display text-lg font-semibold text-[#17365D] mt-0.5">
              {viewMode === 'interactive'
                ? lang === 'ta'
                  ? selected.titleTa
                  : selected.titleEn
                : viewMode === 'render'
                  ? lang === 'ta'
                    ? '3D கட்டிடக்கலைத் தோற்றம்'
                    : 'Photorealistic 3D Architectural Render'
                  : lang === 'ta'
                    ? 'அசல் புகைப்படம் vs 3D ஒப்பீடு'
                    : 'Original Photo vs. 3D Reconstruction'}
            </h1>
            <p className="text-xs text-[#6B7280] leading-relaxed mt-1">
              {viewMode === 'interactive'
                ? lang === 'ta'
                  ? selected.descriptionTa
                  : selected.descriptionEn
                : lang === 'ta'
                  ? 'வெள்ளைச் சுவர்கள், ஒளிரும் சிவப்பு சிலுவை, தமிழ் பொன் வளைவு, கண்ணாடிப் பிரசங்க பீடம் மற்றும் பளிங்குத் தளத்தின் துல்லிய வடிவமைப்பு.'
                  : 'Faithful 3D architectural reconstruction preserving every wall, Tamil arch script, illuminated red cross, furniture piece, and marble detail.'}
            </p>
          </div>

          {/* 3-Mode View Switcher */}
          <div
            role="tablist"
            aria-label={lang === 'ta' ? 'காட்சி முறைகள்' : 'Sanctuary View Modes'}
            className="pointer-events-auto inline-flex items-center gap-1 bg-[#FFFFFF] border border-[#E5E7EB] rounded-xl p-1 shadow-sm"
          >
            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'interactive'}
              onClick={() => setViewMode('interactive')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[38px] ${
                viewMode === 'interactive'
                  ? 'bg-[#17365D] text-white'
                  : 'text-[#202938] hover:bg-[#FAF9F6]'
              }`}
            >
              <Box className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'ta' ? 'நேரடி 3D' : 'Interactive 3D'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'render'}
              onClick={() => setViewMode('render')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[38px] ${
                viewMode === 'render'
                  ? 'bg-[#17365D] text-white'
                  : 'text-[#202938] hover:bg-[#FAF9F6]'
              }`}
            >
              <ImageIcon className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'ta' ? '3D காட்சி' : '3D Render'}</span>
            </button>

            <button
              type="button"
              role="tab"
              aria-selected={viewMode === 'compare'}
              onClick={() => setViewMode('compare')}
              className={`inline-flex items-center gap-1.5 px-3 py-2 rounded-lg text-xs font-semibold transition-colors cursor-pointer min-h-[38px] ${
                viewMode === 'compare'
                  ? 'bg-[#17365D] text-white'
                  : 'text-[#202938] hover:bg-[#FAF9F6]'
              }`}
            >
              <Columns2 className="w-3.5 h-3.5" aria-hidden="true" />
              <span>{lang === 'ta' ? 'ஒப்பீடு' : 'Before / After'}</span>
            </button>
          </div>
        </div>

        {/* ====================================================================
            INTERACTIVE 3D MODE: COMPACT COLLAPSIBLE BOTTOM DOCK
           ==================================================================== */}
        {viewMode === 'interactive' && (
          <div className="absolute bottom-4 left-1/2 -translate-x-1/2 z-20 max-w-[94vw]">
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl shadow-lg px-3 py-2 flex flex-col gap-2">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-1.5 overflow-x-auto">
                  {SANCTUARY_HOTSPOTS.map((spot) => (
                    <button
                      key={spot.id}
                      type="button"
                      onClick={() => setActiveHotspot(spot.id)}
                      className={`px-3 py-1.5 rounded-lg text-xs font-semibold whitespace-nowrap transition-colors cursor-pointer ${
                        activeHotspot === spot.id
                          ? 'bg-[#17365D] text-white'
                          : 'bg-[#FAF9F6] text-[#202938] hover:border-[#C8A45D] border border-[#E5E7EB]'
                      }`}
                    >
                      {lang === 'ta' ? spot.shortLabelTa : spot.shortLabelEn}
                    </button>
                  ))}
                </div>

                <button
                  type="button"
                  onClick={() => setDockExpanded((v) => !v)}
                  aria-label={dockExpanded ? 'Collapse controls' : 'Expand controls'}
                  className="p-1.5 rounded-lg border border-[#E5E7EB] text-[#6B7280] hover:text-[#17365D] shrink-0 cursor-pointer"
                >
                  {dockExpanded ? (
                    <ChevronDown className="w-4 h-4" />
                  ) : (
                    <ChevronUp className="w-4 h-4" />
                  )}
                </button>
              </div>

              {dockExpanded && (
                <div className="flex flex-wrap items-center justify-between gap-3 pt-1.5 border-t border-[#E5E7EB] text-xs">
                  <div className="flex items-center gap-1.5">
                    <button
                      type="button"
                      onClick={() => setLightingPreset('daylight')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                        lightingPreset === 'daylight'
                          ? 'bg-[#C8A45D]/20 text-[#17365D] font-semibold'
                          : 'text-[#6B7280] hover:text-[#17365D]'
                      }`}
                    >
                      <Sun className="w-3.5 h-3.5" />
                      <span>{lang === 'ta' ? 'காலை ஒளி' : 'Morning Daylight'}</span>
                    </button>
                    <button
                      type="button"
                      onClick={() => setLightingPreset('vespers')}
                      className={`inline-flex items-center gap-1 px-2.5 py-1 rounded-md font-medium cursor-pointer ${
                        lightingPreset === 'vespers'
                          ? 'bg-[#17365D] text-white font-semibold'
                          : 'text-[#6B7280] hover:text-[#17365D]'
                      }`}
                    >
                      <Moon className="w-3.5 h-3.5" />
                      <span>{lang === 'ta' ? 'மாலை ஒளி' : 'Evening Glow'}</span>
                    </button>
                  </div>

                  <div className="flex items-center gap-2 text-[#6B7280]">
                    <span className="hidden md:inline">
                      {lang === 'ta'
                        ? 'சுழற்ற இழுக்கவும் · பலிபீடம்/பிரசங்க பீடத்தைக் கிளிக் செய்க'
                        : 'Drag to orbit · Scroll to zoom · Click Cross, Altar, or Pulpit'}
                    </span>
                    <button
                      type="button"
                      onClick={handleReset}
                      className="inline-flex items-center gap-1 px-2.5 py-1 rounded-md border border-[#E5E7EB] text-[#17365D] hover:bg-[#FAF9F6] font-medium cursor-pointer"
                    >
                      <RotateCcw className="w-3.5 h-3.5" />
                      <span>{lang === 'ta' ? 'மீட்டமை' : 'Reset'}</span>
                    </button>
                  </div>
                </div>
              )}
            </div>
          </div>
        )}

        {/* ====================================================================
            PHOTOREALISTIC 3D ARCHITECTURAL RENDER SHOWCASE
           ==================================================================== */}
        {viewMode === 'render' && (
          <div className="max-w-7xl mx-auto px-4 sm:px-6 lg:px-8 space-y-6">
            <div className="rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#FFFFFF] shadow-sm">
              <div className="aspect-video w-full bg-[#17365D]">
                <img
                  src={SANCTUARY_RENDER_URL}
                  alt={
                    lang === 'ta'
                      ? 'ஈ.சி.ஐ தூய மத்தேயு தேவாலயம் - 3D கட்டிடக்கலைத் தோற்றம்'
                      : "E.C.I St. Matthew's Church KVK Kuppam - Photorealistic 3D Interior Render"
                  }
                  className="w-full h-full object-cover"
                />
              </div>
              <div className="p-5 sm:p-6 grid grid-cols-1 md:grid-cols-3 gap-4 border-t border-[#E5E7EB]">
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#C8A45D] uppercase tracking-wider">
                    {lang === 'ta' ? 'மையப் பலிபீடம் & வளைவு' : 'Focal Altar & Tamil Arch'}
                  </p>
                  <p className="text-sm text-[#202938]">
                    {lang === 'ta'
                      ? 'ஒளிரும் சிவப்பு LED சிலுவை, பொன்-சிவப்பு தூண்கள் மற்றும் “சேனைகளின் கர்த்தர் பரிசுத்தர் பரிசுத்தர் பரிசுத்தர்” வளைவு.'
                      : 'Illuminated red LED cross surrounded by carved gold and crimson arch pillars inscribed in Tamil.'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#C8A45D] uppercase tracking-wider">
                    {lang === 'ta' ? 'கண்ணாடிப் பீடம் & வேலி' : 'Glass Pulpits & Steel Rail'}
                  </p>
                  <p className="text-sm text-[#202938]">
                    {lang === 'ta'
                      ? 'ECI KVK குப்பம் சின்னத்துடன் கூடிய கண்ணாடிப் பிரசங்க பீடங்களும் இளஞ்சிவப்புத் திரையுடன் கூடிய எஃகு வேலியும்.'
                      : 'Transparent glass pulpits carrying the E.C.I KVK Kuppam crest beside the polished stainless-steel communion rail.'}
                  </p>
                </div>
                <div className="space-y-1">
                  <p className="text-xs font-semibold text-[#C8A45D] uppercase tracking-wider">
                    {lang === 'ta' ? 'பளிங்குத் தளம் & சரவிளக்கு' : 'Marble Floor & Chandelier'}
                  </p>
                  <p className="text-sm text-[#202938]">
                    {lang === 'ta'
                      ? 'பளபளப்பான சாம்பல்-வெள்ளை பளிங்குத் தளம், படிக சரவிளக்கு, மின்விசிறிகள் மற்றும் இசை-ஒலி அமைப்புகள்.'
                      : 'Glossy grey-and-white veined marble floor, multi-tiered crystal chandelier, ceiling fans, and worship instruments.'}
                  </p>
                </div>
              </div>
            </div>
          </div>
        )}

        {/* ====================================================================
            ORIGINAL PHOTO VS. 3D RECONSTRUCTION COMPARISON SLIDER
           ==================================================================== */}
        {viewMode === 'compare' && (
          <div className="max-w-6xl mx-auto px-4 sm:px-6 lg:px-8 space-y-5">
            <div
              data-testid="sanctuary-compare-stage"
              data-compare-percent={comparePercent}
              onPointerDown={handleComparePointer}
              onPointerMove={handleComparePointer}
              className="relative aspect-[4/3] sm:aspect-video w-full rounded-2xl overflow-hidden border border-[#E5E7EB] bg-[#17365D] shadow-sm select-none cursor-ew-resize"
            >
              {/* Base Layer: Original Sanctuary Photograph */}
              <img
                src={SANCTUARY_PHOTO_URL}
                alt={
                  lang === 'ta'
                    ? 'அசல் ஆலய உட்புறப் புகைப்படம்'
                    : 'Original church sanctuary photograph'
                }
                className="absolute inset-0 w-full h-full object-cover object-[50%_54%] scale-[1.03]"
              />

              {/* Top Layer: Clipped Photorealistic 3D Architectural Reconstruction */}
              <div
                className="absolute inset-0 overflow-hidden"
                style={{ clipPath: `inset(0 ${100 - comparePercent}% 0 0)` }}
              >
                <img
                  src={SANCTUARY_RENDER_URL}
                  alt={
                    lang === 'ta'
                      ? '3D கட்டிடக்கலை மறுஉருவாக்கம்'
                      : 'Photorealistic 3D architectural reconstruction'
                  }
                  className="w-full h-full object-cover object-center"
                />
              </div>

              {/* Vertical Divider Handle */}
              <div
                aria-hidden="true"
                className="pointer-events-none absolute top-0 bottom-0 w-0.5 bg-white shadow-md"
                style={{ left: `${comparePercent}%` }}
              >
                <div className="absolute top-1/2 -translate-x-1/2 -translate-y-1/2 w-9 h-9 rounded-full bg-[#17365D] border-2 border-[#C8A45D] text-white flex items-center justify-center text-xs font-bold shadow">
                  ↔
                </div>
              </div>

              {/* Corner Labels */}
              <span className="pointer-events-none absolute bottom-3 left-3 px-3 py-1 rounded-lg bg-[#17365D]/90 text-white text-xs font-semibold">
                {lang === 'ta' ? '3D மறுஉருவாக்கம்' : '3D Reconstruction'}
              </span>
              <span className="pointer-events-none absolute bottom-3 right-3 px-3 py-1 rounded-lg bg-[#202938]/90 text-white text-xs font-semibold">
                {lang === 'ta' ? 'அசல் புகைப்படம்' : 'Original Photograph'}
              </span>
            </div>

            {/* Accessible Range Slider + Quick Split Buttons */}
            <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-4 sm:p-5 sm:pr-44 flex flex-col sm:flex-row items-center justify-between gap-4">
              <div className="flex-1 w-full flex items-center gap-3">
                <label
                  htmlFor="sanctuary-compare-range"
                  className="text-xs font-semibold text-[#17365D] whitespace-nowrap"
                >
                  {lang === 'ta' ? 'ஒப்பீட்டு அளவு' : 'Split Position'}
                </label>
                <input
                  id="sanctuary-compare-range"
                  type="range"
                  min={0}
                  max={100}
                  value={comparePercent}
                  onChange={(e) => setComparePercent(clampComparePercent(Number(e.target.value)))}
                  aria-label={
                    lang === 'ta'
                      ? 'அசல் புகைப்படம் மற்றும் 3D மறுஉருவாக்க ஒப்பீடு'
                      : 'Compare original photo and 3D reconstruction'
                  }
                  className="w-full accent-[#17365D] cursor-pointer"
                />
                <span className="text-xs font-mono font-semibold text-[#202938] w-10 text-right tabular-nums">
                  {comparePercent}%
                </span>
              </div>

              <div className="flex items-center gap-2 shrink-0">
                {[0, 50, 100].map((val) => (
                  <button
                    key={val}
                    type="button"
                    onClick={() => setComparePercent(val)}
                    className={`px-3 py-1.5 rounded-lg text-xs font-semibold border cursor-pointer transition-colors ${
                      comparePercent === val
                        ? 'bg-[#17365D] text-white border-[#17365D]'
                        : 'bg-[#FAF9F6] text-[#202938] border-[#E5E7EB] hover:border-[#C8A45D]'
                    }`}
                  >
                    {val === 0
                      ? lang === 'ta'
                        ? 'அசல்'
                        : 'Original'
                      : val === 50
                        ? '50/50'
                        : lang === 'ta'
                          ? '3D காட்சி'
                          : '3D Render'}
                  </button>
                ))}
              </div>
            </div>
          </div>
        )}
      </div>
    </>
  );
}
