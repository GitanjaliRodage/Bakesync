export { OrdersChart };

import {
  Bar,
  BarChart,
  CartesianGrid,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from 'recharts';
import EmptyState from '@/components/common/EmptyState';
import LoadingState from '@/components/common/LoadingState';

export interface OrdersChartProps {
  data: Array<Record<string, string | number>>;
  dataKey?: string;
  labelKey?: string;
  height?: number;
  loading?: boolean;
  title?: string;
  className?: string;
}

export default function OrdersChart({
  data,
  dataKey = 'orders',
  labelKey = 'label',
  height = 280,
  loading = false,
  title = 'Orders',
  className = '',
}: OrdersChartProps) {
  if (loading) {
    return <LoadingState compact label="Loading orders" />;
  }

  if (data.length === 0) {
    return <EmptyState compact title="No order data" description="Order activity will appear here once orders are placed." />;
  }

  return (
    <div className={`chart-card ${className}`.trim()}>
      <div className="chart-header">
        <h2>{title}</h2>
        <span className="chart-legend"><span className="legend-dot legend-cocoa" />Orders</span>
      </div>
      <div className="chart-body">
        <ResponsiveContainer width="100%" height={height}>
          <BarChart data={data} margin={{ top: 12, right: 12, left: 0, bottom: 0 }}>
            <CartesianGrid strokeDasharray="4 4" vertical={false} stroke="var(--color-line)" />
            <XAxis dataKey={labelKey} tickLine={false} axisLine={false} tick={{ fontSize: 12 }} />
            <YAxis tickLine={false} axisLine={false} width={40} tick={{ fontSize: 12 }} allowDecimals={false} />
            <Tooltip cursor={{ fill: 'var(--color-ivory)' }} />
            <Bar dataKey={dataKey} fill="var(--color-cocoa-600)" radius={[6, 6, 0, 0]} maxBarSize={42} />
          </BarChart>
        </ResponsiveContainer>
      </div>
    </div>
  );
}
