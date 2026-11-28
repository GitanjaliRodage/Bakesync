export { StatCard };

import type { ReactNode } from 'react';

export interface StatCardProps {
  label: string;
  value: ReactNode;
  icon?: ReactNode;
  trend?: string | number;
  trendLabel?: string;
  tone?: 'neutral' | 'success' | 'warning' | 'danger' | 'gold';
  helper?: string;
  className?: string;
}

export default function StatCard({
  label,
  value,
  icon,
  trend,
  trendLabel,
  tone = 'neutral',
  helper,
  className = '',
}: StatCardProps) {
  return (
    <article className={`stat-card stat-tone-${tone} ${className}`.trim()}>
      <div className="stat-card-top">
        <span className="stat-label">{label}</span>
        {icon ? <span className="stat-icon" aria-hidden="true">{icon}</span> : null}
      </div>
      <strong className="stat-value">{value}</strong>
      <div className="stat-card-bottom">
        {trend !== undefined && trend !== null ? (
          <span className="stat-trend">{trend}{trendLabel ? <small> {trendLabel}</small> : null}</span>
        ) : null}
        {helper ? <span className="stat-helper">{helper}</span> : null}
      </div>
    </article>
  );
}
