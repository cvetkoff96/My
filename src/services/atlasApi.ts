import type { CardType, GameRegion } from '../types/fga';

export interface AtlasBasicServant {
  id: number;
  collectionNo: number;
  name: string;
  className: string;
  rarity: number;
  face: string;
}

export interface AtlasBasicEquip {
  id: number;
  collectionNo: number;
  name: string;
  rarity: number;
  face: string;
}

export interface AtlasServantDetail {
  id: number;
  name: string;
  className: string;
  face: string;
  cardType: CardType;
  skills: [string, string, string];
  needsTarget: [boolean, boolean, boolean];
}

const servantCache = new Map<string, AtlasBasicServant[]>();
const equipCache = new Map<string, AtlasBasicEquip[]>();
const detailCache = new Map<string, AtlasServantDetail>();

function normalizeRegion(region: GameRegion): 'NA' | 'JP' | 'TW' | 'KR' | 'CN' {
  return region;
}

function mapNiceCardType(rawCard?: string): CardType {
  const lower = (rawCard ?? '').toLowerCase();
  if (lower === 'arts') return 'Arts';
  if (lower === 'buster') return 'Buster';
  if (lower === 'quick') return 'Quick';
  return 'Buster';
}

export async function fetchAtlasServants(
  region: GameRegion = 'NA'
): Promise<AtlasBasicServant[]> {
  const reg = normalizeRegion(region);
  if (servantCache.has(reg)) {
    return servantCache.get(reg)!;
  }

  const url = `https://api.atlasacademy.io/export/${reg}/basic_servant.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Atlas API error: ${res.status}`);
  }
  const data = (await res.json()) as AtlasBasicServant[];
  const filtered = data
    .filter((s) => s && s.id && s.name && s.collectionNo > 0)
    .sort((a, b) => b.rarity - a.rarity || b.collectionNo - a.collectionNo);

  servantCache.set(reg, filtered);
  return filtered;
}

export async function fetchAtlasEquips(
  region: GameRegion = 'NA'
): Promise<AtlasBasicEquip[]> {
  const reg = normalizeRegion(region);
  if (equipCache.has(reg)) {
    return equipCache.get(reg)!;
  }

  const url = `https://api.atlasacademy.io/export/${reg}/basic_equip.json`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Atlas API error: ${res.status}`);
  }
  const data = (await res.json()) as AtlasBasicEquip[];
  const filtered = data
    .filter((e) => e && e.id && e.name && e.collectionNo > 0)
    .sort((a, b) => b.rarity - a.rarity || b.collectionNo - a.collectionNo);

  equipCache.set(reg, filtered);
  return filtered;
}

interface RawSkill {
  num?: number;
  name?: string;
  functions?: Array<{
    funcTargetType?: string;
  }>;
}

interface RawNiceServant {
  id: number;
  name: string;
  className: string;
  extraAssets?: {
    faces?: {
      ascension?: Record<string, string>;
    };
  };
  skills?: RawSkill[];
  noblePhantasms?: Array<{
    card?: string;
  }>;
}

export async function fetchAtlasServantDetail(
  id: number,
  region: GameRegion = 'NA',
  fallbackFace?: string
): Promise<AtlasServantDetail> {
  const reg = normalizeRegion(region);
  const key = `${reg}:${id}`;
  if (detailCache.has(key)) {
    return detailCache.get(key)!;
  }

  const url = `https://api.atlasacademy.io/nice/${reg}/servant/${id}?lore=false`;
  const res = await fetch(url);
  if (!res.ok) {
    throw new Error(`Atlas detail error: ${res.status}`);
  }
  const raw = (await res.json()) as RawNiceServant;

  // Group skills by num (1, 2, 3), preferring the latest upgrade (highest array index per num)
  const byNum: Record<number, RawSkill> = {};
  for (const s of raw.skills ?? []) {
    if (s.num && [1, 2, 3].includes(s.num)) {
      byNum[s.num] = s;
    }
  }

  const skills: [string, string, string] = [
    byNum[1]?.name ?? 'Навык 1',
    byNum[2]?.name ?? 'Навык 2',
    byNum[3]?.name ?? 'Навык 3',
  ];

  const isSingleAllyTargeted = (skill?: RawSkill) =>
    (skill?.functions ?? []).some(
      (f) => f.funcTargetType === 'ptOne' || f.funcTargetType === 'ptOneOther'
    );

  const needsTarget: [boolean, boolean, boolean] = [
    isSingleAllyTargeted(byNum[1]),
    isSingleAllyTargeted(byNum[2]),
    isSingleAllyTargeted(byNum[3]),
  ];

  const faceFromNice =
    raw.extraAssets?.faces?.ascension?.['2'] ??
    raw.extraAssets?.faces?.ascension?.['1'] ??
    fallbackFace ??
    '';

  const detail: AtlasServantDetail = {
    id: raw.id,
    name: raw.name,
    className: raw.className,
    face: faceFromNice,
    cardType: mapNiceCardType(raw.noblePhantasms?.[0]?.card),
    skills,
    needsTarget,
  };

  detailCache.set(key, detail);
  return detail;
}
