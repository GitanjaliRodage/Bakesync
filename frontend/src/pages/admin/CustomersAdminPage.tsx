import { useMemo, useState } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import TextInput from '@/components/forms/TextInput';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { authService } from '@/services/authService';
import type { UserResponse } from '@/types';
import { formatDateTime, humanizeEnum } from '@/utils/format';

export default function CustomersAdminPage() {
  const toast = useToast();
  const { user } = useAuth();
  const [search, setSearch] = useState('');
  const [acting, setActing] = useState(false);
  const [pendingToggle, setPendingToggle] = useState<UserResponse | null>(null);

  const users = useApi(() => authService.listUsers(), []);

  const rows = useMemo(() => {
    const all = users.data ?? [];
    const term = search.trim().toLowerCase();
    if (term === '') {
      return all;
    }
    return all.filter((candidate) =>
      [candidate.fullName, candidate.email, candidate.phone ?? ''].some((value) => value.toLowerCase().includes(term)));
  }, [users.data, search]);

  const confirmToggle = async () => {
    if (!pendingToggle) {
      return;
    }
    setActing(true);
    try {
      const nextActive = !(pendingToggle.active ?? true);
      await authService.setActive(pendingToggle.id, nextActive);
      toast.success(nextActive ? 'Account activated.' : 'Account deactivated.');
      setPendingToggle(null);
      users.reload();
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<UserResponse>[] = [
    {
      key: 'name',
      header: 'Name',
      sortable: true,
      accessor: (row) => row.fullName,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.fullName}</strong>
          <small>{row.email}</small>
        </span>
      ),
    },
    { key: 'phone', header: 'Phone', accessor: (row) => row.phone },
    {
      key: 'role',
      header: 'Role',
      render: (row) => <span className="admin-badge">{humanizeEnum(row.role)}</span>,
    },
    {
      key: 'joined',
      header: 'Joined',
      sortable: true,
      accessor: (row) => row.createdAt,
      render: (row) => formatDateTime(row.createdAt) || '—',
    },
    {
      key: 'status',
      header: 'Status',
      render: (row) => <StatusBadge status={(row.active ?? true) ? 'ACTIVE' : 'INACTIVE'} />,
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => {
        const isSelf = user?.id === row.id;
        const isActive = row.active ?? true;
        return (
          <Button
            size="sm"
            variant={isActive ? 'danger' : 'outline'}
            disabled={acting || isSelf}
            title={isSelf ? 'You cannot change your own account status.' : undefined}
            onClick={() => setPendingToggle(row)}
          >
            {isActive ? 'Deactivate' : 'Activate'}
          </Button>
        );
      },
    },
  ];

  return (
    <>
      <PageHeader title="Customers" description="Manage customer and staff accounts." />
      <div className="admin-toolbar">
        <TextInput
          label="Search"
          type="search"
          placeholder="Search by name, email or phone"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {users.error ? (
        <ErrorState message={users.error} onRetry={users.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          getRowId={(row) => row.id}
          loading={users.loading}
          emptyMessage="No accounts match your search."
          ariaLabel="Users"
        />
      )}

      <Modal
        open={pendingToggle !== null}
        title={(pendingToggle?.active ?? true) ? 'Deactivate account' : 'Activate account'}
        onClose={() => setPendingToggle(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setPendingToggle(null)}>Cancel</Button>
            <Button
              variant={(pendingToggle?.active ?? true) ? 'danger' : 'primary'}
              loading={acting}
              onClick={confirmToggle}
            >
              {(pendingToggle?.active ?? true) ? 'Deactivate' : 'Activate'}
            </Button>
          </>
        )}
      >
        <p>
          {(pendingToggle?.active ?? true)
            ? `Deactivate ${pendingToggle?.fullName ?? 'this account'}? They will no longer be able to sign in.`
            : `Activate ${pendingToggle?.fullName ?? 'this account'}? They will regain access.`}
        </p>
      </Modal>
    </>
  );
}
