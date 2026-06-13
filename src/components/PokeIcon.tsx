import { iconStyle } from '../engine/pkmn';

/** Showdown box icon for a species (spritesheet-backed). */
export function PokeIcon({ species }: { species: string }) {
  if (!species) return null;
  return <span style={iconStyle(species)} aria-hidden />;
}
