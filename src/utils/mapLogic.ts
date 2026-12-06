import {
  IRAQ_DATA,
  IRAQ_GOVERNORATE_LIST,
  SPECIALTY_CATEGORY_META,
} from '../data/iraqData';
import {
  IRAQ_OVERALL_BOUNDS,
  MAP_VIEWBOX_HEIGHT,
  MAP_VIEWBOX_WIDTH,
} from '../data/iraqGeo';
import type {
  ColorMode,
  DominantSpecialty,
  GeoBounds,
  Governorate,
  GovernorateId,
  NavigationState,
  SearchResultItem,
  SpecialtyCategoryKey,
} from '../types/iraq';

export interface CameraTransform {
  x: number;
  y: number;
  scale: number;
}

export interface PolygonVisualStyle {
  fill: string;
  stroke: string;
  strokeWidth: number;
  opacity: number;
}

export interface LegendSwatch {
  color: string;
  label: string;
}

export const COLOR_MODE_OPTIONS: Array<{
  id: ColorMode;
  label: string;
  accent: string;
}> = [
  { id: 'default', label: 'الإداري الافتراضي', accent: '#3FB7A2' },
  { id: 'density', label: 'الكثافة السكانية', accent: '#D9A441' },
  { id: 'specialty', label: 'التخصص السائد', accent: '#78B9C7' },
  { id: 'agriculture', label: 'الزراعة', accent: '#6BAA78' },
  { id: 'industry', label: 'الصناعة والنفط', accent: '#C7774F' },
  { id: 'trade', label: 'التجارة', accent: '#3FB7A2' },
  { id: 'nature', label: 'السياحة والطبيعة', accent: '#78B9C7' },
];

export const DOMINANT_SPECIALTY_META: Record<
  DominantSpecialty,
  { label: string; color: string; fill: string; stroke: string }
> = {
  agriculture: {
    label: 'زراعة وثروة حيوانية',
    color: '#6BAA78',
    fill: '#294A3A',
    stroke: '#6BAA78',
  },
  industry: {
    label: 'صناعة ونفط وثروات',
    color: '#C7774F',
    fill: '#523427',
    stroke: '#D99A6D',
  },
  trade: {
    label: 'تجارة ومواقع استراتيجية',
    color: '#3FB7A2',
    fill: '#234A43',
    stroke: '#3FB7A2',
  },
  nature: {
    label: 'سياحة وطبيعة ومعالم',
    color: '#78B9C7',
    fill: '#29464B',
    stroke: '#78B9C7',
  },
};

export function normalizeArabic(input: string): string {
  return input
    .trim()
    .toLowerCase()
    .replace(/[\u064B-\u065F\u0670]/g, '')
    .replace(/[أإآ]/g, 'ا')
    .replace(/ة/g, 'ه')
    .replace(/ى/g, 'ي')
    .replace(/\s+/g, ' ');
}

const SPECIALTY_KEYWORD_ALIASES: Record<SpecialtyCategoryKey, string[]> = {
  cuisine: ['اكل', 'اكلات', 'ماكولات', 'طعام', 'مطبخ', 'مسكوف', 'كبه', 'دولمه', 'قيمه', 'باجه'],
  agriculture: ['زراعه', 'زراعي', 'تمور', 'نخيل', 'قمح', 'حنطه', 'رز', 'عنبر', 'برتقال', 'رمان', 'مواشي', 'جاموس'],
  industry: ['صناعه', 'صناعي', 'نفط', 'بترول', 'غاز', 'مصفى', 'اسمنت', 'كهرباء', 'ثروات'],
  trade: ['تجاره', 'تجاري', 'ميناء', 'موانئ', 'منفذ', 'سوق', 'اسواق', 'مطار', 'معبر'],
  nature: ['طبيعه', 'سياحه', 'معالم', 'اثار', 'اهوار', 'جبال', 'شلال', 'بحيره', 'قلعه', 'زقوره', 'تراث'],
};

export function getGovernorateDensity(gov: Governorate): number {
  if (gov.areaKm2 <= 0) return 0;
  return Math.round(gov.population / gov.areaKm2);
}

