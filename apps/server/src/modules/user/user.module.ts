import { Module } from '@nestjs/common';

import { UserRepositoryProvider } from './user.provider';

@Module({ exports: [UserRepositoryProvider], providers: [UserRepositoryProvider] })
export class UserModule {}
