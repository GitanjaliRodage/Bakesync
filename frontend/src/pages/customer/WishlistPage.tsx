import { useState } from 'react';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { getErrorMessage } from '@/services/api';
import { catalogService } from '@/services/catalogService';
import { wishlistService } from '@/services/wishlistService';
import type { ProductResponse, WishlistItemResponse } from '@/types';
import { formatMoney } from '@/utils/format';

interface WishlistData {
  items: WishlistItemResponse[];
  products: ProductResponse[];
}

export default function WishlistPage() {
  const { addItem } = useCart();
  const toast = useToast();
  const [busyId, setBusyId] = useState<number | null>(null);

  const wishlist = useApi<WishlistData>(async () => {
    const saved = await wishlistService.getWishlist();
    const products = await Promise.all(
      saved.items.map((item) => catalogService.getProduct(item.productId)),
    );
    return { items: saved.items, products };
  }, []);

  const handleAddToCart = async (product: ProductResponse): Promise<void> => {
    const variant = product.variants.find((item) => item.active && !item.customWeight)
      ?? product.variants.find((item) => item.active);
    if (!variant) {
      toast.error('No options are available for this product.');
      return;
    }
    setBusyId(product.id);
    try {
      await addItem(variant.id, 1);
      toast.success(`${product.name} added to your basket`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  const handleRemove = async (productId: number): Promise<void> => {
    setBusyId(productId);
    try {
      await wishlistService.removeItem(productId);
      toast.success('Removed from your wishlist');
      wishlist.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setBusyId(null);
    }
  };

  return (
    <div className="container">
      <PageHeader
        title="Wishlist"
        eyebrow="Your account"
        description="Products you have saved for later."
      />

      {wishlist.loading ? <LoadingState label="Loading your wishlist" /> : null}
      {wishlist.error ? <ErrorState message={wishlist.error} onRetry={wishlist.reload} /> : null}

      {wishlist.data && wishlist.data.items.length === 0 ? (
        <EmptyState
          title="Your wishlist is empty"
          description="Save products you like from their detail pages."
          to="/products"
          actionLabel="Browse products"
        />
      ) : null}

      {wishlist.data && wishlist.data.items.length > 0 ? (
        <div className="card-grid">
          {wishlist.data.items.map((item) => {
            const product = wishlist.data?.products.find((entry) => entry.id === item.productId);
            const image = product?.images.find((entry) => entry.primaryImage) ?? product?.images[0];
            return (
              <article className="product-card" key={item.id}>
                <div className="product-card-media">
                  {image ? <img className="product-card-image" src={image.url} alt={item.productName} loading="lazy" /> : null}
                </div>
                <div className="product-card-body">
                  <h3 className="product-card-title">{item.productName}</h3>
                  {item.startingPrice !== null ? (
                    <p className="product-price">From {formatMoney(item.startingPrice)}</p>
                  ) : null}
                  <div className="detail-actions">
                    {product ? (
                      <Button
                        size="sm"
                        variant="gold"
                        onClick={() => void handleAddToCart(product)}
                        disabled={busyId === item.productId}
                      >
                        Add to cart
                      </Button>
                    ) : null}
                    <Button
                      size="sm"
                      variant="ghost"
                      onClick={() => void handleRemove(item.productId)}
                      disabled={busyId === item.productId}
                    >
                      Remove
                    </Button>
                  </div>
                </div>
              </article>
            );
          })}
        </div>
      ) : null}
    </div>
  );
}