export function formatArabicNumber(value: number): string {
  return new Intl.NumberFormat('en-US').format(Math.round(value));
}

export function formatCompactPopulation(population: number): string {
  if (population >= 1_000_000) {
    const millions = (population / 1_000_000).toFixed(2).replace(/\.?0+$/, '');
    return `${millions} مليون نسمة`;
  }
  if (population >= 1_000) {
    const thousands = Math.round(population / 1_000);
    return `${formatArabicNumber(thousands)} ألف نسمة`;
  }
  return `${formatArabicNumber(population)} نسمة`;
}

export function getGovernorateVisualStyle(
  gov: Governorate,
  mode: ColorMode,
  isSelected: boolean,
  hasSelection: boolean
): PolygonVisualStyle {
  let fill = '#2A3932';
  let stroke = '#3FB7A2';
  let strokeWidth = 1.15;
  let opacity = hasSelection && !isSelected ? 0.34 : 0.96;

  if (mode === 'density') {
    const density = getGovernorateDensity(gov);
    if (density >= 500) {
      fill = '#5A3030';
      stroke = '#D9A441';
    } else if (density >= 180) {
      fill = '#5A4027';
      stroke = '#F59E0B';
    } else if (density >= 110) {
      fill = '#234A43';
      stroke = '#3FB7A2';
    } else if (density >= 60) {
      fill = '#29464B';
      stroke = '#78B9C7';
    } else {
      fill = '#26352E';
      stroke = '#475569';
    }
  } else if (mode === 'specialty') {
    const meta = DOMINANT_SPECIALTY_META[gov.dominantSpecialty];
    fill = meta.fill;
    stroke = meta.stroke;
  } else if (
    mode === 'agriculture' ||
    mode === 'industry' ||
    mode === 'trade' ||
    mode === 'nature'
  ) {
    const matches = gov.dominantSpecialty === mode;
    const meta = DOMINANT_SPECIALTY_META[mode];
    if (matches) {
      fill = meta.fill;
      stroke = meta.stroke;
      strokeWidth = 1.5;
      opacity = hasSelection && !isSelected ? 0.45 : 1;
    } else {
      fill = '#202B26';
      stroke = '#46554C';
      strokeWidth = 0.85;
      opacity = hasSelection && !isSelected ? 0.24 : 0.52;
    }
  }

  if (isSelected) {
    fill = mode === 'default' ? '#3B3020' : fill;
    stroke = '#D9A441';
    strokeWidth = 2.4;
    opacity = 1;
  }

  return { fill, stroke, strokeWidth, opacity };
}

export function getColorModeLegend(mode: ColorMode): LegendSwatch[] {
  if (mode === 'density') {
    return [
      { color: '#D9A441', label: '+500 نسمة/كم²' },
      { color: '#F59E0B', label: '180–499' },
      { color: '#3FB7A2', label: '110–179' },
      { color: '#78B9C7', label: '60–109' },
      { color: '#475569', label: '<60' },
    ];
  }
  if (mode === 'specialty') {
    return [
      { color: '#6BAA78', label: 'زراعة' },
      { color: '#C7774F', label: 'صناعة ونفط' },
      { color: '#3FB7A2', label: 'تجارة' },
      { color: '#78B9C7', label: 'سياحة وطبيعة' },
    ];
  }
  if (
    mode === 'agriculture' ||
    mode === 'industry' ||
    mode === 'trade' ||
    mode === 'nature'
  ) {
    const meta = DOMINANT_SPECIALTY_META[mode];
    return [
      { color: meta.color, label: `محافظات رائدة: ${meta.label}` },
      { color: '#46554C', label: 'باقي المحافظات' },
    ];
  }
  return [];
}

