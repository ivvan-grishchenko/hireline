import type { User } from '@hireline/contracts/user';

import { faker } from '@faker-js/faker';
import { Factory } from 'fishery';

export const userFactory = Factory.define<User>(() => ({
  createdAt: faker.date.recent(),
  email: faker.internet.email(),
  emailVerified: faker.datatype.boolean(),
  id: faker.string.uuid(),
  name: faker.person.firstName(),
  passwordHash: faker.string.hexadecimal({ casing: 'lower', length: 64, prefix: '' }),
  roles: faker.helpers.arrayElement(['user', 'admin']),
  updatedAt: faker.date.recent(),
}));
