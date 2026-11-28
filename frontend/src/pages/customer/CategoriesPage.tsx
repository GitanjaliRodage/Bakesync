import { useParams } from 'react-router-dom';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import CategoryCard from '@/components/products/CategoryCard';
import ProductGrid from '@/components/products/ProductGrid';
import { useApi } from '@/hooks/useApi';
import { catalogService } from '@/services/catalogService';
import type { CategoryResponse, ProductResponse } from '@/types';

type CategoryView =
  | { kind: 'list'; categories: CategoryResponse[] }
  | { kind: 'detail'; category: CategoryResponse; products: ProductResponse[] };

export default function CategoriesPage() {
  const { slug } = useParams<{ slug: string }>();

  const view = useApi<CategoryView>(async () => {
    if (slug) {
      const category = await catalogService.getCategoryBySlug(slug);
      const products = await catalogService.listProducts({
        categoryId: category.id,
        activeOnly: true,
        size: 48,
      });
      return { kind: 'detail', category, products: products.content } as CategoryView;
    }
    const categories = await catalogService.listCategories({ activeOnly: true, size: 100 });
    return { kind: 'list', categories: categories.content } as CategoryView;
  }, [slug]);

  const crumbs = slug
    ? [
      { label: 'Home', to: '/' },
      { label: 'Categories', to: '/categories' },
      { label: view.data?.kind === 'detail' ? view.data.category.name : 'Category' },
    ]
    : [{ label: 'Home', to: '/' }, { label: 'Categories' }];

  return (
    <div className="container">
      <Breadcrumbs items={crumbs} />
      <PageHeader
        title={view.data?.kind === 'detail' ? view.data.category.name : 'Categories'}
        eyebrow="Shop collections"
        description={view.data?.kind === 'detail'
          ? view.data.category.description ?? 'Browse the products in this collection.'
          : 'Explore the collections published by the bakery.'}
      />

      {view.loading ? <LoadingState label="Loading categories" /> : null}
      {view.error ? <ErrorState message={view.error} onRetry={view.reload} /> : null}

      {view.data?.kind === 'list' ? (
        view.data.categories.length > 0 ? (
          <div className="category-grid">
            {view.data.categories.map((category) => (
              <CategoryCard category={category} key={category.id} />
            ))}
          </div>
        ) : (
          <EmptyState
            title="No categories yet"
            description="The bakery has not published any product categories."
            to="/products"
            actionLabel="Browse products"
          />
        )
      ) : null}

      {view.data?.kind === 'detail' ? (
        <>
          {view.data.products.length > 0 ? (
            <ProductGrid products={view.data.products} columns={3} />
          ) : (
            <EmptyState
              title="No products in this collection"
              description="Products have not been published in this category yet."
              to="/products"
              actionLabel="Browse all products"
            />
          )}
        </>
      ) : null}
    </div>
  );
}
