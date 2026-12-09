import { kpisForSheet } from './crmAnalytics';
import type { ApprovalAnalysis } from './crmApproval';
import type { FleetAnalysis } from './crmFleet';
import type { CrmAnalysis, CrmSheetAnalysis } from '../types/crm.types';

function safeSheetName(name: string): string {
  return name.replace(/[\\/?*[\]:]/g, '-').slice(0, 31);
}

function rowsToObjects(sheet: CrmSheetAnalysis): Record<string, string | number | boolean | null>[] {
  return sheet.rows.map((row) => {
    const output: Record<string, string | number | boolean | null> = {};
    for (const field of sheet.fields) {
      const value = row[field.key];
      output[field.label] = value === undefined ? null : value;
    }
    return output;
  });
}

async function buildWorkbook(analysis: CrmAnalysis, sheets: CrmSheetAnalysis[]): Promise<import('xlsx').WorkBook> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();

  const summary: Record<string, string | number> = {
    'File Sumber': analysis.fileName,
    'Diekspor Pada': new Date().toLocaleString('id-ID'),
  };
  for (const sheet of sheets) {
    for (const kpi of kpisForSheet(sheet)) {
      summary[`${sheet.menuLabel} · ${kpi.label}`] = kpi.value;
    }
  }
  XLSX.utils.book_append_sheet(workbook, XLSX.utils.json_to_sheet([summary]), 'Ringkasan');

  for (const sheet of sheets) {
    const rows = rowsToObjects(sheet);
    XLSX.utils.book_append_sheet(
      workbook,
      XLSX.utils.json_to_sheet(rows.length > 0 ? rows : [{ Informasi: 'Tidak ada baris data.' }]),
      safeSheetName(sheet.menuLabel),
    );
  }
  return workbook;
}

export async function exportCrmToExcel(analysis: CrmAnalysis): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = await buildWorkbook(analysis, analysis.sheets);
  const base = analysis.fileName.replace(/\.[^.]+$/, '').replace(/[\\/:*?"<>|]/g, '-').slice(0, 80);
  XLSX.writeFile(workbook, `Analisa CRM - ${base}.xlsx`);
}

export async function exportCrmSheetToExcel(analysis: CrmAnalysis, sheet: CrmSheetAnalysis): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = await buildWorkbook(analysis, [sheet]);
  XLSX.writeFile(workbook, `Analisa CRM - ${sheet.menuLabel}.xlsx`);
}

export async function exportApprovalAnalysisToExcel(approval: ApprovalAnalysis): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet([{
      'Total Pengeluaran': approval.total,
      'Jumlah Transaksi': approval.count,
      'Uang Makan': approval.mealTotal,
      'BBM Motor Eksternal': approval.motorFuelTotal,
    }]),
    'Ringkasan',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(approval.rules.map((rule) => ({
      Aturan: rule.name,
      Batas: rule.threshold,
      'Jumlah Transaksi': rule.count,
      Nominal: rule.amount,
      Ketentuan: rule.note,
    }))),
    'Aturan Persetujuan',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(approval.priorityItems.map((item) => ({
      Tanggal: item.date,
      Deskripsi: item.description,
      Kategori: item.category,
      Nominal: item.amount,
      Alasan: item.reason,
    }))),
    'Transaksi Prioritas',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(approval.recommendations.map((item, index) => ({
      No: index + 1,
      Rekomendasi: item,
    }))),
    'Rekomendasi',
  );

  XLSX.writeFile(workbook, 'Analisa Batas Persetujuan Kas Operasional.xlsx');
}

export async function exportFleetAnalysisToExcel(fleet: FleetAnalysis): Promise<void> {
  const XLSX = await import('xlsx');
  const workbook = XLSX.utils.book_new();

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet([{
      Unit: fleet.vehicle,
      'Total BBM': fleet.bbmTotal,
      'Jumlah Transaksi BBM': fleet.bbmCount,
      'Rata-rata BBM': fleet.bbmAverage,
      'BBM per Trip': fleet.bbmPerTrip,
      'Jumlah Trip': fleet.trips,
      'Volume (m3)': fleet.volume,
      'Pengeluaran Selain BBM': fleet.nonBbmTotal,
      'Nilai Perlu Ditinjau': fleet.reviewTotal,
    }]),
    'Ringkasan',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(fleet.expenses.map((item) => ({
      Tanggal: item.date,
      Deskripsi: item.description,
      Kategori: item.category,
      Keluar: item.amount,
      Kelompok: item.group,
      Catatan: item.note,
    }))),
    'Transaksi',
  );

  XLSX.utils.book_append_sheet(
    workbook,
    XLSX.utils.json_to_sheet(fleet.recommendations.map((item, index) => ({
      No: index + 1,
      Rekomendasi: item,
    }))),
    'Rekomendasi',
  );

  XLSX.writeFile(workbook, `Analisa Kas Operasional - ${fleet.vehicle.replace(/[^a-z0-9]/gi, '-')}.xlsx`);
}
