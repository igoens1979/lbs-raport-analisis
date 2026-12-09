import { normalizeHeader } from './columnMappings';
import { isEmptyRow, isFooterRow, parseCurrency, parseDate, parseNumber, sanitizeText } from './sanitizers';
import type { CellValue } from '../types/report.types';
import type { CrmAnalysis, CrmFieldSpec, CrmRow, CrmSheetAnalysis, CrmSheetKind } from '../types/crm.types';

export const CRM_MENU_LABELS: Record<CrmSheetKind, string> = {
  delivery: 'Surat Jalan',
  deliverySummary: 'SJ per Pelanggan',
  invoice: 'Invoice',
  invoiceSummary: 'Invoice per Pelanggan',
  cash: 'Kas Keuangan',
  mandiri: 'Bank Mandiri',
  bca: 'Bank BCA',
  kasOperasional: 'Kas Operasional',
  expenseCategory: 'Kategori Pengeluaran',
};

const DELIVERY_FIELDS: CrmFieldSpec[] = [
  { key: 'no_sj', label: 'No SJ', type: 'text', aliases: ['no sj', 'nomor sj'] },
  { key: 'tanggal', label: 'Tanggal', type: 'date', aliases: ['tanggal', 'tgl'] },
  { key: 'pelanggan', label: 'Pelanggan', type: 'text', aliases: ['pelanggan', 'customer'] },
  { key: 'komoditas', label: 'Komoditas', type: 'text', aliases: ['komoditas', 'barang', 'produk'] },
  { key: 'volume', label: 'Volume (m³)', type: 'number', aliases: ['volume m', 'volume', 'volume m3'] },
  { key: 'trips', label: 'Trips', type: 'number', aliases: ['trips', 'trip'] },
  { key: 'nopol', label: 'Kendaraan (Nopol)', type: 'text', aliases: ['kendaraan nopol', 'kendaraan', 'nopol', 'no polisi'] },
  { key: 'driver', label: 'Sopir (Driver)', type: 'text', aliases: ['sopir driver', 'sopir', 'driver'] },
  { key: 'nilai', label: 'Nilai (Rp)', type: 'currency', aliases: ['nilai rp', 'nilai'] },
  { key: 'no_invoice', label: 'No Invoice', type: 'text', aliases: ['no invoice', 'invoice'] },
  { key: 'status', label: 'Status', type: 'text', aliases: ['status'] },
];

const DELIVERY_SUMMARY_FIELDS: CrmFieldSpec[] = [
  { key: 'pelanggan', label: 'Pelanggan', type: 'text', aliases: ['pelanggan'] },
  { key: 'total_sj', label: 'Total SJ', type: 'number', aliases: ['total sj'] },
  { key: 'volume', label: 'Volume (m³)', type: 'number', aliases: ['volume m', 'volume'] },
  { key: 'nilai', label: 'Nilai (Rp)', type: 'currency', aliases: ['nilai rp', 'nilai'] },
  { key: 'dikirim', label: 'Dikirim', type: 'number', aliases: ['dikirim'] },
  { key: 'diinvoice', label: 'Doinvoice', type: 'number', aliases: ['diinvoice'] },
  { key: 'dibayar', label: 'Dibayar (Cash)', type: 'number', aliases: ['dibayar cash', 'dibayar'] },
  { key: 'bayar_sebagian', label: 'Bayar Sebagian', type: 'number', aliases: ['bayar sebagian'] },
  { key: 'lunas', label: 'Lunas', type: 'number', aliases: ['lunas'] },
];

const INVOICE_FIELDS: CrmFieldSpec[] = [
  { key: 'no_invoice', label: 'No Invoice', type: 'text', aliases: ['no invoice', 'invoice'] },
  { key: 'tanggal', label: 'Tanggal', type: 'date', aliases: ['tanggal', 'tgl'] },
  { key: 'jatuh_tempo', label: 'Jatuh Tempo', type: 'date', aliases: ['jatuh tempo', 'tempo'] },
  { key: 'pelanggan', label: 'Pelanggan', type: 'text', aliases: ['pelanggan'] },
  { key: 'dpp', label: 'DPP (Rp)', type: 'currency', aliases: ['dpp rp', 'dpp'] },
  { key: 'ppn', label: 'PPN (Rp)', type: 'currency', aliases: ['ppn rp', 'ppn'] },
  { key: 'total', label: 'Total (Rp)', type: 'currency', aliases: ['total rp', 'total'] },
  { key: 'status', label: 'Status', type: 'text', aliases: ['status'] },
];

