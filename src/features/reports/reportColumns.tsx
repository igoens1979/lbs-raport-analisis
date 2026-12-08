import type { ColumnDef } from '@tanstack/react-table';
import { CurrencyDisplay } from '../../components/shared/CurrencyDisplay';
import { StatusBadge, deliveryTone, paymentTone } from '../../components/shared/StatusBadge';
import { FIELD_DEFINITIONS } from '../../lib/columnMappings';
import { formatDate, formatNumber } from '../../lib/formatters';
import type { CellValue, FieldDefinition, NormalizedRow, ReportCategory } from '../../types/report.types';

function renderCell(field: FieldDefinition, raw: unknown) {
  const value: CellValue = raw as CellValue;
  if (value === null || value === undefined || value === '') {
    return <span className="text-muted">—</span>;
  }
  if (field.type === 'currency') return <CurrencyDisplay value={Number(value)} />;
  if (field.type === 'number') return <span className="num">{formatNumber(Number(value))}</span>;
  if (field.type === 'date') return <span className="num">{formatDate(String(value))}</span>;
  if (field.key === 'status_pengiriman') {
    return <StatusBadge label={String(value)} tone={deliveryTone(String(value))} />;
  }
  if (field.key === 'status_bayar') {
    return <StatusBadge label={String(value)} tone={paymentTone(String(value))} />;
  }
  return <span className="block truncate" title={String(value)}>{String(value)}</span>;
}

export function reportColumns(category: ReportCategory): ColumnDef<NormalizedRow>[] {
  const columns: ColumnDef<NormalizedRow>[] = [
    {
      id: 'row_index',
      accessorFn: (row) => row.row_index,
      header: 'Baris',
      cell: ({ getValue }) => <span className="num text-muted">{formatNumber(Number(getValue()))}</span>,
    },
  ];

  for (const field of FIELD_DEFINITIONS[category]) {
    const numeric = field.type === 'currency' || field.type === 'number';
    columns.push({
      id: numeric ? `${field.key}_amount` : field.key,
      accessorFn: (row) => row[field.key],
      header: field.label,
      cell: ({ getValue }) => renderCell(field, getValue()),
    });
  }
  return columns;
}
