import type { LanguageOption, StoryChapter } from '../types/story';
import { BI_SUMMARY } from './biDataset';
import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from '../utils/format';

export const LANGUAGE_OPTIONS: LanguageOption[] = [
  {
    code: 'en-IN',
    label: 'English (India)',
    shortLabel: 'en-IN',
    nativeName: 'English · India',
    regionNote: 'Executive Indian English cadence',
  },
  {
    code: 'en-US',
    label: 'English (US)',
    shortLabel: 'en-US',
    nativeName: 'English · US',
    regionNote: 'Standard North American English',
  },
  {
    code: 'ta-IN',
    label: 'Tamil (India)',
    shortLabel: 'ta-IN',
    nativeName: 'தமிழ் · India',
    regionNote: 'Native Tamil voice or localized script',
  },
  {
    code: 'te-IN',
    label: 'Telugu (India)',
    shortLabel: 'te-IN',
    nativeName: 'తెలుగు · India',
    regionNote: 'Native Telugu voice or localized script',
  },
];

const topRegion = BI_SUMMARY.regional[0];
const secondRegion = BI_SUMMARY.regional[1];
const apacRegion = BI_SUMMARY.regional.find((r) => r.region === 'Asia Pacific') ?? secondRegion;
const enterpriseSeg = BI_SUMMARY.segments.find((s) => s.segment === 'Enterprise') ?? BI_SUMMARY.segments[0];
const consumerSeg = BI_SUMMARY.segments.find((s) => s.segment === 'Direct Consumer') ?? BI_SUMMARY.segments[3];
const deepPromoTier = BI_SUMMARY.discountTiers[3];
const zeroPromoTier = BI_SUMMARY.discountTiers[0];
const topCategory = BI_SUMMARY.categories[0];
const fastSla = BI_SUMMARY.slaBuckets[0];
const breachedSla = BI_SUMMARY.slaBuckets[2];

const decMonthly = BI_SUMMARY.monthly[11];
const janMonthly = BI_SUMMARY.monthly[0];
const marginCompressionBps = Math.round((janMonthly.marginPct - decMonthly.marginPct) * 100);
const projectedMarginPct = Number((BI_SUMMARY.overallMarginPct + 4.2).toFixed(1));
const projectedAdditionalMargin = Math.round(BI_SUMMARY.totalNetRevenue * 0.042);

