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

/** HOME-style 3D render URL (PokeAPI sprites repo, by national dex number). */
const HOME_BASE =
  'https://raw.githubusercontent.com/PokeAPI/sprites/master/sprites/pokemon/other/home';
export function homeSpriteUrl(name: string): string {
  const s = dex.species.get(name);
  return `${HOME_BASE}/${s.num}.png`;
}
