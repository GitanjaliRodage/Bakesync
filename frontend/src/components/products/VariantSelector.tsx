export { VariantSelector };

import { useEffect, useId, useMemo, useRef, useState } from 'react';
import type { ProductVariantResponse } from '@/types';
import { formatMoney } from '@/utils/format';

export interface VariantSelectorProps {
  variants: ProductVariantResponse[];
  value?: number | null;
  selectedVariantId?: number | null;
  onChange?: (variant: ProductVariantResponse) => void;
  onSelect?: (variant: ProductVariantResponse) => void;
  label?: string;
  className?: string;
}

function weightLabel(grams: number | null | undefined): string {
  if (!grams || grams <= 0) {
    return '';
  }
  return grams < 1000 ? `${grams} g` : `${(grams / 1000).toFixed(grams % 1000 === 0 ? 0 : 2)} kg`;
}

export default function VariantSelector({
  variants,
  value,
  selectedVariantId,
  onChange,
  onSelect,
  label = 'Choose an option',
  className = '',
}: VariantSelectorProps) {
  const activeVariants = useMemo(() => variants.filter((variant) => variant.active), [variants]);
  const groupName = useId();
  const [internalId, setInternalId] = useState<number | null>(() => activeVariants[0]?.id ?? null);
  const controlledId = value ?? selectedVariantId;
  const selectedId = controlledId ?? internalId ?? activeVariants[0]?.id ?? null;
  const notifiedRef = useRef<number | null>(null);
  const onChangeRef = useRef(onChange);
  const onSelectRef = useRef(onSelect);
  const variantKey = activeVariants.map((variant) => variant.id).join(',');

  useEffect(() => {
    onChangeRef.current = onChange;
    onSelectRef.current = onSelect;
  }, [onChange, onSelect]);

  useEffect(() => {
    const first = activeVariants[0];
    if (!first) {
      return;
    }
    if (controlledId == null && internalId == null) {
      setInternalId(first.id);
      return;
    }
    const currentId = controlledId ?? internalId ?? first.id;
    const current = activeVariants.find((variant) => variant.id === currentId);
    if (current && notifiedRef.current !== current.id) {
      notifiedRef.current = current.id;
      onChangeRef.current?.(current);
      onSelectRef.current?.(current);
    }
  }, [variantKey, controlledId, internalId]);

  if (activeVariants.length === 0) {
    return <p className="muted variant-empty">No options are available for this product.</p>;
  }

  const handleSelect = (variant: ProductVariantResponse) => {
    if (controlledId == null) {
      setInternalId(variant.id);
    }
    notifiedRef.current = variant.id;
    onChange?.(variant);
    onSelect?.(variant);
  };

  return (
    <fieldset className={`variant-selector ${className}`.trim()}>
      <legend>{label}</legend>
      <div className="variant-options">
        {activeVariants.map((variant) => {
          const weight = weightLabel(variant.weightGrams);
          return (
            <label
              key={variant.id}
              className={`variant-option${variant.id === selectedId ? ' is-selected' : ''}`}
            >
              <input
                type="radio"
                name={groupName}
                value={variant.id}
                checked={variant.id === selectedId}
                onChange={() => handleSelect(variant)}
              />
              <span className="variant-option-body">
                <span className="variant-option-head">
                  <strong>{variant.name}</strong>
                  <span className="variant-option-price">{formatMoney(variant.price)}</span>
                </span>
                <span className="variant-option-meta">
                  {weight ? <span>{weight}</span> : null}
                  {variant.customWeight ? <span>Custom weight</span> : null}
                  {variant.compareAtPrice ? <s>{formatMoney(variant.compareAtPrice)}</s> : null}
                </span>
              </span>
            </label>
          );
        })}
      </div>
    </fieldset>
  );
}
