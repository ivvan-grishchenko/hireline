import { Alert, AlertDescription } from '@components/ui/alert';
import { CircleAlertIcon } from 'lucide-react';

type FormAlertProps = {
  message?: string;
};

export const FormAlert = ({ message }: FormAlertProps) => {
  if (!message) return null;

  return (
    <Alert className="border-destructive/20 bg-destructive/10 text-destructive">
      <CircleAlertIcon />
      <AlertDescription className="text-destructive">{message}</AlertDescription>
    </Alert>
  );
};
