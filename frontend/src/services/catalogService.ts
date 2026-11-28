import { api } from './api';
import type {
  CategoryRequest,
  CategoryResponse,
  PagedResponse,
  ProductImageRequest,
  ProductImageResponse,
  ProductRequest,
  ProductResponse,
  ProductVariantRequest,
  ProductVariantResponse,
  StockBalanceResponse,
  StockMovementRequest,
  StockMovementResponse,
} from '../types';

export interface CategoryListParams {
  search?: string;
  activeOnly?: boolean;
  page?: number;
  size?: number;
}

export interface ProductListParams extends CategoryListParams {
  categoryId?: number | null;
  featured?: boolean;
  bestSeller?: boolean;
}

export const catalogService = {
  async listCategories(params: CategoryListParams = {}): Promise<PagedResponse<CategoryResponse>> {
    const { data } = await api.get<PagedResponse<CategoryResponse>>('/categories', { params });
    return data;
  },

  async getCategory(id: number): Promise<CategoryResponse> {
    const { data } = await api.get<CategoryResponse>(`/categories/${id}`);
    return data;
  },

  async getCategoryBySlug(slug: string): Promise<CategoryResponse> {
    const { data } = await api.get<CategoryResponse>(`/categories/slug/${encodeURIComponent(slug)}`);
    return data;
  },

  async createCategory(category: CategoryRequest): Promise<CategoryResponse> {
    const { data } = await api.post<CategoryResponse>('/admin/categories', category);
    return data;
  },

  async updateCategory(id: number, category: CategoryRequest): Promise<CategoryResponse> {
    const { data } = await api.put<CategoryResponse>(`/admin/categories/${id}`, category);
    return data;
  },

  async activateCategory(id: number): Promise<CategoryResponse> {
    const { data } = await api.patch<CategoryResponse>(`/admin/categories/${id}/activate`);
    return data;
  },

  async deactivateCategory(id: number): Promise<CategoryResponse> {
    const { data } = await api.patch<CategoryResponse>(`/admin/categories/${id}/deactivate`);
    return data;
  },

  async deleteCategory(id: number): Promise<void> {
    await api.delete(`/admin/categories/${id}`);
  },

  async listProducts(params: ProductListParams = {}): Promise<PagedResponse<ProductResponse>> {
    const { data } = await api.get<PagedResponse<ProductResponse>>('/products', { params });
    return data;
  },

  async listFeaturedProducts(params: CategoryListParams = {}): Promise<PagedResponse<ProductResponse>> {
    const { search, page, size } = params;
    const { data } = await api.get<PagedResponse<ProductResponse>>('/products/featured', {
      params: { search, page, size },
    });
    return data;
  },

  async listBestSellers(params: CategoryListParams = {}): Promise<PagedResponse<ProductResponse>> {
    const { search, page, size } = params;
    const { data } = await api.get<PagedResponse<ProductResponse>>('/products/best-sellers', {
      params: { search, page, size },
    });
    return data;
  },

  async getProduct(id: number): Promise<ProductResponse> {
    const { data } = await api.get<ProductResponse>(`/products/${id}`);
    return data;
  },

  async getProductBySlug(slug: string): Promise<ProductResponse> {
    const { data } = await api.get<ProductResponse>(`/products/slug/${encodeURIComponent(slug)}`);
    return data;
  },

  async createProduct(product: ProductRequest): Promise<ProductResponse> {
    const { data } = await api.post<ProductResponse>('/admin/products', product);
    return data;
  },

  async updateProduct(id: number, product: ProductRequest): Promise<ProductResponse> {
    const { data } = await api.put<ProductResponse>(`/admin/products/${id}`, product);
    return data;
  },

  async activateProduct(id: number): Promise<ProductResponse> {
    const { data } = await api.patch<ProductResponse>(`/admin/products/${id}/activate`);
    return data;
  },

  async deactivateProduct(id: number): Promise<ProductResponse> {
    const { data } = await api.patch<ProductResponse>(`/admin/products/${id}/deactivate`);
    return data;
  },

  async deleteProduct(id: number): Promise<void> {
    await api.delete(`/admin/products/${id}`);
  },

  async addVariant(productId: number, variant: ProductVariantRequest): Promise<ProductVariantResponse> {
    const { data } = await api.post<ProductVariantResponse>(`/admin/products/${productId}/variants`, variant);
    return data;
  },

  async updateVariant(variantId: number, variant: ProductVariantRequest): Promise<ProductVariantResponse> {
    const { data } = await api.put<ProductVariantResponse>(`/admin/variants/${variantId}`, variant);
    return data;
  },

  async activateVariant(variantId: number): Promise<ProductVariantResponse> {
    const { data } = await api.patch<ProductVariantResponse>(`/admin/variants/${variantId}/activate`);
    return data;
  },

  async deactivateVariant(variantId: number): Promise<ProductVariantResponse> {
    const { data } = await api.patch<ProductVariantResponse>(`/admin/variants/${variantId}/deactivate`);
    return data;
  },

  async deleteVariant(variantId: number): Promise<void> {
    await api.delete(`/admin/variants/${variantId}`);
  },

  async addProductImage(productId: number, image: ProductImageRequest): Promise<ProductImageResponse> {
    const { data } = await api.post<ProductImageResponse>(`/admin/products/${productId}/images`, image);
    return data;
  },

  async updateProductImage(id: number, image: ProductImageRequest): Promise<ProductImageResponse> {
    const { data } = await api.put<ProductImageResponse>(`/admin/product-images/${id}`, image);
    return data;
  },

  async setPrimaryProductImage(id: number): Promise<ProductImageResponse> {
    const { data } = await api.patch<ProductImageResponse>(`/admin/product-images/${id}/primary`);
    return data;
  },

  async deleteProductImage(id: number): Promise<void> {
    await api.delete(`/admin/product-images/${id}`);
  },

  async listStockBalances(): Promise<StockBalanceResponse[]> {
    const { data } = await api.get<StockBalanceResponse[]>('/admin/inventory');
    return data;
  },

  async getStockBalance(variantId: number): Promise<StockBalanceResponse> {
    const { data } = await api.get<StockBalanceResponse>(`/admin/inventory/${variantId}`);
    return data;
  },

  async stockIn(variantId: number, movement: StockMovementRequest): Promise<StockMovementResponse> {
    const { data } = await api.post<StockMovementResponse>(`/admin/inventory/${variantId}/stock-in`, movement);
    return data;
  },

  async stockOut(variantId: number, movement: StockMovementRequest): Promise<StockMovementResponse> {
    const { data } = await api.post<StockMovementResponse>(`/admin/inventory/${variantId}/stock-out`, movement);
    return data;
  },

  async adjustStock(variantId: number, movement: StockMovementRequest): Promise<StockMovementResponse> {
    const { data } = await api.post<StockMovementResponse>(`/admin/inventory/${variantId}/adjust`, movement);
    return data;
  },

  async listStockMovements(variantId: number): Promise<StockMovementResponse[]> {
    const { data } = await api.get<StockMovementResponse[]>(`/admin/inventory/${variantId}/movements`);
    return data;
  },
};

export default catalogService;
