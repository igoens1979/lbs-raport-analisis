const MONTHS: Record<string, number> = {
  jan: 1, januari: 1, feb: 2, februari: 2, mar: 3, maret: 3, apr: 4, april: 4,
  mei: 5, may: 5, jun: 6, juni: 6, jul: 7, juli: 7, agu: 8, agust: 8,
  agustus: 8, aug: 8, sep: 9, sept: 9, september: 9, okt: 10, oktober: 10,
  oct: 10, nov: 11, november: 11, des: 12, desember: 12, dec: 12,
};

/** "Rp 1.500.000" / "IDR 1,500,000.00" / "(500.000)" -> 1500000 / -500000 */
export function parseCurrency(value: unknown): number {
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'boolean') return value ? 1 : 0;
  if (value === null || value === undefined) return 0;
  if (value instanceof Date) return 0;

  const text = String(value).trim();
  if (!text) return 0;

  const negative = /\(.*\)/.test(text) || /^-/.test(text) || /-$/.test(text);
  let cleaned = text.replace(/[^\d,.\-]/g, '');
  cleaned = cleaned.replace(/-/g, '');

  const lastDot = cleaned.lastIndexOf('.');
  const lastComma = cleaned.lastIndexOf(',');
  let thousands: RegExp;
  let decimal: RegExp;

  if (lastDot >= 0 && lastComma >= 0) {
    if (lastComma > lastDot) {
      thousands = /\./g;
      decimal = /,/g;
    } else {
      thousands = /,/g;
      decimal = /\./g;
    }
  } else if (lastComma >= 0) {
    const isDecimal = /,\d{1,2}$/.test(cleaned);
    thousands = isDecimal ? /^$|\u0000/g : /,/g;
    decimal = isDecimal ? /,/g : /^$|\u0000/g;
  } else if (lastDot >= 0) {
    const isDecimal = /\.\d{1,2}$/.test(cleaned);
    thousands = isDecimal ? /^$|\u0000/g : /\./g;
    decimal = isDecimal ? /\./g : /^$|\u0000/g;
  } else {
    thousands = /^$|\u0000/g;
    decimal = /^$|\u0000/g;
  }

  const normalized = cleaned.replace(thousands, '').replace(decimal, '.');
  const amount = Number.parseFloat(normalized);
  if (!Number.isFinite(amount)) return 0;
  return negative ? -amount : amount;
}

export function parseNumber(value: unknown): number {
  return parseCurrency(value);
}

const EXCEL_EPOCH = Date.UTC(1899, 11, 30);

/** Excel serial, Date object, ISO, DD/MM/YYYY, DD-MMM-YYYY -> ISO YYYY-MM-DD */
export function parseDate(value: unknown): string | null {
  if (value === null || value === undefined || value === '') return null;

  if (typeof value === 'number') {
    if (value < 1 || value > 2_958_465) return null;
    return new Date(EXCEL_EPOCH + Math.floor(value) * 86_400_000).toISOString().slice(0, 10);
  }
  if (value instanceof Date) {
    if (Number.isNaN(value.getTime())) return null;
    return `${value.getFullYear()}-${String(value.getMonth() + 1).padStart(2, '0')}-${String(value.getDate()).padStart(2, '0')}`;
  }

  const text = String(value).trim();
  if (!text) return null;

  const iso = /^(\d{4})-(\d{1,2})-(\d{1,2})/.exec(text);
  if (iso) return toISO(Number(iso[1]), Number(iso[2]), Number(iso[3]));

  const numeric = /^\d{5}(\.\d+)?$/.exec(text);
  if (numeric) return parseDate(Number(numeric[0]));

  const slash = /^(\d{1,2})[\/\-.](\d{1,2})[\/\-.](\d{2,4})(?:\s|$)/.exec(text);
  if (slash) {
    const a = Number(slash[1]);
    const b = Number(slash[2]);
    let year = Number(slash[3]);
    if (year < 100) year += year < 50 ? 2000 : 1900;
    // Indonesian reports use DD/MM/YYYY; only swap when the second part cannot be a month.
    let day = a;
    let month = b;
    if (a > 12) {
      day = a;
      month = b;
    } else if (b > 12) {
      day = b;
      month = a;
    }
    return toISO(year, month, day);
  }

  const named = /^(\d{1,2})[\s\-/]+([a-zA-Z]+)[.\s\-/]+(\d{4})/.exec(text);
  if (named) {
    const monthName = (named[2] ?? '').toLowerCase().replace(/\.$/, '');
    const month = MONTHS[monthName];
    if (month) return toISO(Number(named[3]), month, Number(named[1]));
  }

  const reversed = /^(\d{4})[\/\-.](\d{1,2})[\/\-.](\d{1,2})/.exec(text);
  if (reversed) return toISO(Number(reversed[1]), Number(reversed[2]), Number(reversed[3]));

  const parsed = new Date(text);
  if (!Number.isNaN(parsed.getTime())) {
    return `${parsed.getFullYear()}-${String(parsed.getMonth() + 1).padStart(2, '0')}-${String(parsed.getDate()).padStart(2, '0')}`;
  }
  return null;
}

function toISO(year: number, month: number, day: number): string | null {
  if (!Number.isInteger(year) || year < 1900 || year > 2100) return null;
  if (!Number.isInteger(month) || month < 1 || month > 12) return null;
  if (!Number.isInteger(day) || day < 1 || day > 31) return null;
  const date = new Date(Date.UTC(year, month - 1, day));
  if (date.getUTCFullYear() !== year || date.getUTCMonth() !== month - 1 || date.getUTCDate() !== day) {
    return null;
  }
  return date.toISOString().slice(0, 10);
}

export function sanitizeText(value: unknown): string {
  if (value === null || value === undefined) return '';
  if (value instanceof Date) return parseDate(value) ?? '';
  return String(value).trim();
}

const FOOTER_PATTERN = /^(grand\s*total|total\s*keseluruhan|sub\s*total|subtotal|total|jumlah|jumlah\s*total|totals)$/i;

/** Bottom Excel rows like "TOTAL"/"GRAND TOTAL" are audit-only and must be ignored. */
export function isFooterRow(values: unknown[]): boolean {
  const first = values.find((value) => value !== null && value !== undefined && String(value).trim() !== '');
  if (first === undefined) return false;
  return FOOTER_PATTERN.test(String(first).trim());
}

export function isEmptyRow(values: unknown[]): boolean {
  return values.every((value) => value === null || value === undefined || String(value).trim() === '');
}

export function toCellValue(value: unknown): string | number | boolean | null {
  if (value === null || value === undefined) return null;
  if (typeof value === 'string' || typeof value === 'number' || typeof value === 'boolean') return value;
  if (value instanceof Date) return parseDate(value) ?? '';
  return String(value);
}
