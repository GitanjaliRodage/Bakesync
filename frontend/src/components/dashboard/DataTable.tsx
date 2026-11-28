export { DataTable };

import { useMemo, useState, type ReactNode } from 'react';
import EmptyState from '@/components/common/EmptyState';
import LoadingState from '@/components/common/LoadingState';

export interface DataTableColumn<T> {
  key: string;
  header: string;
  render?: (row: T, index: number) => ReactNode;
  accessor?: (row: T) => string | number | null | undefined;
  width?: string;
  align?: 'left' | 'center' | 'right';
  sortable?: boolean;
}

export interface DataTableProps<T> {
  columns: DataTableColumn<T>[];
  rows: T[];
  getRowId?: (row: T, index: number) => string | number;
  emptyMessage?: string;
  loading?: boolean;
  onRowClick?: (row: T) => void;
  ariaLabel?: string;
  className?: string;
}

export default function DataTable<T>({
  columns,
  rows,
  getRowId,
  emptyMessage = 'No records to display.',
  loading = false,
  onRowClick,
  ariaLabel,
  className = '',
}: DataTableProps<T>) {
  const [sort, setSort] = useState<{ key: string; direction: 'asc' | 'desc' } | null>(null);

  const sortedRows = useMemo(() => {
    if (!sort) {
      return rows;
    }
    const column = columns.find((item) => item.key === sort.key);
    if (!column?.accessor) {
      return rows;
    }
    const factor = sort.direction === 'asc' ? 1 : -1;
    return [...rows].sort((first, second) => {
      const firstValue = column.accessor?.(first);
      const secondValue = column.accessor?.(second);
      if (firstValue == null && secondValue == null) {
        return 0;
      }
      if (firstValue == null) {
        return 1;
      }
      if (secondValue == null) {
        return -1;
      }
      if (typeof firstValue === 'number' && typeof secondValue === 'number') {
        return (firstValue - secondValue) * factor;
      }
      return String(firstValue).localeCompare(String(secondValue)) * factor;
    });
  }, [rows, columns, sort]);

  if (loading) {
    return <LoadingState compact label="Loading records" />;
  }

  if (rows.length === 0) {
    return <EmptyState compact title="Nothing to show" description={emptyMessage} />;
  }

  const toggleSort = (key: string) => {
    setSort((current) => {
      if (current?.key !== key) {
        return { key, direction: 'asc' };
      }
      return { key, direction: current.direction === 'asc' ? 'desc' : 'asc' };
    });
  };

  return (
    <div className={`table-wrap data-table-wrap ${className}`.trim()}>
      <table className="data-table" aria-label={ariaLabel}>
        <thead>
          <tr>
            {columns.map((column) => {
              const sortDirection = sort?.key === column.key ? sort.direction : undefined;
              return (
                <th
                  key={column.key}
                  scope="col"
                  style={{ width: column.width, textAlign: column.align }}
                  aria-sort={sortDirection ? (sortDirection === 'asc' ? 'ascending' : 'descending') : undefined}
                >
                  {column.sortable && column.accessor ? (
                    <button type="button" className="table-sort" onClick={() => toggleSort(column.key)}>
                      {column.header}
                      <span aria-hidden="true">{sortDirection === 'asc' ? ' ↑' : sortDirection === 'desc' ? ' ↓' : ' ↕'}</span>
                    </button>
                  ) : column.header}
                </th>
              );
            })}
          </tr>
        </thead>
        <tbody>
          {sortedRows.map((row, index) => (
            <tr
              key={getRowId?.(row, index) ?? index}
              className={onRowClick ? 'is-clickable' : undefined}
              onClick={onRowClick ? () => onRowClick(row) : undefined}
            >
              {columns.map((column) => (
                <td key={column.key} style={{ textAlign: column.align }}>
                  {column.render ? column.render(row, index) : column.accessor ? column.accessor(row) ?? '—' : null}
                </td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  );
}
