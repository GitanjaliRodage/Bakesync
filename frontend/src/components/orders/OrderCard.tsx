export { OrderCard };

import { Link } from 'react-router-dom';
import StatusBadge from '@/components/common/StatusBadge';
import type { OrderResponse } from '@/types';
import { formatDate, formatMoney, formatTime } from '@/utils/format';

export interface OrderCardProps {
  order: OrderResponse;
  showItems?: boolean;
  onTrack?: (order: OrderResponse) => void;
  className?: string;
}

export default function OrderCard({ order, showItems = true, onTrack, className = '' }: OrderCardProps) {
  const items = order.items ?? [];
  const itemSummary = items.length === 0
    ? 'No line items'
    : items.map((item) => `${item.quantity ?? 1}× ${item.productName}`).join(', ');

  return (
    <article className={`order-card ${className}`.trim()}>
      <div className="order-card-head">
        <div>
          <p className="order-card-label">Order</p>
          <h3>{order.orderNumber}</h3>
        </div>
        <StatusBadge status={order.status} />
      </div>
      <div className="order-card-meta">
        <span>Placed {formatDate(order.createdAt) || '—'}</span>
        <span>Pickup {formatDate(order.pickupDate) || '—'} at {formatTime(order.pickupTime) || '—'}</span>
        <StatusBadge status={order.paymentStatus} />
      </div>
      {showItems ? <p className="order-card-items">{itemSummary}</p> : null}
      <div className="order-card-footer">
        <strong>{formatMoney(order.totalAmount)}</strong>
        {onTrack ? (
          <button type="button" className="text-link" onClick={() => onTrack(order)}>Track order &rarr;</button>
        ) : (
          <Link className="text-link" to={`/account/orders/${order.id}`}>Track order &rarr;</Link>
        )}
      </div>
    </article>
  );
}
