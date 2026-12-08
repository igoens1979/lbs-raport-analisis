import { daysBetween, todayISO } from './formatters';
import { parseCurrency } from './sanitizers';
import type {
  CustomerArRow,
  InvoiceMetrics,
  KeuanganMetrics,
  NameValue,
  NormalizedRow,
  OmzetMetrics,
  ReportCategory,
  ReportMetrics,
  SuratJalanMetrics,
  TrendPoint,
} from '../types/report.types';

function text(row: NormalizedRow, key: string): string {
  const value = row[key];
  if (typeof value === 'string') return value.trim();
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function number(row: NormalizedRow, key: string): number {
  const value = row[key];
  if (typeof value === 'number') return Number.isFinite(value) ? value : 0;
  if (typeof value === 'string') return parseCurrency(value);
  return 0;
}

function isoDate(row: NormalizedRow, key: string): string | null {
  const value = row[key];
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function period(rows: NormalizedRow[], dateField: string): { start: string | null; end: string | null } {
  const dates = rows
    .map((row) => isoDate(row, dateField))
    .filter((value): value is string => value !== null)
    .sort();
  return { start: dates[0] ?? null, end: dates[dates.length - 1] ?? null };
}

function rank(entries: Map<string, number>, limit: number): NameValue[] {
  return [...entries.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, limit);
}

function addTo(map: Map<string, number>, key: string, value: number): void {
  if (!key) return;
  map.set(key, (map.get(key) ?? 0) + value);
}

function base(rows: NormalizedRow[], dateField: string) {
  const p = period(rows, dateField);
  return {
    totalRows: rows.length,
    periodStart: p.start,
    periodEnd: p.end,
    generatedAt: new Date().toISOString(),
  };
}

function deliveryStatus(value: string): string {
  const v = value.toLowerCase();
  if (/terkirim|delivered|selesai|success|diterima/.test(v)) return 'Terkirim';
  if (/pending|menunggu|process|proses/.test(v)) return 'Pending';
  if (/retur|return|batal|cancel|gagal|failed/.test(v)) return 'Retur / Batal';
  return 'Lainnya';
}

export function calculateSuratJalan(rows: NormalizedRow[]): SuratJalanMetrics {
  const documents = new Set(rows.map((row) => text(row, 'no_surat_jalan')).filter(Boolean));
  const customerTotals = new Map<string, number>();
  const statusTotals = new Map<string, number>();
  let totalQty = 0;
  let delivered = 0;
  let knownStatus = 0;

  for (const row of rows) {
    const qty = number(row, 'qty');
    totalQty += qty;
    addTo(customerTotals, text(row, 'nama_pelanggan'), qty);
    const status = deliveryStatus(text(row, 'status_pengiriman'));
    if (status !== 'Lainnya' || text(row, 'status_pengiriman')) {
      addTo(statusTotals, status, 1);
    }
    if (status !== 'Lainnya') knownStatus += 1;
    if (status === 'Terkirim') delivered += 1;
  }

  return {
    category: 'SURAT_JALAN',
    ...base(rows, 'tanggal_kirim'),
    totalDocuments: documents.size,
    totalQty,
    deliveredCount: delivered,
    successRate: knownStatus === 0 ? 0 : (delivered / knownStatus) * 100,
    statusCounts: rank(statusTotals, 5),
    byCustomer: rank(customerTotals, 5),
  };
}

interface OmzetSource {
  dateField: string;
  orderField: string;
  productFields: string[];
  amountOf: (row: NormalizedRow) => number;
  derivedFrom?: OmzetMetrics['derivedFrom'];
}

function amountFromOmzetSheet(row: NormalizedRow): number {
  const explicit = number(row, 'total_omzet');
  const calculated = number(row, 'qty') * number(row, 'harga_satuan') - number(row, 'diskon');
  return explicit !== 0 ? explicit : calculated;
}

function buildOmzetMetrics(rows: NormalizedRow[], source: OmzetSource): OmzetMetrics {
  const customerTotals = new Map<string, number>();
  const productTotals = new Map<string, number>();
  const dailyTotals = new Map<string, number>();
  const orders = new Set<string>();
  let totalOmzet = 0;

  for (const row of rows) {
    const amount = source.amountOf(row);
    totalOmzet += amount;
    addTo(customerTotals, text(row, 'nama_pelanggan'), amount);
    const product = source.productFields.map((field) => text(row, field)).find(Boolean) ?? '';
    addTo(productTotals, product, amount);
    const date = isoDate(row, source.dateField);
    if (date) addTo(dailyTotals, date, amount);
    const order = text(row, source.orderField);
    if (order) orders.add(order);
  }

  const dailyTrend: TrendPoint[] = [...dailyTotals.entries()]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([label, value]) => ({ label, value }));
  const topCustomers = rank(customerTotals, 5);
  const topProducts = rank(productTotals, 5);

  return {
    category: 'OMZET',
    ...base(rows, source.dateField),
    ...(source.derivedFrom ? { derivedFrom: source.derivedFrom } : {}),
    totalOmzet,
    averageOrderValue: orders.size === 0 ? 0 : totalOmzet / orders.size,
    topCustomer: topCustomers[0]?.name ?? null,
    topProduct: topProducts[0]?.name ?? null,
    topCustomers,
    topProducts,
    dailyTrend,
  };
}

const OMZET_SHEET_SOURCE: OmzetSource = {
  dateField: 'tanggal_transaksi',
  orderField: 'no_faktur',
  productFields: ['nama_produk', 'nama_barang'],
  amountOf: amountFromOmzetSheet,
};

const SURAT_JALAN_SOURCE: OmzetSource = {
  dateField: 'tanggal_kirim',
  orderField: 'no_surat_jalan',
  productFields: ['nama_barang', 'nama_produk'],
  derivedFrom: 'SURAT_JALAN',
  amountOf: (row) => {
    const explicit = number(row, 'total_omzet');
    if (explicit !== 0) return explicit;
    return Math.max(0, number(row, 'qty') * number(row, 'harga_satuan') - number(row, 'diskon'));
  },
};

const INVOICE_SOURCE: OmzetSource = {
  dateField: 'tanggal_invoice',
  orderField: 'no_invoice',
  productFields: ['nama_produk', 'nama_barang'],
  derivedFrom: 'INVOICE',
  amountOf: (row) => number(row, 'nilai_tagihan'),
};

export function calculateOmzet(rows: NormalizedRow[]): OmzetMetrics {
  return buildOmzetMetrics(rows, OMZET_SHEET_SOURCE);
}

/** Omzet computed from delivery rows when no separate Omzet sheet is present. */
export function deriveOmzetFromSuratJalan(rows: NormalizedRow[]): OmzetMetrics | null {
  const hasValue = rows.some((row) => SURAT_JALAN_SOURCE.amountOf(row) > 0);
  return hasValue ? buildOmzetMetrics(rows, SURAT_JALAN_SOURCE) : null;
}

/** Last-resort omzet estimate from issued invoices. */
export function deriveOmzetFromInvoice(rows: NormalizedRow[]): OmzetMetrics | null {
  const hasValue = rows.some((row) => number(row, 'nilai_tagihan') > 0);
  return hasValue ? buildOmzetMetrics(rows, INVOICE_SOURCE) : null;
}

export function calculateInvoice(rows: NormalizedRow[]): InvoiceMetrics {
  const today = todayISO();
  const customers = new Map<string, CustomerArRow>();
  const agingTotals = new Map<string, number>([
    ['Belum jatuh tempo', 0],
    ['1–30 hari', 0],
    ['31–60 hari', 0],
    ['> 60 hari', 0],
  ]);
  let totalTagihan = 0;
  let totalTerbayar = 0;
  let outstanding = 0;
  let overdue = 0;

  for (const row of rows) {
    const tagihan = number(row, 'nilai_tagihan');
    const hasSisa = Object.prototype.hasOwnProperty.call(row, 'sisa_tagihan');
    const hasPaid = Object.prototype.hasOwnProperty.call(row, 'jumlah_terbayar');
    let sisa = hasSisa ? number(row, 'sisa_tagihan') : Math.max(0, tagihan);
    let paid = hasPaid ? number(row, 'jumlah_terbayar') : Math.max(0, tagihan - sisa);
    if (hasSisa && hasPaid && !hasOwnPropertyValue(row, 'sisa_tagihan') && !hasOwnPropertyValue(row, 'jumlah_terbayar')) {
      sisa = Math.max(0, tagihan - paid);
    }
    if (sisa < 0) sisa = 0;
    if (paid < 0) paid = 0;

    totalTagihan += tagihan;
    totalTerbayar += paid;
    outstanding += sisa;

    const name = text(row, 'nama_pelanggan');
    const entry = customers.get(name) ?? { name, paid: 0, outstanding: 0 };
    entry.paid += paid;
    entry.outstanding += sisa;
    customers.set(name, entry);

    const due = isoDate(row, 'tanggal_jatuh_tempo');
    if (sisa > 0 && due && due < today) {
      overdue += sisa;
      const days = daysBetween(due, today);
      const bucket = days <= 30 ? '1–30 hari' : days <= 60 ? '31–60 hari' : '> 60 hari';
      agingTotals.set(bucket, (agingTotals.get(bucket) ?? 0) + sisa);
    } else if (sisa > 0) {
      agingTotals.set('Belum jatuh tempo', (agingTotals.get('Belum jatuh tempo') ?? 0) + sisa);
    }
  }

  return {
    category: 'INVOICE',
    ...base(rows, 'tanggal_invoice'),
    totalTagihan,
    totalTerbayar,
    outstanding,
    overdue,
    byCustomer: [...customers.values()]
      .sort((a, b) => b.outstanding - a.outstanding)
      .slice(0, 8),
    aging: [...agingTotals.entries()].map(([name, value]) => ({ name, value })),
  };
}

function hasOwnPropertyValue(row: NormalizedRow, key: string): boolean {
  const value = row[key];
  return value !== null && value !== '' && value !== undefined;
}

function cashDirection(row: NormalizedRow): 'in' | 'out' {
  const type = text(row, 'tipe').toLowerCase();
  if (/masuk|debit|income|pemasukan|penerimaan|pendapatan/.test(type)) return 'in';
  if (/keluar|kredit|expense|pengeluaran|biaya/.test(type)) return 'out';
  return number(row, 'nominal') < 0 ? 'out' : 'in';
}

export function calculateKeuangan(rows: NormalizedRow[]): KeuanganMetrics {
  const monthly = new Map<string, { label: string; cashIn: number; cashOut: number; net: number }>();
  const expenseCategories = new Map<string, number>();
  let cashIn = 0;
  let cashOut = 0;

  for (const row of rows) {
    const amount = Math.abs(number(row, 'nominal'));
    const direction = cashDirection(row);
    if (direction === 'in') cashIn += amount;
    else {
      cashOut += amount;
      addTo(expenseCategories, text(row, 'kategori_akun') || 'Tanpa kategori', amount);
    }
    const date = isoDate(row, 'tanggal');
    if (date) {
      const label = date.slice(0, 7);
      const entry = monthly.get(label) ?? { label, cashIn: 0, cashOut: 0, net: 0 };
      if (direction === 'in') entry.cashIn += amount;
      else entry.cashOut += amount;
      entry.net = entry.cashIn - entry.cashOut;
      monthly.set(label, entry);
    }
  }

  return {
    category: 'KEUANGAN',
    ...base(rows, 'tanggal'),
    cashIn,
    cashOut,
    netCashFlow: cashIn - cashOut,
    monthly: [...monthly.values()].sort((a, b) => a.label.localeCompare(b.label)),
    expenseByCategory: rank(expenseCategories, 6),
  };
}

export function calculateMetrics(category: ReportCategory, rows: NormalizedRow[]): ReportMetrics {
  switch (category) {
    case 'SURAT_JALAN':
      return calculateSuratJalan(rows);
    case 'OMZET':
      return calculateOmzet(rows);
    case 'INVOICE':
      return calculateInvoice(rows);
    case 'KEUANGAN':
      return calculateKeuangan(rows);
  }
}

export function emptyMetrics(category: ReportCategory): ReportMetrics {
  return calculateMetrics(category, []);
}

export function makeTitle(category: ReportCategory, start: string | null, end: string | null, fileName: string): string {
  const labels: Record<ReportCategory, string> = {
    SURAT_JALAN: 'Laporan Surat Jalan',
    OMZET: 'Laporan Omzet',
    INVOICE: 'Laporan Penagihan',
    KEUANGAN: 'Laporan Keuangan',
  };
  if (start && end) return `${labels[category]} · ${start} s.d. ${end}`;
  const base = fileName.replace(/\.[^.]+$/, '').replace(/[_-]+/g, ' ').trim();
  return base ? `${labels[category]} · ${base}` : labels[category];
}
