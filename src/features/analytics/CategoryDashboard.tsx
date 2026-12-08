import type { ReportMetrics } from '../../types/report.types';
import { InvoiceDashboard } from './InvoiceDashboard';
import { KeuanganDashboard } from './KeuanganDashboard';
import { OmzetDashboard } from './OmzetDashboard';
import { SuratJalanDashboard } from './SuratJalanDashboard';

export function CategoryDashboard({ metrics }: { metrics: ReportMetrics }) {
  switch (metrics.category) {
    case 'SURAT_JALAN':
      return <SuratJalanDashboard metrics={metrics} />;
    case 'OMZET':
      return <OmzetDashboard metrics={metrics} />;
    case 'INVOICE':
      return <InvoiceDashboard metrics={metrics} />;
    case 'KEUANGAN':
      return <KeuanganDashboard metrics={metrics} />;
  }
}
