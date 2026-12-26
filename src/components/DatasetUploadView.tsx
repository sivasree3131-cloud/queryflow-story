import React, { useRef, useState } from 'react';
import {
  AlertCircle,
  ArrowRight,
  CheckCircle2,
  Database,
  FileSpreadsheet,
  Upload,
} from 'lucide-react';
import type { UploadedDataset } from '../types/auth';
import {
  buildDefaultSampleDataset,
  buildSaasSampleDataset,
  parseUploadedFile,
} from '../services/datasetStoryGenerator';
import { cn, formatNumber } from '../utils/format';

interface DatasetUploadViewProps {
  activeDataset: UploadedDataset;
  onDatasetSelected: (dataset: UploadedDataset) => void;
  onGenerateStory: (dataset: UploadedDataset) => void;
}

export const DatasetUploadView: React.FC<DatasetUploadViewProps> = ({
  activeDataset,
  onDatasetSelected,
  onGenerateStory,
}) => {
  const fileInputRef = useRef<HTMLInputElement | null>(null);
  const [dragging, setDragging] = useState<boolean>(false);
  const [parsing, setParsing] = useState<boolean>(false);
  const [error, setError] = useState<string | null>(null);

  const handleFile = async (file: File) => {
    setError(null);
    setParsing(true);
    try {
      const parsed = await parseUploadedFile(file);
      onDatasetSelected(parsed);
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to parse the uploaded file.');
    } finally {
      setParsing(false);
    }
  };

  const handleDrop = (e: React.DragEvent<HTMLDivElement>) => {
    e.preventDefault();
    setDragging(false);
    const file = e.dataTransfer.files?.[0];
    if (file) {
      void handleFile(file);
    }
  };

  const handlePickSample = (kind: 'commerce' | 'saas') => {
    setError(null);
    const ds = kind === 'commerce' ? buildDefaultSampleDataset() : buildSaasSampleDataset();
    onDatasetSelected(ds);
  };

  const previewColumns = activeDataset.columns.slice(0, 7);
  const previewRows = activeDataset.rows.slice(0, 5);

  return (
    <div className="flex-1 overflow-y-auto bg-canvas-app px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-5xl space-y-6">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              Workflow A · Dataset Ingestion
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-ink-950 sm:text-2xl">
              Upload Dataset & Generate Story
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Upload a CSV, JSON, or Excel/XLSX file — or pick a sample dataset — then review the
              column profile before generating your 7-chapter story deck.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onGenerateStory(activeDataset)}
            className="btn-primary-brand inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white"
          >
            <span>Generate 7-Chapter Story Deck</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Upload Dropzone & Sample Picker */}
        <div className="grid grid-cols-1 gap-4 lg:grid-cols-12">
          <div
            onDragOver={(e) => {
              e.preventDefault();
              setDragging(true);
            }}
            onDragLeave={() => setDragging(false)}
            onDrop={handleDrop}
            className={cn(
              'lg:col-span-8 flex flex-col items-center justify-center rounded-2xl border-2 border-dashed bg-white p-8 text-center transition-colors',
              dragging ? 'border-brand-500 bg-brand-50/40' : 'border-canvas-border hover:border-brand-300'
            )}
          >
            <input
              ref={fileInputRef}
              type="file"
              accept=".csv,.json,.xlsx,.xls"
              onChange={(e) => {
                const file = e.target.files?.[0];
                if (file) {
                  void handleFile(file);
                }
                e.target.value = '';
              }}
              className="hidden"
            />
            <div className="flex h-12 w-12 items-center justify-center rounded-xl bg-brand-50 text-brand-600">
              <Upload className="h-6 w-6" />
            </div>
            <p className="mt-3 text-sm font-semibold text-ink-900">
              {parsing ? 'Parsing and profiling dataset…' : 'Drop a CSV, JSON, or Excel file here'}
            </p>
            <p className="mt-1 text-xs text-ink-500">
              Supports .csv, .json, .xlsx, and .xls files processed locally in your browser.
            </p>
            <button
              type="button"
              onClick={() => fileInputRef.current?.click()}
              disabled={parsing}
              className="mt-4 inline-flex items-center gap-1.5 rounded-lg border border-canvas-border bg-white px-4 py-2 text-xs font-semibold text-ink-800 hover:bg-canvas-subtle"
            >
              <FileSpreadsheet className="h-4 w-4 text-brand-600" />
              <span>Browse Local File</span>
            </button>
          </div>

          <div className="lg:col-span-4 flex flex-col gap-3 rounded-2xl border border-canvas-border bg-white p-5 shadow-card">
            <h2 className="text-xs font-semibold uppercase tracking-wider text-ink-500">
              Sample Datasets
            </h2>

            <button
              type="button"
              onClick={() => handlePickSample('commerce')}
              className={cn(
                'rounded-xl border p-3.5 text-left transition-colors',
                activeDataset.id === 'sample-orders-fy25'
                  ? 'border-brand-300 bg-brand-50/50'
                  : 'border-canvas-border hover:bg-canvas-subtle'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-900">FY 2025 Commerce Orders</span>
                <Database className="h-3.5 w-3.5 text-brand-600" />
              </div>
              <p className="mt-1 text-[11px] text-ink-500">1,200 rows · Revenue, discounts & SLA</p>
            </button>

            <button
              type="button"
              onClick={() => handlePickSample('saas')}
              className={cn(
                'rounded-xl border p-3.5 text-left transition-colors',
                activeDataset.id === 'sample-saas-telemetry'
                  ? 'border-brand-300 bg-brand-50/50'
                  : 'border-canvas-border hover:bg-canvas-subtle'
              )}
            >
              <div className="flex items-center justify-between">
                <span className="text-xs font-semibold text-ink-900">SaaS Accounts Telemetry</span>
                <Database className="h-3.5 w-3.5 text-emerald-600" />
              </div>
              <p className="mt-1 text-[11px] text-ink-500">240 rows · MRR, ARR, expansion & churn</p>
            </button>
          </div>
        </div>

        {error && (
          <div className="flex items-center gap-2 rounded-xl border border-rose-200 bg-rose-50 px-4 py-3 text-xs font-medium text-rose-700">
            <AlertCircle className="h-4 w-4 shrink-0" />
            <span>{error}</span>
          </div>
        )}

        {/* Active Dataset Column Profile */}
        <section className="rounded-2xl border border-canvas-border bg-white shadow-card overflow-hidden">
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-canvas-border px-5 py-3.5">
            <div className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-600" />
              <h2 className="text-sm font-semibold text-ink-900">
                Column Profile · {activeDataset.name}
              </h2>
            </div>
            <span className="font-mono text-xs text-ink-500">
              {formatNumber(activeDataset.rowCount)} rows · {activeDataset.columns.length} columns ·{' '}
              {activeDataset.sourceType.toUpperCase()}
            </span>
          </div>

          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-canvas-border text-xs">
              <thead className="bg-canvas-subtle/60">
                <tr>
                  <th className="px-4 py-2.5 text-left font-semibold text-ink-600">Column</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-ink-600">Type</th>
                  <th className="px-4 py-2.5 text-right font-semibold text-ink-600">Nulls</th>
                  <th className="px-4 py-2.5 text-right font-semibold text-ink-600">Unique</th>
                  <th className="px-4 py-2.5 text-left font-semibold text-ink-600">Range / Sample Values</th>
                </tr>
              </thead>
              <tbody className="divide-y divide-canvas-border/70">
                {activeDataset.columns.map((col) => (
                  <tr key={col.name} className="hover:bg-canvas-subtle/40">
                    <td className="px-4 py-2.5 font-mono font-medium text-ink-900">{col.name}</td>
                    <td className="px-4 py-2.5">
                      <span
                        className={cn(
                          'inline-flex rounded px-1.5 py-0.5 font-mono text-[10px] font-semibold uppercase',
                          col.type === 'number'
                            ? 'bg-brand-50 text-brand-700'
                            : col.type === 'date'
                              ? 'bg-amber-50 text-amber-700'
                              : col.type === 'boolean'
                                ? 'bg-emerald-50 text-emerald-700'
                                : 'bg-canvas-subtle text-ink-700'
                        )}
                      >
                        {col.type}
                      </span>
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink-700">
                      {col.nullCount}
                    </td>
                    <td className="px-4 py-2.5 text-right font-mono tabular-nums text-ink-700">
                      {col.uniqueCount}
                    </td>
                    <td className="px-4 py-2.5 text-ink-600">
                      {col.type === 'number' && col.min !== undefined && col.max !== undefined
                        ? `min ${col.min} · avg ${col.avg} · max ${col.max}`
                        : col.sampleValues.join(', ') || '—'}
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>

        {/* Data Preview Table */}
        <section className="rounded-2xl border border-canvas-border bg-white shadow-card overflow-hidden">
          <div className="border-b border-canvas-border px-5 py-3">
            <h2 className="text-sm font-semibold text-ink-900">Data Preview (First 5 Rows)</h2>
          </div>
          <div className="overflow-x-auto">
            <table className="min-w-full divide-y divide-canvas-border text-xs">
              <thead className="bg-canvas-subtle/60">
                <tr>
                  {previewColumns.map((col) => (
                    <th key={col.name} className="whitespace-nowrap px-4 py-2 text-left font-mono font-semibold text-ink-600">
                      {col.name}
                    </th>
                  ))}
                </tr>
              </thead>
              <tbody className="divide-y divide-canvas-border/70">
                {previewRows.map((row, idx) => (
                  <tr key={idx} className="hover:bg-canvas-subtle/30">
                    {previewColumns.map((col) => (
                      <td key={col.name} className="whitespace-nowrap px-4 py-2 text-ink-700 tabular-nums">
                        {row[col.name] === null || row[col.name] === undefined
                          ? '—'
                          : String(row[col.name])}
                      </td>
                    ))}
                  </tr>
                ))}
              </tbody>
            </table>
          </div>
        </section>
      </div>
    </div>
  );
};
