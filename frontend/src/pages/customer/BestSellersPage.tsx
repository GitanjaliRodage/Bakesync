import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import CollectionSection from '@/components/products/CollectionSection';
import { useApi } from '@/hooks/useApi';
import { catalogService } from '@/services/catalogService';
import type { ProductResponse } from '@/types';

export default function BestSellersPage() {
  const bestSellers = useApi<ProductResponse[]>(async () => {
    const result = await catalogService.listBestSellers({ size: 48 });
    return result.content;
  }, []);

  return (
    <div className="container">
      <PageHeader
        title="Best sellers"
        eyebrow="Most loved"
        description="The products customers keep coming back for."
      />

      {bestSellers.loading ? <LoadingState label="Loading best sellers" /> : null}
      {bestSellers.error ? <ErrorState message={bestSellers.error} onRetry={bestSellers.reload} /> : null}

      {bestSellers.data && bestSellers.data.length === 0 ? (
        <EmptyState
          title="No best sellers yet"
          description="The bakery has not marked any products as best sellers."
          to="/products"
          actionLabel="Browse all products"
        />
      ) : null}

      {bestSellers.data && bestSellers.data.length > 0 ? (
        <CollectionSection
          title="Best sellers"
          eyebrow="Customer favourites"
          products={bestSellers.data}
          viewAllHref="/products"
          viewAllLabel="All products"
          showViewAll={false}
        />
      ) : null}
    </div>
  );
}
