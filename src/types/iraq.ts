export type GovernorateId =
  | 'duhok'
  | 'erbil'
  | 'sulaymaniyah'
  | 'nineveh'
  | 'kirkuk'
  | 'saladin'
  | 'diyala'
  | 'anbar'
  | 'baghdad'
  | 'babil'
  | 'karbala'
  | 'najaf'
  | 'qadisiyyah'
  | 'wasit'
  | 'maysan'
  | 'dhiqar'
  | 'muthanna'
  | 'basra';

export type SpecialtyCategoryKey =
  | 'cuisine'
  | 'agriculture'
  | 'industry'
  | 'trade'
  | 'nature';

export type DominantSpecialty = 'agriculture' | 'industry' | 'trade' | 'nature';

export type ColorMode =
  | 'default'
  | 'density'
  | 'specialty'
  | 'agriculture'
  | 'industry'
  | 'trade'
  | 'nature';

export type SheetSnap = 'collapsed' | 'half' | 'full';

export interface SubDistrict {
  id: string;
  name: string;
  population: number;
  summary: string;
  highlights: string[];
}

export interface District {
  id: string;
  name: string;
  population: number;
  centerLabel?: string;
  summary: string;
  nawahi: SubDistrict[];
}

export interface GovernorateSpecialties {
  cuisine: string[];
  agriculture: string[];
  industry: string[];
  trade: string[];
  nature: string[];
}

export interface Governorate {
  id: GovernorateId;
  name: string;
  nameEn: string;
  capital: string;
  region: 'شمال العراق' | 'وسط العراق' | 'غرب العراق' | 'الفرات الأوسط' | 'جنوب العراق';
  population: number;
  areaKm2: number;
  dominantSpecialty: DominantSpecialty;
  tagline: string;
  specialties: GovernorateSpecialties;
  aqdiyah: District[];
}

export interface GeoBounds {
  minX: number;
  minY: number;
  maxX: number;
  maxY: number;
  width: number;
  height: number;
  cx: number;
  cy: number;
}

export interface GovernorateGeometry {
  id: GovernorateId;
  path: string;
  bounds: GeoBounds;
  labelX: number;
  labelY: number;
  labelSize: number;
}

export interface NavigationState {
  govId: GovernorateId | null;
  districtId: string | null;
  subDistrictId: string | null;
}

export type SearchResultType = 'governorate' | 'district' | 'subdistrict' | 'specialty';

export interface SearchResultItem {
  id: string;
  type: SearchResultType;
  title: string;
  subtitle: string;
  govId: GovernorateId;
  districtId?: string;
  subDistrictId?: string;
  matchedSpecialty?: SpecialtyCategoryKey;
}
