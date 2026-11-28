import { api } from './api';
import type { MediaKind, MediaResponse } from '../types';

function buildFormData(file: File, kind: MediaKind, altText?: string | null): FormData {
  const formData = new FormData();
  formData.append('file', file);
  formData.append('kind', kind);
  formData.append('altText', altText ?? '');
  return formData;
}

export const mediaService = {
  async upload(file: File, kind: MediaKind, altText?: string | null): Promise<MediaResponse> {
    const { data } = await api.post<MediaResponse>('/admin/media', buildFormData(file, kind, altText), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async list(kind?: MediaKind | null): Promise<MediaResponse[]> {
    const { data } = await api.get<MediaResponse[]>('/admin/media', { params: { kind } });
    return data;
  },

  async replace(id: number, file: File, kind: MediaKind = 'GENERAL', altText?: string | null): Promise<MediaResponse> {
    const { data } = await api.put<MediaResponse>(`/admin/media/${id}`, buildFormData(file, kind, altText), {
      headers: { 'Content-Type': 'multipart/form-data' },
    });
    return data;
  },

  async delete(id: number): Promise<void> {
    await api.delete(`/admin/media/${id}`);
  },

  fileUrl(id: number): string {
    const baseURL = api.defaults.baseURL || '/api';
    return `${baseURL.replace(/\/$/, '')}/media/${id}/file`;
  },

  async download(id: number): Promise<Blob> {
    const { data } = await api.get<Blob>(`/media/${id}/file`, { responseType: 'blob' });
    return data;
  },
};

export default mediaService;
