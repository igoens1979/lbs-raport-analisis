import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ArrowLeft, Download, Trash2 } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { StatusBadge } from '../components/shared/StatusBadge';
import { DataTable } from '../components/shared/DataTable';
import { DateRangePicker } from '../components/shared/DateRangePicker';
import { ErrorState, LoadingBlock } from '../components/shared/States';
import { CategoryDashboard } from '../features/analytics/CategoryDashboard';
import { OmzetDashboard } from '../features/analytics/OmzetDashboard';
import { reportColumns } from '../features/reports/reportColumns';
import { useAuth } from '../features/auth/AuthContext';
import { useDeleteReport, useReportQuery } from '../hooks/useReports';
import { useReportMetrics } from '../hooks/useReportMetrics';
import { deriveOmzetFromInvoice, deriveOmzetFromSuratJalan } from '../lib/analytics';
import { exportReportToExcel } from '../lib/exportExcel';
import { formatDate, formatNumber } from '../lib/formatters';
import { cn } from '../lib/cn';
import { CATEGORY_LABELS } from '../types/report.types';
import type { NormalizedRow } from '../types/report.types';

const DATE_FIELDS = {
  SURAT_JALAN: 'tanggal_kirim',
  OMZET: 'tanggal_transaksi',
  INVOICE: 'tanggal_invoice',
  KEUANGAN: 'tanggal',
} as const;

export function ReportDetailPage() {
  const { id } = useParams<{ id: string }>();
  const navigate = useNavigate();
  const { user } = useAuth();
  const { data: report, isLoading, isError, refetch } = useReportQuery(id);
  const metrics = useReportMetrics(report);
  const remove = useDeleteReport();
  const [tab, setTab] = useState<'analytics' | 'rows'>('analytics');
  const [range, setRange] = useState({ start: '', end: '' });

  useEffect(() => {
    if (report) setRange({ start: report.period_start ?? '', end: report.period_end ?? '' });
  }, [report]);

  const columns = useMemo(() => (report ? reportColumns(report.category) : []), [report]);

  const derivedOmzet = useMemo(() => {
    if (!report?.rows?.length) return null;
    if (report.category === 'SURAT_JALAN') return deriveOmzetFromSuratJalan(report.rows);
    if (report.category === 'INVOICE') return deriveOmzetFromInvoice(report.rows);
    return null;
  }, [report]);

  const rows = useMemo(() => {
    if (!report) return [];
    const all = (report.rows ?? []) as NormalizedRow[];
    const field = DATE_FIELDS[report.category];
    return all.filter((row) => {
      const value = typeof row[field] === 'string' ? (row[field] as string) : '';
      const effective = value || (typeof row.transaction_date === 'string' ? row.transaction_date : '');
      if (range.start && effective && effective < range.start) return false;
      if (range.end && effective && effective > range.end) return false;
      return true;
    });
  }, [report, range]);

  if (isLoading) return <LoadingBlock rows={6} />;
  if (isError) {
    return (
      <div className="mx-auto max-w-[1280px]">
        <ErrorState message="Gagal memuat laporan. Data mungkin sudah dihapus." onRetry={() => void refetch()} />
      </div>
    );
  }
  if (!report || !metrics) {
    return (
      <div className="mx-auto max-w-[1280px]">
        <ErrorState message="Laporan tidak ditemukan." />
        <Link to="/reports" className="mt-4 inline-block text-[14px] underline underline-offset-2">
          Kembali ke daftar laporan
        </Link>
      </div>
    );
  }

  const handleDelete = () => {
    if (window.confirm(`Hapus laporan "${report.title}" beserta semua barisnya?`)) {
      remove.mutate(report, { onSuccess: () => navigate('/reports') });
    }
  };

  return (
    <div className="mx-auto max-w-[1280px]">
      <nav className="mb-3 flex items-center gap-2 text-[13px] text-muted" aria-label="Breadcrumb">
        <Link to="/reports" className="inline-flex items-center gap-1 hover:text-ink">
          <ArrowLeft size={14} strokeWidth={1.5} />
          Laporan
        </Link>
        <span aria-hidden="true">/</span>
        <span className="truncate text-ink">{report.title}</span>
      </nav>

      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div className="min-w-0">
          <div className="flex flex-wrap items-center gap-3">
            <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em]">{report.title}</h1>
            <StatusBadge label={CATEGORY_LABELS[report.category]} />
          </div>
          <p className="mt-1 text-[14px] text-muted num">
            {formatDate(report.period_start)} – {formatDate(report.period_end)} · {formatNumber(report.row_count)} baris · diunggah{' '}
            {formatDate(report.created_at.slice(0, 10))}
          </p>
        </div>
        <div className="flex flex-wrap items-center gap-2">
          <Button
            variant="primary"
            onClick={() => void exportReportToExcel(report, (report.rows ?? []) as NormalizedRow[])}
          >
            <Download size={16} strokeWidth={1.5} />
            Ekspor Excel
          </Button>
          <Button variant="secondary" onClick={handleDelete} disabled={remove.isPending}>
            <Trash2 size={15} strokeWidth={1.5} />
            Hapus
          </Button>
        </div>
      </header>

      {remove.isError && (
        <div className="mb-4">
          <ErrorState message={remove.error instanceof Error ? remove.error.message : 'Gagal menghapus laporan.'} />
        </div>
      )}

      <div className="mb-4 flex gap-6 border-b border-line" role="tablist" aria-label="Tampilan laporan">
        {([
          ['analytics', 'Analisa'],
          ['rows', 'Data baris'],
        ] as const).map(([key, label]) => (
          <button
            key={key}
            type="button"
            role="tab"
            aria-selected={tab === key}
            onClick={() => setTab(key)}
            className={cn(
              '-mb-px border-b-2 pb-3 text-[14px]',
              tab === key ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {label}
          </button>
        ))}
      </div>

      {tab === 'analytics' ? (
        <div className="space-y-6">
          <CategoryDashboard metrics={metrics} />
          {derivedOmzet && (
            <section>
              <h2 className="mb-3 text-[16px] font-medium">
                Omzet dari data {report.category === 'SURAT_JALAN' ? 'surat jalan' : 'penagihan'}
              </h2>
              <OmzetDashboard metrics={derivedOmzet} />
            </section>
          )}
        </div>
      ) : (
        <Card title="Data baris laporan" subtitle="Data yang sudah distandarisasi, dapat diurutkan dan difilter">
          <div className="mb-4 flex flex-wrap items-end justify-between gap-4">
            <DateRangePicker
              start={range.start}
              end={range.end}
              onChange={setRange}
            />
            <p className="text-[12px] text-muted">
              Akun: <span className="text-ink">{user?.email ?? '—'}</span>
            </p>
          </div>
          <DataTable
            data={rows}
            columns={columns}
            pageSize={10}
            searchPlaceholder="Cari nilai kolom…"
            emptyMessage="Tidak ada baris pada rentang tanggal ini."
          />
        </Card>
      )}
    </div>
  );
}
