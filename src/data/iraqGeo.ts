import type { GeoBounds, GovernorateGeometry, GovernorateId } from '../types/iraq';

export const MAP_VIEWBOX_WIDTH = 800;
export const MAP_VIEWBOX_HEIGHT = 820;

// Equirectangular projection tuned to Iraq's central latitude (~33.2°N)
const LON_MIN = 38.45;
const LON_MAX = 48.95;
const LAT_MAX = 37.75;
const LAT_MIN = 28.75;
const COS_MID_LAT = 0.8368;

const GEO_SPAN_X = (LON_MAX - LON_MIN) * COS_MID_LAT;
const GEO_SPAN_Y = LAT_MAX - LAT_MIN;
const PADDING = 26;
const SCALE = Math.min(
  (MAP_VIEWBOX_WIDTH - PADDING * 2) / GEO_SPAN_X,
  (MAP_VIEWBOX_HEIGHT - PADDING * 2) / GEO_SPAN_Y
);

const OFFSET_X = (MAP_VIEWBOX_WIDTH - GEO_SPAN_X * SCALE) / 2;
const OFFSET_Y = (MAP_VIEWBOX_HEIGHT - GEO_SPAN_Y * SCALE) / 2;

export function projectCoord(lon: number, lat: number): [number, number] {
  const x = OFFSET_X + (lon - LON_MIN) * COS_MID_LAT * SCALE;
  const y = OFFSET_Y + (LAT_MAX - lat) * SCALE;
  return [Number(x.toFixed(1)), Number(y.toFixed(1))];
}

// Shared topological vertices guaranteeing zero gaps or overlaps between governorates
const V = {
  // International boundaries
  T_SY_TR: [42.36, 37.1],
  D_TR_1: [42.85, 37.33],
  D_TR_2: [43.45, 37.37],
  DE_TR: [44.15, 37.24],
  E_TR_IR: [44.78, 37.15],
  ES_IR: [45.05, 36.45],
  S_IR_1: [45.55, 36.12],
  S_IR_2: [46.18, 35.8],
  S_IR_3: [46.3, 35.25],
  SD_IR: [45.75, 34.72],
  DIY_IR_1: [45.6, 34.25],
  DIY_IR_2: [45.78, 33.7],
  DW_IR: [45.95, 33.25],
  WAS_IR_1: [46.28, 32.92],
  WM_IR: [46.78, 32.55],
  MAY_IR_1: [47.38, 32.15],
  MAY_IR_2: [47.82, 31.65],
  MB_IR: [47.72, 31.05],
  BAS_IR_1: [47.98, 30.52],
  BAS_IR_2: [48.18, 30.25],
  FAW_TIP: [48.58, 29.92],
  BAS_KW_1: [48.02, 29.96],
  BAS_KW_2: [47.7, 30.08],
  BAS_KW_3: [47.08, 29.55],
  B_KW_SA: [46.55, 29.1],
  MUT_SA_1: [45.45, 29.18],
  NM_SA: [44.1, 29.88],
  AN_SA: [42.82, 30.82],
  A_SA_JO: [41.8, 31.42],
  A_SA_JO2: [40.35, 31.95],
  A_JO_SA: [39.2, 32.15],
  A_JO_SY: [38.79, 33.37],
  ANB_SY_1: [40.1, 34.05],
  ANB_SY_2: [41.0, 34.5],
  AN_NI_SY: [41.22, 35.22],
  NIN_SY_1: [41.28, 36.15],
  NIN_SY_2: [41.88, 36.78],

  // Internal shared junctions & tri-points
  DE_1: [44.08, 36.95],
  DEN: [43.82, 36.74],
  DN_1: [43.3, 36.72],
  DN_2: [42.78, 36.85],

  ES_1: [44.82, 36.12],
  ESK: [44.62, 35.82],
  EK_1: [44.12, 35.75],
  EKN: [43.55, 35.8],
  EN_1: [43.58, 36.28],

  SD_1: [45.32, 34.62],
  SDS: [44.92, 34.68],
  SSK: [44.75, 34.98],
  SK_1: [44.72, 35.42],

  NKS: [43.42, 35.52],
  NS_1: [42.85, 35.38],
  NSA: [42.18, 35.25],
  NA_1: [41.65, 35.24],

  KS_1: [44.22, 34.92],
  KS_2: [43.68, 35.15],

  SDY_1: [44.78, 34.22],
  SDB: [44.58, 33.76],
  SB_1: [44.22, 33.68],
  SBA: [43.92, 33.68],
  SA_1: [43.35, 34.08],
  SA_2: [42.75, 34.65],

  DW_1: [45.35, 33.22],
  DWB: [44.86, 33.18],
  DB_1: [44.74, 33.48],

  BWB: [44.72, 32.95],
  BB_1: [44.32, 32.94],
  BBA: [43.98, 33.04],
  BA_1: [43.9, 33.36],

  ABK: [43.95, 32.84],
  AK_1: [43.4, 32.78],
  AKN: [43.1, 32.3],
  AN_1: [42.98, 31.55],

  BWQ: [45.05, 32.35],
  BQ_1: [44.78, 32.18],
  BQN: [44.45, 32.16],
  BNK: [44.22, 32.26],
  BK_1: [44.18, 32.58],
  KN_1: [43.68, 32.22],

  NQ_1: [44.52, 31.82],
  NQM: [44.58, 31.46],
  NM_1: [44.35, 30.72],

  WQD: [45.75, 32.02],
  QD_1: [45.65, 31.62],
  QDM: [45.32, 31.42],
  QM_1: [44.92, 31.44],

  WM_1: [46.48, 32.22],
  WMD: [46.22, 31.98],

  MB_1: [47.28, 31.12],
  MBD: [46.88, 31.22],
  MD_1: [46.55, 31.62],

  DB_S1: [46.82, 30.86],
  DBM: [46.52, 30.65],
  DM_1: [45.95, 30.95],
  MB_S1: [46.55, 29.85],
} as const;

