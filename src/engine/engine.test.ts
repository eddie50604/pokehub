import { describe, it, expect } from 'vitest';
import { Pokemon, Generations } from '@smogon/calc';
import { champToCalc, champRealStat, realStatEv } from './champions';
import {
  effectiveness,
  effectivenessWithAbilities,
  bestMove,
  assumableAbilities,
  dex,
} from './effectiveness';
import { calcDamage, buildField } from './calc';
import { defenderPresets } from './presets';

const GEN = Generations.get(9);

// Helper: real Atk stat for a Champions point value (brief §2 acceptance).
function atkStat(species: string, points: number, nature: string): number {
  const c = champToCalc({ atk: points }, nature);
  const p = new Pokemon(GEN, species, { level: c.level, nature, ivs: c.ivs, evs: c.evs });
  return p.stats.atk;
}

describe('champToCalc — Garchomp Atk points → real stat (Adamant)', () => {
  // 0/16/31/32 points → 165/182/199/200 (brief §2, includes the 32-pt boundary)
  it('0 pts → 165', () => expect(atkStat('Garchomp', 0, 'Adamant')).toBe(165));
  it('16 pts → 182', () => expect(atkStat('Garchomp', 16, 'Adamant')).toBe(182));
  it('31 pts → 199', () => expect(atkStat('Garchomp', 31, 'Adamant')).toBe(199));
  it('32 pts → 200', () => expect(atkStat('Garchomp', 32, 'Adamant')).toBe(200));
});

describe('champRealStat — display helper matches engine (Garchomp atk=130)', () => {
  it('0/16/31/32 pts (Adamant) → 165/182/199/200', () => {
    expect(champRealStat(130, 'atk', 0, 'Adamant')).toBe(165);
    expect(champRealStat(130, 'atk', 16, 'Adamant')).toBe(182);
    expect(champRealStat(130, 'atk', 31, 'Adamant')).toBe(199);
    expect(champRealStat(130, 'atk', 32, 'Adamant')).toBe(200);
  });
  it('realStatEv 252 EV Adamant atk = 200 (legacy mode parity)', () => {
    expect(realStatEv(130, 'atk', 252, 'Adamant')).toBe(200);
  });
});

describe('effectiveness — type matrix', () => {
  it('Fire/Flying defender takes ×4 from Rock', () => {
    expect(effectiveness('Rock', ['Fire', 'Flying'])).toBe(4);
  });
  it('Ground vs Charizard (Fire/Flying) is ×0 (immune via Flying)', () => {
    expect(effectiveness('Ground', ['Fire', 'Flying'])).toBe(0);
  });
  it('Mega Charizard X (Fire/Dragon) is hit ×2 by Ground (lost Flying)', () => {
    const types = dex.species.get('charizardmegax').types;
    expect(effectiveness('Ground', types)).toBe(2);
  });
});

describe('Bronzong ability pool (assume-ability toggle source)', () => {
  it('legal abilities are Levitate / Heatproof / Heavy Metal', () => {
    const a = dex.species.get('Bronzong').abilities;
    expect(Object.values(a).sort()).toEqual(['Heatproof', 'Heavy Metal', 'Levitate']);
  });
});

