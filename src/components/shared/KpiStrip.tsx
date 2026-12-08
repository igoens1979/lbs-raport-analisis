import type { ReactNode } from 'react';
import { cn } from '../../lib/cn';

export interface KpiItem {
  label: string;
  value: ReactNode;
  note?: string;
  tone?: 'default' | 'positive' | 'negative';
}

interface KpiStripProps {
  items: KpiItem[];
  leadIndex?: number;
  className?: string;
}

function gridClass(count: number): string {
  if (count <= 1) return 'grid-cols-1';
  if (count === 2) return 'grid-cols-1 sm:grid-cols-2';
  if (count === 3) return 'grid-cols-1 sm:grid-cols-3';
  return 'grid-cols-2 lg:grid-cols-4';
}

export function KpiStrip({ items, leadIndex = 0, className }: KpiStripProps) {
  if (items.length === 0) return null;
  return (
    <div
      className={cn(
        'grid gap-px overflow-hidden rounded-card border border-line bg-rule',
        gridClass(items.length),
        className,
      )}
    >
      {items.map((item, index) => (
        <div key={item.label} className="min-w-0 bg-surface px-3 py-4 sm:px-5">
          <p className="section-label">{item.label}</p>
          <p
            className={cn(
              'num mt-2 truncate tracking-[-0.02em]',
              index === leadIndex
                ? 'text-[22px] font-normal leading-7 sm:text-[30px] sm:leading-9'
                : 'text-[18px] font-normal leading-6 sm:text-[24px] sm:leading-8',
              item.tone === 'positive' && 'text-positive',
              item.tone === 'negative' && 'text-negative',
            )}
            title={typeof item.value === 'string' ? item.value : undefined}
          >
            {item.value}
          </p>
          {item.note && <p className="mt-1 truncate text-[12px] text-muted">{item.note}</p>}
        </div>
      ))}
    </div>
  );
}
