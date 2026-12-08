import { Bar, BarChart, CartesianGrid, Cell, Pie, PieChart, ResponsiveContainer, Tooltip, XAxis, YAxis } from 'recharts';
import { Card } from '../../components/ui/Card';
import { KpiStrip } from '../../components/shared/KpiStrip';
import { formatNumber, formatPercent } from '../../lib/formatters';
import type { SuratJalanMetrics } from '../../types/report.types';
import { axisTick, CHART, ChartLegend, shortLabel, tooltipStyle } from './chartTheme';

const STATUS_COLORS: Record<string, string> = {
  Terkirim: CHART.blue,
  Pending: CHART.mute,
  'Retur / Batal': CHART.red,
  Lainnya: CHART.pale,
};

export function SuratJalanDashboard({ metrics }: { metrics: SuratJalanMetrics }) {
  const customerData = metrics.byCustomer.map((item) => ({ ...item, shortName: shortLabel(item.name, 13) }));
  const statusData = metrics.statusCounts.map((item) => ({
    ...item,
    color: STATUS_COLORS[item.name] ?? CHART.pale,
  }));

  return (
    <div className="space-y-4">
      <KpiStrip
        items={[
          {
            label: 'Total surat jalan',
            value: formatNumber(metrics.totalDocuments),
            note: `${formatNumber(metrics.totalRows)} baris pengiriman`,
          },
          {
            label: 'Kuantitas terkirim',
            value: formatNumber(metrics.totalQty),
            note: 'Akumulasi qty semua baris',
          },
          {
            label: 'Rasio pengiriman sukses',
            value: formatPercent(metrics.successRate),
            note: `${formatNumber(metrics.deliveredCount)} dokumen terkirim`,
            tone: metrics.successRate < 80 ? 'negative' : 'default',
          },
        ]}
      />

      <div className="grid items-start gap-4 lg:grid-cols-[minmax(0,1fr)_320px]">
        <Card
          title="Volume pengiriman per pelanggan"
          subtitle="Kuantitas barang — 5 pelanggan teratas"
        >
          {metrics.byCustomer.length === 0 ? (
            <p className="py-16 text-center text-[13px] text-muted">Belum ada data pelanggan pada laporan ini.</p>
          ) : (
            <div className="h-[260px] w-full">
              <ResponsiveContainer width="100%" height="100%">
                <BarChart data={customerData} margin={{ top: 8, right: 8, left: 0, bottom: 0 }}>
                  <CartesianGrid vertical={false} stroke={CHART.grid} strokeDasharray="3 3" />
                  <XAxis dataKey="shortName" axisLine={{ stroke: CHART.ink }} tickLine={false} tick={axisTick} interval={0} height={32} />
                  <YAxis axisLine={false} tickLine={false} tick={axisTick} tickFormatter={(value: number) => formatNumber(value)} width={48} />
                  <Tooltip cursor={{ fill: '#f6f6f6' }} contentStyle={tooltipStyle} formatter={(value) => [formatNumber(Number(value)), 'Qty']} />
                  <Bar dataKey="value" fill={CHART.blue} maxBarSize={48} radius={[4, 4, 0, 0]} />
                </BarChart>
              </ResponsiveContainer>
            </div>
          )}
        </Card>

        <Card title="Status pengiriman" subtitle="Proporsi dokumen per status">
          {statusData.length === 0 ? (
            <p className="py-16 text-center text-[13px] text-muted">Belum ada status pengiriman yang terbaca.</p>
          ) : (
            <>
              <div className="h-[188px] w-full">
                <ResponsiveContainer width="100%" height="100%">
                  <PieChart>
                    <Pie data={statusData} dataKey="value" nameKey="name" innerRadius={56} outerRadius={76} stroke="#ffffff" strokeWidth={2} paddingAngle={1}>
                      {statusData.map((item) => (
                        <Cell key={item.name} fill={item.color} />
                      ))}
                    </Pie>
                    <Tooltip contentStyle={tooltipStyle} formatter={(value) => [formatNumber(Number(value)), 'Dokumen']} />
                  </PieChart>
                </ResponsiveContainer>
              </div>
              <ChartLegend
                items={statusData.map((item) => ({
                  label: item.name,
                  value: formatNumber(item.value),
                  color: item.color,
                }))}
              />
            </>
          )}
        </Card>
      </div>
    </div>
  );
}
