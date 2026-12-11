import type {
  refreshTokensInsertSchema,
  refreshTokensSelectSchema,
  refreshTokensUpdateSchema,
} from '@hireline/database/schema';
import type { z } from 'zod';

type RefreshToken = z.infer<typeof refreshTokensSelectSchema>;
type CreateRefreshToken = z.infer<typeof refreshTokensInsertSchema>;
type UpdateRefreshToken = z.infer<typeof refreshTokensUpdateSchema>;

export type { RefreshToken, CreateRefreshToken, UpdateRefreshToken };
