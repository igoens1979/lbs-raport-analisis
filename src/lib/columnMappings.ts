import type {
  ColumnMapping,
  FieldDefinition,
  ReportCategory,
} from '../types/report.types';

export const FIELD_DEFINITIONS: Record<ReportCategory, FieldDefinition[]> = {
  SURAT_JALAN: [
    {
      key: 'no_surat_jalan',
      label: 'No. Surat Jalan',
      type: 'text',
      required: true,
      aliases: ['no sj', 'no surat jalan', 'nomor surat jalan', 'no do', 'no delivery', 'delivery number', 'delivery no', 'sj', 'do'],
    },
    {
      key: 'tanggal_kirim',
      label: 'Tanggal Kirim',
      type: 'date',
      aliases: ['tanggal kirim', 'tgl kirim', 'tanggal surat jalan', 'tanggal', 'tgl', 'date', 'shipping date'],
    },
    {
      key: 'nama_pelanggan',
      label: 'Nama Pelanggan',
      type: 'text',
      required: true,
      aliases: ['nama pelanggan', 'pelanggan', 'nama customer', 'customer', 'penerima', 'tujuan', 'to'],
    },
    {
      key: 'nama_barang',
      label: 'Nama Barang',
      type: 'text',
      aliases: ['nama barang', 'barang', 'nama produk', 'produk', 'item', 'deskripsi', 'description', 'jenis barang'],
    },
    {
      key: 'qty',
      label: 'Qty',
      type: 'number',
      aliases: ['qty', 'jumlah', 'jml', 'kuantitas', 'quantity', 'volume'],
    },
    {
      key: 'harga_satuan',
      label: 'Harga Satuan',
      type: 'currency',
      aliases: ['harga satuan', 'harga jual', 'harga', 'unit price', 'price', 'tarif'],
    },
    {
      key: 'diskon',
      label: 'Diskon',
      type: 'currency',
      aliases: ['diskon', 'discount', 'potongan', 'disc'],
    },
    {
      key: 'total_omzet',
      label: 'Total Omzet',
      type: 'currency',
      aliases: ['total omzet', 'omzet', 'total nilai', 'total harga', 'nilai total', 'grand total', 'jumlah total', 'amount'],
    },
    {
      key: 'satuan',
      label: 'Satuan',
      type: 'text',
      aliases: ['satuan', 'unit', 'uom', 'sat'],
    },
    {
      key: 'status_pengiriman',
      label: 'Status Pengiriman',
      type: 'text',
      aliases: ['status pengiriman', 'status kirim', 'status', 'delivery status', 'kondisi', 'state'],
    },
    {
      key: 'nomor_polisi',
      label: 'Nomor Polisi',
      type: 'text',
      aliases: ['nomor polisi', 'no polisi', 'nopol', 'no plat', 'plat nomor', 'plat', 'nomor kendaraan', 'no kendaraan', 'plate', 'no pol'],
    },
    {
      key: 'nama_driver',
      label: 'Nama Driver',
      type: 'text',
      aliases: ['nama driver', 'driver', 'nama supir', 'supir', 'sopir', 'nama sopir', 'pengemudi', 'nama pengemudi'],
    },
    {
      key: 'ekspedisi',
      label: 'Ekspedisi',
      type: 'text',
      aliases: ['ekspedisi', 'ekspedisi pengiriman', 'jasa kirim', 'kurir', 'armada', 'forwarder', 'pengirim'],
    },
  ],
  OMZET: [
    {
      key: 'tanggal_transaksi',
      label: 'Tanggal Transaksi',
      type: 'date',
      aliases: ['tanggal transaksi', 'tgl transaksi', 'tanggal order', 'tanggal faktur', 'tanggal', 'tgl', 'date', 'periode'],
    },
    {
      key: 'no_faktur',
      label: 'No. Faktur / Order',
      type: 'text',
      aliases: ['no faktur', 'nomor faktur', 'no order', 'no transaksi', 'order number', 'invoice no', 'no invoice', 'kode transaksi', 'no sj'],
    },
    {
      key: 'nama_pelanggan',
      label: 'Nama Pelanggan',
      type: 'text',
      required: true,
      aliases: ['nama pelanggan', 'pelanggan', 'nama customer', 'customer', 'buyer', 'konsumen'],
    },
    {
      key: 'nama_produk',
      label: 'Produk / Item',
      type: 'text',
      aliases: ['nama produk', 'produk', 'nama barang', 'barang', 'item', 'deskripsi', 'description'],
    },
    {
      key: 'qty',
      label: 'Qty',
      type: 'number',
      aliases: ['qty', 'jumlah', 'jml', 'kuantitas', 'quantity'],
    },
    {
      key: 'harga_satuan',
      label: 'Harga Satuan',
      type: 'currency',
      aliases: ['harga satuan', 'harga jual', 'harga', 'unit price', 'price'],
    },
    {
      key: 'diskon',
      label: 'Diskon',
      type: 'currency',
      aliases: ['diskon', 'discount', 'potongan', 'disc'],
    },
    {
      key: 'total_omzet',
      label: 'Total Omzet',
      type: 'currency',
      required: true,
      aliases: ['total omzet', 'omzet', 'total penjualan', 'net sales', 'nilai transaksi', 'total', 'grand total', 'subtotal', 'amount', 'total rp'],
    },
  ],
  INVOICE: [
    {
      key: 'no_invoice',
      label: 'No. Invoice',
      type: 'text',
      required: true,
      aliases: ['no invoice', 'nomor invoice', 'invoice no', 'no faktur', 'no tagihan', 'bill no', 'invoice'],
    },
    {
      key: 'no_surat_jalan',
      label: 'No. Surat Jalan',
      type: 'text',
      aliases: ['no sj', 'no surat jalan', 'sj', 'delivery no'],
    },
    {
      key: 'tanggal_invoice',
      label: 'Tanggal Invoice',
      type: 'date',
      aliases: ['tanggal invoice', 'tgl invoice', 'tanggal tagihan', 'tanggal', 'tgl', 'issue date', 'date'],
    },
    {
      key: 'tanggal_jatuh_tempo',
      label: 'Jatuh Tempo',
      type: 'date',
      aliases: ['tanggal jatuh tempo', 'tgl jatuh tempo', 'jatuh tempo', 'due date', 'tempo'],
    },
    {
      key: 'nama_pelanggan',
      label: 'Nama Pelanggan',
      type: 'text',
      required: true,
      aliases: ['nama pelanggan', 'pelanggan', 'nama customer', 'customer', 'debtor'],
    },
    {
      key: 'nilai_tagihan',
      label: 'Nilai Tagihan',
      type: 'currency',
      required: true,
      aliases: ['nilai tagihan', 'jml tagihan', 'jumlah tagihan', 'total tagihan', 'tagihan', 'amount due', 'invoice amount', 'grand total', 'total', 'amount'],
    },
    {
      key: 'jumlah_terbayar',
      label: 'Jumlah Terbayar',
      type: 'currency',
      aliases: ['jumlah terbayar', 'terbayar', 'dibayar', 'pembayaran', 'total bayar', 'paid', 'paid amount', 'collected'],
    },
    {
      key: 'sisa_tagihan',
      label: 'Sisa Tagihan',
      type: 'currency',
      aliases: ['sisa tagihan', 'sisa piutang', 'sisa', 'outstanding', 'balance', 'unpaid', 'remaining'],
    },
    {
      key: 'status_bayar',
      label: 'Status Bayar',
      type: 'text',
      aliases: ['status bayar', 'status pembayaran', 'payment status', 'status', 'kondisi bayar'],
    },
  ],
  KEUANGAN: [
    {
      key: 'tanggal',
      label: 'Tanggal',
      type: 'date',
      aliases: ['tanggal', 'tgl', 'tanggal transaksi', 'tanggal bukti', 'date', 'periode'],
    },
    {
      key: 'no_bukti',
      label: 'No. Bukti / Referensi',
      type: 'text',
      aliases: ['no bukti', 'nomor bukti', 'bukti', 'referensi', 'no referensi', 'kode', 'no transaksi', 'ref'],
    },
    {
      key: 'kategori_akun',
      label: 'Kategori Akun',
      type: 'text',
      aliases: ['kategori akun', 'kategori biaya', 'kategori', 'jenis akun', 'akun', 'coa', 'account'],
    },
    {
      key: 'keterangan',
      label: 'Keterangan',
      type: 'text',
      aliases: ['keterangan', 'deskripsi', 'catatan', 'uraian', 'notes', 'memo'],
    },
    {
      key: 'tipe',
      label: 'Tipe (Masuk/Keluar)',
      type: 'text',
      required: true,
      aliases: ['tipe', 'type', 'jenis', 'tipe transaksi', 'debit kredit', 'arus kas', 'cash flow', 'pemasukan pengeluaran'],
    },
    {
      key: 'nominal',
      label: 'Nominal',
      type: 'currency',
      required: true,
      aliases: ['nominal', 'jumlah', 'jml', 'amount', 'nilai', 'total', 'rp', 'value', 'uang'],
    },
  ],
};

