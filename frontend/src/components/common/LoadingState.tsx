export { LoadingState };

export interface LoadingStateProps {
  label?: string;
  fullPage?: boolean;
  compact?: boolean;
}

export default function LoadingState({ label = 'Loading', fullPage = false, compact = false }: LoadingStateProps) {
  const className = [
    'state-panel',
    'loading-state',
    fullPage ? 'state-fullpage' : '',
    compact ? 'state-compact' : '',
  ].filter(Boolean).join(' ');

  return (
    <div className={className} role="status" aria-live="polite">
      <span className="spinner" aria-hidden="true" />
      <p>{label}</p>
    </div>
  );
}
