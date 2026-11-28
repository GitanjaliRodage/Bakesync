export { Pagination };

export interface PaginationProps {
  page: number;
  totalPages: number;
  onPageChange: (page: number) => void;
  className?: string;
}

export default function Pagination({ page, totalPages, onPageChange, className = '' }: PaginationProps) {
  const total = Math.max(1, totalPages);
  const current = Math.min(Math.max(1, page), total);
  if (total <= 1) {
    return null;
  }

  const start = Math.max(1, current - 2);
  const end = Math.min(total, current + 2);
  const pages: number[] = [];
  for (let value = start; value <= end; value += 1) {
    pages.push(value);
  }

  return (
    <nav className={`pagination ${className}`.trim()} aria-label="Pagination">
      <button type="button" onClick={() => onPageChange(current - 1)} disabled={current <= 1}>Previous</button>
      {pages.map((value) => (
        <button
          key={value}
          type="button"
          onClick={() => onPageChange(value)}
          aria-current={value === current ? 'page' : undefined}
          className={value === current ? 'is-active' : ''}
        >
          {value}
        </button>
      ))}
      <button type="button" onClick={() => onPageChange(current + 1)} disabled={current >= total}>Next</button>
    </nav>
  );
}
