import { api } from './api';
import type { BusinessSettingsRequest, BusinessSettingsResponse } from '../types';

export const settingsService = {
  async getPublicSettings(): Promise<BusinessSettingsResponse> {
    const { data } = await api.get<BusinessSettingsResponse>('/public/settings');
    return data;
  },

  async getAdminSettings(): Promise<BusinessSettingsResponse> {
    const { data } = await api.get<BusinessSettingsResponse>('/admin/settings');
    return data;
  },

  async updateSettings(settings: BusinessSettingsRequest): Promise<BusinessSettingsResponse> {
    const { data } = await api.put<BusinessSettingsResponse>('/admin/settings', settings);
    return data;
  },
};

export default settingsService;
