export type LanguageCode = 'en-IN' | 'en-US' | 'ta-IN' | 'te-IN';

export interface LanguageOption {
  code: LanguageCode;
  label: string;
  shortLabel: string;
  nativeName: string;
  regionNote: string;
}

export interface KpiMetric {
  id: string;
  label: string;
  value: string;
  delta: string;
  deltaTone: 'positive' | 'negative' | 'neutral';
  benchmark: string;
}

export type ChartKind = 'area' | 'bar' | 'composed' | 'horizontalBar';

export interface ChartSeriesSpec {
  dataKey: string;
  name: string;
  color: string;
  type?: 'bar' | 'line' | 'area';
  yAxisId?: 'left' | 'right';
  unit?: 'currency' | 'percent' | 'number';
}

export interface ChapterChartSpec {
  title: string;
  subtitle: string;
  kind: ChartKind;
  xKey: string;
  leftUnit: 'currency' | 'percent' | 'number';
  rightUnit?: 'currency' | 'percent' | 'number';
  data: Array<Record<string, string | number>>;
  series: ChartSeriesSpec[];
}

export interface EvidenceColumn {
  key: string;
  label: string;
  align?: 'left' | 'right';
  format?: 'currency' | 'percent' | 'number' | 'text' | 'badge';
}

export interface ChapterEvidenceTable {
  title: string;
  caption: string;
  columns: EvidenceColumn[];
  rows: Array<Record<string, string | number>>;
}

export interface SqlAuditPresetFilter {
  label: string;
  region?: BiOrderRow['region'];
  segment?: BiOrderRow['segment'];
  minDiscount?: number;
}

export interface SqlAuditSpec {
  query: string;
  sourceTable: string;
  rowsScanned: number;
  executionMs: number;
  verifiedAt: string;
  checksum: string;
  lineageNote: string;
  presetFilters?: SqlAuditPresetFilter[];
}

export interface TranscriptCue {
  id: string;
  chapterIndex: number;
  chapterNumber: string;
  heading: string;
  textByLang: Record<LanguageCode, string>;
  durationHintSec: number;
}

export interface StoryChapter {
  id: string;
  index: number;
  number: string;
  shortTitle: string;
  title: string;
  subtitle: string;
  tag: string;
  headlineTakeaway: string;
  confidenceLabel: string;
  kpis: KpiMetric[];
  chart: ChapterChartSpec;
  evidenceTable: ChapterEvidenceTable;
  sqlAudit: SqlAuditSpec;
  slideNotes: {
    talkingPoint: string;
    boardQuestion: string;
    caveat: string;
  };
  scripts: Record<LanguageCode, string>;
  cues: TranscriptCue[];
  customAudioUrl?: string;
  customAudioByLang?: Partial<Record<LanguageCode, string>>;
}

export interface CustomAudioAttachment {
  url: string;
  fileName: string;
  source: 'upload' | 'recording';
  createdAt: string;
}

export type CustomAudioMap = Record<string, Partial<Record<LanguageCode, CustomAudioAttachment>>>;

export interface BiOrderRow {
  order_id: string;
  order_date: string;
  month: string;
  month_label: string;
  quarter: 'Q1' | 'Q2' | 'Q3' | 'Q4';
  half: 'H1' | 'H2';
  region: 'North America' | 'Europe' | 'Asia Pacific' | 'Latin America';
  segment: 'Enterprise' | 'Mid-Market' | 'SMB' | 'Direct Consumer';
  category: 'Cloud Suite' | 'Displays' | 'Audio' | 'Peripherals' | 'Accessories';
  channel: 'Direct Sales' | 'Self-Serve Web' | 'Partner Channel';
  quantity: number;
  gross_revenue: number;
  discount_pct: number;
  net_revenue: number;
  cogs: number;
  gross_margin: number;
  dispatch_days: number;
  refunded: boolean;
}

export interface TtsApiResponse {
  available: boolean;
  audioBase64?: string;
  mimeType?: string;
  cached?: boolean;
}

export interface StoryInsightResponse {
  mode: 'gemini' | 'offline-fallback';
  chapterId: string;
  answer: string;
  bulletPoints: string[];
  groundedMetrics: string[];
}

export interface WorkspaceSessionResponse {
  mode: 'local-demo' | 'auth-required';
  authenticated: boolean;
  geminiConfigured: boolean;
  workspace: {
    name: string;
    user: string;
    role: string;
    datasetName: string;
  };
}
