import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import LowStockPanel from '@/components/dashboard/LowStockPanel';
import OrdersChart from '@/components/dashboard/OrdersChart';
import RecentOrders from '@/components/dashboard/RecentOrders';
import RevenueChart from '@/components/dashboard/RevenueChart';
import StatCard from '@/components/dashboard/StatCard';
import { useApi } from '@/hooks/useApi';
import { orderService } from '@/services/orderService';
import { reportService } from '@/services/reportService';
import { formatDateTime, formatMoney, humanizeEnum } from '@/utils/format';

export default function DashboardPage() {
  const bundle = useApi(() => reportService.getBundle(), []);
  const orders = useApi(() => orderService.adminList(), []);

  const loading = bundle.loading || orders.loading;
  const error = bundle.error ?? orders.error;

  const reload = () => {
    bundle.reload();
    orders.reload();
  };

  if (loading) {
    return (
      <>
        <PageHeader title="Dashboard" description="A live overview of bakery performance." />
        <LoadingState label="Loading dashboard" />
      </>
    );
  }

  if (error) {
    return (
      <>
        <PageHeader title="Dashboard" description="A live overview of bakery performance." />
        <ErrorState message={error} onRetry={reload} />
      </>
    );
  }

  const summary = bundle.data?.summary;
  if (!summary) {
    return (
      <>
        <PageHeader title="Dashboard" description="A live overview of bakery performance." />
        <EmptyState title="No report data yet" description="Metrics will appear once the bakery starts trading." />
      </>
    );
  }

  const salesData = (bundle.data?.salesByDay ?? []).map((point) => ({
    label: point.label ?? '',
    revenue: point.amount ?? 0,
    orders: point.orders,
  }));
  const statusData = (bundle.data?.ordersByStatus ?? []).map((entry) => ({
    label: humanizeEnum(entry.status),
    orders: entry.count,
  }));
  const lowStockItems = (bundle.data?.lowStock ?? []).map((item, index) => ({
    id: item.variantId ?? `low-${index}`,
    productName: item.productName ?? 'Unknown product',
    variantName: item.variantName,
    quantityOnHand: item.quantityOnHand,
    reservedQuantity: item.reservedQuantity,
  }));

  return (
    <>
      <PageHeader
        title="Dashboard"
        description="A live overview of bakery performance."
        actions={<span className="admin-badge">Updated {formatDateTime(summary.generatedAt) || 'just now'}</span>}
      />
      <div className="admin-grid">
        <StatCard label="Total revenue" value={formatMoney(summary.totalRevenue)} tone="gold" helper="Excludes cancelled orders" />
        <StatCard label="Paid revenue" value={formatMoney(summary.paidRevenue)} tone="success" helper="Orders marked as paid" />
        <StatCard label="Orders" value={summary.totalOrders} helper="All time" />
        <StatCard label="Customers" value={summary.totalCustomers} helper="Registered accounts" />
        <StatCard label="Active products" value={summary.activeProducts} helper={`${summary.totalProducts} products in catalog`} />
        <StatCard label="Pending bookings" value={summary.pendingBookings} tone={summary.pendingBookings > 0 ? 'warning' : 'neutral'} helper="Awaiting a quote" />
        <StatCard label="Low stock variants" value={summary.lowStockVariants} tone={summary.lowStockVariants > 0 ? 'danger' : 'success'} helper="At or below 10 units" />
      </div>
      <div className="admin-grid-2" style={{ marginTop: '1rem' }}>
        <RevenueChart data={salesData} title="Revenue (last 14 days)" />
        <OrdersChart data={statusData} title="Orders by status" />
      </div>
      <div className="admin-grid-2" style={{ marginTop: '1rem' }}>
        <RecentOrders orders={orders.data ?? []} />
        <LowStockPanel items={lowStockItems} threshold={10} />
      </div>
    </>
  );
}
