import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import OrdersChart from '@/components/dashboard/OrdersChart';
import RevenueChart from '@/components/dashboard/RevenueChart';
import StatCard from '@/components/dashboard/StatCard';
import DataTable from '@/components/dashboard/DataTable';
import { useApi } from '@/hooks/useApi';
import { reportService } from '@/services/reportService';
import { formatDateTime, formatMoney, humanizeEnum } from '@/utils/format';

export default function ReportsAdminPage() {
  const bundle = useApi(() => reportService.getBundle(), []);

  if (bundle.loading) {
    return (
      <>
        <PageHeader title="Reports" description="Sales, order flow and stock health at a glance." />
        <LoadingState label="Loading reports" />
      </>
    );
  }

  if (bundle.error) {
    return (
      <>
        <PageHeader title="Reports" description="Sales, order flow and stock health at a glance." />
        <ErrorState message={bundle.error} onRetry={bundle.reload} />
      </>
    );
  }

  const summary = bundle.data?.summary;
  if (!summary) {
    return (
      <>
        <PageHeader title="Reports" description="Sales, order flow and stock health at a glance." />
        <EmptyState title="No report data yet" description="Reports will populate as orders and bookings come in." />
      </>
    );
  }

  const sales = bundle.data?.salesByDay ?? [];
  const orderStatuses = bundle.data?.ordersByStatus ?? [];
  const bookingStatuses = bundle.data?.bookingsByStatus ?? [];
  const lowStock = bundle.data?.lowStock ?? [];

  const salesChartData = sales.map((point) => ({
    label: point.label ?? '',
    revenue: point.amount ?? 0,
    orders: point.orders,
  }));
  const statusChartData = orderStatuses.map((entry) => ({
    label: humanizeEnum(entry.status),
    orders: entry.count,
  }));

  return (
    <>
      <PageHeader
        title="Reports"
        description="Sales, order flow and stock health at a glance."
        actions={<span className="admin-badge">Generated {formatDateTime(summary.generatedAt) || 'just now'}</span>}
      />
      <div className="admin-grid">
        <StatCard label="Total revenue" value={formatMoney(summary.totalRevenue)} tone="gold" helper="Excludes cancelled orders" />
        <StatCard label="Paid revenue" value={formatMoney(summary.paidRevenue)} tone="success" />
        <StatCard label="Orders" value={summary.totalOrders} />
        <StatCard label="Customers" value={summary.totalCustomers} />
        <StatCard label="Pending bookings" value={summary.pendingBookings} tone={summary.pendingBookings > 0 ? 'warning' : 'neutral'} />
        <StatCard label="Low stock variants" value={summary.lowStockVariants} tone={summary.lowStockVariants > 0 ? 'danger' : 'success'} />
      </div>
      <div className="admin-grid-2" style={{ marginTop: '1rem' }}>
        <RevenueChart data={salesChartData} title="Revenue (last 14 days)" />
        <OrdersChart data={statusChartData} title="Orders by status" />
      </div>
      <div className="admin-grid-2" style={{ marginTop: '1rem' }}>
        <section className="admin-panel">
          <h2>Sales by day</h2>
          <DataTable
            columns={[
              { key: 'label', header: 'Day', accessor: (row) => row.label },
              { key: 'orders', header: 'Orders', align: 'right', accessor: (row) => row.orders },
              {
                key: 'amount',
                header: 'Revenue',
                align: 'right',
                accessor: (row) => row.amount,
                render: (row) => formatMoney(row.amount),
              },
            ]}
            rows={sales}
            getRowId={(row, index) => row.label ?? index}
            emptyMessage="No sales recorded in the reporting window."
            ariaLabel="Sales by day"
          />
        </section>
        <section className="admin-panel">
          <h2>Bookings by status</h2>
          <DataTable
            columns={[
              {
                key: 'status',
                header: 'Status',
                render: (row) => <StatusBadge status={row.status} />,
              },
              { key: 'count', header: 'Bookings', align: 'right', accessor: (row) => row.count },
            ]}
            rows={bookingStatuses}
            getRowId={(row) => row.status}
            emptyMessage="No bookings yet."
            ariaLabel="Bookings by status"
          />
        </section>
      </div>
      <div className="admin-grid-2" style={{ marginTop: '1rem' }}>
        <section className="admin-panel">
          <h2>Orders by status</h2>
          <DataTable
            columns={[
              {
                key: 'status',
                header: 'Status',
                render: (row) => <StatusBadge status={row.status} />,
              },
              { key: 'count', header: 'Orders', align: 'right', accessor: (row) => row.count },
            ]}
            rows={orderStatuses}
            getRowId={(row) => row.status}
            emptyMessage="No orders yet."
            ariaLabel="Orders by status"
          />
        </section>
        <section className="admin-panel">
          <h2>Low stock</h2>
          <DataTable
            columns={[
              {
                key: 'product',
                header: 'Product',
                accessor: (row) => row.productName,
                render: (row) => (
                  <span className="recent-order-copy">
                    <strong>{row.productName ?? 'Unknown product'}</strong>
                    <small>{row.variantName ?? '—'}</small>
                  </span>
                ),
              },
              { key: 'onHand', header: 'On hand', align: 'right', accessor: (row) => row.quantityOnHand },
              { key: 'reserved', header: 'Reserved', align: 'right', accessor: (row) => row.reservedQuantity },
            ]}
            rows={lowStock}
            getRowId={(row, index) => row.variantId ?? index}
            emptyMessage="All variants are above the low-stock threshold."
            ariaLabel="Low stock"
          />
        </section>
      </div>
    </>
  );
}
