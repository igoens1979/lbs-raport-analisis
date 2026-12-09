import { formatNumber, formatRupiah } from './formatters';
import type { CrmAnalysis, CrmRow } from '../types/crm.types';

export interface FleetExpense {
  date: string;
  description: string;
  category: string;
  amount: number;
  group: 'BBM' | 'Ban' | 'Rem' | 'Lainnya';
  note: string;
}

export interface FleetAnalysis {
  vehicle: string;
  bbmTotal: number;
  bbmCount: number;
  bbmAverage: number;
  nonBbmTotal: number;
  trips: number;
  volume: number;
  sjCount: number;
  bbmPerTrip: number;
  bbmPerM3: number;
  expenses: FleetExpense[];
  reviewTotal: number;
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

function classify(description: string, category: string): FleetExpense['group'] {
  if (/bbm|solar|bensin/i.test(category) || /solar|bensin/i.test(description)) return 'BBM';
  if (/ban|tambal|manset/i.test(description)) return 'Ban';
  if (/rem/i.test(description)) return 'Rem';
  return 'Lainnya';
}

/** Analisa pengeluaran kas operasional untuk satu unit armada. */
export function analyzeFleet(analysis: CrmAnalysis, plate = 'DD 8238 UF'): FleetAnalysis | null {
  const target = plate.toLowerCase();
  const cashSheet = analysis.sheets.find((sheet) => sheet.kind === 'kasOperasional')
    ?? analysis.sheets.find((sheet) => sheet.kind === 'cash');
  const deliverySheet = analysis.sheets.find((sheet) => sheet.kind === 'delivery');
  if (!cashSheet) return null;

  const related = cashSheet.rows.filter((row) => {
    const description = str(row, 'deskripsi').toLowerCase();
    return description.includes(target) || description.includes('8238') || description.includes('canter');
  });
  if (related.length === 0) return null;

  const expenses: FleetExpense[] = related.map((row) => {
    const description = str(row, 'deskripsi');
    const category = str(row, 'kategori');
    const group = classify(description, category);
    return {
      date: str(row, 'tanggal'),
      description,
      category,
      amount: num(row, 'keluar'),
      group,
      note: group === 'Ban'
        ? 'Perlu bukti kondisi ban & jadwal servis'
        : group === 'Rem'
          ? 'Alat bisa dicatat sebagai aset'
          : group === 'BBM'
            ? 'Bahan bakar — di luar fokus penghematan ini'
            : 'Perlu penjelasan lebih lanjut',
    };
  });

  const bbm = expenses.filter((item) => item.group === 'BBM');
  const nonBbm = expenses.filter((item) => item.group !== 'BBM');
  const bbmTotal = bbm.reduce((sum, item) => sum + item.amount, 0);
  const nonBbmTotal = nonBbm.reduce((sum, item) => sum + item.amount, 0);
  const tyreTotal = expenses.filter((item) => item.group === 'Ban').reduce((sum, item) => sum + item.amount, 0);
  const brakeTotal = expenses.filter((item) => item.group === 'Rem').reduce((sum, item) => sum + item.amount, 0);

  const deliveryRows = deliverySheet?.rows.filter((row) => {
    const nopol = str(row, 'nopol').toLowerCase();
    return nopol.includes(target) || nopol.includes('8238') || nopol.includes('canter');
  }) ?? [];
  const trips = deliveryRows.reduce((sum, row) => sum + num(row, 'trips'), 0);
  const volume = deliveryRows.reduce((sum, row) => sum + num(row, 'volume'), 0);

  const recommendations: string[] = [];
  if (tyreTotal > 0) {
    recommendations.push(
      `Minta bukti foto dan nota servis untuk ${formatRupiah(tyreTotal)} pengeluaran ban; dua transaksi ban dalam September berpotensi tumpang tindih.`,
    );
  }
  if (brakeTotal > 0) {
    recommendations.push(
      `Catat alat penyetel rem ${formatRupiah(brakeTotal)} sebagai aset perbengkelan, bukan biaya operasional bulanan.`,
    );
  }
  recommendations.push(
    `Tetapkan plafon servis ban/rem per unit per bulan dan minta persetujuan bila melewati batas.`,
  );
  if (trips > 0) {
    recommendations.push(
      `Jadikan acuan efisiensi: ${formatRupiah(Math.round(bbmTotal / trips))} BBM per trip dan ${formatNumber(volume)} m³ terkirim dari ${formatNumber(trips)} trip.`,
    );
  }

  const text = [
    `ANALISA KAS OPERASIONAL — ${plate}`,
    `BBM: ${formatRupiah(bbmTotal)} dari ${formatNumber(bbm.length)} transaksi (rata-rata ${formatRupiah(Math.round(bbmTotal / Math.max(bbm.length, 1)))})`,
    `Pengeluaran selain BBM: ${formatRupiah(nonBbmTotal)}`,
    `Ban: ${formatRupiah(tyreTotal)} · Rem: ${formatRupiah(brakeTotal)}`,
    `Surat jalan: ${formatNumber(deliveryRows.length)} SJ · ${formatNumber(trips)} trip · ${formatNumber(volume)} m³`,
    '',
    'REKOMENDASI:',
    ...recommendations.map((item, index) => `${index + 1}. ${item}`),
  ].join('\n');

  return {
    vehicle: plate,
    bbmTotal,
    bbmCount: bbm.length,
    bbmAverage: Math.round(bbmTotal / Math.max(bbm.length, 1)),
    nonBbmTotal,
    trips,
    volume,
    sjCount: deliveryRows.length,
    bbmPerTrip: trips > 0 ? Math.round(bbmTotal / trips) : 0,
    bbmPerM3: volume > 0 ? Math.round(bbmTotal / volume) : 0,
    expenses,
    reviewTotal: tyreTotal + brakeTotal,
    recommendations,
    text,
  };
}
