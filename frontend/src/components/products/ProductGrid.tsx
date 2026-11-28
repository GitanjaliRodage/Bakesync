export { ProductGrid };

import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import type { ProductResponse, ProductVariantResponse } from '@/types';
import ProductCard from './ProductCard';

export interface ProductGridProps {
  products?: ProductResponse[];
  loading?: boolean;
  error?: string | Error | null;
  emptyMessage?: string;
  onAdd?: (variant: ProductVariantResponse) => void | Promise<void>;
  onRetry?: () => void;
  columns?: 2 | 3 | 4;
  className?: string;
}

export default function ProductGrid({
  products = [],
  loading = false,
  error = null,
  emptyMessage = 'No products are available right now.',
  onAdd,
  onRetry,
  columns = 3,
  className = '',
}: ProductGridProps) {
  const gridClass = `product-grid product-grid-${columns} ${className}`.trim();
  const message = typeof error === 'string' ? error : error?.message;

  if (loading) {
    return (
      <div className={gridClass} aria-busy="true">
        {Array.from({ length: columns }, (_, index) => (
          <div className="product-card product-skeleton" key={index}>
            <div className="skeleton-block skeleton-media" />
            <div className="skeleton-block skeleton-line" />
            <div className="skeleton-block skeleton-line skeleton-line-short" />
          </div>
        ))}
      </div>
    );
  }

  if (message) {
    return <ErrorState message={message} onRetry={onRetry} />;
  }

  if (products.length === 0) {
    return <EmptyState title="Nothing here yet" description={emptyMessage} to="/products" actionLabel="Browse all products" />;
  }

  return (
    <div className={gridClass}>
      {products.map((product) => (
        <ProductCard key={product.id} product={product} onAdd={onAdd} />
      ))}
    </div>
  );
}
