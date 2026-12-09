import { formatDate, formatNumber, formatPercent, formatRupiah } from './formatters';
import { analyzeFleet } from './crmFleet';
import { CRM_MENU_LABELS } from './crmWorkbook';
import type { CrmAnalysis, CrmRow, CrmSheetAnalysis } from '../types/crm.types';

export type InsightSeverity = 'critical' | 'warning' | 'info' | 'good';

export interface CrmInsight {
  id: string;
  area: string;
  severity: InsightSeverity;
  title: string;
  detail: string;
  action: string;
  impact: string;
  sheetLabel: string;
}

export interface ExecutiveScorecard {
  label: string;
  value: string;
  note: string;
  tone?: 'default' | 'positive' | 'negative';
}

export interface ExecutiveBrief {
  headline: string;
  subline: string;
  insights: CrmInsight[];
  scorecard: ExecutiveScorecard[];
  period: string;
  text: string;
}

const SEVERITY_ORDER: Record<InsightSeverity, number> = {
  critical: 0,
  warning: 1,
  info: 2,
  good: 3,
};

function str(row: CrmRow, key: string): string {
  const value = row[key];
  return value === null || value === undefined ? '' : String(value).trim();
}

function num(row: CrmRow, key: string): number {
  const value = row[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function iso(row: CrmRow, key: string): string | null {
  const value = row[key];
  return typeof value === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(value) ? value : null;
}

function findSheet(analysis: CrmAnalysis, kind: CrmSheetAnalysis['kind']): CrmSheetAnalysis | null {
  return analysis.sheets.find((sheet) => sheet.kind === kind) ?? null;
}

export function buildExecutiveBrief(analysis: CrmAnalysis): ExecutiveBrief {
  const invoiceSheet = findSheet(analysis, 'invoice');
  const deliverySheet = findSheet(analysis, 'delivery');
  const cashSheet = findSheet(analysis, 'cash');

  const invoices = invoiceSheet?.rows ?? [];
  const deliveries = deliverySheet?.rows ?? [];
  const cash = cashSheet?.rows ?? [];

  const totalInvoice = invoices.reduce((sum, row) => sum + num(row, 'total'), 0);
  const paidInvoices = invoices.filter((row) => /lunas|dibayar/i.test(str(row, 'status')));
  const paidAmount = paidInvoices.reduce((sum, row) => sum + num(row, 'total'), 0);
  const overdue = invoices.filter((row) => /terlambat/i.test(str(row, 'status')));
  const overdueAmount = overdue.reduce((sum, row) => sum + num(row, 'total'), 0);
  const dueDates = overdue.map((row) => iso(row, 'jatuh_tempo')).filter((value): value is string => Boolean(value)).sort();
  const oldestDue = dueDates[0] ?? null;
  const topOverdue = [...overdue].sort((a, b) => num(b, 'total') - num(a, 'total'))[0];

  const uninvoiced = deliveries.filter((row) => {
    const status = str(row, 'status').toLowerCase();
    return status.includes('dikirim') && !status.includes('diinvoice');
  });
  const uninvoicedAmount = uninvoiced.reduce((sum, row) => sum + num(row, 'nilai'), 0);

  const cashIn = cash.reduce((sum, row) => sum + num(row, 'masuk'), 0);
  const cashOut = cash.reduce((sum, row) => sum + num(row, 'keluar'), 0);
  const netCash = cashIn - cashOut;

  const categoryTotals = new Map<string, number>();
  for (const row of cash) {
    const category = str(row, 'kategori') || 'LAINNYA';
    categoryTotals.set(category, (categoryTotals.get(category) ?? 0) + num(row, 'keluar'));
  }
  const topCategory = [...categoryTotals.entries()].sort((a, b) => b[1] - a[1])[0];

  const customerTotals = new Map<string, number>();
  for (const row of deliveries) {
    const customer = str(row, 'pelanggan') || 'Tanpa nama';
    customerTotals.set(customer, (customerTotals.get(customer) ?? 0) + num(row, 'nilai'));
  }
  const totalDeliveryValue = [...customerTotals.values()].reduce((sum, value) => sum + value, 0);
  const topCustomer = [...customerTotals.entries()].sort((a, b) => b[1] - a[1])[0];
  const customerShare = topCustomer && totalDeliveryValue > 0 ? (topCustomer[1] / totalDeliveryValue) * 100 : 0;

  const insights: CrmInsight[] = [];
  if (overdue.length > 0) {
    insights.push({
      id: 'overdue',
      area: 'Penagihan',
      severity: 'critical',
      title: `${formatNumber(overdue.length)} invoice terlambat`,
      detail: `Nilai ${formatRupiah(overdueAmount)}. Jatuh tempo tertua ${oldestDue ? formatDate(oldestDue) : 'tidak tercantum'}.`,
      action: topOverdue
        ? `Tagih ${str(topOverdue, 'pelanggan')} terlebih dahulu (${formatRupiah(num(topOverdue, 'total'))}) dan minta komitmen tanggal bayar.`
        : 'Hubungi pelanggan yang terdampak dan minta komitmen tanggal bayar.',
      impact: formatRupiah(overdueAmount),
      sheetLabel: CRM_MENU_LABELS.invoice,
    });
  } else if (invoices.length > 0) {
    insights.push({
      id: 'overdue',
      area: 'Penagihan',
      severity: 'good',
      title: 'Tidak ada invoice terlambat',
      detail: `${formatNumber(invoices.length)} invoice tercatat tepat waktu.`,
      action: 'Pertahankan disiplin penagihan dan pantau jatuh tempo mingguan.',
      impact: formatRupiah(0),
      sheetLabel: CRM_MENU_LABELS.invoice,
    });
  }

  if (uninvoiced.length > 0) {
    insights.push({
      id: 'uninvoiced',
      area: 'Pengiriman',
      severity: 'warning',
      title: `${formatNumber(uninvoiced.length)} surat jalan belum ditagih`,
      detail: `Nilai ${formatRupiah(uninvoicedAmount)} masih berstatus dikirim dan belum berinvoice.`,
      action: 'Terbitkan invoice segera agar pengiriman tidak keluar dari siklus penagihan.',
      impact: formatRupiah(uninvoicedAmount),
      sheetLabel: CRM_MENU_LABELS.delivery,
    });
  }

  insights.push({
    id: 'cash',
    area: 'Kas',
    severity: netCash < 0 ? 'critical' : 'info',
    title: `Arus kas ${netCash < 0 ? 'negatif' : 'positif'} ${formatRupiah(Math.abs(netCash))}`,
    detail: `Pemasukan ${formatRupiah(cashIn)} dibanding pengeluaran ${formatRupiah(cashOut)}.`,
    action: netCash < 0
      ? 'Tunda pengeluaran non-operasional dan percepat penagihan antesipasi kas.'
      : 'Pertahankan arus kas positif dengan menjaga ritme pelunasan invoice.',
    impact: formatRupiah(Math.abs(netCash)),
    sheetLabel: CRM_MENU_LABELS.cash,
  });

  if (topCategory) {
    const share = cashOut > 0 ? (topCategory[1] / cashOut) * 100 : 0;
    const isInternalTransfer = topCategory[0] === 'TRANSFER_INTERNAL';
    insights.push({
      id: 'expense',
      area: 'Pengeluaran',
      severity: isInternalTransfer || share > 40 ? 'warning' : 'info',
      title: isInternalTransfer ? `Transfer internal mendominasi kas keluar` : `Biaya terbesar: ${topCategory[0]}`,
      detail: `${formatRupiah(topCategory[1])} atau ${formatPercent(share, 0)} dari total kas keluar.${isInternalTransfer ? ' Ini bukan biaya operasional.' : ''}`,
      action: isInternalTransfer
        ? 'Pisahkan transfer antar rekening dari laporan laba/rugi agar biaya operasional tidak tertiup.'
        : 'Tinjau ulang biaya ini sebelum menyetujui anggaran periode berikutnya.',
      impact: formatRupiah(topCategory[1]),
      sheetLabel: CRM_MENU_LABELS.cash,
    });
  }

  if (customerShare > 30 && topCustomer) {
    insights.push({
      id: 'concentration',
      area: 'Pelanggan',
      severity: 'warning',
      title: `Konsentrasi omzet pada ${topCustomer[0]}`,
      detail: `${formatPercent(customerShare, 0)} dari nilai surat jalan berasal dari satu pelanggan.`,
      action: 'Susun rencana akuisisi pelanggan baru untuk mengurangi ketergantungan.',
      impact: formatPercent(customerShare, 0),
      sheetLabel: CRM_MENU_LABELS.delivery,
    });
  }

  const fleet = analyzeFleet(analysis);
  if (fleet && fleet.reviewTotal > 0) {
    insights.push({
      id: 'fleet',
      area: 'Armada',
      severity: 'warning',
      title: `${formatRupiah(fleet.reviewTotal)} servis ban/rem DD 8238 UF perlu ditinjau`,
      detail: `Ban ${formatRupiah(fleet.expenses.filter((item) => item.group === 'Ban').reduce((sum, item) => sum + item.amount, 0))} dan rem ${formatRupiah(fleet.expenses.filter((item) => item.group === 'Rem').reduce((sum, item) => sum + item.amount, 0))} di luar BBM.`,
      action: 'Minta nota servis dan foto kondisi ban sebelum menyetujui pengeluaran serupa.',
      impact: formatRupiah(fleet.reviewTotal),
      sheetLabel: CRM_MENU_LABELS.kasOperasional,
    });
  }

  const ranked = [...insights].sort((a, b) => SEVERITY_ORDER[a.severity] - SEVERITY_ORDER[b.severity]).slice(0, 5);
  const lead = ranked[0];
  const headline = lead
    ? `${lead.title}. ${lead.detail}`
    : 'Belum ada temuan prioritas dari laporan yang diunggah.';
  const subline = `Arus kas ${netCash < 0 ? 'negatif' : 'positif'} ${formatRupiah(Math.abs(netCash))} · ${formatNumber(analysis.sheets.length)} sheet dianalisa · ${analysis.fileName}`;

  const periods = analysis.sheets.map((sheet) => sheet.periodStart).filter((value): value is string => Boolean(value)).sort();
  const periodEnd = analysis.sheets.map((sheet) => sheet.periodEnd).filter((value): value is string => Boolean(value)).sort().reverse()[0];
  const period = periods[0] && periodEnd ? `${formatDate(periods[0])} – ${formatDate(periodEnd)}` : 'Periode tidak tersedia';

  const scorecard: ExecutiveScorecard[] = [
    {
      label: 'Tingkat penagihan',
      value: formatPercent(totalInvoice > 0 ? (paidAmount / totalInvoice) * 100 : 0),
      note: `${formatRupiah(paidAmount)} dari ${formatRupiah(totalInvoice)} tagihan`,
      tone: paidAmount < totalInvoice ? 'negative' : 'positive',
    },
    {
      label: 'SJ tertagih',
      value: formatPercent(deliveries.length > 0 ? ((deliveries.length - uninvoiced.length) / deliveries.length) * 100 : 0),
      note: `${formatNumber(uninvoiced.length)} SJ belum berinvoice`,
    },
    {
      label: 'Arus kas bersih',
      value: formatRupiah(netCash),
      note: 'Kas Keuangan seluruh rekening',
      tone: netCash < 0 ? 'negative' : 'positive',
    },
    {
      label: 'Konsentrasi pelanggan',
      value: formatPercent(customerShare, 0),
      note: topCustomer ? `Terbesar: ${topCustomer[0]}` : 'Tidak ada data',
      tone: customerShare > 30 ? 'negative' : 'default',
    },
  ];

  const text = [
    `RINGKASAN EKSEKUTIF — ${analysis.fileName}`,
    `Periode: ${period}`,
    '',
    headline,
    subline,
    '',
    'TINDAKAN PRIORITAS:',
    ...ranked.map((insight, index) => `${index + 1}. [${insight.area}] ${insight.title} — ${insight.action} (${insight.impact})`),
    '',
    'ANGKA KUNCI:',
    ...scorecard.map((item) => `${item.label}: ${item.value} (${item.note})`),
    ...(fleet ? ['', 'ARMADA DD 8238 UF:', ...fleet.recommendations.map((item, index) => `${index + 1}. ${item}`)] : []),
  ].join('\n');

  return { headline, subline, insights: ranked, scorecard, period, text };
}
