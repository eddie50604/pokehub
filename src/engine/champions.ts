// Champions number system → @smogon/calc inputs (brief §2).
// Champions: IV fixed 31, Lv fixed 50, "ability points" 0–32 per stat (total 66),
// where 1 point = +1 real stat. Verified equivalent to EV = min(points*8, 252).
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
