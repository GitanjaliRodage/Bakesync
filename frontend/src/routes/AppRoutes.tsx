import { Route, Routes } from 'react-router-dom';
import CustomerLayout from '@/layouts/CustomerLayout';
import AdminLayout from '@/layouts/AdminLayout';
import ProtectedRoute from '@/routes/ProtectedRoute';
import HomePage from '@/pages/customer/HomePage';
import AboutPage from '@/pages/customer/AboutPage';
import ProductsPage from '@/pages/customer/ProductsPage';
import CategoriesPage from '@/pages/customer/CategoriesPage';
import BirthdayCakesPage from '@/pages/customer/BirthdayCakesPage';
import WeddingCakesPage from '@/pages/customer/WeddingCakesPage';
import CustomCakesPage from '@/pages/customer/CustomCakesPage';
import PastriesPage from '@/pages/customer/PastriesPage';
import DairyProductsPage from '@/pages/customer/DairyProductsPage';
import GalleryPage from '@/pages/customer/GalleryPage';
import BestSellersPage from '@/pages/customer/BestSellersPage';
import ReviewsPage from '@/pages/customer/ReviewsPage';
import BlogPage from '@/pages/customer/BlogPage';
import ContactPage from '@/pages/customer/ContactPage';
import FaqPage from '@/pages/customer/FaqPage';
import ProductDetailsPage from '@/pages/customer/ProductDetailsPage';
import CartPage from '@/pages/customer/CartPage';
import CheckoutPage from '@/pages/customer/CheckoutPage';
import LoginPage from '@/pages/customer/LoginPage';
import RegisterPage from '@/pages/customer/RegisterPage';
import CustomerDashboardPage from '@/pages/customer/CustomerDashboardPage';
import MyOrdersPage from '@/pages/customer/MyOrdersPage';
import OrderTrackingPage from '@/pages/customer/OrderTrackingPage';
import WishlistPage from '@/pages/customer/WishlistPage';
import ProfilePage from '@/pages/customer/ProfilePage';
import NotFoundPage from '@/pages/customer/NotFoundPage';
import DashboardPage from '@/pages/admin/DashboardPage';
import ProductsAdminPage from '@/pages/admin/ProductsAdminPage';
import CategoriesAdminPage from '@/pages/admin/CategoriesAdminPage';
import OrdersAdminPage from '@/pages/admin/OrdersAdminPage';
import BookingsAdminPage from '@/pages/admin/BookingsAdminPage';
import CustomersAdminPage from '@/pages/admin/CustomersAdminPage';
import InventoryAdminPage from '@/pages/admin/InventoryAdminPage';
import BillingAdminPage from '@/pages/admin/BillingAdminPage';
import ReportsAdminPage from '@/pages/admin/ReportsAdminPage';
import GalleryAdminPage from '@/pages/admin/GalleryAdminPage';
import ReviewsAdminPage from '@/pages/admin/ReviewsAdminPage';
import BlogAdminPage from '@/pages/admin/BlogAdminPage';
import FaqAdminPage from '@/pages/admin/FaqAdminPage';
import BannersAdminPage from '@/pages/admin/BannersAdminPage';
import MediaManagerPage from '@/pages/admin/MediaManagerPage';
import NotificationsAdminPage from '@/pages/admin/NotificationsAdminPage';
import SettingsAdminPage from '@/pages/admin/SettingsAdminPage';
import AuditLogsAdminPage from '@/pages/admin/AuditLogsAdminPage';

export default function AppRoutes() {
  return (
    <Routes>
      <Route element={<CustomerLayout />}>
        <Route index element={<HomePage />} />
        <Route path="about" element={<AboutPage />} />
        <Route path="products" element={<ProductsPage />} />
        <Route path="categories" element={<CategoriesPage />} />
        <Route path="categories/:slug" element={<CategoriesPage />} />
        <Route path="birthday-cakes" element={<BirthdayCakesPage />} />
        <Route path="wedding-cakes" element={<WeddingCakesPage />} />
        <Route path="custom-cakes" element={<CustomCakesPage />} />
        <Route path="pastries" element={<PastriesPage />} />
        <Route path="dairy-products" element={<DairyProductsPage />} />
        <Route path="gallery" element={<GalleryPage />} />
        <Route path="best-sellers" element={<BestSellersPage />} />
        <Route path="reviews" element={<ReviewsPage />} />
        <Route path="blog" element={<BlogPage />} />
        <Route path="contact" element={<ContactPage />} />
        <Route path="faq" element={<FaqPage />} />
        <Route path="products/:slug" element={<ProductDetailsPage />} />
        <Route path="cart" element={<CartPage />} />
        <Route path="login" element={<LoginPage />} />
        <Route path="register" element={<RegisterPage />} />
        <Route element={<ProtectedRoute />}>
          <Route path="checkout" element={<CheckoutPage />} />
          <Route path="account" element={<CustomerDashboardPage />} />
          <Route path="account/orders" element={<MyOrdersPage />} />
          <Route path="account/orders/:id" element={<OrderTrackingPage />} />
          <Route path="account/wishlist" element={<WishlistPage />} />
          <Route path="account/profile" element={<ProfilePage />} />
        </Route>
        <Route path="*" element={<NotFoundPage />} />
      </Route>
      <Route element={<ProtectedRoute requireAdmin />}>
        <Route path="/admin" element={<AdminLayout />}>
          <Route index element={<DashboardPage />} />
          <Route path="products" element={<ProductsAdminPage />} />
          <Route path="categories" element={<CategoriesAdminPage />} />
          <Route path="orders" element={<OrdersAdminPage />} />
          <Route path="bookings" element={<BookingsAdminPage />} />
          <Route path="customers" element={<CustomersAdminPage />} />
          <Route path="inventory" element={<InventoryAdminPage />} />
          <Route path="billing" element={<BillingAdminPage />} />
          <Route path="reports" element={<ReportsAdminPage />} />
          <Route path="gallery" element={<GalleryAdminPage />} />
          <Route path="reviews" element={<ReviewsAdminPage />} />
          <Route path="blog" element={<BlogAdminPage />} />
          <Route path="faq" element={<FaqAdminPage />} />
          <Route path="banners" element={<BannersAdminPage />} />
          <Route path="media" element={<MediaManagerPage />} />
          <Route path="notifications" element={<NotificationsAdminPage />} />
          <Route path="settings" element={<SettingsAdminPage />} />
          <Route path="audit-logs" element={<AuditLogsAdminPage />} />
          <Route path="audit" element={<AuditLogsAdminPage />} />
          <Route path="*" element={<NotFoundPage />} />
        </Route>
      </Route>
    </Routes>
  );
}
