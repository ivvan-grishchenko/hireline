import type { User } from '@hireline/contracts/user';

export interface ICredentialsService {
  register(email: string, password: string): Promise<User>;
  verify(email: string, password: string): Promise<User | null>;
}
