import { formatRupiahCompact } from '../../lib/formatters';

export const CHART = {
  ink: '#141414',
  mute: '#8a8a8a',
  blue: '#1d5fbf',
  red: '#c4242a',
  grid: '#e5e5e5',
  pale: '#d4d4d4',
} as const;

export const axisTick = { fill: '#6b6b6b', fontSize: 12 } as const;

export const tooltipStyle = {
  background: '#ffffff',
  border: '1px solid #e6e6e6',
  borderRadius: 4,
  boxShadow: 'none',
  fontSize: 12,
  padding: '6px 10px',
} as const;

export function compactRupiahTick(value: number): string {
  return formatRupiahCompact(value);
}

/** Keep axis labels short so neighbouring ticks never collide. */
export function shortLabel(value: string, max = 14): string {
  return value.length > max ? `${value.slice(0, max - 1)}…` : value;
}

export interface LegendItem {
  label: string;
  value: string;
  color: string;
}

export function ChartLegend({ items }: { items: LegendItem[] }) {
  if (items.length === 0) return null;
  return (
    <ul className="mt-4 space-y-2">
      {items.map((item) => (
        <li key={item.label} className="flex items-center gap-2 text-[12px]">
          <span
            className="h-[6px] w-[6px] shrink-0 rounded-full"
            style={{ backgroundColor: item.color }}
            aria-hidden="true"
          />
          <span className="min-w-0 flex-1 truncate text-muted">{item.label}</span>
          <span className="num shrink-0 text-ink">{item.value}</span>
        </li>
      ))}
    </ul>
  );
}
