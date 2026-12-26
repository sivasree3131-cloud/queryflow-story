export type AuthProvider = 'email' | 'google' | 'linkedin' | 'github' | 'apple' | 'guest';

export interface AuthUser {
  id: string;
  name: string;
  email: string;
  provider: AuthProvider;
  role: string;
  signedInAt: string;
}

export interface OAuthProviderAvailability {
  google: boolean;
  linkedin: boolean;
  github: boolean;
  apple: boolean;
}

export type WorkspaceView = 'hub' | 'upload' | 'dashboard' | 'story';

export type DatasetColumnType = 'number' | 'string' | 'date' | 'boolean';

export type DataRecord = Record<string, string | number | boolean | null>;

export interface UploadedColumnProfile {
  name: string;
  type: DatasetColumnType;
  nullCount: number;
  uniqueCount: number;
  sampleValues: string[];
  min?: number;
  max?: number;
  avg?: number;
}

export interface UploadedDataset {
  id: string;
  name: string;
  sourceType: 'sample' | 'csv' | 'json' | 'xlsx';
  rowCount: number;
  rows: DataRecord[];
  columns: UploadedColumnProfile[];
  uploadedAt: string;
}

export type DashboardAggregation = 'sum' | 'avg' | 'count' | 'max';

export interface DashboardKpiConfig {
  id: string;
  label: string;
  column: string;
  aggregation: DashboardAggregation;
}

export interface DashboardWidgetConfig {
  id: string;
  title: string;
  chartKind: 'bar' | 'area' | 'composed';
  dimensionCol: string;
  metricCol: string;
  aggregation: 'sum' | 'avg' | 'count';
  color: string;
}

export interface DashboardState {
  id: string;
  name: string;
  datasetId: string;
  datasetName: string;
  filterColumn: string;
  filterValue: string;
  kpis: DashboardKpiConfig[];
  widgets: DashboardWidgetConfig[];
}
