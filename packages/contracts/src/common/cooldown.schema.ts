import { z } from 'zod';

export const retryAfterSchema = z.number().int().nonnegative().meta({
  description: 'Amount of seconds left before retrying the request',
});
