export { EmptyState };

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import Button from './Button';

export interface EmptyStateProps {
  title: string;
  description?: string;
  actionLabel?: string;
  onAction?: () => void;
  to?: string;
  icon?: ReactNode;
  children?: ReactNode;
  compact?: boolean;
}

export default function EmptyState({
  title,
  description,
  actionLabel,
  onAction,
  to,
  icon,
  children,
  compact = false,
}: EmptyStateProps) {
  return (
    <div className={`state-panel empty-state${compact ? ' state-compact' : ''}`}>
      {icon ? <div className="empty-state-icon" aria-hidden="true">{icon}</div> : null}
      <h3>{title}</h3>
      {description ? <p className="muted">{description}</p> : null}
      {children}
      {actionLabel && to ? <Link className="btn btn-primary" to={to}>{actionLabel}</Link> : null}
      {actionLabel && !to && onAction ? <Button onClick={onAction}>{actionLabel}</Button> : null}
    </div>
  );
}
