// Multiplier → cell colour + label (brief §3.2). Colours follow the spec
// (×4 deep red … ×0 black) and the text label is always kept for colour-blind
// safety.
export interface MultStyle {
  bg: string;
  fg: string;
  label: string;
}

export function formatMult(m: number): string {
  if (m === 0) return '×0';
  if (m === 0.25) return '×¼';
  if (m === 0.5) return '×½';
  if (m === 1) return '×1';
  if (m === 1.25) return '×1¼';
  if (m === 2) return '×2';
  if (m === 4) return '×4';
  return `×${Number.isInteger(m) ? m : m.toFixed(2).replace(/0+$/, '')}`;
}

export function multStyle(m: number): MultStyle {
  const label = formatMult(m);
  if (m === 0) return { bg: '#000000', fg: '#f87171', label };       // 黑
  if (m >= 4) return { bg: '#7f1d1d', fg: '#ffffff', label };        // 深紅
  if (m >= 2) return { bg: '#dc2626', fg: '#ffffff', label };        // 紅
  if (m > 1) return { bg: '#ef4444', fg: '#ffffff', label };         // 偏紅（1.25 等）
  if (m === 1) return { bg: '#e5e7eb', fg: '#111827', label };       // 白
  if (m >= 0.5) return { bg: '#9ca3af', fg: '#111827', label };      // 淺灰
  if (m > 0) return { bg: '#4b5563', fg: '#ffffff', label };         // 深灰（¼）
  return { bg: '#000000', fg: '#f87171', label };
}