const INVOICE_SUMMARY_FIELDS: CrmFieldSpec[] = [
  { key: 'pelanggan', label: 'Pelanggan', type: 'text', aliases: ['pelanggan'] },
  { key: 'no_invoice', label: 'No Invoice', type: 'text', aliases: ['no invoice'] },
  { key: 'no_sj', label: 'No Surat Jalan', type: 'text', aliases: ['no surat jalan', 'no sj'] },
  { key: 'total', label: 'Total (Rp)', type: 'currency', aliases: ['total rp', 'total'] },
  { key: 'status', label: 'Status', type: 'text', aliases: ['status'] },
];

const CASH_FIELDS: CrmFieldSpec[] = [
  { key: 'tanggal', label: 'Tanggal', type: 'date', aliases: ['tanggal', 'tgl'] },
  { key: 'rekening', label: 'Rekening', type: 'text', aliases: ['rekening', 'akun'] },
  { key: 'deskripsi', label: 'Deskripsi', type: 'text', aliases: ['deskripsi', 'keterangan'] },
  { key: 'kategori', label: 'Kategori', type: 'text', aliases: ['kategori'] },
  { key: 'masuk', label: 'Masuk (Rp)', type: 'currency', aliases: ['masuk rp', 'masuk', 'pemasukan'] },
  { key: 'keluar', label: 'Keluar (Rp)', type: 'currency', aliases: ['keluar rp', 'keluar', 'pengeluaran'] },
];

const ACCOUNT_FIELDS: CrmFieldSpec[] = [
  { key: 'tanggal', label: 'Tanggal', type: 'date', aliases: ['tanggal', 'tgl'] },
  { key: 'deskripsi', label: 'Deskripsi', type: 'text', aliases: ['deskripsi', 'keterangan'] },
  { key: 'kategori', label: 'Kategori', type: 'text', aliases: ['kategori'] },
  { key: 'masuk', label: 'Masuk (Rp)', type: 'currency', aliases: ['masuk rp', 'masuk'] },
  { key: 'keluar', label: 'Keluar (Rp)', type: 'currency', aliases: ['keluar rp', 'keluar'] },
];

const EXPENSE_FIELDS: CrmFieldSpec[] = [
  { key: 'kategori', label: 'Kategori', type: 'text', aliases: ['kategori'] },
  { key: 'jumlah_transaksi', label: 'Jumlah Transaksi', type: 'number', aliases: ['jumlah transaksi'] },
  { key: 'total_keluar', label: 'Total Keluar (Rp)', type: 'currency', aliases: ['total keluar rp', 'total keluar'] },
];

export const CRM_FIELDS: Record<CrmSheetKind, CrmFieldSpec[]> = {
  delivery: DELIVERY_FIELDS,
  deliverySummary: DELIVERY_SUMMARY_FIELDS,
  invoice: INVOICE_FIELDS,
  invoiceSummary: INVOICE_SUMMARY_FIELDS,
  cash: CASH_FIELDS,
  mandiri: ACCOUNT_FIELDS,
  bca: ACCOUNT_FIELDS,
  kasOperasional: ACCOUNT_FIELDS,
  expenseCategory: EXPENSE_FIELDS,
};

export function detectCrmKind(sheetName: string): CrmSheetKind | null {
  const name = sheetName.toLowerCase();
  if (name.includes('mandiri')) return 'mandiri';
  if (name.includes('bca')) return 'bca';
  if (name.includes('kategori pengeluaran')) return 'expenseCategory';
  if (name.includes('inv per pelanggan')) return 'invoiceSummary';
  if (name.includes('invoice')) return 'invoice';
  if (name.includes('sj per pelanggan')) return 'deliverySummary';
  if (name.includes('surat jalan')) return 'delivery';
  if (name.includes('kas keuangan')) return 'cash';
  if (name.includes('kas operasional')) return 'kasOperasional';
  return null;
}

function matchColumn(header: string, aliases: string[]): boolean {
  const h = normalizeHeader(header);
  if (!h) return false;
  return aliases.some((alias) => {
    const a = normalizeHeader(alias);
    return h === a || (a.length >= 4 && h.includes(a));
  });
}

