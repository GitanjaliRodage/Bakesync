import { api } from '@/services/api';
import type {
  BookingStatusCountResponse,
  LowStockResponse,
  OrderStatusCountResponse,
  ReportBundleResponse,
  ReportSummaryResponse,
  SalesPointResponse,
} from '@/types';

export const reportService = {
  async getSummary(): Promise<ReportSummaryResponse> {
    const { data } = await api.get<ReportSummaryResponse>('/admin/reports/summary');
    return data;
  },

  async getSales(): Promise<SalesPointResponse[]> {
    const { data } = await api.get<SalesPointResponse[]>('/admin/reports/sales');
    return data;
  },

  async getOrdersByStatus(): Promise<OrderStatusCountResponse[]> {
    const { data } = await api.get<OrderStatusCountResponse[]>('/admin/reports/orders-by-status');
    return data;
  },

  async getBookingsByStatus(): Promise<BookingStatusCountResponse[]> {
    const { data } = await api.get<BookingStatusCountResponse[]>('/admin/reports/bookings-by-status');
    return data;
  },

  async getLowStock(): Promise<LowStockResponse[]> {
    const { data } = await api.get<LowStockResponse[]>('/admin/reports/low-stock');
    return data;
  },

  async getBundle(): Promise<ReportBundleResponse> {
    const { data } = await api.get<ReportBundleResponse>('/admin/reports/bundle');
    return data;
  },
};

export default reportService;
