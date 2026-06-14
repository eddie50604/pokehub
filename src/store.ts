// Team state (zustand + localStorage). Full per-mon config: Champions points /
// nature / ability / 4 moves / item / Mega forme, plus a per-mon legacy mode
// (full EV/IV/Tera for HOME-expedition or SV individuals).
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StatsTable } from '@smogon/calc';
import type { Lang } from './engine/names';
import { getSpecies } from './engine/pkmn';

export interface MonSlot {
  id: string;            // unique slot id
  species: string;       // base species id, '' when empty
  forme?: string;        // selected forme id (Mega); falsy = base
  nature: string;
  points: Partial<StatsTable>; // Champions points 0–32
  ability?: string;
  item?: string;
  moves: string[];       // up to 4
  // Legacy ("傳統") mode — full manual EV/IV + Tera.
  legacy?: boolean;
  evs?: Partial<StatsTable>;
  ivs?: Partial<StatsTable>;
  tera?: string;
}

export interface Team {
  id: string;
  name: string;
  mons: MonSlot[];
}

/** Opponent slot for the 6×6 matrix — only species/forme are knowable; the
 *  assumed defensive ability is a user toggle (brief §3.2). */
export interface OppSlot {
  id: string;
  species: string;       // base species id, '' when empty
  forme?: string;        // assumed Mega forme
  assumeAbility?: string; // assumed defensive ability id (toId)
}

export type View = 'team' | 'matrix' | 'calc';

/** Damage-calculator working state (brief §3.3). Defender is editable and can be
 *  seeded from a 6×6 cell drill-down. */
export interface CalcState {
  attackerMonId: string;   // a filled mon from the active team
  moveId: string;          // chosen attacking move id
  defSpecies: string;
  defForme?: string;
  defAbility?: string;
  defItem?: string;
  defNature: string;
  defPoints: Partial<StatsTable>;
  defHpPercent: number;    // 0–100
  atkBoosts: Partial<StatsTable>;
  defBoosts: Partial<StatsTable>;
  weather?: string;
  terrain?: string;
  reflect: boolean;
  lightScreen: boolean;
  auroraVeil: boolean;
  gameType: 'Singles' | 'Doubles';
}

function defaultCalc(): CalcState {
  return {
    attackerMonId: '', moveId: '', defSpecies: '', defNature: 'Hardy',
    defPoints: {}, defHpPercent: 100, atkBoosts: {}, defBoosts: {},
    reflect: false, lightScreen: false, auroraVeil: false, gameType: 'Singles',
  };
}

export interface DrillParams {
  attackerMonId: string;
  moveId: string;
  defSpecies: string;
  defForme?: string;
  defAbility?: string;
}

const uid = () => Math.random().toString(36).slice(2, 9);

function emptyOpp(): OppSlot {
  return { id: uid(), species: '' };
}

export function emptyMon(): MonSlot {
  return { id: uid(), species: '', nature: 'Hardy', points: {}, moves: [] };
}

function newTeam(name = '我的隊伍'): Team {
  return { id: uid(), name, mons: Array.from({ length: 6 }, emptyMon) };
}

/** Effective species id fed to the engine (Mega forme overrides base). */
export const effectiveSpecies = (m: { species: string; forme?: string }): string =>
  m.forme || m.species;

interface AppState {
  lang: Lang;
  view: View;
  teams: Team[];
  activeTeamId: string;
  opponents: OppSlot[];
  recentOpponents: string[];
  setLang: (l: Lang) => void;
  setView: (v: View) => void;
  // team CRUD
  addTeam: () => void;
  deleteTeam: (id: string) => void;
  renameTeam: (id: string, name: string) => void;
  duplicateTeam: (id: string) => void;
  setActiveTeam: (id: string) => void;
  // mon ops
  setMonSpecies: (slotId: string, species: string) => void;
  updateMon: (slotId: string, patch: Partial<MonSlot>) => void;
  clearMon: (slotId: string) => void;
  // opponent ops
  setOpponentSpecies: (slotId: string, species: string) => void;
  updateOpponent: (slotId: string, patch: Partial<OppSlot>) => void;
  clearOpponent: (slotId: string) => void;
  resetOpponents: () => void;
  // calculator
  calc: CalcState;
  setCalc: (patch: Partial<CalcState>) => void;
  openCalc: (p: DrillParams) => void;
}

