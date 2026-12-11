import { z } from 'zod';

export const emailSchema = z
  .email('Enter a valid email address.')
  .trim()
  .meta({
    description: 'Email address of the account',
    examples: ['jane@example.com'],
  });
