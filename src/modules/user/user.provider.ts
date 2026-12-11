import type { Provider } from '@nestjs/common';

import { UserRepository } from './repository';
import { USER_INJECT } from './user.enum';

const UserRepositoryProvider: Provider = {
  provide: USER_INJECT.REPOSITORY,
  useClass: UserRepository,
};

export { UserRepositoryProvider };
