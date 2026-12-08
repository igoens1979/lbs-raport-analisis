import { formatNumber, formatPercent, formatRupiah } from './formatters';
import type { NameValue } from '../types/report.types';
import type { CrmRow, CrmSheetAnalysis } from '../types/crm.types';

export interface CrmKpi {
  label: string;
  value: string;
  note?: string;
  tone?: 'default' | 'positive' | 'negative';
}

export interface CrmChart {
  title: string;
  subtitle: string;
  data: NameValue[];
  money: boolean;
}

function str(row: CrmRow, key: string): string {
  const value = row[key];
  if (value === null || value === undefined) return '';
  return String(value).trim();
}

function num(row: CrmRow, key: string): number {
  const value = row[key];
  return typeof value === 'number' && Number.isFinite(value) ? value : 0;
}

function group(rows: CrmRow[], key: string, valueKey: string): NameValue[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const name = str(row, key) || 'Tanpa nama';
    totals.set(name, (totals.get(name) ?? 0) + num(row, valueKey));
  }
  return [...totals.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value)
    .slice(0, 10);
}

function countBy(rows: CrmRow[], key: string): NameValue[] {
  const totals = new Map<string, number>();
  for (const row of rows) {
    const name = str(row, key) || 'Lainnya';
    totals.set(name, (totals.get(name) ?? 0) + 1);
  }
  return [...totals.entries()]
    .map(([name, value]) => ({ name, value }))
    .sort((a, b) => b.value - a.value);
}

function deliveryStatus(status: string): string {
  const value = status.toLowerCase();
  if (/lunas|dibayar/.test(value)) return 'Lunas';
  if (/sebagian/.test(value)) return 'Bayar Sebagian';
  if (/diinvoice/.test(value)) return 'Diinvoice';
  if (/dikirim/.test(value)) return 'Dikirim';
  return 'Lainnya';
}

export function kpisForSheet(sheet: CrmSheetAnalysis): CrmKpi[] {
  const rows = sheet.rows;
  switch (sheet.kind) {
    case 'delivery': {
      const documents = new Set(rows.map((row) => str(row, 'no_sj')).filter(Boolean)).size;
      const volume = rows.reduce((sum, row) => sum + num(row, 'volume'), 0);
      const nilai = rows.reduce((sum, row) => sum + num(row, 'nilai'), 0);
      const statuses = countBy(rows.map((row) => ({ status: deliveryStatus(str(row, 'status')) })), 'status');
      const lunas = statuses.find((item) => item.name === 'Lunas')?.value ?? 0;
      return [
        { label: 'Total surat jalan', value: formatNumber(documents), note: `${formatNumber(rows.length)} baris pengiriman` },
        { label: 'Total volume', value: `${formatNumber(volume)} m³`, note: 'Akumulasi volume terkirim' },
        { label: 'Total omzet / nilai SJ', value: formatRupiah(nilai), note: 'Nilai dari sheet Surat Jalan' },
        { label: 'Persentase lunas', value: formatPercent(documents === 0 ? 0 : (lunas / documents) * 100), note: `${formatNumber(lunas)} SJ berstatus lunas` },
      ];
    }
    case 'deliverySummary': {
      const totalSj = rows.reduce((sum, row) => sum + num(row, 'total_sj'), 0);
      const volume = rows.reduce((sum, row) => sum + num(row, 'volume'), 0);
      const nilai = rows.reduce((sum, row) => sum + num(row, 'nilai'), 0);
      const lunas = rows.reduce((sum, row) => sum + num(row, 'lunas'), 0);
      return [
        { label: 'Total surat jalan', value: formatNumber(totalSj), note: `${formatNumber(rows.length)} pelanggan` },
        { label: 'Total volume', value: `${formatNumber(volume)} m³` },
        { label: 'Total nilai', value: formatRupiah(nilai) },
        { label: 'SJ lunas', value: formatNumber(lunas), tone: 'positive' },
      ];
    }
    case 'invoice': {
      const total = rows.reduce((sum, row) => sum + num(row, 'total'), 0);
      const dpp = rows.reduce((sum, row) => sum + num(row, 'dpp'), 0);
      const ppn = rows.reduce((sum, row) => sum + num(row, 'ppn'), 0);
      const overdue = rows.filter((row) => str(row, 'status').toLowerCase().includes('terlambat'));
      const overdueAmount = overdue.reduce((sum, row) => sum + num(row, 'total'), 0);
      return [
        { label: 'Total tagihan', value: formatRupiah(total), note: `${formatNumber(rows.length)} invoice` },
        { label: 'DPP', value: formatRupiah(dpp) },
        { label: 'PPN', value: formatRupiah(ppn) },
        {
          label: 'Terlambat',
          value: formatRupiah(overdueAmount),
          note: `${formatNumber(overdue.length)} invoice terlambat`,
          tone: overdueAmount > 0 ? 'negative' : 'default',
        },
      ];
    }
    case 'invoiceSummary': {
      const total = rows.reduce((sum, row) => sum + num(row, 'total'), 0);
      return [
        { label: 'Total tagihan', value: formatRupiah(total), note: `${formatNumber(rows.length)} rekap pelanggan` },
        { label: 'Rata-rata per pelanggan', value: formatRupiah(rows.length ? total / rows.length : 0) },
      ];
    }
    case 'cash':
    case 'mandiri':
    case 'bca':
    case 'kasOperasional': {
      const cashIn = rows.reduce((sum, row) => sum + num(row, 'masuk'), 0);
      const cashOut = rows.reduce((sum, row) => sum + num(row, 'keluar'), 0);
      return [
        { label: 'Arus kas bersih', value: formatRupiah(cashIn - cashOut), note: 'Masuk dikurangi keluar', tone: cashIn - cashOut < 0 ? 'negative' : 'default' },
        { label: 'Total pemasukan', value: formatRupiah(cashIn), tone: 'positive' },
        { label: 'Total pengeluaran', value: formatRupiah(cashOut) },
        { label: 'Jumlah transaksi', value: formatNumber(rows.length) },
      ];
    }
    case 'expenseCategory': {
      const total = rows.reduce((sum, row) => sum + num(row, 'total_keluar'), 0);
      const count = rows.reduce((sum, row) => sum + num(row, 'jumlah_transaksi'), 0);
      return [
        { label: 'Total pengeluaran', value: formatRupiah(total) },
        { label: 'Jumlah transaksi', value: formatNumber(count), note: `${formatNumber(rows.length)} kategori` },
      ];
    }
  }
}

