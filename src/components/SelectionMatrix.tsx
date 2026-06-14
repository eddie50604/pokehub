import { useState } from 'react';
import { useStore, effectiveSpecies, type OppSlot } from '../store';
import { getSpecies, formeOptions, attackingMoveTypes, getMove } from '../engine/pkmn';
import { localName, toId } from '../engine/names';
import {
  bestMove,
  assumableAbilities,
  effectivenessWithAbilities,
} from '../engine/effectiveness';
import { multStyle, formatMult } from './multStyle';
import { PokeIcon } from './PokeIcon';
import { SpeciesSelect } from './SpeciesSelect';

/** Effective assumed defensive ability for an opponent (auto-applies a unique one). */
function effOppAbility(opp: OppSlot): string | undefined {
  const sp = getSpecies(effectiveSpecies(opp));
  if (!sp) return undefined;
  if (sp.abilities.length === 1) return sp.abilities[0];
  return opp.assumeAbility;
}

function OpponentCard({ opp }: { opp: OppSlot }) {
  const lang = useStore((s) => s.lang);
  const setOpponentSpecies = useStore((s) => s.setOpponentSpecies);
  const clearOpponent = useStore((s) => s.clearOpponent);
  const updateOpponent = useStore((s) => s.updateOpponent);

  if (!opp.species) {
    return (
      <div className="rounded-lg bg-neutral-900 p-2 ring-1 ring-neutral-800">
        <SpeciesSelect onPick={(id) => setOpponentSpecies(opp.id, id)} />
      </div>
    );
  }

  const effId = effectiveSpecies(opp);
  const sp = getSpecies(effId);
  if (!sp) return null;
  const formes = formeOptions(opp.species);
  const mega = formes.find((f) => f.isMega);
  const pool = sp.abilities;
  const assumable = assumableAbilities(pool);
  const uniqueAuto = pool.length === 1 ? pool[0] : null;

  return (
    <div className="rounded-lg bg-neutral-900 p-2 ring-1 ring-neutral-800">
      <div className="flex items-center gap-1">
        <PokeIcon species={effId} />
        <span className="flex-1 truncate text-sm">{localName('species', opp.species, lang)}</span>
        <button
          onClick={() => clearOpponent(opp.id)}
          className="px-1 text-xs text-neutral-500 hover:text-neutral-300"
        >✕</button>
      </div>
      <div className="mt-0.5 text-[11px] text-neutral-500">{sp.types.join(' / ')}</div>

      {mega && (
        <button
          onClick={() =>
            updateOpponent(opp.id, {
              forme: opp.forme ? undefined : mega.id,
              assumeAbility: undefined, // pool changes with forme
            })
          }
          className={`mt-1 rounded px-1.5 py-0.5 text-[11px] ${
            opp.forme ? 'bg-violet-600 text-white' : 'bg-neutral-800 text-neutral-400'
          }`}
        >Mega?</button>
      )}

      {/* assume-ability toggles (only abilities that change a multiplier) */}
      {uniqueAuto ? (
        assumableAbilities(pool).length > 0 && (
          <div className="mt-1 text-[11px] text-amber-400">
            特性：{localName('abilities', uniqueAuto, lang)}（自動）
          </div>
        )
      ) : (
        assumable.length > 0 && (
          <div className="mt-1 flex flex-wrap gap-1">
            {assumable.map((a) => {
              const id = toId(a);
              const active = opp.assumeAbility === id;
              return (
                <button
                  key={id}
                  onClick={() => updateOpponent(opp.id, { assumeAbility: active ? undefined : id })}
                  className={`rounded px-1.5 py-0.5 text-[11px] ${
                    active ? 'bg-amber-600 text-white' : 'bg-neutral-800 text-neutral-400'
                  }`}
                >{localName('abilities', a, lang)}?</button>
              );
            })}
          </div>
        )
      )}
    </div>
  );
}

