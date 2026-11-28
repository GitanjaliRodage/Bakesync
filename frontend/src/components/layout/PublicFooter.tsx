export { PublicFooter };

import { Link } from 'react-router-dom';
import { useBranding } from '@/contexts/BrandingContext';

const SHOP_LINKS = [
  { to: '/products', label: 'All products' },
  { to: '/birthday-cakes', label: 'Birthday cakes' },
  { to: '/wedding-cakes', label: 'Wedding cakes' },
  { to: '/custom-cakes', label: 'Custom cakes' },
  { to: '/pastries', label: 'Pastries' },
  { to: '/dairy-products', label: 'Dairy products' },
  { to: '/best-sellers', label: 'Best sellers' },
];

const ABOUT_LINKS = [
  { to: '/about', label: 'Our story' },
  { to: '/gallery', label: 'Gallery' },
  { to: '/reviews', label: 'Reviews' },
  { to: '/blog', label: 'Journal' },
  { to: '/faq', label: 'FAQs' },
  { to: '/contact', label: 'Contact' },
  { to: '/cart', label: 'Your basket' },
];

export default function PublicFooter() {
  const { settings } = useBranding();
  const businessName = settings?.businessName ?? 'BakeSync';
  const tagline = settings?.tagline ?? 'Thoughtful bakes, finished by hand, ready for pickup.';

  return (
    <footer className="public-footer">
      <div className="container footer-grid">
        <div className="footer-brand">
          <div className="footer-logo">
            {settings?.logoUrl ? <img className="footer-logo-image" src={settings.logoUrl} alt="" /> : null}
            <span className="footer-logo-text">{businessName}</span>
          </div>
          <p>{tagline}</p>
          <p className="footer-note">Pickup only · Baked fresh daily</p>
        </div>
        <nav className="footer-col" aria-label="Shop links">
          <h2>Shop</h2>
          <ul>
            {SHOP_LINKS.map((link) => <li key={link.to}><Link to={link.to}>{link.label}</Link></li>)}
          </ul>
        </nav>
        <nav className="footer-col" aria-label="Information links">
          <h2>Explore</h2>
          <ul>
            {ABOUT_LINKS.map((link) => <li key={link.to}><Link to={link.to}>{link.label}</Link></li>)}
          </ul>
        </nav>
        <div className="footer-col footer-visit">
          <h2>Visit us</h2>
          <p>{settings?.address ?? 'Order online and collect your bakes at the bakery counter.'}</p>
          {settings?.contactPhone ? <p>{settings.contactPhone}</p> : null}
          {settings?.contactEmail ? <p><a href={`mailto:${settings.contactEmail}`}>{settings.contactEmail}</a></p> : null}
          <Link className="btn btn-outline btn-sm" to="/cart">View basket</Link>
        </div>
      </div>
      <div className="container footer-bottom">
        <span>&copy; {new Date().getFullYear()} {businessName}. All rights reserved.</span>
        <span>Made for the love of baking.</span>
      </div>
    </footer>
  );
}
