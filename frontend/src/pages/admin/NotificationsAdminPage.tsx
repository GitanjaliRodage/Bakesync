import { useMemo, useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge, { type StatusTone } from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import SelectInput from '@/components/forms/SelectInput';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { authService } from '@/services/authService';
import { notificationService } from '@/services/notificationService';
import type { NotificationResponse, NotificationType } from '@/types';
import { formatDateTime, humanizeEnum } from '@/utils/format';

const NOTIFICATION_TYPES: NotificationType[] = ['INFO', 'SUCCESS', 'WARNING', 'ALERT'];

const TYPE_TONES: Record<NotificationType, StatusTone> = {
  INFO: 'info',
  SUCCESS: 'success',
  WARNING: 'warning',
  ALERT: 'danger',
};

interface NotificationDraft {
  title: string;
  message: string;
  type: NotificationType;
  customerId: string;
}

const EMPTY_DRAFT: NotificationDraft = {
  title: '',
  message: '',
  type: 'INFO',
  customerId: '',
};

export default function NotificationsAdminPage() {
  const toast = useToast();
  const [draft, setDraft] = useState<NotificationDraft | null>(null);
  const [sending, setSending] = useState(false);
  const [typeFilter, setTypeFilter] = useState('');

  const notifications = useApi(() => notificationService.adminNotifications(), []);
  const users = useApi(() => authService.listUsers(), []);

  const customers = useMemo(
    () => (users.data ?? []).filter((candidate) => candidate.role === 'CUSTOMER'),
    [users.data],
  );

  const customerNames = useMemo(() => {
    const map = new Map<number, string>();
    (users.data ?? []).forEach((candidate) => map.set(candidate.id, candidate.fullName));
    return map;
  }, [users.data]);

  const rows = useMemo(() => {
    const all = notifications.data ?? [];
    if (typeFilter === '') {
      return all;
    }
    return all.filter((notification) => notification.type === typeFilter);
  }, [notifications.data, typeFilter]);

  const submit = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!draft) {
      return;
    }
    setSending(true);
    try {
      const created = await notificationService.createNotification({
        title: draft.title.trim(),
        message: draft.message.trim(),
        type: draft.type,
        customerId: draft.customerId === '' ? null : Number(draft.customerId),
      });
      toast.success(`Notification sent to ${created.length} customer${created.length === 1 ? '' : 's'}.`);
      setDraft(null);
      notifications.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setSending(false);
    }
  };

  const columns: DataTableColumn<NotificationResponse>[] = [
    {
      key: 'title',
      header: 'Notification',
      sortable: true,
      accessor: (row) => row.title,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.title}</strong>
          <small>{row.message}</small>
        </span>
      ),
    },
    {
      key: 'type',
      header: 'Type',
      render: (row) => <StatusBadge status={row.type} tone={TYPE_TONES[row.type]} />,
    },
    {
      key: 'customer',
      header: 'Recipient',
      render: (row) => (row.customerId == null ? 'Broadcast' : customerNames.get(row.customerId) ?? `Customer #${row.customerId}`),
    },
    {
      key: 'read',
      header: 'Read',
      render: (row) => <StatusBadge status={row.isRead ? 'ACTIVE' : 'PENDING'} label={row.isRead ? 'Read' : 'Unread'} />,
    },
    {
      key: 'createdAt',
      header: 'Sent',
      sortable: true,
      accessor: (row) => row.createdAt,
      render: (row) => formatDateTime(row.createdAt) || '—',
    },
  ];

  return (
    <>
      <PageHeader
        title="Notifications"
        description="Send updates to one customer or broadcast to everyone."
        actions={<Button onClick={() => setDraft({ ...EMPTY_DRAFT })}>New notification</Button>}
      />
      <div className="admin-toolbar">
        <SelectInput
          label="Type"
          value={typeFilter}
          options={[
            { value: '', label: 'All types' },
            ...NOTIFICATION_TYPES.map((type) => ({ value: type, label: humanizeEnum(type) })),
          ]}
          onChange={(event) => setTypeFilter(event.target.value)}
        />
      </div>
      {notifications.error ? (
        <ErrorState message={notifications.error} onRetry={notifications.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          getRowId={(row) => row.id}
          loading={notifications.loading}
          emptyMessage="No notifications have been sent yet."
          ariaLabel="Notifications"
        />
      )}

      <Modal
        open={draft !== null}
        title="New notification"
        onClose={() => setDraft(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setDraft(null)}>Cancel</Button>
            <Button type="submit" form="notification-form" loading={sending}>Send notification</Button>
          </>
        )}
      >
        {draft ? (
          <form id="notification-form" className="admin-form" onSubmit={submit}>
            <TextInput
              label="Title"
              required
              value={draft.title}
              onChange={(event) => setDraft({ ...draft, title: event.target.value })}
            />
            <TextArea
              label="Message"
              required
              value={draft.message}
              onChange={(event) => setDraft({ ...draft, message: event.target.value })}
            />
            <SelectInput
              label="Type"
              value={draft.type}
              options={NOTIFICATION_TYPES.map((type) => ({ value: type, label: humanizeEnum(type) }))}
              onChange={(event) => setDraft({ ...draft, type: event.target.value as NotificationType })}
            />
            <SelectInput
              label="Recipient"
              hint="Leave as broadcast to notify every active customer."
              value={draft.customerId}
              options={[
                { value: '', label: 'Broadcast to all customers' },
                ...customers.map((customer) => ({ value: String(customer.id), label: `${customer.fullName} (${customer.email})` })),
              ]}
              onChange={(event) => setDraft({ ...draft, customerId: event.target.value })}
            />
          </form>
        ) : null}
      </Modal>
    </>
  );
}
