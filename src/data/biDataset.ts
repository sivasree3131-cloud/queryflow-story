import type { BiOrderRow } from '../types/story';

function createSeededRng(seed: number): () => number {
  let state = seed >>> 0;
  return () => {
    state = (Math.imul(1664525, state) + 1013904223) >>> 0;
    return state / 4294967296;
  };
}

const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const;

const MONTHLY_ORDER_TARGETS = [64, 70, 82, 78, 88, 92, 102, 108, 118, 126, 134, 138]; // Sum = 1,200

const CATEGORY_SPECS: Array<{
  category: BiOrderRow['category'];
  unitPrice: number;
  unitCost: number;
}> = [
  { category: 'Cloud Suite', unitPrice: 1450, unitCost: 465 },
  { category: 'Displays', unitPrice: 540, unitCost: 342 },
  { category: 'Audio', unitPrice: 220, unitCost: 118 },
  { category: 'Peripherals', unitPrice: 145, unitCost: 72 },
  { category: 'Accessories', unitPrice: 68, unitCost: 29 },
];

function generateOrdersFy25(): BiOrderRow[] {
  const rng = createSeededRng(20250401);
  const rows: BiOrderRow[] = [];
  let seq = 10001;

  for (let mIdx = 0; mIdx < 12; mIdx++) {
    const monthNum = mIdx + 1;
    const monthStr = `2025-${String(monthNum).padStart(2, '0')}`;
    const monthLabel = MONTH_LABELS[mIdx];
    const quarter: BiOrderRow['quarter'] =
      monthNum <= 3 ? 'Q1' : monthNum <= 6 ? 'Q2' : monthNum <= 9 ? 'Q3' : 'Q4';
    const half: BiOrderRow['half'] = monthNum <= 6 ? 'H1' : 'H2';
    const count = MONTHLY_ORDER_TARGETS[mIdx];
    const isH2 = half === 'H2';
    const isQ4 = quarter === 'Q4';

    for (let j = 0; j < count; j++) {
      // Region distribution with H2 APAC acceleration
      const rRoll = rng();
      let region: BiOrderRow['region'];
      if (rRoll < (isH2 ? 0.40 : 0.44)) {
        region = 'North America';
      } else if (rRoll < (isH2 ? 0.70 : 0.65)) {
        region = 'Asia Pacific';
      } else if (rRoll < 0.90) {
        region = 'Europe';
      } else {
        region = 'Latin America';
      }

      // Segment shift: Enterprise share increases in H2
      const sRoll = rng();
      let segment: BiOrderRow['segment'];
      if (sRoll < (isH2 ? 0.27 : 0.17)) {
        segment = 'Enterprise';
      } else if (sRoll < (isH2 ? 0.52 : 0.42)) {
        segment = 'Mid-Market';
      } else if (sRoll < 0.78) {
        segment = 'SMB';
      } else {
        segment = 'Direct Consumer';
      }

      // Category propensity by segment
      const cRoll = rng();
      let catSpec = CATEGORY_SPECS[4];
      if (segment === 'Enterprise') {
        catSpec =
          cRoll < 0.58
            ? CATEGORY_SPECS[0]
            : cRoll < 0.82
              ? CATEGORY_SPECS[1]
              : CATEGORY_SPECS[2];
      } else if (segment === 'Mid-Market') {
        catSpec =
          cRoll < 0.34
            ? CATEGORY_SPECS[0]
            : cRoll < 0.62
              ? CATEGORY_SPECS[1]
              : cRoll < 0.84
                ? CATEGORY_SPECS[2]
                : CATEGORY_SPECS[3];
      } else if (segment === 'SMB') {
        catSpec =
          cRoll < 0.18
            ? CATEGORY_SPECS[0]
            : cRoll < 0.42
              ? CATEGORY_SPECS[1]
              : cRoll < 0.72
                ? CATEGORY_SPECS[2]
                : CATEGORY_SPECS[3];
      } else {
        catSpec =
          cRoll < 0.22
            ? CATEGORY_SPECS[2]
            : cRoll < 0.58
              ? CATEGORY_SPECS[3]
              : CATEGORY_SPECS[4];
      }

      const channel: BiOrderRow['channel'] =
        segment === 'Enterprise'
          ? rng() < 0.74
            ? 'Direct Sales'
            : 'Partner Channel'
          : segment === 'Mid-Market'
            ? rng() < 0.52
              ? 'Direct Sales'
              : 'Partner Channel'
            : rng() < 0.78
              ? 'Self-Serve Web'
              : 'Partner Channel';

      const quantity =
        segment === 'Enterprise'
          ? 2 + Math.floor(rng() * 5)
          : segment === 'Mid-Market'
            ? 1 + Math.floor(rng() * 4)
            : segment === 'SMB'
              ? 1 + Math.floor(rng() * 3)
              : 1 + (rng() < 0.28 ? 1 : 0);

      // Promo discounting intensifies in Q3/Q4 for SMB, Direct Consumer, Europe, LatAm
      const dRoll = rng();
      let discountPct = 0;
      const heavyPromoWeight =
        (isQ4 ? 0.18 : isH2 ? 0.10 : 0.04) +
        (segment === 'SMB' || segment === 'Direct Consumer' ? 0.14 : 0) +
        (region === 'Europe' || region === 'Latin America' ? 0.07 : 0);

      if (dRoll < heavyPromoWeight) {
        discountPct = 18 + Math.floor(rng() * 11); // 18%..28% (The >15% cliff)
      } else if (dRoll < heavyPromoWeight + 0.22) {
        discountPct = 11 + Math.floor(rng() * 5); // 11%..15%
      } else if (dRoll < heavyPromoWeight + 0.48) {
        discountPct = 5 + Math.floor(rng() * 6); // 5%..10%
      }

      const grossRevenue = Number((catSpec.unitPrice * quantity).toFixed(2));
      const netRevenue = Number((grossRevenue * (1 - discountPct / 100)).toFixed(2));
      const cogs = Number((catSpec.unitCost * quantity).toFixed(2));
      const grossMargin = Number((netRevenue - cogs).toFixed(2));

      // Dispatch SLA days: Q4 congestion creates >4 day delays
      const slaRoll = rng();
      let dispatchDays: number;
      if (isQ4 && (region === 'Europe' || region === 'Asia Pacific') && slaRoll < 0.28) {
        dispatchDays = 5 + Math.floor(rng() * 4); // 5..8 days
      } else if (slaRoll < 0.64) {
        dispatchDays = 1 + Math.floor(rng() * 2); // 1..2 days
      } else if (slaRoll < 0.89) {
        dispatchDays = 3 + Math.floor(rng() * 2); // 3..4 days
      } else {
        dispatchDays = 5 + Math.floor(rng() * 3); // 5..7 days
      }

      const refundProbability =
        dispatchDays <= 2 ? 0.015 : dispatchDays <= 4 ? 0.038 : 0.094;
      const refunded = rng() < refundProbability;

      const day = String(1 + Math.floor(rng() * 28)).padStart(2, '0');
      rows.push({
        order_id: `ORD-${seq++}`,
        order_date: `${monthStr}-${day}`,
        month: monthStr,
        month_label: monthLabel,
        quarter,
        half,
        region,
        segment,
        category: catSpec.category,
        channel,
        quantity,
        gross_revenue: grossRevenue,
        discount_pct: discountPct,
        net_revenue: netRevenue,
        cogs,
        gross_margin: grossMargin,
        dispatch_days: dispatchDays,
        refunded,
      });
    }
  }

  return rows;
}

