import { useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import SelectInput from '@/components/forms/SelectInput';
import TextArea from '@/components/forms/TextArea';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { invoiceService } from '@/services/invoiceService';
import { orderService } from '@/services/orderService';
import type { OrderResponse, OrderStatus } from '@/types';
import { formatDate, formatDateTime, formatMoney, formatTime, humanizeEnum } from '@/utils/format';

const ORDER_STATUSES: OrderStatus[] = [
  'PLACED',
  'CONFIRMED',
  'PREPARING',
  'BAKING',
  'QUALITY_CHECK',
  'READY',
  'PICKED_UP',
  'CANCELLED',
];

const NEXT_STATUSES: Record<OrderStatus, OrderStatus[]> = {
  PLACED: ['CONFIRMED'],
  CONFIRMED: ['PREPARING'],
  PREPARING: ['BAKING', 'QUALITY_CHECK'],
  BAKING: ['QUALITY_CHECK'],
  QUALITY_CHECK: ['READY'],
  READY: [],
  PICKED_UP: [],
  CANCELLED: [],
};

export default function OrdersAdminPage() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [invoiceOrderId, setInvoiceOrderId] = useState<number | null>(null);
  const [cancelTarget, setCancelTarget] = useState<OrderResponse | null>(null);
  const [cancelReason, setCancelReason] = useState('');
  const [acting, setActing] = useState(false);

  const orders = useApi(
    () => orderService.adminList(statusFilter === '' ? null : (statusFilter as OrderStatus)),
    [statusFilter],
  );
  const detail = useApi(
    () => (selectedId == null ? Promise.resolve(null) : orderService.adminGet(selectedId)),
    [selectedId],
  );
  const invoice = useApi(
    () => (invoiceOrderId == null ? Promise.resolve(null) : invoiceService.getInvoice(invoiceOrderId)),
    [invoiceOrderId],
  );

  const changeStatus = async (status: OrderStatus) => {
    if (selectedId == null) {
      return;
    }
    setActing(true);
    try {
      await orderService.updateStatus(selectedId, { status });
      toast.success(`Order moved to ${humanizeEnum(status)}.`);
      detail.reload();
      orders.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const confirmPickup = async () => {
    if (selectedId == null) {
      return;
    }
    setActing(true);
    try {
      await orderService.confirmPickup(selectedId);
      toast.success('Pickup confirmed.');
      detail.reload();
      orders.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const submitCancel = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!cancelTarget) {
      return;
    }
    setActing(true);
    try {
      await orderService.cancel(cancelTarget.id, { reason: cancelReason.trim() || null });
      toast.success('Order cancelled.');
      setCancelTarget(null);
      setCancelReason('');
      detail.reload();
      orders.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const order = detail.data;

  const columns: DataTableColumn<OrderResponse>[] = [
    {
      key: 'orderNumber',
      header: 'Order',
      sortable: true,
      accessor: (row) => row.orderNumber,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.orderNumber}</strong>
          <small>{formatDateTime(row.createdAt) || '—'}</small>
        </span>
      ),
    },
    {
      key: 'pickup',
      header: 'Pickup',
      render: (row) => `${formatDate(row.pickupDate)} ${formatTime(row.pickupTime)}`.trim() || '—',
    },
    {
      key: 'items',
      header: 'Items',
      align: 'center',
      accessor: (row) => row.items.length,
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      sortable: true,
      accessor: (row) => row.totalAmount,
      render: (row) => formatMoney(row.totalAmount),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'payment',
      header: 'Payment',
      render: (row) => <StatusBadge status={row.paymentStatus} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <span className="admin-actions">
          <Button size="sm" variant="outline" onClick={() => setSelectedId(row.id)}>View</Button>
          <Button size="sm" variant="ghost" onClick={() => setInvoiceOrderId(row.id)}>Invoice</Button>
        </span>
      ),
    },
  ];

  const statusOptions = [
    { value: '', label: 'All statuses' },
    ...ORDER_STATUSES.map((status) => ({ value: status, label: humanizeEnum(status) })),
  ];

  return (
    <>
      <PageHeader title="Orders" description="Track every order from placement to pickup." />
      <div className="admin-toolbar">
        <SelectInput
          label="Status"
          value={statusFilter}
          options={statusOptions}
          onChange={(event) => setStatusFilter(event.target.value)}
        />
      </div>
      {orders.error ? (
        <ErrorState message={orders.error} onRetry={orders.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={orders.data ?? []}
          getRowId={(row) => row.id}
          loading={orders.loading}
          emptyMessage="No orders found for this filter."
          ariaLabel="Orders"
        />
      )}

      <Modal
        open={selectedId !== null}
        title={order ? `Order ${order.orderNumber}` : 'Order details'}
        onClose={() => setSelectedId(null)}
      >
        {detail.loading ? <LoadingState compact label="Loading order" /> : null}
        {detail.error ? <ErrorState compact message={detail.error} onRetry={detail.reload} /> : null}
        {order ? (
          <div className="admin-form">
            <dl className="admin-detail-grid">
              <dt>Status</dt>
              <dd><StatusBadge status={order.status} /></dd>
              <dt>Payment</dt>
              <dd><StatusBadge status={order.paymentStatus} /></dd>
              <dt>Pickup</dt>
              <dd>{formatDate(order.pickupDate)} {formatTime(order.pickupTime)}</dd>
              <dt>Pickup confirmed</dt>
              <dd>{formatDateTime(order.pickupConfirmedAt) || 'Not yet'}</dd>
              <dt>Subtotal</dt>
              <dd>{formatMoney(order.subtotal)}</dd>
              <dt>Tax</dt>
              <dd>{formatMoney(order.taxAmount)}</dd>
              <dt>Total</dt>
              <dd>{formatMoney(order.totalAmount)}</dd>
            </dl>
            <div className="table-wrap">
              <table className="data-table" aria-label="Order items">
                <thead>
                  <tr>
                    <th scope="col">Item</th>
                    <th scope="col">Qty</th>
                    <th scope="col">Unit price</th>
                    <th scope="col">Line total</th>
                  </tr>
                </thead>
                <tbody>
                  {order.items.map((item) => (
                    <tr key={item.id}>
                      <td>
                        <span className="recent-order-copy">
                          <strong>{item.productName}</strong>
                          <small>{item.variantName ?? (item.bookingId != null ? `Custom booking #${item.bookingId}` : '—')}</small>
                        </span>
                      </td>
                      <td>{item.quantity ?? 0}</td>
                      <td>{formatMoney(item.unitPrice)}</td>
                      <td>{formatMoney(item.lineTotal)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
            <div className="admin-actions">
              {NEXT_STATUSES[order.status].map((status) => (
                <Button key={status} size="sm" disabled={acting} onClick={() => changeStatus(status)}>
                  Mark {humanizeEnum(status)}
                </Button>
              ))}
              {order.status === 'READY' ? (
                <Button size="sm" variant="gold" disabled={acting} onClick={confirmPickup}>Confirm pickup</Button>
              ) : null}
              {order.status !== 'CANCELLED' && order.status !== 'PICKED_UP' ? (
                <Button size="sm" variant="danger" disabled={acting} onClick={() => { setCancelTarget(order); setCancelReason(''); }}>
                  Cancel order
                </Button>
              ) : null}
              <Button size="sm" variant="outline" onClick={() => setInvoiceOrderId(order.id)}>View invoice</Button>
            </div>
          </div>
        ) : null}
      </Modal>

      <Modal
        open={cancelTarget !== null}
        title={`Cancel ${cancelTarget?.orderNumber ?? 'order'}`}
        onClose={() => setCancelTarget(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setCancelTarget(null)}>Keep order</Button>
            <Button variant="danger" type="submit" form="cancel-order-form" loading={acting}>Cancel order</Button>
          </>
        )}
      >
        <form id="cancel-order-form" className="admin-form" onSubmit={submitCancel}>
          <TextArea
            label="Reason"
            hint="Shared with the customer and recorded in the audit log."
            value={cancelReason}
            onChange={(event) => setCancelReason(event.target.value)}
          />
        </form>
      </Modal>

      <Modal
        open={invoiceOrderId !== null}
        title={invoice.data ? `Invoice ${invoice.data.invoiceNumber}` : 'Invoice'}
        onClose={() => setInvoiceOrderId(null)}
        footer={invoice.data ? (
          <Button variant="outline" onClick={() => window.print()}>Print invoice</Button>
        ) : undefined}
      >
        {invoice.loading ? <LoadingState compact label="Loading invoice" /> : null}
        {invoice.error ? <ErrorState compact message={invoice.error} onRetry={invoice.reload} /> : null}
        {invoice.data ? (
          <div className="admin-form">
            <dl className="admin-detail-grid">
              <dt>Business</dt>
              <dd>{invoice.data.businessName ?? '—'}</dd>
              <dt>Issued</dt>
              <dd>{formatDateTime(invoice.data.issuedAt) || '—'}</dd>
              <dt>Address</dt>
              <dd>{invoice.data.businessAddress ?? '—'}</dd>
              <dt>Contact</dt>
              <dd>{[invoice.data.contactPhone, invoice.data.contactEmail].filter(Boolean).join(' · ') || '—'}</dd>
              <dt>{invoice.data.taxLabel ?? 'Tax'}</dt>
              <dd>{formatMoney(invoice.data.taxAmount)}</dd>
              <dt>Tax number</dt>
              <dd>{invoice.data.taxNumber ?? '—'}</dd>
              <dt>Subtotal</dt>
              <dd>{formatMoney(invoice.data.subtotal, invoice.data.currencyCode)}</dd>
              <dt>Total</dt>
              <dd>{formatMoney(invoice.data.totalAmount, invoice.data.currencyCode)}</dd>
            </dl>
            {invoice.data.notes ? <p className="muted">{invoice.data.notes}</p> : null}
          </div>
        ) : null}
      </Modal>
    </>
  );
}
