import { useMemo } from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, ChevronRight, UploadCloud } from 'lucide-react';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Button } from '../components/ui/Button';
import { KpiStrip } from '../components/shared/KpiStrip';
import { CurrencyDisplay } from '../components/shared/CurrencyDisplay';
import { StatusBadge } from '../components/shared/StatusBadge';
import { Card } from '../components/ui/Card';
import { ErrorState, LoadingBlock } from '../components/shared/States';
import { deriveOmzetFromInvoice, deriveOmzetFromSuratJalan } from '../lib/analytics';
import { useReportsQuery } from '../hooks/useReports';
import { useIsMobile } from '../hooks/useMediaQuery';
import { isDemoMode } from '../lib/supabase';
import { formatDate, formatNumber, formatPercent, formatRupiah } from '../lib/formatters';
import { CATEGORY_LABELS } from '../types/report.types';
import type { InvoiceMetrics, KeuanganMetrics, OmzetMetrics, ReportRecord, SuratJalanMetrics } from '../types/report.types';
import { axisTick, CHART, ChartLegend, compactRupiahTick, shortLabel, tooltipStyle } from '../features/analytics/chartTheme';

function metricsOf<T extends ReportRecord['summary_metrics']>(reports: ReportRecord[], category: T['category']): T | null {
  const found = reports.find((report) => report.category === category)?.summary_metrics;
  return found && found.category === category ? (found as T) : null;
}

