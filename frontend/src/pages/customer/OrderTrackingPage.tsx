import { useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import OrderStatusTimeline from '@/components/orders/OrderStatusTimeline';
import PageHeader from '@/components/common/PageHeader';
import PickupSummary from '@/components/orders/PickupSummary';
import StatusBadge from '@/components/common/StatusBadge';
import { useApi } from '@/hooks/useApi';
import { invoiceService } from '@/services/invoiceService';
import { orderService } from '@/services/orderService';
import type { OrderHistoryResponse, OrderResponse } from '@/types';
import { formatDateTime, formatMoney, humanizeEnum } from '@/utils/format';

export default function OrderTrackingPage() {
  const { id } = useParams<{ id: string }>();
  const orderId = Number(id);
  const validId = Number.isInteger(orderId) && orderId > 0;
  const [showInvoice, setShowInvoice] = useState(false);

  const order = useApi<OrderResponse>(() => orderService.get(orderId), [orderId]);
  const invoice = useApi(async () => (
    validId ? invoiceService.getInvoice(orderId) : Promise.resolve(null)
  ), [orderId, validId]);
  const history = useApi<OrderHistoryResponse[]>(
    () => (validId ? orderService.getHistory(orderId) : Promise.resolve([])),
    [orderId, validId],
  );

  if (!validId) {
    return (
      <div className="container">
        <EmptyState
          title="Order not found"
          description="This order link is not valid."
          to="/account/orders"
          actionLabel="View my orders"
        />
      </div>
    );
  }

  return (
    <div className="container">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'My orders', to: '/account/orders' },
          { label: order.data?.orderNumber ?? 'Order' },
        ]}
      />
      <PageHeader
        title={order.data ? `Order ${order.data.orderNumber}` : 'Track order'}
        eyebrow="Order tracking"
        description="Follow the progress of your pickup order."
      />

      {order.loading ? <LoadingState label="Loading order" /> : null}
      {order.error ? <ErrorState message={order.error} onRetry={order.reload} /> : null}

      {order.data ? (
        <>
          <div className="grid-2">
            <section className="cart-items">
              <h2>Progress</h2>
              <OrderStatusTimeline status={order.data.status} />
              <div className="summary-row">
                <span>Order status</span>
                <StatusBadge status={order.data.status} />
              </div>
              <div className="summary-row">
                <span>Payment status</span>
                <StatusBadge status={order.data.paymentStatus} />
              </div>
              <div className="summary-row summary-total">
                <span>Total</span>
                <strong>{formatMoney(order.data.totalAmount)}</strong>
              </div>
            </section>
            <PickupSummary order={order.data} />
          </div>

          <section className="section">
            <h2>Items</h2>
            <div className="cart-items">
              {order.data.items.map((item) => (
                <div className="summary-row" key={item.id}>
                  <span>{item.productName} {item.variantName ? `· ${item.variantName}` : ''} × {item.quantity ?? 1}</span>
                  <strong>{formatMoney(item.lineTotal)}</strong>
                </div>
              ))}
            </div>
          </section>

          <section className="section">
            <h2>Status history</h2>
            {history.loading ? <LoadingState compact label="Loading status history" /> : null}
            {history.error ? <ErrorState compact message={history.error} onRetry={history.reload} /> : null}
            {history.data && history.data.length === 0 ? (
              <EmptyState compact title="No status history yet" description="Status changes will appear here once the order is updated." />
            ) : null}
            {history.data && history.data.length > 0 ? (
              <ol className="order-timeline" aria-label="Order status history">
                {history.data.map((entry) => (
                  <li className="timeline-step timeline-complete" key={entry.id}>
                    <span className="timeline-marker" aria-hidden="true" />
                    <span className="timeline-label">
                      {entry.fromStatus ? `${humanizeEnum(entry.fromStatus)} → ` : ''}{humanizeEnum(entry.toStatus)}
                      {entry.createdAt ? <small> · {formatDateTime(entry.createdAt)}</small> : null}
                      {entry.notes ? <span className="muted"> — {entry.notes}</span> : null}
                    </span>
                  </li>
                ))}
              </ol>
            ) : null}
          </section>

          <section className="section">
            <h2>Invoice</h2>
            {invoice.loading ? <LoadingState compact label="Loading invoice" /> : null}
            {invoice.error ? <p className="muted">Invoice details are not available yet.</p> : null}
            {invoice.data ? (
              <div className="cart-items">
                <div className="summary-row"><span>Invoice number</span><strong>{invoice.data.invoiceNumber}</strong></div>
                <div className="summary-row"><span>Issued</span><strong>{invoice.data.issuedAt ?? 'Not issued'}</strong></div>
                <div className="summary-row summary-total"><span>Total</span><strong>{formatMoney(invoice.data.totalAmount, invoice.data.currencyCode)}</strong></div>
                <Button type="button" variant="ghost" size="sm" onClick={() => setShowInvoice((current) => !current)}>
                  {showInvoice ? 'Hide invoice' : 'Show invoice'}
                </Button>
              </div>
            ) : null}
            {showInvoice && invoice.data ? (
              <div className="invoice-print" id="invoice-print">
                <div className="invoice-print-head">
                  <h2>{invoice.data.businessName ?? 'BakeSync'}</h2>
                  <p>{invoice.data.invoiceNumber}</p>
                </div>
                <p>{invoice.data.businessAddress}</p>
                <p>{invoice.data.contactPhone} {invoice.data.contactEmail}</p>
                <div className="summary-row"><span>Issued</span><strong>{invoice.data.issuedAt ?? 'Not issued'}</strong></div>
                <div className="summary-row"><span>Subtotal</span><strong>{formatMoney(invoice.data.subtotal, invoice.data.currencyCode)}</strong></div>
                <div className="summary-row"><span>{invoice.data.taxLabel ?? 'Tax'}{invoice.data.taxNumber ? ` (${invoice.data.taxNumber})` : ''}</span><strong>{formatMoney(invoice.data.taxAmount, invoice.data.currencyCode)}</strong></div>
                <div className="summary-row summary-total"><span>Total</span><strong>{formatMoney(invoice.data.totalAmount, invoice.data.currencyCode)}</strong></div>
                {invoice.data.notes ? <p className="muted">{invoice.data.notes}</p> : null}
                <Button type="button" variant="ghost" size="sm" onClick={() => window.print()}>Print invoice</Button>
              </div>
            ) : null}
          </section>

          <p><Link className="text-link" to="/account/orders">&larr; Back to my orders</Link></p>
        </>
      ) : null}
    </div>
  );
}
