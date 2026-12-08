# 📊 PROJECT CONTEXT & AI DEVELOPMENT STANDARDS

**Nama Proyek:** ERP & Financial Excel Report Analyzer (Analisa Surat Jalan, Omzet, Penagihan & Keuangan)
**Tech Stack:** React (Vite), TypeScript, Tailwind CSS, Supabase, SheetJS (`xlsx`), Recharts, TanStack Table.

---

## 1. Tujuan Proyek & Domain Bisnis
Aplikasi web ini dirancang khusus untuk mengunggah, memvalidasi, menyimpan, dan menganalisa laporan operasional dan keuangan perusahaan dari file Excel (`.xlsx`, `.xls`, `.csv`). 

Sistem berfokus pada **4 Modul/Kategori Laporan Utama** yang saling berkaitan dalam siklus bisnis (*Order-to-Cash* & *Cash Flow*):
1. **Surat Jalan (Delivery Order / Logistik):** Memantau pengiriman barang, kuantitas terkirim, status pengiriman (Terkirim/Pending/Retur), dan armada/ekspedisi.
2. **Omzet (Sales / Revenue):** Menganalisa total penjualan kotor/bersih, performa per produk/kategori, performa per pelanggan (*customer*), dan tren penjualan harian/bulanan.
3. **Penagihan / Invoice (Accounts Receivable / Piutang):** Memantau status tagihan (Lunas/Paid, Belum Lunas/Unpaid, Jatuh Tempo/Overdue), *aging schedule* piutang, dan selisih antara Surat Jalan dengan Invoice yang terbit.
4. **Keuangan (Finance / Cash Flow):** Menganalisa arus kas masuk (*cash in*), arus kas keluar (*cash out*/biaya operasional), laba kotor/bersih, dan rekonsiliasi pembayaran.

---

## 2. Tech Stack & Library Wajib
AI harus selalu memprioritaskan penggunaan *library* dan versi arsitektur berikut saat menghasilkan kode:

* **Frontend Framework:** React 18+ dengan Vite.
* **Bahasa:** TypeScript (Strict mode aktif, wajib mendefinisikan *interface* spesifik untuk tiap tipe laporan).
* **Styling & UI:** Tailwind CSS + Lucide React (ikon) + Shadcn UI (opsional untuk komponen dasar).
* **State & Data Fetching:** TanStack Query (React Query) v5 & Zustand.
* **Excel Parsing & Export:** `xlsx` (SheetJS) untuk membaca & mengekspor ulang hasil analisa ke Excel.
* **Data Grid / Tabel:** `@tanstack/react-table` (wajib mendukung *sorting*, *filtering*, dan *pagination* untuk ribuan baris data).
* **Visualisasi Data:** `recharts` (BarChart, LineChart, PieChart/Donut, ComposedChart).
* **Backend & Database:** Supabase (`@supabase/supabase-js`) untuk Auth, PostgreSQL Database, dan Storage.

---

## 3. Arsitektur Folder Proyek
Gunakan struktur direktori modular berbasis fitur (*feature-based*):

```text
src/
├── components/
│   ├── ui/                  # Komponen dasar (Button, Card, Badge, Select, Modal)
│   └── shared/              # Komponen umum (CurrencyDisplay, StatusBadge, DateRangePicker)
├── features/
│   ├── auth/                # Login, Register, ProtectedRoute
│   ├── uploader/            # Dropzone Excel, deteksi kategori laporan, column mapper
│   ├── analytics/           # Logika kalkulasi spesifik per domain:
│   │   ├── suratJalan/      # KPI & Chart khusus Surat Jalan
│   │   ├── omzet/           # KPI & Chart khusus Omzet
│   │   ├── invoice/         # KPI & Chart khusus Penagihan & Aging Piutang
│   │   └── keuangan/        # KPI & Chart khusus Arus Kas & Laba/Rugi
│   └── reports/             # Daftar riwayat laporan, detail tabel, export hasil
├── hooks/                   # Custom hooks (useExcelParser, useReportMetrics, useSupabase)
├── lib/
│   ├── supabase.ts          # Inisialisasi Supabase Client
│   ├── formatters.ts        # Format Rupiah (IDR), tanggal Indonesia, persentase
│   └── columnMappings.ts    # Kamus alias kolom Excel (misal: "No SJ" -> "delivery_number")
├── types/
│   ├── database.types.ts    # Tipe tabel Supabase
│   └── report.types.ts      # Tipe data spesifik (SuratJalanRow, OmzetRow, InvoiceRow, KeuanganRow)
├── pages/                   # DashboardOverview, UploadReportPage, ReportDetailPage
├── App.tsx
└── main.tsx
```

---

## 4. Spesifikasi Logika Analisa per Kategori Laporan (Domain Rules)

