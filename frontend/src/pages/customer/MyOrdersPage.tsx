import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import OrderCard from '@/components/orders/OrderCard';
import PageHeader from '@/components/common/PageHeader';
import { useApi } from '@/hooks/useApi';
import { orderService } from '@/services/orderService';
import type { OrderResponse } from '@/types';

export default function MyOrdersPage() {
  const orders = useApi<OrderResponse[]>(() => orderService.listMine(), []);

  return (
    <div className="container">
      <PageHeader
        title="My orders"
        eyebrow="Your account"
        description="Review your past and current orders."
      />

      {orders.loading ? <LoadingState label="Loading your orders" /> : null}
      {orders.error ? <ErrorState message={orders.error} onRetry={orders.reload} /> : null}

      {orders.data && orders.data.length === 0 ? (
        <EmptyState
          title="No orders yet"
          description="Once you place an order, it will appear here."
          to="/products"
          actionLabel="Browse products"
        />
      ) : null}

      {orders.data && orders.data.length > 0 ? (
        <div className="grid-2">
          {orders.data.map((order) => <OrderCard order={order} key={order.id} />)}
        </div>
      ) : null}
    </div>
  );
}
