import { calculateMetrics, makeTitle } from './analytics';
import type { NormalizedRow, ReportCategory, ReportRecord } from '../types/report.types';

export const DEMO_USER_ID = '00000000-0000-0000-0000-000000000001';

interface DemoMeta {
  id: string;
  category: ReportCategory;
  title: string;
  fileName: string;
  createdAt: string;
  mapping: Record<string, string>;
}

interface DeliverySeed {
  date: string;
  no: string;
  customer: string;
  item: string;
  qty: number;
  satuan: string;
  status: string;
  ekspedisi: string;
}

interface OmzetSeed {
  date: string;
  invoice: string;
  customer: string;
  product: string;
  qty: number;
  price: number;
  discount: number;
}

interface InvoiceSeed {
  no: string;
  sj: string;
  date: string;
  due: string;
  customer: string;
  amount: number;
  paid: number;
}

interface CashSeed {
  date: string;
  ref: string;
  category: string;
  note: string;
  type: string;
  amount: number;
}

const deliverySeeds: DeliverySeed[] = [
  { date: '2026-11-24', no: 'SJ-2611-001', customer: 'PT Sinar Abadi', item: 'Air Mineral 600ml', qty: 120, satuan: 'dus', status: 'Terkirim', ekspedisi: 'JNE' },
  { date: '2026-11-25', no: 'SJ-2611-002', customer: 'CV Mitra Usaha', item: 'Teh Botol 350ml', qty: 80, satuan: 'dus', status: 'Terkirim', ekspedisi: 'J&T' },
  { date: '2026-11-26', no: 'SJ-2611-003', customer: 'Toko Buah Naga', item: 'Kopi Sachet', qty: 45, satuan: 'renceng', status: 'Terkirim', ekspedisi: 'Internal' },
  { date: '2026-11-27', no: 'SJ-2611-004', customer: 'PT Nusantara Raya', item: 'Minyak Goreng 1L', qty: 60, satuan: 'dus', status: 'Terkirim', ekspedisi: 'JNE' },
  { date: '2026-11-28', no: 'SJ-2611-005', customer: 'CV Berkah Jaya', item: 'Biskuit Roma', qty: 95, satuan: 'dus', status: 'Pending', ekspedisi: 'J&T' },
  { date: '2026-11-29', no: 'SJ-2611-006', customer: 'PT Sinar Abadi', item: 'Gula Pasir 1kg', qty: 70, satuan: 'karung', status: 'Terkirim', ekspedisi: 'Internal' },
  { date: '2026-12-01', no: 'SJ-2612-001', customer: 'Toko Sumber Rejeki', item: 'Detergen 1kg', qty: 52, satuan: 'dus', status: 'Terkirim', ekspedisi: 'JNE' },
  { date: '2026-12-02', no: 'SJ-2612-002', customer: 'CV Mitra Usaha', item: 'Air Mineral 600ml', qty: 140, satuan: 'dus', status: 'Terkirim', ekspedisi: 'J&T' },
  { date: '2026-12-03', no: 'SJ-2612-003', customer: 'PT Anugerah Makmur', item: 'Sabun Mandi', qty: 38, satuan: 'dus', status: 'Retur', ekspedisi: 'Internal' },
  { date: '2026-12-04', no: 'SJ-2612-004', customer: 'PT Nusantara Raya', item: 'Teh Botol 350ml', qty: 110, satuan: 'dus', status: 'Terkirim', ekspedisi: 'JNE' },
  { date: '2026-12-05', no: 'SJ-2612-005', customer: 'CV Tiga Putra', item: 'Kopi Sachet', qty: 64, satuan: 'renceng', status: 'Terkirim', ekspedisi: 'J&T' },
  { date: '2026-12-06', no: 'SJ-2612-006', customer: 'PT Sinar Abadi', item: 'Minyak Goreng 1L', qty: 88, satuan: 'dus', status: 'Terkirim', ekspedisi: 'Internal' },
  { date: '2026-12-07', no: 'SJ-2612-007', customer: 'Toko Buah Naga', item: 'Biskuit Roma', qty: 41, satuan: 'dus', status: 'Pending', ekspedisi: 'JNE' },
  { date: '2026-12-07', no: 'SJ-2612-008', customer: 'CV Berkah Jaya', item: 'Gula Pasir 1kg', qty: 55, satuan: 'karung', status: 'Terkirim', ekspedisi: 'J&T' },
];

