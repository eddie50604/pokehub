import { useMemo, useState, type ReactNode } from 'react';
import { search, localName } from '../engine/names';
import { useStore } from '../store';

type Category = 'moves' | 'items' | 'abilities';

interface Props {
  category: Category;
  value?: string;            // currently selected id
  onPick: (id: string) => void;
  onClear?: () => void;
  placeholder?: string;
  /** Optional meta shown next to each result and the selected value. */
  renderMeta?: (id: string) => ReactNode;
  /** Restrict results (e.g. ability pool). */
  filterIds?: string[];
}

/**
 * Compact searchable selector reused for moves / items / abilities.
 * Collapsed it shows the chosen value; click to search across four languages.
 */
export function ComboSearch({
  category,
  value,
  onPick,
  onClear,
  placeholder = '搜尋…',
  renderMeta,
  filterIds,
}: Props) {
  const lang = useStore((s) => s.lang);
  const [editing, setEditing] = useState(false);
  const [q, setQ] = useState('');

  const hits = useMemo(() => {
    if (filterIds) {
      const ql = q.trim().toLowerCase();
      return filterIds
        .map((id) => ({ id, name: localName(category, id, lang) }))
        .filter((h) => !ql || h.name.toLowerCase().includes(ql) || h.id.includes(ql));
    }
    return search(category, q, lang, 30).map((h) => ({ id: h.id, name: h.name }));
  }, [q, lang, category, filterIds]);

  function pick(id: string) {
    onPick(id);
    setEditing(false);
    setQ('');
  }

  if (!editing) {
    return (
      <button
        onClick={() => setEditing(true)}
        className="flex w-full items-center gap-2 rounded-md bg-neutral-800 px-2 py-1.5 text-left text-sm ring-1 ring-neutral-700 hover:ring-violet-500"
      >
        {value ? (
          <>
            <span className="flex-1 truncate">{localName(category, value, lang)}</span>
            {renderMeta?.(value)}
          </>
        ) : (
          <span className="text-neutral-500">{placeholder}</span>
        )}
      </button>
    );
  }

  return (
    <div className="relative">
      <input
        autoFocus
        value={q}
        onChange={(e) => setQ(e.target.value)}
        onBlur={() => setTimeout(() => setEditing(false), 120)}
        placeholder={placeholder}
        className="w-full rounded-md bg-neutral-800 px-2 py-1.5 text-sm outline-none ring-1 ring-violet-500"
      />
      <ul className="absolute z-20 mt-1 max-h-60 w-full overflow-auto rounded-md bg-neutral-900 p-1 shadow-xl ring-1 ring-neutral-700">
        {value && onClear && (
          <li>
            <button
              onMouseDown={(e) => { e.preventDefault(); onClear(); setEditing(false); }}
              className="w-full rounded px-2 py-1 text-left text-xs text-neutral-500 hover:bg-neutral-800"
            >
              ✕ 清除
            </button>
          </li>
        )}
        {hits.length === 0 && q && (
          <li className="px-2 py-1 text-xs text-neutral-600">無結果</li>
        )}
        {hits.map((h) => (
          <li key={h.id}>
            <button
              onMouseDown={(e) => { e.preventDefault(); pick(h.id); }}
              className="flex w-full items-center gap-2 rounded px-2 py-1 text-left text-sm hover:bg-neutral-800"
            >
              <span className="flex-1 truncate">{h.name}</span>
              {renderMeta?.(h.id)}
            </button>
          </li>
        ))}
      </ul>
    </div>
  );
}
