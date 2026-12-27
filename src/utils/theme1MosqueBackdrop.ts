export const THEME_1_REDESIGNED_MOSQUE_IDS = [
  'midnight',
  'fajr',
  'dhuhr',
  'asr',
  'maghrib',
  'emerald',
  'obsidian',
  'ramadan',
  'eid_fitr',
  'eid_adha',
] as const;

export type Theme1RedesignedMosqueId = (typeof THEME_1_REDESIGNED_MOSQUE_IDS)[number];

export const THEME_1_REDESIGNED_MOSQUE_ID_SET: ReadonlySet<string> = new Set<string>(
  THEME_1_REDESIGNED_MOSQUE_IDS
);

/**
 * Strictly returns true ONLY for the 10 redesigned SVG-mosque backgrounds in Theme-1.
 * Explicitly excludes Classic Dust ('classic'), Gold Dust ('gold-dust'),
 * Theme-2 (including 'electric_purple' and all Apple TV themes), and Theme-3.
 */
export function isTheme1RedesignedMosque(themeId?: string | null): boolean {
  return typeof themeId === 'string' && THEME_1_REDESIGNED_MOSQUE_ID_SET.has(themeId);
}

export interface SkyStarSpec {
  x: number;
  y: number;
  r: number;
  op: number;
  glint: boolean;
}

export interface CypressTreeSpec {
  cx: number;
  baseY: number;
  height: number;
  halfWidth: number;
  shade: 'front' | 'back';
}

export interface LanternSpec {
  cx: number;
  topY: number;
  drop: number;
  scale: number;
}

/**
 * Deterministic multi-tiered starfield positioned strictly in the open sky
 * above the distant horizon hills (y <= 505) for serene night composition.
 */
export const THEME_1_SKY_STARS: readonly SkyStarSpec[] = Array.from({ length: 84 }, (_, i) => {
  const x = Math.round(((i * 211.3 + 53) % 1860) + 30);
  const y = Math.round(((i * 73.9 + 21) % 472) + 18);
  const glint = i % 13 === 0 && y < 340;
  const r = glint ? 2.1 : i % 5 === 0 ? 1.65 : i % 2 === 0 ? 1.15 : 0.8;
  const op = glint ? 0.94 : i % 4 === 0 ? 0.8 : i % 2 === 0 ? 0.56 : 0.34;
  return { x, y, r, op, glint };
});

/**
 * Symmetrical Mughal garden cypress silhouettes framing the far left and right edges.
 * Uses each theme's existing foliageColor & trunkColor without encroaching on the mosque.
 */
export const THEME_1_CYPRESS_TREES: readonly CypressTreeSpec[] = [
  // Left garden cluster
  { cx: 48, baseY: 855, height: 225, halfWidth: 26, shade: 'front' },
  { cx: 102, baseY: 836, height: 185, halfWidth: 21, shade: 'back' },
  { cx: 148, baseY: 846, height: 245, halfWidth: 25, shade: 'front' },
  { cx: 198, baseY: 824, height: 162, halfWidth: 18, shade: 'back' },
  { cx: 244, baseY: 814, height: 132, halfWidth: 15, shade: 'back' },
  // Right garden cluster (mirror)
  { cx: 1676, baseY: 814, height: 132, halfWidth: 15, shade: 'back' },
  { cx: 1722, baseY: 824, height: 162, halfWidth: 18, shade: 'back' },
  { cx: 1772, baseY: 846, height: 245, halfWidth: 25, shade: 'front' },
  { cx: 1818, baseY: 836, height: 185, halfWidth: 21, shade: 'back' },
  { cx: 1872, baseY: 855, height: 225, halfWidth: 26, shade: 'front' },
];

/**
 * Delicate hanging brass fanoos lanterns used ONLY on the 'ramadan' theme
 * (matching its subtitle: "Crescent Moon Courtyard & Hanging Brass Lanterns").
 */
export const RAMADAN_HANGING_LANTERNS: readonly LanternSpec[] = [
  { cx: 196, topY: 0, drop: 112, scale: 0.92 },
  { cx: 292, topY: 0, drop: 82, scale: 0.74 },
  { cx: 1628, topY: 0, drop: 82, scale: 0.74 },
  { cx: 1724, topY: 0, drop: 112, scale: 0.92 },
];

/**
 * Builds a graceful pointed Islamic ogee arch path (baseY -> springY -> apexY).
 */
