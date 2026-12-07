import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { getDataMode } from '../database/data-mode.js';
import { BusinessController } from './business.controller.js';
import {
  BUSINESS_REPOSITORY, MemoryBusinessRepository, PrismaBusinessRepository,
} from './business.repository.js';

const isPostgres = getDataMode() === 'postgres';
const businessProviders = isPostgres
  ? [PrismaBusinessRepository, { provide: BUSINESS_REPOSITORY, useExisting: PrismaBusinessRepository }]
  : [MemoryBusinessRepository, { provide: BUSINESS_REPOSITORY, useExisting: MemoryBusinessRepository }];

@Module({
  imports: [AuthModule, ...(isPostgres ? [DatabaseModule] : [])],
  controllers: [BusinessController],
  providers: businessProviders,
})
export class BusinessModule {}
