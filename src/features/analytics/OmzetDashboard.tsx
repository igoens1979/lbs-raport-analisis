import {
  Bar,
  BarChart,
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../../components/ui/Card';
import { KpiStrip } from '../../components/shared/KpiStrip';
import { CurrencyDisplay } from '../../components/shared/CurrencyDisplay';
import { formatDate, formatRupiah } from '../../lib/formatters';
import { useIsMobile } from '../../hooks/useMediaQuery';
import { CATEGORY_LABELS } from '../../types/report.types';
import type { OmzetMetrics } from '../../types/report.types';
import { axisTick, CHART, compactRupiahTick, tooltipStyle } from './chartTheme';

export function OmzetDashboard({ metrics }: { metrics: OmzetMetrics }) {
  const isMobile = useIsMobile();
  const trend = metrics.dailyTrend.slice(-14);

  return (
    <div className="space-y-4">
      {metrics.derivedFrom && (
        <p className="text-[12px] text-muted">
          Omzet dihitung dari sheet {CATEGORY_LABELS[metrics.derivedFrom]} karena laporan Omzet terpisah tidak diunggah.
        </p>
      )}
      <KpiStrip
        items={[
          {
            label: 'Total omzet',
            value: <CurrencyDisplay value={metrics.totalOmzet} compact={isMobile} />,
            note: `${formatDate(metrics.periodStart)} s.d. ${formatDate(metrics.periodEnd)}`,
          },
          {
            label: 'Rata-rata nilai transaksi',
            value: <CurrencyDisplay value={metrics.averageOrderValue} compact={isMobile} />,
            note: 'Total omzet ÷ jumlah faktur unik',
          },
          {
            label: 'Pelanggan tertinggi',
            value: <span className="block truncate text-[18px]">{metrics.topCustomer ?? '—'}</span>,
            note: metrics.topCustomers[0] ? formatRupiah(metrics.topCustomers[0].value) : 'Belum ada transaksi',
          },
          {
            label: 'Produk tertinggi',
            value: <span className="block truncate text-[18px]">{metrics.topProduct ?? '—'}</span>,
            note: metrics.topProducts[0] ? formatRupiah(metrics.topProducts[0].value) : 'Belum ada transaksi',
          },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card title="Tren omzet harian" subtitle="Total penjualan bersih per tanggal transaksi">
          {trend.length === 0 ? (
            <p className="py-20 text-center text-[13px] text-muted">Belum ada tanggal transaksi yang terbaca.</p>
          ) : (
            <div className="h-[268px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <LineChart data={trend} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="label" axisLine={{ stroke: CHART.ink }} tickLine={false} tick={axisTick} tickFormatter={(value: string) => value.slice(5)} height={32} />
                  <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={compactRupiahTick} width={56} />
                  <Tooltip contentStyle={tooltipStyle} labelFormatter={(label) => formatDate(String(label))} formatter={(value) => [formatRupiah(Number(value)), 'Omzet']} />
                  <Line type="linear" dataKey="value" stroke={CHART.blue} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                </LineChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Top 5 pelanggan" subtitle="Berdasarkan nilai omzet">
          {metrics.topCustomers.length === 0 ? (
            <p className="py-16 text-center text-[13px] text-muted">Belum ada data pelanggan.</p>
          ) : (
            <div className="h-[268px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={metrics.topCustomers} layout="vertical" margin={{ top: 4, right: 48, left: 0, bottom: 0 }}>
                  <CartesianGrid horizontal={false} stroke={CHART.grid} strokeDasharray="3 3" />
                  <XAxis type="number" axisLine={{ stroke: CHART.ink }} tickLine={false} tick={axisTick} tickFormatter={compactRupiahTick} />
                  <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={axisTick} width={96} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => [formatRupiah(Number(value)), 'Omzet']} />
                  <Bar dataKey="value" fill={CHART.blue} maxBarSize={18} radius={[0, 4, 4, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>
      </div>

      <Card title="Top 5 produk" subtitle="Kontributor omzet terbesar per item">
        {metrics.topProducts.length === 0 ? (
          <p className="py-10 text-center text-[13px] text-muted">Belum ada data produk.</p>
        ) : (
          <div className="h-[200px] w-full">
            <ResponsiveContainer width="100%" height="100%">
              <BarChart data={metrics.topProducts} layout="vertical" margin={{ top: 4, right: 64, left: 0, bottom: 0 }}>
                <CartesianGrid horizontal={false} stroke={CHART.grid} strokeDasharray="3 3" />
                <XAxis type="number" axisLine={{ stroke: CHART.ink }} tickLine={false} tick={axisTick} tickFormatter={compactRupiahTick} />
                <YAxis type="category" dataKey="name" axisLine={false} tickLine={false} tick={axisTick} width={132} />
                <Tooltip contentStyle={tooltipStyle} formatter={(value) => [formatRupiah(Number(value)), 'Omzet']} />
                <Bar dataKey="value" fill={CHART.ink} maxBarSize={16} radius={[0, 4, 4, 0]} />
              </BarChart>
            </ResponsiveContainer>
          </div>
        )}
      </Card>
    </div>
  );
}
