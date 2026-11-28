import { useState } from 'react';
import { Outlet } from 'react-router-dom';
import AdminSidebar from '@/components/layout/AdminSidebar';
import AdminTopbar from '@/components/layout/AdminTopbar';
import '@/styles/admin.css';

export default function AdminLayout() {
  const [sidebarOpen, setSidebarOpen] = useState(false);

  return (
    <div className="admin-layout">
      <a className="skip-link" href="#admin-content">Skip to content</a>
      <AdminSidebar open={sidebarOpen} onClose={() => setSidebarOpen(false)} />
      {sidebarOpen ? <button type="button" className="admin-sidebar-overlay" aria-label="Close navigation" onClick={() => setSidebarOpen(false)} /> : null}
      <div className="admin-shell">
        <AdminTopbar onMenuToggle={() => setSidebarOpen((open) => !open)} />
        <main id="admin-content" className="admin-content">
          <Outlet />
        </main>
      </div>
    </div>
  );
}
