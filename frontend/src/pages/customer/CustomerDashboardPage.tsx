import { Link } from 'react-router-dom';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import OrderCard from '@/components/orders/OrderCard';
import PageHeader from '@/components/common/PageHeader';
import SectionHeading from '@/components/common/SectionHeading';
import StatusBadge from '@/components/common/StatusBadge';
import { useAuth } from '@/contexts/AuthContext';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { bookingService } from '@/services/bookingService';
import { notificationService } from '@/services/notificationService';
import { orderService } from '@/services/orderService';
import type { BookingResponse, NotificationResponse, OrderResponse } from '@/types';
import { formatDate, formatTime } from '@/utils/format';

interface DashboardData {
  orders: OrderResponse[];
  bookings: BookingResponse[];
  notifications: NotificationResponse[];
}

export default function CustomerDashboardPage() {
  const { user } = useAuth();
  const toast = useToast();

  const dashboard = useApi<DashboardData>(async () => {
    const [orders, bookings, notifications] = await Promise.all([
      orderService.listMine(),
      bookingService.listMine(),
      notificationService.myNotifications(),
    ]);
    return { orders, bookings, notifications };
  }, []);

  const handleMarkRead = async (id: number): Promise<void> => {
    try {
      await notificationService.markNotificationRead(id);
      dashboard.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    }
  };

  const orders = dashboard.data?.orders ?? [];
  const bookings = dashboard.data?.bookings ?? [];
  const notifications = dashboard.data?.notifications ?? [];
  const unreadCount = notifications.filter((notification) => !notification.isRead).length;

  return (
    <div className="container">
      <PageHeader
        title={`Welcome back${user?.fullName ? `, ${user.fullName}` : ''}`}
        eyebrow="Your account"
        description="A quick view of your orders, bookings and notifications."
      />

      {dashboard.loading ? <LoadingState label="Loading your dashboard" /> : null}
      {dashboard.error ? <ErrorState message={dashboard.error} onRetry={dashboard.reload} /> : null}

      {dashboard.data ? (
        <>
          <section className="grid-3">
            <div className="faq-item"><p className="eyebrow">Orders</p><h2>{orders.length}</h2><Link className="text-link" to="/account/orders">View orders</Link></div>
            <div className="faq-item"><p className="eyebrow">Custom cake requests</p><h2>{bookings.length}</h2><Link className="text-link" to="/custom-cakes">New request</Link></div>
            <div className="faq-item"><p className="eyebrow">Unread notifications</p><h2>{unreadCount}</h2><span className="muted">Total: {notifications.length}</span></div>
          </section>

          <section className="section">
            <SectionHeading title="Quick links" eyebrow="Your account" />
            <div className="card-grid">
              <Link className="category-card" to="/account/orders"><span className="category-card-body"><strong>My orders</strong><span className="category-card-link">Track and review &rarr;</span></span></Link>
              <Link className="category-card" to="/account/wishlist"><span className="category-card-body"><strong>Wishlist</strong><span className="category-card-link">Saved products &rarr;</span></span></Link>
              <Link className="category-card" to="/account/profile"><span className="category-card-body"><strong>Profile</strong><span className="category-card-link">Update details &rarr;</span></span></Link>
              <Link className="category-card" to="/products"><span className="category-card-body"><strong>Shop products</strong><span className="category-card-link">Browse the collection &rarr;</span></span></Link>
            </div>
          </section>

          <section className="section">
            <SectionHeading
              title="Recent orders"
              eyebrow="Orders"
              action={<Link className="text-link" to="/account/orders">All orders &rarr;</Link>}
            />
            {orders.length === 0 ? (
              <EmptyState compact title="No orders yet" description="Your orders will appear here." to="/products" actionLabel="Browse products" />
            ) : (
              <div className="grid-2">
                {orders.slice(0, 3).map((order) => <OrderCard order={order} key={order.id} showItems={false} />)}
              </div>
            )}
          </section>

          <section className="section">
            <SectionHeading title="Custom cake requests" eyebrow="Bookings" action={<Link className="text-link" to="/custom-cakes">Book a cake &rarr;</Link>} />
            {bookings.length === 0 ? (
              <EmptyState compact title="No requests yet" description="Your custom cake requests will appear here." to="/custom-cakes" actionLabel="Book a custom cake" />
            ) : (
              <div className="card-grid">
                {bookings.slice(0, 3).map((booking) => (
                  <article className="order-card" key={booking.id}>
                    <div className="order-card-head">
                      <div>
                        <p className="order-card-label">Request #{booking.id}</p>
                        <h3>{booking.shapeDesign}</h3>
                      </div>
                      <StatusBadge status={booking.status} />
                    </div>
                    <p className="order-card-items">{booking.flavour} · {booking.weightLabel}</p>
                    <p className="muted">Pickup {formatDate(booking.pickupDate)} at {formatTime(booking.pickupTime)}</p>
                  </article>
                ))}
              </div>
            )}
          </section>

          <section className="section">
            <SectionHeading title="Notifications" eyebrow="Updates" />
            {notifications.length === 0 ? (
              <EmptyState compact title="No notifications" description="Bakery updates will appear here." />
            ) : (
              <div className="faq-list">
                {notifications.map((notification) => (
                  <article className="faq-item" key={notification.id}>
                    <div className="order-card-head">
                      <h3>{notification.title}</h3>
                      <StatusBadge status={notification.type} />
                    </div>
                    <p>{notification.message}</p>
                    <p className="muted">{notification.isRead ? 'Read' : 'Unread'}{notification.createdAt ? ` · ${formatDate(notification.createdAt)}` : ''}</p>
                    {!notification.isRead ? (
                      <button type="button" className="text-link" onClick={() => void handleMarkRead(notification.id)}>Mark as read</button>
                    ) : null}
                  </article>
                ))}
              </div>
            )}
          </section>
        </>
      ) : null}
    </div>
  );
}
