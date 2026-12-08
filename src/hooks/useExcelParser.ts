import { useCallback, useState } from 'react';
import type { WorkBook } from 'xlsx';
import {
  autoMapColumns,
  detectCategory,
  detectCategoryFromSheetName,
  FIELD_DEFINITIONS,
  missingRequiredFields,
  scoreCategories,
} from '../lib/columnMappings';
import { parseCurrency, parseDate, parseNumber, sanitizeText, isEmptyRow, isFooterRow, toCellValue } from '../lib/sanitizers';
import type {
  CellValue,
  ColumnMapping,
  NormalizedRow,
  ParsedReport,
  ReportCategory,
} from '../types/report.types';

export interface ParseOptions {
  category?: ReportCategory;
  mapping?: ColumnMapping;
}

export interface SheetInfo {
  sheetIndex: number;
  sheetName: string;
  headers: string[];
  suggestedCategory: ReportCategory;
  suggestedMapping: ColumnMapping;
  parsed: ParsedReport | null;
  error: string | null;
  empty: boolean;
}

interface ParserState {
  status: 'idle' | 'parsing' | 'done' | 'error';
  parsed: ParsedReport | null;
  error: string | null;
}

interface WorkbookState {
  status: 'idle' | 'parsing' | 'done' | 'error';
  sheets: SheetInfo[];
  error: string | null;
}

const DATE_FIELDS: Record<ReportCategory, string[]> = {
  SURAT_JALAN: ['tanggal_kirim'],
  OMZET: ['tanggal_transaksi'],
  INVOICE: ['tanggal_invoice', 'tanggal_jatuh_tempo'],
  KEUANGAN: ['tanggal'],
};

function uniqueHeaders(values: unknown[]): string[] {
  const seen = new Map<string, number>();
  return values.map((value, index) => {
    const base = sanitizeText(value) || `Kolom ${index + 1}`;
    const count = (seen.get(base) ?? 0) + 1;
    seen.set(base, count);
    return count === 1 ? base : `${base} (${count})`;
  });
}

function detectHeaderRow(matrix: unknown[][]): number {
  const limit = Math.min(matrix.length, 25);
  let bestIndex = -1;
  let bestScore = 0;
  for (let index = 0; index < limit; index += 1) {
    const headers = (matrix[index] ?? []).map((cell) => sanitizeText(cell));
    const score = scoreCategories(headers)[0]?.score ?? 0;
    if (score > bestScore) {
      bestScore = score;
      bestIndex = index;
    }
  }
  if (bestIndex < 0 || bestScore <= 0) {
    const first = matrix.findIndex((row) => !isEmptyRow(row));
    if (first < 0) throw new Error('Sheet kosong. Pastikan ada baris header dan data.');
    return first;
  }
  return bestIndex;
}

function cleanValue(value: unknown, type: string): CellValue {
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

function findPeriod(rows: NormalizedRow[], category: ReportCategory): { start: string | null; end: string | null } {
  const dates: string[] = [];
  for (const row of rows) {
    for (const field of DATE_FIELDS[category]) {
      const value = row[field];
      if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value)) dates.push(value);
    }
  }
  if (dates.length === 0) return { start: null, end: null };
  dates.sort();
  return { start: dates[0] ?? null, end: dates[dates.length - 1] ?? null };
}

function parseMatrix(
  matrix: unknown[][],
  fileName: string,
  sheetName: string,
  options: ParseOptions,
): ParsedReport {
  const headerIndex = detectHeaderRow(matrix);
  const headers = uniqueHeaders(matrix[headerIndex] ?? []);
  const category = options.category ?? detectCategory(headers);
  const mapping = options.mapping ?? autoMapColumns(headers, category);

  const missing = missingRequiredFields(mapping, category);
  if (missing.length > 0) {
    throw new Error(
      `Kolom wajib belum dipetakan: ${missing.join(', ')}. Periksa kembali pemetaan kolom sebelum melanjutkan.`,
    );
  }

  const definitions = FIELD_DEFINITIONS[category];
  const rows: NormalizedRow[] = [];
  const rawRows: Record<string, CellValue>[] = [];
  let skippedFooterRows = 0;
  let skippedEmptyRows = 0;

  for (let index = headerIndex + 1; index < matrix.length; index += 1) {
    const values = matrix[index] ?? [];
    if (isEmptyRow(values)) {
      skippedEmptyRows += 1;
      continue;
    }
    if (isFooterRow(values)) {
      skippedFooterRows += 1;
      continue;
    }

    const raw: Record<string, CellValue> = {};
    const normalized: Record<string, CellValue> = { row_index: index + 1 };
    headers.forEach((header, column) => {
      raw[header] = toCellValue(values[column]);
    });
    for (const [header, field] of Object.entries(mapping)) {
      const column = headers.indexOf(header);
      const definition = definitions.find((item) => item.key === field);
      if (column < 0 || !definition) continue;
      normalized[field] = cleanValue(values[column], definition.type);
    }
    const meaningful = Object.entries(normalized).some(([key, value]) => {
      if (key === 'row_index') return false;
      return value !== '' && value !== null && value !== 0;
    });
    if (!meaningful) {
      skippedEmptyRows += 1;
      continue;
    }
    rows.push(normalized as NormalizedRow);
    rawRows.push(raw);
  }

  if (rows.length === 0) throw new Error('Tidak ada baris data yang bisa dianalisa setelah baris header.');

  const period = findPeriod(rows, category);
  return {
    sheetName,
    category,
    mapping,
    rows,
    rawRows,
    fields: headers,
    periodStart: period.start,
    periodEnd: period.end,
    fileName,
    skippedFooterRows,
    skippedEmptyRows,
  };
}

