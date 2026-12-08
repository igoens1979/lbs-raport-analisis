import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import { Card } from '../../components/ui/Card';
import { KpiStrip } from '../../components/shared/KpiStrip';
import { CurrencyDisplay } from '../../components/shared/CurrencyDisplay';
import { formatNumber, formatRupiah } from '../../lib/formatters';
import { useIsMobile } from '../../hooks/useMediaQuery';
import type { InvoiceMetrics } from '../../types/report.types';
import { axisTick, CHART, ChartLegend, compactRupiahTick, shortLabel, tooltipStyle } from './chartTheme';

const AGING_COLORS = [CHART.mute, CHART.blue, CHART.blue, CHART.red];

export function InvoiceDashboard({ metrics }: { metrics: InvoiceMetrics }) {
  const isMobile = useIsMobile();
  const totalAging = metrics.aging.reduce((sum, item) => sum + item.value, 0);
  const customerData = metrics.byCustomer.map((item) => ({ ...item, shortName: shortLabel(item.name, 13) }));
  const severeAging = metrics.aging.find((item) => item.name === '> 60 hari')?.value ?? 0;

  return (
    <div className="space-y-4">
      <KpiStrip
        items={[
          {
            label: 'Total tagihan diterbitkan',
            value: <CurrencyDisplay value={metrics.totalTagihan} compact={isMobile} />,
            note: `${formatNumber(metrics.totalRows)} invoice`,
          },
          {
            label: 'Total terbayar',
            value: <CurrencyDisplay value={metrics.totalTerbayar} compact={isMobile} />,
            note: 'Kas yang sudah tertagih',
          },
          {
            label: 'Piutang berjalan',
            value: <CurrencyDisplay value={metrics.outstanding} compact={isMobile} />,
            note: 'Tagihan yang belum terselesaikan',
          },
          {
            label: 'Piutang jatuh tempo',
            value: <CurrencyDisplay value={metrics.overdue} compact={isMobile} />,
            note: 'Jatuh tempo sebelum hari ini',
            tone: metrics.overdue > 0 ? 'negative' : 'default',
          },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_340px]">
        <Card
          title="Pembayaran per pelanggan"
          subtitle="Terbayar dibanding sisa tagihan"
          action={
            <ChartLegend
              items={[
                { label: 'Terbayar', value: '', color: CHART.blue },
                { label: 'Sisa tagihan', value: '', color: CHART.mute },
              ]}
            />
          }
        >
          {metrics.byCustomer.length === 0 ? (
            <p className="py-20 text-center text-[13px] text-muted">Belum ada data invoice per pelanggan.</p>
          ) : (
            <div className="h-[280px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={customerData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="shortName" axisLine={{ stroke: CHART.ink }} tickLine={false} tick={axisTick} interval={0} height={40} />
                  <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={compactRupiahTick} width={56} />
                  <Tooltip contentStyle={tooltipStyle} formatter={(value, name) => [formatRupiah(Number(value)), name === 'paid' ? 'Terbayar' : 'Sisa tagihan']} />
                  <Bar dataKey="paid" stackId="ar" fill={CHART.blue} maxBarSize={52} />
                  <Bar dataKey="outstanding" stackId="ar" fill={CHART.mute} maxBarSize={52} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Aging piutang" subtitle="Piutang belum lunas per umur tagihan">
          {totalAging === 0 ? (
            <p className="py-16 text-center text-[13px] text-muted">Semua tagihan sudah lunas.</p>
          ) : (
            <>
              <ul className="space-y-4">
                {metrics.aging.map((item, index) => (
                  <li key={item.name}>
                    <div className="flex items-baseline justify-between gap-3 text-[13px]">
                      <span className="min-w-0 truncate">{item.name}</span>
                      <span className="num shrink-0">{formatRupiah(item.value)}</span>
                    </div>
                    <div className="mt-2 h-2 overflow-hidden rounded-full bg-raised">
                      {item.value > 0 && (
                        <div
                          className="h-full rounded-full"
                          style={{
                            width: `${Math.max((item.value / totalAging) * 100, 2)}%`,
                            backgroundColor: AGING_COLORS[index] ?? CHART.mute,
                          }}
                        />
                      )}
                    </div>
                  </li>
                ))}
              </ul>
              <p className="mt-6 text-[12px] text-muted">
                Total piutang belum lunas <span className="num text-ink">{formatRupiah(totalAging)}</span>
              </p>
              <p className="mt-1 text-[12px] text-muted">
                Umur lebih dari 60 hari <span className="num text-ink">{formatRupiah(severeAging)}</span>
              </p>
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