export function searchIraq(rawQuery: string, limit = 18): SearchResultItem[] {
  const q = normalizeArabic(rawQuery);
  if (!q) return [];

  const results: SearchResultItem[] = [];
  const seen = new Set<string>();

  const pushUnique = (item: SearchResultItem) => {
    if (seen.has(item.id) || results.length >= limit) return;
    seen.add(item.id);
    results.push(item);
  };

  // Detect if query directly names a specialty category
  const matchedCategories = new Set<SpecialtyCategoryKey>();
  for (const [key, aliases] of Object.entries(SPECIALTY_KEYWORD_ALIASES) as Array<
    [SpecialtyCategoryKey, string[]]
  >) {
    if (aliases.some((alias) => q.includes(alias) || alias.includes(q))) {
      matchedCategories.add(key);
    }
  }

  // 1. Governorate direct matches
  for (const gov of IRAQ_GOVERNORATE_LIST) {
    const normName = normalizeArabic(gov.name);
    const normEn = gov.nameEn.toLowerCase();
    const normCap = normalizeArabic(gov.capital);
    const normRegion = normalizeArabic(gov.region);

    if (
      normName.includes(q) ||
      normEn.includes(q) ||
      normCap.includes(q) ||
      normRegion.includes(q)
    ) {
      pushUnique({
        id: `gov:${gov.id}`,
        type: 'governorate',
        title: `محافظة ${gov.name}`,
        subtitle: `${gov.region} · ${formatCompactPopulation(gov.population)}`,
        govId: gov.id,
      });
    }
  }

  // 2. Districts (Aqdiyah)
  for (const gov of IRAQ_GOVERNORATE_LIST) {
    for (const district of gov.aqdiyah) {
      if (
        normalizeArabic(district.name).includes(q) ||
        normalizeArabic(district.summary).includes(q)
      ) {
        pushUnique({
          id: `dist:${gov.id}:${district.id}`,
          type: 'district',
          title: district.name,
          subtitle: `محافظة ${gov.name} · ${formatCompactPopulation(district.population)}`,
          govId: gov.id,
          districtId: district.id,
        });
      }
    }
  }

  // 3. Sub-districts (Nawahi)
  for (const gov of IRAQ_GOVERNORATE_LIST) {
    for (const district of gov.aqdiyah) {
      for (const sub of district.nawahi) {
        const matchSub =
          normalizeArabic(sub.name).includes(q) ||
          normalizeArabic(sub.summary).includes(q) ||
          sub.highlights.some((h) => normalizeArabic(h).includes(q));
        if (matchSub) {
          pushUnique({
            id: `sub:${gov.id}:${district.id}:${sub.id}`,
            type: 'subdistrict',
            title: sub.name,
            subtitle: `${district.name} · محافظة ${gov.name}`,
            govId: gov.id,
            districtId: district.id,
            subDistrictId: sub.id,
          });
        }
      }
    }
  }

  // 4. Specialties text & category alias matches
  for (const gov of IRAQ_GOVERNORATE_LIST) {
    for (const cat of SPECIALTY_CATEGORY_META) {
      const items = gov.specialties[cat.key];
      const textHit = items.find((item) => normalizeArabic(item).includes(q));
      const catHit = matchedCategories.has(cat.key);

      if (textHit) {
        pushUnique({
          id: `spec:${gov.id}:${cat.key}`,
          type: 'specialty',
          title: `${gov.name} — ${cat.label}`,
          subtitle: textHit,
          govId: gov.id,
          matchedSpecialty: cat.key,
        });
      } else if (catHit && results.length < limit) {
        const isDominant =
          cat.key === 'cuisine' || gov.dominantSpecialty === cat.key;
        if (isDominant) {
          pushUnique({
            id: `spec-cat:${gov.id}:${cat.key}`,
            type: 'specialty',
            title: `${gov.name} — ${cat.label}`,
            subtitle: items[0],
            govId: gov.id,
            matchedSpecialty: cat.key,
          });
        }
      }
    }
  }

  return results;
}

export interface FocusOptions {
  topInsetPx?: number;
  bottomInsetPx?: number;
  paddingRatio?: number;
  minScale?: number;
  maxScale?: number;
}

/**
 * Computes SVG <g> transform (translate + scale in viewBox units) to frame a region cleanly
 * within the unobstructed area between the floating TopBar and the BottomSheet.
 */
