import {
  Body,
  Controller,
  Delete,
  Get,
  HttpCode,
  HttpStatus,
  Param,
  Patch,
  ParseUUIDPipe,
  Post,
  Query,
  UseGuards,
} from '@nestjs/common';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { MenuService } from './menu.service.js';
import {
  createMenuItemSchema,
  menuDateQuerySchema,
  updateMenuItemSchema,
  type CreateMenuItemInput,
  type MenuDateQuery,
  type UpdateMenuItemInput,
} from './menu.schemas.js';

@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Post('admin')
  @UseGuards(AdminGuard)
  create(
    @Body(new ZodValidationPipe(createMenuItemSchema))
    body: CreateMenuItemInput,
  ) {
    return this.menuService.create(body);
  }

  @Get('admin')
  @UseGuards(AdminGuard)
  listAdmin() {
    return this.menuService.listAdmin();
  }

  @Get('admin/:id')
  @UseGuards(AdminGuard)
  getAdmin(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.menuService.getAdmin(id);
  }

  @Patch('admin/:id')
  @UseGuards(AdminGuard)
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(updateMenuItemSchema))
    body: UpdateMenuItemInput,
  ) {
    return this.menuService.update(id, body);
  }

  @Delete('admin/:id')
  @UseGuards(AdminGuard)
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.menuService.remove(id);
  }

  @Get('public')
  listPublic(
    @Query(new ZodValidationPipe(menuDateQuerySchema)) query: MenuDateQuery,
  ) {
    return this.menuService.listPublic(query.date);
  }
}
