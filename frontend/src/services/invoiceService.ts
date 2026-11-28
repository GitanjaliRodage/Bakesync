import { api } from './api';
import type { InvoiceResponse } from '../types';

export const invoiceService = {
  async getInvoice(orderId: number): Promise<InvoiceResponse> {
    const { data } = await api.get<InvoiceResponse>(`/orders/${orderId}/invoice`);
    return data;
  },

  async listInvoices(): Promise<InvoiceResponse[]> {
    const { data } = await api.get<InvoiceResponse[]>('/admin/invoices');
    return data;
  },
};

export default invoiceService;
