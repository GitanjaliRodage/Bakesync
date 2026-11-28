export { ProductCard };

import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useAuth } from '@/contexts/AuthContext';
import { useCart } from '@/contexts/CartContext';
import { useToast } from '@/contexts/ToastContext';
import type { ProductResponse, ProductVariantResponse } from '@/types';
import { formatMoney } from '@/utils/format';

export interface ProductCardProps {
  product: ProductResponse;
  onAdd?: (variant: ProductVariantResponse) => void | Promise<void>;
  className?: string;
}

export default function ProductCard({ product, onAdd, className = '' }: ProductCardProps) {
  const { addItem } = useCart();
  const { isAuthenticated } = useAuth();
  const toast = useToast();
  const navigate = useNavigate();
  const location = useLocation();

  const activeVariants = product.variants.filter((variant) => variant.active);
  const image = product.images.find((item) => item.primaryImage) ?? product.images[0];
  const href = `/products/${product.slug ?? product.id}`;
  const prices = activeVariants.map((variant) => variant.price);
  const minPrice = prices.length > 0 ? Math.min(...prices) : null;
  const maxPrice = prices.length > 0 ? Math.max(...prices) : null;
  const priceLabel = minPrice === null
    ? 'See options'
    : minPrice === maxPrice
      ? formatMoney(minPrice)
      : `from ${formatMoney(minPrice)}`;

  const handleAdd = async () => {
    const variant = activeVariants.find((item) => !item.customWeight) ?? activeVariants[0];
    if (!variant) {
      return;
    }
    try {
      if (onAdd) {
        await onAdd(variant);
        return;
      }
      if (!isAuthenticated) {
        toast.info('Sign in to add items to your basket');
        navigate('/login', { state: { from: location } });
        return;
      }
      await addItem(variant.id, 1);
      toast.success(`${product.name} added to your basket`);
    } catch (error) {
      toast.error(error instanceof Error ? error.message : 'Could not add this item to your basket');
    }
  };

  return (
    <article className={`product-card ${className}`.trim()}>
      <Link to={href} className="product-card-media" aria-label={`View ${product.name}`}>
        {image ? (
          <img src={image.url} alt={product.name} loading="lazy" className="product-card-image" />
        ) : (
          <span className="product-card-fallback" aria-hidden="true">
            <span className="fallback-mark">BS</span>
          </span>
        )}
        {product.bestSeller ? <span className="product-card-flag">Best seller</span> : null}
        {product.featured && !product.bestSeller ? <span className="product-card-flag">Featured</span> : null}
      </Link>
      <div className="product-card-body">
        <p className="product-card-category">{product.categoryName}</p>
        <h3 className="product-card-title"><Link to={href}>{product.name}</Link></h3>
        {product.description ? <p className="product-card-desc">{product.description}</p> : null}
        <div className="product-card-footer">
          <span className="product-price">{priceLabel}</span>
          {activeVariants.length > 0 ? (
            <button type="button" className="product-add-button" onClick={handleAdd} aria-label={`Add ${product.name} to basket`}>
              Add
            </button>
          ) : (
            <Link to={href} className="product-add-button">View</Link>
          )}
        </div>
      </div>
    </article>
  );
}
