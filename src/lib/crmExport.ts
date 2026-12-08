import { kpisForSheet } from './crmAnalytics';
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