type VertexKey = keyof typeof V;

interface RawGovSpec {
  id: GovernorateId;
  ring: VertexKey[];
  labelCoord: [number, number];
  labelSize: number;
}

const RAW_GOVERNORATES: RawGovSpec[] = [
  {
    id: 'duhok',
    ring: ['T_SY_TR', 'D_TR_1', 'D_TR_2', 'DE_TR', 'DE_1', 'DEN', 'DN_1', 'DN_2'],
    labelCoord: [43.25, 37.05],
    labelSize: 12,
  },
  {
    id: 'erbil',
    ring: ['DE_TR', 'E_TR_IR', 'ES_IR', 'ES_1', 'ESK', 'EK_1', 'EKN', 'EN_1', 'DEN', 'DE_1'],
    labelCoord: [44.28, 36.42],
    labelSize: 13,
  },
  {
    id: 'sulaymaniyah',
    ring: ['ES_IR', 'S_IR_1', 'S_IR_2', 'S_IR_3', 'SD_IR', 'SD_1', 'SDS', 'SSK', 'SK_1', 'ESK', 'ES_1'],
    labelCoord: [45.45, 35.48],
    labelSize: 12.5,
  },
  {
    id: 'nineveh',
    ring: [
      'T_SY_TR',
      'DN_2',
      'DN_1',
      'DEN',
      'EN_1',
      'EKN',
      'NKS',
      'NS_1',
      'NSA',
      'NA_1',
      'AN_NI_SY',
      'NIN_SY_1',
      'NIN_SY_2',
    ],
    labelCoord: [42.48, 36.12],
    labelSize: 14,
  },
  {
    id: 'kirkuk',
    ring: ['EKN', 'EK_1', 'ESK', 'SK_1', 'SSK', 'KS_1', 'KS_2', 'NKS'],
    labelCoord: [44.22, 35.38],
    labelSize: 12,
  },
  {
    id: 'saladin',
    ring: [
      'NSA',
      'NS_1',
      'NKS',
      'KS_2',
      'KS_1',
      'SSK',
      'SDS',
      'SDY_1',
      'SDB',
      'SB_1',
      'SBA',
      'SA_1',
      'SA_2',
    ],
    labelCoord: [43.78, 34.48],
    labelSize: 13,
  },
  {
    id: 'diyala',
    ring: ['SDS', 'SD_1', 'SD_IR', 'DIY_IR_1', 'DIY_IR_2', 'DW_IR', 'DW_1', 'DWB', 'DB_1', 'SDB', 'SDY_1'],
    labelCoord: [45.28, 33.92],
    labelSize: 13,
  },
  {
    id: 'anbar',
    ring: [
      'A_JO_SY',
      'ANB_SY_1',
      'ANB_SY_2',
      'AN_NI_SY',
      'NA_1',
      'NSA',
      'SA_2',
      'SA_1',
      'SBA',
      'BA_1',
      'BBA',
      'ABK',
      'AK_1',
      'AKN',
      'AN_1',
      'AN_SA',
      'A_SA_JO',
      'A_SA_JO2',
      'A_JO_SA',
    ],
    labelCoord: [41.45, 33.28],
    labelSize: 16,
  },
  {
    id: 'baghdad',
    ring: ['SBA', 'SB_1', 'SDB', 'DB_1', 'DWB', 'BWB', 'BB_1', 'BBA', 'BA_1'],
    labelCoord: [44.36, 33.34],
    labelSize: 12,
  },
  {
    id: 'babil',
    ring: ['BBA', 'BB_1', 'BWB', 'BWQ', 'BQ_1', 'BQN', 'BNK', 'BK_1', 'ABK'],
    labelCoord: [44.52, 32.55],
    labelSize: 11.5,
  },
  {
    id: 'karbala',
    ring: ['ABK', 'BK_1', 'BNK', 'KN_1', 'AKN', 'AK_1'],
    labelCoord: [43.75, 32.54],
    labelSize: 11,
  },
  {
    id: 'najaf',
    ring: ['AKN', 'KN_1', 'BNK', 'BQN', 'NQ_1', 'NQM', 'NM_1', 'NM_SA', 'AN_SA', 'AN_1'],
    labelCoord: [43.82, 31.32],
    labelSize: 14,
  },
  {
    id: 'qadisiyyah',
    ring: ['BQN', 'BQ_1', 'BWQ', 'WQD', 'QD_1', 'QDM', 'QM_1', 'NQM', 'NQ_1'],
    labelCoord: [45.06, 31.82],
    labelSize: 11.5,
  },
  {
    id: 'wasit',
    ring: ['DWB', 'DW_1', 'DW_IR', 'WAS_IR_1', 'WM_IR', 'WM_1', 'WMD', 'WQD', 'BWQ', 'BWB'],
    labelCoord: [45.65, 32.62],
    labelSize: 13,
  },
  {
    id: 'maysan',
    ring: ['WM_IR', 'MAY_IR_1', 'MAY_IR_2', 'MB_IR', 'MB_1', 'MBD', 'MD_1', 'WMD', 'WM_1'],
    labelCoord: [47.06, 31.82],
    labelSize: 13,
  },
  {
    id: 'dhiqar',
    ring: ['WQD', 'WMD', 'MD_1', 'MBD', 'DB_S1', 'DBM', 'DM_1', 'QDM', 'QD_1'],
    labelCoord: [46.18, 31.32],
    labelSize: 12.5,
  },
  {
    id: 'muthanna',
    ring: ['NQM', 'QM_1', 'QDM', 'DM_1', 'DBM', 'MB_S1', 'B_KW_SA', 'MUT_SA_1', 'NM_SA', 'NM_1'],
    labelCoord: [45.38, 30.25],
    labelSize: 14.5,
  },
  {
    id: 'basra',
    ring: [
      'MBD',
      'MB_1',
      'MB_IR',
      'BAS_IR_1',
      'BAS_IR_2',
      'FAW_TIP',
      'BAS_KW_1',
      'BAS_KW_2',
      'BAS_KW_3',
      'B_KW_SA',
      'MB_S1',
      'DBM',
      'DB_S1',
    ],
    labelCoord: [47.38, 30.42],
    labelSize: 13.5,
  },
];

