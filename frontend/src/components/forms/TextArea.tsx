export { TextArea };

import { forwardRef, useId, type TextareaHTMLAttributes } from 'react';
import FormField, { useFieldContext } from './FormField';

export interface TextAreaProps extends TextareaHTMLAttributes<HTMLTextAreaElement> {
  label?: string;
  hint?: string;
  error?: string;
}

const TextArea = forwardRef<HTMLTextAreaElement, TextAreaProps>(function TextArea(
  { id, label, hint, error, required, rows = 4, className = '', ...rest },
  ref,
) {
  const field = useFieldContext();
  const generatedId = useId();
  const areaId = id ?? field?.id ?? generatedId;
  const standalone = Boolean(label) && !field;
  const localDescribedBy = [hint ? `${areaId}-hint` : '', error ? `${areaId}-error` : '']
    .filter(Boolean)
    .join(' ');
  const describedBy = rest['aria-describedby'] ?? field?.describedBy ?? (standalone ? localDescribedBy || undefined : undefined);
  const invalid = Boolean(error || field?.invalid);

  const textarea = (
    <textarea
      {...rest}
      ref={ref}
      id={areaId}
      rows={rows}
      required={required ?? field?.required}
      aria-invalid={invalid || undefined}
      aria-describedby={describedBy}
      className={`text-input text-area ${className}`.trim()}
    />
  );

  if (standalone) {
    return <FormField id={areaId} label={label ?? ''} hint={hint} error={error} required={required}>{textarea}</FormField>;
  }

  return textarea;
});

export default TextArea;
