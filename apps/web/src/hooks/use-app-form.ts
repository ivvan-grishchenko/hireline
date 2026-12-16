import { CheckboxField } from "@components/form/checkbox-field";
import { FormAlert } from "@components/form/form-alert";
import { PasswordField } from "@components/form/password-field";
import { SubmitButton } from "@components/form/submit-button";
import { TextField } from "@components/form/text-field";
import { createFormHook, createFormHookContexts } from "@tanstack/react-form-start";

const { fieldContext, formContext, useFieldContext, useFormContext } = createFormHookContexts();

const { useAppForm, withForm } = createFormHook({
  fieldComponents: { CheckboxField, PasswordField, TextField },
  fieldContext,
  formComponents: { FormAlert, SubmitButton },
  formContext,
});

export { useAppForm, withForm, useFieldContext, useFormContext };
