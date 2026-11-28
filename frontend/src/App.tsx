import { AuthProvider } from '@/contexts/AuthContext';
import { BrandingProvider } from '@/contexts/BrandingContext';
import { CartProvider } from '@/contexts/CartContext';
import { ToastProvider } from '@/contexts/ToastContext';
import ToastViewport from '@/components/common/ToastViewport';
import AppRoutes from '@/routes/AppRoutes';

export default function App() {
  return (
    <ToastProvider>
      <BrandingProvider>
        <AuthProvider>
          <CartProvider>
            <AppRoutes />
            <ToastViewport />
          </CartProvider>
        </AuthProvider>
      </BrandingProvider>
    </ToastProvider>
  );
}
