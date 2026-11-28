import { useState } from 'react';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import Pagination from '@/components/common/Pagination';
import SelectInput from '@/components/forms/SelectInput';
import ProductGrid from '@/components/products/ProductGrid';
import { useApi } from '@/hooks/useApi';
import { useDebounce } from '@/hooks/useDebounce';
import { usePagination } from '@/hooks/usePagination';
import { catalogService } from '@/services/catalogService';
import type { CategoryResponse } from '@/types';

export default function ProductsPage() {
  const { page, setPage, size } = usePagination(12);
  const [search, setSearch] = useState('');
  const [categoryId, setCategoryId] = useState('');
  const debouncedSearch = useDebounce(search.trim(), 300);

  const categories = useApi<CategoryResponse[]>(async () => {
    const result = await catalogService.listCategories({ activeOnly: true, size: 100 });
    return result.content;
  }, []);

  const products = useApi(() => catalogService.listProducts({
    search: debouncedSearch || undefined,
    categoryId: categoryId ? Number(categoryId) : null,
    activeOnly: true,
    page,
    size,
  }), [debouncedSearch, categoryId, page, size]);

  return (
    <div className="container">
      <PageHeader
        title="Our products"
        eyebrow="The collection"
        description="Browse everything the bakery has to offer. Search by name or narrow down by category."
      />

      <div className="filter-bar">
        <div className="search-bar">
          <label className="sr-only" htmlFor="product-search">Search products</label>
          <input
            id="product-search"
            type="search"
            value={search}
            placeholder="Search products"
            onChange={(event) => {
              setSearch(event.target.value);
              setPage(0);
            }}
          />
        </div>
        {categories.loading ? <LoadingState compact label="Loading categories" /> : null}
        {categories.error ? <ErrorState compact message={categories.error} onRetry={categories.reload} /> : null}
        {categories.data ? (
          <SelectInput
            label="Category"
            value={categoryId}
            onChange={(event) => {
              setCategoryId(event.target.value);
              setPage(0);
            }}
            options={[
              { value: '', label: 'All categories' },
              ...categories.data.map((category) => ({ value: String(category.id), label: category.name })),
            ]}
          />
        ) : null}
      </div>

      {products.loading ? <LoadingState label="Loading products" /> : null}
      {products.error ? <ErrorState message={products.error} onRetry={products.reload} /> : null}
      {!products.loading && !products.error ? (
        products.data && products.data.content.length > 0 ? (
          <>
            <ProductGrid products={products.data.content} columns={3} />
            <Pagination
              page={page + 1}
              totalPages={products.data.totalPages}
              onPageChange={(nextPage) => setPage(nextPage - 1)}
            />
            <p className="muted text-center">
              Showing {products.data.content.length} of {products.data.totalElements} products
            </p>
          </>
        ) : (
          <EmptyState
            title="No products found"
            description={debouncedSearch || categoryId
              ? 'Try a different search or category.'
              : 'The bakery has not published any products yet.'}
            onAction={() => {
              setSearch('');
              setCategoryId('');
              setPage(0);
            }}
            actionLabel="Clear filters"
          />
        )
      ) : null}
    </div>
  );
}