AI **wajib** menerapkan rumus agregasi, deteksi kolom, dan visualisasi berikut sesuai kategori laporan yang dipilih/terdeteksi:

### A. Laporan Surat Jalan (`category: 'SURAT_JALAN'`)
* **Kolom Kunci yang Dideteksi:** `no_surat_jalan`, `tanggal_kirim`, `nama_pelanggan`, `nama_barang`, `qty`, `satuan`, `status_pengiriman` (Terkirim/Pending/Batal), `ekspedisi/supir`.
* **KPI Summary Cards:**
  * Total Surat Jalan (Jumlah dokumen unik).
  * Total Kuantitas Barang Terkirim.
  * Rasio Pengiriman Sukses (% Terkirim vs Pending/Retur).
* **Visualisasi Wajib:**
  * *Bar Chart:* Volume pengiriman per pelanggan / per tujuan.
  * *Pie/Donut Chart:* Proporsi status pengiriman.

### B. Laporan Omzet (`category: 'OMZET'`)
* **Kolom Kunci yang Dideteksi:** `tanggal_transaksi`, `no_faktur/order`, `nama_pelanggan`, `produk/item`, `qty`, `harga_satuan`, `diskon`, `total_omzet` (Net Sales).
* **KPI Summary Cards:**
  * Total Omzet (IDR).
  * Rata-rata Nilai Transaksi (*Average Order Value*).
  * Pelanggan & Produk Kontributor Tertinggi (*Top 1 Customer & Top 1 Product*).
* **Visualisasi Wajib:**
  * *Line/Area Chart:* Tren pertumbuhan omzet harian/bulanan.
  * *Horizontal Bar Chart:* Top 5 Pelanggan & Top 5 Produk berdasarkan nilai omzet.

### C. Laporan Penagihan / Invoice (`category: 'INVOICE'`)
* **Kolom Kunci yang Dideteksi:** `no_invoice`, `no_surat_jalan` (opsional untuk cross-check), `tanggal_invoice`, `tanggal_jatuh_tempo`, `nama_pelanggan`, `nilai_tagihan`, `jumlah_terbayar`, `sisa_tagihan`, `status_bayar` (Lunas/Sebagian/Belum Lunas).
* **KPI Summary Cards:**
  * Total Nilai Tagihan Diterbitkan.
  * Total Terbayar (*Collected*) vs Total Piutang Berjalan (*Outstanding AR*).
  * Total Piutang Jatuh Tempo (*Overdue* - dihitung jika `tanggal_jatuh_tempo < today` dan `sisa_tagihan > 0`).
* **Visualisasi Wajib:**
  * *Stacked Bar Chart:* Status pembayaran per pelanggan (Terbayar vs Sisa Tagihan).
  * *Aging Piutang Chart:* Pengelompokan piutang belum lunas (Belum Jatuh Tempo, 1-30 Hari, 31-60 Hari, >60 Hari).

### D. Laporan Keuangan (`category: 'KEUANGAN'`)
* **Kolom Kunci yang Dideteksi:** `tanggal`, `no_bukti/referensi`, `kategori_akun` (Operasional, Gaji, Pembelian, Penjualan, dll), `keterangan`, `tipe` (Pemasukan/Debit vs Pengeluaran/Kredit), `nominal`.
* **KPI Summary Cards:**
  * Total Pemasukan (*Cash In*).
  * Total Pengeluaran (*Cash Out*).
  * Arus Kas Bersih (*Net Cash Flow* = Pemasukan - Pengeluaran).
* **Visualisasi Wajib:**
  * *Composed Chart (Bar + Line):* Perbandingan Pemasukan vs Pengeluaran bulanan dengan garis tren *Net Cash Flow*.
  * *Donut Chart:* Komposisi pengeluaran berdasarkan `kategori_akun`.

---

## 5. Skema Database Supabase (PostgreSQL)

AI harus merujuk pada struktur tabel berikut saat membuat *query* Supabase:

### A. Tabel `reports` (Metadata & Hasil Ringkasan Laporan)
* `id`: `uuid` (Primary Key, default: `gen_random_uuid()`)
* `user_id`: `uuid` (Foreign Key -> `auth.users.id`, On Delete Cascade)
* `category`: `text` (Enum check: `'SURAT_JALAN'`, `'OMZET'`, `'INVOICE'`, `'KEUANGAN'`)
* `title`: `text` (Judul laporan, misal: "Laporan Omzet & Piutang Oktober 2026")
* `period_start`: `date` (Tanggal awal data dalam laporan, nullable)
* `period_end`: `date` (Tanggal akhir data dalam laporan, nullable)
* `file_url`: `text` (Path file di Supabase Storage bucket `excel-reports`, nullable)
* `column_mapping`: `jsonb` (Menyimpan pemetaan kolom asli Excel ke standar sistem, misal: `{"Total Rp": "total_omzet", "Customer": "nama_pelanggan"}`)
* `summary_metrics`: `jsonb` (Menyimpan hasil kalkulasi KPI utama agar dashboard cepat dimuat tanpa menghitung ulang seluruh baris)
* `created_at`: `timestamptz` (default: `now()`)

