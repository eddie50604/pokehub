// Damage / guaranteed-KO wrapper around @smogon/calc (brief §3.3).
import { calculate, Generations, Pokemon, Move } from '@smogon/calc';
import type { Field } from '@smogon/calc';
import { champToCalc } from './champions';
import type { StatsTable } from '@smogon/calc';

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
}

/** Build a @smogon/calc Pokemon from a Champions-mode spread. */
export function buildPokemon(mon: ChampMon, moves?: string[]): Pokemon {
  const c = champToCalc(mon.points, mon.nature);
  const p = new Pokemon(GEN, mon.species, {
    level: c.level,
    nature: c.nature,
    ivs: c.ivs,
    evs: c.evs,
    ability: mon.ability,
    item: mon.item,
    boosts: mon.boosts,
    status: mon.status as never,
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

  const [lo, hi] = result.range();
  const maxHP = def.maxHP();
  return {
    range: [lo, hi],
    rangePercent: [(lo / maxHP) * 100, (hi / maxHP) * 100],
    ko: result.kochance(),
    desc: result.desc(),
  };
}
