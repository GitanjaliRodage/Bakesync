import { useMemo, useState } from 'react';
import ErrorState from '@/components/common/ErrorState';
import PageHeader from '@/components/common/PageHeader';
import Pagination from '@/components/common/Pagination';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import SelectInput from '@/components/forms/SelectInput';
import TextInput from '@/components/forms/TextInput';
import { useApi } from '@/hooks/useApi';
import { auditService } from '@/services/auditService';
import type { AuditLogResponse } from '@/types';
import { formatDateTime } from '@/utils/format';

const PAGE_SIZE = 20;

export default function AuditLogsAdminPage() {
  const [actionFilter, setActionFilter] = useState('');
  const [entityFilter, setEntityFilter] = useState('');
  const [search, setSearch] = useState('');
  const [page, setPage] = useState(0);

  const logs = useApi(() => auditService.listAuditLogs(), []);

  const actions = useMemo(
    () => Array.from(new Set((logs.data ?? []).map((log) => log.action))).sort(),
    [logs.data],
  );
  const entityTypes = useMemo(
    () => Array.from(new Set((logs.data ?? []).map((log) => log.entityType))).sort(),
    [logs.data],
  );

  const filtered = useMemo(() => {
    const term = search.trim().toLowerCase();
    return (logs.data ?? []).filter((log) => {
      if (actionFilter !== '' && log.action !== actionFilter) {
        return false;
      }
      if (entityFilter !== '' && log.entityType !== entityFilter) {
        return false;
      }
      if (term === '') {
        return true;
      }
      return [log.actorEmail ?? '', log.details ?? '', log.ipAddress ?? '']
        .some((value) => value.toLowerCase().includes(term));
    });
  }, [logs.data, actionFilter, entityFilter, search]);

  const totalPages = Math.max(1, Math.ceil(filtered.length / PAGE_SIZE));
  const safePage = Math.min(page, totalPages - 1);
  const rows = filtered.slice(safePage * PAGE_SIZE, safePage * PAGE_SIZE + PAGE_SIZE);

  const columns: DataTableColumn<AuditLogResponse>[] = [
    {
      key: 'createdAt',
      header: 'When',
      sortable: true,
      accessor: (row) => row.createdAt,
      render: (row) => formatDateTime(row.createdAt) || '—',
    },
    {
      key: 'actor',
      header: 'Actor',
      sortable: true,
      accessor: (row) => row.actorEmail,
      render: (row) => row.actorEmail ?? 'System',
    },
    {
      key: 'action',
      header: 'Action',
      sortable: true,
      accessor: (row) => row.action,
      render: (row) => <span className="admin-badge">{row.action}</span>,
    },
    {
      key: 'entity',
      header: 'Entity',
      sortable: true,
      accessor: (row) => row.entityType,
      render: (row) => (row.entityId == null ? row.entityType : `${row.entityType} #${row.entityId}`),
    },
    { key: 'details', header: 'Details', accessor: (row) => row.details },
    { key: 'ip', header: 'IP address', accessor: (row) => row.ipAddress },
  ];

  return (
    <>
      <PageHeader title="Audit logs" description="Every administrative action, recorded for accountability." />
      <div className="admin-toolbar">
        <SelectInput
          label="Action"
          value={actionFilter}
          options={[{ value: '', label: 'All actions' }, ...actions.map((action) => ({ value: action, label: action }))]}
          onChange={(event) => { setActionFilter(event.target.value); setPage(0); }}
        />
        <SelectInput
          label="Entity"
          value={entityFilter}
          options={[{ value: '', label: 'All entities' }, ...entityTypes.map((entity) => ({ value: entity, label: entity }))]}
          onChange={(event) => { setEntityFilter(event.target.value); setPage(0); }}
        />
        <TextInput
          label="Search"
          type="search"
          placeholder="Search actor, details or IP"
          value={search}
          onChange={(event) => { setSearch(event.target.value); setPage(0); }}
        />
      </div>
      {logs.error ? (
        <ErrorState message={logs.error} onRetry={logs.reload} />
      ) : (
        <>
          <DataTable
            columns={columns}
            rows={rows}
            getRowId={(row) => row.id}
            loading={logs.loading}
            emptyMessage="No audit entries match your filters."
            ariaLabel="Audit logs"
          />
          <Pagination page={safePage + 1} totalPages={totalPages} onPageChange={(next) => setPage(next - 1)} />
        </>
      )}
    </>
  );
}
