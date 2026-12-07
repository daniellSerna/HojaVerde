import { Module } from '@nestjs/common';
import { AuthModule } from '../auth/auth.module.js';
import { DatabaseModule } from '../database/database.module.js';
import { getDataMode } from '../database/data-mode.js';
import { MenuController } from './menu.controller.js';
import { MenuService } from './menu.service.js';
import {
  MENU_REPOSITORY,
  MemoryMenuRepository,
  PrismaMenuRepository,
} from './menu.repository.js';
import { mockMenuItems } from './menu.mock-data.js';

const isPostgres = getDataMode() === 'postgres';

@Module({
  imports: [AuthModule, ...(isPostgres ? [DatabaseModule] : [])],
  controllers: [MenuController],
  providers: [
    MenuService,
    ...(isPostgres
      ? [PrismaMenuRepository, { provide: MENU_REPOSITORY, useExisting: PrismaMenuRepository }]
      : [
          {
            provide: MemoryMenuRepository,
            useFactory: () => new MemoryMenuRepository(mockMenuItems),
          },
          { provide: MENU_REPOSITORY, useExisting: MemoryMenuRepository },
        ]),
  ],
  exports: [MenuService, MENU_REPOSITORY],
})
export class MenuModule {}
