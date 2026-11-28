export { LowStockPanel };

import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import LoadingState from '@/components/common/LoadingState';
import StatusBadge from '@/components/common/StatusBadge';

export interface LowStockItem {
  id: number | string;
  productName: string;
  variantName?: string | null;
  sku?: string | null;
  quantityOnHand?: number | null;
  reservedQuantity?: number | null;
}

export interface LowStockPanelProps {
  items: LowStockItem[];
  threshold?: number;
  loading?: boolean;
  onSelect?: (item: LowStockItem) => void;
  className?: string;
}

export default function LowStockPanel({
  items,
  threshold = 5,
  loading = false,
  onSelect,
  className = '',
}: LowStockPanelProps) {
  if (loading) {
    return <LoadingState compact label="Checking inventory" />;
  }

  const lowItems = items.filter((item) => (item.quantityOnHand ?? 0) <= threshold);

  return (
    <section className={`low-stock-panel ${className}`.trim()}>
      <div className="panel-head">
        <div>
          <h2>Low stock</h2>
          <p className="muted">{lowItems.length === 0 ? 'All items are above threshold.' : `${lowItems.length} item${lowItems.length === 1 ? '' : 's'} need attention.`}</p>
        </div>
        <Link className="text-link" to="/admin/inventory">Manage inventory &rarr;</Link>
      </div>
      {lowItems.length === 0 ? (
        <EmptyState compact title="Stock levels look healthy" description={`Nothing is at or below ${threshold} units.`} />
      ) : (
        <ul className="stock-list">
          {lowItems.map((item) => {
            const quantity = item.quantityOnHand ?? 0;
            const content = (
              <>
                <span className="stock-item-copy">
                  <strong>{item.productName}</strong>
                  <small>{[item.variantName, item.sku].filter(Boolean).join(' · ') || 'Default variant'}</small>
                </span>
                <span className="stock-item-value">
                  <span>{quantity} left</span>
                  <StatusBadge status={quantity <= 0 ? 'OUT_OF_STOCK' : 'LOW'} />
                </span>
              </>
            );
            return (
              <li className="stock-item" key={item.id}>
                {onSelect ? (
                  <button type="button" onClick={() => onSelect(item)} className="stock-item-button">{content}</button>
                ) : content}
              </li>
            );
          })}
        </ul>
      )}
    </section>
  );
}