export const ORDERS_FY25: BiOrderRow[] = generateOrdersFy25();

export interface MonthlyMetric {
  month: string;
  monthLabel: string;
  orders: number;
  netRevenue: number;
  grossMargin: number;
  marginPct: number;
}

export interface RegionalMetric {
  region: BiOrderRow['region'];
  orders: number;
  h1Revenue: number;
  h2Revenue: number;
  totalRevenue: number;
  h2LiftPct: number;
  marginPct: number;
  refundRatePct: number;
}

export interface SegmentMetric {
  segment: BiOrderRow['segment'];
  orders: number;
  netRevenue: number;
  sharePct: number;
  aov: number;
  marginPct: number;
  h1SharePct: number;
  h2SharePct: number;
}

export interface DiscountTierMetric {
  tier: string;
  orders: number;
  sharePct: number;
  netRevenue: number;
  grossMargin: number;
  marginPct: number;
  avgDiscountPct: number;
}

export interface CategoryMetric {
  category: BiOrderRow['category'];
  orders: number;
  netRevenue: number;
  grossMargin: number;
  marginPct: number;
  units: number;
}

export interface SlaMetric {
  bucket: string;
  orders: number;
  refundedOrders: number;
  refundRatePct: number;
  avgRevenue: number;
  marginAtRisk: number;
}

