export { ProductGallery };

import { useEffect, useMemo, useState } from 'react';
import type { ProductImageResponse } from '@/types';

export interface ProductGalleryProps {
  images: ProductImageResponse[];
  name: string;
  className?: string;
}

export default function ProductGallery({ images, name, className = '' }: ProductGalleryProps) {
  const sorted = useMemo(() => [...images].sort((first, second) => {
    const primaryDifference = Number(second.primaryImage) - Number(first.primaryImage);
    if (primaryDifference !== 0) {
      return primaryDifference;
    }
    return (first.displayOrder ?? 0) - (second.displayOrder ?? 0);
  }), [images]);
  const imageKey = sorted.map((image) => image.id).join(',');
  const [activeIndex, setActiveIndex] = useState(0);

  useEffect(() => {
    setActiveIndex(0);
  }, [imageKey]);

  const safeIndex = Math.min(activeIndex, Math.max(sorted.length - 1, 0));
  const active = sorted[safeIndex];

  return (
    <div className={`product-gallery ${className}`.trim()}>
      <div className="gallery-main">
        {active ? (
          <img src={active.url} alt={`${name} image ${safeIndex + 1}`} className="gallery-image" />
        ) : (
          <div className="gallery-fallback" role="img" aria-label={`${name} image placeholder`}>
            <span className="gallery-monogram" aria-hidden="true">BS</span>
            <span className="gallery-fallback-label">Baked by BakeSync</span>
          </div>
        )}
      </div>
      {sorted.length > 1 ? (
        <div className="gallery-thumbs" role="group" aria-label="Product images">
          {sorted.map((image, index) => (
            <button
              key={image.id}
              type="button"
              className={`gallery-thumb${index === safeIndex ? ' is-active' : ''}`}
              onClick={() => setActiveIndex(index)}
              aria-label={`View image ${index + 1}`}
              aria-pressed={index === safeIndex}
            >
              <img src={image.url} alt="" loading="lazy" />
            </button>
          ))}
        </div>
      ) : null}
    </div>
  );
}
