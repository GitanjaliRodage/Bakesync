export { AdminSidebar };

import { Link, NavLink } from 'react-router-dom';
import { useBranding } from '@/contexts/BrandingContext';

export interface AdminSidebarProps {
  open: boolean;
  onClose: () => void;
}

const NAV_GROUPS = [
  {
    title: 'Overview',
    items: [{ to: '/admin', label: 'Dashboard', end: true }],
  },
  {
    title: 'Catalog',
    items: [
      { to: '/admin/products', label: 'Products', end: false },
      { to: '/admin/categories', label: 'Categories', end: false },
      { to: '/admin/inventory', label: 'Inventory', end: false },
      { to: '/admin/media', label: 'Media library', end: false },
    ],
  },
  {
    title: 'Operations',
    items: [
      { to: '/admin/orders', label: 'Orders', end: false },
      { to: '/admin/bookings', label: 'Bookings', end: false },
      { to: '/admin/billing', label: 'Billing', end: false },
      { to: '/admin/reports', label: 'Reports', end: false },
    ],
  },
  {
    title: 'People & content',
    items: [
      { to: '/admin/customers', label: 'Customers', end: false },
      { to: '/admin/gallery', label: 'Gallery', end: false },
      { to: '/admin/reviews', label: 'Reviews', end: false },
      { to: '/admin/blog', label: 'Blog', end: false },
      { to: '/admin/faq', label: 'FAQ', end: false },
      { to: '/admin/banners', label: 'Banners', end: false },
    ],
  },
  {
    title: 'System',
    items: [
      { to: '/admin/notifications', label: 'Notifications', end: false },
      { to: '/admin/settings', label: 'Settings', end: false },
      { to: '/admin/audit-logs', label: 'Audit logs', end: false },
    ],
  },
];

export default function AdminSidebar({ open, onClose }: AdminSidebarProps) {
  const { settings } = useBranding();
  const businessName = settings?.businessName ?? 'BakeSync';
  const tagline = settings?.tagline ?? 'Operations';

  return (
    <aside className={`admin-sidebar${open ? ' is-open' : ''}`} aria-label="Admin navigation">
      <div className="sidebar-head">
        <Link to="/admin" className="sidebar-brand" onClick={onClose}>
          {settings?.logoUrl ? <img className="sidebar-brand-logo" src={settings.logoUrl} alt="" /> : null}
          <span>
            <strong>{businessName}</strong>
            <small>{tagline}</small>
          </span>
        </Link>
        <button type="button" className="sidebar-close" onClick={onClose} aria-label="Close navigation">&times;</button>
      </div>
      <nav className="sidebar-nav">
        {NAV_GROUPS.map((group) => (
          <div className="sidebar-group" key={group.title}>
            <p className="sidebar-group-title">{group.title}</p>
            <ul>
              {group.items.map((item) => (
                <li key={item.to}>
                  <NavLink
                    to={item.to}
                    end={item.end}
                    onClick={onClose}
                    className={({ isActive }) => `sidebar-link${isActive ? ' is-active' : ''}`}
                  >
                    {item.label}
                  </NavLink>
                </li>
              ))}
            </ul>
          </div>
        ))}
      </nav>
      <div className="sidebar-foot">
        <Link to="/" className="sidebar-storefront" onClick={onClose}>View storefront &rarr;</Link>
      </div>
    </aside>
  );
}
