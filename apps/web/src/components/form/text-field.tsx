import type { ChangeEvent, ReactNode } from 'react';

import { Field, FieldDescription, FieldError, FieldLabel } from '@components/ui/field';
import { Input } from '@components/ui/input';
import { useFieldContext } from '@hooks/use-app-form';
import { useCallback } from 'react';

type TextFieldProps = {
  autoComplete?: string;
  disabled?: boolean;
  error?: string;
  hint?: string;
  id: string;
  label: ReactNode;
  onChange?: (value: string) => void;
  placeholder?: string;
  type?: 'email' | 'text';
};

const normalizeErrors = (errors: unknown[]) =>
  errors.map((error) => {
    if (typeof error === 'string') return { message: error };
    if (error && typeof error === 'object' && 'message' in error) {
      return { message: String(error.message) };
    }
    return undefined;
  });

const TextField = ({
  autoComplete,
  disabled,
  error,
  hint,
  id,
  label,
  onChange,
  placeholder,
  type = 'text',
}: TextFieldProps) => {
  const field = useFieldContext<string>();

  const isInvalid = Boolean(error) || (field.state.meta.isTouched && !field.state.meta.isValid);

  const errors = normalizeErrors(field.state.meta.errors);
  if (error) errors.push({ message: error });

  const accessibleLabel = typeof label === 'string' ? label : undefined;

  const handleOnChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => {
      field.handleChange(event.target.value);
      onChange?.(event.target.value);
    },
    [field, onChange],
  );

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <Input
        aria-describedby={hint ? `${id}-description` : undefined}
        aria-invalid={isInvalid}
        aria-label={accessibleLabel}
        autoComplete={autoComplete}
        className="h-11"
        disabled={disabled}
        id={id}
        name={field.name}
        onBlur={field.handleBlur}
        onChange={handleOnChange}
        placeholder={placeholder}
        type={type}
        value={field.state.value}
      />
      {hint && <FieldDescription id={`${id}-description`}>{hint}</FieldDescription>}
      <FieldError errors={errors} />
    </Field>
  );
};

export type { TextFieldProps };
export { TextField, normalizeErrors };
