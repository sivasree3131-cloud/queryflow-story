import React, { useMemo, useState } from 'react';
import { ArrowRight, Filter, Plus, Trash2 } from 'lucide-react';
import type {
  DashboardAggregation,
  DashboardKpiConfig,
  DashboardState,
  DashboardWidgetConfig,
  UploadedDataset,
} from '../types/auth';
import { aggregateValue, groupRowsByDimension } from '../services/datasetStoryGenerator';
import { ChapterChart } from './ChapterChart';
import { formatCurrency, formatNumber } from '../utils/format';

interface DashboardBuilderViewProps {
  availableDatasets: UploadedDataset[];
  activeDataset: UploadedDataset;
  onSelectDataset: (datasetId: string) => void;
  onGenerateStoryFromDashboard: (dashboard: DashboardState, dataset: UploadedDataset) => void;
}

const WIDGET_COLORS = ['#4F46E5', '#0EA5E9', '#10B981', '#F59E0B'];

function buildInitialDashboard(dataset: UploadedDataset): DashboardState {
  const numCols = dataset.columns.filter((c) => c.type === 'number');
  const catCols = dataset.columns.filter((c) => c.type === 'string' && c.uniqueCount >= 2 && c.uniqueCount <= 30);
  const firstNum = numCols[0]?.name ?? dataset.columns[0]?.name ?? 'count';
  const secondNum = numCols[1]?.name ?? firstNum;
  const firstCat = catCols[0]?.name ?? dataset.columns[0]?.name ?? '';
  const secondCat = catCols[1]?.name ?? firstCat;

  return {
    id: `dash-${dataset.id}`,
    name: `${dataset.name} Executive Dashboard`,
    datasetId: dataset.id,
    datasetName: dataset.name,
    filterColumn: firstCat,
    filterValue: '__ALL__',
    kpis: [
      { id: 'kpi-1', label: `Total ${firstNum}`, column: firstNum, aggregation: 'sum' },
      { id: 'kpi-2', label: `Average ${firstNum}`, column: firstNum, aggregation: 'avg' },
      { id: 'kpi-3', label: 'Record Count', column: firstNum, aggregation: 'count' },
      { id: 'kpi-4', label: `Peak ${secondNum}`, column: secondNum, aggregation: 'max' },
    ],
    widgets: [
      {
        id: 'w-1',
        title: `${firstNum} by ${firstCat}`,
        chartKind: 'bar',
        dimensionCol: firstCat,
        metricCol: firstNum,
        aggregation: 'sum',
        color: '#4F46E5',
      },
      {
        id: 'w-2',
        title: `${secondNum} by ${secondCat}`,
        chartKind: 'area',
        dimensionCol: secondCat,
        metricCol: secondNum,
        aggregation: 'avg',
        color: '#0EA5E9',
      },
    ],
  };
}