export function DashboardOverview() {
  const { data: reports = [], isLoading, isError, refetch } = useReportsQuery();
  const isMobile = useIsMobile();
  const orderedReports = useMemo(
    () => [...reports].sort((a, b) => b.created_at.localeCompare(a.created_at)),
    [reports],
  );

  const suratJalan = metricsOf<SuratJalanMetrics>(orderedReports, 'SURAT_JALAN');
  const omzetFromSheet = metricsOf<OmzetMetrics>(orderedReports, 'OMZET');
  const invoice = metricsOf<InvoiceMetrics>(orderedReports, 'INVOICE');
  const keuangan = metricsOf<KeuanganMetrics>(orderedReports, 'KEUANGAN');

  const sjReport = orderedReports.find((report) => report.category === 'SURAT_JALAN');
  const invoiceReport = orderedReports.find((report) => report.category === 'INVOICE');
  const derivedOmzet = useMemo(() => {
    if (sjReport?.rows && sjReport.rows.length > 0) return deriveOmzetFromSuratJalan(sjReport.rows);
    if (invoiceReport?.rows && invoiceReport.rows.length > 0) return deriveOmzetFromInvoice(invoiceReport.rows);
    return null;
  }, [sjReport, invoiceReport]);
  const omzet = omzetFromSheet ?? derivedOmzet;
  const arCustomers = (invoice?.byCustomer ?? []).slice(0, 6).map((item) => ({
    ...item,
    shortName: shortLabel(item.name, 13),
  }));

  const chain = [
    { category: 'SURAT_JALAN' as const, label: CATEGORY_LABELS.SURAT_JALAN, value: suratJalan ? `${formatNumber(suratJalan.totalDocuments)} SJ` : '—' },
    { category: 'OMZET' as const, label: CATEGORY_LABELS.OMZET, value: omzet ? formatRupiah(omzet.totalOmzet) : '—' },
    { category: 'INVOICE' as const, label: CATEGORY_LABELS.INVOICE, value: invoice ? `${formatNumber(invoice.totalRows)} tagihan` : '—' },
    { category: 'KEUANGAN' as const, label: CATEGORY_LABELS.KEUANGAN, value: keuangan ? formatRupiah(keuangan.netCashFlow) : '—' },
  ];

  return (
    <div className="mx-auto max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em]">Ringkasan operasional</h1>
          <p className="mt-1 text-[14px] text-muted">
            Siklus order-to-cash dari pengiriman hingga arus kas, lintas laporan yang telah diunggah.
          </p>
        </div>
        <Link to="/upload">
          <Button variant="primary">
            <UploadCloud size={16} strokeWidth={1.5} />
            Unggah laporan
          </Button>
        </Link>
      </header>

      {isLoading && <LoadingBlock rows={6} />}
      {isError && (
        <div className="mb-4">
          <ErrorState message="Gagal memuat ringkasan. Periksa koneksi ke Supabase." onRetry={() => void refetch()} />
        </div>
      )}

      {!isLoading && !isError && orderedReports.length === 0 && (
        <div className="card p-8">
          <h2 className="text-[18px] font-semibold">Belum ada laporan</h2>
          <p className="mt-2 max-w-[560px] text-[14px] text-muted">
            Unggah file Excel surat jalan, omzet, penagihan, atau keuangan untuk mulai melihat KPI dan grafik analisa.
          </p>
          <Link to="/upload" className="mt-5 inline-block">
            <Button variant="primary">Unggah laporan pertama</Button>
          </Link>
        </div>
      )}

      {!isLoading && !isError && orderedReports.length > 0 && (
        <>
          {isDemoMode && (
            <p className="mb-4 text-[12px] text-muted">
              Menampilkan data contoh yang tersimpan di browser Anda. Unggahan baru akan menggantikan tampilan ini.
            </p>
          )}

          <section className="card mb-4 p-2" aria-label="Siklus order-to-cash">
            <div className="grid grid-cols-2 gap-1 sm:grid-cols-4">
              {chain.map((step, index) => (
                <div key={step.category} className="flex min-w-0 items-center">
                  <Link
                    to={`/reports?category=${step.category}`}
                    className="min-w-0 flex-1 rounded-control px-3 py-2 hover:bg-ground"
                  >
                    <p className="section-label truncate">{step.label}</p>
                    <p className="num mt-1 truncate text-[14px] font-medium">{step.value}</p>
                  </Link>
                  {index < chain.length - 1 && (
                    <ChevronRight size={16} className="hidden shrink-0 text-muted sm:block" aria-hidden="true" />
                  )}
                </div>
              ))}
            </div>
          </section>

          <KpiStrip
            className="mb-4"
            items={[
              {
                label: 'Total omzet',
                value: <CurrencyDisplay value={omzet?.totalOmzet ?? 0} compact={isMobile} />,
                note: omzet?.derivedFrom
                  ? `Dihitung dari ${CATEGORY_LABELS[omzet.derivedFrom]}`
                  : omzet
                    ? `${formatDate(omzet.periodStart)} s.d. ${formatDate(omzet.periodEnd)}`
                    : 'Belum ada laporan omzet',
              },
              {
                label: 'Piutang berjalan',
                value: <CurrencyDisplay value={invoice?.outstanding ?? 0} compact={isMobile} />,
                note: invoice ? `${formatNumber(invoice.totalRows)} invoice tercatat` : 'Belum ada laporan penagihan',
              },
              {
                label: 'Jatuh tempo',
                value: <CurrencyDisplay value={invoice?.overdue ?? 0} compact={isMobile} />,
                note: 'Tagihan lewat jatuh tempo',
                tone: (invoice?.overdue ?? 0) > 0 ? 'negative' : 'default',
              },
              {
                label: 'Pengiriman sukses',
                value: formatPercent(suratJalan?.successRate ?? 0),
                note: suratJalan ? `${formatNumber(suratJalan.deliveredCount)} dari ${formatNumber(suratJalan.totalRows)} pengiriman` : 'Belum ada surat jalan',
              },
            ]}
          />

          <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
            <Card
              title="Piutang per pelanggan"
              subtitle="Terbayar dan sisa tagihan pada laporan penagihan terbaru"
              action={
                <ChartLegend
                  items={[
                    { label: 'Terbayar', value: '', color: CHART.blue },
                    { label: 'Sisa', value: '', color: CHART.mute },
                  ]}
                />
              }
            >
              {invoice && invoice.byCustomer.length > 0 ? (
                <>
                  <div className="h-[240px] w-full">
                    <ResponsiveContainer width="100%" height="100%">
                      <BarChart data={arCustomers} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                        <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
                        <XAxis dataKey="shortName" axisLine={{ stroke: CHART.ink }} tickLine={false} tick={axisTick} interval={0} height={40} />
                        <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={compactRupiahTick} width={56} />
                        <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatRupiah(Number(value))} />
                        <Bar dataKey="paid" stackId="ar" fill={CHART.blue} maxBarSize={48} />
                        <Bar dataKey="outstanding" stackId="ar" fill={CHART.mute} maxBarSize={48} radius={[4, 4, 0, 0]} />
                      </BarChart>
                    </ResponsiveContainer>
                  </div>
                  <div className="mt-4 overflow-x-auto">
                    <table className="w-full min-w-[520px] border-collapse text-[13px]">
                      <thead>
                        <tr className="h-9">
                          <th scope="col" className="table-head border-b border-line px-3">Pelanggan</th>
                          <th scope="col" className="table-head num-col border-b border-line px-3">Terbayar</th>
                          <th scope="col" className="table-head num-col border-b border-line px-3">Sisa</th>
                        </tr>
                      </thead>
                      <tbody>
                        {invoice.byCustomer.slice(0, 6).map((customer) => (
                          <tr key={customer.name} className="h-8">
                            <td className="max-w-[220px] truncate border-b border-rule px-3">{customer.name}</td>
                            <td className="num-col border-b border-rule px-3">{formatRupiah(customer.paid)}</td>
                            <td className="num-col border-b border-rule px-3">{formatRupiah(customer.outstanding)}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </>
              ) : (
                <p className="py-24 text-center text-[13px] text-muted">
                  Unggah laporan penagihan untuk melihat piutang per pelanggan.
                </p>
              )}
            </Card>

            <div className="space-y-4">
              <div>
                <h2 className="mb-2 text-[16px] font-medium">Perlu perhatian</h2>
                <div className="card divide-y divide-rule px-4">
                  <div className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-[13px]">Piutang jatuh tempo</p>
                      <p className="mt-1 text-[12px] text-muted">Sebelum tanggal hari ini</p>
                    </div>
                    <CurrencyDisplay value={invoice?.overdue ?? 0} compact className="text-[14px]" />
                  </div>
                  <div className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-[13px]">Pengiriman tertunda</p>
                      <p className="mt-1 text-[12px] text-muted">Status pending dan retur</p>
                    </div>
                    <span className="num text-[14px]">
                      {suratJalan ? formatNumber(suratJalan.totalRows - suratJalan.deliveredCount) : '—'}
                    </span>
                  </div>
                  <div className="flex items-start justify-between gap-3 py-3">
                    <div className="min-w-0">
                      <p className="text-[13px]">Arus kas bersih</p>
                      <p className="mt-1 text-[12px] text-muted">Pemasukan dikurangi pengeluaran</p>
                    </div>
                    <CurrencyDisplay value={keuangan?.netCashFlow ?? 0} compact className="text-[14px]" />
                  </div>
                </div>
              </div>

              <div>
                <h2 className="mb-2 text-[16px] font-medium">Laporan terbaru</h2>
                <div className="card px-4">
                  <ul className="divide-y divide-rule">
                    {orderedReports.slice(0, 4).map((report) => (
                      <li key={report.id} className="py-3">
                        <Link to={`/reports/${report.id}`} className="group flex items-start gap-3">
                          <div className="min-w-0 flex-1">
                            <p className="truncate text-[13px] group-hover:underline">{report.title}</p>
                            <p className="mt-1 text-[12px] text-muted num">{formatDate(report.created_at.slice(0, 10))}</p>
                          </div>
                          <StatusBadge label={CATEGORY_LABELS[report.category]} />
                        </Link>
                      </li>
                    ))}
                  </ul>
                  <Link to="/reports" className="mt-2 mb-3 inline-flex items-center gap-1 text-[13px] text-ink hover:underline">
                    Lihat semua laporan
                    <ArrowRight size={14} strokeWidth={1.5} />
                  </Link>
                </div>
              </div>
            </div>
          </div>
        </>
      )}
    </div>
  );
}
