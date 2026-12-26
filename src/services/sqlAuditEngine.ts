import type { BiOrderRow, SqlAuditPresetFilter } from '../types/story';
import { ORDERS_FY25 } from '../data/biDataset';

export interface LiveAuditResult {
  matchedRows: number;
  totalNetRevenue: number;
  avgOrderValue: number;
  marginPct: number;
  refundRatePct: number;
  elapsedMs: number;
  sampleRows: BiOrderRow[];
}

export function executeSqlAuditFilter(filter?: SqlAuditPresetFilter): LiveAuditResult {
  const start = performance.now();

  const filtered = ORDERS_FY25.filter((row) => {
    if (filter?.region && row.region !== filter.region) return false;
    if (filter?.segment && row.segment !== filter.segment) return false;
    if (typeof filter?.minDiscount === 'number' && row.discount_pct < filter.minDiscount) return false;
    return true;
  });

  const matchedRows = filtered.length;
  const totalNetRevenue = filtered.reduce((sum, row) => sum + row.net_revenue, 0);
  const totalGrossMargin = filtered.reduce((sum, row) => sum + row.gross_margin, 0);
  const refundedCount = filtered.filter((row) => row.refunded).length;

  const avgOrderValue = matchedRows > 0 ? totalNetRevenue / matchedRows : 0;
  const marginPct = totalNetRevenue > 0 ? (totalGrossMargin / totalNetRevenue) * 100 : 0;
  const refundRatePct = matchedRows > 0 ? (refundedCount / matchedRows) * 100 : 0;

  // Return top 8 highest-value representative audit records
  const sampleRows = [...filtered]
    .sort((a, b) => b.net_revenue - a.net_revenue)
    .slice(0, 8);

  const elapsedMs = Number(Math.max(0.4, performance.now() - start).toFixed(1));

  return {
    matchedRows,
    totalNetRevenue: Math.round(totalNetRevenue),
    avgOrderValue: Math.round(avgOrderValue),
    marginPct: Number(marginPct.toFixed(1)),
    refundRatePct: Number(refundRatePct.toFixed(1)),
    elapsedMs,
    sampleRows,
  };
}
