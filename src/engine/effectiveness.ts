// Type-effectiveness engine for the 6×6 matrix (brief §3.2 / §5.2).
import { Dex } from '@pkmn/dex';
import type { TypeName } from '@pkmn/dex';

export const dex = Dex.forGen(9);

// @pkmn damageTaken codes: 0=×1 (neutral), 1=×2 (weak), 2=×0.5 (resist), 3=×0 (immune).
const CODE = [1, 2, 0.5, 0] as const;

/**
 * Raw type multiplier of one attacking type against a defender's type(s).
 * e.g. effectiveness('Rock', ['Fire','Flying']) === 4.
 */
export function effectiveness(atkType: string, defTypes: readonly string[]): number {
  return defTypes.reduce((m, t) => {
    const code = dex.types.get(t).damageTaken[atkType];
    return m * (CODE[code] ?? 1);
  }, 1);
}

// ── Defensive ability multipliers (brief §5.2) ───────────────────────────────
// Keyed by ability id (toID). Values override the type multiplier for the
// listed attacking type. Opponent-side abilities surface as "assume" toggles
// in the matrix; our own known abilities apply automatically.
export const DEF_ABILITY_MODS: Record<string, Partial<Record<TypeName, number>>> = {
  levitate:      { Ground: 0 },            // 漂浮
  flashfire:     { Fire: 0 },              // 引火
  waterabsorb:   { Water: 0 },             // 儲水
  stormdrain:    { Water: 0 },             // 引水
  voltabsorb:    { Electric: 0 },          // 蓄電
  lightningrod:  { Electric: 0 },          // 避雷針
  motordrive:    { Electric: 0 },          // 電氣引擎
  sapsipper:     { Grass: 0 },             // 食草
  eartheater:    { Ground: 0 },            // 食土
  wellbakedbody: { Fire: 0 },              // 焦香之軀
  dryskin:       { Water: 0, Fire: 1.25 }, // 乾燥皮膚（火反而加重）
  thickfat:      { Fire: 0.5, Ice: 0.5 },  // 厚脂肪
  heatproof:     { Fire: 0.5 },            // 耐熱
  waterbubble:   { Fire: 0.5 },            // 水泡（受火減半）
  purifyingsalt: { Ghost: 0.5 },           // 潔淨之鹽
  fluffy:        { Fire: 2 },              // 毛茸茸（接觸減半屬 flag，MVP 不納）
};

// Wide-area defensive abilities shown as a corner badge, not a multiplier rewrite.
export const WONDER_GUARD = 'wonderguard';                    // 神奇守護：非克制全 ×0
export const REDUCE_SE_ABILITIES = ['filter', 'solidrock', 'prismarmor']; // 被克制 ×0.75

// Attacking-side abilities we apply automatically when known on our side.
export const SCRAPPY_ABILITIES = ['scrappy', 'mindseye'];     // 膽量/心眼：一般&格鬥可命中幽靈
export const MOLD_BREAKER_ABILITIES = ['moldbreaker', 'turboblaze', 'teravolt']; // 破格：無視防禦特性

export interface EffOptions {
  /** Opponent's (assumed) defensive ability id. */
  defAbility?: string;
  /** Our attacking ability id (e.g. scrappy / moldbreaker). */
  atkAbility?: string;
}

/**
 * Effectiveness with ability modifiers folded in.
 * - Mold-breaker on our side ignores the opponent's defensive ability.
 * - Scrappy/Mind's Eye lets Normal/Fighting hit Ghost (removes the ×0 immunity).
 */
export function effectivenessWithAbilities(
  atkType: string,
  defTypes: readonly string[],
  opts: EffOptions = {}
): number {
  const { defAbility, atkAbility } = opts;
  const atkId = atkAbility ? toId(atkAbility) : undefined;
  const ignoresDef = atkId ? MOLD_BREAKER_ABILITIES.includes(atkId) : false;
  const scrappy = atkId ? SCRAPPY_ABILITIES.includes(atkId) : false;

  let mult: number;
  if (scrappy && (atkType === 'Normal' || atkType === 'Fighting')) {
    // Treat Ghost as neutral (immunity lifted), other types unchanged.
    mult = defTypes.reduce((m, t) => {
      if (t === 'Ghost') return m * 1;
      const code = dex.types.get(t).damageTaken[atkType];
      return m * (CODE[code] ?? 1);
    }, 1);
  } else {
    mult = effectiveness(atkType, defTypes);
  }

  if (!ignoresDef && defAbility) {
    const mods = DEF_ABILITY_MODS[toId(defAbility)];
    if (mods && atkType in mods) {
      mult = mods[atkType as TypeName]!;
    }
  }
  return mult;
}

export const toId = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Best (max) multiplier across a set of attacking move types. */
export function bestMultiplier(
  atkTypes: readonly string[],
  defTypes: readonly string[],
  opts: EffOptions = {}
): number {
  return atkTypes.reduce(
    (best, t) => Math.max(best, effectivenessWithAbilities(t, defTypes, opts)),
    0
  );
}

/**
 * Best attacking type and its multiplier (for matrix cell colour + label).
 * Returns null when there are no attacking types to consider.
 */
export function bestMove(
  atkTypes: readonly string[],
  defTypes: readonly string[],
  opts: EffOptions = {}
): { type: string; mult: number } | null {
  if (atkTypes.length === 0) return null;
  let best: { type: string; mult: number } | null = null;
  for (const t of atkTypes) {
    const mult = effectivenessWithAbilities(t, defTypes, opts);
    if (!best || mult > best.mult) best = { type: t, mult };
  }
  return best;
}

/** Per-type multipliers for the expand panel (one entry per attacking type). */
export function perTypeMultipliers(
  atkTypes: readonly string[],
  defTypes: readonly string[],
  opts: EffOptions = {}
): { type: string; mult: number }[] {
  return atkTypes.map((t) => ({ type: t, mult: effectivenessWithAbilities(t, defTypes, opts) }));
}

/** Defensive abilities (from a pool) that actually change a multiplier. */
export function assumableAbilities(abilityPool: readonly string[]): string[] {
  return abilityPool.filter((a) => toId(a) in DEF_ABILITY_MODS);
}
