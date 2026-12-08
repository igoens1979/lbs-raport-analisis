import { useId } from 'react';
import { FIELD_DEFINITIONS, missingRequiredFields } from '../../lib/columnMappings';
import { CATEGORY_LABELS, CATEGORY_HINTS } from '../../types/report.types';
import type { ColumnMapping, ReportCategory } from '../../types/report.types';

interface ColumnMapperProps {
  headers: string[];
  mapping: ColumnMapping;
  category: ReportCategory;
  onCategoryChange: (category: ReportCategory) => void;
  onMappingChange: (mapping: ColumnMapping) => void;
}

const CATEGORIES: ReportCategory[] = ['SURAT_JALAN', 'OMZET', 'INVOICE', 'KEUANGAN'];

export function ColumnMapper({
  headers,
  mapping,
  category,
  onCategoryChange,
  onMappingChange,
}: ColumnMapperProps) {
  const categoryId = useId();
  const missing = missingRequiredFields(mapping, category);
  const definitions = FIELD_DEFINITIONS[category];

  return (
    <div className="space-y-4">
      <div className="grid gap-4 sm:grid-cols-2">
        <label className="block" htmlFor={categoryId}>
          <span className="section-label mb-2 block">Kategori laporan</span>
          <select
            id={categoryId}
            className="control w-full"
            value={category}
            onChange={(event) => onCategoryChange(event.target.value as ReportCategory)}
          >
            {CATEGORIES.map((item) => (
              <option key={item} value={item}>
                {CATEGORY_LABELS[item]}
              </option>
            ))}
          </select>
        </label>
        <div className="flex items-end">
          <p className="text-[13px] text-muted">{CATEGORY_HINTS[category]}</p>
        </div>
      </div>

      {missing.length > 0 && (
        <p className="rounded-control border border-line bg-surface px-4 py-3 text-[13px] text-warning">
          Kolom wajib belum dipetakan: {missing.join(', ')}. Pilih kolom Excel yang sesuai di bawah.
        </p>
      )}

      <div className="max-h-[360px] overflow-y-auto">
        <table className="w-full min-w-[520px] border-collapse text-[13px]">
          <thead>
            <tr className="h-9">
              <th scope="col" className="table-head border-b border-line px-3">Header Excel</th>
              <th scope="col" className="table-head border-b border-line px-3">Field sistem</th>
            </tr>
          </thead>
          <tbody>
            {headers.map((header) => {
              const selectId = `${categoryId}-${header}`;
              return (
                <tr key={header} className="h-10">
                  <td className="max-w-[280px] truncate border-b border-rule px-3" title={header}>
                    {header}
                  </td>
                  <td className="border-b border-rule px-3">
                    <select
                      id={selectId}
                      className="control h-8 w-full"
                      value={mapping[header] ?? ''}
                      onChange={(event) => {
                        const next = { ...mapping };
                        if (event.target.value) next[header] = event.target.value;
                        else delete next[header];
                        onMappingChange(next);
                      }}
                    >
                      <option value="">— Abaikan kolom ini —</option>
                      {definitions.map((field) => (
                        <option key={field.key} value={field.key}>
                          {field.label}
                        </option>
                      ))}
                    </select>
                  </td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </div>
    </div>
  );
}
