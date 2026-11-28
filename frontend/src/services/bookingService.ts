import { api } from './api';
import type {
  BookingQuoteRequest,
  BookingRequest,
  BookingResponse,
  BookingStatus,
  BookingStatusRequest,
  MediaResponse,
} from '../types';

export const bookingService = {
  async create(booking: BookingRequest): Promise<BookingResponse> {
    const { data } = await api.post<BookingResponse>('/bookings', booking);
    return data;
  },

  async uploadReferenceImage(file: File): Promise<MediaResponse> {
    const body = new FormData();
    body.append('file', file);
    const { data } = await api.post<MediaResponse>('/bookings/reference-images', body);
    return data;
  },

  async listMine(): Promise<BookingResponse[]> {
    const { data } = await api.get<BookingResponse[]>('/bookings/my');
    return data;
  },

  async get(id: number): Promise<BookingResponse> {
    const { data } = await api.get<BookingResponse>(`/bookings/${id}`);
    return data;
  },

  async cancel(id: number): Promise<BookingResponse> {
    const { data } = await api.post<BookingResponse>(`/bookings/${id}/cancel`);
    return data;
  },

  async adminList(status?: BookingStatus | null): Promise<BookingResponse[]> {
    const { data } = await api.get<BookingResponse[]>('/admin/bookings', { params: { status } });
    return data;
  },

  async adminGet(id: number): Promise<BookingResponse> {
    const { data } = await api.get<BookingResponse>(`/admin/bookings/${id}`);
    return data;
  },

  async quote(id: number, quote: BookingQuoteRequest): Promise<BookingResponse> {
    const { data } = await api.patch<BookingResponse>(`/admin/bookings/${id}/quote`, quote);
    return data;
  },

  async updateStatus(id: number, status: BookingStatusRequest): Promise<BookingResponse> {
    const { data } = await api.patch<BookingResponse>(`/admin/bookings/${id}/status`, status);
    return data;
  },
};

export default bookingService;
