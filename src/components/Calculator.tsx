import { useStore, effectiveSpecies } from '../store';
import { getSpecies, formeOptions, getMove, allNatures } from '../engine/pkmn';
import { localName, toId } from '../engine/names';
import { calcDamage, buildField, type ChampMon, type Weather, type Terrain } from '../engine/calc';
import { defenderPresets } from '../engine/presets';
import { STAT_KEYS, type StatKey } from '../engine/champions';
import { ComboSearch } from './ComboSearch';
import { SpeciesSelect } from './SpeciesSelect';
import { PokeIcon } from './PokeIcon';
import { HomeSprite } from './HomeSprite';

const STAT_SHORT: Record<string, string> = {
  atk: '攻', def: '防', spa: '特攻', spd: '特防', spe: '速',
};
const BOOST_KEYS: StatKey[] = ['atk', 'def', 'spa', 'spd', 'spe'];

function BoostRow({
  title, boosts, onChange,
}: { title: string; boosts: Partial<Record<string, number>>; onChange: (k: StatKey, v: number) => void }) {
  return (
    <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-xs">
      <span className="text-neutral-500">{title}能力等級</span>
      {BOOST_KEYS.map((k) => {
        const v = boosts[k] ?? 0;
        return (
          <span key={k} className="flex items-center gap-1">
            <span className="text-neutral-400">{STAT_SHORT[k]}</span>
            <button className="h-5 w-5 rounded bg-neutral-800 hover:bg-neutral-700" onClick={() => onChange(k, Math.max(-6, v - 1))}>−</button>
            <span className={`w-5 text-center tabular-nums ${v > 0 ? 'text-emerald-400' : v < 0 ? 'text-red-400' : 'text-neutral-400'}`}>{v > 0 ? `+${v}` : v}</span>
            <button className="h-5 w-5 rounded bg-neutral-800 hover:bg-neutral-700" onClick={() => onChange(k, Math.min(6, v + 1))}>＋</button>
          </span>
        );
      })}
    </div>
  );
}

