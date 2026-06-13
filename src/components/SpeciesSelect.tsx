import { useMemo, useRef, useState } from 'react';
import { search } from '../engine/names';
import { getSpecies } from '../engine/pkmn';
import { useStore } from '../store';
import { PokeIcon } from './PokeIcon';

/**
 * Search-as-you-type species selector (brief §3.1). Matches across zh-Hant /
 * zh-Hans / ja / en. Only results that resolve to a real Gen-9 species are shown.
 */
export function SpeciesSelect({ onPick }: { onPick: (id: string) => void }) {
  const lang = useStore((s) => s.lang);
  const [q, setQ] = useState('');
  const [open, setOpen] = useState(false);
  const boxRef = useRef<HTMLDivElement>(null);

  const hits = useMemo(() => {
    if (!q.trim()) return [];
    // Resolve names.json hits to live dex species (drops forms the dex lacks).
    return search('species', q, lang, 40)
      .map((h) => ({ hit: h, sp: getSpecies(h.id) }))
      .filter((r): r is { hit: typeof r.hit; sp: NonNullable<typeof r.sp> } => !!r.sp)
      .slice(0, 25);
  }, [q, lang]);

  function pick(id: string) {
    onPick(id);
    setQ('');
    setOpen(false);
  }

  return (
    <div ref={boxRef} className="relative">
      <input
        value={q}
        onChange={(e) => { setQ(e.target.value); setOpen(true); }}
        onFocus={() => setOpen(true)}
        placeholder="搜尋寶可夢（中／英／日）…"
        className="w-full rounded-lg bg-neutral-800 px-3 py-2 text-sm outline-none ring-1 ring-neutral-700 focus:ring-violet-500"
      />
      {open && hits.length > 0 && (
        <ul className="absolute z-10 mt-1 max-h-72 w-full overflow-auto rounded-lg bg-neutral-900 p-1 shadow-xl ring-1 ring-neutral-700">
          {hits.map(({ hit, sp }) => (
            <li key={hit.id}>
              <button
                onMouseDown={(e) => { e.preventDefault(); pick(hit.id); }}
                className="flex w-full items-center gap-2 rounded-md px-2 py-1.5 text-left hover:bg-neutral-800"
              >
                <PokeIcon species={hit.id} />
                <span className="flex-1 text-sm">{hit.name}</span>
                <span className="text-xs text-neutral-500">{sp.types.join(' / ')}</span>
                <span className="text-xs text-neutral-600">BST {sp.bst}</span>
              </button>
            </li>
          ))}
        </ul>
      )}
    </div>
  );
}