const initialTeam = newTeam();

export const useStore = create<AppState>()(
  persist(
    (set) => {
      // Mutate one mon in the active team.
      const mutateMon = (
        s: AppState,
        slotId: string,
        fn: (m: MonSlot) => MonSlot
      ): Pick<AppState, 'teams'> => ({
        teams: s.teams.map((t) =>
          t.id !== s.activeTeamId
            ? t
            : { ...t, mons: t.mons.map((m) => (m.id === slotId ? fn(m) : m)) }
        ),
      });

      return {
        lang: 'zh-Hant',
        view: 'team',
        teams: [initialTeam],
        activeTeamId: initialTeam.id,
        opponents: Array.from({ length: 6 }, emptyOpp),
        recentOpponents: [],
        setLang: (lang) => set({ lang }),
        setView: (view) => set({ view }),

        addTeam: () =>
          set((s) => {
            const t = newTeam(`隊伍 ${s.teams.length + 1}`);
            return { teams: [...s.teams, t], activeTeamId: t.id };
          }),
        deleteTeam: (id) =>
          set((s) => {
            if (s.teams.length <= 1) return s; // keep at least one
            const teams = s.teams.filter((t) => t.id !== id);
            const activeTeamId =
              s.activeTeamId === id ? teams[0].id : s.activeTeamId;
            return { teams, activeTeamId };
          }),
        renameTeam: (id, name) =>
          set((s) => ({ teams: s.teams.map((t) => (t.id === id ? { ...t, name } : t)) })),
        duplicateTeam: (id) =>
          set((s) => {
            const src = s.teams.find((t) => t.id === id);
            if (!src) return s;
            const copy: Team = {
              id: uid(),
              name: `${src.name} 複製`,
              mons: src.mons.map((m) => ({ ...m, id: uid() })),
            };
            return { teams: [...s.teams, copy], activeTeamId: copy.id };
          }),
        setActiveTeam: (id) => set({ activeTeamId: id }),

        setMonSpecies: (slotId, species) =>
          set((s) =>
            mutateMon(s, slotId, () => {
              const sp = getSpecies(species);
              return {
                ...emptyMon(),
                id: slotId,
                species,
                ability: sp?.abilities[0],
              };
            })
          ),
        updateMon: (slotId, patch) =>
          set((s) => mutateMon(s, slotId, (m) => ({ ...m, ...patch }))),
        clearMon: (slotId) =>
          set((s) => mutateMon(s, slotId, () => ({ ...emptyMon(), id: slotId }))),

        setOpponentSpecies: (slotId, species) =>
          set((s) => ({
            opponents: s.opponents.map((o) =>
              o.id === slotId ? { id: slotId, species } : o
            ),
            recentOpponents: species
              ? [species, ...s.recentOpponents.filter((r) => r !== species)].slice(0, 12)
              : s.recentOpponents,
          })),
        updateOpponent: (slotId, patch) =>
          set((s) => ({
            opponents: s.opponents.map((o) => (o.id === slotId ? { ...o, ...patch } : o)),
          })),
        clearOpponent: (slotId) =>
          set((s) => ({
            opponents: s.opponents.map((o) => (o.id === slotId ? emptyOpp() : o)),
          })),
        resetOpponents: () =>
          set({ opponents: Array.from({ length: 6 }, emptyOpp) }),

        calc: defaultCalc(),
        setCalc: (patch) => set((s) => ({ calc: { ...s.calc, ...patch } })),
        openCalc: (p) =>
          set({
            view: 'calc',
            calc: {
              ...defaultCalc(),
              attackerMonId: p.attackerMonId,
              moveId: p.moveId,
              defSpecies: p.defSpecies,
              defForme: p.defForme,
              defAbility: p.defAbility,
            },
          }),
      };
    },
    { name: 'pokehub-teams' }
  )
);
