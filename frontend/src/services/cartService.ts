import { api } from './api';
import type { CartItemRequest, CartResponse } from '../types';

export const cartService = {
  async getCart(): Promise<CartResponse> {
    const { data } = await api.get<CartResponse>('/cart');
    return data;
  },

  async addItem(itemOrVariantId: CartItemRequest | number, quantity?: number): Promise<CartResponse> {
    const payload: CartItemRequest = typeof itemOrVariantId === 'number'
      ? { variantId: itemOrVariantId, quantity: quantity ?? 1 }
      : itemOrVariantId;
    const { data } = await api.post<CartResponse>('/cart/items', payload);
    return data;
  },

  async updateItem(variantId: number, quantity: number): Promise<CartResponse> {
    const payload: CartItemRequest = { variantId, quantity };
    const { data } = await api.put<CartResponse>(`/cart/items/${variantId}`, payload);
    return data;
  },

  async removeItem(variantId: number): Promise<void> {
    await api.delete(`/cart/items/${variantId}`);
  },

  async clear(): Promise<void> {
    await api.delete('/cart');
  },
};

export default cartService;
