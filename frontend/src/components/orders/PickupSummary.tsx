export { PickupSummary };

import type { ReactNode } from 'react';
import StatusBadge from '@/components/common/StatusBadge';
import type { OrderResponse } from '@/types';
import { formatDate, formatDateTime, formatTime } from '@/utils/format';

export interface PickupSummaryProps {
  order?: OrderResponse;
  pickupDate?: string;
  pickupTime?: string;
  pickupConfirmedAt?: string | null;
  orderNumber?: string;
  notes?: string | null;
  title?: string;
  children?: ReactNode;
  className?: string;
}

export default function PickupSummary({
  order,
  pickupDate,
  pickupTime,
  pickupConfirmedAt,
  orderNumber,
  notes,
  title = 'Pickup details',
  children,
  className = '',
}: PickupSummaryProps) {
  const date = pickupDate ?? order?.pickupDate;
  const time = pickupTime ?? order?.pickupTime;
  const confirmedAt = pickupConfirmedAt ?? order?.pickupConfirmedAt;
  const number = orderNumber ?? order?.orderNumber;

  return (
    <section className={`pickup-summary ${className}`.trim()}>
      <div className="pickup-summary-head">
        <div>
          <p className="eyebrow">Pickup only</p>
          <h3>{title}</h3>
        </div>
        {confirmedAt ? <StatusBadge status="PICKED_UP" label="Confirmed" /> : null}
      </div>
      <dl className="pickup-rows">
        <div className="pickup-row">
          <dt>Date</dt>
          <dd>{formatDate(date) || 'To be confirmed'}</dd>
        </div>
        <div className="pickup-row">
          <dt>Time</dt>
          <dd>{formatTime(time) || 'To be confirmed'}</dd>
        </div>
        {number ? (
          <div className="pickup-row">
            <dt>Order</dt>
            <dd>{number}</dd>
          </div>
        ) : null}
        {confirmedAt ? (
          <div className="pickup-row">
            <dt>Collected</dt>
            <dd>{formatDateTime(confirmedAt)}</dd>
          </div>
        ) : null}
      </dl>
      <p className="pickup-note">Please collect your order at the bakery counter at the scheduled time.</p>
      {notes ? <p className="pickup-notes"><strong>Notes:</strong> {notes}</p> : null}
      {children}
    </section>
  );
}