const deliveryPlates = [
  'B 1428 SJA', 'B 3071 MTR', 'D 4182 BNT', 'B 2256 NGX', 'F 6019 KRM',
  'B 7743 GUL', 'B 1905 SRK', 'D 3328 UMT', 'B 5561 AMK', 'B 4087 NTR',
  'F 2774 TPR', 'B 8812 SAB', 'D 1640 BJN', 'B 6935 GRM',
];

const deliveryDrivers = [
  'Slamet', 'Joko', 'Rudi', 'Bagus', 'Andi', 'Sutris', 'Herman',
  'Dimas', 'Hadi', 'Wanto', 'Dedi', 'Seno', 'Iwan', 'Bambang',
];

const deliveryPrices = [
  48000, 52000, 95000, 145000, 41000, 62000, 78000,
  48000, 55000, 52000, 95000, 145000, 41000, 62000,
];

const deliveryDiscounts = [
  0, 200000, 0, 0, 100000, 0, 0,
  400000, 0, 250000, 0, 500000, 0, 0,
];

const omzetSeeds: OmzetSeed[] = [
  { date: '2026-12-01', invoice: 'INV/2612/001', customer: 'PT Sinar Abadi', product: 'Air Mineral 600ml', qty: 120, price: 48000, discount: 0 },
  { date: '2026-12-01', invoice: 'INV/2612/002', customer: 'CV Mitra Usaha', product: 'Teh Botol 350ml', qty: 80, price: 52000, discount: 200000 },
  { date: '2026-12-02', invoice: 'INV/2612/003', customer: 'PT Nusantara Raya', product: 'Minyak Goreng 1L', qty: 60, price: 145000, discount: 0 },
  { date: '2026-12-02', invoice: 'INV/2612/004', customer: 'Toko Buah Naga', product: 'Kopi Sachet', qty: 45, price: 95000, discount: 150000 },
  { date: '2026-12-03', invoice: 'INV/2612/005', customer: 'PT Sinar Abadi', product: 'Gula Pasir 1kg', qty: 70, price: 62000, discount: 0 },
  { date: '2026-12-03', invoice: 'INV/2612/006', customer: 'CV Berkah Jaya', product: 'Biskuit Roma', qty: 95, price: 41000, discount: 100000 },
  { date: '2026-12-04', invoice: 'INV/2612/007', customer: 'Toko Sumber Rejeki', product: 'Detergen 1kg', qty: 52, price: 78000, discount: 0 },
  { date: '2026-12-04', invoice: 'INV/2612/008', customer: 'CV Mitra Usaha', product: 'Air Mineral 600ml', qty: 140, price: 48000, discount: 400000 },
  { date: '2026-12-05', invoice: 'INV/2612/009', customer: 'PT Anugerah Makmur', product: 'Sabun Mandi', qty: 38, price: 55000, discount: 0 },
  { date: '2026-12-05', invoice: 'INV/2612/010', customer: 'PT Nusantara Raya', product: 'Teh Botol 350ml', qty: 110, price: 52000, discount: 250000 },
  { date: '2026-12-06', invoice: 'INV/2612/011', customer: 'CV Tiga Putra', product: 'Kopi Sachet', qty: 64, price: 95000, discount: 0 },
  { date: '2026-12-06', invoice: 'INV/2612/012', customer: 'PT Sinar Abadi', product: 'Minyak Goreng 1L', qty: 88, price: 145000, discount: 500000 },
  { date: '2026-12-06', invoice: 'INV/2612/013', customer: 'Toko Buah Naga', product: 'Biskuit Roma', qty: 41, price: 41000, discount: 0 },
  { date: '2026-12-07', invoice: 'INV/2612/014', customer: 'CV Berkah Jaya', product: 'Gula Pasir 1kg', qty: 55, price: 62000, discount: 0 },
  { date: '2026-12-07', invoice: 'INV/2612/015', customer: 'Toko Sumber Rejeki', product: 'Detergen 1kg', qty: 34, price: 78000, discount: 100000 },
  { date: '2026-12-07', invoice: 'INV/2612/016', customer: 'PT Nusantara Raya', product: 'Sabun Mandi', qty: 47, price: 55000, discount: 0 },
];

