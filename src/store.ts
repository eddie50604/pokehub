// Team state (zustand + localStorage). Day 1: minimal slots; Day 2 fills in the
// full per-mon config (Mega/nature/points/ability/moves/item).
import { create } from 'zustand';
import { persist } from 'zustand/middleware';
import type { StatsTable } from '@smogon/calc';
import type { Lang } from './engine/names';

export interface MonSlot {
  id: string;            // unique slot id
  species: string;       // Showdown id, '' when empty
  nature: string;
  points: Partial<StatsTable>;
  ability?: string;
  item?: string;
  moves: string[];       // up to 4
}

export interface Team {
  id: string;
  name: string;
  mons: MonSlot[];
}

const uid = () => Math.random().toString(36).slice(2, 9);

export function emptyMon(): MonSlot {
  return { id: uid(), species: '', nature: 'Hardy', points: {}, moves: [] };
}

function newTeam(name = '我的隊伍'): Team {
  return { id: uid(), name, mons: Array.from({ length: 6 }, emptyMon) };
}

interface AppState {
  lang: Lang;
  teams: Team[];
  activeTeamId: string;
  setLang: (l: Lang) => void;
  activeTeam: () => Team;
  addTeam: () => void;
  setMonSpecies: (slotId: string, species: string) => void;
  clearMon: (slotId: string) => void;
}

const initialTeam = newTeam();

export const useStore = create<AppState>()(
  persist(
    (set, get) => ({
      lang: 'zh-Hant',
      teams: [initialTeam],
      activeTeamId: initialTeam.id,
      setLang: (lang) => set({ lang }),
      activeTeam: () => {
        const { teams, activeTeamId } = get();
        return teams.find((t) => t.id === activeTeamId) ?? teams[0];
      },
      addTeam: () =>
        set((s) => {
          const t = newTeam(`隊伍 ${s.teams.length + 1}`);
          return { teams: [...s.teams, t], activeTeamId: t.id };
        }),
      setMonSpecies: (slotId, species) =>
        set((s) => ({
          teams: s.teams.map((t) =>
            t.id !== s.activeTeamId
              ? t
              : {
                  ...t,
                  mons: t.mons.map((m) =>
                    m.id === slotId ? { ...m, species } : m
                  ),
                }
          ),
        })),
      clearMon: (slotId) =>
        set((s) => ({
          teams: s.teams.map((t) =>
            t.id !== s.activeTeamId
              ? t
              : { ...t, mons: t.mons.map((m) => (m.id === slotId ? emptyMon() : m)) }
          ),
        })),
    }),
    { name: 'pokehub-teams' }
  )
);
