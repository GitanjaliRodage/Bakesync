export { OrderStatusTimeline };

import StatusBadge from '@/components/common/StatusBadge';
import type { OrderStatus } from '@/types';

const PICKUP_STAGES: OrderStatus[] = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'BAKING',
  'QUALITY_CHECK',
  'READY',
  'PICKED_UP',
];

const STAGE_LABELS: Partial<Record<OrderStatus, string>> = {
  PLACED: 'Order placed',
  CONFIRMED: 'Confirmed',
  PREPARING: 'Preparing',
  BAKING: 'Baking',
  QUALITY_CHECK: 'Quality check',
  READY: 'Ready for pickup',
  PICKED_UP: 'Picked up',
};

export interface OrderStatusTimelineProps {
  status: OrderStatus;
  className?: string;
}

export default function OrderStatusTimeline({ status, className = '' }: OrderStatusTimelineProps) {
  if (status === 'CANCELLED') {
    return (
      <div className={`order-timeline order-timeline-cancelled ${className}`.trim()}>
        <StatusBadge status={status} />
        <p className="muted">This order was cancelled and will not be prepared.</p>
      </div>
    );
  }

  const currentIndex = PICKUP_STAGES.indexOf(status);

  return (
    <ol className={`order-timeline ${className}`.trim()} aria-label="Order progress">
      {PICKUP_STAGES.map((stage, index) => {
        const state = index < currentIndex ? 'complete' : index === currentIndex ? 'current' : 'pending';
        return (
          <li
            key={stage}
            className={`timeline-step timeline-${state}`}
            aria-current={state === 'current' ? 'step' : undefined}
          >
            <span className="timeline-marker" aria-hidden="true" />
            <span className="timeline-label">{STAGE_LABELS[stage] ?? stage}</span>
          </li>
        );
      })}
    </ol>
  );
}
