import { useMemo, useRef, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { ArrowLeft, ArrowRight, Check, Clipboard, Download, FileSpreadsheet, Printer, Upload } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { KpiStrip } from '../components/shared/KpiStrip';
import { CurrencyDisplay } from '../components/shared/CurrencyDisplay';
import { DataTable } from '../components/shared/DataTable';
import { ErrorState, LoadingBlock } from '../components/shared/States';
import { Dropzone } from '../features/uploader/Dropzone';
import { chartForSheet, kpisForSheet } from '../lib/crmAnalytics';
import { analyzeOtherExpenses } from '../lib/crmApproval';
import { analyzeFleet } from '../lib/crmFleet';
import { buildExecutiveBrief } from '../lib/crmInsights';
import { exportApprovalAnalysisToExcel, exportCrmSheetToExcel, exportCrmToExcel, exportFleetAnalysisToExcel } from '../lib/crmExport';
import { parseCrmWorkbook, CRM_MENU_LABELS } from '../lib/crmWorkbook';
import { axisTick, CHART, compactRupiahTick, shortLabel, tooltipStyle } from '../features/analytics/chartTheme';
import { cn } from '../lib/cn';
import { formatDate, formatNumber, formatRupiah } from '../lib/formatters';
import type { InsightSeverity } from '../lib/crmInsights';
import type { CrmAnalysis, CrmRow, CrmSheetAnalysis } from '../types/crm.types';

const SEVERITY_TONE: Record<InsightSeverity, string> = {
  critical: 'negative',
  warning: 'warning',
  info: 'neutral',
  good: 'positive',
};

const CRM_STORAGE_KEY = 'lbs-crm-analysis-v1';

function readStoredAnalysis(): CrmAnalysis | null {
  try {
    const raw = sessionStorage.getItem(CRM_STORAGE_KEY);
    if (!raw) return null;
    const parsed: unknown = JSON.parse(raw);
    return parsed && typeof parsed === 'object' && 'sheets' in parsed ? (parsed as CrmAnalysis) : null;
  } catch {
    return null;
  }
}

function persistAnalysis(analysis: CrmAnalysis): void {
  try {
    sessionStorage.setItem(CRM_STORAGE_KEY, JSON.stringify(analysis));
  } catch {
    // Storage penuh atau diblokir: analisa tetap berjalan di memori.
  }
}

function buildColumns(sheet: CrmSheetAnalysis): ColumnDef<CrmRow>[] {
  return sheet.fields.map((field) => {
    const numeric = field.type === 'currency' || field.type === 'number';
    return {
      id: numeric ? `${field.key}_amount` : field.key,
      accessorFn: (row) => row[field.key],
      header: field.label,
      cell: ({ getValue }) => {
        const value = getValue();
        if (value === null || value === undefined || value === '') return <span className="text-muted">—</span>;
        if (field.type === 'currency') return <CurrencyDisplay value={Number(value)} />;
        if (field.type === 'number') return <span className="num">{formatNumber(Number(value))}</span>;
        if (field.type === 'date') return <span className="num">{formatDate(String(value))}</span>;
        return <span className="block truncate" title={String(value)}>{String(value)}</span>;
      },
    };
  });
}

export function CrmAnalysisPage() {
  const [analysis, setAnalysis] = useState<CrmAnalysis | null>(() => readStoredAnalysis());
  const [active, setActive] = useState('ringkasan');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);
  const [copied, setCopied] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);

  const handleFile = async (file: File) => {
    setLoading(true);
    setError(null);
    setCopied(false);
    try {
      const result = await parseCrmWorkbook(file);
      setAnalysis(result);
      persistAnalysis(result);
      setActive('ringkasan');
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menganalisa file CRM.');
    } finally {
      setLoading(false);
    }
  };

  const brief = useMemo(() => (analysis ? buildExecutiveBrief(analysis) : null), [analysis]);
  const fleet = useMemo(() => (analysis ? analyzeFleet(analysis) : null), [analysis]);
  const approval = useMemo(() => (analysis ? analyzeOtherExpenses(analysis) : null), [analysis]);
  const activeSheet = analysis?.sheets.find((sheet) => sheet.menuLabel === active) ?? null;
  const columns = useMemo(() => (activeSheet ? buildColumns(activeSheet) : []), [activeSheet]);
  const chart = activeSheet ? chartForSheet(activeSheet) : null;
  const chartData = chart?.data.slice(0, 8).map((item) => ({ ...item, shortName: shortLabel(item.name, 10) })) ?? [];

  const handleExportAll = async () => {
    if (!analysis) return;
    setBusy(true);
    try {
      await exportCrmToExcel(analysis);
    } finally {
      setBusy(false);
    }
  };

  const handleExportSheet = async (sheet: CrmSheetAnalysis) => {
    if (!analysis) return;
    setBusy(true);
    try {
      await exportCrmSheetToExcel(analysis, sheet);
    } finally {
      setBusy(false);
    }
  };

  const handleExportApproval = async () => {
    if (!approval) return;
    setBusy(true);
    try {
      await exportApprovalAnalysisToExcel(approval);
    } finally {
      setBusy(false);
    }
  };

  const handleExportFleet = async () => {
    if (!fleet) return;
    setBusy(true);
    try {
      await exportFleetAnalysisToExcel(fleet);
    } finally {
      setBusy(false);
    }
  };

  const handlePrintSheet = (sheet: CrmSheetAnalysis) => {
    setActive(sheet.menuLabel);
    window.setTimeout(() => window.print(), 120);
  };

  const handleCopy = async () => {
    if (!brief) return;
    try {
      await navigator.clipboard.writeText(brief.text);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 2000);
    } catch {
      setError('Browser tidak mengizinkan menyalin. Gunakan tombol Cetak/PDF.');
    }
  };

  const leadSheetLabel = brief?.insights[0]?.sheetLabel;

  return (
    <div className="mx-auto max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em]">Analisa laporan CRM</h1>
          <p className="mt-1 text-[14px] text-muted">
            Dari data mentah menjadi keputusan: temuan utama, langkah prioritas, dan bukti per sheet.
          </p>
        </div>
        {analysis && (
          <div className="flex flex-wrap items-center gap-2">
            <input
              ref={fileInputRef}
              type="file"
              accept=".xlsx,.xls,.csv"
              className="sr-only"
              onChange={(event) => {
                const file = event.target.files?.[0];
                if (file) void handleFile(file);
                event.target.value = '';
              }}
            />
            <Button variant="quiet" onClick={() => fileInputRef.current?.click()}>
              <Upload size={15} strokeWidth={1.5} />
              Ganti file
            </Button>
            <Button variant="secondary" onClick={() => window.print()}>
              <Printer size={16} strokeWidth={1.5} />
              Cetak / PDF
            </Button>
            <Button variant="primary" onClick={() => void handleExportAll()} disabled={busy}>
              <Download size={16} strokeWidth={1.5} />
              Ekspor semua
            </Button>
          </div>
        )}
      </header>

      {!analysis && (
        <Card title="File Excel CRM" subtitle="Kolom dikenali otomatis sesuai format export sistem Anda">
          <Dropzone onFile={(file) => void handleFile(file)} disabled={loading} />
          {loading && <p className="mt-3 text-[13px] text-muted">Membaca dan menganalisa sheet…</p>}
          {error && (
            <div className="mt-4">
              <ErrorState message={error} />
            </div>
          )}
          <div className="mt-6">
            <p className="section-label mb-3">Sheet yang dikenali</p>
            <div className="flex flex-wrap gap-2">
              {Object.values(CRM_MENU_LABELS).map((label) => (
                <span key={label} className="pill pill-neutral">{label}</span>
              ))}
            </div>
          </div>
        </Card>
      )}

      {analysis && brief && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3 text-[12px] text-muted">
            <span className="pill pill-neutral"><FileSpreadsheet size={12} /> {analysis.fileName}</span>
            <span>{brief.period}</span>
            <span>{formatNumber(analysis.sheets.length)} sheet dianalisa</span>
            {analysis.skipped.length > 0 && <span>{formatNumber(analysis.skipped.length)} sheet dilewati</span>}
          </div>

          {active === 'ringkasan' ? (
            <div className="space-y-4">
              <section className="card p-6">
                <p className="section-label">Temuan utama</p>
                <p className="mt-3 max-w-[860px] text-[19px] font-medium leading-7 tracking-[-0.01em]">
                  {brief.headline}
                </p>
                <p className="mt-2 text-[13px] text-muted num">{brief.subline}</p>
                <div className="mt-5 flex flex-wrap items-center gap-2">
                  {leadSheetLabel && (
                    <Button variant="secondary" onClick={() => setActive(leadSheetLabel)}>
                      Lihat bukti
                      <ArrowRight size={15} strokeWidth={1.5} />
                    </Button>
                  )}
                  <Button variant="quiet" onClick={() => void handleCopy()}>
                    {copied ? <Check size={15} /> : <Clipboard size={15} />}
                    {copied ? 'Ringkasan tersalin' : 'Salin ringkasan'}
                  </Button>
                </div>
              </section>

              <KpiStrip
                items={brief.scorecard.map((item) => ({
                  label: item.label,
                  value: item.value,
                  note: item.note,
                  tone: item.tone,
                }))}
              />

              <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_300px]">
                <Card
                  title="Tindakan prioritas"
                  subtitle="Diurutkan berdasarkan dampak terhadap kas dan penagihan"
                >
                  <ol className="divide-y divide-rule">
                    {brief.insights.map((insight, index) => (
                      <li key={insight.id} className="flex items-start gap-4 py-4">
                        <span className="num w-5 shrink-0 pt-0.5 text-[13px] text-muted">{index + 1}</span>
                        <div className="min-w-0 flex-1">
                          <div className="flex flex-wrap items-center gap-2">
                            <span className={cn('pill', `pill-${SEVERITY_TONE[insight.severity]}`)}>
                              {insight.area}
                            </span>
                            <span className="text-[14px] font-medium">{insight.title}</span>
                          </div>
                          <p className="mt-1 text-[13px] leading-5 text-muted">{insight.detail}</p>
                          <p className="mt-2 text-[13px] leading-5">
                            <span className="text-muted">Langkah: </span>
                            {insight.action}
                          </p>
                        </div>
                        <span className="num shrink-0 text-right text-[14px]">{insight.impact}</span>
                      </li>
                    ))}
                  </ol>
                </Card>

                <div>
                  <h2 className="mb-2 text-[16px] font-medium">Sinyal bisnis</h2>
                  <div className="card divide-y divide-rule px-4">
                    <div className="flex items-start justify-between gap-3 py-3">
                      <div>
                        <p className="text-[13px]">Perlu ditagih</p>
                        <p className="mt-1 text-[12px] text-muted">Invoice terlambat</p>
                      </div>
                      <span className="num text-[14px]">
                        {brief.insights.find((item) => item.id === 'overdue')?.impact ?? '—'}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-3 py-3">
                      <div>
                        <p className="text-[13px]">Belum berinvoice</p>
                        <p className="mt-1 text-[12px] text-muted">Surat jalan terkirim</p>
                      </div>
                      <span className="num text-[14px]">
                        {brief.insights.find((item) => item.id === 'uninvoiced')?.impact ?? formatRupiah(0)}
                      </span>
                    </div>
                    <div className="flex items-start justify-between gap-3 py-3">
                      <div>
                        <p className="text-[13px]">Kas bersih</p>
                        <p className="mt-1 text-[12px] text-muted">Seluruh rekening</p>
                      </div>
                      <span className="num text-[14px]">
                        {brief.scorecard.find((item) => item.label === 'Arus kas bersih')?.value ?? '—'}
                      </span>
                    </div>
                  </div>
                  <p className="mt-3 text-[12px] leading-5 text-muted">
                    Angka dihitung langsung dari baris Excel, bukan estimasi. Buka menu di bawah untuk melihat buktinya.
                  </p>
                </div>
              </div>

              {fleet && (
                <Card
                  title="Efisiensi armada — DD 8238 UF"
                  subtitle="Kas operasional di luar BBM yang perlu ditinjau sebelum disetujui"
                  action={
                    <Button variant="secondary" className="h-8" onClick={() => void handleExportFleet()} disabled={busy}>
                      <Download size={14} /> Ekspor analisa
                    </Button>
                  }
                >
                  <KpiStrip
                    items={[
                      {
                        label: 'Total BBM',
                        value: formatRupiah(fleet.bbmTotal),
                        note: `${formatNumber(fleet.bbmCount)} transaksi · rata-rata ${formatRupiah(fleet.bbmAverage)}`,
                      },
                      {
                        label: 'BBM per trip',
                        value: formatRupiah(fleet.bbmPerTrip),
                        note: `${formatNumber(fleet.trips)} trip · ${formatNumber(fleet.volume)} m³`,
                      },
                      {
                        label: 'Selain BBM',
                        value: formatRupiah(fleet.nonBbmTotal),
                        note: `${formatNumber(fleet.expenses.filter((item) => item.group !== 'BBM').length)} transaksi`,
                      },
                      {
                        label: 'Perlu ditinjau',
                        value: formatRupiah(fleet.reviewTotal),
                        note: 'Ban dan rem',
                        tone: fleet.reviewTotal > 0 ? 'negative' : 'default',
                      },
                    ]}
                  />
                  <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
                    <div className="overflow-x-auto">
                      <p className="section-label mb-2">Transaksi selain BBM</p>
                      <table className="w-full min-w-[560px] border-collapse text-[12px]">
                        <thead>
                          <tr className="h-9">
                            <th scope="col" className="table-head border-b border-line px-3">Tanggal</th>
                            <th scope="col" className="table-head border-b border-line px-3">Keterangan</th>
                            <th scope="col" className="table-head num-col border-b border-line px-3">Nominal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {fleet.expenses.filter((item) => item.group !== 'BBM').map((item) => (
                            <tr key={`${item.date}-${item.description}`} className="h-10">
                              <td className="num border-b border-rule px-3">{formatDate(item.date)}</td>
                              <td className="max-w-[340px] truncate border-b border-rule px-3" title={item.description}>
                                {item.description}
                              </td>
                              <td className="num-col border-b border-rule px-3">{formatRupiah(item.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div>
                      <p className="section-label mb-2">Rekomendasi</p>
                      <ol className="space-y-2 text-[13px] leading-5">
                        {fleet.recommendations.map((item, index) => (
                          <li key={item} className="flex gap-2">
                            <span className="num shrink-0 text-muted">{index + 1}.</span>
                            <span>{item}</span>
                          </li>
                        ))}
                      </ol>
                    </div>
                  </div>
                </Card>
              )}

              {approval && (
                <Card
                  title="Pengeluaran di luar DT Canter & batas persetujuan"
                  subtitle="Armada eksternal, proyek homebase, dan biaya harian lain"
                  action={
                    <Button variant="secondary" className="h-8" onClick={() => void handleExportApproval()} disabled={busy}>
                      <Download size={14} /> Ekspor aturan
                    </Button>
                  }
                >
                  <KpiStrip
                    items={[
                      {
                        label: 'Total di luar Canter',
                        value: formatRupiah(approval.total),
                        note: `${formatNumber(approval.count)} transaksi`,
                      },
                      {
                        label: 'Perlu approval tunggal',
                        value: formatRupiah(approval.rules.find((rule) => rule.id === 'single')?.amount ?? 0),
                        note: `${formatNumber(approval.rules.find((rule) => rule.id === 'single')?.count ?? 0)} transaksi ≥ Rp500.000`,
                        tone: 'negative',
                      },
                      {
                        label: 'Uang makan',
                        value: formatRupiah(approval.mealTotal),
                        note: 'Wajib daftar hadir harian',
                      },
                      {
                        label: 'BBM motor eksternal',
                        value: formatRupiah(approval.motorFuelTotal),
                        note: 'Perlu kuota harian',
                      },
                    ]}
                  />
                  <div className="mt-5 grid items-start gap-5 lg:grid-cols-[minmax(0,1fr)_300px]">
                    <div className="overflow-x-auto">
                      <p className="section-label mb-2">Aturan batas persetujuan</p>
                      <table className="w-full min-w-[620px] border-collapse text-[12px]">
                        <thead>
                          <tr className="h-9">
                            <th scope="col" className="table-head border-b border-line px-3">Aturan</th>
                            <th scope="col" className="table-head border-b border-line px-3">Batas</th>
                            <th scope="col" className="table-head num-col border-b border-line px-3">Transaksi</th>
                            <th scope="col" className="table-head num-col border-b border-line px-3">Nominal</th>
                          </tr>
                        </thead>
                        <tbody>
                          {approval.rules.map((rule) => (
                            <tr key={rule.id} className="h-10">
                              <td className="border-b border-rule px-3">
                                <span className="block truncate" title={rule.name}>{rule.name}</span>
                                <span className="block truncate text-[11px] text-muted" title={rule.note}>{rule.note}</span>
                              </td>
                              <td className="border-b border-rule px-3">{rule.threshold}</td>
                              <td className="num-col border-b border-rule px-3">{formatNumber(rule.count)}</td>
                              <td className="num-col border-b border-rule px-3">{formatRupiah(rule.amount)}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
                    <div>
                      <p className="section-label mb-2">Transaksi prioritas</p>
                      <ul className="space-y-2">
                        {approval.priorityItems.slice(0, 5).map((item) => (
                          <li key={`${item.date}-${item.description}`} className="border-b border-rule pb-2 last:border-0">
                            <div className="flex items-baseline justify-between gap-2">
                              <span className="num text-[12px] text-muted">{formatDate(item.date)}</span>
                              <span className="num text-[13px]">{formatRupiah(item.amount)}</span>
                            </div>
                            <p className="mt-0.5 line-clamp-2 text-[12px] leading-4" title={item.description}>{item.description}</p>
                          </li>
                        ))}
                      </ul>
                    </div>
                  </div>
                  <div className="mt-5">
                    <p className="section-label mb-2">Rekomendasi</p>
                    <ol className="space-y-2 text-[13px] leading-5">
                      {approval.recommendations.map((item, index) => (
                        <li key={item} className="flex gap-2">
                          <span className="num shrink-0 text-muted">{index + 1}.</span>
                          <span>{item}</span>
                        </li>
                      ))}
                    </ol>
                  </div>
                </Card>
              )}

              <Card title="Ekspor per laporan" subtitle="Unduh Excel atau simpan PDF untuk setiap sheet">
                <ul className="divide-y divide-rule">
                  {analysis.sheets.map((sheet) => (
                    <li key={sheet.sheetName} className="flex flex-wrap items-center justify-between gap-3 py-3">
                      <div className="min-w-0">
                        <p className="text-[13px] font-medium">{sheet.menuLabel}</p>
                        <p className="mt-1 truncate text-[12px] text-muted num">
                          {sheet.sheetName} · {formatNumber(sheet.rows.length)} baris
                        </p>
                      </div>
                      <div className="flex flex-wrap items-center gap-2">
                        <button
                          type="button"
                          onClick={() => setActive(sheet.menuLabel)}
                          className="text-[13px] text-ink underline underline-offset-2"
                        >
                          Lihat
                        </button>
                        <Button
                          variant="secondary"
                          className="h-8"
                          onClick={() => void handleExportSheet(sheet)}
                          disabled={busy}
                        >
                          <Download size={14} /> Excel
                        </Button>
                        <Button variant="secondary" className="h-8" onClick={() => handlePrintSheet(sheet)}>
                          <Printer size={14} /> PDF
                        </Button>
                      </div>
                    </li>
                  ))}
                </ul>
              </Card>
            </div>
          ) : (
            <>
              <div className="mb-4 flex flex-wrap items-center gap-2">
                <Button variant="quiet" onClick={() => setActive('ringkasan')}>
                  <ArrowLeft size={15} strokeWidth={1.5} />
                  Ringkasan
                </Button>
                {analysis.sheets.map((sheet) => (
                  <button
                    key={sheet.sheetName}
                    type="button"
                    onClick={() => setActive(sheet.menuLabel)}
                    className={cn(
                      'pill',
                      active === sheet.menuLabel ? 'pill-positive' : 'pill-neutral hover:bg-raised',
                    )}
                  >
                    {sheet.menuLabel}
                  </button>
                ))}
              </div>

              {activeSheet ? (
                <div className="space-y-4">
                  <Card
                    title={activeSheet.menuLabel}
                    subtitle={`Sheet ${activeSheet.sheetName} · ${formatDate(activeSheet.periodStart)} – ${formatDate(activeSheet.periodEnd)}`}
                    action={
                      <Button variant="secondary" className="h-8" onClick={() => void handleExportSheet(activeSheet)} disabled={busy}>
                        <Download size={14} /> Ekspor sheet ini
                      </Button>
                    }
                  >
                    <KpiStrip
                      items={kpisForSheet(activeSheet).map((kpi) => ({
                        label: kpi.label,
                        value: kpi.value,
                        note: kpi.note,
                        tone: kpi.tone,
                      }))}
                    />
                  </Card>

                  {chart && chartData.length > 0 && (
                    <Card title={chart.title} subtitle={chart.subtitle}>
                      <div className="h-[280px] w-full">
                        <ResponsiveContainer width="100%" height="100%">
                          <BarChart data={chartData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                            <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
                            <XAxis dataKey="shortName" axisLine={{ stroke: CHART.ink }} tickLine={false} tick={axisTick} interval={0} height={40} />
                            <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={compactRupiahTick} width={56} />
                            <Tooltip
                              contentStyle={tooltipStyle}
                              formatter={(value) => chart.money ? formatRupiah(Number(value)) : formatNumber(Number(value))}
                            />
                            <Bar dataKey="value" fill={CHART.blue} maxBarSize={40} radius={[4, 4, 0, 0]} />
                          </BarChart>
                        </ResponsiveContainer>
                      </div>
                    </Card>
                  )}

                  <Card title="Data baris" subtitle="Siap disalin ke laporan atau diekspor ke Excel">
                    <DataTable
                      data={activeSheet.rows}
                      columns={columns}
                      pageSize={10}
                      searchPlaceholder="Cari nilai kolom…"
                    />
                  </Card>
                </div>
              ) : (
                <LoadingBlock />
              )}
            </>
          )}
        </>
      )}
    </div>
  );
}
