import { useMemo } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import type { ColumnDef } from '@tanstack/react-table';
import { Eye, Trash2, UploadCloud } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { DataTable } from '../components/shared/DataTable';
import { StatusBadge } from '../components/shared/StatusBadge';
import { ErrorState, LoadingBlock } from '../components/shared/States';
import { useDeleteReport, useReportsQuery } from '../hooks/useReports';
import { cn } from '../lib/cn';
import { FIELD_DEFINITIONS } from '../lib/columnMappings';
import { formatDate, formatNumber } from '../lib/formatters';
import { CATEGORY_LABELS } from '../types/report.types';
import type { ReportCategory, ReportRecord } from '../types/report.types';

const CATEGORIES: ReportCategory[] = ['SURAT_JALAN', 'OMZET', 'INVOICE', 'KEUANGAN'];

export function ReportsPage() {
  const [searchParams, setSearchParams] = useSearchParams();
  const active = searchParams.get('category');
  const category = CATEGORIES.includes(active as ReportCategory) ? (active as ReportCategory) : null;
  const { data: reports = [], isLoading, isError, refetch } = useReportsQuery();
  const remove = useDeleteReport();

  const filtered = useMemo(
    () => (category ? reports.filter((report) => report.category === category) : reports),
    [reports, category],
  );

  const columns = useMemo<ColumnDef<ReportRecord>[]>(
    () => [
      {
        id: 'title',
        accessorFn: (row) => row.title,
        header: 'Laporan',
        cell: ({ getValue, row }) => (
          <Link to={`/reports/${row.original.id}`} className="block truncate font-medium hover:underline">
            {String(getValue())}
          </Link>
        ),
      },
      {
        id: 'category',
        accessorFn: (row) => CATEGORY_LABELS[row.category],
        header: 'Modul',
        cell: ({ row }) => <StatusBadge label={CATEGORY_LABELS[row.original.category]} />,
      },
      {
        id: 'period',
        accessorFn: (row) => row.period_end ?? '',
        header: 'Periode data',
        cell: ({ row }) => (
          <span className="num text-muted">
            {formatDate(row.original.period_start)} – {formatDate(row.original.period_end)}
          </span>
        ),
      },
      {
        id: 'row_count_amount',
        accessorFn: (row) => row.row_count,
        header: 'Baris',
        cell: ({ getValue }) => <span className="num">{formatNumber(Number(getValue()))}</span>,
      },
      {
        id: 'created_at',
        accessorFn: (row) => row.created_at,
        header: 'Diunggah',
        cell: ({ getValue }) => <span className="num text-muted">{formatDate(String(getValue()).slice(0, 10))}</span>,
      },
      {
        id: 'actions',
        header: '',
        enableSorting: false,
        cell: ({ row }) => (
          <div className="flex justify-end gap-1">
            <Link
              to={`/reports/${row.original.id}`}
              className="flex h-7 w-7 items-center justify-center rounded-control text-muted hover:bg-raised hover:text-ink"
              aria-label={`Lihat ${row.original.title}`}
              title="Lihat analisa"
            >
              <Eye size={15} strokeWidth={1.5} />
            </Link>
            <button
              type="button"
              className="flex h-7 w-7 items-center justify-center rounded-control text-muted hover:bg-raised hover:text-negative"
              aria-label={`Hapus ${row.original.title}`}
              title="Hapus laporan"
              onClick={() => {
                if (window.confirm(`Hapus laporan "${row.original.title}" beserta semua barisnya?`)) {
                  remove.mutate(row.original);
                }
              }}
            >
              <Trash2 size={15} strokeWidth={1.5} />
            </button>
          </div>
        ),
      },
    ],
    [remove],
  );

  return (
    <div className="mx-auto max-w-[1280px]">
      <header className="mb-6 flex flex-wrap items-end justify-between gap-4">
        <div>
          <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em]">Daftar laporan</h1>
          <p className="mt-1 text-[14px] text-muted">
            Riwayat file Excel yang telah diunggah, divalidasi, dan dianalisa.
          </p>
        </div>
        <Link to="/upload">
          <Button variant="primary">
            <UploadCloud size={16} strokeWidth={1.5} />
            Unggah Excel
          </Button>
        </Link>
      </header>

      <div className="mb-4 flex gap-6 border-b border-line">
        <button
          type="button"
          onClick={() => setSearchParams({})}
          className={cn(
            '-mb-px border-b-2 pb-3 text-[14px]',
            category === null ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink',
          )}
        >
          Semua <span className="num text-muted">{reports.length}</span>
        </button>
        {CATEGORIES.map((item) => (
          <button
            key={item}
            type="button"
            onClick={() => setSearchParams({ category: item })}
            className={cn(
              '-mb-px border-b-2 pb-3 text-[14px]',
              category === item ? 'border-ink text-ink' : 'border-transparent text-muted hover:text-ink',
            )}
          >
            {CATEGORY_LABELS[item]}{' '}
            <span className="num text-muted">{reports.filter((report) => report.category === item).length}</span>
          </button>
        ))}
      </div>

      {isLoading && <LoadingBlock rows={6} />}
      {isError && (
        <div className="mb-4">
          <ErrorState message="Gagal memuat daftar laporan." onRetry={() => void refetch()} />
        </div>
      )}
      {remove.isError && (
        <div className="mb-4">
          <ErrorState message={remove.error instanceof Error ? remove.error.message : 'Gagal menghapus laporan.'} />
        </div>
      )}

      {!isLoading && !isError && (
        <Card>
          <DataTable
            data={filtered}
            columns={columns}
            pageSize={10}
            searchPlaceholder="Cari judul laporan…"
            emptyMessage={
              category
                ? `Belum ada laporan pada modul ${CATEGORY_LABELS[category]}.`
                : 'Belum ada laporan. Unggah file Excel untuk memulai.'
            }
          />
        </Card>
      )}

      <Card
        title="Kolom yang dikenali"
        subtitle="Header Excel otomatis dipetakan ke field sistem, lalu bisa dikoreksi saat unggah"
        className="mt-4"
      >
        <div className="grid gap-6 sm:grid-cols-2 lg:grid-cols-4">
          {CATEGORIES.map((item) => (
            <div key={item}>
              <p className="text-[13px] font-medium">{CATEGORY_LABELS[item]}</p>
              <ul className="mt-2 space-y-1 text-[12px] text-muted">
                {FIELD_DEFINITIONS[item].slice(0, 5).map((field) => (
                  <li key={field.key}>{field.label}</li>
                ))}
                <li>dan lainnya…</li>
              </ul>
            </div>
          ))}
        </div>
      </Card>
    </div>
  );
}
