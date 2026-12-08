import { useMemo } from 'react';
import { calculateMetrics } from '../lib/analytics';
import type { NormalizedRow, ReportCategory, ReportMetrics, ReportRecord } from '../types/report.types';

/** Prefer cached metrics from Supabase; recompute from rows when the cache is absent. */
export function useReportMetrics(
  report: ReportRecord | undefined,
  fallbackCategory?: ReportCategory,
): ReportMetrics | null {
  return useMemo(() => {
    if (!report) return null;
    if (report.summary_metrics?.category) return report.summary_metrics;
    if (!report.rows) return null;
    return calculateMetrics(fallbackCategory ?? report.category, report.rows as NormalizedRow[]);
  }, [report, fallbackCategory]);
}