### B. Tabel `report_rows` (Detail Baris Transaksi)
* `id`: `uuid` (Primary Key, default: `gen_random_uuid()`)
* `report_id`: `uuid` (Foreign Key -> `reports.id`, On Delete Cascade)
* `row_index`: `integer` (Nomor baris asli di Excel)
* `transaction_date`: `date` (Diekstrak dari kolom tanggal untuk mempermudah *filtering* rentang tanggal di SQL, nullable)
* `normalized_data`: `jsonb` (Data baris yang sudah distandarisasi *key*-nya sesuai `column_mapping` dan dibersihkan tipe datanya—angka murni tanpa string "Rp", format tanggal ISO `YYYY-MM-DD`)
* `raw_data`: `jsonb` (Data mentah asli dari Excel sebagai cadangan/audit)

### C. Keamanan (Row Level Security - RLS)
* Aktifkan RLS pada tabel `reports` dan `report_rows`.
* Pastikan user hanya bisa mengakses data miliknya sendiri (`auth.uid() = user_id`).

---

## 6. Standar Pembersihan Data Excel (Data Sanitization Rules)
Saat membuat *parser* (`useExcelParser.ts`), AI **wajib** menyertakan logika pembersihan berikut karena laporan keuangan/logistik di Indonesia sering memiliki format yang tidak seragam:
1. **Pembersihan Mata Uang:** Ubah string seperti `"Rp 1.500.000"`, `"IDR 1,500,000.00"`, atau `"(500.000)"` (akuntansi negatif) menjadi tipe `number` murni (`1500000` atau `-500000`).
2. **Normalisasi Tanggal:** Tangani serial number tanggal bawaan Excel (misal `45678`) maupun format string Indonesia (`DD/MM/YYYY`, `DD-MMM-YYYY`) menjadi format standar ISO `YYYY-MM-DD`.
3. **Smart Column Auto-Mapping:** Sediakan fitur pencocokan nama kolom otomatis berbasis *keyword* (misal: header `"Jml Tagihan"`, `"Grand Total"`, `"Amount"` otomatis dipetakan ke `nilai_tagihan`), namun tetap sediakan UI *dropdown* agar user bisa mengoreksi pemetaan sebelum menyimpan ke Supabase.
4. **Deteksi Baris Total/Footer:** Abaikan baris paling bawah di Excel yang berisi kata kunci `"TOTAL"`, `"GRAND TOTAL"`, atau `"JUMLAH"` agar tidak terjadi penghitungan ganda (*double counting*) saat kalkulasi KPI.

---

## 7. Standar Penulisan Kode (Coding Conventions)
1. **Format Rupiah:** Selalu gunakan `Intl.NumberFormat('id-ID', { style: 'currency', currency: 'IDR', maximumFractionDigits: 0 })` untuk menampilkan nilai uang.
2. **Performa & Batching:** Saat menyimpan ke `report_rows`, pecah array menjadi potongan (*chunks*) maksimal 500 baris per `insert` agar tidak terkena batas *payload* API Supabase.
3. **Strict TypeScript:** Dilarang menggunakan `any`. Gunakan *Discriminated Unions* berdasarkan `category` (`'SURAT_JALAN' | 'OMZET' | 'INVOICE' | 'KEUANGAN'`) untuk membedakan tipe data *row* dan *metrics*.
4. **Error Handling:** Berikan pesan error yang spesifik jika format Excel kosong, kolom wajib tidak ditemukan, atau gagal terhubung ke Supabase.

---

## 8. Contoh Prompt untuk Memulai Pengembangan dengan AI
* **Setup Awal:** *"Baca `PROJECT_STANDARDS.md`. Buatkan query SQL lengkap untuk membuat tabel `reports`, `report_rows`, index, serta RLS Policy di Supabase."*
* **Fitur Upload & Sanitizer:** *"Berdasarkan `PROJECT_STANDARDS.md`, buatkan file `src/lib/formatters.ts` dan hook `src/hooks/useExcelParser.ts` yang mendukung pembersihan format Rupiah Indonesia, konversi tanggal Excel, dan auto-mapping kolom untuk 4 kategori laporan."*
* **Fitur Dashboard Analisa:** *"Baca bagian 4 di `PROJECT_STANDARDS.md`. Buatkan komponen dashboard analisa khusus untuk kategori `INVOICE` lengkap dengan kartu KPI (Total Tagihan, Terbayar, Overdue) dan grafik Aging Piutang menggunakan Recharts."*