import { useEffect, useMemo, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { ArrowLeft, Check, ChevronDown, ChevronUp, FileSpreadsheet } from 'lucide-react';
import { Button } from '../components/ui/Button';
import { Card } from '../components/ui/Card';
import { ErrorState, LoadingBlock } from '../components/shared/States';
import { Dropzone } from '../features/uploader/Dropzone';
import { ColumnMapper } from '../features/uploader/ColumnMapper';
import { useAuth } from '../features/auth/AuthContext';
import { autoMapColumns, FIELD_DEFINITIONS } from '../lib/columnMappings';
import { parseSheetAsync, useExcelParser } from '../hooks/useExcelParser';
import { useSaveReport } from '../hooks/useReports';
import { makeTitle } from '../lib/analytics';
import { DEMO_USER_ID } from '../lib/demoData';
import { formatDate, formatNumber } from '../lib/formatters';
import { cn } from '../lib/cn';
import { CATEGORY_LABELS } from '../types/report.types';
import type { ColumnMapping, ParsedReport, ReportCategory } from '../types/report.types';

const CATEGORIES: ReportCategory[] = ['SURAT_JALAN', 'OMZET', 'INVOICE', 'KEUANGAN'];

export function UploadReportPage() {
  const navigate = useNavigate();
  const { user } = useAuth();
  const save = useSaveReport();
  const { status, sheets, error: workbookError, parseWorkbook } = useExcelParser();

  const [file, setFile] = useState<File | null>(null);
  const [categories, setCategories] = useState<Record<number, ReportCategory>>({});
  const [mappings, setMappings] = useState<Record<number, ColumnMapping>>({});
  const [titles, setTitles] = useState<Record<number, string>>({});
  const [previews, setPreviews] = useState<Record<number, ParsedReport | null>>({});
  const [sheetErrors, setSheetErrors] = useState<Record<number, string | null>>({});
  const [expanded, setExpanded] = useState<number | null>(null);
  const [reparsing, setReparsing] = useState(false);
  const [saving, setSaving] = useState(false);
  const [saveError, setSaveError] = useState<string | null>(null);

  const messageOf = (cause: unknown) =>
    cause instanceof Error ? cause.message : 'Terjadi kesalahan saat memproses file.';

  const handleFile = async (selected: File) => {
    setFile(selected);
    setSaveError(null);
    setExpanded(null);
    const result = await parseWorkbook(selected);
    const cats: Record<number, ReportCategory> = {};
    const maps: Record<number, ColumnMapping> = {};
    const nextTitles: Record<number, string> = {};
    const nextPreviews: Record<number, ParsedReport | null> = {};
    const nextErrors: Record<number, string | null> = {};
    for (const sheet of result) {
      cats[sheet.sheetIndex] = sheet.suggestedCategory;
      maps[sheet.sheetIndex] = sheet.suggestedMapping;
      nextPreviews[sheet.sheetIndex] = sheet.parsed;
      nextErrors[sheet.sheetIndex] = sheet.error;
      nextTitles[sheet.sheetIndex] = sheet.parsed
        ? `${sheet.sheetName} · ${makeTitle(sheet.suggestedCategory, sheet.parsed.periodStart, sheet.parsed.periodEnd, selected.name)}`
        : `${sheet.sheetName} · ${CATEGORY_LABELS[sheet.suggestedCategory]}`;
    }
    setCategories(cats);
    setMappings(maps);
    setTitles(nextTitles);
    setPreviews(nextPreviews);
    setSheetErrors(nextErrors);
  };

  useEffect(() => {
    if (!file || sheets.length === 0) return;
    let cancelled = false;
    const run = async () => {
      setReparsing(true);
      const nextPreviews: Record<number, ParsedReport | null> = {};
      const nextErrors: Record<number, string | null> = {};
      for (const sheet of sheets) {
        if (sheet.empty) continue;
        try {
          const parsed = await parseSheetAsync(file, sheet.sheetName, {
            category: categories[sheet.sheetIndex] ?? sheet.suggestedCategory,
            mapping: mappings[sheet.sheetIndex] ?? sheet.suggestedMapping,
          });
          nextPreviews[sheet.sheetIndex] = parsed;
          nextErrors[sheet.sheetIndex] = null;
        } catch (cause) {
          nextPreviews[sheet.sheetIndex] = null;
          nextErrors[sheet.sheetIndex] = messageOf(cause);
        }
      }
      if (cancelled) return;
      setPreviews(nextPreviews);
      setSheetErrors(nextErrors);
      setReparsing(false);
    };
    void run();
    return () => {
      cancelled = true;
    };
  }, [file, sheets, categories, mappings]);

  const validSheets = useMemo(
    () => sheets.filter((sheet) => !sheet.empty && previews[sheet.sheetIndex]),
    [sheets, previews],
  );

  const handleSave = async () => {
    if (!file || validSheets.length === 0) return;
    setSaving(true);
    setSaveError(null);
    try {
      let first = true;
      for (const sheet of validSheets) {
        const parsed = previews[sheet.sheetIndex];
        if (!parsed) continue;
        await save.mutateAsync({
          parsed,
          title: titles[sheet.sheetIndex] || makeTitle(parsed.category, parsed.periodStart, parsed.periodEnd, file.name),
          userId: user?.id ?? DEMO_USER_ID,
          file: first ? file : null,
        });
        first = false;
      }
      navigate('/');
    } catch (cause) {
      setSaveError(messageOf(cause));
    } finally {
      setSaving(false);
    }
  };

  return (
    <div className="mx-auto max-w-[1180px]">
      <nav className="mb-3 text-[13px] text-muted" aria-label="Breadcrumb">
        <Link to="/reports" className="inline-flex items-center gap-1 hover:text-ink">
          <ArrowLeft size={14} strokeWidth={1.5} />
          Daftar laporan
        </Link>
      </nav>

      <header className="mb-6">
        <h1 className="text-[24px] font-semibold leading-8 tracking-[-0.02em]">Unggah laporan Excel</h1>
        <p className="mt-1 text-[14px] text-muted">
          Satu file boleh berisi beberapa sheet. Setiap sheet dikenali sebagai modul Surat Jalan, Omzet,
          Penagihan, atau Keuangan lalu dianalisa bersama di ringkasan.
        </p>
      </header>

      <div className="space-y-4">
        <Card title="File Excel" subtitle="Pilih workbook yang berisi sheet-sheet terkait">
          <Dropzone onFile={(selected) => void handleFile(selected)} fileName={file?.name ?? null} disabled={status === 'parsing'} />
          {status === 'parsing' && <p className="mt-3 text-[13px] text-muted">Membaca sheet dan mendeteksi kolom…</p>}
          {workbookError && (
            <div className="mt-4">
              <ErrorState message={workbookError} onRetry={() => { if (file) void handleFile(file); }} />
            </div>
          )}
        </Card>

        {status === 'parsing' && <LoadingBlock rows={4} />}

        {status === 'done' && sheets.length > 0 && (
          <Card
            title="Sheet dalam workbook"
            subtitle="Kategori dan pemetaan kolom bisa dikoreksi per sheet sebelum disimpan"
            action={
              <span className="text-[13px] text-muted num">
                {formatNumber(validSheets.length)} dari {formatNumber(sheets.filter((s) => !s.empty).length)} sheet siap
              </span>
            }
          >
            {reparsing && <p className="mb-3 text-[12px] text-muted">Menghitung ulang pratinjau…</p>}
            <div className="space-y-2">
              {sheets.map((sheet) => {
                const category = categories[sheet.sheetIndex] ?? sheet.suggestedCategory;
                const parsed = previews[sheet.sheetIndex] ?? null;
                const sheetError = sheetErrors[sheet.sheetIndex] ?? sheet.error;
                const isOpen = expanded === sheet.sheetIndex;
                const definitions = FIELD_DEFINITIONS[category];

                if (sheet.empty) {
                  return (
                    <div key={sheet.sheetName} className="rounded-control bg-raised px-4 py-3 text-[13px] text-muted">
                      Sheet “{sheet.sheetName}” kosong dan akan diabaikan.
                    </div>
                  );
                }

                return (
                  <div key={sheet.sheetName} className={cn('rounded-card border border-line', isOpen ? 'bg-surface' : 'bg-surface')}>
                    <div className="flex flex-wrap items-center gap-3 px-4 py-3">
                      <FileSpreadsheet size={16} className="shrink-0 text-muted" strokeWidth={1.5} aria-hidden="true" />
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-[14px] font-medium">{sheet.sheetName}</p>
                        <p className="mt-0.5 text-[12px] text-muted num">
                          {parsed ? `${formatNumber(parsed.rows.length)} baris` : 'Belum bisa dipetakan'}
                          {parsed && ` · ${formatDate(parsed.periodStart)} – ${formatDate(parsed.periodEnd)}`}
                        </p>
                      </div>
                      <select
                        aria-label={`Kategori sheet ${sheet.sheetName}`}
                        className="control h-8 w-[168px]"
                        value={category}
                        onChange={(event) => {
                          const next = event.target.value as ReportCategory;
                          setCategories((current) => ({ ...current, [sheet.sheetIndex]: next }));
                          setMappings((current) => ({
                            ...current,
                            [sheet.sheetIndex]: autoMapColumns(sheet.headers, next),
                          }));
                        }}
                      >
                        {CATEGORIES.map((item) => (
                          <option key={item} value={item}>{CATEGORY_LABELS[item]}</option>
                        ))}
                      </select>
                      {parsed && !sheetError && (
                        <span className="pill pill-positive"><Check size={12} /> Siap</span>
                      )}
                      <button
                        type="button"
                        onClick={() => setExpanded(isOpen ? null : sheet.sheetIndex)}
                        className="btn btn-secondary h-8 px-2"
                        aria-expanded={isOpen}
                      >
                        {isOpen ? <ChevronUp size={14} /> : <ChevronDown size={14} />}
                        Atur kolom
                      </button>
                    </div>

                    {sheetError && (
                      <div className="px-4 pb-3">
                        <ErrorState message={sheetError} />
                      </div>
                    )}

                    {isOpen && (
                      <div className="space-y-4 border-t border-rule px-4 py-4">
                        <label className="block max-w-[640px]">
                          <span className="section-label mb-2 block">Judul laporan</span>
                          <input
                            className="control w-full"
                            value={titles[sheet.sheetIndex] ?? ''}
                            onChange={(event) =>
                              setTitles((current) => ({ ...current, [sheet.sheetIndex]: event.target.value }))
                            }
                          />
                        </label>
                        <ColumnMapper
                          headers={sheet.headers}
                          mapping={mappings[sheet.sheetIndex] ?? sheet.suggestedMapping}
                          category={category}
                          onCategoryChange={(next) => {
                            setCategories((current) => ({ ...current, [sheet.sheetIndex]: next }));
                            setMappings((current) => ({
                              ...current,
                              [sheet.sheetIndex]: autoMapColumns(sheet.headers, next),
                            }));
                          }}
                          onMappingChange={(next) =>
                            setMappings((current) => ({ ...current, [sheet.sheetIndex]: next }))
                          }
                        />
                        {parsed && (
                          <div className="overflow-x-auto">
                            <table className="w-full min-w-[640px] border-collapse text-[12px]">
                              <thead>
                                <tr className="h-9">
                                  {definitions.slice(0, 6).map((field) => (
                                    <th key={field.key} scope="col" className="table-head whitespace-nowrap border-b border-line px-3">
                                      {field.label}
                                    </th>
                                  ))}
                                </tr>
                              </thead>
                              <tbody>
                                {parsed.rows.slice(0, 3).map((row) => (
                                  <tr key={row.row_index} className="h-9">
                                    {definitions.slice(0, 6).map((field) => (
                                      <td key={field.key} className="max-w-[180px] truncate border-b border-rule px-3">
                                        {String(row[field.key] ?? '—')}
                                      </td>
                                    ))}
                                  </tr>
                                ))}
                              </tbody>
                            </table>
                          </div>
                        )}
                      </div>
                    )}
                  </div>
                );
              })}
            </div>
          </Card>
        )}

        {status === 'done' && validSheets.length > 0 && (
          <Card title="Simpan hasil analisa" subtitle="Setiap sheet akan menjadi satu laporan di Supabase">
            <p className="text-[13px] text-muted">
              Sebanyak <span className="num text-ink">{formatNumber(validSheets.length)}</span> laporan akan dibuat.
              Setelah tersimpan, buka <Link to="/" className="text-ink underline underline-offset-2">Ringkasan</Link>{' '}
              untuk melihat Surat Jalan, Omzet, Penagihan, dan Keuangan dalam satu tampilan.
            </p>
            {saveError && (
              <div className="mt-4">
                <ErrorState message={saveError} />
              </div>
            )}
            <div className="mt-5 flex flex-wrap items-center gap-3">
              <Button variant="primary" onClick={() => void handleSave()} disabled={saving || save.isPending || reparsing}>
                {saving ? 'Menyimpan…' : 'Simpan semua sheet'}
              </Button>
              {save.isSuccess && !saving && (
                <span className="inline-flex items-center gap-1 text-[13px] text-positive">
                  <Check size={15} /> Tersimpan
                </span>
              )}
            </div>
          </Card>
        )}
      </div>
    </div>
  );
}
