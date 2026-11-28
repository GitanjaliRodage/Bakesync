export { CollectionSection };

import type { ReactNode } from 'react';
import { Link } from 'react-router-dom';
import SectionHeading from '@/components/common/SectionHeading';
import type { ProductResponse, ProductVariantResponse } from '@/types';
import ProductGrid from './ProductGrid';

export interface CollectionSectionProps {
  title: string;
  eyebrow?: string;
  description?: string;
  products?: ProductResponse[];
  loading?: boolean;
  error?: string | Error | null;
  onAdd?: (variant: ProductVariantResponse) => void | Promise<void>;
  onRetry?: () => void;
  viewAllHref?: string;
  viewAllLabel?: string;
  showViewAll?: boolean;
  columns?: 2 | 3 | 4;
  children?: ReactNode;
  className?: string;
}

export default function CollectionSection({
  title,
  eyebrow,
  description,
  products,
  loading = false,
  error = null,
  onAdd,
  onRetry,
  viewAllHref = '/products',
  viewAllLabel = 'View all',
  showViewAll = true,
  columns = 3,
  children,
  className = '',
}: CollectionSectionProps) {
  const action = showViewAll ? <Link className="text-link" to={viewAllHref}>{viewAllLabel} &rarr;</Link> : undefined;

  return (
    <section className={`collection-section ${className}`.trim()}>
      <div className="container">
        <SectionHeading title={title} eyebrow={eyebrow} description={description} action={action} />
        {children ?? (
          <ProductGrid
            products={products}
            loading={loading}
            error={error}
            onAdd={onAdd}
            onRetry={onRetry}
            columns={columns}
          />
        )}
      </div>
    </section>
  );
}
