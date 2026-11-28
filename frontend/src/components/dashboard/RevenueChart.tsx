export { RevenueChart };

import { useId } from 'react';
import {
  Area,
  AreaChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import EmptyState from '@/components/common/EmptyState';
import LoadingState from '@/components/common/LoadingState';

export interface RevenueChartProps {
  data: Array<Record<string, string | number>>;
  dataKey?: string;
  labelKey?: string;
  height?: number;
  loading?: boolean;
  title?: string;
  className?: string;
}

export default function RevenueChart({
  data,
  dataKey = 'revenue',
  labelKey = 'label',
  height = 280,
  loading = false,
  title = 'Revenue',
  className = '',
}: RevenueChartProps) {
  const gradientId = `revenue-fill-${useId().replace(/:/g, '')}`;

  if (loading) {
    return <LoadingState compact label="Loading revenue" />;
  }

  if (data.length === 0) {
    return <EmptyState compact title="No revenue data" description="Revenue will appear here once orders are placed." />;
  }

  return (
    <div className={`chart-card ${className}`.trim()}>
      <div className="chart-header">
        <h2>{title}</h2>
        <span className="chart-legend"><span className="legend-dot legend-gold" />Revenue</span>
      </div>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height={height}>
          <AreaChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <defs>
              <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
                <stop offset="0%" stopColor="var(--color-gold)" stopOpacity={0.45} />
                <stop offset="100%" stopColor="var(--color-gold)" stopOpacity={0.02} />
              </linearGradient>
            </defs>
            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey={labelKey} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} width={64} tick={{ fontSize: 12 }} />
            <Tooltip cursor={{ stroke: 'var(--color-sand)' }} />
            <Area
              type="monotone"
              dataKey={dataKey}
              stroke="var(--color-caramel)"
              strokeWidth={2}
              fill={`url(#${gradientId})`}
              dot={{ r: 3 }}
              activeDot={{ r: 5 }}
            />
          </AreaChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
