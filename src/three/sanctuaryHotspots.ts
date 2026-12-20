export type SanctuaryHotspotId =
  | 'overview'
  | 'crossArch'
  | 'altarChairs'
  | 'pulpitRailing'
  | 'ceilingMusic';

export type SanctuaryViewMode = 'interactive' | 'render' | 'compare';

export const SANCTUARY_PHOTO_URL =
  '/assets/aistudio/90ee1ffa-d931-447b-988f-4da367cf759a_4f012dc5.jpg';

export const SANCTUARY_RENDER_URL =
  '/src/assets/images/church_sanctuary_hero_1796538913140.jpg';

export interface SanctuaryHotspotInfo {
  id: SanctuaryHotspotId;
  shortLabelEn: string;
  shortLabelTa: string;
  titleEn: string;
  titleTa: string;
  descriptionEn: string;
  descriptionTa: string;
  cameraPos: [number, number, number];
  targetPos: [number, number, number];
}

export const SANCTUARY_HOTSPOTS: SanctuaryHotspotInfo[] = [
  {
    id: 'overview',
    shortLabelEn: 'Full Sanctuary',
    shortLabelTa: 'முழு ஆலயம்',
    titleEn: 'KVK Kuppam Main Sanctuary',
    titleTa: 'கே.வி.கே குப்பம் பிரதான ஆலயம்',
    descriptionEn:
      'Faithful 3D architectural view of E.C.I St. Matthew’s Church—featuring the illuminated red cross, golden Tamil arch, stainless-steel communion rail, and polished grey-white marble floor.',
    descriptionTa:
      'ஒளிரும் சிவப்பு சிலுவை, பொன் தமிழ் வளைவு, எஃகு திருவிருந்து வேலி மற்றும் பளிங்குத் தளத்துடன் கூடிய இ.சி.ஐ தூய மத்தேயு தேவாலயத்தின் 3D காட்சி.',
    cameraPos: [0, 2.25, 7.25],
    targetPos: [0, 2.05, -3.6],
  },
  {
    id: 'crossArch',
    shortLabelEn: 'Cross & Arch',
    shortLabelTa: 'சிலுவை & வளைவு',
    titleEn: 'Illuminated Red Cross & Golden Arch',
    titleTa: 'ஒளிரும் சிவப்பு சிலுவை & பொன் வளைவு',
    descriptionEn:
      'The central illuminated red LED cross framed by the pointed golden-and-red arch bearing the Tamil Scripture arch inscription: “சேனைகளின் கர்த்தர் பரிசுத்தர் பரிசுத்தர் பரிசுத்தர்”.',
    descriptionTa:
      '“சேனைகளின் கர்த்தர் பரிசுத்தர் பரிசுத்தர் பரிசுத்தர்” என்ற தமிழ் வசனத்துடன் கூடிய பொன்-சிவப்பு வளைவும் ஒளிரும் சிவப்பு சிலுவையும்.',
    cameraPos: [0, 2.85, -0.35],
    targetPos: [0, 3.05, -5.5],
  },
  {
    id: 'altarChairs',
    shortLabelEn: 'Altar & Chairs',
    shortLabelTa: 'பலிபீடம் & நாற்காலிகள்',
    titleEn: 'Draped Altar Table & Pastor Chairs',
    titleTa: 'பலிபீட மேசை & ஆயர் நாற்காலிகள்',
    descriptionEn:
      'Centered beneath the cross sits the pale-pink and white draped altar table with crimson cross emblem and floral vases, flanked by twin carved teak and maroon pastor chairs.',
    descriptionTa:
      'சிவப்பு சிலுவைச் சின்னத்துடன் கூடிய இளஞ்சிவப்பு-வெள்ளை பலிபீடத் திரையும், இருபுறமும் செதுக்கப்பட்ட தேக்கு மர ஆயர் நாற்காலிகளும்.',
    cameraPos: [-1.4, 1.9, -1.15],
    targetPos: [0, 1.25, -4.65],
  },
  {
    id: 'pulpitRailing',
    shortLabelEn: 'Pulpit & Rail',
    shortLabelTa: 'பிரசங்க பீடம் & வேலி',
    titleEn: 'Glass Pulpits & Communion Railing',
    titleTa: 'கண்ணாடிப் பிரசங்க பீடம் & வேலி',
    descriptionEn:
      'Transparent glass pulpits carrying the Evangelical Church of India (KVK Kuppam) crest beside the polished stainless-steel communion rail with cross motifs and pink curtain.',
    descriptionTa:
      'KVK குப்பம் ECI சின்னம் பதித்த கண்ணாடிப் பிரசங்க பீடமும், சிலுவை வேலைப்பாடு கொண்ட எஃகு திருவிருந்து வேலியும்.',
    cameraPos: [2.25, 1.85, 1.45],
    targetPos: [1.35, 1.2, -2.95],
  },
  {
    id: 'ceilingMusic',
    shortLabelEn: 'Ceiling & Music',
    shortLabelTa: 'சரவிளக்கு & இசை',
    titleEn: 'Chandelier, Fans & Music Ministry',
    titleTa: 'படிக சரவிளக்கு, விசிறிகள் & இசை',
    descriptionEn:
      'Multi-tiered turquoise crystal chandelier and dark ceiling fans above, daylight entering the grilled left window, keyboard stand on the left, and AV desk & TV on the right.',
    descriptionTa:
      'மேலே படிக சரவிளக்கு மற்றும் மின்விசிறிகள், இடதுபுற ஜன்னல் மற்றும் கீபோர்டு இசைப் பகுதி, வலதுபுற ஒலி-ஒளி அமைப்புகள்.',
    cameraPos: [-2.85, 2.7, 4.6],
    targetPos: [-0.25, 2.35, -3.2],
  },
];

export function clampComparePercent(value: number): number {
  if (!Number.isFinite(value)) return 50;
  return Math.min(100, Math.max(0, Math.round(value)));
}

export function getNextSanctuaryViewMode(current: SanctuaryViewMode): SanctuaryViewMode {
  if (current === 'interactive') return 'render';
  if (current === 'render') return 'compare';
  return 'interactive';
}
