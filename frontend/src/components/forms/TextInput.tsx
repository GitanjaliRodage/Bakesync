export { TextInput };

import { forwardRef, useId, type InputHTMLAttributes } from 'react';
import FormField, { useFieldContext } from './FormField';

export interface TextInputProps extends InputHTMLAttributes<HTMLInputElement> {
  label?: string;
  hint?: string;
  error?: string;
}

const TextInput = forwardRef<HTMLInputElement, TextInputProps>(function TextInput(
  { id, label, hint, error, required, className = '', ...rest },
  ref,
) {
  const field = useFieldContext();
  const generatedId = useId();
  const inputId = id ?? field?.id ?? generatedId;
  const standalone = Boolean(label) && !field;
  const localDescribedBy = [hint ? `${inputId}-hint` : '', error ? `${inputId}-error` : '']
    .filter(Boolean)
    .join(' ');
  const describedBy = rest['aria-describedby'] ?? field?.describedBy ?? (standalone ? localDescribedBy || undefined : undefined);
  const invalid = Boolean(error || field?.invalid);

  const input = (
    <input
      {...rest}
      ref={ref}
      id={inputId}
      required={required ?? field?.required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={`text-input ${className}`.trim()}
    />
  );

  if (standalone) {
    return <FormField id={inputId} label={label ?? ''} hint={hint} error={error} required={required}>{input}</FormField>;
  }

  return input;
});

export default TextInput;
