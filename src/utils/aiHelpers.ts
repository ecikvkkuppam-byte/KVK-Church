export type ChatModelMode = 'general' | 'fast' | 'interactive' | 'reasoning';

export const CHAT_MODEL_MAP: Record<ChatModelMode, string> = {
  general: 'gemini-4-hydrogen',
  fast: 'gemini-3.1-flash-lite',
  interactive: 'gemini-4-neon',
  reasoning: 'gemini-4-carbon',
};

export function resolveChatModel(mode?: string): { mode: ChatModelMode; model: string; requiresPaidTier: boolean } {
  const safeMode: ChatModelMode =
    mode === 'fast' || mode === 'interactive' || mode === 'reasoning' ? mode : 'general';
  return {
    mode: safeMode,
    model: CHAT_MODEL_MAP[safeMode],
    requiresPaidTier: safeMode === 'interactive' || safeMode === 'reasoning',
  };
}

export type ImageAspectRatio = '1:1' | '16:9' | '9:16' | '4:3' | '3:4';
export type ImageSizeOption = '1K' | '2K';
export type VideoAspectRatio = '16:9' | '9:16';

export function normalizeImageAspectRatio(ratio?: string): ImageAspectRatio {
  if (ratio === '16:9' || ratio === '9:16' || ratio === '4:3' || ratio === '3:4') {
    return ratio;
  }
  return '1:1';
}

export function normalizeImageSize(size?: string): ImageSizeOption {
  return size === '2K' ? '2K' : '1K';
}

export function normalizeVideoAspectRatio(ratio?: string): VideoAspectRatio {
  return ratio === '9:16' ? '9:16' : '16:9';
}

export interface GroundedMapPlaceSource {
  title: string;
  uri: string;
  placeId?: string;
  reviewSnippets?: Array<{
    uri?: string;
    author?: string;
    text?: string;
  }>;
}

export function extractMapsGroundingSources(response: any): GroundedMapPlaceSource[] {
  const candidate = response?.candidates?.[0];
  const chunks = candidate?.groundingMetadata?.groundingChunks;
  if (!Array.isArray(chunks)) return [];

  const seen = new Set<string>();
  const results: GroundedMapPlaceSource[] = [];

  for (const chunk of chunks) {
    const maps = chunk?.maps;
    if (!maps || !maps.uri) continue;
    const uri = String(maps.uri);
    if (seen.has(uri)) continue;
    seen.add(uri);

    const snippetsRaw = maps.placeAnswerSources?.reviewSnippets;
    const reviewSnippets = Array.isArray(snippetsRaw)
      ? snippetsRaw
          .filter((s: any) => s && (s.uri || s.text || s.author))
          .slice(0, 3)
          .map((s: any) => ({
            uri: s.uri ? String(s.uri) : undefined,
            author: s.author ? String(s.author) : undefined,
            text: s.text ? String(s.text) : undefined,
          }))
      : undefined;

    results.push({
      title: String(maps.title || 'Google Maps Location'),
      uri,
      placeId: maps.placeId ? String(maps.placeId) : undefined,
      reviewSnippets: reviewSnippets && reviewSnippets.length > 0 ? reviewSnippets : undefined,
    });
  }

  return results;
}

export function parseUpstreamGeminiError(error: any): {
  status: number;
  message: string;
  requiresPaidKey: boolean;
} {
  let message = 'Unable to reach Gemini AI right now. Please try again shortly.';
  let status = Number(error?.status) || 500;

  if (typeof error?.message === 'string') {
    try {
      const parsed = JSON.parse(error.message);
      if (parsed?.error?.message) message = String(parsed.error.message);
      if (parsed?.error?.code) status = Number(parsed.error.code) || status;
    } catch {
      if (!error.message.startsWith('{')) message = error.message;
    }
  }

  const lower = message.toLowerCase();
  const requiresPaidKey =
    status === 403 ||
    status === 429 ||
    lower.includes('billing') ||
    lower.includes('paid') ||
    lower.includes('quota') ||
    lower.includes('permission_denied') ||
    lower.includes('resource_exhausted');

  return { status, message, requiresPaidKey };
}
