import { api } from './api';
import type { PaymentResponse, PaymentSessionResponse } from '../types';

export const paymentService = {
  async createCheckoutSession(orderId: number): Promise<PaymentSessionResponse> {
    const { data } = await api.post<PaymentSessionResponse>(`/payments/checkout/${orderId}`);
    return data;
  },

  async getPayment(orderId: number): Promise<PaymentResponse> {
    const { data } = await api.get<PaymentResponse>(`/orders/${orderId}/payment`);
    return data;
  },
};

export default paymentService;
