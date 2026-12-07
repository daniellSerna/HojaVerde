import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { getDataMode } from '../database/data-mode.js';
import { TablesController } from './tables.controller.js';
import { PublicTablesController } from './public-tables.controller.js';
import { TablesService } from './tables.service.js';
import {
  MemoryTablesRepository, PrismaTablesRepository, TABLES_REPOSITORY,
} from './tables.repository.js';

const isPostgres = getDataMode() === 'postgres';

@Module({
  imports: [AuthModule, ...(isPostgres ? [DatabaseModule] : [])],
  controllers: [TablesController, PublicTablesController],
  providers: [
    TablesService,
    ...(isPostgres
      ? [PrismaTablesRepository, { provide: TABLES_REPOSITORY, useExisting: PrismaTablesRepository }]
      : [MemoryTablesRepository, { provide: TABLES_REPOSITORY, useExisting: MemoryTablesRepository }]),
  ],
  exports: [TablesService, TABLES_REPOSITORY],
})
export class TablesModule {}
