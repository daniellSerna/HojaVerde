import {
  Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, ParseUUIDPipe,
  Patch, Post, Query, UseGuards,
} from '@nestjs/common';
import {
  createMenuCategorySchema, createMenuItemSchema, menuDateQuerySchema,
  updateMenuCategorySchema, updateMenuItemSchema,
  type CreateMenuCategoryInput, type CreateMenuItemInput, type MenuDateQuery,
  type UpdateMenuCategoryInput, type UpdateMenuItemInput,
} from '@hojaverde/contracts';
import { AccessTokenGuard } from '../auth/access-token.guard.js';
import { Roles } from '../auth/roles.decorator.js';
import { RolesGuard } from '../auth/roles.guard.js';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { MenuService } from './menu.service.js';

@Controller('menu')
export class MenuController {
  constructor(private readonly menuService: MenuService) {}

  @Get('categories')
  listPublicCategories() { return this.menuService.listCategories(true); }

  @Get('public')
  listPublic(@Query(new ZodValidationPipe(menuDateQuerySchema)) query: MenuDateQuery) {
    return this.menuService.listPublic(query);
  }

  @Get('public/:id')
  getPublic(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.menuService.getPublic(id);
  }

  @Get('admin/categories')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  listCategories() { return this.menuService.listCategories(false); }

  @Post('admin/categories')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  createCategory(@Body(new ZodValidationPipe(createMenuCategorySchema)) body: CreateMenuCategoryInput) {
    return this.menuService.createCategory(body);
  }

  @Patch('admin/categories/:id')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  updateCategory(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(updateMenuCategorySchema)) body: UpdateMenuCategoryInput,
  ) { return this.menuService.updateCategory(id, body); }

  @Delete('admin/categories/:id')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  @HttpCode(HttpStatus.OK)
  removeCategory(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.menuService.removeCategory(id);
  }

  @Post('admin')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  create(@Body(new ZodValidationPipe(createMenuItemSchema)) body: CreateMenuItemInput) {
    return this.menuService.create(body);
  }

  @Get('admin')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  listAdmin() { return this.menuService.listAdmin(); }

  @Get('admin/:id')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  getAdmin(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.menuService.getAdmin(id);
  }

  @Patch('admin/:id')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  update(
    @Param('id', new ParseUUIDPipe({ version: '4' })) id: string,
    @Body(new ZodValidationPipe(updateMenuItemSchema)) body: UpdateMenuItemInput,
  ) { return this.menuService.update(id, body); }

  @Delete('admin/:id')
  @UseGuards(AccessTokenGuard, RolesGuard)
  @Roles('manager')
  @HttpCode(HttpStatus.OK)
  remove(@Param('id', new ParseUUIDPipe({ version: '4' })) id: string) {
    return this.menuService.remove(id);
  }
}
