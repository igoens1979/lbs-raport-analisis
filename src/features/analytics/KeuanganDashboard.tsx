import {
  Bar,
  CartesianGrid,
  Cell,
  ComposedChart,
  Line,
  Pie,
  PieChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../../components/ui/Card';
import { KpiStrip } from '../../components/shared/KpiStrip';
import { CurrencyDisplay } from '../../components/shared/CurrencyDisplay';
import { formatRupiah } from '../../lib/formatters';
import { useIsMobile } from '../../hooks/useMediaQuery';
import type { KeuanganMetrics } from '../../types/report.types';
import { axisTick, CHART, ChartLegend, compactRupiahTick, tooltipStyle } from './chartTheme';

const EXPENSE_SHADES = [CHART.blue, '#6a8dc4', CHART.ink, CHART.mute, '#b8c8dd', CHART.pale];

export function KeuanganDashboard({ metrics }: { metrics: KeuanganMetrics }) {
  const isMobile = useIsMobile();
  const monthly = metrics.monthly.map((item) => ({
    ...item,
    label: item.label.slice(5),
  }));

  return (
    <div className="space-y-4">
      <KpiStrip
        items={[
          {
            label: 'Arus kas bersih',
            value: <CurrencyDisplay value={metrics.netCashFlow} compact={isMobile} />,
            note: 'Pemasukan dikurangi pengeluaran',
            tone: metrics.netCashFlow < 0 ? 'negative' : 'default',
          },
          {
            label: 'Total pemasukan',
            value: <CurrencyDisplay value={metrics.cashIn} compact={isMobile} />,
            note: 'Cash in dari seluruh periode',
          },
          {
            label: 'Total pengeluaran',
            value: <CurrencyDisplay value={metrics.cashOut} compact={isMobile} />,
            note: 'Cash out dari seluruh periode',
          },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card
          title="Arus kas per bulan"
          subtitle="Pemasukan, pengeluaran dan selisih bersih"
          action={
            <ChartLegend
              items={[
                { label: 'Masuk', value: '', color: CHART.blue },
                { label: 'Keluar', value: '', color: CHART.mute },
                { label: 'Bersih', value: '', color: CHART.ink },
              ]}
            />
          }
        >
          {monthly.length === 0 ? (
            <p className="py-20 text-center text-[13px] text-muted">Belum ada tanggal transaksi yang terbaca.</p>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <ComposedChart data={monthly} margin={{ top: 12, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="label" axisLine={{ stroke: CHART.ink }} tickLine={false} tick={axisTick} height={32} />
                  <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={compactRupiahTick} width={56} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value) => formatRupiah(Number(value))} />
                  <Bar dataKey="cashIn" fill={CHART.blue} maxBarSize={28} radius={[4, 4, 0, 0]} />
                  <Bar dataKey="cashOut" fill={CHART.mute} maxBarSize={28} radius={[4, 4, 0, 0]} />
                  <Line type="linear" dataKey="net" stroke={CHART.ink} strokeWidth={2} dot={false} activeDot={{ r: 4 }} />
                </ComposedChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Komposisi pengeluaran" subtitle="Porsi biaya per kategori akun">
          {metrics.expenseByCategory.length === 0 ? (
            <p className="py-16 text-center text-[13px] text-muted">Belum ada pengeluaran pada laporan ini.</p>
          ) : (
            <>
              <div className="h-[188px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={metrics.expenseByCategory} dataKey="value" nameKey="name" innerRadius={56} outerRadius={76} stroke="#ffffff" strokeWidth={2} paddingAngle={1}>
                      {metrics.expenseByCategory.map((item, index) => (
                        <Cell key={item.name} fill={EXPENSE_SHADES[index] ?? CHART.pale} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => [formatRupiah(Number(value)), 'Pengeluaran']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ChartLegend
                items={metrics.expenseByCategory.map((item, index) => ({
                  label: item.name,
                  value: formatRupiah(item.value),
                  color: EXPENSE_SHADES[index] ?? CHART.pale,
                }))}
              />
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
