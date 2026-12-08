import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { calculateMetrics } from '../lib/analytics';
import { getDemoReports } from '../lib/demoData';
import { isDemoMode, supabase } from '../lib/supabase';
import type { Json } from '../types/database.types';
import type {
  ColumnMapping,
  NormalizedRow,
  ParsedReport,
  ReportMetrics,
  ReportRecord,
} from '../types/report.types';

const DEMO_KEY = 'lbs-raport-demo-reports-v2';
export const REPORTS_KEY = ['reports'];

function toJson(value: unknown): Json {
  return JSON.parse(JSON.stringify(value)) as Json;
}

function fromJson<T>(value: Json): T {
  const parsed: unknown = JSON.parse(JSON.stringify(value));
  return parsed as T;
}

function readExistingDemoReports(): ReportRecord[] {
  try {
    const raw = localStorage.getItem(DEMO_KEY);
    if (raw) {
      const parsed: unknown = JSON.parse(raw);
      if (Array.isArray(parsed)) return parsed as ReportRecord[];
    }
  } catch {
    // corrupt storage is treated as empty
  }
  return [];
}

function readDemoReports(): ReportRecord[] {
  const existing = readExistingDemoReports();
  if (existing.length > 0) return existing;
  const seeded = getDemoReports();
  writeDemoReports(seeded);
  return seeded;
}

function writeDemoReports(reports: ReportRecord[]): void {
  localStorage.setItem(DEMO_KEY, JSON.stringify(reports));
}

function mapReport(row: {
  id: string;
  user_id: string;
  category: string;
  title: string;
  period_start: string | null;
  period_end: string | null;
  file_url: string | null;
  file_name: string | null;
  column_mapping: Json;
  summary_metrics: Json;
  row_count: number;
  created_at: string;
}): ReportRecord {
  return {
    id: row.id,
    user_id: row.user_id,
    category: row.category as ReportRecord['category'],
    title: row.title,
    period_start: row.period_start,
    period_end: row.period_end,
    file_url: row.file_url,
    file_name: row.file_name,
    column_mapping: fromJson<ColumnMapping>(row.column_mapping),
    summary_metrics: fromJson<ReportMetrics>(row.summary_metrics),
    row_count: row.row_count,
    created_at: row.created_at,
  };
}

export function useReportsQuery() {
  return useQuery({
    queryKey: REPORTS_KEY,
    queryFn: async (): Promise<ReportRecord[]> => {
      if (isDemoMode) {
        return [...readDemoReports()].sort((a, b) => b.created_at.localeCompare(a.created_at));
      }
      const { data, error } = await supabase
        .from('reports')
        .select('*')
        .order('created_at', { ascending: false });
      if (error) throw new Error(`Gagal memuat daftar laporan: ${error.message}`);
      return (data ?? []).map(mapReport);
    },
  });
}

export function useReportQuery(id: string | undefined) {
  return useQuery({
    queryKey: ['report', id],
    enabled: Boolean(id),
    queryFn: async (): Promise<ReportRecord> => {
      if (!id) throw new Error('ID laporan tidak diberikan.');
      if (isDemoMode) {
        const report = readDemoReports().find((item) => item.id === id);
        if (!report) throw new Error('Laporan tidak ditemukan di data demo.');
        return report;
      }
      const { data, error } = await supabase.from('reports').select('*').eq('id', id).single();
      if (error) throw new Error(`Gagal memuat laporan: ${error.message}`);
      const report = mapReport(data);

      const { data: rowData, error: rowError } = await supabase
        .from('report_rows')
        .select('row_index, transaction_date, normalized_data')
        .eq('report_id', id)
        .order('row_index', { ascending: true });
      if (rowError) throw new Error(`Gagal memuat baris laporan: ${rowError.message}`);
      const rows: NormalizedRow[] = (rowData ?? []).map((item) => ({
        ...fromJson<Record<string, string | number | boolean | null>>(item.normalized_data),
        row_index: item.row_index,
        transaction_date: item.transaction_date,
      }));
      return { ...report, rows };
    },
  });
}

