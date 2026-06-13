import type { StatsTable } from '@smogon/calc';
import { STAT_KEYS, champRealStat, realStatEv } from '../engine/champions';
import type { StatKey } from '../engine/champions';

const STAT_LABEL: Record<string, string> = {
  hp: 'HP', atk: '攻擊', def: '防禦', spa: '特攻', spd: '特防', spe: '速度',
};

interface Props {
  mode: 'champ' | 'ev';
  values: Partial<StatsTable>;
  baseStats: StatsTable;
  nature: string;
  onChange: (k: StatKey, v: number) => void;
}

/**
 * Stat allocation grid. Champions mode: 0–32 per stat, 66 total, step 1, shows
 * the resulting real stat. Legacy (EV) mode: 0–252 per stat, 510 total, step 4.
 */
export function StatSpread({ mode, values, baseStats, nature, onChange }: Props) {
  const perStatMax = mode === 'champ' ? 32 : 252;
  const total = mode === 'champ' ? 66 : 510;
  const step = mode === 'champ' ? 1 : 4;
  const spent = STAT_KEYS.reduce((s, k) => s + (values[k] ?? 0), 0);
  const remaining = total - spent;

  function set(k: StatKey, next: number) {
    const cur = values[k] ?? 0;
    const clampedSelf = Math.max(0, Math.min(perStatMax, next));
    // Don't let the team-wide total be exceeded.
    const delta = clampedSelf - cur;
    const allowed = delta > 0 ? Math.min(delta, remaining) : delta;
    onChange(k, cur + allowed);
  }

  return (
    <div>
      <div className="mb-1 flex items-center justify-between text-xs">
        <span className="text-neutral-400">
          {mode === 'champ' ? '能力點' : '努力值'}
        </span>
        <span className={remaining < 0 ? 'text-red-400' : 'text-neutral-400'}>
          剩餘 <span className="tabular-nums">{remaining}</span> / {total}
        </span>
      </div>
      {/* total budget bar */}
      <div className="mb-2 h-1.5 w-full overflow-hidden rounded bg-neutral-800">
        <div
          className="h-full rounded bg-violet-500"
          style={{ width: `${Math.min(100, (spent / total) * 100)}%` }}
        />
      </div>

      <div className="space-y-1">
        {STAT_KEYS.map((k) => {
          const v = values[k] ?? 0;
          const real =
            mode === 'champ'
              ? champRealStat(baseStats[k], k, v, nature)
              : realStatEv(baseStats[k], k, v, nature);
          return (
            <div key={k} className="flex items-center gap-1.5 text-xs">
              <span className="w-8 text-neutral-400">{STAT_LABEL[k]}</span>
              <span className="w-7 text-right tabular-nums text-neutral-500">{baseStats[k]}</span>
              <button
                onClick={() => set(k, v - step)}
                className="h-5 w-5 rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700 disabled:opacity-30"
                disabled={v <= 0}
              >−</button>
              <input
                value={v}
                onChange={(e) => set(k, parseInt(e.target.value || '0', 10) || 0)}
                className="w-9 rounded bg-neutral-800 px-1 py-0.5 text-center tabular-nums outline-none ring-1 ring-neutral-700 focus:ring-violet-500"
              />
              <button
                onClick={() => set(k, v + step)}
                className="h-5 w-5 rounded bg-neutral-800 text-neutral-300 hover:bg-neutral-700 disabled:opacity-30"
                disabled={remaining <= 0 || v >= perStatMax}
              >+</button>
              <div className="ml-1 h-1.5 flex-1 overflow-hidden rounded bg-neutral-800">
                <div
                  className="h-full rounded bg-emerald-500/70"
                  style={{ width: `${(v / perStatMax) * 100}%` }}
                />
              </div>
              <span className="w-9 text-right font-medium tabular-nums text-neutral-200">
                {real}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}