export const DashboardBuilderView: React.FC<DashboardBuilderViewProps> = ({
  availableDatasets,
  activeDataset,
  onSelectDataset,
  onGenerateStoryFromDashboard,
}) => {
  const [dashboard, setDashboard] = useState<DashboardState>(() =>
    buildInitialDashboard(activeDataset)
  );

  // Keep dashboard synced cleanly if activeDataset changes from outside
  React.useEffect(() => {
    setDashboard((prev) =>
      prev.datasetId === activeDataset.id ? prev : buildInitialDashboard(activeDataset)
    );
  }, [activeDataset]);

  const numericCols = useMemo(
    () => activeDataset.columns.filter((c) => c.type === 'number').map((c) => c.name),
    [activeDataset]
  );
  const dimensionCols = useMemo(
    () =>
      activeDataset.columns
        .filter((c) => c.type === 'string' || c.type === 'date')
        .map((c) => c.name),
    [activeDataset]
  );
  const allCols = useMemo(() => activeDataset.columns.map((c) => c.name), [activeDataset]);

  const filterOptions = useMemo(() => {
    if (!dashboard.filterColumn) return [];
    const unique = new Set<string>();
    activeDataset.rows.forEach((row) => {
      const val = row[dashboard.filterColumn];
      if (val !== null && val !== undefined && String(val).trim() !== '') {
        unique.add(String(val));
      }
    });
    return Array.from(unique).sort().slice(0, 40);
  }, [activeDataset, dashboard.filterColumn]);

  const filteredRows = useMemo(() => {
    if (!dashboard.filterColumn || !dashboard.filterValue || dashboard.filterValue === '__ALL__') {
      return activeDataset.rows;
    }
    return activeDataset.rows.filter(
      (r) => String(r[dashboard.filterColumn] ?? '') === dashboard.filterValue
    );
  }, [activeDataset, dashboard.filterColumn, dashboard.filterValue]);

  const updateKpi = (id: string, patch: Partial<DashboardKpiConfig>) => {
    setDashboard((prev) => ({
      ...prev,
      kpis: prev.kpis.map((k) => (k.id === id ? { ...k, ...patch } : k)),
    }));
  };

  const updateWidget = (id: string, patch: Partial<DashboardWidgetConfig>) => {
    setDashboard((prev) => ({
      ...prev,
      widgets: prev.widgets.map((w) => (w.id === id ? { ...w, ...patch } : w)),
    }));
  };

  const addWidget = () => {
    const dim = dimensionCols[0] ?? allCols[0] ?? '';
    const metric = numericCols[0] ?? allCols[0] ?? '';
    const color = WIDGET_COLORS[dashboard.widgets.length % WIDGET_COLORS.length];
    setDashboard((prev) => ({
      ...prev,
      widgets: [
        ...prev.widgets,
        {
          id: `w-${Date.now()}`,
          title: `${metric} by ${dim}`,
          chartKind: 'bar',
          dimensionCol: dim,
          metricCol: metric,
          aggregation: 'sum',
          color,
        },
      ],
    }));
  };

  const removeWidget = (id: string) => {
    setDashboard((prev) => ({
      ...prev,
      widgets: prev.widgets.length > 1 ? prev.widgets.filter((w) => w.id !== id) : prev.widgets,
    }));
  };

  const isCurrencyLike = (col: string) => /rev|sales|amount|price|cost|margin|arr|mrr|total|profit/i.test(col);

  return (
    <div className="flex-1 overflow-y-auto bg-canvas-app px-4 py-6 lg:px-8">
      <div className="mx-auto max-w-6xl space-y-6">
        {/* Header & Primary Action */}
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wider text-emerald-600">
              Workflow B · Interactive Dashboard Builder
            </p>
            <h1 className="mt-1 text-xl font-bold tracking-tight text-ink-950 sm:text-2xl">
              Create Dashboard & Generate Story
            </h1>
            <p className="mt-1 text-sm text-ink-500">
              Configure KPI metrics, chart widgets, and SQL/query filters — then generate a
              synchronized 7-chapter story deck directly from this dashboard state.
            </p>
          </div>

          <button
            type="button"
            onClick={() => onGenerateStoryFromDashboard(dashboard, activeDataset)}
            className="btn-primary-brand inline-flex items-center gap-2 rounded-lg px-4 py-2.5 text-xs font-semibold text-white"
          >
            <span>Generate Story from Dashboard</span>
            <ArrowRight className="h-4 w-4" />
          </button>
        </div>

        {/* Dashboard Metadata & SQL/Query Filter Bar */}
        <section className="rounded-2xl border border-canvas-border bg-white p-4 shadow-card space-y-4">
          <div className="grid grid-cols-1 gap-3 md:grid-cols-4">
            <div className="md:col-span-2">
              <label htmlFor="dash-name" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Dashboard Title
              </label>
              <input
                id="dash-name"
                type="text"
                value={dashboard.name}
                onChange={(e) => setDashboard((prev) => ({ ...prev, name: e.target.value }))}
                className="mt-1 w-full rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs font-medium text-ink-900 focus:border-brand-500 focus:outline-none"
              />
            </div>

            <div className="md:col-span-2">
              <label htmlFor="dash-dataset" className="block text-[11px] font-semibold uppercase tracking-wider text-ink-500">
                Source Dataset
              </label>
              <select
                id="dash-dataset"
                value={activeDataset.id}
                onChange={(e) => onSelectDataset(e.target.value)}
                className="mt-1 w-full rounded-lg border border-canvas-border bg-white px-3 py-2 text-xs font-medium text-ink-900 focus:border-brand-500 focus:outline-none"
              >
                {availableDatasets.map((ds) => (
                  <option key={ds.id} value={ds.id}>
                    {ds.name} ({formatNumber(ds.rowCount)} rows)
                  </option>
                ))}
              </select>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-3 rounded-xl border border-canvas-border bg-canvas-subtle/60 px-3.5 py-2.5">
            <div className="flex items-center gap-1.5 text-xs font-semibold text-ink-700">
              <Filter className="h-3.5 w-3.5 text-brand-600" />
              <span>SQL WHERE Filter:</span>
            </div>

            <select
              aria-label="Filter Column"
              value={dashboard.filterColumn}
              onChange={(e) =>
                setDashboard((prev) => ({
                  ...prev,
                  filterColumn: e.target.value,
                  filterValue: '__ALL__',
                }))
              }
              className="rounded-md border border-canvas-border bg-white px-2.5 py-1 text-xs text-ink-800"
            >
              {dimensionCols.map((col) => (
                <option key={col} value={col}>
                  {col}
                </option>
              ))}
            </select>

            <span className="font-mono text-xs text-ink-500">=</span>

            <select
              aria-label="Filter Value"
              value={dashboard.filterValue}
              onChange={(e) =>
                setDashboard((prev) => ({ ...prev, filterValue: e.target.value }))
              }
              className="rounded-md border border-canvas-border bg-white px-2.5 py-1 text-xs text-ink-800"
            >
              <option value="__ALL__">All Values</option>
              {filterOptions.map((val) => (
                <option key={val} value={val}>
                  {val}
                </option>
              ))}
            </select>

            <span className="ml-auto font-mono text-[11px] font-semibold text-ink-600">
              {formatNumber(filteredRows.length)} / {formatNumber(activeDataset.rowCount)} matched rows
            </span>
          </div>
        </section>

        {/* Live Configurable KPI Strip */}
        <section className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          {dashboard.kpis.map((kpi) => {
            const val = aggregateValue(filteredRows, kpi.column, kpi.aggregation);
            const displayVal =
              kpi.aggregation === 'count'
                ? formatNumber(val)
                : isCurrencyLike(kpi.column)
                  ? formatCurrency(val, 0)
                  : formatNumber(val, 1);

            return (
              <div
                key={kpi.id}
                className="rounded-xl border border-canvas-border bg-white p-3.5 shadow-card space-y-2"
              >
                <input
                  type="text"
                  value={kpi.label}
                  onChange={(e) => updateKpi(kpi.id, { label: e.target.value })}
                  className="w-full rounded border border-transparent bg-transparent text-xs font-medium text-ink-500 hover:border-canvas-border focus:border-brand-500 focus:bg-white focus:px-1.5 focus:outline-none"
                />
                <p className="text-xl font-bold tracking-tight tabular-nums text-ink-950">
                  {displayVal}
                </p>
                <div className="flex items-center gap-1.5">
                  <select
                    value={kpi.aggregation}
                    onChange={(e) =>
                      updateKpi(kpi.id, { aggregation: e.target.value as DashboardAggregation })
                    }
                    className="rounded border border-canvas-border bg-canvas-subtle px-1.5 py-0.5 text-[10px] font-semibold uppercase text-ink-700"
                  >
                    <option value="sum">SUM</option>
                    <option value="avg">AVG</option>
                    <option value="count">COUNT</option>
                    <option value="max">MAX</option>
                  </select>
                  <select
                    value={kpi.column}
                    onChange={(e) => updateKpi(kpi.id, { column: e.target.value })}
                    className="min-w-0 flex-1 rounded border border-canvas-border bg-white px-1.5 py-0.5 font-mono text-[10px] text-ink-700"
                  >
                    {allCols.map((col) => (
                      <option key={col} value={col}>
                        {col}
                      </option>
                    ))}
                  </select>
                </div>
              </div>
            );
          })}
        </section>

        {/* Chart Widgets Grid with Live Preview */}
        <section className="space-y-4">
          <div className="flex items-center justify-between">
            <h2 className="text-sm font-semibold text-ink-900">
              Chart Widgets ({dashboard.widgets.length})
            </h2>
            <button
              type="button"
              onClick={addWidget}
              className="inline-flex items-center gap-1.5 rounded-lg border border-canvas-border bg-white px-3 py-1.5 text-xs font-semibold text-ink-700 hover:bg-canvas-subtle"
            >
              <Plus className="h-3.5 w-3.5 text-brand-600" />
              <span>Add Widget</span>
            </button>
          </div>

          <div className="grid grid-cols-1 gap-4 lg:grid-cols-2">
            {dashboard.widgets.map((widget) => {
              const data = groupRowsByDimension(
                filteredRows,
                widget.dimensionCol,
                widget.metricCol,
                widget.aggregation,
                8
              );
              const unit =
                widget.aggregation === 'count'
                  ? 'number'
                  : isCurrencyLike(widget.metricCol)
                    ? 'currency'
                    : 'number';

              return (
                <div
                  key={widget.id}
                  className="rounded-2xl border border-canvas-border bg-white p-4 shadow-card space-y-3"
                >
                  <div className="flex items-center justify-between gap-2">
                    <input
                      type="text"
                      value={widget.title}
                      onChange={(e) => updateWidget(widget.id, { title: e.target.value })}
                      className="flex-1 rounded-md border border-transparent bg-transparent px-1 py-0.5 text-sm font-semibold text-ink-900 hover:border-canvas-border focus:border-brand-500 focus:bg-white focus:outline-none"
                    />
                    <button
                      type="button"
                      onClick={() => removeWidget(widget.id)}
                      disabled={dashboard.widgets.length <= 1}
                      aria-label="Remove widget"
                      className="rounded-md p-1.5 text-ink-400 hover:bg-rose-50 hover:text-rose-600 disabled:opacity-40"
                    >
                      <Trash2 className="h-4 w-4" />
                    </button>
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    <select
                      value={widget.chartKind}
                      onChange={(e) =>
                        updateWidget(widget.id, {
                          chartKind: e.target.value as DashboardWidgetConfig['chartKind'],
                        })
                      }
                      className="rounded-md border border-canvas-border bg-canvas-subtle px-2 py-1 text-[11px] font-medium text-ink-800"
                    >
                      <option value="bar">Bar Chart</option>
                      <option value="area">Area Chart</option>
                    </select>

                    <select
                      value={widget.aggregation}
                      onChange={(e) =>
                        updateWidget(widget.id, {
                          aggregation: e.target.value as DashboardWidgetConfig['aggregation'],
                        })
                      }
                      className="rounded-md border border-canvas-border bg-canvas-subtle px-2 py-1 text-[11px] font-semibold uppercase text-ink-800"
                    >
                      <option value="sum">SUM</option>
                      <option value="avg">AVG</option>
                      <option value="count">COUNT</option>
                    </select>

                    <select
                      value={widget.metricCol}
                      onChange={(e) => updateWidget(widget.id, { metricCol: e.target.value })}
                      className="rounded-md border border-canvas-border bg-white px-2 py-1 font-mono text-[11px] text-ink-800"
                    >
                      {(numericCols.length > 0 ? numericCols : allCols).map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>

                    <span className="text-[11px] text-ink-400">by</span>

                    <select
                      value={widget.dimensionCol}
                      onChange={(e) => updateWidget(widget.id, { dimensionCol: e.target.value })}
                      className="rounded-md border border-canvas-border bg-white px-2 py-1 font-mono text-[11px] text-ink-800"
                    >
                      {dimensionCols.map((col) => (
                        <option key={col} value={col}>
                          {col}
                        </option>
                      ))}
                    </select>
                  </div>

                  <ChapterChart
                    chart={{
                      title: widget.title,
                      subtitle: '',
                      kind: widget.chartKind,
                      xKey: 'group',
                      leftUnit: unit,
                      data,
                      series: [
                        {
                          dataKey: 'value',
                          name: widget.aggregation === 'count' ? 'Count' : widget.metricCol,
                          color: widget.color,
                          type: widget.chartKind === 'area' ? 'area' : 'bar',
                          unit,
                        },
                      ],
                    }}
                  />
                </div>
              );
            })}
          </div>
        </section>
      </div>
    </div>
  );
};
