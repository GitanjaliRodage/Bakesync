export { StatusBadge };

import type { ReactNode } from 'react';
import { humanizeEnum } from '@/utils/format';

export type StatusTone = 'neutral' | 'success' | 'warning' | 'danger' | 'info';

const STATUS_TONES: Record<string, StatusTone> = {
  ACTIVE: 'success',
  APPROVED: 'success',
  COMPLETED: 'success',
  PAID: 'success',
  PICKED_UP: 'success',
  READY: 'success',
  REFUNDED: 'warning',
  BAKING: 'info',
  CONFIRMED: 'info',
  PLACED: 'info',
  PREPARING: 'info',
  QUALITY_CHECK: 'info',
  QUOTED: 'warning',
  PENDING: 'warning',
  LOW: 'warning',
  NOT_REQUIRED: 'neutral',
  CANCELLED: 'danger',
  FAILED: 'danger',
  INACTIVE: 'danger',
  REJECTED: 'danger',
  OUT_OF_STOCK: 'danger',
};

export interface StatusBadgeProps {
  status?: string | null;
  label?: ReactNode;
  tone?: StatusTone;
  className?: string;
}

export default function StatusBadge({ status, label, tone, className = '' }: StatusBadgeProps) {
  const resolvedTone = tone ?? STATUS_TONES[status?.toUpperCase() ?? ''] ?? 'neutral';
  const content = label ?? (status ? humanizeEnum(status) : '—');

  return <span className={`badge status-chip status-${resolvedTone} ${className}`.trim()}>{content}</span>;
}
