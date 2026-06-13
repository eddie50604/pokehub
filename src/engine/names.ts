// Four-language name lookup + search over the generated names.json (brief §5.1).
import namesData from '../data/names.json';

export type Lang = 'zh-Hant' | 'zh-Hans' | 'ja' | 'en';
export type NameEntry = Partial<Record<Lang, string>>;
type Category = 'species' | 'moves' | 'abilities' | 'items' | 'natures' | 'types';

const names = namesData as Record<Category, Record<string, NameEntry>>;

export const toId = (s: string): string => s.toLowerCase().replace(/[^a-z0-9]/g, '');

/** Localized name for an id, falling back through zh-Hant → en → the raw id. */
export function localName(
  cat: Category,
  id: string,
  lang: Lang = 'zh-Hant'
): string {
  const entry = names[cat]?.[toId(id)];
  if (!entry) return id;
  return entry[lang] ?? entry['zh-Hant'] ?? entry.en ?? id;
}

export interface SearchHit {
  id: string;
  name: string; // display name in preferred lang
  entry: NameEntry;
}

/**
 * Substring search across all four languages. Linear scan over the category
 * (≈1k entries) is plenty fast for an MVP search-as-you-type box.
 */
export function search(
  cat: Category,
  query: string,
  lang: Lang = 'zh-Hant',
  limit = 30
): SearchHit[] {
  const q = query.trim().toLowerCase();
  if (!q) return [];
  const table = names[cat] ?? {};
  const hits: SearchHit[] = [];
  for (const id in table) {
    const entry = table[id];
    const matched =
      id.includes(q) ||
      Object.values(entry).some(n => n.toLowerCase().includes(q));
    if (matched) {
      hits.push({ id, name: entry[lang] ?? entry['zh-Hant'] ?? entry.en ?? id, entry });
      if (hits.length >= limit) break;
    }
  }
  return hits;
}