function detectHeaderIndex(matrix: unknown[][], fields: CrmFieldSpec[]): number {
  let bestIndex = -1;
  let bestScore = 0;
  const limit = Math.min(matrix.length, 12);
  for (let index = 0; index < limit; index += 1) {
    const row = matrix[index] ?? [];
    const score = fields.reduce(
      (total, field) => total + (row.some((cell) => matchColumn(sanitizeText(cell), field.aliases)) ? 1 : 0),
      0,
    );
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }
  return bestScore >= 2 ? bestIndex : -1;
}

function cleanCell(value: unknown, type: string): CellValue {
  switch (type) {
    case 'currency':
      return parseCurrency(value);
    case 'number':
      return parseNumber(value);
    case 'date':
      return parseDate(value);
    default:
      return sanitizeText(value);
  }
}

function parseSheet(
  sheetName: string,
  kind: CrmSheetKind,
  matrix: unknown[][],
): CrmSheetAnalysis {
  const fields = CRM_FIELDS[kind];
  const headerIndex = detectHeaderIndex(matrix, fields);
  if (headerIndex < 0) throw new Error(`Header sheet "${sheetName}" tidak dikenali.`);
  const headers = (matrix[headerIndex] ?? []).map((cell) => sanitizeText(cell) || '');

  const columns = new Map<string, number>();
  for (const field of fields) {
    const index = headers.findIndex((header) => matchColumn(header, field.aliases));
    if (index >= 0) columns.set(field.key, index);
  }

  const rows: CrmRow[] = [];
  const dates: string[] = [];
  for (let index = headerIndex + 1; index < matrix.length; index += 1) {
    const values = matrix[index] ?? [];
    if (isEmptyRow(values) || isFooterRow(values)) continue;
    // Baris saldo/ringkasan sering hanya berisi angka tanpa tanggal atau uraian.
    const hasDescription = fields.some((field) => {
      const column = columns.get(field.key);
      return column !== undefined && sanitizeText(values[column]) !== '';
    });
    if (!hasDescription) continue;
    const row: CrmRow = {};
    for (const field of fields) {
      const column = columns.get(field.key);
      row[field.key] = column === undefined ? null : cleanCell(values[column], field.type);
      if (field.type === 'date' && typeof row[field.key] === 'string') {
        const iso = row[field.key] as string;
        if (/^\d{4}-\d{2}-\d{2}$/.test(iso)) dates.push(iso);
      }
    }
    rows.push(row);
  }
  dates.sort();

  return {
    sheetName,
    kind,
    menuLabel: CRM_MENU_LABELS[kind],
    headers,
    fields,
    rows,
    periodStart: dates[0] ?? null,
    periodEnd: dates[dates.length - 1] ?? null,
  };
}

export async function parseCrmWorkbook(file: File): Promise<CrmAnalysis> {
  if (!/\.(xlsx|xls|csv)$/i.test(file.name)) {
    throw new Error('Format file tidak didukung. Unggah file .xlsx, .xls, atau .csv.');
  }
  if (file.size === 0) throw new Error('File kosong.');

  const XLSX = await import('xlsx');
  let workbook: import('xlsx').WorkBook;
  try {
    workbook = XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true });
  } catch {
    throw new Error('Gagal membaca file Excel. Pastikan file tidak rusak.');
  }

  const sheets: CrmSheetAnalysis[] = [];
  const skipped: string[] = [];
  for (const sheetName of workbook.SheetNames) {
    const kind = detectCrmKind(sheetName);
    if (!kind) {
      skipped.push(`${sheetName} (sheet tidak dikenali)`);
      continue;
    }
    const sheet = workbook.Sheets[sheetName];
    if (!sheet) continue;
    const matrix = XLSX.utils.sheet_to_json<unknown[]>(sheet, {
      header: 1,
      defval: null,
      blankrows: false,
      raw: true,
    }) as unknown[][];
    try {
      const parsed = parseSheet(sheetName, kind, matrix);
      if (parsed.rows.length === 0) {
        skipped.push(`${sheetName} (tidak ada baris data)`);
        continue;
      }
      sheets.push(parsed);
    } catch (cause) {
      skipped.push(`${sheetName} (${cause instanceof Error ? cause.message : 'gagal dibaca'})`);
    }
  }

  if (sheets.length === 0) {
    throw new Error('Tidak ada sheet yang bisa dianalisa. Periksa format file CRM Anda.');
  }
  return { fileName: file.name, sheets, skipped, error: null };
}
