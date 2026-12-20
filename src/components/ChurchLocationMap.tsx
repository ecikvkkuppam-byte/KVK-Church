import React, { useCallback, useEffect, useRef, useState } from 'react';
import {
  APIProvider,
  AdvancedMarker,
  APILoadingStatus,
  InfoWindow,
  Map as GoogleMap,
  Pin,
  useApiLoadingStatus,
  useMap,
  useMapsLibrary,
} from '@vis.gl/react-google-maps';
import { Compass, ExternalLink, MapPin, Navigation, Search, Sparkles } from 'lucide-react';
import { LangCode } from '../utils/bilingual.ts';
import { GroundedMapPlaceSource } from '../utils/aiHelpers.ts';

interface PlaceMarkerItem {
  id: string;
  name: string;
  address: string;
  location: { lat: number; lng: number };
  googleMapsUri?: string;
}

interface ChurchLocationMapProps {
  lang: LangCode;
  churchName: string;
  addressText: string;
  configuredLat?: number | null;
  configuredLng?: number | null;
  googleMapsUrl?: string;
}

const DEFAULT_REGIONAL_CENTER = { lat: 13.0827, lng: 80.2707 };

interface MapPolylineInstance {
  setOptions(opts: { strokeColor?: string; strokeWeight?: number }): void;
  setMap(map: unknown): void;
}

function RoutePolylineLayer({
  originText,
  destination,
  onResult,
  onError,
}: {
  originText: string;
  destination: { lat: number; lng: number } | null;
  onResult: (summary: { distanceKm: string; durationMins: number } | null) => void;
  onError: (msg: string | null) => void;
}) {
  const map = useMap();
  const routesLib = useMapsLibrary('routes') as any;
  const polylinesRef = useRef<MapPolylineInstance[]>([]);
  const lastFetchedKeyRef = useRef<string | null>(null);
  const onResultRef = useRef(onResult);
  const onErrorRef = useRef(onError);

  useEffect(() => {
    onResultRef.current = onResult;
    onErrorRef.current = onError;
  });

  const originKey = originText.trim();
  const destKey = destination ? `${destination.lat},${destination.lng}` : '';

  useEffect(() => {
    if (!originKey || !destKey) {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
      lastFetchedKeyRef.current = null;
      onResultRef.current(null);
      return;
    }

    if (!routesLib || !map || !destination) return;

    const requestKey = `${originKey}->${destKey}:DRIVING`;
    if (lastFetchedKeyRef.current === requestKey) return;
    lastFetchedKeyRef.current = requestKey;

    let cancelled = false;
    onErrorRef.current(null);

    polylinesRef.current.forEach((p) => p.setMap(null));
    polylinesRef.current = [];

    routesLib.Route.computeRoutes({
      origin: originKey,
      destination: { lat: destination.lat, lng: destination.lng },
      travelMode: 'DRIVING',
      fields: ['path', 'distanceMeters', 'durationMillis', 'viewport'],
    })
      .then(({ routes }: { routes?: any[] }) => {
        if (cancelled) return;
        const primary = routes?.[0];
        if (!primary) {
          onResultRef.current(null);
          onErrorRef.current('No driving route found between these locations.');
          return;
        }

        const newPolylines = primary.createPolylines() as MapPolylineInstance[];
        newPolylines.forEach((poly) => {
          poly.setOptions({ strokeColor: '#17365D', strokeWeight: 5 });
          poly.setMap(map);
        });
        polylinesRef.current = newPolylines;

        if (primary.viewport) {
          map.fitBounds(primary.viewport);
        }

        const distKm = ((primary.distanceMeters ?? 0) / 1000).toFixed(1);
        const mins = Math.max(1, Math.round((primary.durationMillis ?? 0) / 60000));
        onResultRef.current({ distanceKm: distKm, durationMins: mins });
      })
      .catch((err: unknown) => {
        if (cancelled) return;
        const msg = err instanceof Error ? err.message : 'Unable to compute route.';
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: 'routes_429' }));
        }
        onResultRef.current(null);
        onErrorRef.current(msg);
      });

    return () => {
      cancelled = true;
    };
  }, [routesLib, map, originKey, destKey]);

  useEffect(() => {
    return () => {
      polylinesRef.current.forEach((p) => p.setMap(null));
      polylinesRef.current = [];
    };
  }, []);

  return null;
}

