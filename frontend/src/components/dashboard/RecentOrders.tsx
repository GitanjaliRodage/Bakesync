export { RecentOrders };

import { Link } from 'react-router-dom';
import StatusBadge from '@/components/common/StatusBadge';
import type { OrderResponse } from '@/types';
import { formatDate, formatMoney } from '@/utils/format';

export interface RecentOrdersProps {
  orders: OrderResponse[];
  loading?: boolean;
  max?: number;
  onSelect?: (order: OrderResponse) => void;
  className?: string;
}

export default function RecentOrders({ orders, loading = false, max = 6, onSelect, className = '' }: RecentOrdersProps) {
  const recent = [...orders]
    .sort((first, second) => {
      const firstTime = first.createdAt ? new Date(first.createdAt).getTime() : 0;
      const secondTime = second.createdAt ? new Date(second.createdAt).getTime() : 0;
      return secondTime - firstTime;
    })
    .slice(0, max);

  return (
    <section className={`recent-orders ${className}`.trim()}>
      <div className="panel-head">
        <div>
          <h2>Recent orders</h2>
          <p className="muted">Latest activity across the bakery.</p>
        </div>
        <Link className="text-link" to="/admin/orders">All orders &rarr;</Link>
      </div>
      {loading ? (
        <div className="state-panel state-compact" role="status"><span className="spinner" aria-hidden="true" /><p>Loading orders</p></div>
      ) : recent.length === 0 ? (
        <div className="state-panel state-compact"><h3>No orders yet</h3><p className="muted">New orders will show up here.</p></div>
      ) : (
        <ul className="recent-order-list">
          {recent.map((order) => {
            const content = (
              <>
                <span className="recent-order-copy">
                  <strong>{order.orderNumber}</strong>
                  <small>{formatDate(order.createdAt) || '—'} · {order.items?.length ?? 0} items</small>
                </span>
                <StatusBadge status={order.status} />
                <strong className="recent-order-total">{formatMoney(order.totalAmount)}</strong>
              </>
            );
            return (
              <li key={order.id}>
                {onSelect ? (
                  <button type="button" className="recent-order-button" onClick={() => onSelect(order)}>{content}</button>
                ) : (
                  <Link className="recent-order-button" to="/admin/orders">{content}</Link>
                )}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