export function SelectionMatrix() {
  const lang = useStore((s) => s.lang);
  const team = useStore((s) => s.teams.find((t) => t.id === s.activeTeamId)!);
  const opponents = useStore((s) => s.opponents);
  const recent = useStore((s) => s.recentOpponents);
  const setOpponentSpecies = useStore((s) => s.setOpponentSpecies);
  const resetOpponents = useStore((s) => s.resetOpponents);
  const setView = useStore((s) => s.setView);
  const [sel, setSel] = useState<{ monId: string; oppId: string } | null>(null);

  const myMons = team.mons.filter((m) => m.species);
  const filledOpps = opponents.filter((o) => o.species);

  function fillFirstEmptyOpp(species: string) {
    const empty = opponents.find((o) => !o.species);
    if (empty) setOpponentSpecies(empty.id, species);
  }

  return (
    <div>
      {/* opponent quick input */}
      <div className="mb-3">
        <div className="mb-1 flex items-center justify-between">
          <span className="text-sm font-medium text-neutral-300">對手陣容（{filledOpps.length}/6）</span>
          <button onClick={resetOpponents} className="text-xs text-neutral-500 hover:text-neutral-300">重置</button>
        </div>
        <div className="grid grid-cols-2 gap-2 sm:grid-cols-3">
          {opponents.map((o) => <OpponentCard key={o.id} opp={o} />)}
        </div>
        {recent.length > 0 && (
          <div className="mt-2 flex flex-wrap items-center gap-1">
            <span className="text-[11px] text-neutral-600">最近：</span>
            {recent.slice(0, 10).map((r) => (
              <button
                key={r}
                onClick={() => fillFirstEmptyOpp(r)}
                className="flex items-center gap-1 rounded bg-neutral-800 px-1.5 py-0.5 text-[11px] hover:bg-neutral-700"
              >
                <PokeIcon species={r} />
                {localName('species', r, lang)}
              </button>
            ))}
          </div>
        )}
      </div>

      {/* matrix */}
      {myMons.length === 0 ? (
        <p className="text-sm text-neutral-500">尚無我方隊伍。<button onClick={() => setView('team')} className="text-violet-400 underline">前往隊伍建構</button></p>
      ) : filledOpps.length === 0 ? (
        <p className="text-sm text-neutral-500">輸入對手後即顯示倍率表。</p>
      ) : (
        <div className="overflow-x-auto">
          <div
            className="grid gap-0.5"
            style={{ gridTemplateColumns: `minmax(84px,auto) repeat(${filledOpps.length}, minmax(44px,1fr))` }}
          >
            {/* header row */}
            <div className="sticky left-0 z-10 bg-neutral-950" />
            {filledOpps.map((o) => (
              <div key={o.id} className="flex flex-col items-center p-1" title={localName('species', o.species, lang)}>
                <PokeIcon species={effectiveSpecies(o)} />
              </div>
            ))}

            {/* rows */}
            {myMons.map((mon) => {
              const atkTypes = attackingMoveTypes(mon.moves);
              return (
                <Row
                  key={mon.id}
                  monIcon={effectiveSpecies(mon)}
                  monName={localName('species', mon.species, lang)}
                  hasMoves={atkTypes.length > 0}
                  onNoMoves={() => setView('team')}
                  cells={filledOpps.map((o) => {
                    const sp = getSpecies(effectiveSpecies(o))!;
                    const best = bestMove(atkTypes, sp.types, {
                      defAbility: effOppAbility(o),
                      atkAbility: mon.ability,
                    });
                    return {
                      key: o.id,
                      best,
                      onClick: () => setSel({ monId: mon.id, oppId: o.id }),
                      active: sel?.monId === mon.id && sel?.oppId === o.id,
                    };
                  })}
                />
              );
            })}
          </div>
        </div>
      )}

      {/* colour legend */}
      {myMons.length > 0 && filledOpps.length > 0 && <Legend />}

      {/* expand panel */}
      {sel && <ExpandPanel monId={sel.monId} oppId={sel.oppId} onClose={() => setSel(null)} />}
    </div>
  );
}

function Legend() {
  const items = [4, 2, 1, 0.5, 0.25, 0];
  return (
    <div className="mt-2 flex flex-wrap items-center gap-1.5 text-[11px] text-neutral-500">
      <span>圖例：</span>
      {items.map((m) => {
        const st = multStyle(m);
        return (
          <span key={m} className="rounded px-1.5 py-0.5 font-semibold" style={{ background: st.bg, color: st.fg }}>
            {st.label}
          </span>
        );
      })}
      <span className="ml-1">點格可展開逐招並進入傷害細算</span>
    </div>
  );
}

interface CellData {
  key: string;
  best: { type: string; mult: number } | null;
  onClick: () => void;
  active: boolean;
}

