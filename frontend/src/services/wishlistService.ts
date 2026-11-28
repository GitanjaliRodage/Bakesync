import { api } from './api';
import type { WishlistItemRequest, WishlistResponse } from '../types';

export const wishlistService = {
  async getWishlist(): Promise<WishlistResponse> {
    const { data } = await api.get<WishlistResponse>('/wishlist');
    return data;
  },

  async addItem(productIdOrRequest: number | WishlistItemRequest): Promise<WishlistResponse> {
    const payload: WishlistItemRequest = typeof productIdOrRequest === 'number'
      ? { productId: productIdOrRequest }
      : productIdOrRequest;
    const { data } = await api.post<WishlistResponse>('/wishlist/items', payload);
    return data;
  },

  async removeItem(productId: number): Promise<void> {
    await api.delete(`/wishlist/items/${productId}`);
  },
};

export default wishlistService;
