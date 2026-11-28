export { CategoryCard };

import { Link } from 'react-router-dom';
import type { CategoryResponse } from '@/types';

export interface CategoryCardProps {
  category: CategoryResponse;
  className?: string;
}

export default function CategoryCard({ category, className = '' }: CategoryCardProps) {
  const href = category.slug ? `/categories/${category.slug}` : '/categories';

  return (
    <Link to={href} className={`category-card ${className}`.trim()}>
      <span className="category-card-media">
        {category.imageUrl ? (
          <img src={category.imageUrl} alt={category.name} loading="lazy" />
        ) : (
          <span className="category-card-fallback" aria-hidden="true">{category.name.charAt(0)}</span>
        )}
      </span>
      <span className="category-card-body">
        <strong>{category.name}</strong>
        {category.description ? <span className="category-card-desc">{category.description}</span> : null}
        <span className="category-card-link">Explore &rarr;</span>
      </span>
    </Link>
  );
}
