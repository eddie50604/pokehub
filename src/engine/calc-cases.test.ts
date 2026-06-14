// 10-case KO regression suite (brief Day 6: "10 組對照 Showdown calc").
// @smogon/calc is the exact engine behind calc.pokemonshowdown.com, so these
// ranges/verdicts are the Showdown values; this locks them against regressions.
import { describe, it, expect } from 'vitest';
import { calcDamage, buildField, type ChampMon } from './calc';

const A = (species: string, nature: string, points: Record<string, number>, extra: Partial<ChampMon> = {}): ChampMon =>
  ({ species, nature, points, ...extra });

interface Case {
  label: string;
  atk: ChampMon;
  def: ChampMon;
  move: string;
  field?: ReturnType<typeof buildField>;
  range: [number, number];
  ko: string;
}

const CASES: Case[] = [
  { label: '1 Chomp EQ vs Chomp', atk: A('garchomp', 'Adamant', { atk: 32 }), def: A('garchomp', 'Hardy', {}), move: 'earthquake', range: [99, 117], ko: 'guaranteed 2HKO' },
  { label: '2 Chomp EQ vs Chomp 50%', atk: A('garchomp', 'Adamant', { atk: 32 }), def: A('garchomp', 'Hardy', {}, { hpPercent: 50 }), move: 'earthquake', range: [99, 117], ko: 'guaranteed OHKO' },
  { label: '3 Chomp EQ vs bulky Chomp', atk: A('garchomp', 'Adamant', { atk: 32 }), def: A('garchomp', 'Bold', { hp: 32, def: 32 }), move: 'earthquake', range: [70, 84], ko: '99.4% chance to 3HKO' },
  { label: '4 LifeOrb EQ vs Chomp', atk: A('garchomp', 'Adamant', { atk: 32 }, { item: 'Life Orb' }), def: A('garchomp', 'Hardy', {}), move: 'earthquake', range: [129, 152], ko: 'guaranteed 2HKO' },
  { label: '5 +2 EQ vs Chomp', atk: A('garchomp', 'Adamant', { atk: 32 }, { boosts: { atk: 2 } }), def: A('garchomp', 'Hardy', {}), move: 'earthquake', range: [196, 232], ko: 'guaranteed OHKO' },
  { label: '6 MegaChomp EQ vs MegaCharX', atk: A('garchompmega', 'Adamant', { atk: 32 }), def: A('charizardmegax', 'Hardy', {}), move: 'earthquake', range: [210, 248], ko: 'guaranteed OHKO' },
  { label: '7 Reflect EQ vs Chomp', atk: A('garchomp', 'Adamant', { atk: 32 }), def: A('garchomp', 'Hardy', {}), move: 'earthquake', field: buildField({ reflect: true }), range: [49, 58], ko: 'guaranteed 4HKO' },
  { label: '8 Sun Flamethrower vs Chomp', atk: A('charizard', 'Timid', { spa: 32 }), def: A('garchomp', 'Hardy', {}), move: 'flamethrower', field: buildField({ weather: 'Sun' }), range: [59, 69], ko: '93.5% chance to 3HKO' },
  { label: '9 Dragapult Shadow Ball vs Chomp', atk: A('dragapult', 'Timid', { spa: 32 }), def: A('garchomp', 'Hardy', {}), move: 'shadowball', range: [66, 78], ko: 'guaranteed 3HKO' },
  { label: '10 Bronzong EQ no-effect (Levitate)', atk: A('garchomp', 'Adamant', { atk: 32 }), def: A('bronzong', 'Hardy', {}), move: 'earthquake', range: [0, 0], ko: '無效果（0 傷害）' },
];

describe('10-case Showdown regression suite', () => {
  for (const c of CASES) {
    it(c.label, () => {
      const r = calcDamage(c.atk, c.def, c.move, c.field);
      expect(r.range).toEqual(c.range);
      expect(r.ko.text).toBe(c.ko);
    });
  }
});
