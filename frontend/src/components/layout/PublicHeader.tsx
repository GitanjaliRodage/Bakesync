export { PublicHeader };

import { useEffect, useState } from 'react';
import { Link, NavLink, useLocation } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useBranding } from '@/contexts/BrandingContext';
import { useCart } from '@/contexts/CartContext';

const PRIMARY_NAV = [
  { to: '/', label: 'Home', end: true },
  { to: '/products', label: 'Products', end: false },
  { to: '/categories', label: 'Categories', end: false },
  { to: '/custom-cakes', label: 'Custom Cakes', end: false },
  { to: '/gallery', label: 'Gallery', end: false },
  { to: '/about', label: 'About', end: false },
  { to: '/contact', label: 'Contact', end: false },
];

const MORE_NAV = [
  { to: '/birthday-cakes', label: 'Birthday Cakes' },
  { to: '/wedding-cakes', label: 'Wedding Cakes' },
  { to: '/pastries', label: 'Pastries' },
  { to: '/dairy-products', label: 'Dairy Products' },
  { to: '/best-sellers', label: 'Best Sellers' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/blog', label: 'Blog' },
  { to: '/faq', label: 'FAQ' },
];

export default function PublicHeader() {
  const [menuOpen, setMenuOpen] = useState(false);
  const { pathname } = useLocation();
  const { isAuthenticated, isAdmin } = useAuth();
  const { settings } = useBranding();
  const { itemCount } = useCart();
  const businessName = settings?.businessName ?? 'BakeSync';
  const tagline = settings?.tagline ?? "The Rodage's Golden Bakery";

  useEffect(() => {
    setMenuOpen(false);
  }, [pathname]);

  return (
    <header className="public-header">
      <div className="announcement-bar">
        <div className="container announcement-inner">
          <span>Baked fresh daily</span>
          <span aria-hidden="true">·</span>
          <span>Pickup only</span>
          <span aria-hidden="true">·</span>
          <span>Made with care</span>
          {settings?.contactPhone ? (
            <>
              <span aria-hidden="true">·</span>
              <span>{settings.contactPhone}</span>
            </>
          ) : null}
        </div>
      </div>
      <div className="container header-inner">
        <Link to="/" className="brand" aria-label={`${businessName} home`}>
          {settings?.logoUrl ? <img className="brand-logo" src={settings.logoUrl} alt="" /> : null}
          <span className="brand-copy">
            <h1 className="brand-title">{businessName}</h1>
            <span className="brand-subtitle">{tagline}</span>
          </span>
        </Link>

        <nav className="desktop-nav" aria-label="Main navigation">
          {PRIMARY_NAV.map((item) => (
            <NavLink
              key={item.to}
              to={item.to}
              end={item.end}
              className={({ isActive }) => `nav-link${isActive ? ' is-active' : ''}`}
            >
              {item.label}
            </NavLink>
          ))}
        </nav>

        <div className="header-actions">
          <Link to="/cart" className="icon-link" aria-label={`Shopping cart, ${itemCount} items`}>
            <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
              <path d="M6 8h12l-1 12H7L6 8Z" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinejoin="round" />
              <path d="M9 9V6a3 3 0 0 1 6 0v3" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <span className="icon-link-label">Cart</span>
            {itemCount > 0 ? <span className="cart-count">{itemCount}</span> : null}
          </Link>
          <Link to={isAuthenticated ? '/account' : '/login'} className="icon-link">
            <svg viewBox="0 0 24 24" aria-hidden="true" width="20" height="20">
              <circle cx="12" cy="8" r="3.4" fill="none" stroke="currentColor" strokeWidth="1.7" />
              <path d="M5 20c0-3.6 3.1-5.6 7-5.6s7 2 7 5.6" fill="none" stroke="currentColor" strokeWidth="1.7" strokeLinecap="round" />
            </svg>
            <span className="icon-link-label">{isAuthenticated ? 'Account' : 'Sign in'}</span>
          </Link>
          {isAdmin ? <Link to="/admin" className="header-admin-link">Admin</Link> : null}
          <Link to="/products" className="btn btn-gold btn-sm header-cta">Order for pickup</Link>
          <button
            type="button"
            className="mobile-menu-button"
            aria-expanded={menuOpen}
            aria-controls="public-mobile-nav"
            onClick={() => setMenuOpen((open) => !open)}
          >
            <span className="menu-icon" aria-hidden="true" />
            <span className="sr-only">Toggle navigation</span>
          </button>
        </div>
      </div>

      {menuOpen ? (
        <nav id="public-mobile-nav" className="mobile-nav" aria-label="Mobile navigation">
          <div className="container mobile-nav-inner">
            {PRIMARY_NAV.map((item) => (
              <NavLink key={item.to} to={item.to} end={item.end} className="mobile-nav-link">
                {item.label}
              </NavLink>
            ))}
            {MORE_NAV.map((item) => (
              <Link key={item.to} to={item.to} className="mobile-nav-link">
                {item.label}
              </Link>
            ))}
          </div>
        </nav>
      ) : null}
    </header>
  );
}