export interface DatasetAnalyticsSummary {
  totalOrders: number;
  totalNetRevenue: number;
  totalGrossRevenue: number;
  totalGrossMargin: number;
  overallMarginPct: number;
  overallAov: number;
  h1Revenue: number;
  h2Revenue: number;
  h2GrowthPct: number;
  overallRefundRatePct: number;
  monthly: MonthlyMetric[];
  regional: RegionalMetric[];
  segments: SegmentMetric[];
  discountTiers: DiscountTierMetric[];
  categories: CategoryMetric[];
  slaBuckets: SlaMetric[];
  over15DiscountOrderPct: number;
  over15MarginPct: number;
  zeroDiscountMarginPct: number;
}

function computeSummary(rows: BiOrderRow[]): DatasetAnalyticsSummary {
  const totalOrders = rows.length;
  const totalNetRevenue = rows.reduce((s, r) => s + r.net_revenue, 0);
  const totalGrossRevenue = rows.reduce((s, r) => s + r.gross_revenue, 0);
  const totalGrossMargin = rows.reduce((s, r) => s + r.gross_margin, 0);
  const overallMarginPct = (totalGrossMargin / totalNetRevenue) * 100;
  const overallAov = totalNetRevenue / totalOrders;

  const h1Rows = rows.filter((r) => r.half === 'H1');
  const h2Rows = rows.filter((r) => r.half === 'H2');
  const h1Revenue = h1Rows.reduce((s, r) => s + r.net_revenue, 0);
  const h2Revenue = h2Rows.reduce((s, r) => s + r.net_revenue, 0);
  const h2GrowthPct = ((h2Revenue - h1Revenue) / h1Revenue) * 100;
  const refundedCount = rows.filter((r) => r.refunded).length;
  const overallRefundRatePct = (refundedCount / totalOrders) * 100;

  // Monthly
  const monthly: MonthlyMetric[] = MONTH_LABELS.map((label, idx) => {
    const mStr = `2025-${String(idx + 1).padStart(2, '0')}`;
    const slice = rows.filter((r) => r.month === mStr);
    const rev = slice.reduce((s, r) => s + r.net_revenue, 0);
    const margin = slice.reduce((s, r) => s + r.gross_margin, 0);
    return {
      month: mStr,
      monthLabel: label,
      orders: slice.length,
      netRevenue: Math.round(rev),
      grossMargin: Math.round(margin),
      marginPct: Number(((margin / Math.max(rev, 1)) * 100).toFixed(1)),
    };
  });

  // Regional
  const regionNames: BiOrderRow['region'][] = [
    'North America',
    'Asia Pacific',
    'Europe',
    'Latin America',
  ];
  const regional: RegionalMetric[] = regionNames
    .map((region) => {
      const slice = rows.filter((r) => r.region === region);
      const h1 = slice.filter((r) => r.half === 'H1').reduce((s, r) => s + r.net_revenue, 0);
      const h2 = slice.filter((r) => r.half === 'H2').reduce((s, r) => s + r.net_revenue, 0);
      const total = h1 + h2;
      const margin = slice.reduce((s, r) => s + r.gross_margin, 0);
      const refunds = slice.filter((r) => r.refunded).length;
      return {
        region,
        orders: slice.length,
        h1Revenue: Math.round(h1),
        h2Revenue: Math.round(h2),
        totalRevenue: Math.round(total),
        h2LiftPct: Number((((h2 - h1) / Math.max(h1, 1)) * 100).toFixed(1)),
        marginPct: Number(((margin / Math.max(total, 1)) * 100).toFixed(1)),
        refundRatePct: Number(((refunds / Math.max(slice.length, 1)) * 100).toFixed(1)),
      };
    })
    .sort((a, b) => b.totalRevenue - a.totalRevenue);

  // Segments
  const segmentNames: BiOrderRow['segment'][] = [
    'Enterprise',
    'Mid-Market',
    'SMB',
    'Direct Consumer',
  ];
  const segments: SegmentMetric[] = segmentNames.map((segment) => {
    const slice = rows.filter((r) => r.segment === segment);
    const rev = slice.reduce((s, r) => s + r.net_revenue, 0);
    const margin = slice.reduce((s, r) => s + r.gross_margin, 0);
    const h1SegRev = slice.filter((r) => r.half === 'H1').reduce((s, r) => s + r.net_revenue, 0);
    const h2SegRev = slice.filter((r) => r.half === 'H2').reduce((s, r) => s + r.net_revenue, 0);
    return {
      segment,
      orders: slice.length,
      netRevenue: Math.round(rev),
      sharePct: Number(((rev / totalNetRevenue) * 100).toFixed(1)),
      aov: Math.round(rev / Math.max(slice.length, 1)),
      marginPct: Number(((margin / Math.max(rev, 1)) * 100).toFixed(1)),
      h1SharePct: Number(((h1SegRev / h1Revenue) * 100).toFixed(1)),
      h2SharePct: Number(((h2SegRev / h2Revenue) * 100).toFixed(1)),
    };
  });

  // Discount tiers
  const tierDefs: Array<{ tier: string; match: (d: number) => boolean }> = [
    { tier: '0% (List Price)', match: (d) => d === 0 },
    { tier: '1–10% Standard', match: (d) => d >= 1 && d <= 10 },
    { tier: '11–15% Approved', match: (d) => d >= 11 && d <= 15 },
    { tier: '16%+ Deep Promo', match: (d) => d >= 16 },
  ];
  const discountTiers: DiscountTierMetric[] = tierDefs.map((def) => {
    const slice = rows.filter((r) => def.match(r.discount_pct));
    const rev = slice.reduce((s, r) => s + r.net_revenue, 0);
    const margin = slice.reduce((s, r) => s + r.gross_margin, 0);
    const avgDisc = slice.reduce((s, r) => s + r.discount_pct, 0) / Math.max(slice.length, 1);
    return {
      tier: def.tier,
      orders: slice.length,
      sharePct: Number(((slice.length / totalOrders) * 100).toFixed(1)),
      netRevenue: Math.round(rev),
      grossMargin: Math.round(margin),
      marginPct: Number(((margin / Math.max(rev, 1)) * 100).toFixed(1)),
      avgDiscountPct: Number(avgDisc.toFixed(1)),
    };
  });

  // Categories
  const categories: CategoryMetric[] = CATEGORY_SPECS.map((spec) => {
    const slice = rows.filter((r) => r.category === spec.category);
    const rev = slice.reduce((s, r) => s + r.net_revenue, 0);
    const margin = slice.reduce((s, r) => s + r.gross_margin, 0);
    const units = slice.reduce((s, r) => s + r.quantity, 0);
    return {
      category: spec.category,
      orders: slice.length,
      netRevenue: Math.round(rev),
      grossMargin: Math.round(margin),
      marginPct: Number(((margin / Math.max(rev, 1)) * 100).toFixed(1)),
      units,
    };
  }).sort((a, b) => b.netRevenue - a.netRevenue);

  // SLA buckets
  const slaDefs: Array<{ bucket: string; match: (d: number) => boolean }> = [
    { bucket: '1–2 Days (Fast SLA)', match: (d) => d <= 2 },
    { bucket: '3–4 Days (Standard)', match: (d) => d >= 3 && d <= 4 },
    { bucket: '5+ Days (Breached)', match: (d) => d >= 5 },
  ];
  const slaBuckets: SlaMetric[] = slaDefs.map((def) => {
    const slice = rows.filter((r) => def.match(r.dispatch_days));
    const refunded = slice.filter((r) => r.refunded);
    const rev = slice.reduce((s, r) => s + r.net_revenue, 0);
    const riskRev = refunded.reduce((s, r) => s + r.net_revenue, 0);
    return {
      bucket: def.bucket,
      orders: slice.length,
      refundedOrders: refunded.length,
      refundRatePct: Number(((refunded.length / Math.max(slice.length, 1)) * 100).toFixed(1)),
      avgRevenue: Math.round(rev / Math.max(slice.length, 1)),
      marginAtRisk: Math.round(riskRev),
    };
  });

  return {
    totalOrders,
    totalNetRevenue: Math.round(totalNetRevenue),
    totalGrossRevenue: Math.round(totalGrossRevenue),
    totalGrossMargin: Math.round(totalGrossMargin),
    overallMarginPct: Number(overallMarginPct.toFixed(1)),
    overallAov: Math.round(overallAov),
    h1Revenue: Math.round(h1Revenue),
    h2Revenue: Math.round(h2Revenue),
    h2GrowthPct: Number(h2GrowthPct.toFixed(1)),
    overallRefundRatePct: Number(overallRefundRatePct.toFixed(1)),
    monthly,
    regional,
    segments,
    discountTiers,
    categories,
    slaBuckets,
    over15DiscountOrderPct: discountTiers[3].sharePct,
    over15MarginPct: discountTiers[3].marginPct,
    zeroDiscountMarginPct: discountTiers[0].marginPct,
  };
}

export const BI_SUMMARY: DatasetAnalyticsSummary = computeSummary(ORDERS_FY25);
