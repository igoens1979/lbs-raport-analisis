import { formatNumber, formatRupiah } from './formatters';
import type { NameValue } from '../types/report.types';
import type { CrmAnalysis, CrmRow } from '../types/crm.types';

export interface ApprovalRule {
  id: string;
  name: string;
  threshold: string;
  count: number;
  amount: number;
  note: string;
}

export interface ApprovalItem {
  date: string;
  description: string;
  category: string;
  amount: number;
  reason: string;
}

export interface ApprovalAnalysis {
  total: number;
  count: number;
  byCategory: NameValue[];
  rules: ApprovalRule[];
  priorityItems: ApprovalItem[];
  mealTotal: number;
  motorFuelTotal: number;
  recommendations: string[];
  text: string;
}

function str(row: CrmRow, key: string): string {
  const value = row[key];
  return value === null || value === undefined ? '' : String(value).trim();
}

function num(row: CrmRow, key: string): number {
  const value = row[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

const SINGLE_LIMIT = 500_000;
const CATEGORY_LIMIT = 1_000_000;
const ROUTINE_LIMIT = 150_000;

/** Analisa kas operasional di luar armada sendiri + aturan batas persetujuan. */
export function analyzeOtherExpenses(analysis: CrmAnalysis): ApprovalAnalysis | null {
  const sheet = analysis.sheets.find((item) => item.kind === 'kasOperasional')
    ?? analysis.sheets.find((item) => item.kind === 'cash');
  if (!sheet) return null;

  const rows = sheet.rows.filter((row) => {
    const description = str(row, 'deskripsi');
    return description !== '' && !/8238|canter/i.test(description);
  });
  if (rows.length === 0) return null;

  const total = rows.reduce((sum, row) => sum + num(row, 'keluar'), 0);
  const categoryTotals = new Map<string, number>();
  for (const row of rows) {
    const category = str(row, 'kategori') || 'LAINNYA';
    categoryTotals.set(category, (categoryTotals.get(category) ?? 0) + num(row, 'keluar'));
  }
  const byCategory = [...categoryTotals.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);

  const large = rows.filter((row) => num(row, 'keluar') >= SINGLE_LIMIT);
  const nonOperational = rows.filter((row) =>
    /water pump|tandon|renovasi|tukang|tuak|sumbangan/i.test(str(row, 'deskripsi')),
  );
  const routine = rows.filter((row) => num(row, 'keluar') <= ROUTINE_LIMIT);
  const overLimitCategories = byCategory.filter((item) => item.value > CATEGORY_LIMIT);

  const mealTotal = rows
    .filter((row) => /uang makan/i.test(str(row, 'deskripsi')))
    .reduce((sum, row) => sum + num(row, 'keluar'), 0);
  const motorFuelTotal = rows
    .filter((row) => /sepeda motor|bensin.*motor/i.test(str(row, 'deskripsi')))
    .reduce((sum, row) => sum + num(row, 'keluar'), 0);

  const priorityMap = new Map<string, ApprovalItem>();
  for (const row of [...large, ...nonOperational]) {
    const key = `${str(row, 'tanggal')}-${str(row, 'deskripsi')}`;
    priorityMap.set(key, {
      date: str(row, 'tanggal'),
      description: str(row, 'deskripsi'),
      category: str(row, 'kategori'),
      amount: num(row, 'keluar'),
      reason: nonOperational.includes(row) ? 'Non-operasional / perlu justifikasi' : 'Melewati batas transaksi tunggal',
    });
  }
  const priorityItems = [...priorityMap.values()].sort((a, b) => b.amount - a.amount);

  const rules: ApprovalRule[] = [
    {
      id: 'single',
      name: 'Transaksi tunggal',
      threshold: `≥ ${formatRupiah(SINGLE_LIMIT)}`,
      count: large.length,
      amount: large.reduce((sum, row) => sum + num(row, 'keluar'), 0),
      note: 'Wajib persetujuan manajemen sebelum dibayar.',
    },
    {
      id: 'category',
      name: 'Akumulasi per kategori per bulan',
      threshold: `> ${formatRupiah(CATEGORY_LIMIT)}`,
      count: overLimitCategories.length,
      amount: overLimitCategories.reduce((sum, item) => sum + item.value, 0),
      note: 'Wajib persetujuan bila total kategori melewati batas.',
    },
    {
      id: 'nonoperational',
      name: 'Biaya proyek / sosial / renovasi',
      threshold: 'Berapapun nominalnya',
      count: nonOperational.length,
      amount: nonOperational.reduce((sum, row) => sum + num(row, 'keluar'), 0),
      note: 'Tidak termasuk biaya operasional harian; perlu justifikasi tertulis.',
    },
    {
      id: 'routine',
      name: 'Transaksi rutin kecil',
      threshold: `≤ ${formatRupiah(ROUTINE_LIMIT)}`,
      count: routine.length,
      amount: routine.reduce((sum, row) => sum + num(row, 'keluar'), 0),
      note: 'Cukup nota dan input harian; diperiksa sebagai sampel.',
    },
  ];

  const recommendations = [
    `Terapkan tiga batas persetujuan: tunggal ≥ ${formatRupiah(SINGLE_LIMIT)}, kategori > ${formatRupiah(CATEGORY_LIMIT)} per bulan, dan biaya proyek/sosial berapapun nominalnya.`,
    `Pisahkan biaya proyek homebase dari kas operasional harian agar KPI operasional tidak terdistorsi.`,
    `Uang makan ${formatRupiah(mealTotal)} wajib dilampiri daftar hadir harian.`,
    `BBM motor eksternal ${formatRupiah(motorFuelTotal)} diberi kuota harian tetap dan nota pompa.`,
    `Transaksi ${formatRupiah(ROUTINE_LIMIT)} ke bawah tidak perlu approval, tetapi tetap wajib nota dan dicap petugas.`,
  ];

  const text = [
    'ANALISA PENGELUARAN DI LUAR DT CANTER DD 8238 UF',
    `Total ${formatRupiah(total)} dari ${formatNumber(rows.length)} transaksi`,
    '',
    'BATAS PERSETUJUAN:',
    ...rules.map((rule) => `${rule.name} ${rule.threshold}: ${formatNumber(rule.count)} transaksi, ${formatRupiah(rule.amount)} — ${rule.note}`),
    '',
    'TRANSAKSI PRIORITAS:',
    ...priorityItems.map((item) => `${item.date} | ${item.description} | ${formatRupiah(item.amount)} | ${item.reason}`),
    '',
    'REKOMENDASI:',
    ...recommendations.map((item, index) => `${index + 1}. ${item}`),
  ].join('\n');

  return {
    total,
    count: rows.length,
    byCategory,
    rules,
    priorityItems,
    mealTotal,
    motorFuelTotal,
    recommendations,
    text,
  };
}
