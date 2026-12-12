import type { IRepositoryCore } from '@core/repository';
import type { CreateUser, UpdateUser, User } from '@hireline/contracts/user';

export interface IUserRepository extends IRepositoryCore<User, CreateUser, UpdateUser, 'users'> {
  findByIdentity(provider: string, subject: string): Promise<User | null>;
  linkIdentity(id: string, provider: string, subject: string): Promise<User | null>;
  markEmailVerified(id: string, email: string): Promise<boolean>;
}
