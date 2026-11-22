import { Module } from '@nestjs/common';
import { DatabaseModule } from '../database/database.module.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { MenuController } from './menu.controller.js';
import { MenuService } from './menu.service.js';

@Module({
  imports: [DatabaseModule],
  controllers: [MenuController],
  providers: [MenuService, AdminGuard],
})
export class MenuModule {}