async function readWorkbook(file: File): Promise<{ XLSX: typeof import('xlsx'); workbook: WorkBook }> {
  const allowed = /\.(xlsx|xls|csv)$/i.test(file.name);
  if (!allowed) throw new Error('Format file tidak didukung. Unggah file .xlsx, .xls, atau .csv.');
  if (file.size === 0) throw new Error('File kosong. Pilih file Excel yang berisi data.');

  const XLSX = await import('xlsx');
  try {
    return { XLSX, workbook: XLSX.read(await file.arrayBuffer(), { type: 'array', cellDates: true }) };
  } catch {
    throw new Error('Gagal membaca file Excel. Pastikan file tidak rusak atau sedang dibuka aplikasi lain.');
  }
}

function toMatrix(XLSX: typeof import('xlsx'), sheet: import('xlsx').WorkSheet): unknown[][] {
  return XLSX.utils.sheet_to_json<unknown[]>(sheet, {
    header: 1,
    defval: null,
    blankrows: false,
    raw: true,
  }) as unknown[][];
}

/** Parse every sheet so one workbook can feed all four analysis modules. */
export async function parseWorkbookAsync(file: File): Promise<SheetInfo[]> {
  const { XLSX, workbook } = await readWorkbook(file);
  if (workbook.SheetNames.length === 0) throw new Error('Workbook tidak memiliki sheet yang bisa dibaca.');

  const sheets: SheetInfo[] = workbook.SheetNames.map((sheetName, sheetIndex) => {
    const sheet = workbook.Sheets[sheetName];
    const matrix = sheet ? toMatrix(XLSX, sheet) : [];
    const empty = matrix.length === 0 || matrix.every((row) => isEmptyRow(row));
    const headers = empty ? [] : uniqueHeaders(matrix[detectHeaderRow(matrix)] ?? []);
    const fromName = detectCategoryFromSheetName(sheetName);
    const headerScores = fromName ? scoreCategories(headers) : [];
    const nameMatches = headerScores.some((item) => item.category === fromName && item.score > 0);
    const suggestedCategory = fromName && nameMatches ? fromName : detectCategory(headers);
    const suggestedMapping = autoMapColumns(headers, suggestedCategory);

    let parsed: ParsedReport | null = null;
    let error: string | null = null;
    if (!empty) {
      try {
        parsed = parseMatrix(matrix, file.name, sheetName, {
          category: suggestedCategory,
          mapping: suggestedMapping,
        });
      } catch (cause) {
        error = cause instanceof Error ? cause.message : 'Gagal memproses sheet ini.';
      }
    }
    return {
      sheetIndex,
      sheetName,
      headers,
      suggestedCategory,
      suggestedMapping,
      parsed,
      error,
      empty,
    };
  });

  if (sheets.every((sheet) => sheet.empty)) throw new Error('Semua sheet kosong. Pilih file yang berisi tabel data.');
  return sheets;
}

/** Parse one named sheet with caller-provided category/mapping. */
export async function parseSheetAsync(
  file: File,
  sheetName: string,
  options: ParseOptions = {},
): Promise<ParsedReport> {
  const { XLSX, workbook } = await readWorkbook(file);
  const sheet = workbook.Sheets[sheetName];
  if (!sheet) throw new Error(`Sheet "${sheetName}" tidak ditemukan di workbook.`);
  return parseMatrix(toMatrix(XLSX, sheet), file.name, sheetName, options);
}

/** Backward-compatible single-sheet parser (always the first sheet). */
export async function parseExcelFileAsync(file: File, options: ParseOptions = {}): Promise<ParsedReport> {
  const { workbook } = await readWorkbook(file);
  const sheetName = workbook.SheetNames[0];
  if (!sheetName) throw new Error('Workbook tidak memiliki sheet yang bisa dibaca.');
  return parseSheetAsync(file, sheetName, options);
}

export function useExcelParser() {
  const [state, setState] = useState<ParserState>({ status: 'idle', parsed: null, error: null });
  const [workbook, setWorkbook] = useState<WorkbookState>({ status: 'idle', sheets: [], error: null });

  const parse = useCallback(async (file: File, options: ParseOptions = {}) => {
    setState({ status: 'parsing', parsed: null, error: null });
    try {
      const parsed = await parseExcelFileAsync(file, options);
      setState({ status: 'done', parsed, error: null });
      return parsed;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memproses file Excel.';
      setState({ status: 'error', parsed: null, error: message });
      return null;
    }
  }, []);

  const parseWorkbook = useCallback(async (file: File) => {
    setWorkbook({ status: 'parsing', sheets: [], error: null });
    try {
      const sheets = await parseWorkbookAsync(file);
      setWorkbook({ status: 'done', sheets, error: null });
      return sheets;
    } catch (error) {
      const message = error instanceof Error ? error.message : 'Gagal memproses file Excel.';
      setWorkbook({ status: 'error', sheets: [], error: message });
      return [];
    }
  }, []);

  const reset = useCallback(() => {
    setState({ status: 'idle', parsed: null, error: null });
    setWorkbook({ status: 'idle', sheets: [], error: null });
  }, []);

  return { ...state, ...workbook, parse, parseWorkbook, reset };
}