export function computeFocusTransform(
  bounds: GeoBounds | null,
  viewportWidth: number,
  viewportHeight: number,
  options: FocusOptions = {}
): CameraTransform {
  const safeW = Math.max(viewportWidth, 320);
  const safeH = Math.max(viewportHeight, 480);

  // Convert pixel insets into SVG viewBox proportions using SVG preserveAspectRatio="xMidYMid meet"
  const svgPixelScale = Math.min(
    safeW / MAP_VIEWBOX_WIDTH,
    safeH / MAP_VIEWBOX_HEIGHT
  );
  const renderedSvgH = MAP_VIEWBOX_HEIGHT * svgPixelScale;
  const svgOffsetTop = (safeH - renderedSvgH) / 2;

  const topInsetPx = options.topInsetPx ?? 148;
  const bottomInsetPx = options.bottomInsetPx ?? 96;

  const safeTopInSvg = Math.max(
    0,
    (topInsetPx - svgOffsetTop) / svgPixelScale
  );
  const safeBottomInSvg = Math.min(
    MAP_VIEWBOX_HEIGHT,
    (safeH - bottomInsetPx - svgOffsetTop) / svgPixelScale
  );

  const availH = Math.max(220, safeBottomInSvg - safeTopInSvg);
  const availW = MAP_VIEWBOX_WIDTH - 48;

  const targetBounds = bounds ?? IRAQ_OVERALL_BOUNDS;
  const paddingRatio = options.paddingRatio ?? (bounds ? 0.74 : 0.96);
  const minScale = options.minScale ?? 0.78;
  const maxScale = options.maxScale ?? (bounds ? 3.25 : 1.24);

  const scaleX = (availW * paddingRatio) / Math.max(targetBounds.width, 45);
  const scaleY = (availH * paddingRatio) / Math.max(targetBounds.height, 45);
  const scale = Math.min(maxScale, Math.max(minScale, Math.min(scaleX, scaleY)));

  const targetCenterX = MAP_VIEWBOX_WIDTH / 2;
  const targetCenterY = safeTopInSvg + availH / 2;

  const x = targetCenterX - targetBounds.cx * scale;
  const y = targetCenterY - targetBounds.cy * scale;

  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    scale: Number(scale.toFixed(3)),
  };
}

export function clampCameraTransform(
  transform: CameraTransform,
  minScale = 0.75,
  maxScale = 5
): CameraTransform {
  const scale = Math.min(maxScale, Math.max(minScale, transform.scale));
  const maxOffsetX = MAP_VIEWBOX_WIDTH * scale * 0.65;
  const maxOffsetY = MAP_VIEWBOX_HEIGHT * scale * 0.65;
  const x = Math.min(maxOffsetX, Math.max(-maxOffsetX, transform.x));
  const y = Math.min(maxOffsetY, Math.max(-maxOffsetY, transform.y));
  return {
    x: Number(x.toFixed(2)),
    y: Number(y.toFixed(2)),
    scale: Number(scale.toFixed(3)),
  };
}

export function selectGovernorateNav(govId: GovernorateId): NavigationState {
  return { govId, districtId: null, subDistrictId: null };
}

export function selectDistrictNav(
  govId: GovernorateId,
  districtId: string
): NavigationState {
  return { govId, districtId, subDistrictId: null };
}

export function selectSubDistrictNav(
  govId: GovernorateId,
  districtId: string,
  subDistrictId: string
): NavigationState {
  return { govId, districtId, subDistrictId };
}

export function stepBackNav(
  current: NavigationState,
  level: 'iraq' | 'governorate' | 'district'
): NavigationState {
  if (level === 'iraq') {
    return { govId: null, districtId: null, subDistrictId: null };
  }
  if (level === 'governorate') {
    return { govId: current.govId, districtId: null, subDistrictId: null };
  }
  return {
    govId: current.govId,
    districtId: current.districtId,
    subDistrictId: null,
  };
}

export function getResolvedSelection(nav: NavigationState) {
  const governorate = nav.govId ? IRAQ_DATA[nav.govId] ?? null : null;
  const district =
    governorate && nav.districtId
      ? governorate.aqdiyah.find((d) => d.id === nav.districtId) ?? null
      : null;
  const subDistrict =
    district && nav.subDistrictId
      ? district.nawahi.find((s) => s.id === nav.subDistrictId) ?? null
      : null;

  return { governorate, district, subDistrict };
}
