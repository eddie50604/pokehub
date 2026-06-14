// Damage / guaranteed-KO wrapper around @smogon/calc (brief §3.3).
import { calculate, Generations, Pokemon, Move, Field } from '@smogon/calc';
import { champToCalc } from './champions';
import type { StatsTable } from '@smogon/calc';

export type Weather = 'Sand' | 'Sun' | 'Rain' | 'Snow';
export type Terrain = 'Electric' | 'Grassy' | 'Psychic' | 'Misty';

export interface FieldOptions {
  gameType?: 'Singles' | 'Doubles';
  weather?: Weather;
  terrain?: Terrain;
  /** Defender-side screens. */
  reflect?: boolean;
  lightScreen?: boolean;
  auroraVeil?: boolean;
}

/** Build a @smogon/calc Field from simple toggles (screens on the defender side). */
export function buildField(o: FieldOptions = {}): Field {
  return new Field({
    gameType: o.gameType ?? 'Singles',
    weather: o.weather,
    terrain: o.terrain,
    defenderSide: {
      isReflect: !!o.reflect,
      isLightScreen: !!o.lightScreen,
      isAuroraVeil: !!o.auroraVeil,
    },
  } as ConstructorParameters<typeof Field>[0]);
}

export const GEN = Generations.get(9);

export interface ChampMon {
  species: string;
  nature: string;
  points: Partial<StatsTable>;
  ability?: string;
  item?: string;
  /** Remaining HP percent (0–100); applied via originalCurHP on the defender. */
  hpPercent?: number;
  boosts?: Partial<StatsTable>;
  status?: string;
  /** Legacy ("傳統") mode — use raw EV/IV/Tera instead of Champions points. */
  legacy?: boolean;
  evs?: Partial<StatsTable>;
  ivs?: Partial<StatsTable>;
  tera?: string;
}

/** Build a @smogon/calc Pokemon from a Champions-mode spread (or legacy EV/IV). */
export function buildPokemon(mon: ChampMon, moves?: string[]): Pokemon {
  const c = champToCalc(mon.points, mon.nature);
  const p = new Pokemon(GEN, mon.species, {
    level: 50,
    nature: mon.nature,
    ivs: mon.legacy ? { ...c.ivs, ...mon.ivs } : c.ivs,
    evs: mon.legacy ? (mon.evs ?? {}) : c.evs,
    ability: mon.ability,
    item: mon.item,
    boosts: mon.boosts,
    status: mon.status as never,
    teraType: mon.legacy ? (mon.tera as never) : undefined,
    moves,
  });
  if (mon.hpPercent != null && mon.hpPercent < 100) {
    p.originalCurHP = Math.max(1, Math.round((p.maxHP() * mon.hpPercent) / 100));
  }
  return p;
}

export interface CalcResult {
  range: [number, number];        // raw damage range
  rangePercent: [number, number]; // % of defender max HP
  ko: { chance: number | undefined; n: number; text: string };
  desc: string;
}

/** Run a single attacker→defender move and return range + KO verdict + desc. */
export function calcDamage(
  attacker: ChampMon,
  defender: ChampMon,
  moveName: string,
  field?: Field
): CalcResult {
  const atk = buildPokemon(attacker, [moveName]);
  const def = buildPokemon(defender);
  const move = new Move(GEN, moveName);
  const result = calculate(GEN, atk, def, move, field);

  const maxHP = def.maxHP();
  let lo = 0, hi = 0;
  try {
    [lo, hi] = result.range();
  } catch {
    lo = 0; hi = 0;
  }
  // No-effect / 0-damage moves (e.g. immunity ability or type) — @smogon/calc's
  // kochance()/desc() assert on all-zero damage, so short-circuit cleanly.
  if (hi === 0) {
    return {
      range: [0, 0],
      rangePercent: [0, 0],
      ko: { chance: 0, n: 0, text: '無效果（0 傷害）' },
      desc: `${move.name} 對 ${def.name}：無效果（0 傷害）`,
    };
  }
  return {
    range: [lo, hi],
    rangePercent: [(lo / maxHP) * 100, (hi / maxHP) * 100],
    ko: result.kochance(),
    desc: result.desc(),
  };
}
