import { cn } from '../../lib/cn';
import { formatRupiah, formatRupiahCompact } from '../../lib/formatters';

interface CurrencyDisplayProps {
  value: number | null | undefined;
  compact?: boolean;
  className?: string;
}

export function CurrencyDisplay({ value, compact = false, className }: CurrencyDisplayProps) {
  if (!compact) {
    return <span className={cn('num', className)}>{formatRupiah(value)}</span>;
  }
  const amount = value ?? 0;
  const compactText = formatRupiahCompact(amount);
  return (
    <span className={cn('num', className)}>
      {amount < 0 ? `-Rp ${compactText.slice(1)}` : `Rp ${compactText}`}
    </span>
  );
}
