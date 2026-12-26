import React from 'react';
import {
  ArrowRight,
  BarChart3,
  BookOpen,
  Database,
  LayoutDashboard,
  Upload,
} from 'lucide-react';
import type { AuthUser, UploadedDataset, WorkspaceView } from '../types/auth';
import { formatNumber } from '../utils/format';

interface WorkspaceHubProps {
  user: AuthUser;
  activeDataset: UploadedDataset;
  activeDeckTitle: string;
  onNavigate: (view: WorkspaceView) => void;
  onOpenDefaultAuditDeck: () => void;
}

export const WorkspaceHub: React.FC<WorkspaceHubProps> = ({
  user,
  activeDataset,
  activeDeckTitle,
  onNavigate,
  onOpenDefaultAuditDeck,
}) => {
  return (
    <div className="flex-1 overflow-y-auto bg-canvas-app px-4 py-8 lg:px-8 lg:py-10">
      <div className="mx-auto max-w-5xl space-y-8">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-600">
              QueryFlow Story Workspace
            </p>
            <h1 className="mt-1 text-2xl font-bold tracking-tight text-ink-950 sm:text-3xl">
              Welcome back, {user.name}
            </h1>
            <p className="mt-1.5 max-w-2xl text-sm text-ink-500">
              Choose how you want to create your next 7-chapter evidence story deck — upload a
              dataset directly or design an interactive KPI dashboard first.
            </p>
          </div>

          <button
            type="button"
            onClick={onOpenDefaultAuditDeck}
            className="inline-flex items-center gap-2 rounded-lg border border-canvas-border bg-white px-4 py-2 text-xs font-semibold text-ink-800 shadow-card hover:bg-canvas-subtle transition-colors"
          >
            <BookOpen className="h-4 w-4 text-brand-600" />
            <span>Open Current Story Deck</span>
          </button>
        </div>

        {/* Dual Entry Cards */}
        <div className="grid grid-cols-1 gap-5 md:grid-cols-2">
          {/* Flow A: Upload Dataset -> Generate Story */}
          <div className="group flex flex-col justify-between rounded-2xl border border-canvas-border bg-white p-6 shadow-card transition-all hover:border-brand-300 hover:shadow-elevated">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-brand-50 text-brand-600 border border-brand-200/70">
                <Upload className="h-5 w-5" />
              </div>
              <span className="mt-4 inline-flex items-center rounded-md bg-canvas-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-600">
                Workflow A
              </span>
              <h2 className="mt-2 text-lg font-bold tracking-tight text-ink-950">
                Upload Dataset → Generate Story
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
                Import CSV, JSON, or Excel/XLSX files (or choose a curated sample dataset).
                QueryFlow validates and profiles every column, then generates a narrated 7-chapter
                evidence deck automatically.
              </p>

              <ul className="mt-4 space-y-1.5 text-xs text-ink-600">
                <li>• Supports .csv, .json, .xlsx, and .xls files</li>
                <li>• Automatic column type inference & null-rate profiling</li>
                <li>• Instant 7-chapter KPI, chart, SQL audit & script generation</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('upload')}
              className="btn-primary-brand mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white"
            >
              <span>Upload Dataset</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>

          {/* Flow B: Create Dashboard -> Generate Story */}
          <div className="group flex flex-col justify-between rounded-2xl border border-canvas-border bg-white p-6 shadow-card transition-all hover:border-brand-300 hover:shadow-elevated">
            <div>
              <div className="flex h-11 w-11 items-center justify-center rounded-xl bg-emerald-50 text-emerald-600 border border-emerald-200/70">
                <LayoutDashboard className="h-5 w-5" />
              </div>
              <span className="mt-4 inline-flex items-center rounded-md bg-canvas-subtle px-2 py-0.5 text-[11px] font-semibold text-ink-600">
                Workflow B
              </span>
              <h2 className="mt-2 text-lg font-bold tracking-tight text-ink-950">
                Create Dashboard → Generate Story
              </h2>
              <p className="mt-1.5 text-sm leading-relaxed text-ink-500">
                Configure custom KPI cards, chart widgets, and live SQL/query filters in the
                interactive dashboard builder, then turn that exact dashboard state into a
                synchronized 7-chapter story.
              </p>

              <ul className="mt-4 space-y-1.5 text-xs text-ink-600">
                <li>• Live SQL WHERE filter builder with matched-row previews</li>
                <li>• Configurable Bar, Area & Composed chart widgets</li>
                <li>• One-click handoff to 60/40 Evidence Scrollytelling</li>
              </ul>
            </div>

            <button
              type="button"
              onClick={() => onNavigate('dashboard')}
              className="mt-6 inline-flex w-full items-center justify-center gap-2 rounded-lg border border-ink-900 bg-ink-900 px-4 py-2.5 text-xs font-semibold text-white hover:bg-ink-950 transition-colors"
            >
              <span>Open Dashboard Builder</span>
              <ArrowRight className="h-4 w-4" />
            </button>
          </div>
        </div>

        {/* Active Context Summary Strip */}
        <div className="grid grid-cols-1 gap-3 rounded-xl border border-canvas-border bg-white p-4 shadow-card sm:grid-cols-3">
          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-brand-50 text-brand-600">
              <Database className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-ink-400">Active Dataset</p>
              <p className="truncate text-xs font-semibold text-ink-900">{activeDataset.name}</p>
            </div>
          </div>

          <div className="flex items-center gap-3">
            <div className="flex h-9 w-9 shrink-0 items-center justify-center rounded-lg bg-canvas-subtle text-ink-600">
              <BarChart3 className="h-4 w-4" />
            </div>
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-ink-400">Profiled Volume</p>
              <p className="text-xs font-semibold text-ink-900 tabular-nums">
                {formatNumber(activeDataset.rowCount)} rows · {activeDataset.columns.length} columns
              </p>
            </div>
          </div>

          <div className="flex items-center justify-between gap-2">
            <div className="min-w-0">
              <p className="text-[11px] font-medium text-ink-400">Ready Story Deck</p>
              <p className="truncate text-xs font-semibold text-ink-900">{activeDeckTitle}</p>
            </div>
            <button
              type="button"
              onClick={() => onNavigate('story')}
              className="shrink-0 rounded-md border border-brand-200 bg-brand-50 px-2.5 py-1 text-[11px] font-semibold text-brand-700 hover:bg-brand-100"
            >
              Present
            </button>
          </div>
        </div>
      </div>
    </div>
  );
};
