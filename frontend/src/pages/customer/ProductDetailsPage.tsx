import { useState } from 'react';
import { Link, useLocation, useNavigate, useParams } from 'react-router-dom';
import Breadcrumbs from '@/components/common/Breadcrumbs';
import Button from '@/components/common/Button';
import EmptyState from '@/components/common/EmptyState';
import ErrorState from '@/components/common/ErrorState';
import LoadingState from '@/components/common/LoadingState';
import PageHeader from '@/components/common/PageHeader';
import SectionHeading from '@/components/common/SectionHeading';
import ProductGallery from '@/components/products/ProductGallery';
import VariantSelector from '@/components/products/VariantSelector';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import { useApi } from '@/hooks/useApi';
import { catalogService } from '@/services/catalogService';
import { contentService } from '@/services/contentService';
import { getErrorMessage } from '@/services/api';
import { wishlistService } from '@/services/wishlistService';
import type { ProductResponse, ReviewResponse, WishlistResponse } from '@/types';
import { formatDate, formatMoney } from '@/utils/format';

interface ProductDetail {
  product: ProductResponse;
  reviews: ReviewResponse[];
}

export default function ProductDetailsPage() {
  const { slug } = useParams<{ slug: string }>();
  const { isAuthenticated } = useAuth();
  const { addItem } = useCart();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();
  const [quantity, setQuantity] = useState(1);
  const [selectedVariantId, setSelectedVariantId] = useState<number | null>(null);
  const [adding, setAdding] = useState(false);
  const [wishlistBusy, setWishlistBusy] = useState(false);

  const detail = useApi<ProductDetail>(async () => {
    const product = await catalogService.getProductBySlug(slug ?? '');
    const reviews = await contentService.listPublicReviews(product.id, true);
    return { product, reviews };
  }, [slug]);

  const wishlist = useApi<WishlistResponse | null>(
    () => (isAuthenticated ? wishlistService.getWishlist() : Promise.resolve(null)),
    [isAuthenticated],
  );

  const product = detail.data?.product;
  const activeVariants = product?.variants.filter((variant) => variant.active) ?? [];
  const selectedVariant = activeVariants.find((variant) => variant.id === selectedVariantId) ?? activeVariants[0] ?? null;
  const inWishlist = Boolean(product && wishlist.data?.items.some((item) => item.productId === product.id));

  const requireAuth = (): boolean => {
    if (isAuthenticated) {
      return true;
    }
    toast.info('Sign in to continue');
    navigate('/login', { state: { from: location } });
    return false;
  };

  const handleAddToCart = async (): Promise<void> => {
    if (!selectedVariant || !requireAuth()) {
      return;
    }
    setAdding(true);
    try {
      await addItem(selectedVariant.id, quantity);
      toast.success(`${product?.name ?? 'Item'} added to your basket`);
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setAdding(false);
    }
  };

  const handleWishlistToggle = async (): Promise<void> => {
    if (!product || !requireAuth()) {
      return;
    }
    setWishlistBusy(true);
    try {
      if (inWishlist) {
        await wishlistService.removeItem(product.id);
        toast.success('Removed from your wishlist');
      } else {
        await wishlistService.addItem(product.id);
        toast.success('Added to your wishlist');
      }
      wishlist.reload();
    } catch (error) {
      toast.error(getErrorMessage(error));
    } finally {
      setWishlistBusy(false);
    }
  };

  return (
    <div className="container">
      <Breadcrumbs
        items={[
          { label: 'Home', to: '/' },
          { label: 'Products', to: '/products' },
          { label: product?.name ?? 'Product' },
        ]}
      />

      {detail.loading ? <LoadingState label="Loading product" /> : null}
      {detail.error ? <ErrorState message={detail.error} onRetry={detail.reload} /> : null}

      {product ? (
        <>
          <div className="detail-layout">
            <ProductGallery images={product.images} name={product.name} />
            <div className="detail-info">
              <PageHeader
                title={product.name}
                eyebrow={product.categoryName}
                description={product.description ?? undefined}
              />
              {selectedVariant ? (
                <p className="detail-price">{formatMoney(selectedVariant.price)}</p>
              ) : (
                <p className="muted">See options for pricing.</p>
              )}
              <VariantSelector
                variants={activeVariants}
                selectedVariantId={selectedVariantId}
                onSelect={(variant) => setSelectedVariantId(variant.id)}
              />
              <div className="quantity-control" aria-label="Quantity">
                <button type="button" onClick={() => setQuantity((value) => Math.max(1, value - 1))} aria-label="Decrease quantity">&minus;</button>
                <span aria-live="polite">{quantity}</span>
                <button type="button" onClick={() => setQuantity((value) => value + 1)} aria-label="Increase quantity">+</button>
              </div>
              <div className="detail-actions">
                <Button variant="gold" onClick={handleAddToCart} disabled={!selectedVariant} loading={adding}>Add to cart</Button>
                <Button variant="outline" onClick={handleWishlistToggle} loading={wishlistBusy}>
                  {inWishlist ? 'Remove from wishlist' : 'Add to wishlist'}
                </Button>
              </div>
              {product.preparationNotes ? (
                <section className="section">
                  <SectionHeading title="Preparation notes" eyebrow="Good to know" />
                  <p>{product.preparationNotes}</p>
                </section>
              ) : null}
            </div>
          </div>

          <section className="section">
            <SectionHeading title="Reviews for this product" eyebrow="Customer feedback" />
            {detail.data?.reviews.length ? (
              <div className="review-grid">
                {detail.data.reviews.map((review) => (
                  <article className="review-card" key={review.id}>
                    <div className="order-card-head">
                      <h3>{review.title}</h3>
                      <span className="badge status-chip status-warning">{'★'.repeat(review.rating ?? 0)}</span>
                    </div>
                    {review.comment ? <blockquote className="blockquote">{review.comment}</blockquote> : null}
                    <p className="muted">
                      {review.customerName ?? 'Customer'}
                      {review.createdAt ? ` · ${formatDate(review.createdAt)}` : ''}
                    </p>
                  </article>
                ))}
              </div>
            ) : (
              <EmptyState compact title="No reviews yet" description="This product has no approved reviews yet." to="/reviews" actionLabel="See all reviews" />
            )}
          </section>

          <p className="muted"><Link className="text-link" to="/products">&larr; Back to products</Link></p>
        </>
      ) : null}
    </div>
  );
}
