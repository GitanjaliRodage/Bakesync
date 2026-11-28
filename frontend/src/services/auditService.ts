import { api } from './api';
import type { AuditLogResponse } from '../types';

export const auditService = {
  async listAuditLogs(): Promise<AuditLogResponse[]> {
    const { data } = await api.get<AuditLogResponse[]>('/admin/audit-logs');
    return data;
  },
};

export default auditService;
