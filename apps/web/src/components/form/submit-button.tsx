import type { ReactNode } from 'react';

import { Button } from '@components/ui/button';
import { Spinner } from '@components/ui/spinner';
import { useFormContext } from '@hooks/use-app-form';

type SubmitButtonProps = {
  children: ReactNode;
  disabled?: boolean;
};

export const SubmitButton = ({ children, disabled }: SubmitButtonProps) => {
  const form = useFormContext();

  return (
    // oxlint-disable-next-line react-perf/jsx-no-new-function-as-prop
    <form.Subscribe selector={(state) => [state.canSubmit, state.isSubmitting] as const}>
      {([canSubmit, isSubmitting]) => (
        <Button
          className="h-11 w-full"
          disabled={disabled || !canSubmit || isSubmitting}
          type="submit"
        >
          {isSubmitting && <Spinner data-icon="inline-start" />}
          {children}
        </Button>
      )}
    </form.Subscribe>
  );
};