export function normalizeHeader(value: string): string {
  return value
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
    .replace(/\s+/g, ' ');
}

function bestFieldMatch(header: string, definitions: FieldDefinition[]): { key: string; score: number } | null {
  const h = normalizeHeader(header);
  if (!h) return null;
  let best: { key: string; score: number } | null = null;
  for (const definition of definitions) {
    for (const alias of definition.aliases) {
      const a = normalizeHeader(alias);
      let score = 0;
      if (h === a) score = 4;
      else if (a.length >= 4 && h.includes(a)) score = 2;
      else if (h.length >= 4 && a.includes(h)) score = 1;
      if (score > 0 && (!best || score > best.score)) best = { key: definition.key, score };
    }
  }
  return best;
}

export interface CategoryScore {
  category: ReportCategory;
  score: number;
  matchedFields: number;
}

export function scoreCategories(headers: string[]): CategoryScore[] {
  const categories: ReportCategory[] = ['SURAT_JALAN', 'OMZET', 'INVOICE', 'KEUANGAN'];
  return categories
    .map((category) => {
      const definitions = FIELD_DEFINITIONS[category];
      let score = 0;
      const found = new Set<string>();
      for (const header of headers) {
        const match = bestFieldMatch(header, definitions);
        if (match && !found.has(match.key)) {
          found.add(match.key);
          score += match.score;
        }
      }
      const required = definitions.filter((field) => field.required);
      const missing = required.filter((field) => !found.has(field.key)).length;
      return {
        category,
        score: score - missing * 5,
        matchedFields: found.size,
      };
    })
    .sort((a, b) => b.score - a.score);
}