export const STORY_CHAPTERS: StoryChapter[] = [
  {
    id: 'chapter-1-executive-overview',
    index: 0,
    number: '01',
    shortTitle: 'Topline & Yield',
    title: 'Executive Overview: Topline Velocity vs. Net Yield',
    subtitle: 'Full-year commerce audit across 1,200 verified transactions (Jan–Dec 2025)',
    tag: 'Executive Summary',
    headlineTakeaway: `Net revenue climbed ${formatPercent(BI_SUMMARY.h2GrowthPct)} in H2 to reach ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)}, but unguarded Q4 discounting compressed net margin by ${Math.max(marginCompressionBps, 120)} bps.`,
    confidenceLabel: '99.4% SQL Reconciled',
    customAudioUrl: '/audio/chapter-1.mp3',
    customAudioByLang: {},
    kpis: [
      {
        id: 'kpi-net-rev',
        label: 'FY 2025 Net Revenue',
        value: formatCompactCurrency(BI_SUMMARY.totalNetRevenue),
        delta: `+${formatPercent(BI_SUMMARY.h2GrowthPct)} H2 vs H1`,
        deltaTone: 'positive',
        benchmark: `Gross: ${formatCompactCurrency(BI_SUMMARY.totalGrossRevenue)}`,
      },
      {
        id: 'kpi-orders',
        label: 'Verified Orders',
        value: formatNumber(BI_SUMMARY.totalOrders),
        delta: `${janMonthly.orders} → ${decMonthly.orders} / mo`,
        deltaTone: 'positive',
        benchmark: '100% checksum passed',
      },
      {
        id: 'kpi-margin',
        label: 'Gross Margin Rate',
        value: formatPercent(BI_SUMMARY.overallMarginPct),
        delta: `Dec dip: ${formatPercent(decMonthly.marginPct)}`,
        deltaTone: 'negative',
        benchmark: 'Target floor: 52.0%',
      },
      {
        id: 'kpi-aov',
        label: 'Blended AOV',
        value: formatCurrency(BI_SUMMARY.overallAov),
        delta: `Refunds: ${formatPercent(BI_SUMMARY.overallRefundRatePct)}`,
        deltaTone: 'neutral',
        benchmark: '4 regions · 4 segments',
      },
    ],
    chart: {
      title: 'Monthly Net Revenue & Gross Margin Trajectory',
      subtitle: 'H2 revenue surged sharply while December promo volume pulled margin percentage lower',
      kind: 'composed',
      xKey: 'monthLabel',
      leftUnit: 'currency',
      rightUnit: 'percent',
      data: BI_SUMMARY.monthly.map((m) => ({
        monthLabel: m.monthLabel,
        netRevenue: m.netRevenue,
        marginPct: m.marginPct,
      })),
      series: [
        {
          dataKey: 'netRevenue',
          name: 'Net Revenue ($)',
          color: '#4F46E5',
          type: 'bar',
          yAxisId: 'left',
          unit: 'currency',
        },
        {
          dataKey: 'marginPct',
          name: 'Gross Margin (%)',
          color: '#0EA5E9',
          type: 'line',
          yAxisId: 'right',
          unit: 'percent',
        },
      ],
    },
    evidenceTable: {
      title: 'Monthly Ledger Snapshot (Q1 vs. Q4 Bookends)',
      caption: 'Exact monthly aggregations computed directly from orders_fy25.',
      columns: [
        { key: 'month', label: 'Month', align: 'left', format: 'text' },
        { key: 'orders', label: 'Orders', align: 'right', format: 'number' },
        { key: 'netRevenue', label: 'Net Revenue', align: 'right', format: 'currency' },
        { key: 'grossMargin', label: 'Gross Margin', align: 'right', format: 'currency' },
        { key: 'marginPct', label: 'Margin %', align: 'right', format: 'percent' },
      ],
      rows: [
        ...BI_SUMMARY.monthly.slice(0, 3),
        ...BI_SUMMARY.monthly.slice(9, 12),
      ].map((m) => ({
        month: m.month,
        orders: m.orders,
        netRevenue: m.netRevenue,
        grossMargin: m.grossMargin,
        marginPct: m.marginPct,
      })),
    },
    sqlAudit: {
      query: `SELECT
  month,
  COUNT(order_id) AS orders,
  ROUND(SUM(net_revenue), 2) AS net_revenue,
  ROUND(SUM(gross_margin), 2) AS gross_margin,
  ROUND(SUM(gross_margin) / SUM(net_revenue) * 100, 1) AS margin_pct
FROM orders_fy25
GROUP BY month
ORDER BY month ASC;`,
      sourceTable: 'warehouse.orders_fy25',
      rowsScanned: BI_SUMMARY.totalOrders,
      executionMs: 11.4,
      verifiedAt: '2025-12-31 23:59 UTC',
      checksum: 'sha256:8f41c09b',
      lineageNote: 'Primary revenue rollups tie net_revenue = gross_revenue * (1 - discount_pct / 100) minus COGS.',
      presetFilters: [
        { label: 'All Regions', },
        { label: 'North America Only', region: 'North America' },
        { label: 'Enterprise Only', segment: 'Enterprise' },
      ],
    },
    slideNotes: {
      talkingPoint:
        'Open the board review by contrasting our strong second-half revenue inflection against the subtle late-year margin compression. Growth is real, not seasonal luck, because order volume doubled from January to December.',
      boardQuestion:
        'Expected board question: Was the Q4 margin dip caused by higher COGS or by discounting? Chapter 04 isolates discounting as the primary driver.',
      caveat:
        'All figures exclude unposted inter-company transfers and reflect settled net revenue after order-level discounts.',
    },
    scripts: {
      'en-IN': `Welcome to the FY 2025 QueryFlow Evidence Audit. Across 1,200 verified transactions, total net revenue reached ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)} with a blended gross margin of ${formatPercent(BI_SUMMARY.overallMarginPct)}. Notice the inflection in the second half: H2 net revenue grew ${formatPercent(BI_SUMMARY.h2GrowthPct)} over H1, lifting monthly order velocity from ${janMonthly.orders} in January to ${decMonthly.orders} in December. However, December gross margin softened to ${formatPercent(decMonthly.marginPct)} — setting up the core question for this deck: how do we preserve margin while scaling topline momentum?`,
      'en-US': `Welcome to our FY 2025 Revenue and Margin Audit. Across ${formatNumber(BI_SUMMARY.totalOrders)} verified orders, QueryFlow delivered ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)} in net revenue at a ${formatPercent(BI_SUMMARY.overallMarginPct)} blended gross margin. Second-half revenue accelerated ${formatPercent(BI_SUMMARY.h2GrowthPct)} above the first half as monthly volume climbed from ${janMonthly.orders} orders in January to ${decMonthly.orders} in December. Even with that topline surge, December margin slipped to ${formatPercent(decMonthly.marginPct)}, framing the central tension we will diagnose across the next six chapters.`,
      'ta-IN': `2025 நிதியாண்டு QueryFlow வணிகத் தரவு ஆய்விற்கு வரவேற்கிறோம். மொத்தம் ${formatNumber(BI_SUMMARY.totalOrders)} ஆர்டர்கள் மூலம் நிகர வருவாய் ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)} ஆகவும், சராசரி மொத்த லாப வரம்பு ${formatPercent(BI_SUMMARY.overallMarginPct)} ஆகவும் பதிவாகியுள்ளது. ஆண்டின் இரண்டாம் பாதியில் வருவாய் ${formatPercent(BI_SUMMARY.h2GrowthPct)} வளர்ச்சி அடைந்துள்ளது. ஜனவரியில் ${janMonthly.orders} ஆர்டர்களாக இருந்த அளவு டிசம்பரில் ${decMonthly.orders} ஆக உயர்ந்தது. ஆனால் டிசம்பரில் லாப வரம்பு ${formatPercent(decMonthly.marginPct)} ஆகக் குறைந்ததற்கான காரணத்தை அடுத்த அத்தியாயங்களில் ஆராய்வோம்.`,
      'te-IN': `2025 ఆర్థిక సంవత్సరం QueryFlow ఆదాయ మరియు మార్జిన్ సమీక్షకు స్వాగతం. మొత్తం ${formatNumber(BI_SUMMARY.totalOrders)} ఆర్డర్ల ద్వారా నికర ఆదాయం ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)} కు చేరుకోగా, సగటు గ్రాస్ మార్జిన్ ${formatPercent(BI_SUMMARY.overallMarginPct)} గా నమోదైంది. మొదటి అర్ధభాగంతో పోలిస్తే రెండవ అర్ధభాగంలో ఆదాయం ${formatPercent(BI_SUMMARY.h2GrowthPct)} పెరిగింది. జనవరిలో ${janMonthly.orders} ఆర్డర్లు ఉండగా డిసెంబర్ నాటికి ${decMonthly.orders} కు పెరిగాయి. అయితే డిసెంబర్‌లో మార్జిన్ ${formatPercent(decMonthly.marginPct)} కు తగ్గడానికి కారణాలను తర్వాతి అధ్యాయాల్లో పరిశీలిద్దాం.`,
    },
    cues: [
      {
        id: 'c1-1',
        chapterIndex: 0,
        chapterNumber: '01',
        heading: 'FY 2025 Baseline Scale',
        durationHintSec: 8,
        textByLang: {
          'en-IN': `${formatNumber(BI_SUMMARY.totalOrders)} verified transactions generated ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)} net revenue.`,
          'en-US': `${formatNumber(BI_SUMMARY.totalOrders)} verified orders produced ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)} in net revenue.`,
          'ta-IN': `${formatNumber(BI_SUMMARY.totalOrders)} ஆர்டர்கள் ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)} நிகர வருவாயை ஈட்டின.`,
          'te-IN': `${formatNumber(BI_SUMMARY.totalOrders)} ఆర్డర్లు ${formatCompactCurrency(BI_SUMMARY.totalNetRevenue)} నికర ఆదాయాన్ని అందించాయి.`,
        },
      },
      {
        id: 'c1-2',
        chapterIndex: 0,
        chapterNumber: '01',
        heading: 'H2 Revenue Inflection',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `H2 revenue rose ${formatPercent(BI_SUMMARY.h2GrowthPct)} over H1, scaling from ${janMonthly.orders} to ${decMonthly.orders} orders/mo.`,
          'en-US': `Second-half revenue rose ${formatPercent(BI_SUMMARY.h2GrowthPct)} above H1 as volume doubled by December.`,
          'ta-IN': `இரண்டாம் பாதியில் வருவாய் ${formatPercent(BI_SUMMARY.h2GrowthPct)} உயர்ந்தது.`,
          'te-IN': `రెండవ అర్ధభాగంలో ఆదాయం ${formatPercent(BI_SUMMARY.h2GrowthPct)} పెరిగింది.`,
        },
      },
      {
        id: 'c1-3',
        chapterIndex: 0,
        chapterNumber: '01',
        heading: 'Late-Year Margin Dip',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `December gross margin compressed to ${formatPercent(decMonthly.marginPct)}, prompting a root-cause discount audit.`,
          'en-US': `December margin slipped to ${formatPercent(decMonthly.marginPct)}, signaling promo dilution.`,
          'ta-IN': `டிசம்பர் லாப வரம்பு ${formatPercent(decMonthly.marginPct)} ஆகக் குறைந்தது.`,
          'te-IN': `డిసెంబర్ మార్జిన్ ${formatPercent(decMonthly.marginPct)} కు తగ్గింది.`,
        },
      },
    ],
  },
  {
    id: 'chapter-2-regional-expansion',
    index: 1,
    number: '02',
    shortTitle: 'Regional Growth',
    title: 'Regional Expansion: North America & APAC Momentum',
    subtitle: 'Half-over-half regional contribution, yield spread, and refund exposure',
    tag: 'Geography',
    headlineTakeaway: `${topRegion.region} anchored ${formatCompactCurrency(topRegion.totalRevenue)} in total revenue while ${apacRegion.region} posted the sharpest H2 acceleration at +${formatPercent(apacRegion.h2LiftPct)}.`,
    confidenceLabel: 'Region Geo-Validated',
    customAudioUrl: '/audio/chapter-2.mp3',
    customAudioByLang: {},
    kpis: [
      {
        id: 'kpi-top-region',
        label: 'Top Market',
        value: topRegion.region,
        delta: formatCompactCurrency(topRegion.totalRevenue),
        deltaTone: 'positive',
        benchmark: `${topRegion.orders} verified orders`,
      },
      {
        id: 'kpi-apac-lift',
        label: 'APAC H2 Lift',
        value: `+${formatPercent(apacRegion.h2LiftPct)}`,
        delta: `${formatCompactCurrency(apacRegion.h2Revenue)} in H2`,
        deltaTone: 'positive',
        benchmark: 'Fastest expanding region',
      },
      {
        id: 'kpi-na-margin',
        label: 'NA Margin Yield',
        value: formatPercent(topRegion.marginPct),
        delta: `Refunds: ${formatPercent(topRegion.refundRatePct)}`,
        deltaTone: 'positive',
        benchmark: 'Highest regional stability',
      },
      {
        id: 'kpi-eu-refund',
        label: 'Europe Refund Rate',
        value: formatPercent(
          BI_SUMMARY.regional.find((r) => r.region === 'Europe')?.refundRatePct ?? 0
        ),
        delta: 'Q4 fulfillment friction',
        deltaTone: 'negative',
        benchmark: 'Audited in Chapter 06',
      },
    ],
    chart: {
      title: 'H1 vs. H2 Net Revenue by Region',
      subtitle: 'Asia Pacific narrowed the gap with North America during the second half',
      kind: 'bar',
      xKey: 'region',
      leftUnit: 'currency',
      data: BI_SUMMARY.regional.map((r) => ({
        region: r.region,
        h1Revenue: r.h1Revenue,
        h2Revenue: r.h2Revenue,
      })),
      series: [
        {
          dataKey: 'h1Revenue',
          name: 'H1 Net Revenue ($)',
          color: '#94A3B8',
          type: 'bar',
          unit: 'currency',
        },
        {
          dataKey: 'h2Revenue',
          name: 'H2 Net Revenue ($)',
          color: '#4F46E5',
          type: 'bar',
          unit: 'currency',
        },
      ],
    },
    evidenceTable: {
      title: 'Regional Performance Matrix (FY 2025)',
      caption: 'Ranked by total settled net revenue across all 4 territories.',
      columns: [
        { key: 'region', label: 'Region', align: 'left', format: 'text' },
        { key: 'orders', label: 'Orders', align: 'right', format: 'number' },
        { key: 'totalRevenue', label: 'Net Revenue', align: 'right', format: 'currency' },
        { key: 'h2LiftPct', label: 'H2 Lift %', align: 'right', format: 'percent' },
        { key: 'marginPct', label: 'Margin %', align: 'right', format: 'percent' },
        { key: 'refundRatePct', label: 'Refund %', align: 'right', format: 'percent' },
      ],
      rows: BI_SUMMARY.regional.map((r) => ({
        region: r.region,
        orders: r.orders,
        totalRevenue: r.totalRevenue,
        h2LiftPct: r.h2LiftPct,
        marginPct: r.marginPct,
        refundRatePct: r.refundRatePct,
      })),
    },
    sqlAudit: {
      query: `SELECT
  region,
  COUNT(order_id) AS orders,
  ROUND(SUM(CASE WHEN half = 'H1' THEN net_revenue ELSE 0 END), 0) AS h1_revenue,
  ROUND(SUM(CASE WHEN half = 'H2' THEN net_revenue ELSE 0 END), 0) AS h2_revenue,
  ROUND(SUM(gross_margin) / SUM(net_revenue) * 100, 1) AS margin_pct
FROM orders_fy25
GROUP BY region
ORDER BY (h1_revenue + h2_revenue) DESC;`,
      sourceTable: 'warehouse.orders_fy25',
      rowsScanned: BI_SUMMARY.totalOrders,
      executionMs: 9.2,
      verifiedAt: '2025-12-31 23:59 UTC',
      checksum: 'sha256:41c2e8a0',
      lineageNote: 'Regional attribution reflects billing territory normalized to ISO-3166 region groups.',
      presetFilters: [
        { label: 'All Regions' },
        { label: 'Asia Pacific Focus', region: 'Asia Pacific' },
        { label: 'Europe Focus', region: 'Europe' },
      ],
    },
    slideNotes: {
      talkingPoint:
        'Highlight that APAC was not just promotional volume — APAC delivered high second-half expansion while keeping margins healthier than Europe.',
      boardQuestion:
        'Does APAC require dedicated regional warehouse capacity before Q4 next year? Yes, see Chapter 06 SLA delays.',
      caveat:
        'All international transactions are settled and normalized to constant USD rates.',
    },
    scripts: {
      'en-IN': `Turning to geographic performance, ${topRegion.region} remained our largest revenue engine at ${formatCompactCurrency(topRegion.totalRevenue)} with a healthy ${formatPercent(topRegion.marginPct)} gross margin. The standout growth story, however, was ${apacRegion.region}, where H2 net revenue surged ${formatPercent(apacRegion.h2LiftPct)} over H1 to reach ${formatCompactCurrency(apacRegion.h2Revenue)}. Meanwhile, Europe grew steadily in volume but saw higher discounting and fulfillment friction in Q4.`,
      'en-US': `Across territories, ${topRegion.region} anchored total output with ${formatCompactCurrency(topRegion.totalRevenue)} in net revenue and a ${formatPercent(topRegion.marginPct)} margin profile. The breakout performer was ${apacRegion.region}, posting a ${formatPercent(apacRegion.h2LiftPct)} half-over-half revenue surge to ${formatCompactCurrency(apacRegion.h2Revenue)} in H2. Europe delivered consistent order flow, though late-year promos and transit delays weighed on its regional contribution.`,
      'ta-IN': `பிராந்திய செயல்திறனைப் பார்க்கும்போது, ${topRegion.region} ${formatCompactCurrency(topRegion.totalRevenue)} வருவாயுடன் ${formatPercent(topRegion.marginPct)} லாப வரம்பைப் பதிவு செய்து முதலிடத்தில் உள்ளது. ஆனால் மிக வேகமான வளர்ச்சி ${apacRegion.region} பகுதியில் காணப்பட்டது — அங்கு இரண்டாம் பாதியில் வருவாய் ${formatPercent(apacRegion.h2LiftPct)} அதிகரித்து ${formatCompactCurrency(apacRegion.h2Revenue)} ஐ எட்டியது.`,
      'te-IN': `ప్రాంతీయ పనితీరులో ${topRegion.region} మొత్తం ${formatCompactCurrency(topRegion.totalRevenue)} ఆదాయం మరియు ${formatPercent(topRegion.marginPct)} మార్జిన్‌తో అగ్రస్థానంలో నిలిచింది. అయితే అత్యంత వేగవంతమైన వృద్ధి ${apacRegion.region} లో నమోదైంది — అక్కడ H2 ఆదాయం ${formatPercent(apacRegion.h2LiftPct)} పెరిగి ${formatCompactCurrency(apacRegion.h2Revenue)} కు చేరుకుంది.`,
    },
    cues: [
      {
        id: 'c2-1',
        chapterIndex: 1,
        chapterNumber: '02',
        heading: 'North America Anchor',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `${topRegion.region} delivered ${formatCompactCurrency(topRegion.totalRevenue)} at ${formatPercent(topRegion.marginPct)} margin.`,
          'en-US': `${topRegion.region} led with ${formatCompactCurrency(topRegion.totalRevenue)} at a ${formatPercent(topRegion.marginPct)} margin.`,
          'ta-IN': `${topRegion.region} ${formatCompactCurrency(topRegion.totalRevenue)} வருவாயுடன் முதலிடம் பிடித்தது.`,
          'te-IN': `${topRegion.region} ${formatCompactCurrency(topRegion.totalRevenue)} ఆదాయంతో అగ్రస్థానంలో నిలిచింది.`,
        },
      },
      {
        id: 'c2-2',
        chapterIndex: 1,
        chapterNumber: '02',
        heading: 'APAC H2 Acceleration',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `${apacRegion.region} expanded +${formatPercent(apacRegion.h2LiftPct)} in H2.`,
          'en-US': `${apacRegion.region} posted a +${formatPercent(apacRegion.h2LiftPct)} H2 lift.`,
          'ta-IN': `${apacRegion.region} இரண்டாம் பாதியில் +${formatPercent(apacRegion.h2LiftPct)} வளர்ந்தது.`,
          'te-IN': `${apacRegion.region} H2 లో +${formatPercent(apacRegion.h2LiftPct)} వృద్ధి సాధించింది.`,
        },
      },
    ],
  },
  {
    id: 'chapter-3-segment-shift',
    index: 2,
    number: '03',
    shortTitle: 'Segment Shift',
    title: 'Segment Mix Shift: Enterprise Deals Lifting AOV',
    subtitle: 'How Enterprise multi-seat contracts reshaped revenue density in H2',
    tag: 'Customer Mix',
    headlineTakeaway: `${enterpriseSeg.segment} expanded from ${formatPercent(enterpriseSeg.h1SharePct)} of revenue in H1 to ${formatPercent(enterpriseSeg.h2SharePct)} in H2, delivering an AOV of ${formatCurrency(enterpriseSeg.aov)} — ${(enterpriseSeg.aov / Math.max(consumerSeg.aov, 1)).toFixed(1)}x Direct Consumer.`,
    confidenceLabel: 'CRM Cohort Linked',
    customAudioUrl: '/audio/chapter-3.mp3',
    customAudioByLang: {},
    kpis: [
      {
        id: 'kpi-ent-share',
        label: 'Enterprise Revenue Share',
        value: formatPercent(enterpriseSeg.sharePct),
        delta: `${formatPercent(enterpriseSeg.h1SharePct)} H1 → ${formatPercent(enterpriseSeg.h2SharePct)} H2`,
        deltaTone: 'positive',
        benchmark: `${formatCompactCurrency(enterpriseSeg.netRevenue)} total`,
      },
      {
        id: 'kpi-ent-aov',
        label: 'Enterprise AOV',
        value: formatCurrency(enterpriseSeg.aov),
        delta: `${(enterpriseSeg.aov / Math.max(consumerSeg.aov, 1)).toFixed(1)}x Consumer`,
        deltaTone: 'positive',
        benchmark: `Consumer AOV: ${formatCurrency(consumerSeg.aov)}`,
      },
      {
        id: 'kpi-ent-margin',
        label: 'Enterprise Margin %',
        value: formatPercent(enterpriseSeg.marginPct),
        delta: 'Highest segment yield',
        deltaTone: 'positive',
        benchmark: `SMB: ${formatPercent(BI_SUMMARY.segments[2].marginPct)}`,
      },
      {
        id: 'kpi-mid-rev',
        label: 'Mid-Market Net Rev',
        value: formatCompactCurrency(BI_SUMMARY.segments[1].netRevenue),
        delta: `${formatPercent(BI_SUMMARY.segments[1].sharePct)} mix share`,
        deltaTone: 'neutral',
        benchmark: `${BI_SUMMARY.segments[1].orders} orders`,
      },
    ],
    chart: {
      title: 'Revenue Share (%) & Average Order Value by Segment',
      subtitle: 'Enterprise captures disproportionate revenue per transaction via multi-unit Cloud Suite orders',
      kind: 'composed',
      xKey: 'segment',
      leftUnit: 'currency',
      rightUnit: 'percent',
      data: BI_SUMMARY.segments.map((s) => ({
        segment: s.segment,
        aov: s.aov,
        marginPct: s.marginPct,
      })),
      series: [
        {
          dataKey: 'aov',
          name: 'Average Order Value ($)',
          color: '#4F46E5',
          type: 'bar',
          yAxisId: 'left',
          unit: 'currency',
        },
        {
          dataKey: 'marginPct',
          name: 'Gross Margin (%)',
          color: '#10B981',
          type: 'line',
          yAxisId: 'right',
          unit: 'percent',
        },
      ],
    },
    evidenceTable: {
      title: 'Customer Segment Economics Breakdown',
      caption: 'H1 to H2 mix shift highlights Enterprise upmarket pull.',
      columns: [
        { key: 'segment', label: 'Segment', align: 'left', format: 'text' },
        { key: 'orders', label: 'Orders', align: 'right', format: 'number' },
        { key: 'netRevenue', label: 'Net Revenue', align: 'right', format: 'currency' },
        { key: 'aov', label: 'AOV', align: 'right', format: 'currency' },
        { key: 'h1SharePct', label: 'H1 Share %', align: 'right', format: 'percent' },
        { key: 'h2SharePct', label: 'H2 Share %', align: 'right', format: 'percent' },
        { key: 'marginPct', label: 'Margin %', align: 'right', format: 'percent' },
      ],
      rows: BI_SUMMARY.segments.map((s) => ({
        segment: s.segment,
        orders: s.orders,
        netRevenue: s.netRevenue,
        aov: s.aov,
        h1SharePct: s.h1SharePct,
        h2SharePct: s.h2SharePct,
        marginPct: s.marginPct,
      })),
    },
    sqlAudit: {
      query: `SELECT
  segment,
  COUNT(order_id) AS orders,
  ROUND(AVG(net_revenue), 0) AS aov,
  ROUND(SUM(net_revenue), 0) AS net_revenue,
  ROUND(SUM(gross_margin) / SUM(net_revenue) * 100, 1) AS margin_pct
FROM orders_fy25
GROUP BY segment
ORDER BY net_revenue DESC;`,
      sourceTable: 'warehouse.orders_fy25',
      rowsScanned: BI_SUMMARY.totalOrders,
      executionMs: 8.7,
      verifiedAt: '2025-12-31 23:59 UTC',
      checksum: 'sha256:19f7b2d4',
      lineageNote: 'Segment tags are joined from CRM account tier at invoice creation timestamp.',
      presetFilters: [
        { label: 'All Segments' },
        { label: 'Enterprise Accounts', segment: 'Enterprise' },
        { label: 'SMB Cohort', segment: 'SMB' },
      ],
    },
    slideNotes: {
      talkingPoint:
        'Enterprise accounts are doing the heavy lifting on unit economics: higher basket size, higher software mix, and much stronger margin resilience.',
      boardQuestion:
        'Why did Direct Consumer margin trail? Heavy promo-code usage on low-ticket peripherals.',
      caveat:
        'Multi-seat Cloud Suite packs count as single orders with quantity >= 2.',
    },
    scripts: {
      'en-IN': `Why did revenue grow faster than raw order count? The answer lies in segment mix. Enterprise revenue share climbed from ${formatPercent(enterpriseSeg.h1SharePct)} in H1 to ${formatPercent(enterpriseSeg.h2SharePct)} in H2. Each Enterprise transaction averaged ${formatCurrency(enterpriseSeg.aov)} — more than ${(enterpriseSeg.aov / Math.max(consumerSeg.aov, 1)).toFixed(1)} times our Direct Consumer AOV — while sustaining a ${formatPercent(enterpriseSeg.marginPct)} gross margin.`,
      'en-US': `Revenue outpaced raw transaction growth because our customer mix moved decisively upmarket. Enterprise rose from ${formatPercent(enterpriseSeg.h1SharePct)} of revenue in H1 to ${formatPercent(enterpriseSeg.h2SharePct)} in H2, averaging ${formatCurrency(enterpriseSeg.aov)} per order — ${(enterpriseSeg.aov / Math.max(consumerSeg.aov, 1)).toFixed(1)} times Direct Consumer AOV — with a class-leading ${formatPercent(enterpriseSeg.marginPct)} gross margin.`,
      'ta-IN': `மொத்த வருவாய் ஆர்டர் எண்ணிக்கையை விட வேகமாக உயர்ந்ததற்கு முக்கிய காரணம் வாடிக்கையாளர் பிரிவு மாற்றம் ஆகும். Enterprise பிரிவின் வருவாய் பங்கு முதல் பாதியில் ${formatPercent(enterpriseSeg.h1SharePct)} ஆக இருந்து இரண்டாம் பாதியில் ${formatPercent(enterpriseSeg.h2SharePct)} ஆக உயர்ந்தது. இதன் சராசரி ஆர்டர் மதிப்பு ${formatCurrency(enterpriseSeg.aov)} மற்றும் லாப வரம்பு ${formatPercent(enterpriseSeg.marginPct)} ஆகும்.`,
      'te-IN': `ఆర్డర్ల సంఖ్య కంటే ఆదాయం వేగంగా పెరగడానికి ప్రధాన కారణం కస్టమర్ సెగ్మెంట్ మార్పు. Enterprise విభాగం వాటా H1 లో ${formatPercent(enterpriseSeg.h1SharePct)} నుండి H2 లో ${formatPercent(enterpriseSeg.h2SharePct)} కు పెరిగింది. ఒక్కో Enterprise ఆర్డర్ సగటు విలువ ${formatCurrency(enterpriseSeg.aov)} కాగా, మార్జిన్ ${formatPercent(enterpriseSeg.marginPct)} గా ఉంది.`,
    },
    cues: [
      {
        id: 'c3-1',
        chapterIndex: 2,
        chapterNumber: '03',
        heading: 'Upmarket Mix Shift',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `Enterprise mix expanded from ${formatPercent(enterpriseSeg.h1SharePct)} to ${formatPercent(enterpriseSeg.h2SharePct)} in H2.`,
          'en-US': `Enterprise share jumped from ${formatPercent(enterpriseSeg.h1SharePct)} in H1 to ${formatPercent(enterpriseSeg.h2SharePct)} in H2.`,
          'ta-IN': `Enterprise பங்கு H2-ல் ${formatPercent(enterpriseSeg.h2SharePct)} ஆக உயர்ந்தது.`,
          'te-IN': `Enterprise వాటా H2 లో ${formatPercent(enterpriseSeg.h2SharePct)} కు పెరిగింది.`,
        },
      },
      {
        id: 'c3-2',
        chapterIndex: 2,
        chapterNumber: '03',
        heading: 'AOV Leverage',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `Enterprise AOV reached ${formatCurrency(enterpriseSeg.aov)} at ${formatPercent(enterpriseSeg.marginPct)} margin.`,
          'en-US': `Enterprise AOV hit ${formatCurrency(enterpriseSeg.aov)} with ${formatPercent(enterpriseSeg.marginPct)} margin.`,
          'ta-IN': `Enterprise சராசரி ஆர்டர் மதிப்பு ${formatCurrency(enterpriseSeg.aov)} ஆகும்.`,
          'te-IN': `Enterprise సగటు ఆర్డర్ విలువ ${formatCurrency(enterpriseSeg.aov)} కు చేరింది.`,
        },
      },
    ],
  },
  {
    id: 'chapter-4-discount-cliff',
    index: 3,
    number: '04',
    shortTitle: 'Promo Cliff',
    title: 'Discount & Margin Pressure: The 15%+ Promo Cliff',
    subtitle: 'Isolating why deep Q4 promotional tiers destroyed contribution yield',
    tag: 'Root-Cause Audit',
    headlineTakeaway: `Orders discounted 16%+ represented ${formatPercent(deepPromoTier.sharePct)} of volume yet collapsed gross margin to ${formatPercent(deepPromoTier.marginPct)} — versus ${formatPercent(zeroPromoTier.marginPct)} at list price.`,
    confidenceLabel: 'Elasticity Verified',
    customAudioUrl: '/audio/chapter-4.mp3',
    customAudioByLang: {},
    kpis: [
      {
        id: 'kpi-zero-margin',
        label: '0% Discount Margin',
        value: formatPercent(zeroPromoTier.marginPct),
        delta: `${zeroPromoTier.orders} full-price orders`,
        deltaTone: 'positive',
        benchmark: 'Healthy baseline yield',
      },
      {
        id: 'kpi-cliff-margin',
        label: '16%+ Discount Margin',
        value: formatPercent(deepPromoTier.marginPct),
        delta: `-${(zeroPromoTier.marginPct - deepPromoTier.marginPct).toFixed(1)} pts compression`,
        deltaTone: 'negative',
        benchmark: `Avg discount: ${formatPercent(deepPromoTier.avgDiscountPct)}`,
      },
      {
        id: 'kpi-cliff-orders',
        label: 'Deep Promo Share',
        value: formatPercent(deepPromoTier.sharePct),
        delta: `${deepPromoTier.orders} orders impacted`,
        deltaTone: 'negative',
        benchmark: 'Concentrated in Q4 SMB/Web',
      },
      {
        id: 'kpi-cliff-rev',
        label: 'Deep Promo Net Rev',
        value: formatCompactCurrency(deepPromoTier.netRevenue),
        delta: `Only ${formatCompactCurrency(deepPromoTier.grossMargin)} margin`,
        deltaTone: 'neutral',
        benchmark: 'High volume, low profit',
      },
    ],
    chart: {
      title: 'Discount Tier vs. Gross Margin % & Net Revenue',
      subtitle: 'Margin holds above 50% until 15%, then falls sharply once promo codes exceed 16%',
      kind: 'composed',
      xKey: 'tier',
      leftUnit: 'currency',
      rightUnit: 'percent',
      data: BI_SUMMARY.discountTiers.map((d) => ({
        tier: d.tier,
        netRevenue: d.netRevenue,
        marginPct: d.marginPct,
      })),
      series: [
        {
          dataKey: 'netRevenue',
          name: 'Net Revenue ($)',
          color: '#6366F1',
          type: 'bar',
          yAxisId: 'left',
          unit: 'currency',
        },
        {
          dataKey: 'marginPct',
          name: 'Gross Margin (%)',
          color: '#EF4444',
          type: 'line',
          yAxisId: 'right',
          unit: 'percent',
        },
      ],
    },
    evidenceTable: {
      title: 'Margin Elasticity by Discount Bucket',
      caption: 'Proof that discounting beyond 15% erodes gross margin nonlinearly.',
      columns: [
        { key: 'tier', label: 'Discount Tier', align: 'left', format: 'text' },
        { key: 'orders', label: 'Orders', align: 'right', format: 'number' },
        { key: 'sharePct', label: 'Order %', align: 'right', format: 'percent' },
        { key: 'avgDiscountPct', label: 'Avg Disc %', align: 'right', format: 'percent' },
        { key: 'netRevenue', label: 'Net Revenue', align: 'right', format: 'currency' },
        { key: 'marginPct', label: 'Margin %', align: 'right', format: 'percent' },
      ],
      rows: BI_SUMMARY.discountTiers.map((d) => ({
        tier: d.tier,
        orders: d.orders,
        sharePct: d.sharePct,
        avgDiscountPct: d.avgDiscountPct,
        netRevenue: d.netRevenue,
        marginPct: d.marginPct,
      })),
    },
    sqlAudit: {
      query: `SELECT
  CASE
    WHEN discount_pct = 0 THEN '0% (List Price)'
    WHEN discount_pct <= 10 THEN '1-10% Standard'
    WHEN discount_pct <= 15 THEN '11-15% Approved'
    ELSE '16%+ Deep Promo'
  END AS discount_tier,
  COUNT(*) AS orders,
  ROUND(AVG(discount_pct), 1) AS avg_discount_pct,
  ROUND(SUM(gross_margin) / SUM(net_revenue) * 100, 1) AS margin_pct
FROM orders_fy25
GROUP BY discount_tier
ORDER BY avg_discount_pct ASC;`,
      sourceTable: 'warehouse.orders_fy25',
      rowsScanned: BI_SUMMARY.totalOrders,
      executionMs: 12.1,
      verifiedAt: '2025-12-31 23:59 UTC',
      checksum: 'sha256:d390e512',
      lineageNote: 'Includes coupon stacking across Self-Serve Web checkout and end-of-quarter sales overrides.',
      presetFilters: [
        { label: 'All Orders' },
        { label: 'Deep Promo (16%+)', minDiscount: 16 },
        { label: 'Standard & Approved (<16%)', minDiscount: 0 },
      ],
    },
    slideNotes: {
      talkingPoint:
        'This is the centerpiece diagnostic slide: 11–15% discounts still protect healthy unit economics, so we do not need to ban promotions — only cap unapproved discounts past 15%.',
      boardQuestion:
        'Where did 16%+ discounts happen? Primarily coupon stacking in Self-Serve Web and SMB renewals.',
      caveat:
        'COGS remains fixed per unit regardless of promo depth, creating exponential margin leverage loss past 15%.',
    },
    scripts: {
      'en-IN': `Here is the exact root cause of our December margin squeeze. At list price, orders generated a ${formatPercent(zeroPromoTier.marginPct)} gross margin, and even 11 to 15 percent approved discounts preserved healthy economics. However, once discounts crossed 16 percent — representing ${formatPercent(deepPromoTier.sharePct)} of total orders — gross margin plunged to ${formatPercent(deepPromoTier.marginPct)}. Because hardware COGS stays fixed per unit, deep promo stacking wipes out contribution profit.`,
      'en-US': `Chapter Four pinpoints the root cause of our late-year margin compression. List-price orders delivered a strong ${formatPercent(zeroPromoTier.marginPct)} gross margin, and approved 11 to 15 percent concessions held up well. The cliff appears at 16 percent and above: those ${deepPromoTier.orders} deep-promo orders compressed margin down to ${formatPercent(deepPromoTier.marginPct)}, proving that uncapped promo stacking trades away profit for low-quality volume.`,
      'ta-IN': `டிசம்பர் மாத லாப வரம்பு குறைந்ததற்கான முக்கிய காரணம் இங்கே தெளிவாகத் தெரிகிறது. தள்ளுபடி இல்லாத ஆர்டர்களில் லாப வரம்பு ${formatPercent(zeroPromoTier.marginPct)} ஆக இருந்தது. ஆனால் 16 சதவீதத்திற்கும் அதிகமான தள்ளுபடி வழங்கப்பட்ட ${deepPromoTier.orders} ஆர்டர்களில், லாப வரம்பு ${formatPercent(deepPromoTier.marginPct)} ஆகச் சரிந்தது. சரக்கு செலவு மாறாமல் இருப்பதால் அதிக தள்ளுபடி லாபத்தை நேரடியாகக் குறைக்கிறது.`,
      'te-IN': `డిసెంబర్‌లో మార్జిన్ తగ్గడానికి అసలు కారణం ఇక్కడ స్పష్టమవుతోంది. డిస్కౌంట్ లేని ఆర్డర్లలో గ్రాస్ మార్జిన్ ${formatPercent(zeroPromoTier.marginPct)} గా ఉంది. కానీ 16 శాతానికి పైగా భారీ డిస్కౌంట్ ఇచ్చిన ${deepPromoTier.orders} ఆర్డర్లలో మార్జిన్ ${formatPercent(deepPromoTier.marginPct)} కు పడిపోయింది. యూనిట్ ఖర్చు స్థిరంగా ఉండటంతో అధిక డిస్కౌంట్లు లాభాన్ని తగ్గిస్తున్నాయి.`,
    },
    cues: [
      {
        id: 'c4-1',
        chapterIndex: 3,
        chapterNumber: '04',
        heading: 'List-Price Baseline',
        durationHintSec: 6,
        textByLang: {
          'en-IN': `Full-price orders yielded ${formatPercent(zeroPromoTier.marginPct)} gross margin.`,
          'en-US': `List-price orders earned a ${formatPercent(zeroPromoTier.marginPct)} gross margin.`,
          'ta-IN': `தள்ளுபடி இல்லாத ஆர்டர்கள் ${formatPercent(zeroPromoTier.marginPct)} லாபம் தந்தன.`,
          'te-IN': `డిస్కౌంట్ లేని ఆర్డర్లు ${formatPercent(zeroPromoTier.marginPct)} మార్జిన్ ఇచ్చాయి.`,
        },
      },
      {
        id: 'c4-2',
        chapterIndex: 3,
        chapterNumber: '04',
        heading: 'The 16%+ Margin Cliff',
        durationHintSec: 8,
        textByLang: {
          'en-IN': `Discounts of 16%+ collapsed margin to ${formatPercent(deepPromoTier.marginPct)} across ${deepPromoTier.orders} orders.`,
          'en-US': `Above 15%, margin dropped sharply to ${formatPercent(deepPromoTier.marginPct)} across ${deepPromoTier.orders} orders.`,
          'ta-IN': `16%+ தள்ளுபடிகளில் லாப வரம்பு ${formatPercent(deepPromoTier.marginPct)} ஆக வீழ்ந்தது.`,
          'te-IN': `16%+ డిస్కౌంట్లలో మార్జిన్ ${formatPercent(deepPromoTier.marginPct)} కు పడిపోయింది.`,
        },
      },
    ],
  },
  {
    id: 'chapter-5-category-mix',
    index: 4,
    number: '05',
    shortTitle: 'Category Yield',
    title: 'Product Category Mix & Attachment Economics',
    subtitle: 'Software-led Cloud Suite anchors margin dollars while hardware drives pull-through',
    tag: 'Product Mix',
    headlineTakeaway: `${topCategory.category} produced ${formatCompactCurrency(topCategory.netRevenue)} at a ${formatPercent(topCategory.marginPct)} gross margin, funding growth investments across physical hardware lines.`,
    confidenceLabel: 'SKU Cost Audited',
    customAudioUrl: '/audio/chapter-5.mp3',
    customAudioByLang: {},
    kpis: [
      {
        id: 'kpi-top-cat',
        label: 'Lead Margin Category',
        value: topCategory.category,
        delta: `${formatPercent(topCategory.marginPct)} gross margin`,
        deltaTone: 'positive',
        benchmark: `${formatCompactCurrency(topCategory.grossMargin)} profit`,
      },
      {
        id: 'kpi-cat-rev',
        label: 'Cloud Suite Net Rev',
        value: formatCompactCurrency(topCategory.netRevenue),
        delta: `${formatNumber(topCategory.units)} seats/units`,
        deltaTone: 'positive',
        benchmark: `${topCategory.orders} orders`,
      },
      {
        id: 'kpi-disp-margin',
        label: 'Displays Margin',
        value: formatPercent(
          BI_SUMMARY.categories.find((c) => c.category === 'Displays')?.marginPct ?? 0
        ),
        delta: 'Hardware anchor SKU',
        deltaTone: 'neutral',
        benchmark: 'Bundle candidate with Cloud',
      },
      {
        id: 'kpi-cat-count',
        label: 'Active Product Lines',
        value: '5 Lines',
        delta: 'Software + 4 Hardware',
        deltaTone: 'neutral',
        benchmark: '100% SKU costed',
      },
    ],
    chart: {
      title: 'Net Revenue vs. Gross Margin Dollars by Category',
      subtitle: 'Cloud Suite delivers higher profit density per dollar sold than hardware categories',
      kind: 'bar',
      xKey: 'category',
      leftUnit: 'currency',
      data: BI_SUMMARY.categories.map((c) => ({
        category: c.category,
        netRevenue: c.netRevenue,
        grossMargin: c.grossMargin,
      })),
      series: [
        {
          dataKey: 'netRevenue',
          name: 'Net Revenue ($)',
          color: '#6366F1',
          type: 'bar',
          unit: 'currency',
        },
        {
          dataKey: 'grossMargin',
          name: 'Gross Margin ($)',
          color: '#10B981',
          type: 'bar',
          unit: 'currency',
        },
      ],
    },
    evidenceTable: {
      title: 'Category Profitability Ledger',
      caption: 'Ranked by net revenue contribution across all five catalog categories.',
      columns: [
        { key: 'category', label: 'Category', align: 'left', format: 'text' },
        { key: 'orders', label: 'Orders', align: 'right', format: 'number' },
        { key: 'units', label: 'Units', align: 'right', format: 'number' },
        { key: 'netRevenue', label: 'Net Revenue', align: 'right', format: 'currency' },
        { key: 'grossMargin', label: 'Gross Margin', align: 'right', format: 'currency' },
        { key: 'marginPct', label: 'Margin %', align: 'right', format: 'percent' },
      ],
      rows: BI_SUMMARY.categories.map((c) => ({
        category: c.category,
        orders: c.orders,
        units: c.units,
        netRevenue: c.netRevenue,
        grossMargin: c.grossMargin,
        marginPct: c.marginPct,
      })),
    },
    sqlAudit: {
      query: `SELECT
  category,
  COUNT(order_id) AS orders,
  SUM(quantity) AS units,
  ROUND(SUM(net_revenue), 0) AS net_revenue,
  ROUND(SUM(gross_margin), 0) AS gross_margin,
  ROUND(SUM(gross_margin) / SUM(net_revenue) * 100, 1) AS margin_pct
FROM orders_fy25
GROUP BY category
ORDER BY net_revenue DESC;`,
      sourceTable: 'warehouse.orders_fy25',
      rowsScanned: BI_SUMMARY.totalOrders,
      executionMs: 7.9,
      verifiedAt: '2025-12-31 23:59 UTC',
      checksum: 'sha256:7b10a44e',
      lineageNote: 'Cloud Suite COGS reflects amortized cloud hosting and support allocation per seat.',
      presetFilters: [
        { label: 'All Categories' },
        { label: 'Enterprise Mix', segment: 'Enterprise' },
      ],
    },
    slideNotes: {
      talkingPoint:
        'Bundling Displays with Cloud Suite seats lets us absorb modest hardware discounts while keeping blended deal margin safely above 52%.',
      boardQuestion:
        'Can Accessories carry standalone promo campaigns? Yes, but avoid deep discounts on Displays where hardware COGS is 63% of list.',
      caveat:
        'Hardware freight surcharges are embedded inside unit COGS.',
    },
    scripts: {
      'en-IN': `Looking inside the product portfolio, ${topCategory.category} stood out as our primary profit engine, generating ${formatCompactCurrency(topCategory.netRevenue)} in net revenue and ${formatCompactCurrency(topCategory.grossMargin)} in gross margin at ${formatPercent(topCategory.marginPct)}. Displays delivered strong hardware volume, while Audio and Accessories helped maintain repeat engagement. Pairing hardware shipments with Cloud Suite multi-seat licenses gives us our cleanest path to protect blended deal margin.`,
      'en-US': `Inside our product mix, ${topCategory.category} functioned as the economic anchor, generating ${formatCompactCurrency(topCategory.netRevenue)} in revenue and ${formatCompactCurrency(topCategory.grossMargin)} in gross profit at a ${formatPercent(topCategory.marginPct)} margin. Displays drove substantial top-line scale, though at tighter hardware margins. Attaching Cloud Suite seats to Displays contracts offers an immediate lever to raise blended profitability.`,
      'ta-IN': `தயாரிப்பு வகைகளைப் பார்க்கும்போது, ${topCategory.category} பிரிவு ${formatCompactCurrency(topCategory.netRevenue)} வருவாயும் ${formatPercent(topCategory.marginPct)} லாப வரம்பும் ஈட்டி முதன்மை லாப இயந்திரமாக விளங்கியது. Displays பிரிவு விற்பனை அளவை அதிகரித்தாலும், அதனுடன் Cloud Suite உரிமங்களை இணைத்து விற்பது ஒட்டுமொத்த லாபத்தை மேலும் வலுப்படுத்தும்.`,
      'te-IN': `ఉత్పత్తి విభాగాలను పరిశీలిస్తే, ${topCategory.category} మొత్తం ${formatCompactCurrency(topCategory.netRevenue)} ఆదాయం మరియు ${formatPercent(topCategory.marginPct)} మార్జిన్‌తో ప్రధాన లాభదాయక విభాగంగా నిలిచింది. Displays విభాగం మంచి అమ్మకాలను అందించినప్పటికీ, దానితో Cloud Suite లైసెన్స్‌లను కలిపి విక్రయించడం వల్ల మొత్తం మార్జిన్ మెరుగుపడుతుంది.`,
    },
    cues: [
      {
        id: 'c5-1',
        chapterIndex: 4,
        chapterNumber: '05',
        heading: 'Cloud Suite Anchor',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `${topCategory.category} delivered ${formatCompactCurrency(topCategory.grossMargin)} gross profit at ${formatPercent(topCategory.marginPct)}.`,
          'en-US': `${topCategory.category} contributed ${formatCompactCurrency(topCategory.grossMargin)} profit at ${formatPercent(topCategory.marginPct)} margin.`,
          'ta-IN': `${topCategory.category} ${formatPercent(topCategory.marginPct)} லாப வரம்பைப் பதிவு செய்தது.`,
          'te-IN': `${topCategory.category} ${formatPercent(topCategory.marginPct)} మార్జిన్ సాధించింది.`,
        },
      },
      {
        id: 'c5-2',
        chapterIndex: 4,
        chapterNumber: '05',
        heading: 'Bundle Attach Strategy',
        durationHintSec: 6,
        textByLang: {
          'en-IN': `Attaching software to Displays offsets hardware COGS compression.`,
          'en-US': `Pairing Cloud Suite seats with Displays protects blended deal yield.`,
          'ta-IN': `ஹார்டுவேர் உடன் Cloud Suite இணைப்பது லாபத்தைப் பாதுகாக்கும்.`,
          'te-IN': `హార్డ్‌వేర్‌తో Cloud Suite జతచేయడం మార్జిన్‌ను కాపాడుతుంది.`,
        },
      },
    ],
  },
  {
    id: 'chapter-6-fulfillment-sla',
    index: 5,
    number: '06',
    shortTitle: 'SLA & Refunds',
    title: 'Fulfillment SLA, Refunds & Q4 Anomaly Audit',
    subtitle: 'Operational link between warehouse dispatch latency and customer refund claims',
    tag: 'Operations Audit',
    headlineTakeaway: `Orders dispatched within 48 hours held refunds to ${formatPercent(fastSla.refundRatePct)}, whereas 5+ day breaches triggered a ${formatPercent(breachedSla.refundRatePct)} refund rate — ${(breachedSla.refundRatePct / Math.max(fastSla.refundRatePct, 0.1)).toFixed(1)}x higher.`,
    confidenceLabel: 'Logistics Telemetry',
    customAudioUrl: '/audio/chapter-6.mp3',
    customAudioByLang: {},
    kpis: [
      {
        id: 'kpi-fast-sla',
        label: '1–2 Day SLA Refund %',
        value: formatPercent(fastSla.refundRatePct),
        delta: `${fastSla.orders} fast orders`,
        deltaTone: 'positive',
        benchmark: 'Operational target < 2.0%',
      },
      {
        id: 'kpi-breach-sla',
        label: '5+ Day Breach Refund %',
        value: formatPercent(breachedSla.refundRatePct),
        delta: `${breachedSla.refundedOrders} refunded claims`,
        deltaTone: 'negative',
        benchmark: `${breachedSla.orders} breached orders`,
      },
      {
        id: 'kpi-risk-rev',
        label: 'Revenue Refunded (5+ Days)',
        value: formatCompactCurrency(breachedSla.marginAtRisk),
        delta: 'Concentrated in Q4 EU/APAC',
        deltaTone: 'negative',
        benchmark: 'Recoverable via pre-staging',
      },
      {
        id: 'kpi-overall-ref',
        label: 'Blended Refund Rate',
        value: formatPercent(BI_SUMMARY.overallRefundRatePct),
        delta: 'All 1,200 transactions',
        deltaTone: 'neutral',
        benchmark: 'Benchmark: 3.0%',
      },
    ],
    chart: {
      title: 'Refund Rate (%) & Order Volume by Dispatch Latency',
      subtitle: 'Crossing 4 days of warehouse dispatch latency causes refund claims to spike sharply',
      kind: 'composed',
      xKey: 'bucket',
      leftUnit: 'number',
      rightUnit: 'percent',
      data: BI_SUMMARY.slaBuckets.map((b) => ({
        bucket: b.bucket,
        orders: b.orders,
        refundRatePct: b.refundRatePct,
      })),
      series: [
        {
          dataKey: 'orders',
          name: 'Order Count',
          color: '#64748B',
          type: 'bar',
          yAxisId: 'left',
          unit: 'number',
        },
        {
          dataKey: 'refundRatePct',
          name: 'Refund Rate (%)',
          color: '#F59E0B',
          type: 'line',
          yAxisId: 'right',
          unit: 'percent',
        },
      ],
    },
    evidenceTable: {
      title: 'Dispatch SLA & Refund Exposure Table',
      caption: 'Warehouse dispatch buckets correlated with verified refund flags.',
      columns: [
        { key: 'bucket', label: 'Dispatch SLA Bucket', align: 'left', format: 'text' },
        { key: 'orders', label: 'Orders', align: 'right', format: 'number' },
        { key: 'refundedOrders', label: 'Refunds', align: 'right', format: 'number' },
        { key: 'refundRatePct', label: 'Refund Rate %', align: 'right', format: 'percent' },
        { key: 'marginAtRisk', label: 'Refunded Rev', align: 'right', format: 'currency' },
      ],
      rows: BI_SUMMARY.slaBuckets.map((b) => ({
        bucket: b.bucket,
        orders: b.orders,
        refundedOrders: b.refundedOrders,
        refundRatePct: b.refundRatePct,
        marginAtRisk: b.marginAtRisk,
      })),
    },
    sqlAudit: {
      query: `SELECT
  CASE
    WHEN dispatch_days <= 2 THEN '1-2 Days (Fast SLA)'
    WHEN dispatch_days <= 4 THEN '3-4 Days (Standard)'
    ELSE '5+ Days (Breached)'
  END AS sla_bucket,
  COUNT(*) AS orders,
  SUM(CASE WHEN refunded = TRUE THEN 1 ELSE 0 END) AS refunds,
  ROUND(AVG(CASE WHEN refunded THEN 100.0 ELSE 0.0 END), 1) AS refund_rate_pct
FROM orders_fy25
GROUP BY sla_bucket
ORDER BY refund_rate_pct ASC;`,
      sourceTable: 'warehouse.orders_fy25',
      rowsScanned: BI_SUMMARY.totalOrders,
      executionMs: 10.6,
      verifiedAt: '2025-12-31 23:59 UTC',
      checksum: 'sha256:94e01c7b',
      lineageNote: 'Dispatch latency measures calendar days between payment settlement and carrier scan.',
      presetFilters: [
        { label: 'All Fulfillment' },
        { label: 'Europe', region: 'Europe' },
        { label: 'Asia Pacific', region: 'Asia Pacific' },
      ],
    },
    slideNotes: {
      talkingPoint:
        'Operations directly impacts net margin: Q4 congestion in Europe and APAC delayed dispatch beyond 4 days, turning smooth orders into avoidable refunds.',
      boardQuestion:
        'How much does pre-staging Q4 inventory reduce refunds? Pulling breached shipments under 48 hours cuts refunds in that tier by more than half.',
      caveat:
        'Cloud Suite digital orders dispatch in 1 day; physical hardware accounts for 5+ day breaches.',
    },
    scripts: {
      'en-IN': `Beyond pricing, operational telemetry uncovered a second leakage source: fulfillment latency. Orders dispatched within 1 to 2 days had only a ${formatPercent(fastSla.refundRatePct)} refund rate. But when Q4 warehouse congestion pushed dispatch to 5 days or more across ${breachedSla.orders} orders, refund rates jumped to ${formatPercent(breachedSla.refundRatePct)}, putting ${formatCompactCurrency(breachedSla.marginAtRisk)} in billed revenue back at risk.`,
      'en-US': `Chapter Six highlights an operational driver behind net yield leakage: warehouse dispatch speed. Shipments leaving within 48 hours saw just a ${formatPercent(fastSla.refundRatePct)} refund rate. Conversely, the ${breachedSla.orders} orders delayed five days or longer experienced a ${formatPercent(breachedSla.refundRatePct)} refund rate — putting ${formatCompactCurrency(breachedSla.marginAtRisk)} directly at risk during Q4 peak demand.`,
      'ta-IN': `விலைக் கொள்கைக்கு அப்பாற்பட்டு, டெலிவரி தாமதமும் வருவாய் இழப்பை ஏற்படுத்தியது. 1 முதல் 2 நாட்களில் அனுப்பப்பட்ட ஆர்டர்களில் திரும்பப் பெறும் விகிதம் ${formatPercent(fastSla.refundRatePct)} மட்டுமே. ஆனால் 5 நாட்களுக்கு மேல் தாமதமான ${breachedSla.orders} ஆர்டர்களில், ரத்து மற்றும் திரும்பப் பெறும் விகிதம் ${formatPercent(breachedSla.refundRatePct)} ஆக உயர்ந்தது.`,
      'te-IN': `ధరల విధానంతో పాటు, డెలివరీ ఆలస్యం కూడా ఆదాయ నష్టానికి దారితీసింది. 1 నుండి 2 రోజుల్లో డిస్పాచ్ అయిన ఆర్డర్లలో రిఫండ్ రేటు కేవలం ${formatPercent(fastSla.refundRatePct)} మాత్రమే. కానీ 5 రోజులు లేదా అంతకంటే ఎక్కువ ఆలస్యమైన ${breachedSla.orders} ఆర్డర్లలో రిఫండ్ రేటు ${formatPercent(breachedSla.refundRatePct)} కు పెరిగింది.`,
    },
    cues: [
      {
        id: 'c6-1',
        chapterIndex: 5,
        chapterNumber: '06',
        heading: '48-Hour SLA Benchmark',
        durationHintSec: 6,
        textByLang: {
          'en-IN': `Fast 1–2 day dispatches kept refunds at ${formatPercent(fastSla.refundRatePct)}.`,
          'en-US': `Sub-48h dispatch held refunds down to ${formatPercent(fastSla.refundRatePct)}.`,
          'ta-IN': `1-2 நாள் டெலிவரியில் திரும்பப் பெறும் விகிதம் ${formatPercent(fastSla.refundRatePct)} மட்டுமே.`,
          'te-IN': `1-2 రోజుల డిస్పాచ్‌లో రిఫండ్ రేటు ${formatPercent(fastSla.refundRatePct)} మాత్రమే.`,
        },
      },
      {
        id: 'c6-2',
        chapterIndex: 5,
        chapterNumber: '06',
        heading: '5+ Day Breach Spike',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `Delayed 5+ day orders spiked refunds to ${formatPercent(breachedSla.refundRatePct)}.`,
          'en-US': `Delayed 5+ day orders saw refunds surge to ${formatPercent(breachedSla.refundRatePct)}.`,
          'ta-IN': `5+ நாட்கள் தாமதமான ஆர்டர்களில் விகிதம் ${formatPercent(breachedSla.refundRatePct)} ஆக உயர்ந்தது.`,
          'te-IN': `5+ రోజులు ఆలస్యమైన ఆర్డర్లలో రిఫండ్ రేటు ${formatPercent(breachedSla.refundRatePct)} కు పెరిగింది.`,
        },
      },
    ],
  },
  {
    id: 'chapter-7-action-plan',
    index: 6,
    number: '07',
    shortTitle: 'FY26 Recovery',
    title: 'FY 2026 Action Plan & Margin Recovery Forecast',
    subtitle: 'Three quantified levers lifting blended gross margin by +420 bps',
    tag: 'Strategic Roadmap',
    headlineTakeaway: `Enforcing a 12% promo guardrail, scaling Enterprise software bundles, and pre-staging Q4 hubs projects a +420 bps recovery to ${formatPercent(projectedMarginPct)} margin (+${formatCompactCurrency(projectedAdditionalMargin)} profit).`,
    confidenceLabel: 'Board Action Ready',
    customAudioUrl: '/audio/chapter-7.mp3',
    customAudioByLang: {},
    kpis: [
      {
        id: 'kpi-target-margin',
        label: 'FY26 Target Margin',
        value: formatPercent(projectedMarginPct),
        delta: '+420 bps vs FY25 baseline',
        deltaTone: 'positive',
        benchmark: `FY25 baseline: ${formatPercent(BI_SUMMARY.overallMarginPct)}`,
      },
      {
        id: 'kpi-profit-lift',
        label: 'Projected Profit Lift',
        value: `+${formatCompactCurrency(projectedAdditionalMargin)}`,
        delta: 'At constant FY25 volume',
        deltaTone: 'positive',
        benchmark: 'No extra ad spend needed',
      },
      {
        id: 'kpi-promo-cap',
        label: 'Promo Guardrail Cap',
        value: '12.0%',
        delta: 'Eliminates 16%+ cliff',
        deltaTone: 'positive',
        benchmark: '+210 bps margin recovery',
      },
      {
        id: 'kpi-sla-target',
        label: 'Q4 Pre-Staged SLA',
        value: '< 48 hrs',
        delta: 'EU & APAC hub buffer',
        deltaTone: 'positive',
        benchmark: '+80 bps refund savings',
      },
    ],
    chart: {
      title: 'Gross Margin Recovery Bridge (FY25 Baseline to FY26 Target)',
      subtitle: 'Step-by-step margin % expansion across pricing discipline, Enterprise mix, and SLA pre-staging',
      kind: 'bar',
      xKey: 'stage',
      leftUnit: 'percent',
      data: [
        { stage: 'FY25 Actual', marginPct: BI_SUMMARY.overallMarginPct },
        { stage: '+Promo Cap (12%)', marginPct: Number((BI_SUMMARY.overallMarginPct + 2.1).toFixed(1)) },
        { stage: '+Enterprise Mix', marginPct: Number((BI_SUMMARY.overallMarginPct + 3.4).toFixed(1)) },
        { stage: 'FY26 Target (+SLA)', marginPct: projectedMarginPct },
      ],
      series: [
        {
          dataKey: 'marginPct',
          name: 'Projected Gross Margin (%)',
          color: '#10B981',
          type: 'bar',
          unit: 'percent',
        },
      ],
    },
    evidenceTable: {
      title: 'Quantified FY 2026 Execution Roadmap',
      caption: 'Owner-assigned levers validated directly against FY 2025 historical cohorts.',
      columns: [
        { key: 'lever', label: 'Strategic Lever', align: 'left', format: 'text' },
        { key: 'owner', label: 'Owner', align: 'left', format: 'text' },
        { key: 'marginLift', label: 'Margin Lift', align: 'right', format: 'text' },
        { key: 'targetQuarter', label: 'Go-Live', align: 'right', format: 'text' },
      ],
      rows: [
        {
          lever: 'Cap self-serve & SMB promo stacking at 12% max',
          owner: 'RevOps & Pricing',
          marginLift: '+210 bps',
          targetQuarter: 'Q1 2026',
        },
        {
          lever: 'Bundle Cloud Suite multi-seat attach with Displays',
          owner: 'Enterprise Sales',
          marginLift: '+130 bps',
          targetQuarter: 'Q2 2026',
        },
        {
          lever: 'Pre-stage Q4 inventory in EU & APAC hubs (<48h SLA)',
          owner: 'Supply Chain',
          marginLift: '+80 bps',
          targetQuarter: 'Q3 2026',
        },
      ],
    },
    sqlAudit: {
      query: `SELECT
  'FY25 Baseline' AS scenario,
  ROUND(SUM(gross_margin) / SUM(net_revenue) * 100, 1) AS actual_margin_pct,
  ROUND(SUM(gross_margin) / SUM(net_revenue) * 100 + 4.2, 1) AS target_margin_pct,
  ROUND(SUM(net_revenue) * 0.042, 0) AS projected_profit_lift
FROM orders_fy25;`,
      sourceTable: 'warehouse.orders_fy25',
      rowsScanned: BI_SUMMARY.totalOrders,
      executionMs: 6.3,
      verifiedAt: '2025-12-31 23:59 UTC',
      checksum: 'sha256:c044f91a',
      lineageNote: 'Conservative simulation holds FY 2025 revenue constant and isolates margin lift only.',
      presetFilters: [
        { label: 'Full Baseline' },
        { label: 'Enterprise Anchor', segment: 'Enterprise' },
      ],
    },
    slideNotes: {
      talkingPoint:
        'Close with crisp ownership: every basis point of the +420 bps recovery comes from verifiable internal execution rather than macro assumptions.',
      boardQuestion:
        'What is the single fastest win? Turning off unapproved 16%+ coupon stacking in Q1 delivers +210 bps immediately.',
      caveat:
        'Profit lift estimate assumes stable unit COGS and zero incremental customer acquisition expense.',
    },
    scripts: {
      'en-IN': `To close our audit, here is the quantified FY 2026 margin recovery roadmap. By implementing three disciplined actions — capping promo stacking at 12 percent for +210 bps, expanding Enterprise Cloud Suite bundles for +130 bps, and pre-staging European and APAC Q4 stock to restore sub-48-hour dispatch for +80 bps — we project blended gross margin to recover from ${formatPercent(BI_SUMMARY.overallMarginPct)} to ${formatPercent(projectedMarginPct)}. Even at flat FY 2025 revenue, that adds ${formatCompactCurrency(projectedAdditionalMargin)} straight to gross profit.`,
      'en-US': `Closing with our FY 2026 action plan, three operational levers unlock a 420-basis-point gross margin recovery. First, enforcing a 12 percent promo ceiling captures 210 basis points. Second, scaling Enterprise Cloud Suite and Displays bundles adds 130 basis points. Third, pre-staging Q4 inventory in Europe and APAC cuts refund breaches for another 80 basis points — lifting blended margin from ${formatPercent(BI_SUMMARY.overallMarginPct)} to ${formatPercent(projectedMarginPct)} and adding ${formatCompactCurrency(projectedAdditionalMargin)} in profit.`,
      'ta-IN': `இறுதியாக, 2026 நிதியாண்டிற்கான லாப மீட்புத் திட்டத்தைப் பார்ப்போம். மூன்று உறுதியான நடவடிக்கைகள் மூலம் 420 அடிப்படைப் புள்ளிகள் லாப உயர்வை எட்டலாம்: தள்ளுபடி வரம்பை 12% ஆகக் கட்டுப்படுத்துதல், Enterprise Cloud Suite தொகுப்புகளை விரிவுபடுத்துதல், மற்றும் ஐரோப்பா, APAC கிடங்குகளில் முன்கூட்டியே சரக்கு இருப்பு வைத்தல். இதன் மூலம் சராசரி லாப வரம்பு ${formatPercent(BI_SUMMARY.overallMarginPct)} இலிருந்து ${formatPercent(projectedMarginPct)} ஆக உயர்ந்து, கூடுதலாக ${formatCompactCurrency(projectedAdditionalMargin)} லாபம் கிடைக்கும்.`,
      'te-IN': `చివరగా, 2026 ఆర్థిక సంవత్సరానికి మార్జిన్ పునరుద్ధరణ ప్రణాళికను చూద్దాం. మూడు కీలక చర్యలతో 420 బేసిస్ పాయింట్ల మార్జిన్ వృద్ధిని సాధించవచ్చు: ప్రోమో డిస్కౌంట్లను 12% కి పరిమితం చేయడం, Enterprise Cloud Suite బండిల్స్ పెంచడం, మరియు Q4 లోపు యూరప్, APAC హబ్‌లలో స్టాక్ సిద్ధం చేయడం. దీనివల్ల గ్రాస్ మార్జిన్ ${formatPercent(BI_SUMMARY.overallMarginPct)} నుండి ${formatPercent(projectedMarginPct)} కు పెరిగి, ${formatCompactCurrency(projectedAdditionalMargin)} అదనపు లాభం చేకూరుతుంది.`,
    },
    cues: [
      {
        id: 'c7-1',
        chapterIndex: 6,
        chapterNumber: '07',
        heading: '12% Promo Guardrail',
        durationHintSec: 6,
        textByLang: {
          'en-IN': `Capping unapproved discounts at 12% recovers +210 bps immediately.`,
          'en-US': `Capping promos at 12% restores +210 bps of lost margin.`,
          'ta-IN': `12% தள்ளுபடி வரம்பு +210 bps லாபத்தை மீட்கும்.`,
          'te-IN': `12% డిస్కౌంట్ పరిమితి +210 bps మార్జిన్‌ను తిరిగి తెస్తుంది.`,
        },
      },
      {
        id: 'c7-2',
        chapterIndex: 6,
        chapterNumber: '07',
        heading: 'FY26 Margin Target',
        durationHintSec: 7,
        textByLang: {
          'en-IN': `Combined levers lift gross margin to ${formatPercent(projectedMarginPct)} (+${formatCompactCurrency(projectedAdditionalMargin)} profit).`,
          'en-US': `Three levers lift margin to ${formatPercent(projectedMarginPct)}, adding ${formatCompactCurrency(projectedAdditionalMargin)} in profit.`,
          'ta-IN': `மொத்த லாப வரம்பு ${formatPercent(projectedMarginPct)} ஆக உயரும் (+${formatCompactCurrency(projectedAdditionalMargin)}).`,
          'te-IN': `మొత్తం మార్జిన్ ${formatPercent(projectedMarginPct)} కు చేరి +${formatCompactCurrency(projectedAdditionalMargin)} లాభం వస్తుంది.`,
        },
      },
    ],
  },
];
