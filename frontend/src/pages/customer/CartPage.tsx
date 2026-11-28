import { useState } from 'react';
import { Link } from 'react-router-dom';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { getErrorMessage } from '@/services/api';
import { formatMoney } from '@/utils/format';

export default function CartPage() {
  const { cart, loading, error, subtotal, itemCount, refresh, updateItem, removeItem, clear } = useCart();
  const toast = useToast();
  const [busy, setBusy] = useState(false);

  const handleUpdate = async (variantId: number, quantity: number): Promise<void> => {
    if (quantity < 1) {
      return;
    }
    setBusy(true);
    try {
      await updateItem(variantId, quantity);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleRemove = async (variantId: number): Promise<void> => {
    setBusy(true);
    try {
      await removeItem(variantId);
      toast.success('Item removed from your basket');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  const handleClear = async (): Promise<void> => {
    setBusy(true);
    try {
      await clear();
      toast.success('Basket cleared');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Basket' }]} />
      <PageHeader
        title="Your basket"
        eyebrow="Order"
        description="Review your items before choosing a pickup time."
      />

      {loading ? <LoadingState label="Loading your basket" /> : null}
      {!loading && error ? <ErrorState message={error} onRetry={() => void refresh()} /> : null}

      {!loading && !error && cart.items.length === 0 ? (
        <EmptyState
          title="Your basket is empty"
          description="Add something from the bakery collection to get started."
          to="/products"
          actionLabel="Browse products"
        />
      ) : null}

      {!loading && !error && cart.items.length > 0 ? (
        <div className="cart-layout">
          <div className="cart-items">
            <div className="toolbar">
              <h2>Items</h2>
              <Button variant="ghost" size="sm" onClick={handleClear} disabled={busy}>Clear basket</Button>
            </div>
            {cart.items.map((item) => (
              <article className="cart-item" key={item.id}>
                <div>
                  <strong>{item.productName}</strong>
                  <p className="muted">
                    {item.variantName ?? 'Standard option'}
                    {item.sku ? ` · ${item.sku}` : ''}
                  </p>
                </div>
                <div className="quantity-control" aria-label={`Quantity for ${item.productName}`}>
                  <button
                    type="button"
                    onClick={() => void handleUpdate(item.variantId, (item.quantity ?? 1) - 1)}
                    disabled={busy || (item.quantity ?? 1) <= 1}
                    aria-label="Decrease quantity"
                  >
                    &minus;
                  </button>
                  <span aria-live="polite">{item.quantity ?? 1}</span>
                  <button
                    type="button"
                    onClick={() => void handleUpdate(item.variantId, (item.quantity ?? 1) + 1)}
                    disabled={busy}
                    aria-label="Increase quantity"
                  >
                    +
                  </button>
                </div>
                <div>
                  <strong>{formatMoney(item.lineTotal)}</strong>
                  <p><button type="button" className="text-link" onClick={() => void handleRemove(item.variantId)} disabled={busy}>Remove</button></p>
                </div>
              </article>
            ))}
          </div>

          <aside className="cart-summary">
            <h2>Order summary</h2>
            <div className="summary-row"><span>Items</span><strong>{itemCount}</strong></div>
            <div className="summary-row summary-total"><span>Subtotal</span><strong>{formatMoney(subtotal)}</strong></div>
            <p className="muted">Pickup is arranged at checkout. Taxes and totals are confirmed when your order is placed.</p>
            <Link className="btn btn-gold btn-block" to="/checkout">Continue to checkout</Link>
            <Link className="text-link" to="/products">Continue shopping</Link>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
