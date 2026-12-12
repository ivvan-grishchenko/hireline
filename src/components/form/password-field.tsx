import type { TextFieldProps } from '@components/form/text-field';
import type { ChangeEvent } from 'react';

import { normalizeErrors } from '@components/form/text-field';
import { Field, FieldDescription, FieldError, FieldLabel } from '@components/ui/field';
import {
  InputGroup,
  InputGroupAddon,
  InputGroupButton,
  InputGroupInput,
} from '@components/ui/input-group';
import { useFieldContext } from '@hooks/use-app-form';
import { EyeIcon, EyeOffIcon } from 'lucide-react';
import { useCallback, useState } from 'react';

type PasswordFieldProps = Omit<TextFieldProps, 'type'>;

export const PasswordField = ({
  autoComplete,
  disabled,
  error,
  hint,
  id,
  label,
  placeholder,
}: PasswordFieldProps) => {
  const field = useFieldContext<string>();
  const [visible, setVisible] = useState(false);

  const isInvalid = Boolean(error) || (field.state.meta.isTouched && !field.state.meta.isValid);

  const errors = normalizeErrors(field.state.meta.errors);
  if (error) errors.push({ message: error });

  const accessibleLabel = typeof label === 'string' ? label : undefined;

  const toggleVisibility = useCallback(() => setVisible((current) => !current), []);
  const handleOnChange = useCallback(
    (event: ChangeEvent<HTMLInputElement>) => field.handleChange(event.target.value),
    [field],
  );

  return (
    <Field data-invalid={isInvalid}>
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
      <InputGroup className="h-11">
        <InputGroupInput
          aria-describedby={hint ? `${id}-description` : undefined}
          aria-invalid={isInvalid}
          aria-label={accessibleLabel ?? 'Password'}
          autoComplete={autoComplete}
          className="h-full"
          disabled={disabled}
          id={id}
          name={field.name}
          onBlur={field.handleBlur}
          onChange={handleOnChange}
          placeholder={placeholder}
          type={visible ? 'text' : 'password'}
          value={field.state.value}
        />
        <InputGroupAddon align="inline-end">
          <InputGroupButton
            aria-label={visible ? 'Hide password' : 'Show password'}
            disabled={disabled}
            onClick={toggleVisibility}
            size="icon-xs"
          >
            {visible ? <EyeOffIcon /> : <EyeIcon />}
          </InputGroupButton>
        </InputGroupAddon>
      </InputGroup>
      {hint && <FieldDescription id={`${id}-description`}>{hint}</FieldDescription>}
      <FieldError errors={errors} />
    </Field>
  );
};
