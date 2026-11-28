export { AdminTopbar };

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';

export interface AdminTopbarProps {
  onMenuToggle: () => void;
}

const PAGE_TITLES: Record<string, string> = {
  '/admin': 'Dashboard',
  '/admin/products': 'Products',
  '/admin/categories': 'Categories',
  '/admin/orders': 'Orders',
  '/admin/bookings': 'Bookings',
  '/admin/customers': 'Customers',
  '/admin/inventory': 'Inventory',
  '/admin/billing': 'Billing',
  '/admin/reports': 'Reports',
  '/admin/gallery': 'Gallery',
  '/admin/reviews': 'Reviews',
  '/admin/blog': 'Blog',
  '/admin/faq': 'FAQ',
  '/admin/banners': 'Banners',
  '/admin/media': 'Media library',
  '/admin/notifications': 'Notifications',
  '/admin/settings': 'Settings',
  '/admin/audit-logs': 'Audit logs',
  '/admin/audit': 'Audit logs',
};

function initials(name: string): string {
  return name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase() ?? '')
    .join('');
}

export default function AdminTopbar({ onMenuToggle }: AdminTopbarProps) {
  const { pathname } = useLocation();
  const { user, logout } = useAuth();
  const navigate = useNavigate();
  const title = PAGE_TITLES[pathname] ?? 'Admin';

  const handleSignOut = async () => {
    await logout();
    navigate('/login', { replace: true });
  };

  return (
    <header className="admin-topbar">
      <div className="topbar-left">
        <button type="button" className="topbar-menu-button" onClick={onMenuToggle} aria-label="Toggle navigation">
          <span className="menu-icon" aria-hidden="true" />
        </button>
        <div>
          <p className="topbar-breadcrumb">BakeSync / Admin</p>
          <h1 className="topbar-title">{title}</h1>
        </div>
      </div>
      <div className="topbar-right">
        <Link to="/" className="topbar-storefront">View storefront</Link>
        <div className="topbar-user">
          <span className="topbar-avatar" aria-hidden="true">{initials(user?.fullName ?? 'Admin')}</span>
          <span className="topbar-user-copy">
            <strong>{user?.fullName ?? 'Administrator'}</strong>
            <small>{user?.email ?? ''}</small>
          </span>
        </div>
        <button type="button" className="topbar-signout" onClick={handleSignOut}>Sign out</button>
      </div>
    </header>
  );
}
