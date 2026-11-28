import { useState } from 'react';
import { Link } from 'react-router-dom';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import { useApi } from '@/hooks/useApi';
import { invoiceService } from '@/services/invoiceService';
import type { InvoiceResponse } from '@/types';
import { formatDateTime, formatMoney } from '@/utils/format';

export default function BillingAdminPage() {
  const [selected, setSelected] = useState<InvoiceResponse | null>(null);
  const invoices = useApi(() => invoiceService.listInvoices(), []);

  const columns: DataTableColumn<InvoiceResponse>[] = [
    {
      key: 'invoiceNumber',
      header: 'Invoice',
      sortable: true,
      accessor: (row) => row.invoiceNumber,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.invoiceNumber}</strong>
          <small>Order #{row.orderId}</small>
        </span>
      ),
    },
    {
      key: 'issuedAt',
      header: 'Issued',
      sortable: true,
      accessor: (row) => row.issuedAt,
      render: (row) => formatDateTime(row.issuedAt) || '—',
    },
    {
      key: 'subtotal',
      header: 'Subtotal',
      align: 'right',
      accessor: (row) => row.subtotal,
      render: (row) => formatMoney(row.subtotal, row.currencyCode),
    },
    {
      key: 'tax',
      header: 'Tax',
      align: 'right',
      accessor: (row) => row.taxAmount,
      render: (row) => formatMoney(row.taxAmount, row.currencyCode),
    },
    {
      key: 'total',
      header: 'Total',
      align: 'right',
      sortable: true,
      accessor: (row) => row.totalAmount,
      render: (row) => formatMoney(row.totalAmount, row.currencyCode),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => setSelected(row)}>View</Button>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Billing" description="Invoice snapshots generated for completed orders." />
      {invoices.error ? (
        <ErrorState message={invoices.error} onRetry={invoices.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={invoices.data ?? []}
          getRowId={(row) => row.id}
          loading={invoices.loading}
          emptyMessage="No invoices have been generated yet."
          ariaLabel="Invoices"
        />
      )}

      <Modal
        open={selected !== null}
        title={selected ? `Invoice ${selected.invoiceNumber}` : 'Invoice'}
        onClose={() => setSelected(null)}
        footer={selected ? (
          <>
            <Link className="text-link" to="/admin/orders">Open orders</Link>
            <Button variant="outline" onClick={() => window.print()}>Print invoice</Button>
          </>
        ) : undefined}
      >
        {selected ? (
          <div className="admin-form">
            <dl className="admin-detail-grid">
              <dt>Business</dt>
              <dd>{selected.businessName ?? '—'}</dd>
              <dt>Order</dt>
              <dd>#{selected.orderId}</dd>
              <dt>Issued</dt>
              <dd>{formatDateTime(selected.issuedAt) || '—'}</dd>
              <dt>Currency</dt>
              <dd>{selected.currencyCode ?? '—'}</dd>
              <dt>Address</dt>
              <dd>{selected.businessAddress ?? '—'}</dd>
              <dt>Contact</dt>
              <dd>{[selected.contactPhone, selected.contactEmail].filter(Boolean).join(' · ') || '—'}</dd>
              <dt>{selected.taxLabel ?? 'Tax'}</dt>
              <dd>{formatMoney(selected.taxAmount, selected.currencyCode)}</dd>
              <dt>Tax number</dt>
              <dd>{selected.taxNumber ?? '—'}</dd>
              <dt>Subtotal</dt>
              <dd>{formatMoney(selected.subtotal, selected.currencyCode)}</dd>
              <dt>Total</dt>
              <dd>{formatMoney(selected.totalAmount, selected.currencyCode)}</dd>
            </dl>
            {selected.notes ? <p className="muted">{selected.notes}</p> : null}
          </div>
        ) : (
          <LoadingState compact label="Loading invoice" />
        )}
      </Modal>
    </>
  );
}