export interface SaveReportInput {
  parsed: ParsedReport;
  title: string;
  userId: string;
  file?: File | null;
}

export function useSaveReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async ({ parsed, title, userId, file }: SaveReportInput): Promise<ReportRecord> => {
      const metrics = calculateMetrics(parsed.category, parsed.rows);
      if (isDemoMode) {
        const report: ReportRecord = {
          id: crypto.randomUUID(),
          user_id: userId,
          category: parsed.category,
          title,
          period_start: parsed.periodStart,
          period_end: parsed.periodEnd,
          file_url: null,
          file_name: parsed.fileName,
          column_mapping: parsed.mapping,
          summary_metrics: metrics,
          row_count: parsed.rows.length,
          created_at: new Date().toISOString(),
          rows: parsed.rows,
        };
        writeDemoReports([report, ...readExistingDemoReports()]);
        return report;
      }

      const id = crypto.randomUUID();
      let fileUrl: string | null = null;
      if (file) {
        const path = `${userId}/${id}/${file.name}`;
        const { error: uploadError } = await supabase.storage
          .from('excel-reports')
          .upload(path, await file.arrayBuffer(), {
            contentType: file.type || 'application/vnd.openxmlformats-officedocument.spreadsheetml.sheet',
            upsert: false,
          });
        if (uploadError) throw new Error(`Gagal mengunggah file ke Storage: ${uploadError.message}`);
        fileUrl = path;
      }

      const { error: reportError } = await supabase.from('reports').insert({
        id,
        user_id: userId,
        category: parsed.category,
        title,
        period_start: parsed.periodStart,
        period_end: parsed.periodEnd,
        file_url: fileUrl,
        file_name: parsed.fileName,
        column_mapping: toJson(parsed.mapping),
        summary_metrics: toJson(metrics),
        row_count: parsed.rows.length,
      });
      if (reportError) throw new Error(`Gagal menyimpan metadata laporan: ${reportError.message}`);

      const payload = parsed.rows.map((row, index) => {
        const dateField: Record<string, string> = {
          SURAT_JALAN: 'tanggal_kirim',
          OMZET: 'tanggal_transaksi',
          INVOICE: 'tanggal_invoice',
          KEUANGAN: 'tanggal',
        };
        const date = row[dateField[parsed.category] ?? 'tanggal'];
        return {
          report_id: id,
          row_index: row.row_index,
          transaction_date: typeof date === 'string' ? date : null,
          normalized_data: toJson(row),
          raw_data: toJson(parsed.rawRows[index] ?? {}),
        };
      });

      const chunkSize = 500;
      for (let start = 0; start < payload.length; start += chunkSize) {
        const { error } = await supabase.from('report_rows').insert(payload.slice(start, start + chunkSize));
        if (error) throw new Error(`Gagal menyimpan baris laporan (batch ${start / chunkSize + 1}): ${error.message}`);
      }

      return {
        id,
        user_id: userId,
        category: parsed.category,
        title,
        period_start: parsed.periodStart,
        period_end: parsed.periodEnd,
        file_url: fileUrl,
        file_name: parsed.fileName,
        column_mapping: parsed.mapping,
        summary_metrics: metrics,
        row_count: parsed.rows.length,
        created_at: new Date().toISOString(),
        rows: parsed.rows,
      };
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: REPORTS_KEY });
    },
  });
}

export function useDeleteReport() {
  const queryClient = useQueryClient();
  return useMutation({
    mutationFn: async (report: ReportRecord): Promise<void> => {
      if (isDemoMode) {
        writeDemoReports(readDemoReports().filter((item) => item.id !== report.id));
        return;
      }
      const { error } = await supabase.from('reports').delete().eq('id', report.id);
      if (error) throw new Error(`Gagal menghapus laporan: ${error.message}`);
      if (report.file_url) {
        await supabase.storage.from('excel-reports').remove([report.file_url]);
      }
    },
    onSuccess: () => {
      void queryClient.invalidateQueries({ queryKey: REPORTS_KEY });
    },
  });
}
