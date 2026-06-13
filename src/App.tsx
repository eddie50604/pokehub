import { useStore } from './store';
import { SpeciesSelect } from './components/SpeciesSelect';
import { MonEditor } from './components/MonEditor';

function TeamBar() {
  const teams = useStore((s) => s.teams);
  const activeTeamId = useStore((s) => s.activeTeamId);
  const setActiveTeam = useStore((s) => s.setActiveTeam);
  const addTeam = useStore((s) => s.addTeam);
  const duplicateTeam = useStore((s) => s.duplicateTeam);
  const deleteTeam = useStore((s) => s.deleteTeam);
  const renameTeam = useStore((s) => s.renameTeam);
  const team = teams.find((t) => t.id === activeTeamId)!;
  const filled = team.mons.filter((m) => m.species).length;

  return (
    <div className="mb-3 flex flex-wrap items-center gap-2">
      <select
        value={activeTeamId}
        onChange={(e) => setActiveTeam(e.target.value)}
        className="rounded bg-neutral-800 px-2 py-1 text-sm ring-1 ring-neutral-700"
      >
        {teams.map((t) => (
          <option key={t.id} value={t.id}>{t.name}（{t.mons.filter((m) => m.species).length}/6）</option>
        ))}
      </select>
      <input
        value={team.name}
        onChange={(e) => renameTeam(team.id, e.target.value)}
        className="w-32 rounded bg-neutral-800 px-2 py-1 text-sm ring-1 ring-neutral-700 focus:ring-violet-500"
      />
      <button onClick={addTeam} className="rounded bg-neutral-800 px-2 py-1 text-xs hover:bg-neutral-700">＋ 新隊</button>
      <button onClick={() => duplicateTeam(team.id)} className="rounded bg-neutral-800 px-2 py-1 text-xs hover:bg-neutral-700">複製</button>
      <button
        onClick={() => { if (teams.length > 1 && confirm(`刪除「${team.name}」？`)) deleteTeam(team.id); }}
        disabled={teams.length <= 1}
        className="rounded bg-neutral-800 px-2 py-1 text-xs text-red-400 hover:bg-neutral-700 disabled:opacity-30"
      >刪除</button>
      <span className="ml-auto text-xs text-neutral-500">{filled}/6 隻</span>
    </div>
  );
}

export default function App() {
  const team = useStore((s) => s.teams.find((t) => t.id === s.activeTeamId)!);
  const lang = useStore((s) => s.lang);
  const setLang = useStore((s) => s.setLang);
  const setMonSpecies = useStore((s) => s.setMonSpecies);

  const langs: { id: typeof lang; label: string }[] = [
    { id: 'zh-Hant', label: '繁中' },
    { id: 'en', label: 'EN' },
    { id: 'ja', label: '日本語' },
  ];

  return (
    <div className="mx-auto max-w-md px-4 py-5 sm:max-w-4xl">
      <header className="mb-4 flex items-center justify-between">
        <div>
          <h1 className="text-lg font-bold">PokeHub · 對戰模組</h1>
          <p className="text-xs text-neutral-500">Day 2 — 隊伍建構</p>
        </div>
        <div className="flex gap-1">
          {langs.map((l) => (
            <button
              key={l.id}
              onClick={() => setLang(l.id)}
              className={`rounded px-2 py-1 text-xs ${
                lang === l.id ? 'bg-violet-600 text-white' : 'bg-neutral-800 text-neutral-400'
              }`}
            >{l.label}</button>
          ))}
        </div>
      </header>

      <TeamBar />

      <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-3">
        {team.mons.map((m) =>
          m.species ? (
            <MonEditor key={m.id} mon={m} />
          ) : (
            <div key={m.id} className="rounded-xl bg-neutral-900 p-3 ring-1 ring-neutral-800">
              <div className="mb-2 text-xs text-neutral-500">空格位</div>
              <SpeciesSelect onPick={(id) => setMonSpecies(m.id, id)} />
            </div>
          )
        )}
      </div>
    </div>
  );
}
