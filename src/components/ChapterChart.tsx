import React from 'react';
import {
  Area,
  AreaChart,
  Bar,
  BarChart,
  CartesianGrid,
  ComposedChart,
  Legend,
  Line,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import type { ChapterChartSpec } from '../types/story';
import { formatCompactCurrency, formatCurrency, formatNumber, formatPercent } from '../utils/format';

interface ChapterChartProps {
  chart: ChapterChartSpec;
}

function formatAxisTick(value: number, unit: 'currency' | 'percent' | 'number'): string {
  if (unit === 'currency') return formatCompactCurrency(value);
  if (unit === 'percent') return `${value}%`;
  return formatNumber(value);
}

function formatTooltipValue(value: number, unit?: 'currency' | 'percent' | 'number'): string {
  if (unit === 'currency') return formatCurrency(value, 0);
  if (unit === 'percent') return formatPercent(value, 1);
  return formatNumber(value);
}

interface CustomTooltipPayloadItem {
  name?: string;
  value?: number;
  color?: string;
  dataKey?: string;
}

interface CustomTooltipProps {
  active?: boolean;
  payload?: CustomTooltipPayloadItem[];
  label?: string;
  chart: ChapterChartSpec;
}

const ChartTooltipContent: React.FC<CustomTooltipProps> = ({
  active,
  payload,
  label,
  chart,
}) => {
  if (!active || !payload || payload.length === 0) return null;

  return (
    <div className="rounded-lg border border-canvas-border bg-white/95 px-3 py-2 shadow-elevated backdrop-blur-sm">
      <p className="text-xs font-semibold text-ink-900">{label}</p>
      <div className="mt-1.5 space-y-1">
        {payload.map((entry, idx) => {
          const spec = chart.series.find((s) => s.dataKey === entry.dataKey);
          const numericVal = typeof entry.value === 'number' ? entry.value : Number(entry.value ?? 0);
          return (
            <div key={idx} className="flex items-center justify-between gap-4 text-xs">
              <span className="flex items-center gap-1.5 text-ink-600">
                <span
                  className="inline-block h-2 w-2 rounded-full"
                  style={{ backgroundColor: entry.color || spec?.color || '#4F46E5' }}
                />
                <span>{entry.name}</span>
              </span>
              <span className="font-mono font-semibold tabular-nums text-ink-900">
                {formatTooltipValue(numericVal, spec?.unit ?? chart.leftUnit)}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
};

export const ChapterChart: React.FC<ChapterChartProps> = ({ chart }) => {
  const hasRightAxis = Boolean(chart.rightUnit);

  const commonAxisProps = {
    tick: { fontSize: 11, fill: '#64748B' },
    axisLine: { stroke: '#E2E8F0' },
    tickLine: false,
  };

  return (
    <div className="h-[275px] w-full">
      <ResponsiveContainer width="100%" height="100%">
        {chart.kind === 'composed' ? (
          <ComposedChart data={chart.data} margin={{ top: 10, right: hasRightAxis ? 10 : 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey={chart.xKey} {...commonAxisProps} />
            <YAxis
              yAxisId="left"
              {...commonAxisProps}
              width={56}
              tickFormatter={(v: number) => formatAxisTick(v, chart.leftUnit)}
            />
            {hasRightAxis && chart.rightUnit && (
              <YAxis
                yAxisId="right"
                orientation="right"
                {...commonAxisProps}
                width={44}
                tickFormatter={(v: number) => formatAxisTick(v, chart.rightUnit!)}
              />
            )}
            <Tooltip content={<ChartTooltipContent chart={chart} />} />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            {chart.series.map((s) =>
              s.type === 'line' ? (
                <Line
                  key={s.dataKey}
                  yAxisId={s.yAxisId || 'left'}
                  type="monotone"
                  dataKey={s.dataKey}
                  name={s.name}
                  stroke={s.color}
                  strokeWidth={2.5}
                  dot={{ r: 3.5, fill: '#FFFFFF', strokeWidth: 2, stroke: s.color }}
                  activeDot={{ r: 5 }}
                />
              ) : (
                <Bar
                  key={s.dataKey}
                  yAxisId={s.yAxisId || 'left'}
                  dataKey={s.dataKey}
                  name={s.name}
                  fill={s.color}
                  radius={[5, 5, 0, 0]}
                  maxBarSize={40}
                />
              )
            )}
          </ComposedChart>
        ) : chart.kind === 'area' ? (
          <AreaChart data={chart.data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey={chart.xKey} {...commonAxisProps} />
            <YAxis
              {...commonAxisProps}
              width={56}
              tickFormatter={(v: number) => formatAxisTick(v, chart.leftUnit)}
            />
            <Tooltip content={<ChartTooltipContent chart={chart} />} />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            {chart.series.map((s) => (
              <Area
                key={s.dataKey}
                type="monotone"
                dataKey={s.dataKey}
                name={s.name}
                stroke={s.color}
                fill={s.color}
                fillOpacity={0.14}
                strokeWidth={2.25}
              />
            ))}
          </AreaChart>
        ) : (
          <BarChart data={chart.data} margin={{ top: 10, right: 12, left: 4, bottom: 4 }}>
            <CartesianGrid strokeDasharray="3 3" stroke="#E2E8F0" vertical={false} />
            <XAxis dataKey={chart.xKey} {...commonAxisProps} />
            <YAxis
              {...commonAxisProps}
              width={56}
              tickFormatter={(v: number) => formatAxisTick(v, chart.leftUnit)}
            />
            <Tooltip content={<ChartTooltipContent chart={chart} />} />
            <Legend wrapperStyle={{ fontSize: '12px', paddingTop: '8px' }} />
            {chart.series.map((s) => (
              <Bar
                key={s.dataKey}
                dataKey={s.dataKey}
                name={s.name}
                fill={s.color}
                radius={[5, 5, 0, 0]}
                maxBarSize={42}
              />
            ))}
          </BarChart>
        )}
      </ResponsiveContainer>
    </div>
  );
};
