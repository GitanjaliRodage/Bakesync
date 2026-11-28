import { api } from './api';
import type {
  CancelRequest,
  CheckoutRequest,
  OrderHistoryResponse,
  OrderResponse,
  OrderStatus,
  OrderStatusUpdateRequest,
} from '../types';

export const orderService = {
  async checkout(checkout: CheckoutRequest): Promise<OrderResponse> {
    const { data } = await api.post<OrderResponse>('/orders/checkout', checkout);
    return data;
  },

  async listMine(): Promise<OrderResponse[]> {
    const { data } = await api.get<OrderResponse[]>('/orders/my');
    return data;
  },

  async get(id: number): Promise<OrderResponse> {
    const { data } = await api.get<OrderResponse>(`/orders/${id}`);
    return data;
  },

  async getHistory(id: number): Promise<OrderHistoryResponse[]> {
    const { data } = await api.get<OrderHistoryResponse[]>(`/orders/${id}/history`);
    return data;
  },

  async cancel(id: number, request: CancelRequest | string = {}): Promise<OrderResponse> {
    const payload: CancelRequest = typeof request === 'string' ? { reason: request } : request;
    const { data } = await api.post<OrderResponse>(`/orders/${id}/cancel`, payload);
    return data;
  },

  async adminList(status?: OrderStatus | null): Promise<OrderResponse[]> {
    const { data } = await api.get<OrderResponse[]>('/admin/orders', { params: { status } });
    return data;
  },

  async adminGet(id: number): Promise<OrderResponse> {
    const { data } = await api.get<OrderResponse>(`/admin/orders/${id}`);
    return data;
  },

  async updateStatus(id: number, update: OrderStatusUpdateRequest): Promise<OrderResponse> {
    const { data } = await api.patch<OrderResponse>(`/admin/orders/${id}/status`, update);
    return data;
  },

  async confirmPickup(id: number): Promise<OrderResponse> {
    const { data } = await api.post<OrderResponse>(`/admin/orders/${id}/confirm-pickup`);
    return data;
  },
};

export default orderService;
