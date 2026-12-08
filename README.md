# LBS Raport Analisis

Analyzer laporan Excel ERP untuk **Surat Jalan, Omzet, Penagihan/Invoice, dan Keuangan**.
Dibangun dengan React + Vite + TypeScript (strict), Tailwind CSS, Supabase, SheetJS,
TanStack Query/Table, Zustand, Recharts, dan Lucide React.

## Fitur

- Unggah `.xlsx`, `.xls`, `.csv` → **setiap sheet** dikenali sebagai modul (Surat Jalan/Omzet/Penagihan/Keuangan), auto-mapping kolom, dan koreksi manual via dropdown. Satu workbook bisa menghasilkan empat laporan sekaligus yang tampil bersama di ringkasan.
- Pembersihan data: `Rp 1.500.000`, `IDR 1,500,000.00`, `(500.000)`, serial tanggal Excel,
  `DD/MM/YYYY`, `DD-MMM-YYYY`; baris `TOTAL`/`GRAND TOTAL` diabaikan.
- Empat dashboard analisa dengan KPI dan grafik sesuai standar:
  - **Surat Jalan** — total dokumen, kuantitas, rasio sukses, volume per pelanggan, donut status.
  - **Omzet** — total omzet, AOV, top customer/product, tren harian, top 5 bar chart.
  - **Penagihan** — tagihan, terbayar, outstanding, overdue, stacked bar per pelanggan, aging piutang.
  - **Keuangan** — cash in/out, net cash flow, composed chart bulanan, donut komposisi biaya.
- **Analisa CRM** (`/crm`): unggah satu workbook export CRM, sistem mengenali sheet `Surat Jalan`, `SJ Per Pelanggan`, `Invoice`, `Inv Per Pelanggan`, `Kas Keuangan`, rekening Mandiri/BCA/Kas Operasional, dan `Kategori Pengeluaran`..Menu analisa per sheet, KPI, grafik, dan ekspor Excel untuk laporan manajemen (atau Cetak/PDF).
- Tabel ribuan baris: sorting, pencarian, pagination; filter rentang tanggal; ekspor hasil ke Excel.
- Supabase Auth, tabel `reports`/`report_rows`, Storage bucket `excel-reports`, RLS per user.
- Mode demo otomatis bila Supabase belum dikonfigurasi (data contoh di `localStorage`).

## Menjalankan locally

```bash
npm install
cp .env.example .env     # Windows: copy .env.example .env
npm run dev
```

Buka alamat yang ditampilkan Vite. Script lain:

```bash
npm run typecheck
npm run build
npm run preview
```

## Menghubungkan Supabase

1. Buat project di [supabase.com](https://supabase.com).
2. Buka **SQL Editor → New query**, salin seluruh isi `supabase/schema.sql`, jalankan.
   Skrip ini membuat tabel, index, RLS policy, dan bucket Storage privat `excel-reports`.
3. Aktifkan email/password sign-in di **Authentication → Providers → Email**.
4. Isi `.env`:

```env
VITE_SUPABASE_URL=https://PROJECT_REF.supabase.co
VITE_SUPABASE_ANON_KEY=PUBLISHABLE_ANON_KEY
VITE_DEMO_MODE=false
```

5. Restart dev server. Daftar akun dari halaman `/login`, lalu unggah laporan.

RLS mengikat akses: user hanya melihat baris dengan `user_id = auth.uid()`, dan file Storage
hanya bisa diakses lewat folder `<user_id>/...`. **Jangan** memasukkan service role key ke kode
browser — hanya URL dan anon/publishable key yang dibutuhkan.

> Jika tool Supabase tidak tersedia di sesi ini, jalankan SQL di atas manual di dashboard Supabase.
> Untuk mengelola tabel langsung dari sesi, aktifkan MCP Supabase lewat Toggle MCPs (Ctrl+;/Cmd+;).

## Upload ke cPanel

1. Pastikan `.env` sudah berisi URL dan anon key Supabase **sebelum build** (Vite menanam
   `VITE_*` ke bundle saat build; mengubah `.env` setelah build tidak berpengaruh).
2. Build: `npm run build` → hasil ada di folder `dist/`.
3. Di cPanel buka **File Manager → public_html**, hapus file starter/default, lalu upload
   **isi folder `dist/`** (bukan folder `dist`-nya) ke `public_html`.
   Alternatif: **cPanel → Node.js** tidak diperlukan karena hasilnya adalah static site.
4. Pastikan `index.html` berada langsung di `public_html`. Aplikasi memakai **HashRouter**
   (`#/reports`), jadi refresh halaman tidak memerlukan aturan rewrite Apache.
5. Buka domain Anda. Jika masih menampilkan demo, periksa apakah bundle hasil build sudah
   berisi env yang benar (build ulang setelah mengubah `.env`).

## Struktur singkat

```text
src/
├── components/     # ui, shared, layout (shell)
├── features/       # auth, uploader, analytics (4 domain), reports
├── hooks/          # useExcelParser, useReports, useReportMetrics, useMediaQuery
├── lib/            # supabase, formatters, columnMappings, sanitizers, analytics, exportExcel, demoData
├── pages/          # DashboardOverview, ReportsPage, ReportDetailPage, UploadReportPage, LoginPage
├── store/          # zustand UI state
└── types/          # database.types.ts, report.types.ts (discriminated unions)
supabase/schema.sql # SQL lengkap + RLS + Storage
```

## Catatan data contoh

Data demo di `src/lib/demoData.ts` bersifat ilustratif dan sudah saling konsisten
(total omzet = qty × harga − diskon; sisa tagihan = tagihan − terbayar). Ganti dengan data
asli melalui menu **Unggah Excel**. Di mode demo, laporan hasil unggah disimpan di
`localStorage` browser; menghapus storage akan mengembalikan data contoh.