function buildPolygonGeometry(spec: RawGovSpec): GovernorateGeometry {
  const projectedPoints = spec.ring.map((key) => {
    const [lon, lat] = V[key];
    return projectCoord(lon, lat);
  });

  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;

  for (const [x, y] of projectedPoints) {
    if (x < minX) minX = x;
    if (y < minY) minY = y;
    if (x > maxX) maxX = x;
    if (y > maxY) maxY = y;
  }

  const path =
    projectedPoints
      .map(([x, y], index) => `${index === 0 ? 'M' : 'L'} ${x} ${y}`)
      .join(' ') + ' Z';

  const [labelX, labelY] = projectCoord(spec.labelCoord[0], spec.labelCoord[1]);

  const bounds: GeoBounds = {
    minX,
    minY,
    maxX,
    maxY,
    width: Number((maxX - minX).toFixed(1)),
    height: Number((maxY - minY).toFixed(1)),
    cx: Number(((minX + maxX) / 2).toFixed(1)),
    cy: Number(((minY + maxY) / 2).toFixed(1)),
  };

  return {
    id: spec.id,
    path,
    bounds,
    labelX,
    labelY,
    labelSize: spec.labelSize,
  };
}

export const GOVERNORATE_GEOMETRIES: Record<GovernorateId, GovernorateGeometry> =
  RAW_GOVERNORATES.reduce(
    (acc, spec) => {
      acc[spec.id] = buildPolygonGeometry(spec);
      return acc;
    },
    {} as Record<GovernorateId, GovernorateGeometry>
  );

