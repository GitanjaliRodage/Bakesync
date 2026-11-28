export { ErrorState };

import Button from './Button';

export interface ErrorStateProps {
  title?: string;
  message?: string;
  onRetry?: () => void;
  retryLabel?: string;
  compact?: boolean;
}

export default function ErrorState({
  title = 'Something went wrong',
  message = 'We could not load this content. Please try again.',
  onRetry,
  retryLabel = 'Try again',
  compact = false,
}: ErrorStateProps) {
  return (
    <div className={`state-panel error-state${compact ? ' state-compact' : ''}`} role="alert">
      <h3>{title}</h3>
      <p className="muted">{message}</p>
      {onRetry ? <Button variant="outline" onClick={onRetry}>{retryLabel}</Button> : null}
    </div>
  );
}
