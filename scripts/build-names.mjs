// Four-language name pipeline (brief §5.1). Pulls PokeAPI CSVs at build time and
// emits src/data/names.json keyed by Showdown-style toID. Zero deps, Node 18+.
const BASE = 'https://raw.githubusercontent.com/PokeAPI/pokeapi/master/data/v2/csv/';
const LANG = { 9: 'en', 11: 'ja', 4: 'zh-Hant', 12: 'zh-Hans' };
const toID = s => s.toLowerCase().replace(/[^a-z0-9]/g, '');

function parseCSV(text) {
  const rows = []; let row = [], cell = '', q = false;
  for (let i = 0; i < text.length; i++) {
    const c = text[i];
    if (q) { if (c === '"' && text[i+1] === '"') { cell += '"'; i++; } else if (c === '"') q = false; else cell += c; }
    else if (c === '"') q = true;
    else if (c === ',') { row.push(cell); cell = ''; }
    else if (c === '\n') { row.push(cell.replace(/\r$/, '')); rows.push(row); row = []; cell = ''; }
    else cell += c;
  }
  if (cell || row.length) { row.push(cell); rows.push(row); }
  return rows;
}
const fetchCSV = async f => parseCSV(await (await fetch(BASE + f)).text()).slice(1);

async function buildMap(identFile, namesFile) {
  const idents = new Map((await fetchCSV(identFile)).map(r => [r[0], r[1]]));
  const out = {};
  for (const [id, langId, name] of await fetchCSV(namesFile)) {
    const lang = LANG[langId]; if (!lang) continue;
    const ident = idents.get(id); if (!ident) continue;
    (out[toID(ident)] ??= {})[lang] = name;
  }
  return out;
}

async function buildSpecies() {
  const speciesNames = {};
  for (const [sid, langId, name] of await fetchCSV('pokemon_species_names.csv')) {
    const lang = LANG[langId]; if (!lang) continue;
    (speciesNames[sid] ??= {})[lang] = name;
  }
  const out = {};
  for (const r of await fetchCSV('pokemon.csv')) {           // id, identifier, species_id…
    const names = speciesNames[r[2]];
    if (names) out[toID(r[1])] = names;
  }
  return out;
}

const result = {
  species:   await buildSpecies(),
  moves:     await buildMap('moves.csv', 'move_names.csv'),
  abilities: await buildMap('abilities.csv', 'ability_names.csv'),
  items:     await buildMap('items.csv', 'item_names.csv'),
  natures:   await buildMap('natures.csv', 'nature_names.csv'),
  types:     await buildMap('types.csv', 'type_names.csv'),
};
await import('node:fs/promises').then(fs =>
  fs.writeFile('src/data/names.json', JSON.stringify(result)));
console.log('done:', Object.fromEntries(Object.entries(result).map(([k, v]) => [k, Object.keys(v).length])));
