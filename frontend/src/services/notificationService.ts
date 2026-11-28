import { api } from '@/services/api';
import type { NotificationRequest, NotificationResponse } from '@/types';

export const notificationService = {
  async myNotifications(): Promise<NotificationResponse[]> {
    const { data } = await api.get<NotificationResponse[]>('/notifications/my');
    return data;
  },

  async markNotificationRead(id: number): Promise<NotificationResponse> {
    const { data } = await api.post<NotificationResponse>(`/notifications/my/${id}/read`);
    return data;
  },

  async markAllNotificationsRead(): Promise<number> {
    const { data } = await api.post<number>('/notifications/my/read-all');
    return data;
  },

  async adminNotifications(): Promise<NotificationResponse[]> {
    const { data } = await api.get<NotificationResponse[]>('/admin/notifications');
    return data;
  },

  async createNotification(notification: NotificationRequest): Promise<NotificationResponse[]> {
    const { data } = await api.post<NotificationResponse[]>('/admin/notifications', notification);
    return data;
  },
};

export default notificationService;
