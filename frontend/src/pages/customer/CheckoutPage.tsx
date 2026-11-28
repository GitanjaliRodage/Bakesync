import { useState, type FormEvent } from 'react';
import { Link } from 'react-router-dom';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import FormField from '@/components/forms/FormField';
import LoadingState from '@/components/common/LoadingState';
import OrderCard from '@/components/orders/OrderCard';
import PageHeader from '@/components/common/PageHeader';
import PickupSummary from '@/components/orders/PickupSummary';
import TextArea from '@/components/forms/TextArea';
import TextInput from '@/components/forms/TextInput';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { orderService } from '@/services/orderService';
import { paymentService } from '@/services/paymentService';
import { settingsService } from '@/services/settingsService';
import type { OrderResponse } from '@/types';
import { formatMoney } from '@/utils/format';

export default function CheckoutPage() {
  const {
    cart,
    loading: cartLoading,
    error: cartError,
    subtotal,
    itemCount,
    refresh: refreshCart,
    clear,
  } = useCart();
  const toast = useToast();
  const settings = useApi(() => settingsService.getPublicSettings(), []);
  const [pickupDate, setPickupDate] = useState('');
  const [pickupTime, setPickupTime] = useState('');
  const [notes, setNotes] = useState('');
  const [submitting, setSubmitting] = useState(false);
  const [placedOrder, setPlacedOrder] = useState<OrderResponse | null>(null);
  const [paymentNotice, setPaymentNotice] = useState<string | null>(null);

  const handleSubmit = async (event: FormEvent<HTMLFormElement>): Promise<void> => {
    event.preventDefault();
    if (cart.items.length === 0) {
      toast.error('Your basket is empty.');
      return;
    }
    if (!pickupDate || !pickupTime) {
      toast.error('Please choose a pickup date and time.');
      return;
    }
    if (pickupDate < new Date().toISOString().slice(0, 10)) {
      toast.error('Pickup date cannot be in the past.');
      return;
    }

    setSubmitting(true);
    try {
      const order = await orderService.checkout({
        items: cart.items.map((item) => ({
          variantId: item.variantId,
          quantity: item.quantity ?? 1,
        })),
        pickupDate,
        pickupTime,
        notes: notes.trim() || null,
      });
      setPlacedOrder(order);
      await clear();
      try {
        const session = await paymentService.createCheckoutSession(order.id);
        if (session.checkoutUrl) {
          window.location.assign(session.checkoutUrl);
          return;
        }
        setPaymentNotice(session.message ?? 'Online payment is not available right now.');
      } catch (paymentError) {
        setPaymentNotice(getErrorMessage(paymentError));
      }
      toast.success('Your order has been placed.');
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setSubmitting(false);
    }
  };

  const currencyCode = settings.data?.currencyCode;

  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Basket', to: '/cart' }, { label: 'Checkout' }]} />
      <PageHeader title="Checkout" eyebrow="Almost there" description="Confirm your pickup details and place your order." />

      {settings.loading ? <LoadingState label="Loading order details" /> : null}
      {settings.error ? <ErrorState message={settings.error} onRetry={settings.reload} /> : null}
      {!placedOrder && !cartLoading && cartError ? (
        <ErrorState message={cartError} onRetry={() => void refreshCart()} />
      ) : null}

      {placedOrder ? (
        <section className="section">
          <h2>Order placed</h2>
          <p className="lead">Thank you. Your order <strong>{placedOrder.orderNumber}</strong> has been placed.</p>
          {paymentNotice ? (
            <div className="state-panel error-state" role="status">
              <h3>Online payment could not be started</h3>
              <p className="muted">{paymentNotice}</p>
              <p className="muted">Your order has still been placed. Keep your order number for your records.</p>
            </div>
          ) : null}
          <div className="grid-2">
            <OrderCard order={placedOrder} />
            <PickupSummary order={placedOrder} notes={placedOrder.items[0]?.notes} />
          </div>
          <p><Link className="text-link" to={`/account/orders/${placedOrder.id}`}>Track your order &rarr;</Link></p>
        </section>
      ) : null}

      {!placedOrder && settings.data && cartLoading ? <LoadingState label="Loading your basket" /> : null}

      {!placedOrder && settings.data && !cartLoading && !cartError && cart.items.length === 0 ? (
        <EmptyState
          title="Your basket is empty"
          description="Add products before checking out."
          to="/products"
          actionLabel="Browse products"
        />
      ) : null}

      {!placedOrder && settings.data && !cartLoading && !cartError && cart.items.length > 0 ? (
        <div className="checkout-layout">
          <form className="checkout-panel" onSubmit={handleSubmit}>
            <div className="checkout-steps">
              <span className="checkout-step is-active">Basket</span>
              <span className="checkout-step is-active">Pickup details</span>
            </div>
            <h2>Pickup details</h2>
            <div className="form-grid-2">
              <FormField label="Pickup date" required>
                <TextInput type="date" value={pickupDate} onChange={(event) => setPickupDate(event.target.value)} />
              </FormField>
              <FormField label="Pickup time" required>
                <TextInput type="time" value={pickupTime} onChange={(event) => setPickupTime(event.target.value)} />
              </FormField>
            </div>
            <FormField label="Notes" hint="Anything the bakery should know about this order.">
              <TextArea value={notes} onChange={(event) => setNotes(event.target.value)} rows={3} />
            </FormField>
            <div className="form-actions">
              <Button type="submit" variant="gold" size="lg" loading={submitting}>Place order</Button>
              <Link className="text-link" to="/cart">Back to basket</Link>
            </div>
          </form>

          <aside className="cart-summary">
            <h2>Your order</h2>
            {cart.items.map((item) => (
              <div className="summary-row" key={item.id}>
                <span>{item.productName} × {item.quantity ?? 1}</span>
                <strong>{formatMoney(item.lineTotal, currencyCode)}</strong>
              </div>
            ))}
            <div className="summary-row"><span>Items</span><strong>{itemCount}</strong></div>
            <div className="summary-row summary-total">
              <span>Subtotal</span>
              <strong>{formatMoney(subtotal, currencyCode)}</strong>
            </div>
            <p className="muted">Final totals are confirmed by the bakery when the order is placed.</p>
          </aside>
        </div>
      ) : null}
    </div>
  );
}
