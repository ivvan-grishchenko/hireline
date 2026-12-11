import type { usersInsertSchema, usersUpdateSchema } from '@hireline/database/schema';
import type { z } from 'zod';

import { usersSelectSchema } from '@hireline/database/schema';

type User = z.infer<typeof usersSelectSchema>;
type CreateUser = z.infer<typeof usersInsertSchema>;
type UpdateUser = z.infer<typeof usersUpdateSchema>;

const userSchema = usersSelectSchema.omit({ createdAt: true, passwordHash: true, updatedAt: true });

export type { User, CreateUser, UpdateUser };
export { userSchema };
