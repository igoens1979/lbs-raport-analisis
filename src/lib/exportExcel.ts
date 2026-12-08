import { FIELD_DEFINITIONS } from './columnMappings';
import type { CellValue, NameValue, NormalizedRow, ReportCategory, ReportMetrics, ReportRecord } from '../types/report.types';

function flattenMetrics(metrics: ReportMetrics): Record<string, string | number> {
  const base: Record<string, string | number> = {
    Kategori: metrics.category,
    'Jumlah Baris': metrics.totalRows,
    'Periode Mulai': metrics.periodStart ?? '-',
    'Periode Akhir': metrics.periodEnd ?? '-',
  };
  const named = (items: NameValue[]): string => items.map((item) => `${item.name}: ${item.value}`).join(' | ');

  switch (metrics.category) {
    case 'SURAT_JALAN':
      return {
        ...base,
        'Total Surat Jalan': metrics.totalDocuments,
        'Total Kuantitas': metrics.totalQty,
        'Rasio Terkirim (%)': Number(metrics.successRate.toFixed(2)),
        'Status Pengiriman': named(metrics.statusCounts),
        'Top Pelanggan': named(metrics.byCustomer),
      };
    case 'OMZET':
      return {
        ...base,
        'Total Omzet (IDR)': metrics.totalOmzet,
        'Rata-rata Nilai Transaksi (IDR)': Math.round(metrics.averageOrderValue),
        'Pelanggan Tertinggi': metrics.topCustomer ?? '-',
        'Produk Tertinggi': metrics.topProduct ?? '-',
        'Top Pelanggan': named(metrics.topCustomers),
        'Top Produk': named(metrics.topProducts),
      };
    case 'INVOICE':
      return {
        ...base,
        'Total Tagihan (IDR)': metrics.totalTagihan,
        'Total Terbayar (IDR)': metrics.totalTerbayar,
        'Piutang Berjalan (IDR)': metrics.outstanding,
        'Piutang Jatuh Tempo (IDR)': metrics.overdue,
        'Aging Piutang': named(metrics.aging),
      };
    case 'KEUANGAN':
      return {
        ...base,
        'Total Pemasukan (IDR)': metrics.cashIn,
        'Total Pengeluaran (IDR)': metrics.cashOut,
        'Arus Kas Bersih (IDR)': metrics.netCashFlow,
        'Komposisi Pengeluaran': named(metrics.expenseByCategory),
      };
  }
}

export async function exportReportToExcel(report: ReportRecord, rows: NormalizedRow[]): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();
  const summarySheet = XLSX.utils.json_to_sheet([flattenMetrics(report.summary_metrics)]);
  XLSX.utils.book_append_sheet(workbook, summarySheet, 'Ringkasan');

  const definitions = FIELD_DEFINITIONS[report.category as ReportCategory];
  const data = rows.map((row) => {
    const output: Record<string, CellValue> = {};
    for (const field of definitions) output[field.label] = row[field.key] ?? null;
    return output;
  });
  const dataSheet = XLSX.utils.json_to_sheet(data.length > 0 ? data : [{ Informasi: 'Tidak ada baris data.' }]);
  XLSX.utils.book_append_sheet(workbook, dataSheet, 'Data');

  const safeName = report.title.replace(/[\\/:*?"<>|]/g, '-').slice(0, 80);
  XLSX.writeFile(workbook, `${safeName}.xlsx`);
}