function Row({
  monIcon, monName, hasMoves, onNoMoves, cells,
}: {
  monIcon: string; monName: string; hasMoves: boolean; onNoMoves: () => void; cells: CellData[];
}) {
  return (
    <>
      <div className="sticky left-0 z-10 flex items-center gap-1 bg-neutral-950 pr-1">
        <PokeIcon species={monIcon} />
        <span className="truncate text-xs text-neutral-300">{monName}</span>
      </div>
      {cells.map((c) => {
        if (!hasMoves) {
          return (
            <button key={c.key} onClick={onNoMoves} className="flex items-center justify-center bg-neutral-900 text-[10px] text-neutral-600">
              未設定<br />招式
            </button>
          );
        }
        const st = c.best ? multStyle(c.best.mult) : { bg: '#27272a', fg: '#666', label: '—' };
        return (
          <button
            key={c.key}
            onClick={c.onClick}
            className={`flex items-center justify-center text-xs font-semibold tabular-nums ${c.active ? 'ring-2 ring-violet-400' : ''}`}
            style={{ background: st.bg, color: st.fg, minHeight: 36 }}
          >{st.label}</button>
        );
      })}
    </>
  );
}

function ExpandPanel({ monId, oppId, onClose }: { monId: string; oppId: string; onClose: () => void }) {
  const lang = useStore((s) => s.lang);
  const team = useStore((s) => s.teams.find((t) => t.id === s.activeTeamId)!);
  const opp = useStore((s) => s.opponents.find((o) => o.id === oppId));
  const openCalc = useStore((s) => s.openCalc);
  const mon = team.mons.find((m) => m.id === monId);
  if (!mon || !opp) return null;
  const oppSp = getSpecies(effectiveSpecies(opp));
  if (!oppSp) return null;
  const defAbility = effOppAbility(opp);

  // Best damaging move to pre-select in the calculator.
  function bestMoveId(): string {
    const attacking = mon!.moves.filter((id) => { const m = getMove(id); return m && m.category !== 'Status'; });
    let best = ''; let bestMult = -1;
    for (const id of attacking) {
      const m = getMove(id)!;
      const mult = effectivenessWithAbilities(m.type, oppSp!.types, { defAbility, atkAbility: mon!.ability });
      if (mult > bestMult) { bestMult = mult; best = id; }
    }
    return best || attacking[0] || '';
  }

  function drill() {
    openCalc({
      attackerMonId: mon!.id,
      moveId: bestMoveId(),
      defSpecies: opp!.species,
      defForme: opp!.forme,
      defAbility,
    });
  }

  return (
    <div className="mt-3 rounded-xl bg-neutral-900 p-3 ring-1 ring-violet-500/40">
      <div className="mb-2 flex items-center justify-between">
        <div className="flex items-center gap-2 text-sm">
          <PokeIcon species={effectiveSpecies(mon)} />
          <span>{localName('species', mon.species, lang)}</span>
          <span className="text-neutral-500">→</span>
          <PokeIcon species={effectiveSpecies(opp)} />
          <span>{localName('species', opp.species, lang)}</span>
          <span className="text-xs text-neutral-500">（{oppSp.types.join(' / ')}）</span>
        </div>
        <button onClick={onClose} className="text-xs text-neutral-500 hover:text-neutral-300">✕</button>
      </div>

      <ul className="space-y-1">
        {[0, 1, 2, 3].map((i) => {
          const mv = mon.moves[i] ? getMove(mon.moves[i]) : null;
          if (!mv) return <li key={i} className="text-xs text-neutral-600">招式 {i + 1}：—</li>;
          if (mv.category === 'Status') {
            return (
              <li key={i} className="flex items-center gap-2 text-xs">
                <span className="flex-1">{localName('moves', mv.id, lang)}</span>
                <span className="rounded bg-neutral-700 px-1 text-[10px] text-neutral-400">變化</span>
              </li>
            );
          }
          const mult = effectivenessWithAbilities(mv.type, oppSp.types, { defAbility, atkAbility: mon.ability });
          const st = multStyle(mult);
          return (
            <li key={i} className="flex items-center gap-2 text-xs">
              <span className="flex-1">{localName('moves', mv.id, lang)}</span>
              <span className="text-neutral-500">{mv.type}</span>
              <span className="rounded px-1.5 py-0.5 font-semibold" style={{ background: st.bg, color: st.fg }}>{st.label}</span>
            </li>
          );
        })}
      </ul>
      {/* best summary */}
      <div className="mt-2 text-xs text-neutral-500">
        最佳：{(() => {
          const b = bestMove(attackingMoveTypes(mon.moves), oppSp.types, { defAbility, atkAbility: mon.ability });
          return b ? `${b.type} ${formatMult(b.mult)}` : '—';
        })()}
      </div>

      <button
        onClick={drill}
        className="mt-3 w-full rounded-lg bg-violet-600 py-2 text-sm font-medium text-white hover:bg-violet-500"
      >進入傷害細算 →</button>
    </div>
  );
}
