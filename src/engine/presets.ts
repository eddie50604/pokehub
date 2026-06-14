// Defender point-guess presets for the KO calculator (brief §3.3).
import type { StatsTable } from '@smogon/calc';

export interface DefPreset {
  key: string;
  label: string;
  points: Partial<StatsTable>;
  nature: string;
}

/**
 * Three presets keyed off the incoming move's category:
 *  1. 耐久無振 — no investment
 *  2. HP32 — max HP only
 *  3. HP32 + matching defence 32 + boosting nature
 */
export function defenderPresets(category: 'Physical' | 'Special' | 'Status'): DefPreset[] {
  const physical = category !== 'Special'; // status defaults to physical side
  const defStat = physical ? 'def' : 'spd';
  const defNature = physical ? 'Bold' : 'Calm'; // +def/-atk or +spd/-atk
  return [
    { key: 'none', label: '耐久無振', points: {}, nature: 'Hardy' },
    { key: 'hp', label: 'HP32', points: { hp: 32 }, nature: 'Hardy' },
    {
      key: 'full',
      label: physical ? 'HP32+防32' : 'HP32+特防32',
      points: { hp: 32, [defStat]: 32 } as Partial<StatsTable>,
      nature: defNature,
    },
  ];
}
