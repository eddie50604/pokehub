// Thin dex helpers for the UI layer.
import { Icons } from '@pkmn/img';
import { dex } from './effectiveness';
import type { StatsTable } from '@smogon/calc';

export interface SpeciesInfo {
  id: string;
  name: string;          // Showdown English name
  num: number;           // National dex number
  types: string[];
  baseStats: StatsTable;
  abilities: string[];   // legal ability pool
  bst: number;
}

export function getSpecies(name: string): SpeciesInfo | null {
  const s = dex.species.get(name);
  if (!s.exists) return null;
  const bs = s.baseStats as unknown as StatsTable;
  return {
    id: s.id,
    name: s.name,
    num: s.num,
    types: s.types as unknown as string[],
    baseStats: bs,
    abilities: Object.values(s.abilities),
    bst: bs.hp + bs.atk + bs.def + bs.spa + bs.spd + bs.spe,
  };
}

/** React-ready inline style for a Showdown box icon (spritesheet). */
export function iconStyle(name: string): React.CSSProperties {
  return Icons.getPokemon(name).css as React.CSSProperties;
}

export interface MoveInfo {
  id: string;
  name: string;
  type: string;
  category: 'Physical' | 'Special' | 'Status';
  basePower: number;
}

/** Unique attacking (non-Status) move types for a mon's move set. */
export function attackingMoveTypes(moveIds: string[]): string[] {
  const types = new Set<string>();
  for (const id of moveIds) {
    const m = getMove(id);
    if (m && m.category !== 'Status') types.add(m.type);
  }
  return [...types];
}

export function getMove(id: string): MoveInfo | null {
  const m = dex.moves.get(id);
  if (!m.exists) return null;
  return {
    id: m.id,
    name: m.name,
    type: m.type,
    category: m.category as MoveInfo['category'],
    basePower: m.basePower,
  };
}

export interface NatureInfo {
  id: string;
  name: string;
  plus?: string;  // boosted stat key, undefined when neutral
  minus?: string; // lowered stat key
}

let _natures: NatureInfo[] | null = null;
/** All 25 natures with their +/- stat keys (cached). */
export function allNatures(): NatureInfo[] {
  if (_natures) return _natures;
  _natures = dex.natures.all().map((n) => ({
    id: n.id,
    name: n.name,
    plus: n.plus as string | undefined,
    minus: n.minus as string | undefined,
  }));
  return _natures;
}

export interface FormeOption {
  id: string;    // species id to feed the engine
  label: string; // e.g. 'Base' | 'Mega-X'
  isMega: boolean;
  requiredItem?: string;
}

/**
 * Forme options for a base species: always Base, plus any Mega formes
 * (brief §3.2 "假設 Mega" / §3.1 Mega 型態切換).
 */
export function formeOptions(baseSpeciesId: string): FormeOption[] {
  const base = dex.species.get(baseSpeciesId);
  if (!base.exists) return [];
  const opts: FormeOption[] = [{ id: base.id, label: 'Base', isMega: false }];
  for (const formeName of base.otherFormes ?? []) {
    const f = dex.species.get(formeName);
    if (f.isMega) {
      opts.push({ id: f.id, label: f.forme || 'Mega', isMega: true, requiredItem: f.requiredItem });
    }
  }
  return opts;
}

/** HOME-style 3D render URL (PokeAPI sprites repo, by national dex number). */
const HOME_BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home';
export function homeSpriteUrl(name: string): string {
  const s = dex.species.get(name);
  return `${HOME_BASE}/${s.num}.png`;
}
