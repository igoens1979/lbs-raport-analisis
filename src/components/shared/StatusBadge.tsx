import { cn } from '../../lib/cn';

type Tone = 'neutral' | 'positive' | 'negative' | 'warning';

interface StatusBadgeProps {
  label: string;
  tone?: Tone;
  className?: string;
}

export function StatusBadge({ label, tone = 'neutral', className }: StatusBadgeProps) {
  return <span className={cn('pill', `pill-${tone}`, className)}>{label}</span>;
}

export function deliveryTone(status: string): Tone {
  const value = status.toLowerCase();
  if (/terkirim|delivered|selesai/.test(value)) return 'positive';
  if (/retur|batal|cancel|gagal/.test(value)) return 'negative';
  if (/pending|menunggu/.test(value)) return 'warning';
  return 'neutral';
}

export function paymentTone(status: string): Tone {
  const value = status.toLowerCase();
  if (/lunas/.test(value) && !/belum/.test(value)) return 'positive';
  if (/sebagian|partial/.test(value)) return 'warning';
  if (/belum|overdue|jatuh tempo/.test(value)) return 'negative';
  return 'neutral';
}
