import { useStore, effectiveSpecies, type MonSlot } from '../store';
import { getSpecies, formeOptions, allNatures, getMove } from '../engine/pkmn';
import { localName, toId } from '../engine/names';
import type { StatKey } from '../engine/champions';
import { PokeIcon } from './PokeIcon';
import { HomeSprite } from './HomeSprite';
import { StatSpread } from './StatSpread';
import { ComboSearch } from './ComboSearch';

const STAT_SHORT: Record<string, string> = {
  hp: 'HP', atk: '攻', def: '防', spa: '特攻', spd: '特防', spe: '速',
};

const TERA_TYPES = [
  'Normal','Fire','Water','Electric','Grass','Ice','Fighting','Poison','Ground',
  'Flying','Psychic','Bug','Rock','Ghost','Dragon','Dark','Steel','Fairy','Stellar',
];

function MoveTag({ id }: { id: string }) {
  const mv = getMove(id);
  if (!mv) return null;
  if (mv.category === 'Status')
    return <span className="rounded bg-neutral-700 px-1 text-[10px] text-neutral-400">變化</span>;
  return (
    <span className="rounded bg-neutral-700 px-1 text-[10px] text-neutral-300">
      {mv.type} · {mv.category === 'Physical' ? '物' : '特'}
    </span>
  );
}

export function MonEditor({ mon }: { mon: MonSlot }) {
  const lang = useStore((s) => s.lang);
  const updateMon = useStore((s) => s.updateMon);
  const clearMon = useStore((s) => s.clearMon);

  const effId = effectiveSpecies(mon);
  const sp = getSpecies(effId);
  if (!sp) return null;

  const formes = formeOptions(mon.species);
  const natures = allNatures();

  const setMove = (i: number, id: string | null) => {
    const moves = [...mon.moves];
    if (id === null) moves.splice(i, 1);
    else moves[i] = id;
    updateMon(mon.id, { moves });
  };

  const setForme = (formeId: string, isMega: boolean, requiredItem?: string) => {
    const next = getSpecies(isMega ? formeId : mon.species);
    updateMon(mon.id, {
      forme: isMega ? formeId : undefined,
      ability: next?.abilities[0],
      item: isMega && requiredItem ? toId(requiredItem) : mon.item,
    });
  };

  return (
    <div className="rounded-xl bg-neutral-900 p-3 ring-1 ring-neutral-800">
      {/* header */}
      <div className="mb-2 flex items-center gap-2">
        <div className="grid h-14 w-14 shrink-0 place-items-center rounded-lg bg-neutral-800/60">
          <HomeSprite species={mon.species} size={52} />
        </div>
        <div className="flex-1">
          <div className="flex items-center gap-1 text-sm font-medium">
            <PokeIcon species={effId} />
            {localName('species', mon.species, lang)}
          </div>
          <div className="text-xs text-neutral-500">
            #{sp.num} · {sp.types.join(' / ')} · BST {sp.bst}
          </div>
        </div>
        <button
          onClick={() => clearMon(mon.id)}
          className="rounded px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800"
        >清除</button>
      </div>

      {/* forme / Mega toggle */}
      {formes.length > 1 && (
        <div className="mb-2 flex gap-1">
          {formes.map((f) => {
            const active = f.isMega ? mon.forme === f.id : !mon.forme;
            return (
              <button
                key={f.id}
                onClick={() => setForme(f.id, f.isMega, f.requiredItem)}
                className={`rounded px-2 py-0.5 text-xs ${
                  active ? 'bg-violet-600 text-white' : 'bg-neutral-800 text-neutral-400'
                }`}
              >{f.label}</button>
            );
          })}
        </div>
      )}

      {/* mode + nature */}
      <div className="mb-2 flex items-center gap-2">
        <label className="flex items-center gap-1 text-xs text-neutral-400">
          <input
            type="checkbox"
            checked={!!mon.legacy}
            onChange={(e) => updateMon(mon.id, { legacy: e.target.checked })}
          />
          傳統模式
        </label>
        <select
          value={mon.nature}
          onChange={(e) => updateMon(mon.id, { nature: e.target.value })}
          className="flex-1 rounded bg-neutral-800 px-2 py-1 text-xs ring-1 ring-neutral-700"
        >
          {natures.map((n) => (
            <option key={n.id} value={n.name}>
              {localName('natures', n.id, lang)}
              {n.plus && n.minus ? `（+${STAT_SHORT[n.plus]} −${STAT_SHORT[n.minus]}）` : '（無修正）'}
            </option>
          ))}
        </select>
      </div>

      {/* stat spread */}
      <StatSpread
        mode={mon.legacy ? 'ev' : 'champ'}
        values={mon.legacy ? (mon.evs ?? {}) : mon.points}
        baseStats={sp.baseStats}
        nature={mon.nature}
        onChange={(k: StatKey, v: number) =>
          updateMon(mon.id, mon.legacy ? { evs: { ...mon.evs, [k]: v } } : { points: { ...mon.points, [k]: v } })
        }
      />

      {/* tera (legacy only) */}
      {mon.legacy && (
        <div className="mt-2 flex items-center gap-2 text-xs">
          <span className="text-neutral-400">太晶</span>
          <select
            value={mon.tera ?? ''}
            onChange={(e) => updateMon(mon.id, { tera: e.target.value || undefined })}
            className="flex-1 rounded bg-neutral-800 px-2 py-1 ring-1 ring-neutral-700"
          >
            <option value="">（無）</option>
            {TERA_TYPES.map((t) => <option key={t} value={t}>{t}</option>)}
          </select>
        </div>
      )}

      {/* ability */}
      <div className="mt-3 space-y-1">
        <div className="text-xs text-neutral-500">特性</div>
        <select
          value={mon.ability ?? ''}
          onChange={(e) => updateMon(mon.id, { ability: e.target.value })}
          className="w-full rounded bg-neutral-800 px-2 py-1.5 text-sm ring-1 ring-neutral-700"
        >
          {sp.abilities.map((a) => (
            <option key={a} value={a}>{localName('abilities', a, lang)}</option>
          ))}
        </select>
      </div>

      {/* moves */}
      <div className="mt-3 space-y-1">
        <div className="text-xs text-neutral-500">招式</div>
        {[0, 1, 2, 3].map((i) => (
          <ComboSearch
            key={i}
            category="moves"
            value={mon.moves[i]}
            placeholder={`招式 ${i + 1}`}
            onPick={(id) => setMove(i, id)}
            onClear={() => setMove(i, null)}
            renderMeta={(id) => <MoveTag id={id} />}
          />
        ))}
      </div>

      {/* item */}
      <div className="mt-3 space-y-1">
        <div className="text-xs text-neutral-500">道具</div>
        <ComboSearch
          category="items"
          value={mon.item}
          placeholder="搜尋道具…"
          onPick={(id) => updateMon(mon.id, { item: id })}
          onClear={() => updateMon(mon.id, { item: undefined })}
        />
      </div>
    </div>
  );
}