const invoiceSeeds: InvoiceSeed[] = [
  { no: 'INV/2611/041', sj: 'SJ-2611-001', date: '2026-11-24', due: '2026-12-01', customer: 'PT Sinar Abadi', amount: 5760000, paid: 5760000 },
  { no: 'INV/2611/042', sj: 'SJ-2611-002', date: '2026-11-25', due: '2026-12-02', customer: 'CV Mitra Usaha', amount: 4160000, paid: 4160000 },
  { no: 'INV/2611/043', sj: 'SJ-2611-003', date: '2026-11-26', due: '2026-12-03', customer: 'Toko Buah Naga', amount: 4125000, paid: 2000000 },
  { no: 'INV/2611/044', sj: 'SJ-2611-004', date: '2026-11-27', due: '2026-12-04', customer: 'PT Nusantara Raya', amount: 8700000, paid: 0 },
  { no: 'INV/2611/045', sj: 'SJ-2611-005', date: '2026-11-28', due: '2026-12-05', customer: 'CV Berkah Jaya', amount: 3895000, paid: 1500000 },
  { no: 'INV/2611/046', sj: 'SJ-2611-006', date: '2026-11-29', due: '2026-11-30', customer: 'PT Sinar Abadi', amount: 4340000, paid: 0 },
  { no: 'INV/2612/001', sj: 'SJ-2612-001', date: '2026-12-01', due: '2026-12-08', customer: 'Toko Sumber Rejeki', amount: 4056000, paid: 4056000 },
  { no: 'INV/2612/002', sj: 'SJ-2612-002', date: '2026-12-02', due: '2026-12-09', customer: 'CV Mitra Usaha', amount: 6320000, paid: 3000000 },
  { no: 'INV/2612/003', sj: 'SJ-2612-003', date: '2026-12-03', due: '2026-12-10', customer: 'PT Anugerah Makmur', amount: 2090000, paid: 0 },
  { no: 'INV/2612/004', sj: 'SJ-2612-004', date: '2026-12-04', due: '2026-12-11', customer: 'PT Nusantara Raya', amount: 5720000, paid: 0 },
  { no: 'INV/2612/005', sj: 'SJ-2612-005', date: '2026-12-05', due: '2026-12-12', customer: 'CV Tiga Putra', amount: 6080000, paid: 6080000 },
  { no: 'INV/2612/006', sj: 'SJ-2612-006', date: '2026-12-06', due: '2026-12-13', customer: 'PT Sinar Abadi', amount: 12760000, paid: 0 },
  { no: 'INV/2612/007', sj: 'SJ-2612-007', date: '2026-12-07', due: '2026-12-14', customer: 'Toko Buah Naga', amount: 1681000, paid: 0 },
  { no: 'INV/2612/008', sj: 'SJ-2612-008', date: '2026-12-07', due: '2026-12-15', customer: 'CV Berkah Jaya', amount: 3410000, paid: 1000000 },
];

