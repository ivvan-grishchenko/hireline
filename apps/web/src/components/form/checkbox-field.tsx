import type { ReactNode } from "react";

import { Checkbox } from "@components/ui/checkbox";
import { Field, FieldLabel } from "@components/ui/field";
import { useFieldContext } from "@hooks/use-app-form";
import { useCallback } from "react";

type CheckboxFieldProps = {
  disabled?: boolean;
  id: string;
  label: ReactNode;
};

export const CheckboxField = ({ disabled, id, label }: CheckboxFieldProps) => {
  const field = useFieldContext<boolean>();
  const accessibleLabel = typeof label === "string" ? label : "Accept terms";

  const handleCheckChanged = useCallback(
    (checked: boolean) => field.handleChange(checked),
    [field],
  );

  return (
    <Field data-invalid={!field.state.meta.isValid} orientation="horizontal">
      <Checkbox
        aria-label={accessibleLabel}
        checked={field.state.value}
        disabled={disabled}
        id={id}
        name={field.name}
        onBlur={field.handleBlur}
        onCheckedChange={handleCheckChanged}
      />
      <FieldLabel htmlFor={id}>{label}</FieldLabel>
    </Field>
  );
};
