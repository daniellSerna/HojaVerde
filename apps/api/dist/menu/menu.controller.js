var __decorate = (this && this.__decorate) || function (decorators, target, key, desc) {
    var c = arguments.length, r = c < 3 ? target : desc === null ? desc = Object.getOwnPropertyDescriptor(target, key) : desc, d;
    if (typeof Reflect === "object" && typeof Reflect.decorate === "function") r = Reflect.decorate(decorators, target, key, desc);
    else for (var i = decorators.length - 1; i >= 0; i--) if (d = decorators[i]) r = (c < 3 ? d(r) : c > 3 ? d(target, key, r) : d(target, key)) || r;
    return c > 3 && r && Object.defineProperty(target, key, r), r;
};
var __metadata = (this && this.__metadata) || function (k, v) {
    if (typeof Reflect === "object" && typeof Reflect.metadata === "function") return Reflect.metadata(k, v);
};
var __param = (this && this.__param) || function (paramIndex, decorator) {
    return function (target, key) { decorator(target, key, paramIndex); }
};
import { Body, Controller, Delete, Get, HttpCode, HttpStatus, Param, Patch, ParseUUIDPipe, Post, Query, UseGuards, } from '@nestjs/common';
import { ZodValidationPipe } from '../common/zod-validation.pipe.js';
import { AdminGuard } from '../auth/admin.guard.js';
import { MenuService } from './menu.service.js';
import { createMenuItemSchema, menuDateQuerySchema, updateMenuItemSchema, } from './menu.schemas.js';
let MenuController = class MenuController {
    menuService;
    constructor(menuService) {
        this.menuService = menuService;
    }
    create(body) {
        return this.menuService.create(body);
    }
    listAdmin() {
        return this.menuService.listAdmin();
    }
    getAdmin(id) {
        return this.menuService.getAdmin(id);
    }
    update(id, body) {
        return this.menuService.update(id, body);
    }
    remove(id) {
        return this.menuService.remove(id);
    }
    listPublic(query) {
        return this.menuService.listPublic(query.date);
    }
};
__decorate([
    Post('admin'),
    UseGuards(AdminGuard),
    __param(0, Body(new ZodValidationPipe(createMenuItemSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], MenuController.prototype, "create", null);
__decorate([
    Get('admin'),
    UseGuards(AdminGuard),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", []),
    __metadata("design:returntype", void 0)
], MenuController.prototype, "listAdmin", null);
__decorate([
    Get('admin/:id'),
    UseGuards(AdminGuard),
    __param(0, Param('id', new ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], MenuController.prototype, "getAdmin", null);
__decorate([
    Patch('admin/:id'),
    UseGuards(AdminGuard),
    __param(0, Param('id', new ParseUUIDPipe({ version: '4' }))),
    __param(1, Body(new ZodValidationPipe(updateMenuItemSchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String, Object]),
    __metadata("design:returntype", void 0)
], MenuController.prototype, "update", null);
__decorate([
    Delete('admin/:id'),
    UseGuards(AdminGuard),
    HttpCode(HttpStatus.OK),
    __param(0, Param('id', new ParseUUIDPipe({ version: '4' }))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [String]),
    __metadata("design:returntype", void 0)
], MenuController.prototype, "remove", null);
__decorate([
    Get('public'),
    __param(0, Query(new ZodValidationPipe(menuDateQuerySchema))),
    __metadata("design:type", Function),
    __metadata("design:paramtypes", [Object]),
    __metadata("design:returntype", void 0)
], MenuController.prototype, "listPublic", null);
MenuController = __decorate([
    Controller('menu'),
    __metadata("design:paramtypes", [MenuService])
], MenuController);
export { MenuController };
//# sourceMappingURL=menu.controller.js.map