const cashSeeds: CashSeed[] = [
  { date: '2026-11-01', ref: 'BKM-1101', category: 'Penjualan', note: 'Pelunasan INV/2610/088', type: 'Pemasukan', amount: 12500000 },
  { date: '2026-11-03', ref: 'BKK-1103', category: 'Pembelian', note: 'Restock gula pasir', type: 'Pengeluaran', amount: 8400000 },
  { date: '2026-11-05', ref: 'BKK-1105', category: 'Operasional', note: 'Listrik kantor & gudang', type: 'Pengeluaran', amount: 2350000 },
  { date: '2026-11-07', ref: 'BKM-1107', category: 'Penjualan', note: 'Penjualan tunai Toko Buah Naga', type: 'Pemasukan', amount: 4125000 },
  { date: '2026-11-10', ref: 'BKK-1110', category: 'Gaji', note: 'Gaji karyawan periode Nov', type: 'Pengeluaran', amount: 18500000 },
  { date: '2026-11-12', ref: 'BKM-1112', category: 'Penjualan', note: 'Pembayaran CV Mitra Usaha', type: 'Pemasukan', amount: 9680000 },
  { date: '2026-11-15', ref: 'BKK-1115', category: 'Transportasi', note: 'Ongkos kirim JNE & J&T', type: 'Pengeluaran', amount: 3120000 },
  { date: '2026-11-18', ref: 'BKM-1118', category: 'Penjualan', note: 'Pelunasan PT Nusantara Raya', type: 'Pemasukan', amount: 14300000 },
  { date: '2026-11-21', ref: 'BKK-1121', category: 'Marketing', note: 'Iklan marketplace', type: 'Pengeluaran', amount: 2750000 },
  { date: '2026-11-25', ref: 'BKM-1125', category: 'Penjualan', note: 'Penjualan tunai CV Berkah Jaya', type: 'Pemasukan', amount: 6780000 },
  { date: '2026-11-28', ref: 'BKK-1128', category: 'Pembelian', note: 'Restock minyak goreng', type: 'Pengeluaran', amount: 11600000 },
  { date: '2026-12-01', ref: 'BKM-1201', category: 'Penjualan', note: 'Pembayaran PT Sinar Abadi', type: 'Pemasukan', amount: 5760000 },
  { date: '2026-12-02', ref: 'BKK-1202', category: 'Operasional', note: 'Sewa gudang Desember', type: 'Pengeluaran', amount: 6500000 },
  { date: '2026-12-03', ref: 'BKM-1203', category: 'Penjualan', note: 'Pembayaran CV Mitra Usaha', type: 'Pemasukan', amount: 4160000 },
  { date: '2026-12-04', ref: 'BKK-1204', category: 'Pembelian', note: 'Restock teh botol', type: 'Pengeluaran', amount: 7320000 },
  { date: '2026-12-05', ref: 'BKM-1205', category: 'Penjualan', note: 'Penjualan tunai Toko Sumber Rejeki', type: 'Pemasukan', amount: 4056000 },
  { date: '2026-12-06', ref: 'BKK-1206', category: 'Transportasi', note: 'BBM armada pengiriman', type: 'Pengeluaran', amount: 1980000 },
  { date: '2026-12-07', ref: 'BKM-1207', category: 'Penjualan', note: 'Pembayaran CV Tiga Putra', type: 'Pemasukan', amount: 6080000 },
];

const metas: DemoMeta[] = [
  {
    id: '11111111-1111-4111-8111-111111111111',
    category: 'SURAT_JALAN',
    title: 'Laporan Surat Jalan · 24 Nov s.d. 07 Des 2026',
    fileName: 'surat_jalan_nov_des_2026.xlsx',
    createdAt: '2026-12-01T09:24:00.000Z',
    mapping: { 'No SJ': 'no_surat_jalan', 'Tanggal Kirim': 'tanggal_kirim', Pelanggan: 'nama_pelanggan', Barang: 'nama_barang', Qty: 'qty', 'Harga Satuan': 'harga_satuan', Diskon: 'diskon', Satuan: 'satuan', Status: 'status_pengiriman', 'No Polisi': 'nomor_polisi', Driver: 'nama_driver', Ekspedisi: 'ekspedisi' },
  },
  {
    id: '22222222-2222-4222-8222-222222222222',
    category: 'OMZET',
    title: 'Laporan Omzet · 01 Des s.d. 07 Des 2026',
    fileName: 'omzet_desa_2026.xlsx',
    createdAt: '2026-12-02T15:10:00.000Z',
    mapping: { 'Tanggal Transaksi': 'tanggal_transaksi', 'No Faktur': 'no_faktur', Pelanggan: 'nama_pelanggan', Produk: 'nama_produk', Qty: 'qty', 'Harga Satuan': 'harga_satuan', Diskon: 'diskon', 'Total Omzet': 'total_omzet' },
  },
  {
    id: '33333333-3333-4333-8333-333333333333',
    category: 'INVOICE',
    title: 'Laporan Penagihan · 24 Nov s.d. 07 Des 2026',
    fileName: 'piutang_desa_2026.xlsx',
    createdAt: '2026-12-03T07:45:00.000Z',
    mapping: { 'No Invoice': 'no_invoice', 'No SJ': 'no_surat_jalan', 'Tanggal Invoice': 'tanggal_invoice', 'Jatuh Tempo': 'tanggal_jatuh_tempo', Pelanggan: 'nama_pelanggan', 'Nilai Tagihan': 'nilai_tagihan', 'Jumlah Terbayar': 'jumlah_terbayar', 'Sisa Tagihan': 'sisa_tagihan', 'Status Bayar': 'status_bayar' },
  },
  {
    id: '44444444-4444-4444-8444-444444444444',
    category: 'KEUANGAN',
    title: 'Laporan Keuangan · 01 Nov s.d. 07 Des 2026',
    fileName: 'arus_kas_nov_des_2026.xlsx',
    createdAt: '2026-12-04T08:05:00.000Z',
    mapping: { Tanggal: 'tanggal', 'No Bukti': 'no_bukti', 'Kategori Akun': 'kategori_akun', Keterangan: 'keterangan', Tipe: 'tipe', Nominal: 'nominal' },
  },
];

