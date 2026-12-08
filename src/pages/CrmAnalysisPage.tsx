import { useMemo, useState } from 'react';
import type { ColumnDef } from '@tanstack/react-table';
import { Bar, BarChart, CartesianGrid, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Download, FileSpreadsheet, Printer } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { KpiStrip } from '../components/shared/KpiStrip';
import { CurrencyDisplay } from '../components/shared/CurrencyDisplay';
import { DataTable } from '../components/shared/DataTable';
import { ErrorState, LoadingBlock } from '../components/shared/States';
import { Dropzone } from '../features/uploader/Dropzone';
import { chartForSheet, kpisForSheet } from '../lib/crmAnalytics';
import { exportCrmSheetToExcel, exportCrmToExcel } from '../lib/crmExport';
import { parseCrmWorkbook, CRM_MENU_LABELS } from '../lib/crmWorkbook';
import { axisTick, CHART, compactRupiahTick, shortLabel, tooltipStyle } from '../features/analytics/chartTheme';
import { formatDate, formatNumber, formatRupiah } from '../lib/formatters';
import { cn } from '../lib/cn';
import type { CrmAnalysis, CrmRow, CrmSheetAnalysis } from '../types/crm.types';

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
  const [analysis, setAnalysis] = useState<CrmAnalysis | null>(null);
  const [active, setActive] = useState('ringkasan');
  const [loading, setLoading] = useState(false);
  const [error, setError] = useState<string | null>(null);
  const [busy, setBusy] = useState(false);

  const handleFile = async (file: File) => {
    setLoading(true);
    setError(null);
    setAnalysis(null);
    setActive('ringkasan');
    try {
      const result = await parseCrmWorkbook(file);
      setAnalysis(result);
    } catch (cause) {
      setError(cause instanceof Error ? cause.message : 'Gagal menganalisa file CRM.');
    } finally {
      setLoading(false);
    }
  };

  const activeSheet = analysis?.sheets.find((sheet) => sheet.menuLabel === active) ?? null;
  const columns = useMemo(() => (activeSheet ? buildColumns(activeSheet) : []), [activeSheet]);
  const chart = activeSheet ? chartForSheet(activeSheet) : null;
  const chartData = chart?.data.slice(0, 8).map((item) => ({ ...item, shortName: shortLabel(item.name, 10) })) ?? [];

  const summaryKpis = useMemo(() => {
    if (!analysis) return [];
    const find = (label: string) => analysis.sheets.find((sheet) => sheet.menuLabel === label);
    const delivery = find(CRM_MENU_LABELS.delivery);
    const invoice = find(CRM_MENU_LABELS.invoice);
    const cash = find(CRM_MENU_LABELS.cash);
    const deliveryKpi = delivery && kpisForSheet(delivery);
    const invoiceKpi = invoice && kpisForSheet(invoice);
    const cashKpi = cash && kpisForSheet(cash);
    return [
      {
        label: 'Omzet dari surat jalan',
        value: deliveryKpi?.[2]?.value ?? '—',
        note: delivery ? `Dari sheet ${delivery.sheetName}` : 'Sheet tidak ada',
      },
      {
        label: 'Total tagihan invoice',
        value: invoiceKpi?.[0]?.value ?? '—',
        note: invoice ? `Dari sheet ${invoice.sheetName}` : 'Sheet tidak ada',
      },
      {
        label: 'Invoice terlambat',
        value: invoiceKpi?.[3]?.value ?? '—',
        note: invoiceKpi?.[3]?.note ?? '—',
        tone: (invoiceKpi?.[3]?.value ?? 'Rp 0') === 'Rp 0' ? ('default' as const) : ('negative' as const),
      },
      {
        label: 'Arus kas bersih',
        value: cashKpi?.[0]?.value ?? '—',
        note: cash ? `Dari sheet ${cash.sheetName}` : 'Sheet tidak ada',
      },
    ];
  }, [analysis]);

  const handleExportAll = async () => {
    if (!analysis) return;
    setBusy(true);
    try {
      await exportCrmToExcel(analysis);
    } finally {
      setBusy(false);
    }
  };

  const handleExportSheet = async () => {
    if (!analysis || !activeSheet) return;
    setBusy(true);
    try {
      await exportCrmSheetToExcel(analysis, activeSheet);
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em]">Analisa laporan CRM</h1>
          <p className="mt-1 text-[14px] text-muted">
            Unggah satu workbook CRM; setiap sheet dianalisa dan bisa diekspor untuk laporan manajemen.
          </p>
        </div>
        {analysis && (
          <div className="flex flex-wrap items-center gap-2">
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

      {analysis && (
        <>
          <div className="mb-4 flex flex-wrap items-center gap-3 text-[12px] text-muted">
            <span className="pill pill-neutral"><FileSpreadsheet size={12} /> {analysis.fileName}</span>
            <span>{formatNumber(analysis.sheets.length)} sheet dianalisa</span>
            {analysis.skipped.length > 0 && <span>{formatNumber(analysis.skipped.length)} sheet dilewati</span>}
          </div>

          <div className="grid items-start gap-4 lg:grid-cols-[220px_minmax(0,1fr)]">
            <nav className="card p-2" aria-label="Menu analisa CRM">
              <button
                type="button"
                onClick={() => setActive('ringkasan')}
                className={cn(
                  'flex h-9 w-full items-center rounded-control px-3 text-left text-[13px]',
                  active === 'ringkasan' ? 'bg-raised text-ink' : 'text-muted hover:bg-raised hover:text-ink',
                )}
              >
                Ringkasan
              </button>
              <div className="my-2 border-t border-rule" />
              <div className="space-y-1">
                {analysis.sheets.map((sheet) => (
                  <button
                    key={sheet.sheetName}
                    type="button"
                    onClick={() => setActive(sheet.menuLabel)}
                    className={cn(
                      'flex h-9 w-full items-center justify-between gap-2 rounded-control px-3 text-left text-[13px]',
                      active === sheet.menuLabel ? 'bg-raised text-ink' : 'text-muted hover:bg-raised hover:text-ink',
                    )}
                  >
                    <span className="truncate">{sheet.menuLabel}</span>
                    <span className="num text-[12px]">{formatNumber(sheet.rows.length)}</span>
                  </button>
                ))}
              </div>
              {analysis.skipped.length > 0 && (
                <p className="mt-3 px-3 text-[11px] leading-4 text-muted">
                  {analysis.skipped.join(' · ')}
                </p>
              )}
            </nav>

            <div className="min-w-0 space-y-4">
              {active === 'ringkasan' ? (
                <>
                  <KpiStrip items={summaryKpis} />
                  <Card title="Laporan yang tersedia" subtitle="Pilih menu di samping untuk melihat detail dan grafik">
                    <ul className="divide-y divide-rule">
                      {analysis.sheets.map((sheet) => (
                        <li key={sheet.sheetName} className="flex flex-wrap items-center justify-between gap-3 py-3">
                          <div className="min-w-0">
                            <p className="text-[13px] font-medium">{sheet.menuLabel}</p>
                            <p className="mt-1 text-[12px] text-muted num">
                              {sheet.sheetName} · {formatNumber(sheet.rows.length)} baris · {formatDate(sheet.periodStart)} – {formatDate(sheet.periodEnd)}
                            </p>
                          </div>
                          <button
                            type="button"
                            onClick={() => setActive(sheet.menuLabel)}
                            className="text-[13px] text-ink underline underline-offset-2"
                          >
                            Lihat analisa
                          </button>
                        </li>
                      ))}
                    </ul>
                  </Card>
                </>
              ) : activeSheet ? (
                <>
                  <Card
                    title={activeSheet.menuLabel}
                    subtitle={`Sheet ${activeSheet.sheetName} · ${formatDate(activeSheet.periodStart)} – ${formatDate(activeSheet.periodEnd)}`}
                    action={
                      <Button variant="secondary" className="h-8" onClick={() => void handleExportSheet()} disabled={busy}>
                        <Download size={14} /> Ekspor sheet ini
                      </Button>
                    }
                  >
                    <KpiStrip items={kpisForSheet(activeSheet).map((kpi) => ({
                      label: kpi.label,
                      value: kpi.value,
                      note: kpi.note,
                      tone: kpi.tone,
                    }))} />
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
                </>
              ) : (
                <LoadingBlock />
              )}
            </div>
          </div>
        </>
      )}
    </div>
  );
}
