import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { getDataMode } from '../database/data-mode.js';
import { StaffController } from './staff.controller.js';
import { StaffService } from './staff.service.js';
import {
  MemoryStaffRepository, PrismaStaffRepository, STAFF_REPOSITORY,
} from './staff.repository.js';

const isPostgres = getDataMode() === 'postgres';

@Module({
  imports: [AuthModule, ...(isPostgres ? [DatabaseModule] : [])],
  controllers: [StaffController],
  providers: [
    StaffService,
    ...(isPostgres
      ? [PrismaStaffRepository, { provide: STAFF_REPOSITORY, useExisting: PrismaStaffRepository }]
      : [MemoryStaffRepository, { provide: STAFF_REPOSITORY, useExisting: MemoryStaffRepository }]),
  ],
})
export class StaffModule {}
