import React, { useEffect, useState } from 'react';
import {
  BarChart3,
  Check,
  Copy,
  Database,
  FileSpreadsheet,
  Play,
  ShieldCheck,
  StickyNote,
  Table2,
} from 'lucide-react';
import type { EvidenceColumn, StoryChapter } from '../types/story';
import { executeSqlAuditFilter, type LiveAuditResult } from '../services/sqlAuditEngine';
import { ChapterChart } from './ChapterChart';
import { cn, formatCurrency, formatNumber, formatPercent } from '../utils/format';

interface EvidenceDeckProps {
  chapter: StoryChapter;
}

const SLIDE_NOTES_STORAGE_KEY = 'queryflow_story_slide_notes_v1';

function formatCellValue(val: string | number, format?: EvidenceColumn['format']): string {
  if (typeof val === 'string') return val;
  if (format === 'currency') return formatCurrency(val, 0);
  if (format === 'percent') return formatPercent(val, 1);
  if (format === 'number') return formatNumber(val);
  return String(val);
}

export const EvidenceDeck: React.FC<EvidenceDeckProps> = ({ chapter }) => {
  const [vizMode, setVizMode] = useState<'chart' | 'table'>('chart');
  const [copiedSql, setCopiedSql] = useState<boolean>(false);
  const [activePresetIdx, setActivePresetIdx] = useState<number>(0);
  const [liveAudit, setLiveAudit] = useState<LiveAuditResult>(() =>
    executeSqlAuditFilter(chapter.sqlAudit.presetFilters?.[0])
  );
  const [customNotes, setCustomNotes] = useState<Record<string, string>>(() => {
    try {
      const raw = localStorage.getItem(SLIDE_NOTES_STORAGE_KEY);
      return raw ? (JSON.parse(raw) as Record<string, string>) : {};
    } catch {
      return {};
    }
  });

  // Sync SQL Audit preview & reset preset when chapter changes
  useEffect(() => {
    setActivePresetIdx(0);
    setLiveAudit(executeSqlAuditFilter(chapter.sqlAudit.presetFilters?.[0]));
    setCopiedSql(false);
  }, [chapter]);

  const handleRunAuditPreset = (idx: number) => {
    setActivePresetIdx(idx);
    const preset = chapter.sqlAudit.presetFilters?.[idx];
    setLiveAudit(executeSqlAuditFilter(preset));
  };

  const handleCopySql = async () => {
    try {
      await navigator.clipboard.writeText(chapter.sqlAudit.query);
      setCopiedSql(true);
      window.setTimeout(() => setCopiedSql(false), 1800);
    } catch {
      // Clipboard API unavailable in restricted contexts
    }
  };

  const handleNoteChange = (value: string) => {
    const next = { ...customNotes, [chapter.id]: value };
    setCustomNotes(next);
    try {
      localStorage.setItem(SLIDE_NOTES_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // Storage quota safe ignore
    }
  };

  const activeNoteValue = customNotes[chapter.id] ?? '';

  return (
    <div className="flex-1 overflow-y-auto px-5 py-5 lg:px-7 lg:py-6">
      <div className="mx-auto max-w-4xl space-y-5">
        {/* Chapter Header & Headline Takeaway */}
        <header className="space-y-3">
          <div className="flex flex-wrap items-center justify-between gap-2">
            <div className="flex items-center gap-2">
              <span className="inline-flex items-center rounded-md bg-brand-600 px-2 py-0.5 font-mono text-[11px] font-semibold text-white">
                {chapter.number}
              </span>
              <span className="inline-flex items-center rounded-md border border-canvas-border bg-white px-2.5 py-0.5 text-xs font-medium text-ink-700">
                {chapter.tag}
              </span>
            </div>

            <div className="inline-flex items-center gap-1.5 rounded-full border border-emerald-200 bg-emerald-50 px-2.5 py-0.5 text-[11px] font-semibold text-emerald-700">
              <ShieldCheck className="h-3.5 w-3.5" />
              <span>{chapter.confidenceLabel}</span>
            </div>
          </div>

          <div>
            <h1 className="text-xl font-bold tracking-tight text-ink-950 sm:text-2xl">
              {chapter.title}
            </h1>
            <p className="mt-1 text-sm text-ink-500">{chapter.subtitle}</p>
          </div>

          <div className="rounded-xl border border-brand-200/80 bg-gradient-to-r from-brand-50/80 to-white px-4 py-3 shadow-card">
            <p className="text-xs font-semibold uppercase tracking-wider text-brand-700">
              Key Evidence Takeaway
            </p>
            <p className="mt-1 text-sm font-medium leading-relaxed text-ink-900">
              {chapter.headlineTakeaway}
            </p>
          </div>
        </header>

        {/* KPI Summary Cards */}
        <section aria-label="KPI Summary Cards" className="grid grid-cols-1 gap-3 sm:grid-cols-2 2xl:grid-cols-4">
          {chapter.kpis.map((kpi) => {
            const deltaClass =
              kpi.deltaTone === 'positive'
                ? 'bg-emerald-50 text-emerald-700 border-emerald-200/80'
                : kpi.deltaTone === 'negative'
                  ? 'bg-rose-50 text-rose-700 border-rose-200/80'
                  : 'bg-canvas-subtle text-ink-700 border-canvas-border';

            return (
              <div
                key={kpi.id}
                className="rounded-xl border border-canvas-border bg-white p-3.5 shadow-card"
              >
                <p className="text-xs font-medium text-ink-500">{kpi.label}</p>
                <p className="mt-1.5 text-xl font-bold tracking-tight tabular-nums text-ink-950">
                  {kpi.value}
                </p>
                <div className="mt-2 flex flex-wrap items-center gap-1.5">
                  <span
                    className={cn(
                      'inline-flex items-center rounded-md border px-1.5 py-0.5 text-[11px] font-semibold tabular-nums',
                      deltaClass
                    )}
                  >
                    {kpi.delta}
                  </span>
                </div>
                <p className="mt-1.5 truncate text-[11px] text-ink-400">{kpi.benchmark}</p>
              </div>
            );
          })}
        </section>

        {/* Visualization & Evidence Table Card */}
        <section
          aria-label="Chart and Evidence Table"
          className="rounded-xl border border-canvas-border bg-white shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-3 border-b border-canvas-border px-4 py-3.5">
            <div>
              <h2 className="text-sm font-semibold text-ink-900">
                {vizMode === 'chart' ? chapter.chart.title : chapter.evidenceTable.title}
              </h2>
              <p className="text-xs text-ink-500">
                {vizMode === 'chart' ? chapter.chart.subtitle : chapter.evidenceTable.caption}
              </p>
            </div>

            <div className="inline-flex rounded-lg border border-canvas-border bg-canvas-subtle p-0.5">
              <button
                type="button"
                onClick={() => setVizMode('chart')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  vizMode === 'chart'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-ink-500 hover:text-ink-900'
                )}
              >
                <BarChart3 className="h-3.5 w-3.5" />
                <span>Chart</span>
              </button>
              <button
                type="button"
                onClick={() => setVizMode('table')}
                className={cn(
                  'inline-flex items-center gap-1.5 rounded-md px-2.5 py-1 text-xs font-medium transition-colors',
                  vizMode === 'table'
                    ? 'bg-white text-brand-700 shadow-sm'
                    : 'text-ink-500 hover:text-ink-900'
                )}
              >
                <Table2 className="h-3.5 w-3.5" />
                <span>Evidence Table</span>
              </button>
            </div>
          </div>

          <div className="p-4">
            {vizMode === 'chart' ? (
              <ChapterChart chart={chapter.chart} />
            ) : (
              <div className="overflow-x-auto">
                <table className="min-w-full divide-y divide-canvas-border text-xs">
                  <thead>
                    <tr className="bg-canvas-subtle/60">
                      {chapter.evidenceTable.columns.map((col) => (
                        <th
                          key={col.key}
                          className={cn(
                            'px-3 py-2 font-semibold text-ink-600',
                            col.align === 'right' ? 'text-right' : 'text-left'
                          )}
                        >
                          {col.label}
                        </th>
                      ))}
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-canvas-border/70">
                    {chapter.evidenceTable.rows.map((row, rowIdx) => (
                      <tr key={rowIdx} className="hover:bg-canvas-subtle/40">
                        {chapter.evidenceTable.columns.map((col) => (
                          <td
                            key={col.key}
                            className={cn(
                              'px-3 py-2.5 tabular-nums',
                              col.align === 'right'
                                ? 'whitespace-nowrap text-right font-mono text-ink-800'
                                : 'text-left font-medium text-ink-900'
                            )}
                          >
                            {formatCellValue(row[col.key] ?? '—', col.format)}
                          </td>
                        ))}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </div>
            )}
          </div>
        </section>

        {/* SQL Audit View Card */}
        <section
          aria-label="SQL Audit View"
          className="rounded-xl border border-canvas-border bg-white shadow-card"
        >
          <div className="flex flex-wrap items-center justify-between gap-2 border-b border-canvas-border px-4 py-3">
            <div className="flex items-center gap-2">
              <Database className="h-4 w-4 text-brand-600" />
              <h2 className="text-sm font-semibold text-ink-900">SQL Audit View</h2>
              <span className="rounded bg-canvas-subtle px-2 py-0.5 font-mono text-[11px] text-ink-600">
                {chapter.sqlAudit.sourceTable}
              </span>
            </div>

            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-ink-400">
                {chapter.sqlAudit.checksum} · {chapter.sqlAudit.executionMs}ms
              </span>
              <button
                type="button"
                onClick={handleCopySql}
                className="inline-flex items-center gap-1 rounded-md border border-canvas-border bg-white px-2.5 py-1 text-xs font-medium text-ink-700 hover:bg-canvas-subtle"
              >
                {copiedSql ? (
                  <>
                    <Check className="h-3.5 w-3.5 text-emerald-600" />
                    <span>Copied</span>
                  </>
                ) : (
                  <>
                    <Copy className="h-3.5 w-3.5" />
                    <span>Copy SQL</span>
                  </>
                )}
              </button>
            </div>
          </div>

          <div className="p-4 space-y-3.5">
            <pre className="overflow-x-auto rounded-lg bg-ink-950 p-3.5 font-mono text-xs leading-relaxed text-slate-100">
              <code>{chapter.sqlAudit.query}</code>
            </pre>

            <div className="flex flex-wrap items-center justify-between gap-2 text-xs text-ink-600">
              <p>{chapter.sqlAudit.lineageNote}</p>
              <span className="font-mono text-[11px] text-ink-400">
                Verified {chapter.sqlAudit.verifiedAt}
              </span>
            </div>

            {/* Interactive Live Row-Level Audit Filter */}
            {chapter.sqlAudit.presetFilters && chapter.sqlAudit.presetFilters.length > 0 && (
              <div className="rounded-lg border border-canvas-border bg-canvas-subtle/50 p-3">
                <div className="flex flex-wrap items-center justify-between gap-2">
                  <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-800">
                    <FileSpreadsheet className="h-3.5 w-3.5 text-brand-600" />
                    <span>Live Ledger Audit Slice</span>
                  </div>

                  <div className="flex flex-wrap items-center gap-1.5">
                    {chapter.sqlAudit.presetFilters.map((preset, idx) => (
                      <button
                        key={preset.label}
                        type="button"
                        onClick={() => handleRunAuditPreset(idx)}
                        className={cn(
                          'inline-flex items-center gap-1 rounded-md border px-2 py-1 text-[11px] font-medium transition-colors',
                          activePresetIdx === idx
                            ? 'border-brand-300 bg-brand-50 text-brand-700'
                            : 'border-canvas-border bg-white text-ink-600 hover:bg-slate-50'
                        )}
                      >
                        <Play className="h-2.5 w-2.5 fill-current" />
                        <span>{preset.label}</span>
                      </button>
                    ))}
                  </div>
                </div>

                <div className="mt-2.5 grid grid-cols-2 gap-2 sm:grid-cols-4">
                  <div className="rounded-md bg-white px-2.5 py-2 border border-canvas-border/80">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Matched Rows</p>
                    <p className="font-mono text-xs font-semibold tabular-nums text-ink-900">
                      {formatNumber(liveAudit.matchedRows)}
                    </p>
                  </div>
                  <div className="rounded-md bg-white px-2.5 py-2 border border-canvas-border/80">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Net Revenue</p>
                    <p className="font-mono text-xs font-semibold tabular-nums text-ink-900">
                      {formatCurrency(liveAudit.totalNetRevenue, 0)}
                    </p>
                  </div>
                  <div className="rounded-md bg-white px-2.5 py-2 border border-canvas-border/80">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Margin %</p>
                    <p className="font-mono text-xs font-semibold tabular-nums text-ink-900">
                      {formatPercent(liveAudit.marginPct, 1)}
                    </p>
                  </div>
                  <div className="rounded-md bg-white px-2.5 py-2 border border-canvas-border/80">
                    <p className="text-[10px] uppercase tracking-wide text-ink-400">Query Time</p>
                    <p className="font-mono text-xs font-semibold tabular-nums text-ink-900">
                      {liveAudit.elapsedMs} ms
                    </p>
                  </div>
                </div>

                <div className="mt-2.5 overflow-x-auto">
                  <table className="min-w-full divide-y divide-canvas-border/80 text-[11px]">
                    <thead>
                      <tr className="text-ink-500">
                        <th className="py-1.5 pr-3 text-left font-medium">Order ID</th>
                        <th className="py-1.5 px-2 text-left font-medium">Date</th>
                        <th className="py-1.5 px-2 text-left font-medium">Region</th>
                        <th className="py-1.5 px-2 text-left font-medium">Segment</th>
                        <th className="py-1.5 px-2 text-right font-medium">Disc %</th>
                        <th className="py-1.5 pl-2 text-right font-medium">Net Rev</th>
                      </tr>
                    </thead>
                    <tbody className="divide-y divide-canvas-border/60">
                      {liveAudit.sampleRows.slice(0, 4).map((r) => (
                        <tr key={r.order_id}>
                          <td className="py-1.5 pr-3 font-mono font-medium text-ink-800">{r.order_id}</td>
                          <td className="py-1.5 px-2 font-mono text-ink-600">{r.order_date}</td>
                          <td className="py-1.5 px-2 text-ink-700">{r.region}</td>
                          <td className="py-1.5 px-2 text-ink-700">{r.segment}</td>
                          <td className="py-1.5 px-2 text-right font-mono tabular-nums text-ink-600">
                            {r.discount_pct}%
                          </td>
                          <td className="py-1.5 pl-2 text-right font-mono font-semibold tabular-nums text-ink-900">
                            {formatCurrency(r.net_revenue, 0)}
                          </td>
                        </tr>
                      ))}
                    </tbody>
                  </table>
                </div>
              </div>
            )}
          </div>
        </section>

        {/* Slide Notes Sync Card */}
        <section
          aria-label="Slide Notes Sync"
          className="rounded-xl border border-canvas-border bg-white p-4 shadow-card space-y-3"
        >
          <div className="flex items-center justify-between">
            <div className="flex items-center gap-2">
              <StickyNote className="h-4 w-4 text-brand-600" />
              <h2 className="text-sm font-semibold text-ink-900">
                Slide Notes Sync · Chapter {chapter.number}
              </h2>
            </div>
            <span className="text-[11px] font-medium text-ink-400">
              Synced to active chapter
            </span>
          </div>

          <div className="grid grid-cols-1 gap-3 md:grid-cols-2">
            <div className="rounded-lg border border-canvas-border bg-canvas-subtle/50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Presenter Talking Point
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-800">
                {chapter.slideNotes.talkingPoint}
              </p>
            </div>

            <div className="rounded-lg border border-canvas-border bg-canvas-subtle/50 p-3">
              <p className="text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Board Prep & Caveat
              </p>
              <p className="mt-1 text-xs leading-relaxed text-ink-800">
                {chapter.slideNotes.boardQuestion}
              </p>
              <p className="mt-1.5 text-[11px] text-ink-500">
                Caveat: {chapter.slideNotes.caveat}
              </p>
            </div>
          </div>

          <div>
            <label
              htmlFor={`presenter-note-${chapter.id}`}
              className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500"
            >
              Personal Presenter Scratchpad (Saved Locally)
            </label>
            <textarea
              id={`presenter-note-${chapter.id}`}
              rows={2}
              value={activeNoteValue}
              onChange={(e) => handleNoteChange(e.target.value)}
              placeholder={`Add presenter cues or follow-ups for Chapter ${chapter.number}…`}
              className="mt-1.5 w-full rounded-lg border border-canvas-border bg-canvas-subtle/30 px-3 py-2 text-xs text-ink-900 placeholder:text-ink-400 focus:border-brand-500 focus:bg-white focus:outline-none"
            />
          </div>
        </section>
      </div>
    </div>
  );
};
