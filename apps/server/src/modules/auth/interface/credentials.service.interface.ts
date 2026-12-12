import type { SignUpDto } from '@hireline/contracts/auth';
import type { User } from '@hireline/contracts/user';

export interface ICredentialsService {
  register(body: SignUpDto): Promise<User>;
  verify(email: string, password: string): Promise<User | null>;
}