export function buildPointedArchPath(
  cx: number,
  halfWidth: number,
  baseY: number,
  springY: number,
  apexY: number
): string {
  const left = cx - halfWidth;
  const right = cx + halfWidth;
  const ctrlY = springY - (springY - apexY) * 0.56;
  const shoulderOffset = halfWidth * 0.42;
  return [
    `M ${left} ${baseY}`,
    `L ${left} ${springY}`,
    `C ${left} ${ctrlY}, ${cx - shoulderOffset} ${apexY + (springY - apexY) * 0.2}, ${cx} ${apexY}`,
    `C ${cx + shoulderOffset} ${apexY + (springY - apexY) * 0.2}, ${right} ${ctrlY}, ${right} ${springY}`,
    `L ${right} ${baseY}`,
    'Z',
  ].join(' ');
}

/**
 * Builds an authentic Mughal / Islamic bulbous lotus dome silhouette
 * resting flush at baseY and tapering into a poised ogee peak at apexY.
 */
export function buildBulbousDomePath(
  cx: number,
  baseHalfWidth: number,
  bulgeHalfWidth: number,
  baseY: number,
  apexY: number
): string {
  const h = baseY - apexY;
  const bulgeY = baseY - h * 0.34;
  const shoulderY = baseY - h * 0.74;
  return [
    `M ${cx - baseHalfWidth} ${baseY}`,
    `C ${cx - bulgeHalfWidth} ${baseY - h * 0.14}, ${cx - bulgeHalfWidth} ${bulgeY}, ${cx - bulgeHalfWidth * 0.72} ${shoulderY}`,
    `C ${cx - bulgeHalfWidth * 0.42} ${apexY + h * 0.12}, ${cx - baseHalfWidth * 0.1} ${apexY + h * 0.05}, ${cx} ${apexY}`,
    `C ${cx + baseHalfWidth * 0.1} ${apexY + h * 0.05}, ${cx + bulgeHalfWidth * 0.42} ${apexY + h * 0.12}, ${cx + bulgeHalfWidth * 0.72} ${shoulderY}`,
    `C ${cx + bulgeHalfWidth} ${bulgeY}, ${cx + bulgeHalfWidth} ${baseY - h * 0.14}, ${cx + baseHalfWidth} ${baseY}`,
    'Z',
  ].join(' ');
}

/**
 * Builds a tapered cypress tree canopy silhouette grounded cleanly above its trunk.
 */
export function buildCypressPath(
  cx: number,
  baseY: number,
  height: number,
  halfWidth: number
): string {
  const trunkTopY = baseY - Math.round(height * 0.12);
  const apexY = baseY - height;
  const midY = baseY - height * 0.42;
  const upperY = baseY - height * 0.76;
  return [
    `M ${cx} ${apexY}`,
    `C ${cx + halfWidth * 0.36} ${upperY}, ${cx + halfWidth} ${midY}, ${cx + halfWidth * 0.86} ${trunkTopY}`,
    `Q ${cx} ${trunkTopY + 12} ${cx - halfWidth * 0.86} ${trunkTopY}`,
    `C ${cx - halfWidth} ${midY}, ${cx - halfWidth * 0.36} ${upperY}, ${cx} ${apexY}`,
    'Z',
  ].join(' ');
}

export const THEME_1_MOSQUE_GEOMETRY = {
  terraceTopY: 768,
  mosqueBaseY: 774,
  groundStartY: 778,
  centralDome: { cx: 960, baseHalfWidth: 122, bulgeHalfWidth: 138, baseY: 478, apexY: 292 },
  flankingDomes: [
    { cx: 748, baseHalfWidth: 58, bulgeHalfWidth: 66, baseY: 518, apexY: 430 },
    { cx: 1172, baseHalfWidth: 58, bulgeHalfWidth: 66, baseY: 518, apexY: 430 },
  ],
  wingPavilionDomes: [
    { cx: 474, baseHalfWidth: 32, bulgeHalfWidth: 37, baseY: 612, apexY: 564 },
    { cx: 1446, baseHalfWidth: 32, bulgeHalfWidth: 37, baseY: 612, apexY: 564 },
  ],
  outerMinarets: [318, 1602] as readonly number[],
  innerMinarets: [626, 1294] as readonly number[],
  wingArchCentersLeft: [384, 444, 504, 564] as readonly number[],
  wingArchCentersRight: [1356, 1416, 1476, 1536] as readonly number[],
  sanctuaryBayCentersLeft: [704, 794] as readonly number[],
  sanctuaryBayCentersRight: [1126, 1216] as readonly number[],
  drumClerestoryCenters: [876, 904, 932, 960, 988, 1016, 1044] as readonly number[],
} as const;
