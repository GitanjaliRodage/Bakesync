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
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { useMediaUrl } from '@/hooks/useMediaUrl';
import { getErrorMessage } from '@/services/api';
import { bookingService } from '@/services/bookingService';
import type { BookingResponse, BookingStatus } from '@/types';
import { formatDate, formatDateTime, formatMoney, formatTime, humanizeEnum } from '@/utils/format';

const BOOKING_STATUSES: BookingStatus[] = ['PENDING', 'QUOTED', 'APPROVED', 'REJECTED', 'CANCELLED'];

const NEXT_STATUSES: Record<BookingStatus, BookingStatus[]> = {
  PENDING: ['REJECTED', 'CANCELLED'],
  QUOTED: ['APPROVED', 'REJECTED', 'CANCELLED'],
  APPROVED: ['CANCELLED'],
  REJECTED: [],
  CANCELLED: [],
};

export default function BookingsAdminPage() {
  const toast = useToast();
  const [statusFilter, setStatusFilter] = useState('');
  const [selectedId, setSelectedId] = useState<number | null>(null);
  const [quotedPrice, setQuotedPrice] = useState('');
  const [adminNotes, setAdminNotes] = useState('');
  const [acting, setActing] = useState(false);

  const bookings = useApi(
    () => bookingService.adminList(statusFilter === '' ? null : (statusFilter as BookingStatus)),
    [statusFilter],
  );
  const detail = useApi(
    () => (selectedId == null ? Promise.resolve(null) : bookingService.adminGet(selectedId)),
    [selectedId],
  );

  const booking = detail.data;
  const referenceUrl = useMediaUrl(booking?.referenceMediaId);

  const openBooking = (row: BookingResponse) => {
    setSelectedId(row.id);
    setQuotedPrice(row.quotedPrice == null ? '' : String(row.quotedPrice));
    setAdminNotes(row.adminNotes ?? '');
  };

  const submitQuote = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (selectedId == null) {
      return;
    }
    const price = Number(quotedPrice);
    if (!Number.isFinite(price) || price < 0) {
      toast.error('Enter a valid quoted price.');
      return;
    }
    setActing(true);
    try {
      await bookingService.quote(selectedId, { quotedPrice: price, adminNotes: adminNotes.trim() || null });
      toast.success('Quote sent to the customer.');
      detail.reload();
      bookings.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const changeStatus = async (status: BookingStatus) => {
    if (selectedId == null) {
      return;
    }
    setActing(true);
    try {
      await bookingService.updateStatus(selectedId, { status, adminNotes: adminNotes.trim() || null });
      toast.success(`Booking marked ${humanizeEnum(status)}.`);
      detail.reload();
      bookings.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<BookingResponse>[] = [
    {
      key: 'customer',
      header: 'Customer',
      sortable: true,
      accessor: (row) => row.customerName,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.customerName ?? `Customer #${row.customerId}`}</strong>
          <small>{formatDateTime(row.createdAt) || '—'}</small>
        </span>
      ),
    },
    {
      key: 'cake',
      header: 'Cake',
      render: (row) => `${row.flavour} · ${row.weightLabel} · ${row.shapeDesign}`,
    },
    {
      key: 'pickup',
      header: 'Pickup',
      render: (row) => `${formatDate(row.pickupDate)} ${formatTime(row.pickupTime)}`.trim(),
    },
    {
      key: 'quote',
      header: 'Quoted',
      align: 'right',
      accessor: (row) => row.quotedPrice,
      render: (row) => (row.quotedPrice == null ? '—' : formatMoney(row.quotedPrice)),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.status} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <Button size="sm" variant="outline" onClick={() => openBooking(row)}>Review</Button>
      ),
    },
  ];

  const statusOptions = [
    { value: '', label: 'All statuses' },
    ...BOOKING_STATUSES.map((status) => ({ value: status, label: humanizeEnum(status) })),
  ];

  return (
    <>
      <PageHeader title="Custom cake bookings" description="Quote, approve and schedule bespoke cakes." />
      <div className="admin-toolbar">
        <SelectInput
          label="Status"
          value={statusFilter}
          options={statusOptions}
          onChange={(event) => setStatusFilter(event.target.value)}
        />
      </div>
      {bookings.error ? (
        <ErrorState message={bookings.error} onRetry={bookings.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={bookings.data ?? []}
          getRowId={(row) => row.id}
          loading={bookings.loading}
          emptyMessage="No bookings found for this filter."
          ariaLabel="Bookings"
        />
      )}

      <Modal
        open={selectedId !== null}
        title={booking ? `Booking #${booking.id}` : 'Booking details'}
        onClose={() => setSelectedId(null)}
      >
        {detail.loading ? <LoadingState compact label="Loading booking" /> : null}
        {detail.error ? <ErrorState compact message={detail.error} onRetry={detail.reload} /> : null}
        {booking ? (
          <div className="admin-form">
            <dl className="admin-detail-grid">
              <dt>Customer</dt>
              <dd>{booking.customerName ?? `Customer #${booking.customerId}`}</dd>
              <dt>Status</dt>
              <dd><StatusBadge status={booking.status} /></dd>
              <dt>Flavour</dt>
              <dd>{booking.flavour}</dd>
              <dt>Weight</dt>
              <dd>{booking.weightLabel}</dd>
              <dt>Shape / design</dt>
              <dd>{booking.shapeDesign}</dd>
              <dt>Theme</dt>
              <dd>{booking.theme ?? '—'}</dd>
              <dt>Pickup</dt>
              <dd>{formatDate(booking.pickupDate)} {formatTime(booking.pickupTime)}</dd>
              <dt>Quoted price</dt>
              <dd>{booking.quotedPrice == null ? 'Not quoted yet' : formatMoney(booking.quotedPrice)}</dd>
            </dl>
            {booking.customMessage ? (
              <p className="muted">Message on cake: {booking.customMessage}</p>
            ) : null}
            {booking.specialInstructions ? (
              <p className="muted">Special instructions: {booking.specialInstructions}</p>
            ) : null}
            {referenceUrl ? (
              <div className="media-tile" style={{ maxWidth: 240 }}>
                <img src={referenceUrl} alt="Customer reference" />
                <p>Reference image</p>
              </div>
            ) : (
              <p className="admin-empty">No reference image supplied.</p>
            )}
            {booking.status === 'PENDING' ? (
              <form className="admin-form" onSubmit={submitQuote}>
                <TextInput
                  label="Quoted price"
                  type="number"
                  min="0"
                  step="0.01"
                  required
                  value={quotedPrice}
                  onChange={(event) => setQuotedPrice(event.target.value)}
                />
                <TextArea
                  label="Admin notes"
                  value={adminNotes}
                  onChange={(event) => setAdminNotes(event.target.value)}
                />
                <div className="admin-actions">
                  <Button type="submit" loading={acting}>Send quote</Button>
                </div>
              </form>
            ) : (
              <TextArea
                label="Admin notes"
                value={adminNotes}
                onChange={(event) => setAdminNotes(event.target.value)}
              />
            )}
            <div className="admin-actions">
              {NEXT_STATUSES[booking.status].map((status) => (
                <Button
                  key={status}
                  size="sm"
                  variant={status === 'APPROVED' ? 'gold' : status === 'CANCELLED' || status === 'REJECTED' ? 'danger' : 'primary'}
                  disabled={acting}
                  onClick={() => changeStatus(status)}
                >
                  {humanizeEnum(status)}
                </Button>
              ))}
            </div>
          </div>
        ) : null}
      </Modal>
    </>
  );
}