export function chartForSheet(sheet: CrmSheetAnalysis): CrmChart | null {
  const rows = sheet.rows;
  switch (sheet.kind) {
    case 'delivery':
      return {
        title: 'Nilai surat jalan per pelanggan',
        subtitle: 'Total nilai pengiriman — 10 pelanggan teratas',
        data: group(rows, 'pelanggan', 'nilai'),
        money: true,
      };
    case 'deliverySummary':
      return {
        title: 'Nilai SJ per pelanggan',
        subtitle: 'Rekap dari sheet SJ Per Pelanggan',
        data: group(rows, 'pelanggan', 'nilai'),
        money: true,
      };
    case 'invoice':
      return {
        title: 'Tagihan per pelanggan',
        subtitle: 'Total invoice — 10 pelanggan teratas',
        data: group(rows, 'pelanggan', 'total'),
        money: true,
      };
    case 'invoiceSummary':
      return {
        title: 'Tagihan per pelanggan',
        subtitle: 'Rekap dari sheet Invoice per Pelanggan',
        data: group(rows, 'pelanggan', 'total'),
        money: true,
      };
    case 'cash':
      return {
        title: 'Pengeluaran per kategori',
        subtitle: 'Akumulasi kas keluar seluruh rekening',
        data: group(rows, 'kategori', 'keluar'),
        money: true,
      };
    case 'mandiri':
    case 'bca':
    case 'kasOperasional':
      return {
        title: 'Pengeluaran per kategori',
        subtitle: `Akumulasi kas keluar — ${sheet.menuLabel}`,
        data: group(rows, 'kategori', 'keluar'),
        money: true,
      };
    case 'expenseCategory':
      return {
        title: 'Total pengeluaran per kategori',
        subtitle: 'Rekap kategori pengeluaran',
        data: group(rows, 'kategori', 'total_keluar'),
        money: true,
      };
  }
}
