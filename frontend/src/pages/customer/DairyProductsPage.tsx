import axios from 'axios';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import CollectionSection from '@/components/products/CollectionSection';
import { useApi } from '@/hooks/useApi';
import { catalogService } from '@/services/catalogService';
import type { CategoryResponse, ProductResponse } from '@/types';

const SLUG = 'dairy-products';

interface CollectionData {
  category: CategoryResponse | null;
  products: ProductResponse[];
}

export default function DairyProductsPage() {
  const collection = useApi<CollectionData>(async () => {
    try {
      const category = await catalogService.getCategoryBySlug(SLUG);
      const products = await catalogService.listProducts({
        categoryId: category.id,
        activeOnly: true,
        size: 48,
      });
      return { category, products: products.content };
    } catch (error) {
      if (axios.isAxiosError(error) && error.response?.status === 404) {
        return { category: null, products: [] };
      }
      throw error;
    }
  }, []);

  return (
    <div className="container">
      <Breadcrumbs items={[{ label: 'Home', to: '/' }, { label: 'Categories', to: '/categories' }, { label: 'Dairy Products' }]} />
      <PageHeader
        title={collection.data?.category?.name ?? 'Dairy Products'}
        eyebrow="Collections"
        description={collection.data?.category?.description ?? 'Explore the dairy products collection.'}
      />

      {collection.loading ? <LoadingState label="Loading dairy products" /> : null}
      {collection.error ? <ErrorState message={collection.error} onRetry={collection.reload} /> : null}

      {collection.data && !collection.data.category ? (
        <EmptyState
          title="Dairy products are not available"
          description="The bakery has not configured this collection yet."
          to="/products"
          actionLabel="Browse products"
        />
      ) : null}

      {collection.data?.category ? (
        <CollectionSection
          title={collection.data.category.name}
          eyebrow="Collection"
          description={collection.data.category.description ?? undefined}
          products={collection.data.products}
          viewAllHref={`/categories/${SLUG}`}
          viewAllLabel="View category"
          showViewAll={false}
        />
      ) : null}
    </div>
  );
}
