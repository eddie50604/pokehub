import { useStore } from './store';
import { SpeciesSelect } from './components/SpeciesSelect';
import { PokeIcon } from './components/PokeIcon';
import { getSpecies } from './engine/pkmn';
import { localName } from './engine/names';
import { STAT_KEYS } from './engine/champions';

const STAT_LABEL: Record<string, string> = {
  hp: 'HP', atk: '攻擊', def: '防禦', spa: '特攻', spd: '特防', spe: '速度',
};

function StatBar({ value }: { value: number }) {
  const pct = Math.min(100, (value / 200) * 100);
  const hue = Math.round((Math.min(value, 160) / 160) * 120); // red→green
  return (
    <div className="h-2 flex-1 rounded bg-neutral-800">
      <div
        className="h-full rounded"
        style={{ width: `${pct}%`, background: `hsl(${hue} 70% 45%)` }}
      />
    </div>
  );
}

function MonCard({ slotId }: { slotId: string }) {
  const lang = useStore((s) => s.lang);
  const team = useStore((s) => s.teams.find((t) => t.id === s.activeTeamId)!);
  const setMonSpecies = useStore((s) => s.setMonSpecies);
  const clearMon = useStore((s) => s.clearMon);

  const mon = team.mons.find((m) => m.id === slotId)!;
  const sp = mon.species ? getSpecies(mon.species) : null;

  return (
    <div className="rounded-xl bg-neutral-900 p-3 ring-1 ring-neutral-800">
      {sp ? (
        <div>
          <div className="mb-2 flex items-center gap-2">
            <PokeIcon species={mon.species} />
            <div className="flex-1">
              <div className="text-sm font-medium">{localName('species', mon.species, lang)}</div>
              <div className="text-xs text-neutral-500">
                #{sp.num} · {sp.types.join(' / ')} · BST {sp.bst}
              </div>
            </div>
            <button
              onClick={() => clearMon(slotId)}
              className="rounded px-2 py-1 text-xs text-neutral-400 hover:bg-neutral-800"
            >
              清除
            </button>
          </div>
          <div className="space-y-1">
            {STAT_KEYS.map((k) => (
              <div key={k} className="flex items-center gap-2 text-xs">
                <span className="w-8 text-neutral-400">{STAT_LABEL[k]}</span>
                <span className="w-8 text-right tabular-nums text-neutral-300">{sp.baseStats[k]}</span>
                <StatBar value={sp.baseStats[k]} />
              </div>
            ))}
          </div>
          <div className="mt-2 text-xs text-neutral-600">
            特性池：{sp.abilities.map((a) => localName('abilities', a, lang)).join('、')}
          </div>
        </div>
      ) : (
        <div className="space-y-2">
          <div className="text-xs text-neutral-500">空格位</div>
          <SpeciesSelect onPick={(id) => setMonSpecies(slotId, id)} />
        </div>
      )}
    </div>
  );
}

export default function App() {
  const team = useStore((s) => s.teams.find((t) => t.id === s.activeTeamId)!);
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);

  const langs: { id: typeof lang; label: string }[] = [
    { id: 'zh-Hant', label: '繁中' },
    { id: 'en', label: 'EN' },
    { id: 'ja', label: '日本語' },
  ];

  return (
    <div className="mx-auto max-w-md px-4 py-5 sm:max-w-3xl">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">PokeHub · 對戰模組</h1>
          <p className="text-xs text-neutral-500">Day 1 — 隊伍建構骨架</p>
        </div>
        <div className="flex gap-1">
          {langs.map((l) => (
            <button
              key={l.id}
              onClick={() => setLang(l.id)}
              className={`rounded px-2 py-1 text-xs ${
                lang === l.id ? 'bg-violet-600 text-white' : 'bg-neutral-800 text-neutral-400'
              }`}
            >
              {l.label}
            </button>
          ))}
        </div>
      </header>

      <h2 className="mb-2 text-sm font-medium text-neutral-300">{team.name}</h2>
      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
        {team.mons.map((m) => (
          <MonCard key={m.id} slotId={m.id} />
        ))}
      </div>
    </div>
  );
}
