import { Outlet } from 'react-router-dom';
import PublicFooter from '@/components/layout/PublicFooter';
import PublicHeader from '@/components/layout/PublicHeader';
import '@/styles/customer.css';

export default function CustomerLayout() {
  return (
    <div className="customer-layout">
      <a className="skip-link" href="#main-content">Skip to content</a>
      <PublicHeader />
      <main id="main-content" className="customer-main">
        <Outlet />
      </main>
      <PublicFooter />
    </div>
  );
}