describe('6×6 matrix — assume mechanics (brief §3.2)', () => {
  const bronzong = dex.species.get('Bronzong').types;   // Steel/Psychic
  const rotomwash = dex.species.get('Rotom-Wash').types; // Electric/Water

  it('Bronzong assumable abilities = Levitate / Heatproof (Heavy Metal has no mod)', () => {
    const pool = Object.values(dex.species.get('Bronzong').abilities);
    expect(assumableAbilities(pool).sort()).toEqual(['Heatproof', 'Levitate']);
  });

  it('assume Heatproof halves Fire (×2 → ×0.5 on Steel/Psychic)', () => {
    expect(effectiveness('Fire', bronzong)).toBe(2);
    expect(effectivenessWithAbilities('Fire', bronzong, { defAbility: 'heatproof' })).toBe(0.5);
  });

  it('Rotom-Wash unique ability Levitate negates Ground (×2 → ×0)', () => {
    expect(effectiveness('Ground', rotomwash)).toBe(2);
    expect(effectivenessWithAbilities('Ground', rotomwash, { defAbility: 'Levitate' })).toBe(0);
  });

  it('Mold Breaker ignores Levitate (Ground back to ×2)', () => {
    expect(
      effectivenessWithAbilities('Ground', rotomwash, { defAbility: 'levitate', atkAbility: 'moldbreaker' })
    ).toBe(2);
  });

  it('Scrappy lets Normal hit Ghost (×0 → ×1)', () => {
    expect(effectiveness('Normal', ['Ghost'])).toBe(0);
    expect(effectivenessWithAbilities('Normal', ['Ghost'], { atkAbility: 'scrappy' })).toBe(1);
  });

  it('assume-Mega connection: Charizard Fire/Flying immune to Ground → Mega-X Fire/Dragon takes ×2', () => {
    // Toggling Mega-X drops the Flying immunity; Fire is weak to Ground, so EQ
    // flips ×0 → ×2 (the brief's "×0 變 ×2"; its parenthetical "×1" was a slip).
    const base = dex.species.get('Charizard').types;       // Fire/Flying
    const megaX = dex.species.get('Charizard-Mega-X').types; // Fire/Dragon
    expect(effectiveness('Ground', base)).toBe(0);
    expect(effectiveness('Ground', megaX)).toBe(2);
  });

  it('bestMove picks the strongest attacking type', () => {
    // Earthquake(Ground)+Flamethrower(Fire) into Bronzong(Steel/Psychic):
    // Ground ×2, Fire ×2 → best ×2
    const b = bestMove(['Ground', 'Fire'], bronzong);
    expect(b?.mult).toBe(2);
  });
});

describe('originalCurHP — half HP flips 2HKO → OHKO', () => {
  // Pick a clean 2HKO at full HP, then drop the defender to 50%.
  const attacker = { species: 'Garchomp', nature: 'Adamant', points: { atk: 32 } as Record<string, number> };
  const defender = { species: 'Garchomp', nature: 'Adamant', points: {} as Record<string, number> };

  it('full HP is a guaranteed 2HKO', () => {
    const r = calcDamage(attacker, defender, 'Earthquake');
    expect(r.ko.n).toBe(2);
    expect(r.ko.chance).toBe(1); // guaranteed
  });

  it('at 50% HP becomes a guaranteed OHKO', () => {
    const r = calcDamage(attacker, { ...defender, hpPercent: 50 }, 'Earthquake');
    expect(r.ko.n).toBe(1);
    expect(r.ko.chance).toBe(1); // guaranteed
  });
});

describe('field + presets (brief §3.3)', () => {
  const attacker = { species: 'Garchomp', nature: 'Adamant', points: { atk: 32 } as Record<string, number> };
  const defender = { species: 'Garchomp', nature: 'Adamant', points: {} as Record<string, number> };

  it('Reflect reduces physical damage', () => {
    const plain = calcDamage(attacker, defender, 'Earthquake');
    const screened = calcDamage(attacker, defender, 'Earthquake', buildField({ reflect: true }));
    expect(screened.range[1]).toBeLessThan(plain.range[1]);
  });

  it('defender presets switch defence stat by move category', () => {
    expect(defenderPresets('Physical')[2].points).toMatchObject({ hp: 32, def: 32 });
    expect(defenderPresets('Special')[2].points).toMatchObject({ hp: 32, spd: 32 });
  });

  it('Mega defender resolves and produces a KO verdict', () => {
    const r = calcDamage(attacker, { species: 'charizardmegax', nature: 'Hardy', points: {} }, 'Earthquake');
    expect(r.ko.n).toBeGreaterThanOrEqual(1);
    expect(r.desc.length).toBeGreaterThan(0);
  });
});
