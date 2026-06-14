import { useState } from 'react';
import { homeSpriteUrl } from '../engine/pkmn';

/** HOME-style 3D render (PokeAPI). Hides itself if the image 404s (some formes
 *  lack a render); the box icon elsewhere is the reliable fallback. */
export function HomeSprite({ species, size = 56 }: { species: string; size?: number }) {
  const [ok, setOk] = useState(true);
  if (!species || !ok) return null;
  return (
    <img
      src={homeSpriteUrl(species)}
      width={size}
      height={size}
      alt=""
      loading="lazy"
      onError={() => setOk(false)}
      style={{ imageRendering: 'auto' }}
    />
  );
}