function InteractiveMapContent({
  lang,
  churchName,
  addressText,
  hasConfiguredCoords,
  centerCoords,
}: {
  lang: LangCode;
  churchName: string;
  addressText: string;
  hasConfiguredCoords: boolean;
  centerCoords: { lat: number; lng: number };
}) {
  const status = useApiLoadingStatus();
  const map = useMap();
  const placesLib = useMapsLibrary('places');

  const [placesQuery, setPlacesQuery] = useState('');
  const [placeResults, setPlaceResults] = useState<PlaceMarkerItem[]>([]);
  const [searchingPlaces, setSearchingPlaces] = useState(false);
  const [placesError, setPlacesError] = useState<string | null>(null);

  const [selectedMarker, setSelectedMarker] = useState<{
    id: string;
    title: string;
    subtitle: string;
    position: { lat: number; lng: number };
    uri?: string;
  } | null>(null);

  const [originInput, setOriginInput] = useState('');
  const [submittedOrigin, setSubmittedOrigin] = useState('');
  const [routeSummary, setRouteSummary] = useState<{ distanceKm: string; durationMins: number } | null>(null);
  const [routeError, setRouteError] = useState<string | null>(null);

  // Maps Grounding State (gemini-4-hydrogen)
  const [groundingPrompt, setGroundingPrompt] = useState('');
  const [groundingLoading, setGroundingLoading] = useState(false);
  const [groundingError, setGroundingError] = useState<string | null>(null);
  const [groundingAnswer, setGroundingAnswer] = useState('');
  const [groundingSources, setGroundingSources] = useState<GroundedMapPlaceSource[]>([]);

  const handlePlacesSearch = useCallback(
    async (e: React.FormEvent) => {
      e.preventDefault();
      const trimmed = placesQuery.trim();
      if (!trimmed || !placesLib || searchingPlaces) return;

      setSearchingPlaces(true);
      setPlacesError(null);
      try {
        const { places } = await placesLib.Place.searchByText({
          textQuery: trimmed,
          fields: ['id', 'displayName', 'formattedAddress', 'location', 'googleMapsURI'],
          locationBias: {
            center: centerCoords,
            radius: 15000,
          },
          maxResultCount: 6,
        });

        const mapped: PlaceMarkerItem[] = [];
        for (const p of places || []) {
          if (!p.location) continue;
          mapped.push({
            id: p.id || `${p.location.lat()}_${p.location.lng()}`,
            name: p.displayName || 'Place',
            address: p.formattedAddress || '',
            location: { lat: p.location.lat(), lng: p.location.lng() },
            googleMapsUri: p.googleMapsURI || undefined,
          });
        }
        setPlaceResults(mapped);
        if (mapped.length > 0 && map) {
          map.panTo(mapped[0].location);
          map.setZoom(13);
        }
        if (mapped.length === 0) {
          setPlacesError(
            lang === 'ta'
              ? 'இந்தத் தேடலுக்கு இடங்கள் எதுவும் கிடைக்கவில்லை.'
              : 'No matching places found in this area.'
          );
        }
      } catch (err: any) {
        const msg = err?.message || 'Places search could not be completed.';
        if (msg.includes('RESOURCE_EXHAUSTED') || msg.includes('429')) {
          window.dispatchEvent(new CustomEvent('gmp-quota-exceeded', { detail: 'places_429' }));
        }
        setPlacesError(msg);
      } finally {
        setSearchingPlaces(false);
      }
    },
    [placesQuery, placesLib, searchingPlaces, centerCoords, map, lang]
  );

  const handleMapsGrounding = async (e: React.FormEvent) => {
    e.preventDefault();
    const trimmed = groundingPrompt.trim();
    if (!trimmed || groundingLoading) return;

    setGroundingLoading(true);
    setGroundingError(null);
    try {
      const res = await fetch('/api/ai/maps-grounding', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          prompt: trimmed,
          lat: centerCoords.lat,
          lng: centerCoords.lng,
          lang,
        }),
      });
      const json = await res.json();
      if (!res.ok) throw new Error(json.error || 'Maps grounding failed.');
      setGroundingAnswer(json.answer || '');
      setGroundingSources(Array.isArray(json.sources) ? json.sources : []);
    } catch (err: any) {
      setGroundingError(err.message || 'Unable to query Google Maps grounding.');
    } finally {
      setGroundingLoading(false);
    }
  };

  const activeRouteDestination =
    hasConfiguredCoords
      ? centerCoords
      : placeResults.length > 0
        ? placeResults[0].location
        : null;

  return (
    <div className="space-y-6">
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl overflow-hidden">
        <div className="p-5 border-b border-[#E5E7EB] flex flex-col sm:flex-row sm:items-center justify-between gap-3">
          <div>
            <h2 className="font-display text-xl font-semibold text-[#17365D] flex items-center gap-2">
              <Compass className="w-5 h-5 text-[#C8A45D]" />
              <span>
                {lang === 'ta'
                  ? 'ஊடாடும் Google Maps & வழிகாட்டி'
                  : 'Interactive Google Maps & Visit Planner'}
              </span>
            </h2>
            <p className="text-xs text-[#6B7280] mt-1">
              {hasConfiguredCoords
                ? addressText
                : lang === 'ta'
                  ? 'தேவாலயத்தின் துல்லியமான ஒருங்கிணைப்புகள் நிர்வாகப் பகுதியில் அமைக்கப்படும்போது இங்கே குறிக்கப்படும்; தற்போது பிராந்திய வரைபடம் காட்டப்படுகிறது.'
                  : 'Regional overview shown until parish coordinates are configured in Admin Settings. Search landmarks or calculate routes below.'}
            </p>
          </div>
        </div>

        {/* Places Search & Route Planner Controls */}
        <div className="p-4 bg-[#FAF9F6] border-b border-[#E5E7EB] grid grid-cols-1 md:grid-cols-2 gap-3">
          <form onSubmit={handlePlacesSearch} className="flex items-center gap-2">
            <input
              type="text"
              value={placesQuery}
              onChange={(e) => setPlacesQuery(e.target.value)}
              placeholder={
                lang === 'ta'
                  ? 'அருகிலுள்ள இடம் / அடையாளம் தேடுக (எ.கா. Railway Station)...'
                  : 'Search nearby places or landmarks (Places API)...'
              }
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white text-sm focus:outline-none focus:border-[#17365D] min-h-[42px]"
            />
            <button
              type="submit"
              disabled={searchingPlaces || !placesQuery.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl bg-[#17365D] text-white text-xs sm:text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[42px] cursor-pointer"
            >
              <Search className="w-4 h-4" />
              <span>{lang === 'ta' ? 'தேடு' : 'Find'}</span>
            </button>
          </form>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              setSubmittedOrigin(originInput.trim());
            }}
            className="flex items-center gap-2"
          >
            <input
              type="text"
              value={originInput}
              onChange={(e) => setOriginInput(e.target.value)}
              placeholder={
                lang === 'ta'
                  ? 'உங்கள் புறப்படும் இடம் (வழித்தடம் கணக்கிட)...'
                  : 'Enter starting point for driving route...'
              }
              disabled={!activeRouteDestination}
              className="flex-1 px-3.5 py-2 rounded-xl border border-[#E5E7EB] bg-white text-sm focus:outline-none focus:border-[#17365D] min-h-[42px] disabled:opacity-60"
            />
            <button
              type="submit"
              disabled={!activeRouteDestination || !originInput.trim()}
              className="inline-flex items-center gap-1.5 px-4 py-2 rounded-xl border border-[#17365D] text-[#17365D] bg-white text-xs sm:text-sm font-semibold hover:bg-[#17365D]/5 disabled:opacity-50 min-h-[42px] cursor-pointer"
            >
              <Navigation className="w-4 h-4" />
              <span>{lang === 'ta' ? 'வழி' : 'Route'}</span>
            </button>
          </form>
        </div>

        {(placesError || routeError || routeSummary) && (
          <div className="px-4 py-2.5 bg-white border-b border-[#E5E7EB] text-xs flex flex-wrap items-center gap-4">
            {placesError && <span className="text-red-700">{placesError}</span>}
            {routeError && <span className="text-red-700">{routeError}</span>}
            {routeSummary && (
              <span className="font-semibold text-[#17365D]">
                {lang === 'ta' ? 'பயண விவரம்:' : 'Estimated Drive:'} {routeSummary.distanceKm} km ·{' '}
                {routeSummary.durationMins} mins
              </span>
            )}
          </div>
        )}

        {/* Map Canvas Container (Explicit Height Required per CF2) */}
        <div className="w-full h-[360px] sm:h-[420px] relative bg-[#E5E7EB]/40">
          {status === APILoadingStatus.AUTH_FAILURE || status === APILoadingStatus.FAILED ? (
            <div className="w-full h-full flex items-center justify-center p-6 text-center text-sm text-[#6B7280]">
              {lang === 'ta'
                ? 'Google Maps தற்போது ஏற்ற முடியவில்லை. சிறிது நேரம் கழித்து முயற்சிக்கவும்.'
                : 'Google Maps could not load right now. Please try again later.'}
            </div>
          ) : (
            <GoogleMap
              defaultCenter={centerCoords}
              defaultZoom={hasConfiguredCoords ? 15 : 11}
              mapId="DEMO_MAP_ID"
              gestureHandling="greedy"
              internalUsageAttributionIds={['gmp_mcp_codeassist_v1_aistudio']}
              style={{ width: '100%', height: '100%' }}
            >
              {hasConfiguredCoords && (
                <AdvancedMarker
                  position={centerCoords}
                  title={churchName}
                  onClick={() =>
                    setSelectedMarker({
                      id: 'church',
                      title: churchName,
                      subtitle: addressText,
                      position: centerCoords,
                    })
                  }
                >
                  <Pin background="#17365D" borderColor="#C8A45D" glyphColor="#FFFFFF" />
                </AdvancedMarker>
              )}

              {placeResults.map((place) => (
                <AdvancedMarker
                  key={place.id}
                  position={place.location}
                  title={place.name}
                  onClick={() =>
                    setSelectedMarker({
                      id: place.id,
                      title: place.name,
                      subtitle: place.address,
                      position: place.location,
                      uri: place.googleMapsUri,
                    })
                  }
                >
                  <Pin background="#C8A45D" borderColor="#17365D" glyphColor="#17365D" />
                </AdvancedMarker>
              ))}

              {selectedMarker && (
                <InfoWindow
                  position={selectedMarker.position}
                  onCloseClick={() => setSelectedMarker(null)}
                >
                  <div className="p-1 max-w-xs space-y-1 text-[#202938]">
                    <p className="font-semibold text-sm text-[#17365D]">{selectedMarker.title}</p>
                    {selectedMarker.subtitle && (
                      <p className="text-xs text-[#6B7280]">{selectedMarker.subtitle}</p>
                    )}
                    {selectedMarker.uri && (
                      <a
                        href={selectedMarker.uri}
                        target="_blank"
                        rel="noopener noreferrer"
                        className="inline-flex items-center gap-1 text-xs font-medium text-[#17365D] underline mt-1"
                      >
                        <span>Open in Google Maps</span>
                        <ExternalLink className="w-3 h-3" />
                      </a>
                    )}
                  </div>
                </InfoWindow>
              )}

              <RoutePolylineLayer
                originText={submittedOrigin}
                destination={activeRouteDestination}
                onResult={setRouteSummary}
                onError={setRouteError}
              />
            </GoogleMap>
          )}
        </div>
      </div>

      {/* Gemini 4 Hydrogen + Google Maps Grounding Assistant */}
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 space-y-4">
        <div className="flex items-start justify-between gap-3">
          <div>
            <h3 className="font-display text-lg font-semibold text-[#17365D] flex items-center gap-2">
              <Sparkles className="w-4 h-4 text-[#C8A45D]" />
              <span>
                {lang === 'ta'
                  ? 'Google Maps அடிப்படை உள்ளூர் வழிகாட்டி (Gemini)'
                  : 'Maps-Grounded Local Guide (Gemini + Google Maps)'}
              </span>
            </h3>
            <p className="text-xs text-[#6B7280] mt-1">
              {lang === 'ta'
                ? 'அருகிலுள்ள ரயில் நிலையங்கள், பேருந்து நிறுத்தங்கள் அல்லது அடையாளங்கள் பற்றி நேரடி Google Maps தரவுடன் கேளுங்கள்.'
                : 'Ask about nearby transit stops, parking, or landmarks backed by real-time Google Maps grounding links.'}
            </p>
          </div>
        </div>

        <form onSubmit={handleMapsGrounding} className="flex flex-col sm:flex-row gap-2">
          <input
            type="text"
            value={groundingPrompt}
            onChange={(e) => setGroundingPrompt(e.target.value)}
            placeholder={
              lang === 'ta'
                ? 'எ.கா: அருகிலுள்ள முக்கிய பேருந்து நிலையம் மற்றும் ரயில் நிலையம் எது?'
                : 'e.g. What are the closest transit stations or family restaurants nearby?'
            }
            className="flex-1 px-3.5 py-2.5 rounded-xl border border-[#E5E7EB] text-sm focus:outline-none focus:border-[#17365D] min-h-[44px]"
          />
          <button
            type="submit"
            disabled={groundingLoading || !groundingPrompt.trim()}
            className="px-5 py-2.5 rounded-xl bg-[#17365D] text-white text-sm font-semibold hover:bg-[#102644] disabled:opacity-50 min-h-[44px] cursor-pointer"
          >
            {groundingLoading
              ? lang === 'ta'
                ? 'தேடப்படுகிறது...'
                : 'Searching Maps...'
              : lang === 'ta'
                ? 'வழிகாட்டுதல் பெறுக'
                : 'Ask Maps Guide'}
          </button>
        </form>

        {groundingError && (
          <div className="rounded-xl bg-red-50 border border-red-200 px-4 py-3 text-xs text-red-700">
            {groundingError}
          </div>
        )}

        {groundingAnswer && (
          <div className="rounded-xl bg-[#FAF9F6] border border-[#E5E7EB] p-4 space-y-4">
            <div className="text-sm text-[#202938] leading-relaxed whitespace-pre-wrap">
              {groundingAnswer}
            </div>

            {groundingSources.length > 0 && (
              <div className="pt-3 border-t border-[#E5E7EB] space-y-2">
                <p className="text-xs font-semibold text-[#17365D]">
                  {lang === 'ta' ? 'Google Maps ஆதார இடங்கள்:' : 'Verified Google Maps Sources:'}
                </p>
                <div className="grid grid-cols-1 sm:grid-cols-2 gap-2.5">
                  {groundingSources.map((src) => (
                    <div
                      key={src.uri}
                      className="bg-white border border-[#E5E7EB] rounded-xl p-3 space-y-1.5"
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
                      {src.reviewSnippets &&
                        src.reviewSnippets.map((snip, i) => (
                          <p key={i} className="text-[11px] text-[#6B7280] line-clamp-2">
                            “{snip.text}”{' '}
                            {snip.uri && (
                              <a
                                href={snip.uri}
                                target="_blank"
                                rel="noopener noreferrer"
                                className="text-[#17365D] underline"
                              >
                                Google Maps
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
    </div>
  );
}

export function ChurchLocationMap(props: ChurchLocationMapProps) {
  const apiKey = import.meta.env.VITE_GOOGLE_MAPS_API_KEY as string | undefined;
  const hasConfiguredCoords =
    typeof props.configuredLat === 'number' &&
    Number.isFinite(props.configuredLat) &&
    typeof props.configuredLng === 'number' &&
    Number.isFinite(props.configuredLng);

  const centerCoords = hasConfiguredCoords
    ? { lat: props.configuredLat as number, lng: props.configuredLng as number }
    : DEFAULT_REGIONAL_CENTER;

  if (!apiKey) {
    return (
      <div className="bg-[#FFFFFF] border border-[#E5E7EB] rounded-2xl p-6 text-sm text-[#6B7280]">
        {props.lang === 'ta'
          ? 'Google Maps API திறவுகோல் இன்னும் கட்டமைக்கப்படவில்லை.'
          : 'Google Maps integration is awaiting configuration.'}
      </div>
    );
  }

  return (
    <APIProvider
      apiKey={apiKey}
      language={props.lang === 'ta' ? 'ta' : 'en'}
      region="IN"
      libraries={['marker', 'places', 'routes']}
    >
      <InteractiveMapContent
        lang={props.lang}
        churchName={props.churchName}
        addressText={props.addressText}
        hasConfiguredCoords={hasConfiguredCoords}
        centerCoords={centerCoords}
      />
    </APIProvider>
  );
}
