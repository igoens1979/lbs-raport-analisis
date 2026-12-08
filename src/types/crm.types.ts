import type { CellValue, FieldType } from './report.types';

export type CrmSheetKind =
  | 'delivery'
  | 'deliverySummary'
  | 'invoice'
  | 'invoiceSummary'
  | 'cash'
  | 'mandiri'
  | 'bca'
  | 'kasOperasional'
  | 'expenseCategory';

export interface CrmFieldSpec {
  key: string;
  label: string;
  type: FieldType;
  aliases: string[];
}

export interface CrmRow {
  [key: string]: CellValue;
}

export interface CrmSheetAnalysis {
  sheetName: string;
  kind: CrmSheetKind;
  menuLabel: string;
  headers: string[];
  fields: CrmFieldSpec[];
  rows: CrmRow[];
  periodStart: string | null;
  periodEnd: string | null;
}

export interface CrmAnalysis {
  fileName: string;
  sheets: CrmSheetAnalysis[];
  skipped: string[];
  error: string | null;
}
