import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { getDataMode } from '../database/data-mode.js';
import { AuthController } from './auth.controller.js';
import { AuthService } from './auth.service.js';
import {
  AUTH_REPOSITORY,
  MemoryAuthRepository,
  PrismaAuthRepository,
} from './auth.repository.js';
import { AccessTokenGuard } from './access-token.guard.js';
import { RolesGuard } from './roles.guard.js';

const isPostgres = getDataMode() === 'postgres';

@Module({
  imports: isPostgres ? [DatabaseModule] : [],
  controllers: [AuthController],
  providers: [
    AuthService,
    AccessTokenGuard,
    RolesGuard,
    ...(isPostgres
      ? [PrismaAuthRepository, { provide: AUTH_REPOSITORY, useExisting: PrismaAuthRepository }]
      : [MemoryAuthRepository, { provide: AUTH_REPOSITORY, useExisting: MemoryAuthRepository }]),
  ],
  exports: [AuthService, AccessTokenGuard, RolesGuard, AUTH_REPOSITORY],
})
export class AuthModule {}
