import { useMemo, useState, type FormEvent } from 'react';
import Button from '@/components/common/Button';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import Modal from '@/components/common/Modal';
import PageHeader from '@/components/common/PageHeader';
import StatusBadge from '@/components/common/StatusBadge';
import DataTable, { type DataTableColumn } from '@/components/dashboard/DataTable';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { catalogService } from '@/services/catalogService';
import type { StockBalanceResponse } from '@/types';
import { formatDateTime, humanizeEnum } from '@/utils/format';

type ManualMovement = 'STOCK_IN' | 'STOCK_OUT' | 'ADJUSTMENT';

interface MovementTarget {
  balance: StockBalanceResponse;
  mode: ManualMovement;
}

const MODE_LABELS: Record<ManualMovement, string> = {
  STOCK_IN: 'Stock in',
  STOCK_OUT: 'Stock out',
  ADJUSTMENT: 'Adjust stock',
};

export default function InventoryAdminPage() {
  const toast = useToast();
  const [search, setSearch] = useState('');
  const [movementTarget, setMovementTarget] = useState<MovementTarget | null>(null);
  const [quantity, setQuantity] = useState('');
  const [reason, setReason] = useState('');
  const [historyTarget, setHistoryTarget] = useState<StockBalanceResponse | null>(null);
  const [acting, setActing] = useState(false);

  const balances = useApi(() => catalogService.listStockBalances(), []);
  const history = useApi(
    () => (historyTarget == null ? Promise.resolve([]) : catalogService.listStockMovements(historyTarget.variantId)),
    [historyTarget?.variantId],
  );

  const rows = useMemo(() => {
    const all = balances.data ?? [];
    const term = search.trim().toLowerCase();
    if (term === '') {
      return all;
    }
    return all.filter((balance) =>
      [balance.productName, balance.variantName, balance.sku ?? ''].some((value) => value.toLowerCase().includes(term)));
  }, [balances.data, search]);

  const openMovement = (balance: StockBalanceResponse, mode: ManualMovement) => {
    setMovementTarget({ balance, mode });
    setQuantity('');
    setReason('');
  };

  const submitMovement = async (event: FormEvent<HTMLFormElement>) => {
    event.preventDefault();
    if (!movementTarget) {
      return;
    }
    const parsed = Number(quantity);
    if (!Number.isInteger(parsed) || parsed === 0) {
      toast.error('Enter a whole, non-zero quantity.');
      return;
    }
    if (movementTarget.mode !== 'ADJUSTMENT' && parsed < 0) {
      toast.error('Quantity must be greater than zero.');
      return;
    }
    if (reason.trim() === '') {
      toast.error('A reason is required for manual stock changes.');
      return;
    }
    setActing(true);
    try {
      const payload = {
        movementType: movementTarget.mode,
        quantityDelta: parsed,
        reason: reason.trim(),
      };
      const variantId = movementTarget.balance.variantId;
      if (movementTarget.mode === 'STOCK_IN') {
        await catalogService.stockIn(variantId, payload);
      } else if (movementTarget.mode === 'STOCK_OUT') {
        await catalogService.stockOut(variantId, payload);
      } else {
        await catalogService.adjustStock(variantId, payload);
      }
      toast.success('Stock updated.');
      setMovementTarget(null);
      balances.reload();
      if (historyTarget?.variantId === variantId) {
        history.reload();
      }
    } catch (cause) {
      toast.error(getErrorMessage(cause));
    } finally {
      setActing(false);
    }
  };

  const columns: DataTableColumn<StockBalanceResponse>[] = [
    {
      key: 'product',
      header: 'Product',
      sortable: true,
      accessor: (row) => row.productName,
      render: (row) => (
        <span className="recent-order-copy">
          <strong>{row.productName}</strong>
          <small>{row.variantName}</small>
        </span>
      ),
    },
    { key: 'sku', header: 'SKU', accessor: (row) => row.sku },
    {
      key: 'onHand',
      header: 'On hand',
      align: 'right',
      sortable: true,
      accessor: (row) => row.quantityOnHand,
      render: (row) => {
        const onHand = row.quantityOnHand ?? 0;
        return (
          <span className="admin-actions">
            {onHand}
            <StatusBadge status={onHand <= 0 ? 'OUT_OF_STOCK' : onHand <= 10 ? 'LOW' : 'ACTIVE'} label={onHand <= 0 ? 'Out' : onHand <= 10 ? 'Low' : 'OK'} />
          </span>
        );
      },
    },
    {
      key: 'reserved',
      header: 'Reserved',
      align: 'right',
      accessor: (row) => row.reservedQuantity,
    },
    {
      key: 'available',
      header: 'Available',
      align: 'right',
      sortable: true,
      accessor: (row) => (row.quantityOnHand ?? 0) - (row.reservedQuantity ?? 0),
    },
    {
      key: 'actions',
      header: 'Actions',
      render: (row) => (
        <span className="admin-actions">
          <Button size="sm" variant="outline" onClick={() => openMovement(row, 'STOCK_IN')}>Stock in</Button>
          <Button size="sm" variant="outline" onClick={() => openMovement(row, 'STOCK_OUT')}>Stock out</Button>
          <Button size="sm" variant="ghost" onClick={() => openMovement(row, 'ADJUSTMENT')}>Adjust</Button>
          <Button size="sm" variant="ghost" onClick={() => setHistoryTarget(row)}>History</Button>
        </span>
      ),
    },
  ];

  return (
    <>
      <PageHeader title="Inventory" description="Track stock levels and record every movement." />
      <div className="admin-toolbar">
        <TextInput
          label="Search"
          type="search"
          placeholder="Search by product, variant or SKU"
          value={search}
          onChange={(event) => setSearch(event.target.value)}
        />
      </div>
      {balances.error ? (
        <ErrorState message={balances.error} onRetry={balances.reload} />
      ) : (
        <DataTable
          columns={columns}
          rows={rows}
          getRowId={(row) => row.id}
          loading={balances.loading}
          emptyMessage="No stock balances match your search."
          ariaLabel="Stock balances"
        />
      )}

      <Modal
        open={movementTarget !== null}
        title={movementTarget ? `${MODE_LABELS[movementTarget.mode]} · ${movementTarget.balance.variantName}` : 'Stock movement'}
        onClose={() => setMovementTarget(null)}
        footer={(
          <>
            <Button variant="ghost" onClick={() => setMovementTarget(null)}>Cancel</Button>
            <Button type="submit" form="stock-movement-form" loading={acting}>Record movement</Button>
          </>
        )}
      >
        {movementTarget ? (
          <form id="stock-movement-form" className="admin-form" onSubmit={submitMovement}>
            <p className="muted">
              Current on hand: {movementTarget.balance.quantityOnHand ?? 0} · Reserved: {movementTarget.balance.reservedQuantity ?? 0}
            </p>
            <TextInput
              label={movementTarget.mode === 'ADJUSTMENT' ? 'Quantity delta (use negative to reduce)' : 'Quantity'}
              type="number"
              step="1"
              required
              min={movementTarget.mode === 'ADJUSTMENT' ? undefined : 1}
              value={quantity}
              onChange={(event) => setQuantity(event.target.value)}
            />
            <TextArea
              label="Reason"
              required
              hint="Recorded in the movement history and audit log."
              value={reason}
              onChange={(event) => setReason(event.target.value)}
            />
          </form>
        ) : null}
      </Modal>

      <Modal
        open={historyTarget !== null}
        title={historyTarget ? `Movement history · ${historyTarget.variantName}` : 'Movement history'}
        onClose={() => setHistoryTarget(null)}
      >
        {history.loading ? <LoadingState compact label="Loading movements" /> : null}
        {history.error ? <ErrorState compact message={history.error} onRetry={history.reload} /> : null}
        {!history.loading && !history.error ? (
          <DataTable
            columns={[
              {
                key: 'createdAt',
                header: 'When',
                sortable: true,
                accessor: (row) => row.createdAt,
                render: (row) => formatDateTime(row.createdAt) || '—',
              },
              {
                key: 'type',
                header: 'Type',
                render: (row) => <span className="admin-badge">{humanizeEnum(row.movementType)}</span>,
              },
              {
                key: 'delta',
                header: 'Delta',
                align: 'right',
                accessor: (row) => row.quantityDelta,
              },
              {
                key: 'balanceAfter',
                header: 'Balance after',
                align: 'right',
                accessor: (row) => row.balanceAfter,
              },
              { key: 'reason', header: 'Reason', accessor: (row) => row.reason },
            ]}
            rows={history.data ?? []}
            getRowId={(row) => row.id}
            emptyMessage="No movements recorded for this variant yet."
            ariaLabel="Stock movements"
          />
        ) : null}
      </Modal>
    </>
  );
}
