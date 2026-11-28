export { SelectInput };

import { forwardRef, useId, type SelectHTMLAttributes } from 'react';
import FormField, { useFieldContext } from './FormField';

export interface SelectOption {
  value: string | number;
  label: string;
  disabled?: boolean;
}

export interface SelectInputProps extends SelectHTMLAttributes<HTMLSelectElement> {
  label?: string;
  hint?: string;
  error?: string;
  options?: SelectOption[];
  placeholder?: string;
}

const SelectInput = forwardRef<HTMLSelectElement, SelectInputProps>(function SelectInput(
  { id, label, hint, error, required, options, placeholder, children, className = '', ...rest },
  ref,
) {
  const field = useFieldContext();
  const generatedId = useId();
  const selectId = id ?? field?.id ?? generatedId;
  const standalone = Boolean(label) && !field;
  const localDescribedBy = [hint ? `${selectId}-hint` : '', error ? `${selectId}-error` : '']
    .filter(Boolean)
    .join(' ');
  const describedBy = rest['aria-describedby'] ?? field?.describedBy ?? (standalone ? localDescribedBy || undefined : undefined);
  const invalid = Boolean(error || field?.invalid);

  const select = (
    <select
      {...rest}
      ref={ref}
      id={selectId}
      required={required ?? field?.required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={`text-input select-input ${className}`.trim()}
    >
      {placeholder ? <option value="" disabled>{placeholder}</option> : null}
      {children ?? options?.map((option) => (
        <option key={option.value} value={option.value} disabled={option.disabled}>{option.label}</option>
      ))}
    </select>
  );

  if (standalone) {
    return <FormField id={selectId} label={label ?? ''} hint={hint} error={error} required={required}>{select}</FormField>;
  }

  return select;
});

export default SelectInput;