export function detectCategory(headers: string[]): ReportCategory {
  const [top] = scoreCategories(headers);
  return top && top.score > 0 ? top.category : 'OMZET';
}

const SHEET_NAME_HINTS: Array<{ pattern: RegExp; category: ReportCategory }> = [
  { pattern: /surat\s*jalan|sj|delivery|logistik|pengiriman/i, category: 'SURAT_JALAN' },
  { pattern: /omzet|penjualan|sales|revenue|faktur/i, category: 'OMZET' },
  { pattern: /invoice|penagihan|piutang|tagihan|ar\b|receivable/i, category: 'INVOICE' },
  { pattern: /keuangan|finance|arus\s*kas|cash|kas|bank/i, category: 'KEUANGAN' },
];

/** Sheet name is a useful second signal when header aliases are ambiguous. */
export function detectCategoryFromSheetName(sheetName: string): ReportCategory | null {
  return SHEET_NAME_HINTS.find((item) => item.pattern.test(sheetName))?.category ?? null;
}

export function autoMapColumns(headers: string[], category: ReportCategory): ColumnMapping {
  const definitions = FIELD_DEFINITIONS[category];
  const mapping: ColumnMapping = {};
  const used = new Set<string>();
  // Exact matches are assigned before fuzzy matches to avoid duplicate fields.
  const candidates = headers
    .map((header) => ({ header, match: bestFieldMatch(header, definitions) }))
    .filter((item) => item.match !== null)
    .sort((a, b) => (b.match?.score ?? 0) - (a.match?.score ?? 0));

  for (const candidate of candidates) {
    const key = candidate.match?.key;
    if (key && !used.has(key)) {
      mapping[candidate.header] = key;
      used.add(key);
    }
  }
  return mapping;
}

export function missingRequiredFields(mapping: ColumnMapping, category: ReportCategory): string[] {
  const mapped = new Set(Object.values(mapping));
  return FIELD_DEFINITIONS[category]
    .filter((field) => field.required && !mapped.has(field.key))
    .map((field) => field.label);
}