export const GOVERNORATE_GEOMETRY_LIST: GovernorateGeometry[] = RAW_GOVERNORATES.map(
  (spec) => GOVERNORATE_GEOMETRIES[spec.id]
);

function buildRiverPath(coords: Array<[number, number]>): string {
  const pts = coords.map(([lon, lat]) => projectCoord(lon, lat));
  if (pts.length < 2) return '';
  let d = `M ${pts[0][0]} ${pts[0][1]}`;
  for (let i = 1; i < pts.length - 1; i++) {
    const midX = Number(((pts[i][0] + pts[i + 1][0]) / 2).toFixed(1));
    const midY = Number(((pts[i][1] + pts[i + 1][1]) / 2).toFixed(1));
    d += ` Q ${pts[i][0]} ${pts[i][1]} ${midX} ${midY}`;
  }
  const last = pts[pts.length - 1];
  d += ` L ${last[0]} ${last[1]}`;
  return d;
}

// Stylized Tigris (دجلة), Euphrates (الفرات), and Shatt al-Arab (شط العرب)
export const IRAQ_RIVERS = {
  tigris: buildRiverPath([
    [42.36, 37.1],
    [42.75, 36.82],
    [43.13, 36.34],
    [43.25, 35.58],
    [43.55, 34.92],
    [43.68, 34.61],
    [43.88, 34.2],
    [44.37, 33.32],
    [44.95, 32.95],
    [45.82, 32.51],
    [46.68, 32.15],
    [47.15, 31.83],
    [47.43, 31.01],
  ]),
  euphrates: buildRiverPath([
    [41.0, 34.48],
    [41.96, 34.46],
    [42.4, 34.12],
    [42.83, 33.64],
    [43.3, 33.42],
    [43.78, 33.35],
    [44.28, 32.78],
    [44.42, 32.47],
    [44.38, 32.02],
    [44.92, 31.78],
    [45.28, 31.32],
    [46.26, 31.05],
    [47.0, 30.97],
    [47.43, 31.01],
  ]),
  shattAlArab: buildRiverPath([
    [47.43, 31.01],
    [47.78, 30.55],
    [48.12, 30.25],
    [48.47, 29.97],
  ]),
};

export const IRAQ_OVERALL_BOUNDS: GeoBounds = (() => {
  let minX = Infinity;
  let minY = Infinity;
  let maxX = -Infinity;
  let maxY = -Infinity;
  for (const g of GOVERNORATE_GEOMETRY_LIST) {
    if (g.bounds.minX < minX) minX = g.bounds.minX;
    if (g.bounds.minY < minY) minY = g.bounds.minY;
    if (g.bounds.maxX > maxX) maxX = g.bounds.maxX;
    if (g.bounds.maxY > maxY) maxY = g.bounds.maxY;
  }
  return {
    minX,
    minY,
    maxX,
    maxY,
    width: Number((maxX - minX).toFixed(1)),
    height: Number((maxY - minY).toFixed(1)),
    cx: Number(((minX + maxX) / 2).toFixed(1)),
    cy: Number(((minY + maxY) / 2).toFixed(1)),
  };
})();