export function Calculator() {
  const lang = useStore((s) => s.lang);
  const team = useStore((s) => s.teams.find((t) => t.id === s.activeTeamId)!);
  const calc = useStore((s) => s.calc);
  const setCalc = useStore((s) => s.setCalc);
  const setView = useStore((s) => s.setView);

  const myMons = team.mons.filter((m) => m.species);
  const attacker = myMons.find((m) => m.id === calc.attackerMonId) ?? myMons[0];

  // Resolve defender species/forme info.
  const defEffId = calc.defForme || calc.defSpecies;
  const defSp = defEffId ? getSpecies(defEffId) : null;
  const defFormes = calc.defSpecies ? formeOptions(calc.defSpecies) : [];
  const defMega = defFormes.find((f) => f.isMega);
  const natures = allNatures();

  const move = calc.moveId ? getMove(calc.moveId) : null;

  // Run the calc when everything is present and the move deals damage.
  let result: ReturnType<typeof calcDamage> | null = null;
  let calcError: string | null = null;
  if (attacker && defSp && move && move.category !== 'Status') {
    const atkMon: ChampMon = {
      species: effectiveSpecies(attacker),
      nature: attacker.nature,
      points: attacker.points,
      ability: attacker.ability,
      item: attacker.item,
      boosts: calc.atkBoosts,
      legacy: attacker.legacy,
      evs: attacker.evs,
      ivs: attacker.ivs,
      tera: attacker.tera,
    };
    const defMon: ChampMon = {
      species: defEffId,
      nature: calc.defNature,
      points: calc.defPoints,
      ability: calc.defAbility,
      item: calc.defItem,
      hpPercent: calc.defHpPercent,
      boosts: calc.defBoosts,
    };
    try {
      result = calcDamage(atkMon, defMon, calc.moveId, buildField({
        weather: calc.weather as Weather | undefined,
        terrain: calc.terrain as Terrain | undefined,
        reflect: calc.reflect,
        lightScreen: calc.lightScreen,
        auroraVeil: calc.auroraVeil,
        gameType: calc.gameType,
      }));
    } catch (e) {
      calcError = String(e);
    }
  }

  const presets = defenderPresets(move?.category ?? 'Physical');

  return (
    <div className="space-y-4">
      {/* ── Attacker ── */}
      <section className="rounded-xl bg-neutral-900 p-3 ring-1 ring-neutral-800">
        <div className="mb-2 text-xs font-medium text-violet-400">攻方（我方隊伍）</div>
        {myMons.length === 0 ? (
          <p className="text-sm text-neutral-500">尚無我方隊伍。<button onClick={() => setView('team')} className="text-violet-400 underline">前往隊伍建構</button></p>
        ) : (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              {attacker && <PokeIcon species={effectiveSpecies(attacker)} />}
              <select
                value={attacker?.id ?? ''}
                onChange={(e) => setCalc({ attackerMonId: e.target.value, moveId: '' })}
                className="flex-1 rounded bg-neutral-800 px-2 py-1 text-sm ring-1 ring-neutral-700"
              >
                {myMons.map((m) => (
                  <option key={m.id} value={m.id}>{localName('species', m.species, lang)}</option>
                ))}
              </select>
            </div>
            {/* move picker */}
            <div className="flex flex-wrap gap-1">
              {attacker?.moves.filter(Boolean).map((mid) => {
                const mv = getMove(mid);
                if (!mv) return null;
                const active = calc.moveId === mid;
                const status = mv.category === 'Status';
                return (
                  <button
                    key={mid}
                    onClick={() => setCalc({ moveId: mid })}
                    className={`rounded px-2 py-1 text-xs ${active ? 'bg-violet-600 text-white' : status ? 'bg-neutral-800 text-neutral-600' : 'bg-neutral-800 text-neutral-300'}`}
                  >{localName('moves', mid, lang)}{status && '（變化）'}</button>
                );
              })}
              {attacker && attacker.moves.filter(Boolean).length === 0 && (
                <span className="text-xs text-neutral-600">此隻尚未設定招式（<button onClick={() => setView('team')} className="text-violet-400 underline">去設定</button>）</span>
              )}
            </div>
            <BoostRow title="攻方" boosts={calc.atkBoosts} onChange={(k, v) => setCalc({ atkBoosts: { ...calc.atkBoosts, [k]: v } })} />
          </div>
        )}
      </section>

      {/* ── Defender ── */}
      <section className="rounded-xl bg-neutral-900 p-3 ring-1 ring-neutral-800">
        <div className="mb-2 text-xs font-medium text-rose-400">守方（對手）</div>
        {!calc.defSpecies ? (
          <SpeciesSelect onPick={(id) => setCalc({ defSpecies: id, defForme: undefined, defAbility: getSpecies(id)?.abilities[0] })} />
        ) : defSp ? (
          <div className="space-y-2">
            <div className="flex items-center gap-2">
              <div className="grid h-12 w-12 shrink-0 place-items-center rounded-lg bg-neutral-800/60">
                <HomeSprite species={calc.defSpecies} size={44} />
              </div>
              <PokeIcon species={defEffId} />
              <span className="flex-1 text-sm">{localName('species', calc.defSpecies, lang)} <span className="text-xs text-neutral-500">{defSp.types.join(' / ')}</span></span>
              <button onClick={() => setCalc({ defSpecies: '', defForme: undefined })} className="text-xs text-neutral-500 hover:text-neutral-300">更換</button>
            </div>

            {defMega && (
              <button
                onClick={() => setCalc({ defForme: calc.defForme ? undefined : defMega.id, defAbility: getSpecies(calc.defForme ? calc.defSpecies : defMega.id)?.abilities[0] })}
                className={`rounded px-2 py-0.5 text-xs ${calc.defForme ? 'bg-violet-600 text-white' : 'bg-neutral-800 text-neutral-400'}`}
              >Mega?</button>
            )}

            {/* ability + nature */}
            <div className="flex gap-2">
              <select value={calc.defAbility ? toId(calc.defAbility) : ''} onChange={(e) => setCalc({ defAbility: e.target.value })} className="flex-1 rounded bg-neutral-800 px-2 py-1 text-xs ring-1 ring-neutral-700">
                <option value="">（無特性）</option>
                {defSp.abilities.map((a) => <option key={a} value={toId(a)}>{localName('abilities', a, lang)}</option>)}
              </select>
              <select value={calc.defNature} onChange={(e) => setCalc({ defNature: e.target.value })} className="flex-1 rounded bg-neutral-800 px-2 py-1 text-xs ring-1 ring-neutral-700">
                {natures.map((n) => <option key={n.id} value={n.name}>{localName('natures', n.id, lang)}</option>)}
              </select>
            </div>

            {/* item */}
            <ComboSearch category="items" value={calc.defItem} placeholder="守方道具…" onPick={(id) => setCalc({ defItem: id })} onClear={() => setCalc({ defItem: undefined })} />

            {/* presets */}
            <div className="flex flex-wrap gap-1">
              <span className="text-xs text-neutral-500">能力點預設：</span>
              {presets.map((p) => (
                <button key={p.key} onClick={() => setCalc({ defPoints: p.points, defNature: p.nature })} className="rounded bg-neutral-800 px-2 py-0.5 text-xs hover:bg-neutral-700">{p.label}</button>
              ))}
              <span className="text-xs text-neutral-600">
                （現：{STAT_KEYS.filter((k) => calc.defPoints[k]).map((k) => `${STAT_SHORT[k] ?? k}${calc.defPoints[k]}`).join(' ') || '無'}）
              </span>
            </div>

            {/* HP% slider */}
            <div className="flex items-center gap-2 text-xs">
              <span className="text-neutral-400">剩餘血量</span>
              <input type="range" min={1} max={100} value={calc.defHpPercent} onChange={(e) => setCalc({ defHpPercent: parseInt(e.target.value, 10) })} className="flex-1 accent-rose-500" />
              <span className="w-10 text-right tabular-nums text-neutral-200">{calc.defHpPercent}%</span>
            </div>

            <BoostRow title="守方" boosts={calc.defBoosts} onChange={(k, v) => setCalc({ defBoosts: { ...calc.defBoosts, [k]: v } })} />
          </div>
        ) : null}
      </section>

      {/* ── Field ── */}
      <section className="rounded-xl bg-neutral-900 p-3 ring-1 ring-neutral-800">
        <div className="mb-2 text-xs font-medium text-neutral-400">場地</div>
        <div className="flex flex-wrap items-center gap-2 text-xs">
          <select value={calc.weather ?? ''} onChange={(e) => setCalc({ weather: e.target.value || undefined })} className="rounded bg-neutral-800 px-2 py-1 ring-1 ring-neutral-700">
            <option value="">無天氣</option>
            <option value="Sun">晴朗</option><option value="Rain">下雨</option><option value="Sand">沙暴</option><option value="Snow">下雪</option>
          </select>
          <select value={calc.terrain ?? ''} onChange={(e) => setCalc({ terrain: e.target.value || undefined })} className="rounded bg-neutral-800 px-2 py-1 ring-1 ring-neutral-700">
            <option value="">無場地</option>
            <option value="Electric">電氣</option><option value="Grassy">青草</option><option value="Psychic">精神</option><option value="Misty">薄霧</option>
          </select>
          <label className="flex items-center gap-1"><input type="checkbox" checked={calc.reflect} onChange={(e) => setCalc({ reflect: e.target.checked })} />反射壁</label>
          <label className="flex items-center gap-1"><input type="checkbox" checked={calc.lightScreen} onChange={(e) => setCalc({ lightScreen: e.target.checked })} />光牆</label>
          <label className="flex items-center gap-1"><input type="checkbox" checked={calc.auroraVeil} onChange={(e) => setCalc({ auroraVeil: e.target.checked })} />極光幕</label>
          <select value={calc.gameType} onChange={(e) => setCalc({ gameType: e.target.value as 'Singles' | 'Doubles' })} className="rounded bg-neutral-800 px-2 py-1 ring-1 ring-neutral-700">
            <option value="Singles">單打</option><option value="Doubles">雙打</option>
          </select>
        </div>
      </section>

      {/* ── Output ── */}
      <section className="rounded-xl bg-neutral-950 p-3 ring-1 ring-violet-500/40">
        {calcError ? (
          <p className="text-sm text-red-400">計算錯誤：{calcError}</p>
        ) : result ? (
          <div>
            <div className="text-2xl font-bold tabular-nums">
              {result.rangePercent[0].toFixed(1)}–{result.rangePercent[1].toFixed(1)}%
            </div>
            <div className="mt-1 text-lg font-semibold text-amber-400">{koText(result.ko)}</div>
            <div className="mt-2 break-words text-xs text-neutral-400">{result.desc}</div>
            <div className="mt-1 text-[11px] text-neutral-600">傷害 {result.range[0]}–{result.range[1]} · 以本家 Gen 9 公式計算</div>
          </div>
        ) : (
          <p className="text-sm text-neutral-500">
            {myMons.length === 0 ? '先建立我方隊伍。' : !calc.moveId ? '選擇攻方招式。' : move?.category === 'Status' ? '此招為變化招，無傷害。' : '選擇守方寶可夢以計算。'}
          </p>
        )}
      </section>
    </div>
  );
}

function koText(ko: { chance: number | undefined; n: number; text: string }): string {
  if (ko.text) return ko.text; // e.g. "guaranteed OHKO", "56.3% chance to 2HKO"
  if (ko.chance === 1) return `確${ko.n}`;
  return `${ko.n} 發`;
}