function deliveryRows(): NormalizedRow[] {
  return deliverySeeds.map((seed, index) => ({
    row_index: index + 2,
    no_surat_jalan: seed.no,
    tanggal_kirim: seed.date,
    nama_pelanggan: seed.customer,
    nama_barang: seed.item,
    qty: seed.qty,
    harga_satuan: deliveryPrices[index] ?? 0,
    diskon: deliveryDiscounts[index] ?? 0,
    satuan: seed.satuan,
    status_pengiriman: seed.status,
    nomor_polisi: deliveryPlates[index] ?? '',
    nama_driver: deliveryDrivers[index] ?? '',
    ekspedisi: seed.ekspedisi,
  }));
}

function omzetRows(): NormalizedRow[] {
  return omzetSeeds.map((seed, index) => ({
    row_index: index + 2,
    tanggal_transaksi: seed.date,
    no_faktur: seed.invoice,
    nama_pelanggan: seed.customer,
    nama_produk: seed.product,
    qty: seed.qty,
    harga_satuan: seed.price,
    diskon: seed.discount,
    total_omzet: seed.qty * seed.price - seed.discount,
  }));
}

function invoiceRows(): NormalizedRow[] {
  return invoiceSeeds.map((seed, index) => {
    const sisa = seed.amount - seed.paid;
    return {
      row_index: index + 2,
      no_invoice: seed.no,
      no_surat_jalan: seed.sj,
      tanggal_invoice: seed.date,
      tanggal_jatuh_tempo: seed.due,
      nama_pelanggan: seed.customer,
      nilai_tagihan: seed.amount,
      jumlah_terbayar: seed.paid,
      sisa_tagihan: sisa,
      status_bayar: sisa === 0 ? 'Lunas' : seed.paid === 0 ? 'Belum Lunas' : 'Sebagian',
    };
  });
}

function cashRows(): NormalizedRow[] {
  return cashSeeds.map((seed, index) => ({
    row_index: index + 2,
    tanggal: seed.date,
    no_bukti: seed.ref,
    kategori_akun: seed.category,
    keterangan: seed.note,
    tipe: seed.type,
    nominal: seed.amount,
  }));
}

let cache: ReportRecord[] | null = null;

/** Believable, internally consistent example data; replace with real Supabase rows. */
export function getDemoReports(): ReportRecord[] {
  if (cache) return cache;
  const rowsByCategory: Record<ReportCategory, NormalizedRow[]> = {
    SURAT_JALAN: deliveryRows(),
    OMZET: omzetRows(),
    INVOICE: invoiceRows(),
    KEUANGAN: cashRows(),
  };
  cache = metas.map((meta) => {
    const rows = rowsByCategory[meta.category];
    const metrics = calculateMetrics(meta.category, rows);
    return {
      id: meta.id,
      user_id: DEMO_USER_ID,
      category: meta.category,
      title: makeTitle(meta.category, metrics.periodStart, metrics.periodEnd, meta.fileName),
      period_start: metrics.periodStart,
      period_end: metrics.periodEnd,
      file_url: null,
      file_name: meta.fileName,
      column_mapping: meta.mapping,
      summary_metrics: metrics,
      row_count: rows.length,
      created_at: meta.createdAt,
      rows,
    };
  });
  return cache;
}
