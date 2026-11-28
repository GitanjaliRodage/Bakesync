import { useMemo, useState } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import SelectInput from '@/components/forms/SelectInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { contentService } from '@/services/contentService';
import type { ReviewResponse } from '@/types';
import { formatDateTime } from '@/utils/format';

export default function ReviewsAdminPage() {
  const toast = useToast();
  const [filter, setFilter] = useState('ALL');
  const [acting, setActing] = useState(false);
  const [pendingDelete, setPendingDelete] = useState<ReviewResponse | null>(null);

  const reviews = useApi(() => contentService.listAdminReviews(), []);

  const rows = useMemo(() => {
    const all = reviews.data ?? [];
    if (filter === 'APPROVED') {
      return all.filter((review) => review.approved);
    }
    if (filter === 'PENDING') {
      return all.filter((review) => !review.approved);
    }
    return all;
  }, [reviews.data, filter]);

  const approve = async (review: ReviewResponse) => {
    setActing(true);
    try {
      await contentService.approveReview(review.id);
      toast.success('Review approved.');
      reviews.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const confirmDelete = async () => {
    if (!pendingDelete) {
      return;
    }
    setActing(true);
    try {
      await contentService.deleteReview(pendingDelete.id);
      toast.success('Review deleted.');
      setPendingDelete(null);
      reviews.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<ReviewResponse>[] = [
    {
      key: 'customer',
      header: 'Customer',
      sortable: true,
      accessor: (row) => row.customerName,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.customerName ?? 'Anonymous'}</strong>
          <small>{formatDateTime(row.createdAt) || '—'}</small>
        </span>
      ),
    },
    {
      key: 'product',
      header: 'Product',
      accessor: (row) => row.productName,
    },
    {
      key: 'rating',
      header: 'Rating',
      align: 'center',
      sortable: true,
      accessor: (row) => row.rating,
      render: (row) => (row.rating == null ? '—' : `${row.rating} / 5`),
    },
    {
      key: 'review',
      header: 'Review',
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.title ?? 'Untitled'}</strong>
          <small>{row.comment ?? '—'}</small>
        </span>
      ),
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={row.approved ? 'APPROVED' : 'PENDING'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <span className="admin-actions">
          {!row.approved ? (
            <Button size="sm" disabled={acting} onClick={() => approve(row)}>Approve</Button>
          ) : null}
          <Button size="sm" variant="danger" disabled={acting} onClick={() => setPendingDelete(row)}>Delete</Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Reviews" description="Moderate customer feedback before it goes live." />
      <div className="admin-toolbar">
        <SelectInput
          label="Filter"
          value={filter}
          options={[
            { value: 'ALL', label: 'All reviews' },
            { value: 'PENDING', label: 'Awaiting approval' },
            { value: 'APPROVED', label: 'Approved' },
          ]}
          onChange={(event) => setFilter(event.target.value)}
        />
      </div>
      {reviews.error ? (
        <ErrorState message={reviews.error} onRetry={reviews.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          getRowId={(row) => row.id}
          loading={reviews.loading}
          emptyMessage="No reviews found for this filter."
          ariaLabel="Reviews"
        />
      )}

      <Modal
        open={pendingDelete !== null}
        title="Delete review"
        onClose={() => setPendingDelete(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingDelete(null)}>Keep</Button>
            <Button variant="danger" loading={acting} onClick={confirmDelete}>Delete</Button>
          </>
        )}
      >
        <p>Delete the review {pendingDelete?.title ? `"${pendingDelete.title}"` : 'from this customer'}? This cannot be undone.</p>
      </Modal>
    </>
  );
}
