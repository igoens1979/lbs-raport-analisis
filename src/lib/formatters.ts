const idrFormatter = new Intl.NumberFormat('id-ID', {
  style: 'currency',
  currency: 'IDR',
  maximumFractionDigits: 0,
});

const numberFormatter = new Intl.NumberFormat('id-ID', { maximumFractionDigits: 0 });

const dateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'short',
  year: 'numeric',
});

const longDateFormatter = new Intl.DateTimeFormat('id-ID', {
  day: '2-digit',
  month: 'long',
  year: 'numeric',
});

/** Rp1.500.000 — one currency format used everywhere in the app. */
export function formatRupiah(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return idrFormatter.format(value);
}

/** Compact axis labels: 1,5 jt / 250 rb / 12. */
export function formatRupiahCompact(value: number): string {
  const abs = Math.abs(value);
  if (abs >= 1_000_000_000) return `${numberFormatter.format(value / 1_000_000_000)} M`;
  if (abs >= 1_000_000) return `${numberFormatter.format(value / 1_000_000)} jt`;
  if (abs >= 1_000) return `${numberFormatter.format(value / 1_000)} rb`;
  return numberFormatter.format(value);
}

export function formatNumber(value: number | null | undefined): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return numberFormatter.format(value);
}

export function formatPercent(value: number | null | undefined, digits = 1): string {
  if (value === null || value === undefined || !Number.isFinite(value)) return '—';
  return `${value.toFixed(digits)}%`;
}

/** ISO YYYY-MM-DD -> 04 Okt 2026. */
export function formatDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = parseISODate(iso);
  return parsed ? dateFormatter.format(parsed) : '—';
}

export function formatLongDate(iso: string | null | undefined): string {
  if (!iso) return '—';
  const parsed = parseISODate(iso);
  return parsed ? longDateFormatter.format(parsed) : '—';
}

function parseISODate(iso: string): Date | null {
  const match = /^(\d{4})-(\d{2})-(\d{2})/.exec(iso);
  if (!match) return null;
  const year = Number(match[1]);
  const month = Number(match[2]);
  const day = Number(match[3]);
  const date = new Date(year, month - 1, day);
  return Number.isNaN(date.getTime()) ? null : date;
}

export function todayISO(): string {
  const now = new Date();
  const offset = now.getTimezoneOffset() * 60_000;
  return new Date(now.getTime() - offset).toISOString().slice(0, 10);
}

export function daysBetween(fromISO: string, toISO: string): number {
  const from = parseISODate(fromISO);
  const to = parseISODate(toISO);
  if (!from || !to) return 0;
  return Math.round((to.getTime() - from.getTime()) / 86_400_000);
}
