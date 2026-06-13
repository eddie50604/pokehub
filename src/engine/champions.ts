// Champions number system → @smogon/calc inputs (brief §2).
// Champions: IV fixed 31, Lv fixed 50, "ability points" 0–32 per stat (total 66),
// where 1 point = +1 real stat. Verified equivalent to EV = min(points*8, 252).
import { calcStat } from '@smogon/calc';
import type { StatsTable } from '@smogon/calc';

export type StatKey = keyof StatsTable; // hp | atk | def | spa | spd | spe
export const STAT_KEYS: StatKey[] = ['hp', 'atk', 'def', 'spa', 'spd', 'spe'];

/** Champions caps: 32 per stat, 66 total. */
export const CHAMP_POINT_CAP = 32;
export const CHAMP_POINT_TOTAL = 66;

/** One ability point maps to 8 EVs, clamped at the 252 EV ceiling. */
export const pointsToEv = (points: number) => Math.min(points * 8, 252);

export interface ChampToCalcInput {
  level: 50;
  nature: string;
  ivs: StatsTable;
  evs: Partial<StatsTable>;
}

/**
 * Convert a Champions point spread + nature into the EV/IV/level shape that
 * @smogon/calc's Pokemon constructor expects. IVs are pinned to 31, level to 50.
 */
export function champToCalc(
  points: Partial<StatsTable>,
  nature: string
): ChampToCalcInput {
  const evs: Partial<StatsTable> = {};
  for (const k of STAT_KEYS) {
    evs[k] = pointsToEv(points[k] ?? 0);
  }
  return {
    level: 50,
    nature,
    ivs: { hp: 31, atk: 31, def: 31, spa: 31, spd: 31, spe: 31 },
    evs,
  };
}

/** Running total of spent points, for the 66-point budget bar. */
export const pointsSpent = (points: Partial<StatsTable>): number =>
  STAT_KEYS.reduce((sum, k) => sum + (points[k] ?? 0), 0);

/** Clamp a single stat's points to the 0–32 range. */
export const clampPoint = (n: number): number =>
  Math.max(0, Math.min(CHAMP_POINT_CAP, Math.floor(n || 0)));

/**
 * Real stat value for a Champions spread (IV 31, Lv 50). Mirrors what the damage
 * engine sees, so the editor shows the exact number used in calcs.
 */
export function champRealStat(
  base: number,
  stat: StatKey,
  points: number,
  nature: string
): number {
  // Nature only affects non-HP stats; calcStat ignores it for HP.
  return calcStat(9, stat, base, 31, pointsToEv(points), 50, nature);
}

/** Real stat from a raw EV value (legacy mode), IV 31 / Lv 50. */
export function realStatEv(
  base: number,
  stat: StatKey,
  ev: number,
  nature: string
): number {
  return calcStat(9, stat, base, 31, Math.min(Math.max(ev, 0), 252), 50, nature);
}
