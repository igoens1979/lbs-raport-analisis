export type ReportCategory = 'SURAT_JALAN' | 'OMZET' | 'INVOICE' | 'KEUANGAN';

export type CellValue = string | number | boolean | null;

/** A cleared, typed Excel row. Keys are the standard field names for a category. */
export type NormalizedRow = { row_index: number } & Record<string, CellValue>;

/** Original Excel header -> standard field name. Stored in reports.column_mapping. */
export type ColumnMapping = Record<string, string>;

export interface NameValue {
  name: string;
  value: number;
}

export interface TrendPoint {
  label: string;
  value: number;
}

export interface CustomerArRow {
  name: string;
  paid: number;
  outstanding: number;
}

export interface MonthlyCashRow {
  label: string;
  cashIn: number;
  cashOut: number;
  net: number;
}

export interface MetricsBase {
  category: ReportCategory;
  totalRows: number;
  periodStart: string | null;
  periodEnd: string | null;
  generatedAt: string;
}

export interface SuratJalanMetrics extends MetricsBase {
  category: 'SURAT_JALAN';
  totalDocuments: number;
  totalQty: number;
  successRate: number;
  deliveredCount: number;
  statusCounts: NameValue[];
  byCustomer: NameValue[];
}

export interface OmzetMetrics extends MetricsBase {
  category: 'OMZET';
  /** Set when omzet is calculated from another module instead of an Omzet sheet. */
  derivedFrom?: 'SURAT_JALAN' | 'INVOICE';
  totalOmzet: number;
  averageOrderValue: number;
  topCustomer: string | null;
  topProduct: string | null;
  topCustomers: NameValue[];
  topProducts: NameValue[];
  dailyTrend: TrendPoint[];
}

export interface InvoiceMetrics extends MetricsBase {
  category: 'INVOICE';
  totalTagihan: number;
  totalTerbayar: number;
  outstanding: number;
  overdue: number;
  byCustomer: CustomerArRow[];
  aging: NameValue[];
}

export interface KeuanganMetrics extends MetricsBase {
  category: 'KEUANGAN';
  cashIn: number;
  cashOut: number;
  netCashFlow: number;
  monthly: MonthlyCashRow[];
  expenseByCategory: NameValue[];
}

/** Discriminated union: narrow on `metrics.category` before reading its fields. */
export type ReportMetrics =
  | SuratJalanMetrics
  | OmzetMetrics
  | InvoiceMetrics
  | KeuanganMetrics;

export interface ReportRecord {
  id: string;
  user_id: string;
  category: ReportCategory;
  title: string;
  period_start: string | null;
  period_end: string | null;
  file_url: string | null;
  file_name: string | null;
  column_mapping: ColumnMapping;
  summary_metrics: ReportMetrics;
  row_count: number;
  created_at: string;
  rows?: NormalizedRow[];
}

export interface ParsedReport {
  sheetName?: string;
  category: ReportCategory;
  mapping: ColumnMapping;
  rows: NormalizedRow[];
  rawRows: Record<string, CellValue>[];
  fields: string[];
  periodStart: string | null;
  periodEnd: string | null;
  fileName: string;
  skippedFooterRows: number;
  skippedEmptyRows: number;
}

export type FieldType = 'text' | 'number' | 'currency' | 'date';

export interface FieldDefinition {
  key: string;
  label: string;
  type: FieldType;
  aliases: string[];
  required?: boolean;
}

export const CATEGORY_LABELS: Record<ReportCategory, string> = {
  SURAT_JALAN: 'Surat Jalan',
  OMZET: 'Omzet',
  INVOICE: 'Penagihan',
  KEUANGAN: 'Keuangan',
};

export const CATEGORY_HINTS: Record<ReportCategory, string> = {
  SURAT_JALAN: 'No surat jalan, tanggal kirim, pelanggan, barang, qty, status pengiriman, nomor polisi, driver',
  OMZET: 'Tanggal transaksi, no faktur, pelanggan, produk, qty, harga, total omzet',
  INVOICE: 'No invoice, jatuh tempo, pelanggan, nilai tagihan, terbayar, sisa tagihan',
  KEUANGAN: 'Tanggal, no bukti, kategori akun, keterangan, tipe, nominal',
};
